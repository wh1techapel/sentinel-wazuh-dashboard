'use strict';
// Tahap 2 (investigasi SOC) lewat HTTP: triase per workspace, bukti massal, isian laporan insiden, umpan balik guru,
// rotasi alerts.json, dan pengecualian data demo. Tes berurutan dan berbagi state.
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const { startAcademy, attackAlerts } = require('./helpers/academy');

let A;
const S = {};
const ALERTS = attackAlerts('1731400000');
const ID = {
  fail1: '1731400000.101', fail2: '1731400000.102', fail3: '1731400000.103',
  brute: '1731400000.200', login: '1731400000.300', fim: '1731400000.400',
};
const WINDOW = { hours: 24, limit: 1000, agent: 'all' };

before(async () => {
  A = await startAcademy({ alerts: ALERTS });
  S.room = await A.classroom({ teacher: 'guru.a', className: 'XI TJKT 1', students: ['siswa.a', 'siswa.b'] });
  S.a = S.room.students['siswa.a'];
  S.b = S.room.students['siswa.b'];
  S.room2 = await A.classroom({ teacher: 'guru.b', className: 'XI TJKT 2', students: ['siswa.z'], admin: S.room.admin });
});
after(() => A.close());

test('triage marks are saved per student, from Wazuh data only', async () => {
  const r = await A.call('PUT', '/api/workspace/triage', {
    token: S.a.token, body: { ...WINDOW, alert_ids: [ID.fail1, ID.fail2, 'rekaan.1'], status: 'false_positive', note: 'pengujian admin' },
  });
  A.expect(r, 200);
  assert.strictEqual(r.body.updated, 2);
  assert.deepStrictEqual(r.body.missing, ['rekaan.1']);
  assert.strictEqual(r.body.marks[ID.fail1].status, 'false_positive');

  const marks = await A.call('GET', `/api/workspace/triage?since=${new Date(Date.now() - 86400e3).toISOString()}`, { token: S.a.token });
  assert.deepStrictEqual(Object.keys(marks.body.marks).sort(), [ID.fail1, ID.fail2]);
  assert.strictEqual(marks.body.marks[ID.fail2].note, 'pengujian admin');

  const other = await A.call('GET', '/api/workspace/triage', { token: S.b.token });
  assert.deepStrictEqual(other.body.marks, {}, 'another student sees none of these marks');

  const demo = await A.call('PUT', '/api/workspace/triage', { token: S.room.teacher, body: { ...WINDOW, alert_ids: ['demo-1'], status: 'benign' } });
  assert.strictEqual(demo.body.updated, 0, 'static demo alerts can never be triaged');
});

test('triage can be changed, cleared, listed and is validated', async () => {
  A.expect(await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { ...WINDOW, alert_ids: [ID.fail2], status: 'true_positive' } }), 200);
  const cleared = await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { alert_ids: [ID.fail1], status: null } });
  assert.strictEqual(cleared.body.cleared, 1);
  A.expect(await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { ...WINDOW, alert_ids: [ID.fail1], status: 'mungkin' } }), 400);
  A.expect(await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { ...WINDOW, alert_ids: [], status: 'benign' } }), 400);
  const many = Array.from({ length: 201 }, (_, i) => `x.${i}`);
  A.expect(await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { ...WINDOW, alert_ids: many, status: 'benign' } }), 400);

  const list = await A.call('GET', '/api/workspace/triage/list', { token: S.a.token });
  A.expect(list, 200);
  assert.deepStrictEqual(list.body.items.map((i) => i.alert_id), [ID.fail2]);
  assert.strictEqual(list.body.items[0].alert.rule_id, '5710');
  assert.match(list.body.items[0].alert.full_log, /Invalid user u2/);
  assert.strictEqual(list.body.summary.true_positive, 1);
  assert.strictEqual(list.body.summary.total, 1);
});

test('bulk evidence adds what exists, skips the rest, and marks new evidence as investigating', async () => {
  const c = await A.call('POST', '/api/workspace/cases', { token: S.a.token, body: { title: 'Brute force SSH dari 10.99.0.50' } });
  A.expect(c, 201);
  S.caseA = c.body.case.id;
  const bulk = await A.call('POST', `/api/workspace/cases/${S.caseA}/evidence/bulk`, {
    token: S.a.token, body: { ...WINDOW, alert_ids: [ID.fail1, ID.fail2, ID.fail3, ID.brute, ID.login, 'rekaan.2', 'demo-2'], note: 'Semua alert IP ini' },
  });
  A.expect(bulk, 201);
  assert.strictEqual(bulk.body.added.length, 5);
  assert.deepStrictEqual(bulk.body.skipped.map((s) => s.alert_id).sort(), ['demo-2', 'rekaan.2']);

  const again = await A.call('POST', `/api/workspace/cases/${S.caseA}/evidence/bulk`, { token: S.a.token, body: { ...WINDOW, alert_ids: [ID.brute] } });
  A.expect(again, 200);
  assert.strictEqual(again.body.skipped[0].reason, 'sudah ada di kasus ini');
  const tooMany = Array.from({ length: 51 }, (_, i) => `x.${i}`);
  A.expect(await A.call('POST', `/api/workspace/cases/${S.caseA}/evidence/bulk`, { token: S.a.token, body: { ...WINDOW, alert_ids: tooMany } }), 400);
  A.expect(await A.call('POST', `/api/workspace/cases/${S.caseA}/evidence/bulk`, { token: S.b.token, body: { ...WINDOW, alert_ids: [ID.fim] } }), 404);

  const marks = (await A.call('GET', '/api/workspace/triage', { token: S.a.token })).body.marks;
  assert.strictEqual(marks[ID.fail2].status, 'true_positive', 'an existing triage decision is kept');
  assert.strictEqual(marks[ID.brute].status, 'investigating', 'new evidence becomes "investigating"');
  assert.strictEqual(marks[ID.login].status, 'investigating');
});

test('incident report fields are stored and validated', async () => {
  const r = await A.call('PATCH', `/api/workspace/cases/${S.caseA}`, {
    token: S.a.token,
    body: {
      category: 'brute_force', confidence: 'high', severity: 'high', verdict: 'true_positive',
      summary: 'Brute force SSH berhasil.', impact: 'Akun labuser dikuasai; /etc/passwd diubah.', recommendation: 'Blokir IP, reset akun.',
    },
  });
  A.expect(r, 200);
  assert.strictEqual(r.body.case.category, 'brute_force');
  assert.strictEqual(r.body.case.confidence, 'high');
  assert.match(r.body.case.impact, /labuser/);
  A.expect(await A.call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.a.token, body: { category: 'hacking' } }), 400);
  A.expect(await A.call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.a.token, body: { confidence: 'yakin' } }), 400);
  A.expect(await A.call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.a.token, body: { category: null } }), 200);
  A.expect(await A.call('PATCH', `/api/workspace/cases/${S.caseA}`, { token: S.a.token, body: { category: 'brute_force', status: 'closed' } }), 200);
});

test('the class teacher gives feedback; the student reads it but cannot write or delete reviewed work', async () => {
  const uid = S.a.id;
  const rev = await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, {
    token: S.room.teacher, body: { kind: 'revision', body: 'Jelaskan bagaimana penyerang mendapat kata sandi labuser.' },
  });
  A.expect(rev, 201);
  assert.strictEqual(rev.body.case.review_state, 'revision');
  S.revisionId = rev.body.feedback.id;

  const own = await A.call('GET', `/api/workspace/cases/${S.caseA}`, { token: S.a.token });
  assert.strictEqual(own.body.case.feedback.length, 1);
  assert.strictEqual(own.body.case.feedback[0].author_name, 'Guru guru.a');
  assert.strictEqual(own.body.case.feedback[0].kind, 'revision');
  const list = await A.call('GET', '/api/workspace/cases', { token: S.a.token });
  assert.strictEqual(list.body.cases[0].feedback_count, 1);
  assert.strictEqual(list.body.cases[0].review_state, 'revision');

  A.expect(await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, { token: S.a.token, body: { kind: 'approved' } }), 403);
  A.expect(await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, { token: S.room2.teacher, body: { kind: 'comment', body: 'x' } }), 404);
  A.expect(await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, { token: S.room.teacher, body: { kind: 'comment', body: '   ' } }), 400);
  A.expect(await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, { token: S.room.teacher, body: { kind: 'nilai', body: '100' } }), 400);
  A.expect(await A.call('DELETE', `/api/workspace/cases/${S.caseA}`, { token: S.a.token }), 409);

  const ok = await A.call('POST', `/api/academy/review/users/${uid}/cases/${S.caseA}/feedback`, { token: S.room.teacher, body: { kind: 'approved', body: '' } });
  A.expect(ok, 201);
  assert.strictEqual(ok.body.case.review_state, 'approved');

  A.expect(await A.call('DELETE', `/api/academy/review/feedback/${S.revisionId}`, { token: S.room2.teacher }), 404);
  A.expect(await A.call('DELETE', `/api/academy/review/feedback/${S.revisionId}`, { token: S.room.teacher }), 204);
  const after2 = await A.call('GET', `/api/workspace/cases/${S.caseA}`, { token: S.a.token });
  assert.deepStrictEqual(after2.body.case.feedback.map((f) => f.kind), ['approved']);
});

test('teacher review shows triage and review progress per student, and is audited', async () => {
  const cls = await A.call('GET', `/api/academy/review/classes/${S.room.classId}`, { token: S.room.teacher });
  A.expect(cls, 200);
  const a = cls.body.students.find((s) => s.username === 'siswa.a');
  assert.deepStrictEqual(
    [a.triage_total, a.triage_tp, a.triage_fp, a.cases_closed, a.cases_reviewed],
    [5, 1, 0, 1, 1],
  );
  const user = await A.call('GET', `/api/academy/review/users/${S.a.id}`, { token: S.room.teacher });
  assert.strictEqual(user.body.triage.summary.total, 5);
  assert.strictEqual(user.body.triage.items.length, 5);
  const audit = await A.call('GET', '/api/academy/audit', { token: S.room.admin });
  assert.ok(audit.body.audit.some((x) => x.action === 'review.feedback' && x.actor_username === 'guru.a'));
});

test('after alerts.json rotates, evidence, triage and the report data stay readable', async () => {
  A.writeAlerts(attackAlerts('1731500000')); // hari berikutnya: id baru, alert lama sudah tidak ada
  // alertsService menahan hasil yang sama minimal 3 detik walau berkas berubah (MIN_CACHE_MS).
  await new Promise((resolve) => { setTimeout(resolve, 3200); });
  const alerts = await A.call('GET', '/api/alerts?hours=24&limit=1000', { token: S.a.token });
  assert.ok(!alerts.body.alerts.some((x) => x.id === ID.brute), 'the old alert is gone from the live data');

  const c = await A.call('GET', `/api/workspace/cases/${S.caseA}`, { token: S.a.token });
  assert.strictEqual(c.body.case.evidence.length, 5);
  const brute = c.body.case.evidence.find((e) => e.alert_id === ID.brute);
  assert.match(brute.alert.full_log, /Invalid user test/);
  assert.match(brute.alert.correlation.previous_output, /Invalid user root/);
  assert.strictEqual(brute.alert.rule_id, '5712');

  const list = await A.call('GET', '/api/workspace/triage/list', { token: S.a.token });
  assert.strictEqual(list.body.items.length, 5);
  assert.ok(list.body.items.every((i) => i.alert && i.alert.rule_id), 'every triage entry keeps its alert snapshot');

  const review = await A.call('GET', `/api/academy/review/users/${S.a.id}/cases/${S.caseA}`, { token: S.room.teacher });
  assert.strictEqual(review.body.case.evidence.length, 5);

  A.expect(await A.call('POST', `/api/workspace/cases/${S.caseA}/evidence`, { token: S.a.token, body: { ...WINDOW, alert_id: ID.fim } }), 404);
  const fresh = await A.call('PUT', '/api/workspace/triage', { token: S.a.token, body: { ...WINDOW, alert_ids: ['1731500000.200'], status: 'escalated' } });
  assert.strictEqual(fresh.body.updated, 1, 'new alerts after rotation can be triaged as usual');
});

test('workspace history records triage and bulk evidence', async () => {
  const act = await A.call('GET', '/api/workspace/activity', { token: S.a.token });
  const actions = act.body.activity.map((x) => x.action);
  for (const a of ['triage.set', 'triage.clear', 'evidence.add_bulk']) assert.ok(actions.includes(a), `history has ${a}`);
  const bulk = act.body.activity.find((x) => x.action === 'evidence.add_bulk');
  assert.strictEqual(bulk.detail.count, 5);
});

test('without a Replay Engine configured, the replay page says so and nothing can be started', async () => {
  const info = await A.call('GET', '/api/academy/replay', { token: S.room.teacher });
  A.expect(info, 200);
  assert.strictEqual(info.body.enabled, false);
  assert.deepStrictEqual(info.body.scenarios, []);
  const start = await A.call('POST', '/api/academy/replay/sessions', {
    token: S.room.teacher, body: { class_id: S.room.classId, scenario_id: 'ssh-bruteforce-lab-server', speed: 'normal' },
  });
  A.expect(start, 503);
  assert.strictEqual(start.body.code, 'replay_disabled');
  A.expect(await A.call('GET', '/api/academy/replay', { token: S.a.token }), 403);
  const alerts = await A.call('GET', '/api/alerts?hours=24', { token: S.a.token });
  assert.ok(alerts.body.alerts.every((a) => a.replay === undefined), 'tanpa engine tidak ada label latihan');
});
