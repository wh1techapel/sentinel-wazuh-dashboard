'use strict';
// Server Academy untuk tes integrasi: database sementara, fixture alerts.json yang bisa diganti (simulasi rotasi),
// dan helper HTTP. Dipakai satu kali per berkas tes (node --test menjalankan tiap berkas di proses sendiri).
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bcrypt = require('bcrypt');

const ADMIN_PW = 'Admin-pass-2026';

const ts = (now, minAgo) => new Date(now - minAgo * 60000).toISOString().replace('Z', '+0000');

// Alur serangan contoh: 3 percobaan user tidak ada, korelasi brute force, login berhasil, perubahan berkas.
function attackAlerts(prefix = '1731400000', now = Date.now()) {
  const target = { id: '001', name: 'lab-target', ip: '10.20.0.10' };
  const brute = { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] };
  const fail = (n, min) => ({
    timestamp: ts(now, min), id: `${prefix}.10${n}`, location: 'journald', agent: target, data: { srcip: '10.99.0.50' },
    rule: { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user', mitre: brute },
    full_log: `Nov 12 10:00:0${n} lab-target sshd[81${n}]: Invalid user u${n} from 10.99.0.50 port 4011${n}`,
  });
  return [
    fail(1, 31), fail(2, 30.5), fail(3, 30),
    {
      timestamp: ts(now, 29), id: `${prefix}.200`, location: 'journald', agent: target, data: { srcip: '10.99.0.50' },
      rule: { id: '5712', level: 10, frequency: 8, description: 'sshd: brute force trying to get access to the system. Non existent user.', mitre: brute },
      full_log: 'Nov 12 10:00:09 lab-target sshd[818]: Invalid user test from 10.99.0.50 port 40130',
      previous_output: 'Nov 12 10:00:02 lab-target sshd[812]: Invalid user root from 10.99.0.50 port 40112',
    },
    {
      timestamp: ts(now, 20), id: `${prefix}.300`, location: 'journald', agent: target, data: { srcip: '10.99.0.50' },
      rule: { id: '5715', level: 3, description: 'sshd: authentication success.', mitre: { id: ['T1078'], technique: ['Valid Accounts'], tactic: ['Initial Access'] } },
      full_log: 'Nov 12 10:09:40 lab-target sshd[901]: Accepted password for labuser from 10.99.0.50 port 40999 ssh2',
    },
    {
      timestamp: ts(now, 18), id: `${prefix}.400`, location: 'syscheck', agent: target,
      rule: { id: '550', level: 7, description: 'Integrity checksum changed.', mitre: { id: ['T1565.001'], technique: ['Stored Data Manipulation'], tactic: ['Impact'] } },
      full_log: "File '/etc/passwd' modified",
    },
  ];
}

async function startAcademy({ alerts = attackAlerts(), env = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-it-'));
  const alertsPath = path.join(dir, 'alerts.json');
  const writeAlerts = (list) => fs.writeFileSync(alertsPath, `${list.map((a) => JSON.stringify(a)).join('\n')}\n`);
  writeAlerts(alerts);

  Object.assign(process.env, {
    SENTINEL_MODE: 'academy',
    JWT_SECRET: 'academy-test-secret-'.padEnd(48, 'x'),
    ADMIN_USERNAME: 'admin',
    ADMIN_PASSWORD_HASH: bcrypt.hashSync(ADMIN_PW, 4),
    ACADEMY_DB_PATH: path.join(dir, 'academy.db'),
    ACADEMY_BCRYPT_COST: '4',
    ALERTS_JSON_PATH: alertsPath,
    CLIENT_KEYS_PATH: path.join(dir, 'no-client-keys'),
    ...env,
  });
  const { app } = require('../../server');
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(method, url, { token, body, raw } = {}) {
    const headers = { 'content-type': 'application/json' };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(base + url, {
      method, headers, body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body),
    });
    const textBody = await res.text();
    let json = null;
    try { json = textBody ? JSON.parse(textBody) : null; } catch { json = { raw: textBody }; }
    return { status: res.status, body: json };
  }
  const expect = (r, status) => assert.strictEqual(r.status, status, `HTTP ${r.status}: ${JSON.stringify(r.body)}`);

  async function login(username, password, status = 200) {
    const r = await call('POST', '/api/auth/login', { body: { username, password } });
    expect(r, status);
    return r.body;
  }
  let pwSeq = 0;
  async function activate(username, initial) {
    const next = `Kuat-sandi-2026-${(pwSeq += 1)}`;
    const first = await login(username, initial);
    expect(await call('POST', '/api/auth/password', { token: first.token, body: { current_password: initial, new_password: next } }), 200);
    return { token: first.token, user: first.user, password: next };
  }

  // Admin, satu guru dengan satu kelas, dan sejumlah siswa yang sudah aktif.
  async function classroom({ teacher = 'guru.a', className = 'XI TJKT 1', students = ['siswa.a', 'siswa.b'], admin } = {}) {
    const adminToken = admin || (await login('admin', ADMIN_PW)).token;
    const t = await call('POST', '/api/academy/users', { token: adminToken, body: { username: teacher, display_name: `Guru ${teacher}`, role: 'teacher' } });
    expect(t, 201);
    const teacherSession = await activate(teacher, t.body.initial_password);
    const c = await call('POST', '/api/academy/classes', { token: teacherSession.token, body: { name: className } });
    expect(c, 201);
    const bulk = await call('POST', '/api/academy/users/bulk', {
      token: teacherSession.token, body: { class_id: c.body.class.id, text: students.map((s) => `${s}, Siswa ${s}`).join('\n') },
    });
    expect(bulk, 201);
    const out = { admin: adminToken, teacher: teacherSession.token, classId: c.body.class.id, students: {} };
    for (const row of bulk.body.created) {
      const s = await activate(row.user.username, row.initial_password);
      out.students[row.user.username] = { token: s.token, id: row.user.id };
    }
    return out;
  }

  return { base, dir, call, expect, login, activate, classroom, writeAlerts, close: () => server.close() };
}

module.exports = { startAcademy, attackAlerts, ADMIN_PW };
