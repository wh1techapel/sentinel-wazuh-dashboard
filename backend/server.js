const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const os = require('os');
require('dotenv').config();

const { createAlertsService } = require('./lib/alertsService');

const app = express();
const PORT = process.env.PORT || 3001;

// Behind nginx every request arrives from 127.0.0.1, so req.ip would be the
// proxy for everyone and the login rate limiter would lock out all clients at
// once instead of the one guessing passwords. Trusting only loopback keeps
// X-Forwarded-For usable without letting a direct caller spoof its own IP.
// TRUST_PROXY widens this when the proxy is another container (e.g. its Docker
// subnet), using Express's syntax: "loopback, 172.30.10.0/24".
app.set('trust proxy', process.env.TRUST_PROXY || 'loopback');

// Detect local IP
const getLocalIP = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
};

// Inside Docker this is the backend container's address. It is used only to classify private ranges and
// for the /api/test diagnostic, never as the destination of an alert.
const SERVER_IP = getLocalIP();
console.log('Server IP:', SERVER_IP);

// ─── CORS ───────────────────────────────────────────────────────────────────
// The dashboard builds its API base from window.location.hostname, so the
// Origin it sends is whatever host you loaded the dashboard on. Set
// CORS_ORIGINS to pin the allowlist down exactly; with it unset we fall back to
// loopback + RFC1918 hosts on any port, which is where a homelab SOC lives.
const PRIVATE_HOST = /^(?:localhost|\[::1\]|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+)$/i;

const stripSlash = (s) => s.trim().replace(/\/+$/, '');

const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map(stripSlash)
  .filter(Boolean);

const isAllowedOrigin = (origin) => {
  // No Origin header means this is not a browser cross-origin request (curl,
  // a health probe, server-to-server). CORS does not apply; the JWT still does.
  if (!origin) return true;
  if (ALLOWED_ORIGINS.length) return ALLOWED_ORIGINS.includes(stripSlash(origin));
  try {
    return PRIVATE_HOST.test(new URL(origin).hostname);
  } catch {
    return false;
  }
};

console.log(
  ALLOWED_ORIGINS.length
    ? `CORS allowlist: ${ALLOWED_ORIGINS.join(', ')}`
    : 'CORS allowlist: (CORS_ORIGINS unset) loopback + private LAN ranges only'
);

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
// Disallowed origins simply get no CORS headers, so the browser blocks the
// read. Rejecting with an error here would turn it into a confusing 500.
app.use(cors({ origin: (origin, cb) => cb(null, isAllowedOrigin(origin)) }));
app.use(express.json());

// Mode runtime (docs/academy/DECISIONS.md, ADR-01). protect = perilaku build 2e59b5f-13 persis (satu admin dari .env,
// tanpa database). academy = akun majemuk, peran, dan Personal SOC Workspace; modulnya hanya dimuat di mode ini.
const MODE = (process.env.SENTINEL_MODE || 'protect').trim().toLowerCase();
if (MODE !== 'protect' && MODE !== 'academy') {
  console.error(`FATAL: SENTINEL_MODE harus "protect" atau "academy", bukan "${MODE}"`);
  process.exit(1);
}

let academy = null;
let authenticateToken;
if (MODE === 'academy') {
  try {
    academy = require('./academy').createAcademy({ env: process.env });
  } catch (err) {
    console.error(`FATAL: ${err.message}`);
    process.exit(1);
  }
  app.use('/api/auth', academy.authRouter);
  authenticateToken = academy.authenticate;
} else {
  const protectAuth = require("./auth");
  app.use("/api/auth", protectAuth.router);
  authenticateToken = protectAuth.authenticateToken;
}

// Health probe publik & ringan untuk indikator status live di dashboard.
// Sengaja TANPA auth supaya frontend bisa polling murni untuk tahu "backend
// terjangkau atau tidak", bukan untuk data sensitif. no-store agar tak di-cache.
const STARTED_AT = Date.now();
app.get('/api/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  const body = { status: 'ok', uptime_s: Math.floor((Date.now() - STARTED_AT) / 1000), ts: Date.now() };
  // Hanya Academy yang menyebut modenya; respons Protect tetap sama seperti sebelumnya.
  if (academy) body.mode = 'academy';
  res.json(body);
});

const TARGET = {
  lat: parseFloat(process.env.SERVER_LAT || -7.4333),
  lon: parseFloat(process.env.SERVER_LON || 109.2333),
  city: process.env.SERVER_CITY || 'Server',
  country: process.env.SERVER_COUNTRY || 'Indonesia'
};

const ALERTS_JSON_PATH = process.env.ALERTS_JSON_PATH || '/var/ossec/logs/alerts/alerts.json';

const CLIENT_KEYS_PATH = process.env.CLIENT_KEYS_PATH || '/var/ossec/etc/client.keys';

const alertsService = createAlertsService({
  alertsPath: ALERTS_JSON_PATH,
  serverIp: SERVER_IP,
  target: TARGET,
  serverName: os.hostname(),
  clientKeysPath: CLIENT_KEYS_PATH,
  environmentLabel: process.env.SENTINEL_ENV_LABEL || null
});
// Mode Academy: alert dari sesi Attack Replay diberi label latihan (ADR-20).
if (academy) academy.attachAlerts(alertsService);

// List of monitorable sources for the dashboard's scope dropdown: the manager
// itself (agent 000, "Local") plus every enrolled Wazuh agent. Auth-gated like
// the alerts it scopes.
app.get('/api/agents', authenticateToken, (req, res) => {
  try {
    res.json({ agents: alertsService.listAgents() });
  } catch (error) {
    console.error('Agents error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/test', authenticateToken, (req, res) => {
  res.json({ message: 'Backend OK', ip: SERVER_IP, geo_cache: alertsService.getGeoMetrics() });
});

// Real alerts — streamed straight out of Wazuh's alerts.json.
// Reading, filtering, GeoIP batching and caching all live in lib/alertsService.
app.get('/api/alerts', authenticateToken, async (req, res) => {
  try {
    const hours = Math.min(Math.max(parseInt(req.query.hours, 10) || 24, 1), 168);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 5000);
    // 'all' or a numeric agent id; anything else falls back to 'all' so a bad
    // query can never turn into an unfiltered internal error.
    const rawAgent = (req.query.agent || 'all').toString();
    const agentId = /^(all|\d{1,5})$/.test(rawAgent) ? rawAgent : 'all';

    const payload = await alertsService.getAlerts({ hours, limit, agentId });

    const m = payload.meta;
    console.log(
      `Alerts: ${payload.count} in ${m.total_ms?.toFixed(0) ?? '-'}ms` +
      `${m.cached ? ' (cached)' : ''} | read ${m.read.linesScanned} lines ` +
      `(${(m.read.bytesScanned / 1024).toFixed(0)}KB, stop=${m.read.stoppedBecause}) | ` +
      `geo ${m.geo.unique} unique, ${m.geo.cacheHits} cached, ${m.geo.batchesSent} batch(es)`
    );

    res.json(payload);
  } catch (error) {
    console.error('Alerts error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Demo mode — static sample alerts (no Wazuh connection needed). The dashboard labels this mode
// "MODE DEMO". The target is an RFC 5737 documentation address, never SERVER_IP: inside Docker that is
// the backend container's own IP, which is not the machine any attack would hit.
const DEMO_TARGET_IP = '192.0.2.10';
// Di Academy, data contoh hanya untuk admin dan guru (ADR-09): siswa belajar dari alert Wazuh sungguhan.
const demoGuard = academy ? [academy.requireRole('admin', 'teacher')] : [];
app.get('/api/alerts/demo', authenticateToken, ...demoGuard, (req, res) => {
  const SERVER_LAT = parseFloat(process.env.SERVER_LAT || -7.4333);
  const SERVER_LON = parseFloat(process.env.SERVER_LON || 109.2333);
  const SERVER_CITY = process.env.SERVER_CITY || 'Purwokerto';
  const SERVER_COUNTRY = process.env.SERVER_COUNTRY || 'Indonesia';

  const alerts = [
    {
      id: 'demo-1', timestamp: new Date(Date.now() - 120000).toISOString(),
      rule_id: '5760', rule_description: 'sshd: authentication failed.', rule_level: 5,
      source_ip: '198.51.100.133', source_country: 'China', source_lat: 39.9042, source_lon: 116.4074, source_city: 'Beijing',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SSH', port: 22, mitre_technique: ['Password Guessing'], mitre_id: ['T1110.001'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-2', timestamp: new Date(Date.now() - 180000).toISOString(),
      rule_id: '5712', rule_description: 'sshd: brute force trying to get access.', rule_level: 10,
      source_ip: '198.51.100.34', source_country: 'Russia', source_lat: 55.7558, source_lon: 37.6173, source_city: 'Moscow',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SSH', port: 22, mitre_technique: ['Brute Force'], mitre_id: ['T1110'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-3', timestamp: new Date(Date.now() - 300000).toISOString(),
      rule_id: '5503', rule_description: 'Web application attack detected.', rule_level: 8,
      source_ip: '198.51.100.61', source_country: 'Netherlands', source_lat: 52.3702, source_lon: 4.8952, source_city: 'Amsterdam',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'HTTP', port: 80, mitre_technique: ['SQL Injection'], mitre_id: ['T1190'], mitre_tactic: ['Initial Access']
    },
    {
      id: 'demo-4', timestamp: new Date(Date.now() - 420000).toISOString(),
      rule_id: '5551', rule_description: 'Integrity checksum changed.', rule_level: 7,
      source_ip: '198.51.100.146', source_country: 'United States', source_lat: 37.7749, source_lon: -122.4194, source_city: 'San Francisco',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'FIM', port: 0, mitre_technique: ['File Integrity'], mitre_id: ['T1565.001'], mitre_tactic: ['Impact']
    },
    {
      id: 'demo-5', timestamp: new Date(Date.now() - 600000).toISOString(),
      rule_id: '5760', rule_description: 'FTP authentication failed.', rule_level: 5,
      source_ip: '198.51.100.234', source_country: 'Brazil', source_lat: -23.5505, source_lon: -46.6333, source_city: 'Sao Paulo',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'FTP', port: 21, mitre_technique: ['Password Guessing'], mitre_id: ['T1110.001'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-6', timestamp: new Date(Date.now() - 720000).toISOString(),
      rule_id: '5710', rule_description: 'sshd: Attempt to login using non-existent user.', rule_level: 5,
      source_ip: '203.0.113.45', source_country: 'Japan', source_lat: 35.6762, source_lon: 139.6503, source_city: 'Tokyo',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SSH', port: 22, mitre_technique: ['Valid Accounts'], mitre_id: ['T1078'], mitre_tactic: ['Defense Evasion', 'Persistence', 'Privilege Escalation', 'Initial Access']
    },
    {
      id: 'demo-7', timestamp: new Date(Date.now() - 480000).toISOString(),
      rule_id: '5712', rule_description: 'sshd: brute force trying to get access.', rule_level: 10,
      source_ip: '198.51.100.51', source_country: 'Germany', source_lat: 52.5200, source_lon: 13.4050, source_city: 'Berlin',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SSH', port: 22, mitre_technique: ['Brute Force'], mitre_id: ['T1110'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-8', timestamp: new Date(Date.now() - 360000).toISOString(),
      rule_id: '5503', rule_description: 'MySQL unauthorized access attempt.', rule_level: 9,
      source_ip: '198.51.100.200', source_country: 'South Korea', source_lat: 37.5665, source_lon: 126.9780, source_city: 'Seoul',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'MySQL', port: 3306, mitre_technique: ['SQL Injection'], mitre_id: ['T1190'], mitre_tactic: ['Initial Access']
    },
    {
      id: 'demo-9', timestamp: new Date(Date.now() - 540000).toISOString(),
      rule_id: '5760', rule_description: 'SMTP relay attempt blocked.', rule_level: 4,
      source_ip: '198.51.100.18', source_country: 'India', source_lat: 28.6139, source_lon: 77.2090, source_city: 'New Delhi',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SMTP', port: 25, mitre_technique: ['Phishing'], mitre_id: ['T1566'], mitre_tactic: ['Initial Access']
    },
    {
      id: 'demo-10', timestamp: new Date(Date.now() - 30000).toISOString(),
      rule_id: '5760', rule_description: 'RDP multiple failed login attempts.', rule_level: 8,
      source_ip: '198.51.100.92', source_country: 'Indonesia', source_lat: -7.9786, source_lon: 112.6317, source_city: 'Malang',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'RDP', port: 3389, mitre_technique: ['Brute Force'], mitre_id: ['T1110'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-11', timestamp: new Date(Date.now() - 60000).toISOString(),
      rule_id: '5712', rule_description: 'sshd: brute force trying to get access.', rule_level: 10,
      source_ip: '198.51.100.100', source_country: 'Indonesia', source_lat: -6.2088, source_lon: 106.8456, source_city: 'Jakarta',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'SSH', port: 22, mitre_technique: ['Brute Force'], mitre_id: ['T1110'], mitre_tactic: ['Credential Access']
    },
    {
      id: 'demo-12', timestamp: new Date(Date.now() - 240000).toISOString(),
      rule_id: '5901', rule_description: 'HTTPS suspicious request pattern detected.', rule_level: 6,
      source_ip: '198.51.100.171', source_country: 'Indonesia', source_lat: -7.2575, source_lon: 112.7521, source_city: 'Surabaya',
      destination_ip: DEMO_TARGET_IP, destination_source: 'demo', destination_country: SERVER_COUNTRY, destination_lat: SERVER_LAT, destination_lon: SERVER_LON, destination_city: SERVER_CITY,
      service: 'HTTPS', port: 443, mitre_technique: ['Web Scanning'], mitre_id: ['T1595.002'], mitre_tactic: ['Reconnaissance']
    }
  ];

  res.json({ success: true, count: alerts.length, alerts });
});

// Behind a reverse proxy there is no reason to accept connections from
// anywhere but loopback, so BIND_HOST can shut the door without relying on the
// firewall alone. Defaults to 0.0.0.0 to keep the homelab LAN setup working.
const BIND_HOST = process.env.BIND_HOST || '0.0.0.0';

// Route Personal SOC Workspace dan manajemen kelas (mode academy saja).
if (academy) academy.mount(app, { alertsService });

// require.main: tes memuat app tanpa membuka port. Saat dijalankan sebagai `node server.js`, perilakunya sama.
if (require.main === module) {
  app.listen(PORT, BIND_HOST, () => {
    console.log(`Backend running on http://${BIND_HOST}:${PORT}`);
  });
  if (academy) {
    // Tutup database dengan rapi saat container dihentikan (WAL di-checkpoint).
    for (const sig of ['SIGTERM', 'SIGINT']) {
      process.on(sig, () => { academy.close(); process.exit(0); });
    }
  }
}

module.exports = { app, academy, alertsService, MODE };
