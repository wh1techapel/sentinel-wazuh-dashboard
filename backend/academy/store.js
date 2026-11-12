'use strict';

// Semua akses data Academy lewat modul ini (ADR-04), supaya mesin penyimpanan bisa diganti tanpa menyentuh route.
// Fungsi workspace selalu menerima user_id pemilik dan menyaringnya di SQL: data orang lain tidak pernah terbaca
// lewat fungsi milik siswa, bahkan bila route lupa memeriksa.

const { tx } = require('./db');

const now = () => new Date().toISOString();
const bool = (v) => v === 1 || v === true;
const parseJson = (s, fallback = null) => {
  if (s === null || s === undefined) return fallback;
  try { return JSON.parse(s); } catch { return fallback; }
};

// Sesi Attack Replay (ADR-19). Parameter dan kunci jawaban tidak pernah ikut di sini; hanya lewat replayTruth.
function publicReplay(row) {
  if (!row) return null;
  return {
    id: row.id,
    session_key: row.session_key,
    class_id: row.class_id,
    class_name: row.class_name ?? null,
    scenario_id: row.scenario_id,
    scenario_version: row.scenario_version ?? null,
    scenario_title: row.scenario_title,
    speed: row.speed,
    status: row.status,
    events_sent: row.events_sent,
    events_total: row.events_total,
    phase: row.phase ?? null,
    note: row.note || '',
    requested_by: row.requested_by ?? null,
    requested_by_name: row.requested_by_name ?? null,
    created_at: row.created_at,
    started_at: row.started_at ?? null,
    ended_at: row.ended_at ?? null,
    verify: parseJson(row.verify),
    has_truth: !!row.ground_truth,
    updated_at: row.updated_at,
  };
}

const REPLAY_SELECT = `SELECT r.*, cl.name AS class_name, u.display_name AS requested_by_name
  FROM replay_sessions r LEFT JOIN classes cl ON cl.id = r.class_id LEFT JOIN users u ON u.id = r.requested_by`;
const REPLAY_FIELDS = ['status', 'events_sent', 'events_total', 'phase', 'note', 'started_at', 'ended_at', 'params',
  'ground_truth', 'verify'];

function publicUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    display_name: row.display_name,
    role: row.role,
    class_id: row.class_id ?? null,
    class_name: row.class_name ?? null,
    active: bool(row.active),
    must_change_password: bool(row.must_change_password),
    created_at: row.created_at,
    last_login_at: row.last_login_at ?? null,
  };
}

function publicClass(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    teacher_id: row.teacher_id ?? null,
    teacher_name: row.teacher_name ?? null,
    teacher_username: row.teacher_username ?? null,
    archived: bool(row.archived),
    created_at: row.created_at,
    student_count: row.student_count ?? 0,
    active_students: row.active_students ?? 0,
  };
}

function publicCase(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    severity: row.severity ?? null,
    verdict: row.verdict,
    category: row.category ?? null,
    confidence: row.confidence ?? null,
    summary: row.summary,
    impact: row.impact ?? '',
    recommendation: row.recommendation,
    created_at: row.created_at,
    updated_at: row.updated_at,
    closed_at: row.closed_at ?? null,
    ...(row.evidence_count !== undefined ? { evidence_count: row.evidence_count } : {}),
    ...(row.note_count !== undefined ? { note_count: row.note_count } : {}),
    ...(row.feedback_count !== undefined ? { feedback_count: row.feedback_count } : {}),
    ...(row.review_state !== undefined ? { review_state: row.review_state ?? null } : {}),
  };
}

const publicFeedback = (row) => ({
  id: row.id,
  case_id: row.case_id,
  kind: row.kind,
  body: row.body,
  created_at: row.created_at,
  author_id: row.author_id,
  author_name: row.author_name ?? null,
  author_role: row.author_role ?? null,
});

const publicTriage = (row) => ({
  alert_id: row.alert_id,
  status: row.status,
  note: row.note,
  alert_ts: row.alert_ts ?? null,
  created_at: row.created_at,
  updated_at: row.updated_at,
  ...(row.snapshot !== undefined ? { alert: parseJson(row.snapshot, {}) } : {}),
});

// Status tinjauan terakhir guru (disetujui / perlu perbaikan) dan jumlah umpan balik, untuk daftar kasus.
const CASE_REVIEW_COLS = `
  (SELECT COUNT(*) FROM case_feedback f WHERE f.case_id = c.id) AS feedback_count,
  (SELECT f.kind FROM case_feedback f WHERE f.case_id = c.id AND f.kind IN ('approved', 'revision')
     ORDER BY f.id DESC LIMIT 1) AS review_state`;

const publicEvidence = (row) => ({
  id: row.id,
  alert_id: row.alert_id,
  alert_ts: row.alert_ts ?? null,
  note: row.note,
  created_at: row.created_at,
  alert: parseJson(row.snapshot, {}),
});

const publicNote = (row) => ({ id: row.id, body: row.body, created_at: row.created_at, updated_at: row.updated_at });

const publicActivity = (row) => ({
  id: row.id, at: row.at, action: row.action, case_id: row.case_id ?? null, detail: parseJson(row.detail),
});

const USER_COLS = `u.id, u.username, u.display_name, u.role, u.class_id, u.active, u.must_change_password,
  u.created_at, u.last_login_at, c.name AS class_name`;
const USER_FROM = 'FROM users u LEFT JOIN classes c ON c.id = u.class_id';
const ROLE_ORDER = "CASE u.role WHEN 'admin' THEN 0 WHEN 'teacher' THEN 1 ELSE 2 END";

const CLASS_SELECT = `SELECT cl.id, cl.name, cl.teacher_id, cl.archived, cl.created_at,
    t.display_name AS teacher_name, t.username AS teacher_username,
    (SELECT COUNT(*) FROM users s WHERE s.class_id = cl.id AND s.role = 'student') AS student_count,
    (SELECT COUNT(*) FROM users s WHERE s.class_id = cl.id AND s.role = 'student' AND s.active = 1) AS active_students
  FROM classes cl LEFT JOIN users t ON t.id = cl.teacher_id`;

const placeholders = (n) => Array.from({ length: n }, () => '?').join(', ');

function createStore(db) {
  const one = (sql, ...p) => db.prepare(sql).get(...p);
  const all = (sql, ...p) => db.prepare(sql).all(...p);
  const run = (sql, ...p) => db.prepare(sql).run(...p);
  const newId = (r) => Number(r.lastInsertRowid);

  const store = {
    db,
    transaction: (fn) => tx(db, fn),
    close: () => db.close(),

    // ── Akun ────────────────────────────────────────────────────────────────
    countUsers: () => one('SELECT COUNT(*) AS n FROM users').n,
    userById: (id) => publicUser(one(`SELECT ${USER_COLS} ${USER_FROM} WHERE u.id = ?`, id)),
    credentialsByUsername: (username) =>
      one('SELECT id, username, password_hash, active FROM users WHERE username = ?', username),
    passwordHashById: (id) => one('SELECT password_hash FROM users WHERE id = ?', id)?.password_hash ?? null,
    usernameTaken: (username) => !!one('SELECT 1 AS x FROM users WHERE username = ?', username),

    createUser({ username, display_name, role, password_hash, must_change_password = false, class_id = null, created_by = null }) {
      return newId(run(
        `INSERT INTO users (username, display_name, role, password_hash, must_change_password, class_id, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        username, display_name, role, password_hash, must_change_password ? 1 : 0, class_id, now(), created_by
      ));
    },

    listUsers({ role = null, classIds = null } = {}) {
      const where = [];
      const params = [];
      if (role) { where.push('u.role = ?'); params.push(role); }
      if (classIds) {
        if (!classIds.length) return [];
        where.push(`u.class_id IN (${placeholders(classIds.length)})`);
        params.push(...classIds);
      }
      const sql = `SELECT ${USER_COLS} ${USER_FROM} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        ORDER BY ${ROLE_ORDER}, c.name COLLATE NOCASE, u.display_name COLLATE NOCASE`;
      return all(sql, ...params).map(publicUser);
    },

    updateUser(id, fields) {
      const sets = [];
      const params = [];
      if (fields.display_name !== undefined) { sets.push('display_name = ?'); params.push(fields.display_name); }
      if (fields.active !== undefined) { sets.push('active = ?'); params.push(fields.active ? 1 : 0); }
      if (fields.class_id !== undefined) { sets.push('class_id = ?'); params.push(fields.class_id); }
      if (!sets.length) return 0;
      return run(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, ...params, id).changes;
    },

    setPassword: (id, hash, mustChange) =>
      run('UPDATE users SET password_hash = ?, must_change_password = ? WHERE id = ?', hash, mustChange ? 1 : 0, id).changes,
    touchLogin: (id) => run('UPDATE users SET last_login_at = ? WHERE id = ?', now(), id),

    // ── Kelas ───────────────────────────────────────────────────────────────
    createClass: ({ name, teacher_id = null }) =>
      newId(run('INSERT INTO classes (name, teacher_id, created_at) VALUES (?, ?, ?)', name, teacher_id, now())),
    classById: (id) => publicClass(one(`${CLASS_SELECT} WHERE cl.id = ?`, id)),
    listClasses({ teacherId = null } = {}) {
      const rows = teacherId === null
        ? all(`${CLASS_SELECT} ORDER BY cl.archived, cl.name COLLATE NOCASE`)
        : all(`${CLASS_SELECT} WHERE cl.teacher_id = ? ORDER BY cl.archived, cl.name COLLATE NOCASE`, teacherId);
      return rows.map(publicClass);
    },
    classIdsOfTeacher: (teacherId) =>
      all('SELECT id FROM classes WHERE teacher_id = ?', teacherId).map((r) => r.id),
    updateClass(id, fields) {
      const sets = [];
      const params = [];
      if (fields.name !== undefined) { sets.push('name = ?'); params.push(fields.name); }
      if (fields.teacher_id !== undefined) { sets.push('teacher_id = ?'); params.push(fields.teacher_id); }
      if (fields.archived !== undefined) { sets.push('archived = ?'); params.push(fields.archived ? 1 : 0); }
      if (!sets.length) return 0;
      return run(`UPDATE classes SET ${sets.join(', ')} WHERE id = ?`, ...params, id).changes;
    },

    // ── Sesi (ADR-05) ───────────────────────────────────────────────────────
    createSession: ({ id, user_id, expires_at, ip = null }) =>
      run('INSERT INTO sessions (id, user_id, created_at, expires_at, ip) VALUES (?, ?, ?, ?, ?)', id, user_id, now(), expires_at, ip),
    sessionWithUser(sid) {
      const row = one(
        `SELECT s.id AS sid, s.user_id, s.expires_at, s.revoked_at, ${USER_COLS}
         FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN classes c ON c.id = u.class_id
         WHERE s.id = ?`, sid
      );
      if (!row) return null;
      return { sid: row.sid, user_id: row.user_id, expires_at: row.expires_at, revoked_at: row.revoked_at, user: publicUser(row) };
    },
    revokeSession: (sid) => run('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', now(), sid).changes,
    // exceptSid = null mencabut semua sesi pengguna itu.
    revokeUserSessions: (userId, exceptSid = null) =>
      run('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL AND id IS NOT ?', now(), userId, exceptSid).changes,
    pruneSessions(olderThanDays = 7) {
      const cutoff = new Date(Date.now() - olderThanDays * 86400000).toISOString();
      return run('DELETE FROM sessions WHERE expires_at < ? OR (revoked_at IS NOT NULL AND revoked_at < ?)', cutoff, cutoff).changes;
    },

    // ── Preferensi ──────────────────────────────────────────────────────────
    getPreferences(userId) {
      const row = one('SELECT data, updated_at FROM preferences WHERE user_id = ?', userId);
      return row ? { data: parseJson(row.data, {}), updated_at: row.updated_at } : { data: {}, updated_at: null };
    },
    setPreferences(userId, data) {
      const at = now();
      run(
        `INSERT INTO preferences (user_id, data, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
        userId, JSON.stringify(data), at
      );
      return { data, updated_at: at };
    },

    // ── Filter tersimpan ────────────────────────────────────────────────────
    listQueries: (userId) =>
      all('SELECT id, name, path, query, created_at FROM saved_queries WHERE user_id = ? ORDER BY name COLLATE NOCASE', userId),
    countQueries: (userId) => one('SELECT COUNT(*) AS n FROM saved_queries WHERE user_id = ?', userId).n,
    createQuery: (userId, { name, path, query }) =>
      newId(run('INSERT INTO saved_queries (user_id, name, path, query, created_at) VALUES (?, ?, ?, ?, ?)', userId, name, path, query, now())),
    deleteQuery: (userId, id) => run('DELETE FROM saved_queries WHERE id = ? AND user_id = ?', id, userId).changes,

    // ── Kasus ───────────────────────────────────────────────────────────────
    listCases: (userId) => all(
      `SELECT c.*, (SELECT COUNT(*) FROM case_evidence e WHERE e.case_id = c.id) AS evidence_count,
              (SELECT COUNT(*) FROM case_notes n WHERE n.case_id = c.id) AS note_count, ${CASE_REVIEW_COLS}
       FROM cases c WHERE c.user_id = ? ORDER BY c.status = 'closed', c.updated_at DESC`, userId
    ).map(publicCase),
    countCases: (userId) => one('SELECT COUNT(*) AS n FROM cases WHERE user_id = ?', userId).n,
    caseOf: (userId, caseId) => publicCase(one('SELECT * FROM cases WHERE id = ? AND user_id = ?', caseId, userId)),
    caseDetail(userId, caseId) {
      const c = publicCase(one(`SELECT c.*, ${CASE_REVIEW_COLS} FROM cases c WHERE c.id = ? AND c.user_id = ?`, caseId, userId));
      if (!c) return null;
      c.notes = all('SELECT * FROM case_notes WHERE case_id = ? ORDER BY created_at, id', caseId).map(publicNote);
      // Diurutkan menurut waktu kejadian alert: daftar bukti sekaligus menjadi linimasa kasus.
      c.evidence = all('SELECT * FROM case_evidence WHERE case_id = ? ORDER BY alert_ts, id', caseId).map(publicEvidence);
      c.feedback = store.feedbackFor(caseId);
      return c;
    },
    createCase(userId, { title }) {
      const at = now();
      return newId(run('INSERT INTO cases (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)', userId, title, at, at));
    },
    updateCase(userId, caseId, fields) {
      const sets = [];
      const params = [];
      for (const key of ['title', 'severity', 'verdict', 'category', 'confidence', 'summary', 'impact', 'recommendation']) {
        if (fields[key] !== undefined) { sets.push(`${key} = ?`); params.push(fields[key]); }
      }
      const at = now();
      if (fields.status !== undefined) {
        sets.push('status = ?', 'closed_at = ?');
        params.push(fields.status, fields.status === 'closed' ? at : null);
      }
      sets.push('updated_at = ?');
      params.push(at);
      return run(`UPDATE cases SET ${sets.join(', ')} WHERE id = ? AND user_id = ?`, ...params, caseId, userId).changes;
    },
    touchCase: (caseId) => run('UPDATE cases SET updated_at = ? WHERE id = ?', now(), caseId),
    deleteCase: (userId, caseId) => run('DELETE FROM cases WHERE id = ? AND user_id = ?', caseId, userId).changes,

    // ── Catatan ─────────────────────────────────────────────────────────────
    countNotes: (caseId) => one('SELECT COUNT(*) AS n FROM case_notes WHERE case_id = ?', caseId).n,
    addNote(caseId, body) {
      const at = now();
      return newId(run('INSERT INTO case_notes (case_id, body, created_at, updated_at) VALUES (?, ?, ?, ?)', caseId, body, at, at));
    },
    noteOf: (userId, noteId) => one(
      'SELECT n.* FROM case_notes n JOIN cases c ON c.id = n.case_id WHERE n.id = ? AND c.user_id = ?', noteId, userId
    ),
    noteById: (noteId) => publicNote(one('SELECT * FROM case_notes WHERE id = ?', noteId)),
    updateNote: (noteId, body) => run('UPDATE case_notes SET body = ?, updated_at = ? WHERE id = ?', body, now(), noteId).changes,
    deleteNote: (noteId) => run('DELETE FROM case_notes WHERE id = ?', noteId).changes,

    // ── Bukti ───────────────────────────────────────────────────────────────
    countEvidence: (caseId) => one('SELECT COUNT(*) AS n FROM case_evidence WHERE case_id = ?', caseId).n,
    hasEvidence: (caseId, alertId) => !!one('SELECT 1 AS x FROM case_evidence WHERE case_id = ? AND alert_id = ?', caseId, alertId),
    addEvidence: (caseId, { alert_id, alert_ts, snapshot, note = '' }) => newId(run(
      'INSERT INTO case_evidence (case_id, alert_id, alert_ts, snapshot, note, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      caseId, alert_id, alert_ts, JSON.stringify(snapshot), note, now()
    )),
    evidenceOf: (userId, evidenceId) => one(
      'SELECT e.* FROM case_evidence e JOIN cases c ON c.id = e.case_id WHERE e.id = ? AND c.user_id = ?', evidenceId, userId
    ),
    evidenceById: (evidenceId) => {
      const row = one('SELECT * FROM case_evidence WHERE id = ?', evidenceId);
      return row ? publicEvidence(row) : null;
    },
    updateEvidenceNote: (evidenceId, note) => run('UPDATE case_evidence SET note = ? WHERE id = ?', note, evidenceId).changes,
    deleteEvidence: (evidenceId) => run('DELETE FROM case_evidence WHERE id = ?', evidenceId).changes,

    // ── Triase per workspace (ADR-13) ───────────────────────────────────────
    // Peta status untuk alert yang terjadi sejak `since` (jendela data yang sedang dimuat dashboard).
    triageMarks(userId, since = null) {
      const rows = since
        ? all(`SELECT alert_id, status, note, updated_at FROM alert_triage
               WHERE user_id = ? AND (alert_ts IS NULL OR alert_ts >= ?) LIMIT 20000`, userId, since)
        : all('SELECT alert_id, status, note, updated_at FROM alert_triage WHERE user_id = ? LIMIT 20000', userId);
      const marks = {};
      for (const r of rows) marks[r.alert_id] = { status: r.status, note: r.note, updated_at: r.updated_at };
      return marks;
    },
    triageOf: (userId, alertId) =>
      one('SELECT alert_id, status, note, updated_at FROM alert_triage WHERE user_id = ? AND alert_id = ?', userId, alertId) ?? null,
    setTriage(userId, { alert_id, status, note = '', alert_ts = null, snapshot }) {
      const at = now();
      return run(
        `INSERT INTO alert_triage (user_id, alert_id, status, note, alert_ts, snapshot, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id, alert_id) DO UPDATE SET status = excluded.status, note = excluded.note,
           alert_ts = excluded.alert_ts, snapshot = excluded.snapshot, updated_at = excluded.updated_at`,
        userId, alert_id, status, note, alert_ts, JSON.stringify(snapshot), at, at
      ).changes;
    },
    // Hanya mengisi bila alert belum pernah ditriase (dipakai saat alert dijadikan bukti).
    setTriageIfAbsent(userId, { alert_id, status, alert_ts = null, snapshot }) {
      const at = now();
      return run(
        `INSERT INTO alert_triage (user_id, alert_id, status, note, alert_ts, snapshot, created_at, updated_at)
         VALUES (?, ?, ?, '', ?, ?, ?, ?) ON CONFLICT(user_id, alert_id) DO NOTHING`,
        userId, alert_id, status, alert_ts, JSON.stringify(snapshot), at, at
      ).changes;
    },
    clearTriage(userId, alertIds) {
      if (!alertIds.length) return 0;
      return run(`DELETE FROM alert_triage WHERE user_id = ? AND alert_id IN (${placeholders(alertIds.length)})`,
        userId, ...alertIds).changes;
    },
    triageList(userId, { status = null, limit = 200 } = {}) {
      const rows = status
        ? all('SELECT * FROM alert_triage WHERE user_id = ? AND status = ? ORDER BY updated_at DESC LIMIT ?', userId, status, limit)
        : all('SELECT * FROM alert_triage WHERE user_id = ? ORDER BY updated_at DESC LIMIT ?', userId, limit);
      return rows.map(publicTriage);
    },
    triageSummary(userId) {
      const out = { total: 0, investigating: 0, true_positive: 0, false_positive: 0, benign: 0, escalated: 0 };
      for (const r of all('SELECT status, COUNT(*) AS n FROM alert_triage WHERE user_id = ? GROUP BY status', userId)) {
        out[r.status] = r.n;
        out.total += r.n;
      }
      return out;
    },

    // ── Umpan balik guru (ADR-15) ───────────────────────────────────────────
    feedbackFor: (caseId) => all(
      `SELECT f.*, u.display_name AS author_name, u.role AS author_role
       FROM case_feedback f LEFT JOIN users u ON u.id = f.author_id WHERE f.case_id = ? ORDER BY f.id`, caseId
    ).map(publicFeedback),
    feedbackById(id) {
      const row = one(
        `SELECT f.*, u.display_name AS author_name, u.role AS author_role
         FROM case_feedback f LEFT JOIN users u ON u.id = f.author_id WHERE f.id = ?`, id
      );
      return row ? publicFeedback(row) : null;
    },
    addFeedback: (caseId, authorId, { kind, body }) => newId(run(
      'INSERT INTO case_feedback (case_id, author_id, kind, body, created_at) VALUES (?, ?, ?, ?, ?)',
      caseId, authorId, kind, body, now()
    )),
    deleteFeedback: (id) => run('DELETE FROM case_feedback WHERE id = ?', id).changes,
    caseHasFeedback: (caseId) => !!one('SELECT 1 AS x FROM case_feedback WHERE case_id = ?', caseId),
    // Pemilik kasus (untuk memeriksa kewenangan guru atas umpan balik).
    caseOwner: (caseId) => one('SELECT user_id FROM cases WHERE id = ?', caseId)?.user_id ?? null,

    // ── Riwayat dan audit ───────────────────────────────────────────────────
    logActivity: (userId, action, { case_id = null, detail = null } = {}) =>
      run('INSERT INTO activity (user_id, at, action, case_id, detail) VALUES (?, ?, ?, ?, ?)',
        userId, now(), action, case_id, detail === null ? null : JSON.stringify(detail)),
    listActivity: (userId, limit = 100) =>
      all('SELECT * FROM activity WHERE user_id = ? ORDER BY id DESC LIMIT ?', userId, limit).map(publicActivity),
    audit: (actorId, action, subjectUserId = null, detail = null) =>
      run('INSERT INTO audit (at, actor_id, action, subject_user_id, detail) VALUES (?, ?, ?, ?, ?)',
        now(), actorId, action, subjectUserId, detail === null ? null : JSON.stringify(detail)),
    listAudit: ({ limit = 200, subjectUserId = null } = {}) => all(
      `SELECT a.id, a.at, a.action, a.detail, a.actor_id, a.subject_user_id,
              actor.username AS actor_username, subject.username AS subject_username
       FROM audit a LEFT JOIN users actor ON actor.id = a.actor_id LEFT JOIN users subject ON subject.id = a.subject_user_id
       ${subjectUserId === null ? '' : 'WHERE a.subject_user_id = ?'}
       ORDER BY a.id DESC LIMIT ?`,
      ...(subjectUserId === null ? [limit] : [subjectUserId, limit])
    ).map((r) => ({ ...r, detail: parseJson(r.detail) })),

    // ── Sesi Attack Replay (tahap 3) ────────────────────────────────────────
    createReplaySession({ session_key, class_id, scenario_id, scenario_version = null, scenario_title, speed, requested_by }) {
      const at = now();
      return newId(run(
        `INSERT INTO replay_sessions (session_key, class_id, scenario_id, scenario_version, scenario_title, speed, status,
           requested_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?)`,
        session_key, class_id, scenario_id, scenario_version, scenario_title, speed, requested_by, at, at
      ));
    },
    replaySessionById: (id) => publicReplay(one(`${REPLAY_SELECT} WHERE r.id = ?`, id)),
    replaySessionIdByKey: (key) => one('SELECT id FROM replay_sessions WHERE session_key = ?', key)?.id ?? null,
    listReplaySessions: ({ classIds = null, limit = 50 } = {}) => {
      if (classIds && classIds.length === 0) return [];
      const where = classIds ? `WHERE r.class_id IN (${placeholders(classIds.length)})` : '';
      return all(`${REPLAY_SELECT} ${where} ORDER BY r.id DESC LIMIT ?`, ...(classIds || []), limit).map(publicReplay);
    },
    activeReplaySessions: ({ classId = null } = {}) => all(
      `${REPLAY_SELECT} WHERE r.status IN ('queued', 'running') ${classId === null ? '' : 'AND r.class_id = ?'} ORDER BY r.id`,
      ...(classId === null ? [] : [classId])
    ).map(publicReplay),
    // Baris mentah untuk sinkronisasi dengan berkas engine (berisi kunci sesi dan kolom JSON).
    replaySessionRows: (ids) => (ids.length === 0 ? [] : all(
      `SELECT * FROM replay_sessions WHERE id IN (${placeholders(ids.length)})`, ...ids
    )),
    updateReplaySession(id, fields) {
      const keys = Object.keys(fields).filter((k) => REPLAY_FIELDS.includes(k));
      if (keys.length === 0) return 0;
      const values = keys.map((k) => (['params', 'ground_truth', 'verify'].includes(k) && fields[k] !== null
        ? JSON.stringify(fields[k]) : fields[k]));
      return run(`UPDATE replay_sessions SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
        ...values, now(), id).changes;
    },
    replayTruth(id) {
      const row = one('SELECT params, ground_truth FROM replay_sessions WHERE id = ?', id);
      return row ? { params: parseJson(row.params), ground_truth: parseJson(row.ground_truth) } : null;
    },

    // ── Ringkasan untuk tinjauan guru ───────────────────────────────────────
    classStudentsSummary: (classId) => all(
      `SELECT u.id, u.username, u.display_name, u.active, u.last_login_at,
              (SELECT COUNT(*) FROM cases c WHERE c.user_id = u.id) AS cases_total,
              (SELECT COUNT(*) FROM cases c WHERE c.user_id = u.id AND c.status = 'open') AS cases_open,
              (SELECT COUNT(*) FROM case_evidence e JOIN cases c ON c.id = e.case_id WHERE c.user_id = u.id) AS evidence_total,
              (SELECT COUNT(*) FROM case_notes n JOIN cases c ON c.id = n.case_id WHERE c.user_id = u.id) AS notes_total,
              (SELECT COUNT(*) FROM cases c WHERE c.user_id = u.id AND c.status = 'closed') AS cases_closed,
              (SELECT COUNT(*) FROM cases c WHERE c.user_id = u.id
                 AND EXISTS (SELECT 1 FROM case_feedback f WHERE f.case_id = c.id AND f.kind IN ('approved', 'revision'))) AS cases_reviewed,
              (SELECT COUNT(*) FROM alert_triage t WHERE t.user_id = u.id) AS triage_total,
              (SELECT COUNT(*) FROM alert_triage t WHERE t.user_id = u.id AND t.status = 'true_positive') AS triage_tp,
              (SELECT COUNT(*) FROM alert_triage t WHERE t.user_id = u.id AND t.status = 'false_positive') AS triage_fp,
              (SELECT COUNT(*) FROM alert_triage t WHERE t.user_id = u.id AND t.status = 'escalated') AS triage_escalated,
              (SELECT MAX(a.at) FROM activity a WHERE a.user_id = u.id) AS last_activity_at
       FROM users u WHERE u.class_id = ? AND u.role = 'student' ORDER BY u.display_name COLLATE NOCASE`, classId
    ).map((r) => ({ ...r, active: bool(r.active) })),
  };
  return store;
}

module.exports = { createStore, publicUser };
