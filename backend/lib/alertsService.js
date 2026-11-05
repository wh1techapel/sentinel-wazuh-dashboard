'use strict';

const fs = require('fs');
const { readRecentAlerts } = require('./alertsReader');
const { resolveMany, getMetrics: getGeoMetrics, getOverride } = require('./geoip');

// Serve a rebuilt result for at least this long even if the log keeps growing,
// so a burst of dashboard refreshes cannot stampede the reader.
const MIN_CACHE_MS = 3000;

const SERVICE_RULES = [
  [/mqtt|mosquitto/, { service: 'MQTT', port: 1883 }],
  [/icmp|ping flood/, { service: 'ICMP', port: 0 }],
  [/port scan/, { service: 'SCAN', port: 0 }],
  [/sshd|\bssh\b/, { service: 'SSH', port: 22 }],
  [/\bftp\b/, { service: 'FTP', port: 21 }],
  [/https|\bssl\b/, { service: 'HTTPS', port: 443 }],
  [/http|apache|nginx/, { service: 'HTTP', port: 80 }],
  [/mysql/, { service: 'MySQL', port: 3306 }],
  [/\brdp\b/, { service: 'RDP', port: 3389 }],
  [/smtp/, { service: 'SMTP', port: 25 }],
  [/\bdns\b/, { service: 'DNS', port: 53 }],
  [/integrity/, { service: 'FIM', port: 0 }],
  [/\bpam\b|sudo/, { service: 'AUTH', port: 0 }]
];

const detectService = (desc) => {
  const d = (desc || '').toLowerCase();
  for (const [re, hit] of SERVICE_RULES) if (re.test(d)) return hit;
  return { service: 'OTHER', port: 0 };
};

const NOISE = [
  'pam: login session closed',
  'netstat listening ports'
];

/** Cheap reject applied while streaming the log, before any enrichment. */
function makeRelevanceFilter() {
  return (alert) => {
    const level = alert.rule?.level;
    if (typeof level !== 'number' || level < 3) return false;
    const d = (alert.rule?.description || '').toLowerCase();
    if (level <= 3 && d.includes('pam: login session opened')) return false;
    for (const n of NOISE) if (d.includes(n)) return false;
    return true;
  };
}

// Critical alerts are never summarised. Below that, one repeating alert may keep this
// many entries per group before the rest are only counted.
const ROLLUP_EXEMPT_LEVEL = 9;
const ROLLUP_KEEP_HOST = 50;     // host events without a source IP (systemd, sudo, ...)
const ROLLUP_KEEP_SOURCE = 300;  // repeated events from one source IP (e.g. a brute force)

const HOST_EVENT_SOURCE = 'host lokal';

const eventSourceOf = (s) => s.data?.srcip || s.data?.src_ip || s.data?.win?.eventdata?.ipAddress || null;

function rollupOf(alert) {
  if ((alert.rule?.level ?? 0) >= ROLLUP_EXEMPT_LEVEL) return null;
  const src = eventSourceOf(alert);
  return {
    key: `${alert.agent?.id || '000'}|${alert.rule?.id}|${src || ''}`,
    keep: src ? ROLLUP_KEEP_SOURCE : ROLLUP_KEEP_HOST
  };
}

// The attacked machine: the address in the event if the decoder found one, else the
// agent that reported it. The manager's own events carry no address, so this may be null.
const destinationOf = (s) => {
  if (s.data?.dstip) return s.data.dstip;
  const ip = s.agent?.ip;
  return ip && ip !== 'any' ? ip : null;
};

// A private address has no geography. Show its network instead of pretending it is
// located wherever the server is.
function internalSegment(ip) {
  const m = String(ip).match(/^(?:::ffff:)?(\d+)\.(\d+)\.(\d+)\.\d+$/);
  if (!m) return 'Jaringan lokal';
  const [a, b, c] = [Number(m[1]), Number(m[2]), m[3]];
  if (a === 127) return 'Host lokal';
  if (a === 100 && b >= 64 && b <= 127) return 'Tailscale';
  return `${a}.${b}.${c}.0/24`;
}

function makeIsPrivateIP(serverIp) {
  const localSubnet = serverIp.split('.').slice(0, 3).join('.') + '.';
  const isPrivate = (ip) => {
    if (!ip || ip === 'unknown') return true;
    const v = String(ip).toLowerCase();
    // IPv6: loopback, unspecified, link-local fe80::/10, unique-local fc00::/7,
    // dan IPv4-mapped (::ffff:a.b.c.d) yang dicek ulang sebagai IPv4.
    if (v === '::1' || v === '::') return true;
    if (/^fe[89ab][0-9a-f]?:/.test(v)) return true;
    if (/^f[cd][0-9a-f]{0,2}:/.test(v)) return true;
    if (v.startsWith('::ffff:') && v.includes('.')) return isPrivate(v.slice(7));
    if (v.startsWith('10.') || v.startsWith('192.168.') || v.startsWith('127.')) return true;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(v)) return true;
    // 100.64.0.0/10 (CGNAT) dipakai Tailscale: perangkat tim sendiri, bukan internet.
    if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(v)) return true;
    if (v.startsWith(localSubnet)) return true;
    return false;
  };
  return isPrivate;
}

// client.keys lists every enrolled agent as `id name ip key` (lines starting
// with `!` are tombstones for removed agents). The manager itself is agent 000
// and is never written there, so we always prepend it.
function readAgents(clientKeysPath, serverName) {
  const agents = [{ id: '000', name: serverName, ip: '127.0.0.1', local: true }];
  try {
    const raw = fs.readFileSync(clientKeysPath, 'utf8');
    for (const line of raw.split('\n')) {
      const t = line.trim();
      if (!t || t.startsWith('#') || t.startsWith('!')) continue;
      const [id, name, ip] = t.split(/\s+/);
      if (!id || !name) continue;
      agents.push({ id, name, ip: ip || 'any', local: false });
    }
  } catch {
    // No client.keys, or not readable (service not in group wazuh): the
    // dropdown still works, it just shows the manager alone.
  }
  const seen = new Set();
  return agents
    .filter((a) => (seen.has(a.id) ? false : seen.add(a.id)))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function createAlertsService({
  alertsPath,
  serverIp,
  target,
  serverName = 'wazuh-manager',
  clientKeysPath = '/var/ossec/etc/client.keys'
}) {
  const isRelevant = makeRelevanceFilter();
  const isPrivateIP = makeIsPrivateIP(serverIp);

  let cached = null;           // { key, payload, builtAt }
  const inFlight = new Map();  // shape -> pending build; dedupes concurrent rebuilds per shape

  async function fileSignature() {
    try {
      const st = await fs.promises.stat(alertsPath);
      return `${st.mtimeMs}:${st.size}`;
    } catch {
      return 'missing';
    }
  }

  async function build({ hours, limit, agentId = 'all' }) {
    const started = process.hrtime.bigint();

    // Filtering by agent inside the relevance test means the byte-budget/limit
    // applies to that agent's alerts, so a quiet agent still fills a full page
    // instead of being crowded out by a noisy one.
    const relevance = agentId === 'all'
      ? isRelevant
      : (a) => isRelevant(a) && (a.agent?.id === agentId);

    const { alerts: rawAlerts, rollups, stats: readStats } = await readRecentAlerts({
      filePath: alertsPath,
      hours,
      maxAlerts: limit,
      isRelevant: relevance,
      rollupOf
    });

    const normalized = rawAlerts.map((s, idx) => {
      const eventSrc = eventSourceOf(s);
      // "Eksternal" (digambar sebagai penyerang di peta) bila IP publik ATAU
      // punya override manual di known-locations.json. Override membuat IP
      // privat lab (mis. sumber hydra) tampil di lokasi yang dipilih operator,
      // bukan menumpuk di titik server. Tanpa override, perilaku default sama.
      const external = !!eventSrc && (!isPrivateIP(eventSrc) || !!getOverride(eventSrc));
      const svc = detectService(s.rule?.description);
      return {
        id: s.id || `file-${idx}`,
        timestamp: s.timestamp,
        rule_id: s.rule?.id,
        rule_description: s.rule?.description,
        rule_level: s.rule?.level,
        // Event lokal host (sudo, PAM, FIM, ...) tidak punya IP sumber di log. Jangan
        // mengisinya dengan IP agent atau kontainer: itu terbaca seperti penyerang.
        source_ip: eventSrc || HOST_EVENT_SOURCE,
        has_source_ip: !!eventSrc,
        has_external_ip: external,
        destination_ip: destinationOf(s),
        mitre_technique: s.rule?.mitre?.technique || [],
        mitre_id: s.rule?.mitre?.id || [],
        mitre_tactic: s.rule?.mitre?.tactic || [],
        full_log: s.full_log,
        agent_id: s.agent?.id || '000',
        agent_name: s.agent?.name || 'wazuh-manager',
        agent_ip: s.agent?.ip || null,
        service: svc.service,
        port: Number(s.data?.dstport) || svc.port
      };
    });

    // One deduplicated, batched geo round trip for the whole page of alerts.
    // IP dengan override manual dilewati dari lookup jaringan (lokasinya sudah
    // pasti), termasuk IP privat lab yang sengaja dipetakan.
    const externalIps = normalized
      .filter(a => a.has_external_ip && !getOverride(a.source_ip))
      .map(a => a.source_ip);
    const { locations, stats: geoStats } = await resolveMany(externalIps);

    const enriched = normalized.map((alert) => {
      let geo;
      if (alert.has_external_ip) {
        // Override manual menang; lalu hasil GeoIP; null bila gagal - peta
        // melewati yang null daripada menggambar penyerang menimpa server.
        geo = getOverride(alert.source_ip) || locations.get(alert.source_ip) || null;
      } else if (alert.has_source_ip) {
        geo = { country: 'Internal', city: internalSegment(alert.source_ip), lat: target.lat, lon: target.lon };
      } else {
        geo = { country: target.country, city: target.city, lat: target.lat, lon: target.lon };
      }

      return {
        ...alert,
        source_country: geo?.country || 'Unknown',
        source_city: geo?.city || 'Unknown',
        source_lat: geo?.lat ?? null,
        source_lon: geo?.lon ?? null,
        geo_resolved: !!geo,
        destination_country: target.country,
        destination_city: target.city,
        destination_lat: target.lat,
        destination_lon: target.lon
      };
    });

    return {
      success: true,
      count: enriched.length,
      alerts: enriched,
      meta: {
        window_hours: hours,
        limit,
        agent: agentId,
        read: readStats,
        // Whether this answer really spans the requested window. An early stop means
        // older alerts exist that were not read, and the UI must say so.
        coverage: {
          complete: !['max-alerts', 'byte-budget'].includes(readStats.stoppedBecause),
          from: ['max-alerts', 'byte-budget'].includes(readStats.stoppedBecause) && readStats.oldestTs
            ? new Date(readStats.oldestTs).toISOString()
            : new Date(Date.now() - hours * 3600 * 1000).toISOString()
        },
        rolled_up: readStats.rolledUp,
        rollups: rollups
          .map((g) => ({
            rule_id: g.sample.rule?.id,
            rule_description: g.sample.rule?.description,
            rule_level: g.sample.rule?.level,
            agent_id: g.sample.agent?.id || '000',
            agent_name: g.sample.agent?.name || 'wazuh-manager',
            source_ip: eventSourceOf(g.sample),
            hidden: g.hidden,
            first: new Date(g.first).toISOString(),
            last: new Date(g.last).toISOString()
          }))
          .sort((a, b) => b.hidden - a.hidden),
        geo: geoStats,
        total_ms: Number(process.hrtime.bigint() - started) / 1e6,
        cached: false
      }
    };
  }

  const replay = (payload) => ({ ...payload, meta: { ...payload.meta, cached: true } });

  async function getAlerts({ hours = 24, limit = 500, agentId = 'all' } = {}) {
    const shape = `${hours}:${limit}:${agentId}`;
    const key = `${await fileSignature()}:${shape}`;

    if (cached) {
      // alerts.json has not changed - the previous answer is still exact.
      if (cached.key === key) return replay(cached.payload);

      // The log grew, but on a busy manager it grows constantly. Rebuilding on
      // every append would mean never serving from cache at all, so hold the
      // last result briefly.
      if (cached.shape === shape && Date.now() - cached.builtAt < MIN_CACHE_MS) {
        return replay(cached.payload);
      }
    }

    // Collapse concurrent misses into one read instead of stampeding the file.
    // Keyed by shape: a 7-day report must never be answered with the 24h map's build.
    if (inFlight.has(shape)) return inFlight.get(shape);

    const pending = build({ hours, limit, agentId })
      .then((payload) => {
        cached = { key, shape, payload, builtAt: Date.now() };
        return payload;
      })
      .finally(() => { inFlight.delete(shape); });
    inFlight.set(shape, pending);

    return pending;
  }

  const listAgents = () => readAgents(clientKeysPath, serverName);

  return { getAlerts, getGeoMetrics, detectService, listAgents };
}

module.exports = { createAlertsService, detectService };
