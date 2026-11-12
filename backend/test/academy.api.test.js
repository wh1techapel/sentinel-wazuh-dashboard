'use strict';
// Uji integrasi mode Academy lewat HTTP sungguhan: server.js dimuat dengan SENTINEL_MODE=academy, database sementara,
// dan fixture alerts.json. Tes di file ini berurutan dan berbagi state (akun, token, kasus).
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const bcrypt = require('bcrypt');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-api-'));
const NOW = Date.now();
const ts = (minAgo) => new Date(NOW - minAgo * 60000).toISOString().replace('Z', '+0000');
const TARGET = { id: '001', name: 'lab-target', ip: '10.20.0.10' };
const ALERTS = [
  {
    timestamp: ts(30), id: '1731400000.100', location: 'journald',
    rule: { id: '5710', level: 5, description: 'sshd: Attempt to login using a non-existent user', mitre: { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] } },
    agent: TARGET, data: { srcip: '10.99.0.50' },
    full_log: 'Nov 12 10:00:01 lab-target sshd[811]: Invalid user admin from 10.99.0.50 port 40110',
  },
  {
    timestamp: ts(29), id: '1731400000.200', location: 'journald',
    rule: { id: '5712', level: 10, frequency: 8, description: 'sshd: brute force trying to get access to the system. Non existent user.', mitre: { id: ['T1110'], technique: ['Brute Force'], tactic: ['Credential Access'] } },
    agent: TARGET, data: { srcip: '10.99.0.50' },
    full_log: 'Nov 12 10:00:09 lab-target sshd[818]: Invalid user test from 10.99.0.50 port 40130',
    previous_output: 'Nov 12 10:00:02 lab-target sshd[812]: Invalid user root from 10.99.0.50 port 40112',
  },
  {
    timestamp: ts(20), id: '1731400000.300', location: 'journald',
    rule: { id: '5715', level: 3, description: 'sshd: authentication success.', mitre: { id: ['T1078'], technique: ['Valid Accounts'], tactic: ['Initial Access'] } },
    agent: TARGET, data: { srcip: '10.99.0.50' },
    full_log: 'Nov 12 10:09:40 lab-target sshd[901]: Accepted password for labuser from 10.99.0.50 port 40999 ssh2',
  },
];
fs.writeFileSync(path.join(dir, 'alerts.json'), `${ALERTS.map((a) => JSON.stringify(a)).join('\n')}\n`);

const ADMIN_PW = 'Admin-pass-2026';
Object.assign(process.env, {
  SENTINEL_MODE: 'academy',
  JWT_SECRET: 'academy-test-secret-'.padEnd(48, 'x'),
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD_HASH: bcrypt.hashSync(ADMIN_PW, 4),
  ACADEMY_DB_PATH: path.join(dir, 'academy.db'),
  ACADEMY_BCRYPT_COST: '4',
  ALERTS_JSON_PATH: path.join(dir, 'alerts.json'),
  CLIENT_KEYS_PATH: path.join(dir, 'no-client-keys'),
});
const { app, MODE } = require('../server');

let server;
let base;
before(async () => {
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

async function call(method, url, { token, body, raw } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  const res = await fetch(base + url, { method, headers, body: raw !== undefined ? raw : body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = { raw: text }; }
  return { status: res.status, body: json };
}
const expect = (r, status) => assert.strictEqual(r.status, status, `HTTP ${r.status}: ${JSON.stringify(r.body)}`);

async function login(username, password, status = 200) {
  const r = await call('POST', '/api/auth/login', { body: { username, password } });
  expect(r, status);
  return r.body;
}
// Akun baru selalu wajib ganti kata sandi; helper ini login lalu menggantinya. Kata sandi baru tidak boleh memuat
// username (aturan Academy), jadi dibuat dari penghitung.
let pwSeq = 0;
const newPassword = () => `Kuat-sandi-2026-${(pwSeq += 1)}`;
async function activate(username, initial, next = newPassword()) {
  const first = await login(username, initial);
  assert.strictEqual(first.user.must_change_password, true);
  expect(await call('POST', '/api/auth/password', { token: first.token, body: { current_password: initial, new_password: next } }), 200);
  return { token: first.token, user: first.user, password: next };
}

const S = {}; // state bersama antar-tes

test('health says academy, and the server runs in academy mode', async () => {
  assert.strictEqual(MODE, 'academy');
  const r = await call('GET', '/api/health');
  expect(r, 200);
  assert.strictEqual(r.body.mode, 'academy');
});

test('the first admin comes from .env and can sign in', async () => {
  const r = await login('admin', ADMIN_PW);
  assert.strictEqual(r.user.role, 'admin');
  assert.strictEqual(r.user.must_change_password, false);
  assert.ok(r.expiresIn >= 3600);
  S.admin = r.token;
});

test('requests without a valid session are rejected with 401', async () => {
  expect(await call('GET', '/api/alerts'), 401);
  expect(await call('GET', '/api/workspace/cases'), 401);
  expect(await call('GET', '/api/alerts', { token: 'not-a-jwt' }), 401);
  expect(await call('POST', '/api/auth/login', { body: { username: 'admin', password: 'salah-sekali' } }), 401);
});

test('admin creates a teacher, who must change the initial password before using data', async () => {
  const r = await call('POST', '/api/academy/users', { token: S.admin, body: { username: 'guru.a', display_name: 'Guru A', role: 'teacher' } });
  expect(r, 201);
  assert.match(r.body.initial_password, /^[a-z2-9]{4}-[a-z2-9]{4}$/);
  const first = await login('guru.a', r.body.initial_password);
  expect(await call('GET', '/api/alerts', { token: first.token }), 403);
  const weak = await call('POST', '/api/auth/password', { token: first.token, body: { current_password: r.body.initial_password, new_password: 'pendek' } });
  expect(weak, 400);
  expect(await call('POST', '/api/auth/password', { token: first.token, body: { current_password: 'salah-salah', new_password: 'Guru-a-kuat-99' } }), 400);
  const ok = await call('POST', '/api/auth/password', { token: first.token, body: { current_password: r.body.initial_password, new_password: 'Guru-a-kuat-99' } });
  expect(ok, 200);
  assert.strictEqual(ok.body.user.must_change_password, false);
  expect(await call('GET', '/api/alerts', { token: first.token }), 200);
  S.teacherA = first.token;
});

test('teacher creates a class and adds students in bulk; teachers cannot create staff accounts', async () => {
  const c = await call('POST', '/api/academy/classes', { token: S.teacherA, body: { name: 'XI TJKT 1' } });
  expect(c, 201);
  S.classA = c.body.class.id;
  assert.strictEqual(c.body.class.teacher_name, 'Guru A');

  const invalid = await call('POST', '/api/academy/users/bulk', {
    token: S.teacherA, body: { class_id: S.classA, text: 'siswa.a, Ani\n-salah-, X\nsiswa.a, Duplikat' },
  });
  expect(invalid, 400);
  assert.deepStrictEqual(invalid.body.errors.map((e) => e.line), [2, 3]);

  const bulk = await call('POST', '/api/academy/users/bulk', {
    token: S.teacherA, body: { class_id: S.classA, text: '# daftar kelas\nsiswa.a, Ani Lestari\nsiswa.b; Budi Santoso\nsiswa.c\tCitra Dewi\n' },
  });
  expect(bulk, 201);
  assert.strictEqual(bulk.body.created.length, 3);
  S.initial = Object.fromEntries(bulk.body.created.map((x) => [x.user.username, x.initial_password]));
  S.ids = Object.fromEntries(bulk.body.created.map((x) => [x.user.username, x.user.id]));
  assert.strictEqual(bulk.body.created[1].user.display_name, 'Budi Santoso');
  assert.ok(bulk.body.created.every((x) => x.user.class_id === S.classA && x.user.must_change_password));

  expect(await call('POST', '/api/academy/users', { token: S.teacherA, body: { username: 'guru.x', display_name: 'X', role: 'teacher' } }), 403);
  const users = await call('GET', `/api/academy/users?class_id=${S.classA}`, { token: S.teacherA });
  expect(users, 200);
  assert.deepStrictEqual(users.body.users.map((u) => u.username).sort(), ['siswa.a', 'siswa.b', 'siswa.c']);
});

test('a second teacher cannot see or manage the first teacher\'s class', async () => {
  const r = await call('POST', '/api/academy/users', { token: S.admin, body: { username: 'guru.b', display_name: 'Guru B', role: 'teacher' } });
  expect(r, 201);
  const guruB = await activate('guru.b', r.body.initial_password);
  S.teacherB = guruB.token;
  S.passwordGuruB = guruB.password;
  const classes = await call('GET', '/api/academy/classes', { token: S.teacherB });
  expect(classes, 200);
  assert.deepStrictEqual(classes.body.classes, []);
  expect(await call('GET', `/api/academy/users?class_id=${S.classA}`, { token: S.teacherB }), 404);
  expect(await call('POST', `/api/academy/users/${S.ids['siswa.a']}/reset-password`, { token: S.teacherB }), 404);
  expect(await call('GET', `/api/academy/review/classes/${S.classA}`, { token: S.teacherB }), 404);
  expect(await call('GET', `/api/academy/review/users/${S.ids['siswa.a']}`, { token: S.teacherB }), 404);
});

test('student workflow: alerts, preferences, saved filter, case with evidence and notes', async () => {
  const a = await activate('siswa.a', S.initial['siswa.a']);
  S.studentA = a.token;
  S.passwordA = a.password;

  const alerts = await call('GET', '/api/alerts?hours=24&limit=1000', { token: S.studentA });
  expect(alerts, 200);
  assert.strictEqual(alerts.body.count, 3, 'shared telemetry: the same Wazuh alerts for everyone');

  expect(await call('PUT', '/api/me/preferences', { token: S.studentA, body: { data: { hours: 72, tz: 'WITA', evil: 'x' } } }), 200);
  const prefs = await call('GET', '/api/me/preferences', { token: S.studentA });
  assert.deepStrictEqual(prefs.body.data, { hours: 72, tz: 'WITA' });

  const q = await call('POST', '/api/workspace/queries', { token: S.studentA, body: { name: 'Brute force SSH', path: '/alerts', query: '?q=sshd&level=high&id=1731400000.200' } });
  expect(q, 201);
  assert.strictEqual(q.body.query.query, 'q=sshd&level=high');
  expect(await call('POST', '/api/workspace/queries', { token: S.studentA, body: { name: 'Jahat', path: 'https://evil.example', query: '' } }), 400);

  const c = await call('POST', '/api/workspace/cases', { token: S.studentA, body: { title: 'Brute force SSH ke lab-target' } });
  expect(c, 201);
  S.caseA = c.body.case.id;

  const ev = await call('POST', `/api/workspace/cases/${S.caseA}/evidence`, {
    token: S.studentA, body: { alert_id: '1731400000.200', hours: 24, limit: 1000, agent: 'all', note: 'Korelasi 8 kegagalan' },
  });
  expect(ev, 201);
  assert.strictEqual(ev.body.evidence.alert.rule_id, '5712');
  assert.strictEqual(ev.body.evidence.alert.source_ip, '10.99.0.50');
  assert.match(ev.body.evidence.alert.full_log, /Invalid user test/);
  assert.match(ev.body.evidence.alert.correlation.previous_output, /Invalid user root/);
  S.evidenceA = ev.body.evidence.id;

  expect(await call('POST', `/api/workspace/cases/${S.caseA}/evidence`, { token: S.studentA, body: { alert_id: '1731400000.200' } }), 409);
  expect(await call('POST', `/api/workspace/cases/${S.caseA}/evidence`, { token: S.studentA, body: { alert_id: 'rekaan.999' } }), 404);
  expect(await call('POST', `/api/workspace/cases/${S.caseA}/evidence`, { token: S.studentA, body: { alert_id: '1731400000.300', note: 'Login berhasil setelahnya' } }), 201);

  const note = await call('POST', `/api/workspace/cases/${S.caseA}/notes`, { token: S.studentA, body: { body: 'Sumber 10.99.0.50 mencoba user admin, root, test.' } });
  expect(note, 201);
  S.noteA = note.body.note.id;

  const closed = await call('PATCH', `/api/workspace/cases/${S.caseA}`, {
    token: S.studentA,
    body: { status: 'closed', verdict: 'true_positive', severity: 'high', summary: 'Brute force berhasil: login labuser diterima.', recommendation: 'Nonaktifkan login password.' },
  });
  expect(closed, 200);
  assert.strictEqual(closed.body.case.status, 'closed');
  assert.ok(closed.body.case.closed_at);
  assert.deepStrictEqual(closed.body.case.evidence.map((e) => e.alert.rule_id), ['5712', '5715'], 'evidence is in alert-time order');
  expect(await call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.studentA, body: { verdict: 'mungkin' } }), 400);

  const act = await call('GET', '/api/workspace/activity', { token: S.studentA });
  const actions = act.body.activity.map((x) => x.action);
  for (const a2 of ['login', 'password_change', 'query.save', 'case.create', 'evidence.add', 'note.add', 'case.close']) {
    assert.ok(actions.includes(a2), `history has ${a2}`);
  }
});

test('students cannot see or change each other\'s work, nor use teacher routes', async () => {
  const b = await activate('siswa.b', S.initial['siswa.b']);
  S.studentB = b.token;
  S.passwordB = b.password;
  expect(await call('GET', `/api/workspace/cases/${S.caseA}`, { token: S.studentB }), 404);
  expect(await call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.studentB, body: { title: 'dibajak' } }), 404);
  expect(await call('DELETE', `/api/workspace/cases/${S.caseA}`, { token: S.studentB }), 404);
  expect(await call('PATCH', `/api/workspace/notes/${S.noteA}`, { token: S.studentB, body: { body: 'x' } }), 404);
  expect(await call('DELETE', `/api/workspace/evidence/${S.evidenceA}`, { token: S.studentB }), 404);
  expect(await call('POST', `/api/workspace/cases/${S.caseA}/notes`, { token: S.studentB, body: { body: 'x' } }), 404);
  const list = await call('GET', '/api/workspace/cases', { token: S.studentB });
  assert.deepStrictEqual(list.body.cases, []);
  expect(await call('GET', '/api/academy/classes', { token: S.studentB }), 403);
  expect(await call('GET', `/api/academy/review/users/${S.ids['siswa.a']}`, { token: S.studentB }), 403);
  expect(await call('GET', '/api/workspace/cases/bukan-angka', { token: S.studentB }), 404);
  const a = await call('GET', `/api/workspace/cases/${S.caseA}`, { token: S.studentA });
  assert.strictEqual(a.body.case.title, 'Brute force SSH ke lab-target', 'the owner\'s case is unchanged');
});

test('the teacher reviews a student read-only, and every look is audited', async () => {
  const cls = await call('GET', `/api/academy/review/classes/${S.classA}`, { token: S.teacherA });
  expect(cls, 200);
  const rowA = cls.body.students.find((s) => s.username === 'siswa.a');
  assert.deepStrictEqual([rowA.cases_total, rowA.cases_open, rowA.evidence_total, rowA.notes_total], [1, 0, 2, 1]);

  const user = await call('GET', `/api/academy/review/users/${S.ids['siswa.a']}`, { token: S.teacherA });
  expect(user, 200);
  assert.strictEqual(user.body.cases.length, 1);
  assert.ok(user.body.activity.length > 0);
  const detail = await call('GET', `/api/academy/review/users/${S.ids['siswa.a']}/cases/${S.caseA}`, { token: S.teacherA });
  expect(detail, 200);
  assert.strictEqual(detail.body.case.evidence.length, 2);

  expect(await call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.teacherA, body: { title: 'diubah guru' } }), 404);
  expect(await call('GET', '/api/academy/audit', { token: S.teacherA }), 403);
  const audit = await call('GET', '/api/academy/audit', { token: S.admin });
  expect(audit, 200);
  const looks = audit.body.audit.filter((x) => x.actor_username === 'guru.a' && x.action.startsWith('review.'));
  assert.deepStrictEqual(looks.map((x) => x.action).sort(), ['review.case', 'review.class', 'review.user']);
});

test('demo data is for teachers and admins only', async () => {
  expect(await call('GET', '/api/alerts/demo', { token: S.studentA }), 403);
  const t = await call('GET', '/api/alerts/demo', { token: S.teacherA });
  expect(t, 200);
  assert.strictEqual(t.body.count, 12);
});

test('logout, deactivation and password reset end sessions immediately', async () => {
  expect(await call('POST', '/api/auth/logout', { token: S.studentB }), 200);
  expect(await call('GET', '/api/workspace/cases', { token: S.studentB }), 401);

  const b = await login('siswa.b', S.passwordB);
  expect(await call('PATCH', `/api/academy/users/${S.ids['siswa.b']}`, { token: S.teacherA, body: { active: false } }), 200);
  expect(await call('GET', '/api/workspace/cases', { token: b.token }), 401);
  expect(await call('POST', '/api/auth/login', { body: { username: 'siswa.b', password: S.passwordB } }), 403);

  const reset = await call('POST', `/api/academy/users/${S.ids['siswa.a']}/reset-password`, { token: S.teacherA });
  expect(reset, 200);
  expect(await call('GET', '/api/workspace/cases', { token: S.studentA }), 401);
  const again = await login('siswa.a', reset.body.initial_password);
  assert.strictEqual(again.user.must_change_password, true);
  const kept = await call('GET', '/api/workspace/cases', { token: (await activate('siswa.a', reset.body.initial_password, 'Ani-ganti-lagi-7')).token });
  assert.strictEqual(kept.body.cases.length, 1, 'a password reset never deletes the student\'s work');
});

test('changing the password keeps this session and ends the other ones', async () => {
  const c = await activate('siswa.c', S.initial['siswa.c']);
  const second = await login('siswa.c', c.password);
  expect(await call('POST', '/api/auth/password', { token: c.token, body: { current_password: c.password, new_password: 'Citra-ganti-2027' } }), 200);
  expect(await call('GET', '/api/me', { token: c.token }), 200);
  expect(await call('GET', '/api/me', { token: second.token }), 401);
});

test('repeated wrong passwords lock that account for this IP, not the whole class', async () => {
  for (let i = 0; i < 8; i++) {
    expect(await call('POST', '/api/auth/login', { body: { username: 'siswa.c', password: `salah-${i}-xx` } }), 401);
  }
  expect(await call('POST', '/api/auth/login', { body: { username: 'siswa.c', password: 'Citra-ganti-2027' } }), 429);
  expect(await call('POST', '/api/auth/login', { body: { username: 'guru.b', password: S.passwordGuruB } }), 200);
});

test('a malformed JSON body gets a JSON error, not a stack trace', async () => {
  const r = await call('POST', '/api/workspace/cases', { token: S.teacherA, raw: '{"title":' });
  expect(r, 400);
  assert.strictEqual(r.body.code, 'invalid_json');
});

test('admin: /api/academy/health merangkum engine, Wazuh Academy, sumber alert, dan backup', async () => {
  const r = await call('GET', '/api/academy/health', { token: S.admin });
  expect(r, 200);
  assert.strictEqual(r.body.mode, 'academy');
  assert.ok(r.body.engine && typeof r.body.engine.enabled === 'boolean', 'ada status engine');
  assert.ok(typeof r.body.engine.alive === 'boolean' && typeof r.body.engine.wazuh_ok === 'boolean', 'engine alive + wazuh_ok');
  assert.ok(r.body.alerts && typeof r.body.alerts.readable === 'boolean', 'ada status sumber alert');
  assert.ok('backup' in r.body, 'ada field backup');
});

test('status sistem hanya untuk admin: peran lain ditolak 403, tanpa sesi 401', async () => {
  const mk = await call('POST', '/api/academy/users', { token: S.admin, body: { username: 'guru.status', display_name: 'Guru Status', role: 'teacher' } });
  expect(mk, 201);
  const teacher = await activate('guru.status', mk.body.initial_password);
  expect(await call('GET', '/api/academy/health', { token: teacher.token }), 403);
  expect(await call('GET', '/api/academy/health'), 401);
});
