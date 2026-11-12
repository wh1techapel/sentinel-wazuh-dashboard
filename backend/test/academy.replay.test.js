'use strict';
// Tahap 3 (Attack Replay) lewat HTTP: pustaka skenario, mulai dan hentikan sesi, batas kelas dan engine, kunci jawaban,
// dan label latihan pada alert. Engine diganti berkas palsu di folder spool dan sesi (format yang sama dengan
// academy/replay/engine.py); engine sungguhan diuji dengan tes Python dan E2E. Tes berurutan dan berbagi state.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startAcademy, attackAlerts } = require('./helpers/academy');

const RDIR = fs.mkdtempSync(path.join(os.tmpdir(), 'academy-replay-'));
const JOBS = path.join(RDIR, 'jobs');
const SESS = path.join(RDIR, 'sessions');
fs.mkdirSync(JOBS);
fs.mkdirSync(SESS);
const SCN = 'ssh-bruteforce-lab-server';
const ALERTS = attackAlerts('1731500000');
const LOGIN = ALERTS.find((a) => a.rule.id === '5715');
const BRUTE = ALERTS.find((a) => a.rule.id === '5712');
const FIM = ALERTS.find((a) => a.rule.id === '550');

const writeJson = (file, doc) => fs.writeFileSync(path.join(SESS, file), JSON.stringify(doc));
const engine = {
  beat({ alive = true, queueOk = true, speeds = ['normal', 'cepat'], queue = [], nextStartAt = null } = {}) {
    writeJson('engine.json', {
      ts: Math.floor(Date.now() / 1000) - (alive ? 0 : 120), max_active: 1, speeds, active: [], queue,
      next_start_at: nextStartAt, isolation_s: 300, relay: { queue_ok: queueOk, ts: Math.floor(Date.now() / 1000) },
    });
  },
  catalog() {
    writeJson('catalog.json', {
      speeds: ['normal', 'cepat'],
      scenarios: [{
        id: SCN, version: 1, title: 'SSH brute force terhadap server lab', summary: 'Ringkasan', difficulty: 'dasar',
        learning_goals: ['Mengenali brute force'], mitre: ['T1110.001'], duration_min: { normal: 8, cepat: 2 }, events: 62,
        phases: ['aktivitas-sah', 'enumerasi-akun'], hosts: ['lab-target'],
        expected_alerts: [{ rule: '5712', min: 1, max: 1, why: 'korelasi brute force' }], reset: 'Tutup sesi',
      }],
    });
  },
  // Ledger seperti yang ditulis engine: header (parameter, kunci jawaban) lalu satu baris per event yang dikirim.
  ledger(key, lines) {
    const head = { type: 'session', session: key, scenario: SCN, version: 1,
      params: { attacker_ip: '10.99.0.50', victim_user: 'labuser' },
      ground_truth: { ringkasan: 'Penyerang 10.99.0.50 masuk sebagai labuser.', penyerang: '10.99.0.50' } };
    const events = lines.map((l, i) => ({ type: 'event', seq: i, agent: 'lab-target', location: '/var/log/auth.log', full_log: l }));
    fs.writeFileSync(path.join(SESS, `${key}.jsonl`), `${[head, ...events].map((r) => JSON.stringify(r)).join('\n')}\n`);
  },
  status(key, doc) { writeJson(`${key}.status.json`, { session: key, scenario: SCN, ...doc }); },
  verify(key, doc) { writeJson(`${key}.verify.json`, doc); },
};

let A;
const S = {};
const start = (token, body) => A.call('POST', '/api/academy/replay/sessions', { token, body });

before(async () => {
  engine.catalog();
  engine.beat();
  A = await startAcademy({
    alerts: ALERTS,
    env: { ACADEMY_REPLAY_JOBS: JOBS, ACADEMY_REPLAY_SESSIONS: SESS, ACADEMY_REPLAY_MAX_ACTIVE: '2' },
  });
  S.room = await A.classroom({ teacher: 'guru.r1', className: 'XI TJKT 1', students: ['siswa.r1'] });
  S.room2 = await A.classroom({ teacher: 'guru.r2', className: 'XI TJKT 2', students: ['siswa.r2'], admin: S.room.admin });
  S.room3 = await A.classroom({ teacher: 'guru.r3', className: 'XI TJKT 3', students: ['siswa.r3'], admin: S.room.admin });
  S.student = S.room.students['siswa.r1'];
});
after(() => A.close());

test('teachers see the scenario library and engine status; students are refused', async () => {
  const r = await A.call('GET', '/api/academy/replay', { token: S.room.teacher });
  A.expect(r, 200);
  assert.strictEqual(r.body.enabled, true);
  assert.deepStrictEqual(r.body.scenarios.map((s) => s.id), [SCN]);
  assert.strictEqual(r.body.engine.alive, true);
  assert.strictEqual(r.body.engine.wazuh_ok, true);
  assert.deepStrictEqual(r.body.engine.speeds, ['normal', 'cepat']);
  assert.ok(!JSON.stringify(r.body).includes('ground_truth'), 'pustaka tidak memuat kunci jawaban');
  A.expect(await A.call('GET', '/api/academy/replay', { token: S.student.token }), 403);
  A.expect(await start(S.student.token, { class_id: S.room.classId, scenario_id: SCN, speed: 'normal' }), 403);
  A.expect(await A.call('GET', '/api/academy/replay/sessions', { token: S.student.token }), 403);
});

test('a teacher starts a session for their own class: one job file, audited, one active session per class', async () => {
  const r = await start(S.room.teacher, { class_id: S.room.classId, scenario_id: SCN, speed: 'cepat' });
  A.expect(r, 201);
  S.s1 = r.body.session;
  assert.strictEqual(S.s1.status, 'queued');
  assert.strictEqual(S.s1.class_id, S.room.classId);
  assert.match(S.s1.session_key, /^k\d+-\d{14}-[0-9a-f]{6}$/);
  const job = JSON.parse(fs.readFileSync(path.join(JOBS, `${S.s1.session_key}.json`), 'utf8'));
  assert.deepStrictEqual({ session: job.session, scenario: job.scenario, speed: job.speed, class_id: job.class_id },
    { session: S.s1.session_key, scenario: SCN, speed: 'cepat', class_id: S.room.classId });
  assert.deepStrictEqual(Object.keys(job).sort(), ['class_id', 'requested_at', 'requested_by', 'scenario', 'session', 'speed']);
  const again = await start(S.room.teacher, { class_id: S.room.classId, scenario_id: SCN, speed: 'normal' });
  A.expect(again, 409);
  const audit = await A.call('GET', '/api/academy/audit', { token: S.room.admin });
  assert.ok(audit.body.audit.some((a) => a.action === 'replay.start' && a.detail.session_id === S.s1.id));
});

test('validation: unknown scenario, a speed the engine does not offer, another teacher\'s class', async () => {
  const body = { class_id: S.room2.classId, scenario_id: SCN, speed: 'normal' };
  A.expect(await start(S.room2.teacher, { ...body, scenario_id: 'rm -rf /' }), 400);
  A.expect(await start(S.room2.teacher, { ...body, speed: 'uji' }), 400);
  A.expect(await start(S.room2.teacher, { ...body, target_ip: '192.0.2.10', class_id: S.room.classId }), 404);
  A.expect(await start(S.room2.teacher, { ...body, class_id: 'abc' }), 400);
  assert.strictEqual(fs.readdirSync(JOBS).length, 1, 'tidak ada job baru dari permintaan yang ditolak');
});

test('engine offline or Wazuh Academy not accepting events: 503 with a clear reason', async () => {
  const body = { class_id: S.room2.classId, scenario_id: SCN, speed: 'normal' };
  engine.beat({ alive: false });
  const off = await start(S.room2.teacher, body);
  A.expect(off, 503);
  assert.strictEqual(off.body.code, 'engine_offline');
  engine.beat({ queueOk: false });
  const wz = await start(S.room2.teacher, body);
  A.expect(wz, 503);
  assert.strictEqual(wz.body.code, 'wazuh_offline');
  engine.beat();
});

test('at most two sessions run at once across Academy', async () => {
  const r2 = await start(S.room2.teacher, { class_id: S.room2.classId, scenario_id: SCN, speed: 'normal' });
  A.expect(r2, 201);
  S.s2 = r2.body.session;
  const r3 = await start(S.room3.teacher, { class_id: S.room3.classId, scenario_id: SCN, speed: 'normal' });
  A.expect(r3, 409);
  assert.match(r3.body.error, /Paling banyak 2 sesi/);
});

test('a session waiting in the engine queue shows its position and earliest start', async () => {
  engine.beat({ queue: [S.s1.session_key, S.s2.session_key], nextStartAt: '2026-11-12T10:20:00+00:00' });
  const r = await A.call('GET', `/api/academy/replay/sessions/${S.s2.id}`, { token: S.room2.teacher });
  A.expect(r, 200);
  assert.strictEqual(r.body.session.status, 'queued');
  assert.strictEqual(r.body.session.queue_position, 2);
  assert.strictEqual(r.body.session.starts_after, '2026-11-12T10:20:00+00:00');
  const list = await A.call('GET', '/api/academy/replay/sessions', { token: S.room2.teacher });
  assert.strictEqual(list.body.sessions[0].queue_position, 2);
  engine.beat();
});

test('another teacher cannot see, stop or read the answer key of a session (404)', async () => {
  for (const [method, url] of [
    ['GET', `/api/academy/replay/sessions/${S.s1.id}`],
    ['POST', `/api/academy/replay/sessions/${S.s1.id}/stop`],
    ['GET', `/api/academy/replay/sessions/${S.s1.id}/truth`],
    ['GET', `/api/academy/replay/sessions?class_id=${S.room.classId}`],
  ]) {
    A.expect(await A.call(method, url, { token: S.room2.teacher }), 404);
  }
  const own = await A.call('GET', '/api/academy/replay/sessions', { token: S.room2.teacher });
  assert.deepStrictEqual(own.body.sessions.map((s) => s.id), [S.s2.id]);
  const all = await A.call('GET', '/api/academy/replay/sessions', { token: S.room.admin });
  assert.deepStrictEqual(all.body.sessions.map((s) => s.id).sort(), [S.s1.id, S.s2.id].sort());
});

test('progress, verification and the answer key come from the engine files; reading the key is audited', async () => {
  const key = S.s1.session_key;
  const early = await A.call('GET', `/api/academy/replay/sessions/${S.s1.id}/truth`, { token: S.room.teacher });
  A.expect(early, 409);
  engine.ledger(key, [BRUTE.full_log, LOGIN.full_log]);
  engine.status(key, { state: 'running', sent: 10, total: 62, phase: 'enumerasi-akun', started_at: '2026-11-12T10:05:00+00:00' });
  let r = await A.call('GET', `/api/academy/replay/sessions/${S.s1.id}`, { token: S.room.teacher });
  A.expect(r, 200);
  assert.deepStrictEqual([r.body.session.status, r.body.session.events_sent, r.body.session.events_total, r.body.session.phase],
    ['running', 10, 62, 'enumerasi-akun']);
  assert.strictEqual(r.body.session.ground_truth, undefined);
  assert.strictEqual(r.body.session.has_truth, true);

  engine.status(key, { state: 'done', sent: 62, total: 62, phase: 'keluar', ended_at: '2026-11-12T10:13:00+00:00' });
  engine.verify(key, { ok: true, alerts_matched: 59, lines_with_alert: 59, lines_total: 62,
    expected: [{ rule: '5712', why: 'korelasi brute force', min: 1, max: 1, got: 1, ok: true }],
    rules: [{ rule: '5712', level: 10, description: 'brute force', count: 1 }], silent_lines: ['usermod ...'] });
  r = await A.call('GET', `/api/academy/replay/sessions/${S.s1.id}`, { token: S.room.teacher });
  assert.strictEqual(r.body.session.status, 'done');
  assert.strictEqual(r.body.session.verify.ok, true);
  assert.strictEqual(r.body.session.verify.alerts_matched, 59);

  const t = await A.call('GET', `/api/academy/replay/sessions/${S.s1.id}/truth`, { token: S.room.teacher });
  A.expect(t, 200);
  assert.strictEqual(t.body.ground_truth.penyerang, '10.99.0.50');
  assert.strictEqual(t.body.params.victim_user, 'labuser');
  const audit = await A.call('GET', '/api/academy/audit', { token: S.room.admin });
  assert.ok(audit.body.audit.some((a) => a.action === 'replay.truth' && a.detail.session_id === S.s1.id));

  // Sesi kelas ini sudah selesai, jadi kelas yang sama boleh memulai sesi baru.
  const next = await start(S.room.teacher, { class_id: S.room.classId, scenario_id: SCN, speed: 'normal' });
  A.expect(next, 201);
  S.s3 = next.body.session;
});

test('alerts from a session carry a neutral training label, also in evidence snapshots', async () => {
  await new Promise((r) => setTimeout(r, 2100));   // indeks ledger diperbarui paling sering tiap 2 detik
  const r = await A.call('GET', '/api/alerts?hours=24&limit=1000', { token: S.student.token });
  A.expect(r, 200);
  const byId = Object.fromEntries(r.body.alerts.map((a) => [a.id, a]));
  assert.deepStrictEqual(byId[LOGIN.id].replay, { session_id: S.s1.id });
  assert.deepStrictEqual(byId[BRUTE.id].replay, { session_id: S.s1.id });
  assert.strictEqual(byId[FIM.id].replay, undefined, 'alert yang tidak ada di ledger tidak berlabel');
  assert.ok(!JSON.stringify(r.body).includes('ground_truth'), 'siswa tidak pernah menerima kunci jawaban');

  const c = await A.call('POST', '/api/workspace/cases', { token: S.student.token, body: { title: 'Login setelah brute force' } });
  A.expect(c, 201);
  const ev = await A.call('POST', `/api/workspace/cases/${c.body.case.id}/evidence`, {
    token: S.student.token, body: { alert_id: LOGIN.id, hours: 24, limit: 1000, agent: 'all' },
  });
  A.expect(ev, 201);
  const detail = await A.call('GET', `/api/workspace/cases/${c.body.case.id}`, { token: S.student.token });
  assert.deepStrictEqual(detail.body.case.evidence[0].alert.replay, { session_id: S.s1.id });
});

test('stop: with the engine alive the engine decides; with it offline the session closes at once', async () => {
  const stop = await A.call('POST', `/api/academy/replay/sessions/${S.s2.id}/stop`, { token: S.room2.teacher });
  A.expect(stop, 200);
  assert.ok(fs.existsSync(path.join(JOBS, `${S.s2.session_key}.stop`)));
  assert.strictEqual(stop.body.session.status, 'queued', 'engine yang hidup yang menutup sesi');
  engine.status(S.s2.session_key, { state: 'rejected', sent: 0, total: 0, note: 'Dihentikan guru sebelum mulai' });
  const after = await A.call('GET', `/api/academy/replay/sessions/${S.s2.id}`, { token: S.room2.teacher });
  assert.strictEqual(after.body.session.status, 'rejected');
  A.expect(await A.call('POST', `/api/academy/replay/sessions/${S.s2.id}/stop`, { token: S.room2.teacher }), 409);

  engine.beat({ alive: false });
  const s3 = await A.call('POST', `/api/academy/replay/sessions/${S.s3.id}/stop`, { token: S.room.teacher });
  A.expect(s3, 200);
  assert.strictEqual(s3.body.session.status, 'stopped');
  assert.match(s3.body.session.note, /tidak aktif/);
  engine.beat();
});

test('stop-all is for admins only and is audited', async () => {
  const r = await start(S.room3.teacher, { class_id: S.room3.classId, scenario_id: SCN, speed: 'normal' });
  A.expect(r, 201);
  A.expect(await A.call('POST', '/api/academy/replay/stop-all', { token: S.room3.teacher }), 403);
  const all = await A.call('POST', '/api/academy/replay/stop-all', { token: S.room.admin });
  A.expect(all, 200);
  assert.strictEqual(all.body.requested, 1);
  assert.ok(fs.existsSync(path.join(JOBS, 'STOP-ALL')));
  const audit = await A.call('GET', '/api/academy/audit', { token: S.room.admin });
  assert.ok(audit.body.audit.some((a) => a.action === 'replay.stop_all'));
});
