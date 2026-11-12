'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb, schemaVersion, SCHEMA_VERSION } = require('../academy/db');
const { createStore } = require('../academy/store');
const { passwordProblem, generatePassword, createLoginLimiter, USERNAME_RE } = require('../academy/auth');
const { sanitizePreferences, normalizeQuery, snapshotAlert } = require('../academy/routes');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-store-'));
const fresh = (name) => createStore(openDb(path.join(tmp, `${name}.db`)));

test('migrations run once and reopening an existing database keeps the data', () => {
  const file = path.join(tmp, 'reopen.db');
  const s1 = createStore(openDb(file));
  assert.strictEqual(schemaVersion(s1.db), SCHEMA_VERSION);
  s1.createUser({ username: 'guru1', display_name: 'Guru', role: 'teacher', password_hash: 'x' });
  s1.close();
  const s2 = createStore(openDb(file));
  assert.strictEqual(schemaVersion(s2.db), SCHEMA_VERSION);
  assert.strictEqual(s2.countUsers(), 1);
  s2.close();
});

test('usernames are unique regardless of case', () => {
  const s = fresh('unique');
  s.createUser({ username: 'budi', display_name: 'Budi', role: 'student', password_hash: 'x' });
  assert.ok(s.usernameTaken('BUDI'));
  assert.throws(() => s.createUser({ username: 'Budi', display_name: 'B', role: 'student', password_hash: 'x' }), /UNIQUE/);
});

test('workspace queries never return another user\'s data', () => {
  const s = fresh('owner');
  const a = s.createUser({ username: 'siswa.a', display_name: 'A', role: 'student', password_hash: 'x' });
  const b = s.createUser({ username: 'siswa.b', display_name: 'B', role: 'student', password_hash: 'x' });
  const caseA = s.createCase(a, { title: 'Brute force SSH' });
  s.addNote(caseA, 'catatan A');
  s.addEvidence(caseA, { alert_id: 'x.1', alert_ts: '2026-11-12T01:00:00.000Z', snapshot: { id: 'x.1' } });
  assert.ok(s.caseDetail(a, caseA));
  assert.strictEqual(s.caseDetail(b, caseA), null);
  assert.strictEqual(s.caseOf(b, caseA), null);
  assert.strictEqual(s.updateCase(b, caseA, { title: 'dibajak' }), 0);
  assert.strictEqual(s.deleteCase(b, caseA), 0);
  const noteId = s.caseDetail(a, caseA).notes[0].id;
  assert.strictEqual(s.noteOf(b, noteId), undefined);
  const evId = s.caseDetail(a, caseA).evidence[0].id;
  assert.strictEqual(s.evidenceOf(b, evId), undefined);
  assert.deepStrictEqual(s.listCases(b), []);
  assert.strictEqual(s.caseDetail(a, caseA).title, 'Brute force SSH');
});

test('evidence is ordered by alert time, so the list doubles as a timeline', () => {
  const s = fresh('timeline');
  const u = s.createUser({ username: 'siswa', display_name: 'S', role: 'student', password_hash: 'x' });
  const c = s.createCase(u, { title: 'Linimasa' });
  s.addEvidence(c, { alert_id: 'late', alert_ts: '2026-11-12T03:00:00.000Z', snapshot: {} });
  s.addEvidence(c, { alert_id: 'early', alert_ts: '2026-11-12T01:00:00.000Z', snapshot: {} });
  assert.deepStrictEqual(s.caseDetail(u, c).evidence.map((e) => e.alert_id), ['early', 'late']);
  assert.throws(() => s.addEvidence(c, { alert_id: 'early', alert_ts: null, snapshot: {} }), /UNIQUE/);
});

test('deleting a case removes its notes and evidence but keeps the history', () => {
  const s = fresh('cascade');
  const u = s.createUser({ username: 'siswa', display_name: 'S', role: 'student', password_hash: 'x' });
  const c = s.createCase(u, { title: 'Hapus' });
  s.addNote(c, 'n');
  s.addEvidence(c, { alert_id: 'a', alert_ts: null, snapshot: {} });
  s.logActivity(u, 'case.create', { case_id: c });
  assert.strictEqual(s.deleteCase(u, c), 1);
  assert.strictEqual(s.db.prepare('SELECT COUNT(*) AS n FROM case_notes').get().n, 0);
  assert.strictEqual(s.db.prepare('SELECT COUNT(*) AS n FROM case_evidence').get().n, 0);
  assert.strictEqual(s.listActivity(u).length, 1);
});

test('closing a case stamps closed_at and reopening clears it', () => {
  const s = fresh('close');
  const u = s.createUser({ username: 'siswa', display_name: 'S', role: 'student', password_hash: 'x' });
  const c = s.createCase(u, { title: 'Tutup' });
  s.updateCase(u, c, { status: 'closed' });
  assert.ok(s.caseOf(u, c).closed_at);
  s.updateCase(u, c, { status: 'open' });
  assert.strictEqual(s.caseOf(u, c).closed_at, null);
});

test('sessions: revoking all but the current one', () => {
  const s = fresh('sessions');
  const u = s.createUser({ username: 'siswa', display_name: 'S', role: 'student', password_hash: 'x' });
  const exp = new Date(Date.now() + 3600e3).toISOString();
  s.createSession({ id: 's1', user_id: u, expires_at: exp });
  s.createSession({ id: 's2', user_id: u, expires_at: exp });
  assert.strictEqual(s.revokeUserSessions(u, 's1'), 1);
  assert.strictEqual(s.sessionWithUser('s1').revoked_at, null);
  assert.ok(s.sessionWithUser('s2').revoked_at);
  assert.strictEqual(s.revokeUserSessions(u), 1);
  assert.ok(s.sessionWithUser('s1').revoked_at);
});

test('teacher summary counts each student\'s work', () => {
  const s = fresh('summary');
  const t = s.createUser({ username: 'guru', display_name: 'Guru', role: 'teacher', password_hash: 'x' });
  const cls = s.createClass({ name: 'XI TJKT 1', teacher_id: t });
  const a = s.createUser({ username: 'siswa.a', display_name: 'A', role: 'student', password_hash: 'x', class_id: cls });
  s.createUser({ username: 'siswa.b', display_name: 'B', role: 'student', password_hash: 'x', class_id: cls });
  const c = s.createCase(a, { title: 'K' });
  s.addEvidence(c, { alert_id: '1', alert_ts: null, snapshot: {} });
  s.addNote(c, 'n');
  s.logActivity(a, 'case.create', { case_id: c });
  const rows = s.classStudentsSummary(cls);
  const ra = rows.find((r) => r.username === 'siswa.a');
  assert.strictEqual(rows.length, 2);
  assert.deepStrictEqual([ra.cases_total, ra.cases_open, ra.evidence_total, ra.notes_total], [1, 1, 1, 1]);
  assert.ok(ra.last_activity_at);
  assert.strictEqual(s.classById(cls).student_count, 2);
  assert.deepStrictEqual(s.classIdsOfTeacher(t), [cls]);
});

test('password rules and generated initial passwords', () => {
  assert.match(passwordProblem('pendek', 'budi'), /minimal 8/);
  assert.match(passwordProblem('budi12345', 'budi'), /username/);
  assert.match(passwordProblem('Password1', 'budi'), /umum/);
  assert.strictEqual(passwordProblem('kuda-lari-cepat', 'budi'), null);
  const pw = generatePassword();
  assert.match(pw, /^[a-hjkmnp-z2-9]{4}-[a-hjkmnp-z2-9]{4}$/);
  assert.strictEqual(passwordProblem(pw, 'budi'), null);
  assert.ok(USERNAME_RE.test('budi.s'));
  assert.ok(!USERNAME_RE.test('a'));
  assert.ok(!USERNAME_RE.test('-budi'));
  assert.ok(!USERNAME_RE.test('Budi'));
});

test('login limiter: one student mistyping does not lock the class', () => {
  const lim = createLoginLimiter({ perAccount: 3, perIp: 5 });
  for (let i = 0; i < 3; i++) lim.fail('10.0.0.9', 'budi');
  assert.ok(lim.blockedUntil('10.0.0.9', 'budi') > Date.now());
  assert.strictEqual(lim.blockedUntil('10.0.0.9', 'sari'), 0, 'another account behind the same IP still works');
  lim.fail('10.0.0.9', 'sari');
  lim.fail('10.0.0.9', 'eko');
  assert.ok(lim.blockedUntil('10.0.0.9', 'tono') > Date.now(), 'too many failures from one IP blocks it');
});

test('preferences keep only known keys and values', () => {
  const out = sanitizePreferences({ hours: 72, tz: 'WITA', refreshSec: 7, evil: '<script>', agentScope: '001', sidebar: 'rail' });
  assert.deepStrictEqual(out, { hours: 72, tz: 'WITA', agentScope: '001', sidebar: 'rail' });
  assert.throws(() => sanitizePreferences(null), /objek/);
});

test('saved filter query is normalised and drops the open alert id', () => {
  assert.strictEqual(normalizeQuery('?scenario=S1&level=critical&id=x.9'), 'scenario=S1&level=critical');
  assert.throws(() => normalizeQuery('a=1&Bad-Key=2'), /tidak valid/);
});

test('evidence snapshot keeps the investigation fields and clips long logs', () => {
  const snap = snapshotAlert({
    id: 'x.1', rule_id: '5712', rule_level: 10, source_ip: '10.0.0.5', full_log: 'a'.repeat(9000),
    correlation: { frequency: 8, evidence_lines: 8, truncated: false, previous_output: 'b'.repeat(5000) },
    scenario: { code: 'S1', name: 'SSH Brute Force', threat: 't', reason: 'r', log_source: 'l', rule_kind: 'bawaan' },
    secret_field: 'not copied',
  });
  assert.strictEqual(snap.rule_id, '5712');
  assert.strictEqual(snap.secret_field, undefined);
  assert.ok(snap.full_log.length <= 8001);
  assert.ok(snap.correlation.previous_output.length <= 4001);
  assert.strictEqual(snap.scenario.code, 'S1');
});
