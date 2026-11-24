'use strict';
// Container healthcheck for the SENTINEL backend. Proves more than "process alive":
//   1. GET /api/health answers 200, and
//   2. an authenticated GET /api/alerts succeeds AND could open Wazuh's alerts.json
//      (the reader reports stoppedBecause "open-failed: ..." when it cannot).
// It uses the dashboard's default query shape (24h / 500 / all agents) so it shares the
// service's response cache instead of evicting it.
const http = require('http');
const jwt = require('jsonwebtoken');

const PORT = process.env.PORT || 3001;

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port: PORT, path, headers, timeout: 10000 }, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

(async () => {
  const health = await get('/api/health');
  if (health.status !== 200) throw new Error(`/api/health -> ${health.status}`);

  const token = jwt.sign({ username: 'healthcheck', role: 'probe' }, process.env.JWT_SECRET, { expiresIn: 30 });
  const alerts = await get('/api/alerts?agent=all', { Authorization: `Bearer ${token}` });
  if (alerts.status !== 200) throw new Error(`/api/alerts -> ${alerts.status}`);
  const payload = JSON.parse(alerts.body);
  const why = (payload.meta && payload.meta.read && payload.meta.read.stoppedBecause) || '';
  if (!payload.success) throw new Error('alerts: success=false');
  if (why.startsWith('open-failed')) throw new Error(`alerts.json unreadable: ${why}`);
})().then(
  () => process.exit(0),
  (err) => { console.error(`unhealthy: ${err.message}`); process.exit(1); }
);
