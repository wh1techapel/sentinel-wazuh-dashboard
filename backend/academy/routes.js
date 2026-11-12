'use strict';

// Route Academy: profil dan preferensi (/api/me), Personal SOC Workspace (/api/workspace),
// serta manajemen kelas dan tinjauan guru (/api/academy). Semua batas akses ditegakkan di sini dan di store.

const express = require('express');
const fs = require('fs');
const {
  bad, notFound, forbidden, conflict, text, pathId, bodyId, oneOf, flag, clampInt, isUniqueViolation,
} = require('./http');
const { generatePassword, USERNAME_RE } = require('./auth');

const ROLES = ['admin', 'teacher', 'student'];
const CASE_STATUS = ['open', 'closed'];
const CASE_SEVERITY = ['low', 'medium', 'high', 'critical'];
const CASE_VERDICT = ['undetermined', 'true_positive', 'false_positive', 'benign'];
const CASE_CATEGORY = ['brute_force', 'unauthorized_access', 'reconnaissance', 'web_attack', 'malware', 'dos', 'integrity',
  'policy_violation', 'other'];
const CASE_CONFIDENCE = ['low', 'medium', 'high'];
const TRIAGE_STATUS = ['investigating', 'true_positive', 'false_positive', 'benign', 'escalated'];
const FEEDBACK_KIND = ['comment', 'approved', 'revision'];
const QUERY_PATHS = ['/', '/alerts', '/attackers', '/mitre', '/agents'];

const LIMITS = {
  queries: 50, cases: 500, notesPerCase: 200, evidencePerCase: 100, bulkStudents: 100,
  triageBatch: 200, evidenceBatch: 50,
};

// ── Preferensi: hanya kunci dan nilai yang dikenal dashboard ──────────────────
const PREFERENCE_RULES = {
  refreshSec: (v) => [5, 10, 30, 60, 0].includes(v),
  hours: (v) => [1, 6, 24, 72, 168].includes(v),
  limit: (v) => [500, 1000, 2000].includes(v),
  tz: (v) => ['WIB', 'WITA', 'WIT'].includes(v),
  dataSource: (v) => ['real', 'demo'].includes(v),
  agentScope: (v) => typeof v === 'string' && /^(all|\d{1,5})$/.test(v),
  sidebar: (v) => ['full', 'rail'].includes(v),
};

function sanitizePreferences(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw bad('Preferensi harus berupa objek');
  const out = {};
  for (const [key, valid] of Object.entries(PREFERENCE_RULES)) {
    if (input[key] !== undefined && valid(input[key])) out[key] = input[key];
  }
  return out;
}

// ── Filter tersimpan: path halaman dashboard + query string yang dinormalkan ──
function normalizeQuery(value) {
  if (typeof value !== 'string') throw bad('Query filter tidak valid');
  if (value.length > 1000) throw bad('Query filter terlalu panjang');
  const input = new URLSearchParams(value.startsWith('?') ? value.slice(1) : value);
  const out = new URLSearchParams();
  for (const [k, v] of input) {
    if (!/^[a-z_]{1,20}$/.test(k) || v.length > 300) throw bad('Query filter tidak valid');
    if (k !== 'id') out.append(k, v); // detail alert yang sedang terbuka tidak ikut disimpan
  }
  return out.toString();
}

// ── Snapshot bukti (ADR-08): field yang di-whitelist, teks panjang dipotong ──
const SNAPSHOT_FIELDS = [
  'id', 'timestamp', 'rule_id', 'rule_description', 'rule_level', 'rule_groups', 'synthetic',
  'source_ip', 'source_port', 'has_source_ip', 'has_external_ip', 'source_country', 'source_city',
  'destination_ip', 'destination_source', 'destination_port', 'destination_host', 'protocol', 'service', 'port',
  'mitre_technique', 'mitre_id', 'mitre_tactic', 'location', 'log_host',
  'agent_id', 'agent_name', 'agent_ip', 'agent_is_manager', 'replay',
];
const clip = (s, n) => (typeof s === 'string' && s.length > n ? `${s.slice(0, n)}…` : s);

function snapshotAlert(a) {
  const s = {};
  for (const key of SNAPSHOT_FIELDS) {
    if (a[key] === undefined) continue;
    s[key] = typeof a[key] === 'string' ? clip(a[key], 500) : a[key];
  }
  if (a.scenario) {
    const { code, name, threat, reason, log_source: logSource, rule_kind: ruleKind } = a.scenario;
    s.scenario = { code, name, threat, reason, log_source: logSource, rule_kind: ruleKind };
  }
  if (typeof a.full_log === 'string') s.full_log = clip(a.full_log, 8000);
  if (a.correlation) {
    s.correlation = {
      frequency: a.correlation.frequency ?? null,
      evidence_lines: a.correlation.evidence_lines ?? null,
      truncated: !!a.correlation.truncated,
      previous_output: clip(a.correlation.previous_output ?? null, 4000),
    };
  }
  return s;
}

// Snapshot ringkas untuk triase (ADR-13): cukup untuk daftar dan tinjauan guru setelah rotasi, tanpa log panjang.
function triageSnapshot(a) {
  return {
    id: a.id,
    timestamp: a.timestamp,
    rule_id: a.rule_id,
    rule_description: clip(a.rule_description, 300),
    rule_level: a.rule_level,
    source_ip: a.source_ip,
    has_source_ip: a.has_source_ip,
    agent_id: a.agent_id,
    agent_name: a.agent_name,
    service: a.service,
    mitre_id: a.mitre_id || [],
    mitre_technique: a.mitre_technique || [],
    scenario: a.scenario ? { code: a.scenario.code, name: a.scenario.name } : null,
    synthetic: !!a.synthetic,
    ...(a.replay ? { replay: a.replay } : {}),
    full_log: clip(a.full_log, 500),
  };
}

const isoOf = (ts) => {
  const t = Date.parse(ts);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
};

// Daftar id alert dari body: teks, unik, dibatasi jumlahnya.
function alertIdList(value, max) {
  if (!Array.isArray(value) || !value.length) throw bad('Pilih minimal satu alert');
  const ids = [...new Set(value.map((v) => (typeof v === 'string' ? v.trim() : '')).filter(Boolean))];
  if (!ids.length || ids.some((id) => id.length > 120)) throw bad('Id alert tidak valid');
  if (ids.length > max) throw bad(`Maksimal ${max} alert sekali proses`);
  return ids;
}

// Alert diambil server dari data Wazuh dengan rentang yang sama seperti yang dipakai browser. Data contoh (demo)
// tidak pernah ikut: hanya alertsService (alerts.json) yang dibaca (prinsip "alert lahir dari Wazuh").
async function lookupAlerts(alertsService, body, ids) {
  const hours = clampInt(body.hours, 1, 168, 24);
  const limit = clampInt(body.limit, 1, 5000, 1000);
  const rawAgent = String(body.agent ?? 'all');
  const agentId = /^(all|\d{1,5})$/.test(rawAgent) ? rawAgent : 'all';
  const { alerts } = await alertsService.getAlerts({ hours, limit, agentId });
  const wanted = new Set(ids);
  const found = new Map();
  for (const a of alerts) if (wanted.has(String(a.id))) found.set(String(a.id), a);
  return found;
}

function parseUsername(value) {
  const username = text(value, { field: 'Username', min: 3, max: 32 }).toLowerCase();
  if (!USERNAME_RE.test(username)) {
    throw bad('Username 3–32 karakter: huruf kecil, angka, titik, garis bawah, strip; diawali dan diakhiri huruf/angka');
  }
  return username;
}

// ════════════════════════════════════════════════════════════════════════════
function meRouter({ store, authenticate, authenticatePending }) {
  const r = express.Router();
  r.get('/', authenticatePending, (req, res) => res.json({ user: req.user }));
  r.get('/preferences', authenticate, (req, res) => res.json(store.getPreferences(req.user.id)));
  r.put('/preferences', authenticate, (req, res) => {
    const data = sanitizePreferences((req.body || {}).data);
    res.json(store.setPreferences(req.user.id, data));
  });
  return r;
}

// ════════════════════════════════════════════════════════════════════════════
function workspaceRouter({ store, authenticate, alertsService }) {
  const r = express.Router();
  r.use(authenticate);

  const uid = (req) => req.user.id;
  const ownCase = (req, id = req.params.id) => {
    const c = store.caseOf(uid(req), pathId(id));
    if (!c) throw notFound('Kasus tidak ditemukan');
    return c;
  };

  // ── Filter tersimpan ──
  r.get('/queries', (req, res) => res.json({ queries: store.listQueries(uid(req)) }));
  r.post('/queries', (req, res) => {
    const body = req.body || {};
    const name = text(body.name, { field: 'Nama filter', min: 1, max: 60 });
    const path = oneOf(body.path, QUERY_PATHS, 'Halaman');
    const query = normalizeQuery(body.query ?? '');
    if (store.countQueries(uid(req)) >= LIMITS.queries) throw bad(`Maksimal ${LIMITS.queries} filter tersimpan`);
    const id = store.createQuery(uid(req), { name, path, query });
    store.logActivity(uid(req), 'query.save', { detail: { name } });
    res.status(201).json({ query: store.listQueries(uid(req)).find((q) => q.id === id) });
  });
  r.delete('/queries/:id', (req, res) => {
    if (!store.deleteQuery(uid(req), pathId(req.params.id))) throw notFound('Filter tidak ditemukan');
    store.logActivity(uid(req), 'query.delete');
    res.status(204).end();
  });

  // ── Kasus ──
  r.get('/cases', (req, res) => res.json({ cases: store.listCases(uid(req)) }));
  r.post('/cases', (req, res) => {
    const title = text((req.body || {}).title, { field: 'Judul kasus', min: 1, max: 120 });
    if (store.countCases(uid(req)) >= LIMITS.cases) throw bad(`Batas ${LIMITS.cases} kasus tercapai`);
    const id = store.createCase(uid(req), { title });
    store.logActivity(uid(req), 'case.create', { case_id: id, detail: { title } });
    res.status(201).json({ case: store.caseDetail(uid(req), id) });
  });
  r.get('/cases/:id', (req, res) => {
    const c = store.caseDetail(uid(req), pathId(req.params.id));
    if (!c) throw notFound('Kasus tidak ditemukan');
    res.json({ case: c });
  });
  r.patch('/cases/:id', (req, res) => {
    const c = ownCase(req);
    const body = req.body || {};
    const f = {};
    if ('title' in body) f.title = text(body.title, { field: 'Judul kasus', min: 1, max: 120 });
    if ('status' in body) f.status = oneOf(body.status, CASE_STATUS, 'Status');
    if ('severity' in body) f.severity = body.severity === null ? null : oneOf(body.severity, CASE_SEVERITY, 'Severity');
    if ('verdict' in body) f.verdict = oneOf(body.verdict, CASE_VERDICT, 'Penilaian');
    if ('category' in body) f.category = body.category === null ? null : oneOf(body.category, CASE_CATEGORY, 'Kategori');
    if ('confidence' in body) f.confidence = body.confidence === null ? null : oneOf(body.confidence, CASE_CONFIDENCE, 'Keyakinan');
    if ('summary' in body) f.summary = text(body.summary ?? '', { field: 'Kesimpulan', max: 20000, multiline: true });
    if ('impact' in body) f.impact = text(body.impact ?? '', { field: 'Dampak', max: 20000, multiline: true });
    if ('recommendation' in body) {
      f.recommendation = text(body.recommendation ?? '', { field: 'Rekomendasi', max: 20000, multiline: true });
    }
    if (!Object.keys(f).length) throw bad('Tidak ada perubahan');
    store.updateCase(uid(req), c.id, f);
    let action = 'case.update';
    if (f.status && f.status !== c.status) action = f.status === 'closed' ? 'case.close' : 'case.reopen';
    store.logActivity(uid(req), action, { case_id: c.id, detail: { title: f.title || c.title, fields: Object.keys(f) } });
    res.json({ case: store.caseDetail(uid(req), c.id) });
  });
  r.delete('/cases/:id', (req, res) => {
    const c = ownCase(req);
    // Kasus yang sudah diberi umpan balik guru adalah catatan belajar bersama; tidak bisa dihapus siswa (ADR-15).
    if (store.caseHasFeedback(c.id)) throw conflict('Kasus yang sudah ditinjau guru tidak bisa dihapus. Tutup saja kasusnya.');
    store.deleteCase(uid(req), c.id);
    store.logActivity(uid(req), 'case.delete', { case_id: c.id, detail: { title: c.title } });
    res.status(204).end();
  });

  // ── Catatan ──
  r.post('/cases/:id/notes', (req, res) => {
    const c = ownCase(req);
    const body = text((req.body || {}).body, { field: 'Catatan', min: 1, max: 5000, multiline: true });
    if (store.countNotes(c.id) >= LIMITS.notesPerCase) throw bad(`Maksimal ${LIMITS.notesPerCase} catatan per kasus`);
    const id = store.addNote(c.id, body);
    store.touchCase(c.id);
    store.logActivity(uid(req), 'note.add', { case_id: c.id, detail: { title: c.title } });
    res.status(201).json({ note: store.noteById(id) });
  });
  r.patch('/notes/:id', (req, res) => {
    const note = store.noteOf(uid(req), pathId(req.params.id));
    if (!note) throw notFound('Catatan tidak ditemukan');
    const body = text((req.body || {}).body, { field: 'Catatan', min: 1, max: 5000, multiline: true });
    store.updateNote(note.id, body);
    store.touchCase(note.case_id);
    store.logActivity(uid(req), 'note.update', { case_id: note.case_id });
    res.json({ note: store.noteById(note.id) });
  });
  r.delete('/notes/:id', (req, res) => {
    const note = store.noteOf(uid(req), pathId(req.params.id));
    if (!note) throw notFound('Catatan tidak ditemukan');
    store.deleteNote(note.id);
    store.touchCase(note.case_id);
    store.logActivity(uid(req), 'note.delete', { case_id: note.case_id });
    res.status(204).end();
  });

  // ── Bukti: server mengambil alert dari data Wazuh, browser hanya mengirim id-nya ──
  r.post('/cases/:id/evidence', async (req, res) => {
    const c = ownCase(req);
    const body = req.body || {};
    const alertId = text(body.alert_id, { field: 'Alert', min: 1, max: 120 });
    const note = text(body.note ?? '', { field: 'Catatan bukti', max: 2000, multiline: true });
    if (store.countEvidence(c.id) >= LIMITS.evidencePerCase) throw bad(`Maksimal ${LIMITS.evidencePerCase} bukti per kasus`);
    if (store.hasEvidence(c.id, alertId)) throw conflict('Alert ini sudah menjadi bukti di kasus tersebut');

    const alert = (await lookupAlerts(alertsService, body, [alertId])).get(alertId);
    if (!alert) throw notFound('Alert tidak ditemukan di data Wazuh saat ini. Muat ulang data, lalu coba lagi.');

    let id;
    try {
      id = store.addEvidence(c.id, { alert_id: alertId, alert_ts: isoOf(alert.timestamp), snapshot: snapshotAlert(alert), note });
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict('Alert ini sudah menjadi bukti di kasus tersebut');
      throw err;
    }
    // Alert yang dijadikan bukti sedang diselidiki, kecuali siswa sudah memberinya status lain (ADR-13).
    store.setTriageIfAbsent(uid(req), {
      alert_id: alertId, status: 'investigating', alert_ts: isoOf(alert.timestamp), snapshot: triageSnapshot(alert),
    });
    store.touchCase(c.id);
    store.logActivity(uid(req), 'evidence.add', {
      case_id: c.id, detail: { title: c.title, alert_id: alertId, rule_id: alert.rule_id ?? null },
    });
    res.status(201).json({ evidence: store.evidenceById(id) });
  });
  // Banyak alert sekaligus (dari halaman Penyerang, MITRE ATT&CK, Agents). Alert yang sudah ada di kasus atau tidak
  // ditemukan di data Wazuh dilewati dan dilaporkan, bukan membatalkan seluruh permintaan.
  r.post('/cases/:id/evidence/bulk', async (req, res) => {
    const c = ownCase(req);
    const body = req.body || {};
    const ids = alertIdList(body.alert_ids, LIMITS.evidenceBatch);
    const note = text(body.note ?? '', { field: 'Catatan bukti', max: 2000, multiline: true });
    const room = LIMITS.evidencePerCase - store.countEvidence(c.id);
    const found = await lookupAlerts(alertsService, body, ids);

    const added = [];
    const skipped = [];
    store.transaction(() => {
      for (const alertId of ids) {
        const alert = found.get(alertId);
        if (!alert) { skipped.push({ alert_id: alertId, reason: 'tidak ditemukan di data Wazuh saat ini' }); continue; }
        if (store.hasEvidence(c.id, alertId)) { skipped.push({ alert_id: alertId, reason: 'sudah ada di kasus ini' }); continue; }
        if (added.length >= room) { skipped.push({ alert_id: alertId, reason: `batas ${LIMITS.evidencePerCase} bukti per kasus` }); continue; }
        const evId = store.addEvidence(c.id, { alert_id: alertId, alert_ts: isoOf(alert.timestamp), snapshot: snapshotAlert(alert), note });
        store.setTriageIfAbsent(uid(req), {
          alert_id: alertId, status: 'investigating', alert_ts: isoOf(alert.timestamp), snapshot: triageSnapshot(alert),
        });
        added.push(evId);
      }
    });
    if (added.length) {
      store.touchCase(c.id);
      store.logActivity(uid(req), 'evidence.add_bulk', { case_id: c.id, detail: { title: c.title, count: added.length } });
    }
    res.status(added.length ? 201 : 200).json({ added: added.map((id) => store.evidenceById(id)), skipped });
  });

  // ── Triase per workspace (ADR-13) ──
  r.get('/triage', (req, res) => {
    const since = typeof req.query.since === 'string' && isoOf(req.query.since) ? isoOf(req.query.since) : null;
    res.json({ marks: store.triageMarks(uid(req), since) });
  });
  r.get('/triage/list', (req, res) => {
    const status = req.query.status ? oneOf(req.query.status, TRIAGE_STATUS, 'Status triase') : null;
    res.json({
      items: store.triageList(uid(req), { status, limit: clampInt(req.query.limit, 1, 1000, 200) }),
      summary: store.triageSummary(uid(req)),
    });
  });
  // status null = kembalikan ke "Baru" (hapus tanda). Selain itu alert diambil dari data Wazuh dan disimpan ringkas.
  r.put('/triage', async (req, res) => {
    const body = req.body || {};
    const ids = alertIdList(body.alert_ids, LIMITS.triageBatch);
    const status = body.status === null ? null : oneOf(body.status, TRIAGE_STATUS, 'Status triase');
    const note = text(body.note ?? '', { field: 'Catatan triase', max: 500 });

    if (status === null) {
      const cleared = store.clearTriage(uid(req), ids);
      store.logActivity(uid(req), 'triage.clear', { detail: { count: cleared } });
      return res.json({ updated: 0, cleared, missing: [], marks: {} });
    }

    const found = await lookupAlerts(alertsService, body, ids);
    const missing = ids.filter((id) => !found.has(id));
    const marks = {};
    store.transaction(() => {
      for (const [alertId, alert] of found) {
        store.setTriage(uid(req), {
          alert_id: alertId, status, note, alert_ts: isoOf(alert.timestamp), snapshot: triageSnapshot(alert),
        });
        marks[alertId] = store.triageOf(uid(req), alertId);
      }
    });
    if (found.size) {
      store.logActivity(uid(req), 'triage.set', {
        detail: { status, count: found.size, ...(found.size === 1 ? { rule_id: [...found.values()][0].rule_id ?? null } : {}) },
      });
    }
    return res.json({ updated: found.size, cleared: 0, missing, marks });
  });

  r.patch('/evidence/:id', (req, res) => {
    const ev = store.evidenceOf(uid(req), pathId(req.params.id));
    if (!ev) throw notFound('Bukti tidak ditemukan');
    const note = text((req.body || {}).note ?? '', { field: 'Catatan bukti', max: 2000, multiline: true });
    store.updateEvidenceNote(ev.id, note);
    store.touchCase(ev.case_id);
    store.logActivity(uid(req), 'evidence.update', { case_id: ev.case_id });
    res.json({ evidence: store.evidenceById(ev.id) });
  });
  r.delete('/evidence/:id', (req, res) => {
    const ev = store.evidenceOf(uid(req), pathId(req.params.id));
    if (!ev) throw notFound('Bukti tidak ditemukan');
    store.deleteEvidence(ev.id);
    store.touchCase(ev.case_id);
    store.logActivity(uid(req), 'evidence.remove', { case_id: ev.case_id, detail: { alert_id: ev.alert_id } });
    res.status(204).end();
  });

  // ── Riwayat pribadi ──
  r.get('/activity', (req, res) => {
    res.json({ activity: store.listActivity(uid(req), clampInt(req.query.limit, 1, 500, 200)) });
  });

  return r;
}

// ════════════════════════════════════════════════════════════════════════════
function managementRouter({ store, authenticate, requireRole, hashPassword }) {
  const r = express.Router();
  r.use(authenticate, requireRole('admin', 'teacher'));

  const isAdmin = (req) => req.user.role === 'admin';
  const ownClassIds = (req) => store.classIdsOfTeacher(req.user.id);

  // Kelas yang boleh dikelola pemohon. Guru tidak diberi tahu kelas guru lain ada (404).
  function classFor(req, classId) {
    const cls = store.classById(classId);
    if (!cls || (!isAdmin(req) && cls.teacher_id !== req.user.id)) throw notFound('Kelas tidak ditemukan');
    return cls;
  }

  // Akun yang boleh dikelola pemohon: admin semua akun, guru hanya siswa di kelasnya.
  function managedUser(req, userId) {
    const u = store.userById(userId);
    if (!u) throw notFound('Akun tidak ditemukan');
    if (isAdmin(req)) return u;
    if (u.role !== 'student' || !u.class_id || !ownClassIds(req).includes(u.class_id)) throw notFound('Akun tidak ditemukan');
    return u;
  }

  function teacherFromBody(value) {
    const id = bodyId(value, 'Guru');
    const t = store.userById(id);
    if (!t || t.role !== 'teacher' || !t.active) throw bad('Guru tidak ditemukan atau tidak aktif');
    return t.id;
  }

  // ── Kelas ──
  r.get('/classes', (req, res) => {
    res.json({ classes: isAdmin(req) ? store.listClasses() : store.listClasses({ teacherId: req.user.id }) });
  });
  r.post('/classes', (req, res) => {
    const body = req.body || {};
    const name = text(body.name, { field: 'Nama kelas', min: 1, max: 60 });
    let teacherId = isAdmin(req) ? null : req.user.id;
    if (isAdmin(req) && body.teacher_id !== undefined && body.teacher_id !== null && body.teacher_id !== '') {
      teacherId = teacherFromBody(body.teacher_id);
    }
    const id = store.createClass({ name, teacher_id: teacherId });
    store.audit(req.user.id, 'class.create', teacherId, { class_id: id, name });
    res.status(201).json({ class: store.classById(id) });
  });
  r.patch('/classes/:id', (req, res) => {
    const cls = classFor(req, pathId(req.params.id));
    const body = req.body || {};
    const f = {};
    if ('name' in body) f.name = text(body.name, { field: 'Nama kelas', min: 1, max: 60 });
    if ('archived' in body) f.archived = flag(body.archived, 'Arsip');
    if ('teacher_id' in body) {
      if (!isAdmin(req)) throw forbidden('Hanya admin yang bisa memindahkan kelas ke guru lain');
      f.teacher_id = body.teacher_id === null ? null : teacherFromBody(body.teacher_id);
    }
    if (!Object.keys(f).length) throw bad('Tidak ada perubahan');
    store.updateClass(cls.id, f);
    store.audit(req.user.id, 'class.update', null, { class_id: cls.id, fields: Object.keys(f) });
    res.json({ class: store.classById(cls.id) });
  });

  // ── Akun ──
  r.get('/users', (req, res) => {
    const role = req.query.role ? oneOf(req.query.role, ROLES, 'Peran') : null;
    if (isAdmin(req)) {
      const classIds = req.query.class_id ? [pathId(req.query.class_id)] : null;
      return res.json({ users: store.listUsers({ role, classIds }) });
    }
    let classIds = ownClassIds(req);
    if (req.query.class_id) {
      const cid = pathId(req.query.class_id);
      if (!classIds.includes(cid)) throw notFound('Kelas tidak ditemukan');
      classIds = [cid];
    }
    return res.json({ users: store.listUsers({ role: 'student', classIds }) });
  });

  r.post('/users', async (req, res) => {
    const body = req.body || {};
    const role = oneOf(body.role ?? 'student', ROLES, 'Peran');
    if (!isAdmin(req) && role !== 'student') throw forbidden('Guru hanya bisa membuat akun siswa');
    const username = parseUsername(body.username);
    const displayName = text(body.display_name, { field: 'Nama lengkap', min: 1, max: 80 });
    const classId = role === 'student' ? classFor(req, bodyId(body.class_id, 'Kelas')).id : null;
    if (store.usernameTaken(username)) throw conflict(`Username ${username} sudah dipakai`);
    const initial = generatePassword();
    let id;
    try {
      id = store.createUser({
        username, display_name: displayName, role, password_hash: await hashPassword(initial),
        must_change_password: true, class_id: classId, created_by: req.user.id,
      });
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict(`Username ${username} sudah dipakai`);
      throw err;
    }
    store.audit(req.user.id, 'user.create', id, { role, class_id: classId });
    res.status(201).json({ user: store.userById(id), initial_password: initial });
  });

  // Tambah banyak siswa sekaligus. Satu baris per siswa: "username, Nama Lengkap". Semua atau tidak sama sekali.
  r.post('/users/bulk', async (req, res) => {
    const body = req.body || {};
    const cls = classFor(req, bodyId(body.class_id, 'Kelas'));
    const raw = text(body.text, { field: 'Daftar siswa', min: 1, max: 20000, multiline: true });
    const lines = raw.split('\n')
      .map((l, i) => ({ line: i + 1, value: l.trim() }))
      .filter((l) => l.value && !l.value.startsWith('#'));
    if (lines.length > LIMITS.bulkStudents) throw bad(`Maksimal ${LIMITS.bulkStudents} siswa sekali tambah`);

    const errors = [];
    const rows = [];
    const seen = new Set();
    for (const { line, value } of lines) {
      const [first, ...rest] = value.split(/[,;\t]/);
      const username = (first || '').trim().toLowerCase();
      const displayName = rest.join(' ').replace(/\s+/g, ' ').trim() || username;
      if (!USERNAME_RE.test(username)) errors.push({ line, error: `Username "${(first || '').trim()}" tidak valid` });
      else if (displayName.length > 80) errors.push({ line, error: 'Nama lengkap maksimal 80 karakter' });
      else if (seen.has(username)) errors.push({ line, error: `Username ${username} muncul dua kali` });
      else if (store.usernameTaken(username)) errors.push({ line, error: `Username ${username} sudah dipakai` });
      else { seen.add(username); rows.push({ username, displayName }); }
    }
    if (errors.length) return res.status(400).json({ error: 'Periksa kembali daftar siswa', code: 'invalid_rows', errors });
    if (!rows.length) throw bad('Daftar siswa kosong');

    const prepared = await Promise.all(rows.map(async (row) => {
      const initial = generatePassword();
      return { ...row, initial, hash: await hashPassword(initial) };
    }));
    let created;
    try {
      created = store.transaction(() => prepared.map((row) => ({
        id: store.createUser({
          username: row.username, display_name: row.displayName, role: 'student', password_hash: row.hash,
          must_change_password: true, class_id: cls.id, created_by: req.user.id,
        }),
        initial_password: row.initial,
      })));
    } catch (err) {
      if (isUniqueViolation(err)) throw conflict('Salah satu username baru saja dipakai. Coba lagi.');
      throw err;
    }
    store.audit(req.user.id, 'user.bulk_create', null, { class_id: cls.id, count: created.length });
    return res.status(201).json({
      created: created.map((c) => ({ user: store.userById(c.id), initial_password: c.initial_password })),
    });
  });

  r.post('/users/:id/reset-password', async (req, res) => {
    const target = managedUser(req, pathId(req.params.id));
    if (target.id === req.user.id) throw bad('Untuk akun sendiri, pakai Ganti kata sandi di Pengaturan');
    const initial = generatePassword();
    store.setPassword(target.id, await hashPassword(initial), true);
    store.revokeUserSessions(target.id);
    store.audit(req.user.id, 'user.reset_password', target.id);
    res.json({ user: store.userById(target.id), initial_password: initial });
  });

  r.patch('/users/:id', (req, res) => {
    const target = managedUser(req, pathId(req.params.id));
    const body = req.body || {};
    const f = {};
    if ('display_name' in body) f.display_name = text(body.display_name, { field: 'Nama lengkap', min: 1, max: 80 });
    if ('active' in body) {
      f.active = flag(body.active, 'Status akun');
      if (target.id === req.user.id && !f.active) throw bad('Akun sendiri tidak bisa dinonaktifkan');
    }
    if ('class_id' in body) {
      if (target.role !== 'student') throw bad('Hanya akun siswa yang punya kelas');
      f.class_id = classFor(req, bodyId(body.class_id, 'Kelas')).id;
    }
    if (!Object.keys(f).length) throw bad('Tidak ada perubahan');
    store.updateUser(target.id, f);
    if (f.active === false) store.revokeUserSessions(target.id);
    store.audit(req.user.id, 'user.update', target.id, { fields: Object.keys(f), ...(f.active !== undefined ? { active: f.active } : {}) });
    res.json({ user: store.userById(target.id) });
  });

  // ── Tinjauan guru: baca saja, terbatas pada kelas sendiri, selalu tercatat di audit ──
  function reviewTarget(req, userId) {
    const u = store.userById(userId);
    if (!u || u.role !== 'student') throw notFound('Siswa tidak ditemukan');
    if (!isAdmin(req) && !(u.class_id && ownClassIds(req).includes(u.class_id))) throw notFound('Siswa tidak ditemukan');
    return u;
  }

  r.get('/review/classes/:id', (req, res) => {
    const cls = classFor(req, pathId(req.params.id));
    store.audit(req.user.id, 'review.class', null, { class_id: cls.id });
    res.json({ class: cls, students: store.classStudentsSummary(cls.id) });
  });
  r.get('/review/users/:id', (req, res) => {
    const u = reviewTarget(req, pathId(req.params.id));
    store.audit(req.user.id, 'review.user', u.id);
    res.json({
      user: u,
      cases: store.listCases(u.id),
      activity: store.listActivity(u.id, 200),
      triage: { summary: store.triageSummary(u.id), items: store.triageList(u.id, { limit: 200 }) },
    });
  });
  r.get('/review/users/:id/cases/:caseId', (req, res) => {
    const u = reviewTarget(req, pathId(req.params.id));
    const c = store.caseDetail(u.id, pathId(req.params.caseId));
    if (!c) throw notFound('Kasus tidak ditemukan');
    store.audit(req.user.id, 'review.case', u.id, { case_id: c.id });
    res.json({ user: u, case: c });
  });

  // Umpan balik guru pada kasus siswa: komentar, disetujui, atau perlu perbaikan. Disimpan terpisah dari tulisan
  // siswa dan tidak pernah mengubahnya (ADR-15).
  r.post('/review/users/:id/cases/:caseId/feedback', (req, res) => {
    const u = reviewTarget(req, pathId(req.params.id));
    const c = store.caseOf(u.id, pathId(req.params.caseId));
    if (!c) throw notFound('Kasus tidak ditemukan');
    const body = req.body || {};
    const kind = oneOf(body.kind ?? 'comment', FEEDBACK_KIND, 'Jenis umpan balik');
    const textBody = text(body.body ?? '', {
      field: 'Umpan balik', min: kind === 'approved' ? 0 : 1, max: 5000, multiline: true,
    });
    const id = store.addFeedback(c.id, req.user.id, { kind, body: textBody });
    store.audit(req.user.id, 'review.feedback', u.id, { case_id: c.id, kind });
    res.status(201).json({ feedback: store.feedbackById(id), case: store.caseDetail(u.id, c.id) });
  });
  r.delete('/review/feedback/:id', (req, res) => {
    const fb = store.feedbackById(pathId(req.params.id));
    if (!fb) throw notFound('Umpan balik tidak ditemukan');
    // Hanya penulisnya (atau admin) yang boleh menghapus, dan guru hanya untuk siswa di kelasnya.
    reviewTarget(req, store.caseOwner(fb.case_id));
    if (!isAdmin(req) && fb.author_id !== req.user.id) throw forbidden('Hanya penulis umpan balik yang bisa menghapusnya');
    store.deleteFeedback(fb.id);
    store.audit(req.user.id, 'review.feedback_delete', store.caseOwner(fb.case_id), { case_id: fb.case_id });
    res.status(204).end();
  });

  r.get('/audit', requireRole('admin'), (req, res) => {
    res.json({ audit: store.listAudit({ limit: clampInt(req.query.limit, 1, 1000, 300) }) });
  });

  return r;
}

// Status operasi untuk admin: kesehatan Replay Engine dan Wazuh Academy, sumber alert, dan backup terakhir.
// Backend sengaja tidak punya akses soket Docker (prinsip hardening), jadi status diturunkan dari yang bisa dibacanya:
// detak engine (engine.json), keterbacaan alerts.json, dan penanda backup yang ditulis skrip backup.
function healthRouter({ authenticate, requireRole, replay, alertsService, env = {} }) {
  const r = express.Router();
  r.use(authenticate, requireRole('admin'));

  r.get('/', async (req, res, next) => {
    try {
      const engine = replay.engineStatus();
      let alerts;
      try {
        // 24h / 500 / all: bentuk yang sama dengan dashboard, jadi ikut memakai cache alih-alih membangun ulang.
        const payload = await alertsService.getAlerts({ hours: 24, limit: 500, agentId: 'all' });
        const meta = payload.meta || {};
        const coverage = meta.coverage || {};
        const why = (meta.read && meta.read.stoppedBecause) || '';
        alerts = {
          readable: coverage.reason !== 'unreadable' && !String(why).startsWith('open-failed'),
          returned: payload.count ?? null,
          synthetic: meta.synthetic ?? null,
          window_hours: meta.window_hours ?? 24,
          coverage,
          file: meta.file || null,
          stopped_because: why || null,
        };
      } catch (e) {
        alerts = { readable: false, error: String((e && e.message) || e) };
      }
      let backup = null;
      try {
        const b = JSON.parse(fs.readFileSync('/data/.last-backup.json', 'utf8'));
        const at = Date.parse(b.at);
        backup = {
          at: b.at || null,
          bytes: Number.isFinite(b.bytes) ? b.bytes : null,
          age_h: Number.isFinite(at) ? Math.round(((Date.now() - at) / 3600000) * 10) / 10 : null,
        };
      } catch { backup = null; }
      res.json({
        mode: 'academy',
        version: env.ACADEMY_VERSION || null,
        env_label: env.SENTINEL_ENV_LABEL || null,
        server_time: new Date().toISOString(),
        engine,
        alerts,
        backup,
      });
    } catch (e) { next(e); }
  });

  return r;
}

module.exports = {
  meRouter, workspaceRouter, managementRouter, healthRouter, sanitizePreferences, normalizeQuery, snapshotAlert, triageSnapshot,
  alertIdList, LIMITS, TRIAGE_STATUS, CASE_CATEGORY,
};
