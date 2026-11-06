import { sevTier } from './severity';

/* Agregasi murni (tanpa React) di atas daftar alert yang sudah dinormalisasi
   backend. Dipakai Overview, Penyerang, MITRE, Agents, dan Laporan supaya
   angka di semua halaman dihitung dengan cara yang sama. */

const ts = (a) => new Date(a.timestamp).getTime() || 0;

/* Event lokal host (sudo, PAM, FIM, …) tidak punya IP sumber di log; backend
   mengisi source_ip dengan IP agent/server sebagai fallback. Event seperti ini
   tetap dihitung sebagai alert, tetapi bukan "penyerang" / negara asal. */
export const isHostEvent = (a) => a.has_source_ip === false;
const inc = (map, key, by = 1) => map.set(key, (map.get(key) || 0) + by);
export const topEntries = (map, n = Infinity) =>
  [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

/* `rollups`: alert berulang yang diringkas backend. Tidak ikut dimuat, tetapi tetap
   kejadian nyata, jadi tetap dihitung di total dan severity. */
export function summarize(alerts, rollups = []) {
  const s = { total: alerts.length, critical: 0, high: 0, medium: 0, low: 0, ips: 0, countries: 0, host: 0, last: 0 };
  const ips = new Set();
  const countries = new Set();
  for (const a of alerts) {
    s[sevTier(a.rule_level)] += 1;
    s.last = Math.max(s.last, ts(a));
    if (isHostEvent(a)) { s.host += 1; continue; }
    if (a.source_ip) ips.add(a.source_ip);
    if (a.has_external_ip !== false && a.source_country && a.source_country !== 'Unknown') countries.add(a.source_country);
  }
  for (const r of rollups || []) {
    s.total += r.hidden;
    s[sevTier(r.rule_level)] += r.hidden;
  }
  s.ips = ips.size;
  s.countries = countries.size;
  return s;
}

/* Pasangan (id, nama) teknik MITRE per alert. Wazuh menyusun rule.mitre.id dan
   rule.mitre.technique sejajar per indeks. Taktik tidak sejajar (satu teknik bisa
   punya beberapa taktik), jadi taktik dihitung di level alert. */
export function techniquesOf(a) {
  const names = a.mitre_technique || [];
  const ids = a.mitre_id || [];
  return names.map((name, i) => ({ id: ids[i] || '', name }));
}

export function aggregateSources(alerts) {
  const by = new Map();
  for (const a of alerts) {
    if (isHostEvent(a)) continue;
    const ip = a.source_ip || 'unknown';
    let s = by.get(ip);
    if (!s) {
      s = {
        ip, count: 0, maxLevel: 0, first: Infinity, last: 0,
        country: a.source_country || 'Unknown', city: a.source_city || '-',
        external: a.has_external_ip !== false,
        services: new Map(), techniques: new Map(), agents: new Map(),
        tiers: { critical: 0, high: 0, medium: 0, low: 0 },
      };
      by.set(ip, s);
    }
    const t = ts(a);
    s.count += 1;
    s.maxLevel = Math.max(s.maxLevel, a.rule_level || 0);
    s.first = Math.min(s.first, t);
    s.last = Math.max(s.last, t);
    s.tiers[sevTier(a.rule_level)] += 1;
    if (a.service) inc(s.services, a.service);
    for (const tq of techniquesOf(a)) inc(s.techniques, tq.name);
    if (a.agent_name) inc(s.agents, a.agent_name);
  }
  return [...by.values()].sort((x, y) => y.count - x.count || y.maxLevel - x.maxLevel);
}

export function aggregateCountries(alerts) {
  const by = new Map();
  for (const a of alerts) {
    if (isHostEvent(a) || a.has_external_ip === false) continue; // IP privat tidak punya negara
    const c = a.source_country || 'Unknown';
    let s = by.get(c);
    if (!s) { s = { country: c, count: 0, maxLevel: 0, ips: new Set() }; by.set(c, s); }
    s.count += 1;
    s.maxLevel = Math.max(s.maxLevel, a.rule_level || 0);
    if (a.source_ip) s.ips.add(a.source_ip);
  }
  return [...by.values()].sort((x, y) => y.count - x.count);
}

export function aggregateTechniques(alerts) {
  const by = new Map();
  for (const a of alerts) {
    for (const t of techniquesOf(a)) {
      const key = t.id || t.name;
      let s = by.get(key);
      if (!s) {
        s = { id: t.id, name: t.name, count: 0, maxLevel: 0, ips: new Map(), tactics: new Set(), last: 0 };
        by.set(key, s);
      }
      s.count += 1;
      s.maxLevel = Math.max(s.maxLevel, a.rule_level || 0);
      s.last = Math.max(s.last, ts(a));
      if (a.source_ip) inc(s.ips, a.source_ip);
      (a.mitre_tactic || []).forEach((tc) => s.tactics.add(tc));
    }
  }
  return [...by.values()].sort((x, y) => y.count - x.count || y.maxLevel - x.maxLevel);
}

export function aggregateTactics(alerts) {
  const by = new Map();
  for (const a of alerts) for (const tc of new Set(a.mitre_tactic || [])) inc(by, tc);
  return by;
}

export function aggregateRules(alerts) {
  const by = new Map();
  for (const a of alerts) {
    const key = `${a.rule_id || '-'}|${a.rule_description || ''}`;
    let s = by.get(key);
    if (!s) { s = { rule_id: a.rule_id || '-', description: a.rule_description || '-', level: 0, count: 0 }; by.set(key, s); }
    s.count += 1;
    s.level = Math.max(s.level, a.rule_level || 0);
  }
  return [...by.values()].sort((x, y) => y.count - x.count);
}

export function aggregateAgents(alerts) {
  const by = new Map();
  for (const a of alerts) {
    const id = a.agent_id || '000';
    let s = by.get(id);
    if (!s) { s = { id, name: a.agent_name, count: 0, critical: 0, high: 0, last: 0, rules: new Map() }; by.set(id, s); }
    s.count += 1;
    const tier = sevTier(a.rule_level);
    if (tier === 'critical') s.critical += 1;
    if (tier === 'high') s.high += 1;
    s.last = Math.max(s.last, ts(a));
    if (a.rule_description) inc(s.rules, a.rule_description);
  }
  return by;
}

export function aggregateServices(alerts) {
  const by = new Map();
  for (const a of alerts) inc(by, a.service || 'OTHER');
  return by;
}

/* Ember waktu untuk grafik tren: [{ t, total, critical, high, medium, low }]. */
export function timeBuckets(alerts, from, to, bucketMs) {
  const n = Math.max(1, Math.ceil((to - from) / bucketMs));
  const out = Array.from({ length: n }, (_, i) => ({
    t: from + i * bucketMs, total: 0, critical: 0, high: 0, medium: 0, low: 0,
  }));
  for (const a of alerts) {
    const t = ts(a);
    if (t < from || t > to) continue;
    const i = Math.min(n - 1, Math.floor((t - from) / bucketMs));
    out[i].total += 1;
    out[i][sevTier(a.rule_level)] += 1;
  }
  return out;
}

export const matchesText = (a, term) => {
  const q = term.toLowerCase();
  return (a.rule_description || '').toLowerCase().includes(q) ||
    (a.service || '').toLowerCase().includes(q) ||
    (a.source_ip || '').toLowerCase().includes(q) ||
    (a.source_country || '').toLowerCase().includes(q) ||
    (a.source_city || '').toLowerCase().includes(q) ||
    (a.destination_ip || '').toLowerCase().includes(q) ||
    (a.agent_name || '').toLowerCase().includes(q) ||
    String(a.rule_level || '').includes(q) ||
    String(a.rule_id || '').includes(q) ||
    (a.mitre_technique || []).some((t) => t.toLowerCase().includes(q)) ||
    (a.mitre_id || []).some((t) => t.toLowerCase().includes(q)) ||
    (a.scenario ? `${a.scenario.code} ${a.scenario.name}`.toLowerCase().includes(q) : false);
};
