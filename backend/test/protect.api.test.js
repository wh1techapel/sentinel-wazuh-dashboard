'use strict';
// Regresi mode Protect (ADR-01): tanpa SENTINEL_MODE, server harus berperilaku seperti build 2e59b5f-13
// dan tidak punya satu pun route Academy.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bcrypt = require('bcrypt');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'protect-api-'));
const alert = (id, minAgo) => JSON.stringify({
  timestamp: new Date(Date.now() - minAgo * 60000).toISOString().replace('Z', '+0000'), id,
  rule: { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user' },
  agent: { id: '001', name: 'raspi-01', ip: '10.20.0.10' }, data: { srcip: '10.99.0.50' }, full_log: 'log',
});
fs.writeFileSync(path.join(dir, 'alerts.json'), `${[alert('p.1', 5), alert('p.2', 4)].join('\n')}\n`);

delete process.env.SENTINEL_MODE;
Object.assign(process.env, {
  JWT_SECRET: 'protect-test-secret',
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD_HASH: bcrypt.hashSync('protect-pass', 4),
  ALERTS_JSON_PATH: path.join(dir, 'alerts.json'),
  CLIENT_KEYS_PATH: path.join(dir, 'no-client-keys'),
  ACADEMY_DB_PATH: path.join(dir, 'should-not-exist.db'),
});
const { app, MODE, academy } = require('../server');

let server;
let base;
before(async () => {
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const get = (url, token) => fetch(base + url, { headers: token ? { authorization: `Bearer ${token}` } : {} });

test('protect is the default mode and academy code is not loaded', () => {
  assert.strictEqual(MODE, 'protect');
  assert.strictEqual(academy, null);
  assert.ok(!Object.keys(require.cache).some((k) => k.includes(`${path.sep}academy${path.sep}`)));
  assert.ok(!fs.existsSync(path.join(dir, 'should-not-exist.db')), 'no database is created');
});

test('health response is unchanged', async () => {
  const body = await (await get('/api/health')).json();
  assert.deepStrictEqual(Object.keys(body), ['status', 'uptime_s', 'ts']);
});

let token;
test('the single .env admin logs in exactly as before', async () => {
  const r = await fetch(`${base}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'protect-pass' }),
  });
  assert.strictEqual(r.status, 200);
  const body = await r.json();
  assert.deepStrictEqual(body.user, { username: 'admin', role: 'admin' });
  assert.strictEqual(body.expiresIn, 3600);
  token = body.token;
});

test('alerts, demo data and agents still work', async () => {
  const alerts = await (await get('/api/alerts', token)).json();
  assert.strictEqual(alerts.count, 2);
  const demo = await (await get('/api/alerts/demo', token)).json();
  assert.strictEqual(demo.count, 12);
  assert.strictEqual((await get('/api/agents', token)).status, 200);
});

test('an invalid token still gets 403, as in build -13', async () => {
  assert.strictEqual((await get('/api/alerts', 'not-a-jwt')).status, 403);
});

test('no Academy route exists in protect mode', async () => {
  for (const url of ['/api/me', '/api/me/preferences', '/api/workspace/cases', '/api/workspace/triage', '/api/workspace/triage/list', '/api/academy/classes', '/api/academy/audit', '/api/academy/review/users/1', '/api/academy/replay', '/api/academy/replay/sessions']) {
    assert.strictEqual((await get(url, token)).status, 404, url);
  }
  const pw = await fetch(`${base}/api/auth/password`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
  assert.strictEqual(pw.status, 404);
});
