'use strict';

// Database Academy: satu berkas SQLite lewat modul bawaan node:sqlite (ADR-04). Tidak ada dependensi npm baru.
// Skema berkembang lewat migrasi berurutan; versi yang terpasang dicatat di tabel meta.

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const MIGRATIONS = [
  // v1: akun, kelas, sesi, Personal SOC Workspace, audit.
  `
  CREATE TABLE classes (
    id          INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    teacher_id  INTEGER REFERENCES users(id),
    archived    INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL
  );
  CREATE INDEX classes_teacher ON classes(teacher_id);

  CREATE TABLE users (
    id                    INTEGER PRIMARY KEY,
    username              TEXT NOT NULL UNIQUE COLLATE NOCASE,
    display_name          TEXT NOT NULL,
    role                  TEXT NOT NULL CHECK (role IN ('admin', 'teacher', 'student')),
    password_hash         TEXT NOT NULL,
    must_change_password  INTEGER NOT NULL DEFAULT 0,
    active                INTEGER NOT NULL DEFAULT 1,
    class_id              INTEGER REFERENCES classes(id),
    created_at            TEXT NOT NULL,
    created_by            INTEGER REFERENCES users(id),
    last_login_at         TEXT
  );
  CREATE INDEX users_class ON users(class_id);

  CREATE TABLE sessions (
    id          TEXT PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    created_at  TEXT NOT NULL,
    expires_at  TEXT NOT NULL,
    revoked_at  TEXT,
    ip          TEXT
  );
  CREATE INDEX sessions_user ON sessions(user_id);

  CREATE TABLE preferences (
    user_id     INTEGER PRIMARY KEY REFERENCES users(id),
    data        TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );

  CREATE TABLE saved_queries (
    id          INTEGER PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    name        TEXT NOT NULL,
    path        TEXT NOT NULL,
    query       TEXT NOT NULL,
    created_at  TEXT NOT NULL
  );
  CREATE INDEX saved_queries_user ON saved_queries(user_id);

  CREATE TABLE cases (
    id              INTEGER PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id),
    title           TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
    severity        TEXT CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    verdict         TEXT NOT NULL DEFAULT 'undetermined'
                    CHECK (verdict IN ('undetermined', 'true_positive', 'false_positive', 'benign')),
    summary         TEXT NOT NULL DEFAULT '',
    recommendation  TEXT NOT NULL DEFAULT '',
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    closed_at       TEXT
  );
  CREATE INDEX cases_user ON cases(user_id, updated_at);

  CREATE TABLE case_notes (
    id          INTEGER PRIMARY KEY,
    case_id     INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    body        TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL
  );
  CREATE INDEX case_notes_case ON case_notes(case_id);

  -- Bukti = salinan alert yang diambil server dari data Wazuh (ADR-08), jadi tetap terbaca setelah rotasi alerts.json.
  CREATE TABLE case_evidence (
    id          INTEGER PRIMARY KEY,
    case_id     INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    alert_id    TEXT NOT NULL,
    alert_ts    TEXT,
    snapshot    TEXT NOT NULL,
    note        TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL,
    UNIQUE (case_id, alert_id)
  );
  CREATE INDEX case_evidence_case ON case_evidence(case_id);

  -- Riwayat milik siswa sendiri. case_id sengaja tanpa foreign key: riwayat tetap ada walau kasusnya dihapus.
  CREATE TABLE activity (
    id       INTEGER PRIMARY KEY,
    user_id  INTEGER NOT NULL REFERENCES users(id),
    at       TEXT NOT NULL,
    action   TEXT NOT NULL,
    case_id  INTEGER,
    detail   TEXT
  );
  CREATE INDEX activity_user ON activity(user_id, id);

  -- Tindakan admin dan guru terhadap akun atau workspace orang lain.
  CREATE TABLE audit (
    id               INTEGER PRIMARY KEY,
    at               TEXT NOT NULL,
    actor_id         INTEGER REFERENCES users(id),
    action           TEXT NOT NULL,
    subject_user_id  INTEGER REFERENCES users(id),
    detail           TEXT
  );
  CREATE INDEX audit_subject ON audit(subject_user_id, id);
  CREATE INDEX audit_actor ON audit(actor_id, id);
  `,

  // v2 (tahap 2): triase alert per workspace, isian laporan insiden, umpan balik guru.
  `
  -- Status triase milik satu siswa untuk satu alert Wazuh (ADR-13). Snapshot ringkas disimpan agar daftar triase
  -- tetap terbaca setelah alerts.json dirotasi.
  CREATE TABLE alert_triage (
    user_id     INTEGER NOT NULL REFERENCES users(id),
    alert_id    TEXT NOT NULL,
    status      TEXT NOT NULL
                CHECK (status IN ('investigating', 'true_positive', 'false_positive', 'benign', 'escalated')),
    note        TEXT NOT NULL DEFAULT '',
    alert_ts    TEXT,
    snapshot    TEXT NOT NULL,
    created_at  TEXT NOT NULL,
    updated_at  TEXT NOT NULL,
    PRIMARY KEY (user_id, alert_id)
  );
  CREATE INDEX alert_triage_user_ts ON alert_triage(user_id, alert_ts);
  CREATE INDEX alert_triage_user_updated ON alert_triage(user_id, updated_at);

  -- Isian laporan insiden (ADR-14).
  ALTER TABLE cases ADD COLUMN category TEXT CHECK (category IS NULL OR category IN (
    'brute_force', 'unauthorized_access', 'reconnaissance', 'web_attack', 'malware', 'dos', 'integrity',
    'policy_violation', 'other'));
  ALTER TABLE cases ADD COLUMN confidence TEXT CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high'));
  ALTER TABLE cases ADD COLUMN impact TEXT NOT NULL DEFAULT '';

  -- Umpan balik guru, terpisah dari tulisan siswa (ADR-15).
  CREATE TABLE case_feedback (
    id          INTEGER PRIMARY KEY,
    case_id     INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    author_id   INTEGER NOT NULL REFERENCES users(id),
    kind        TEXT NOT NULL CHECK (kind IN ('comment', 'approved', 'revision')),
    body        TEXT NOT NULL DEFAULT '',
    created_at  TEXT NOT NULL
  );
  CREATE INDEX case_feedback_case ON case_feedback(case_id, id);
  `,

  // v3 (tahap 3): sesi Attack Replay per kelas (ADR-19, ADR-20). Engine menyimpan ledger dan status di volume
  // replay; tabel ini mencatat siapa memulai sesi apa untuk kelas mana, beserta salinan parameter, kunci jawaban, dan
  // hasil verifikasi, supaya riwayat tetap ada walau volume replay dibersihkan.
  `
  CREATE TABLE replay_sessions (
    id                INTEGER PRIMARY KEY,
    session_key       TEXT NOT NULL UNIQUE,
    class_id          INTEGER NOT NULL REFERENCES classes(id),
    scenario_id       TEXT NOT NULL,
    scenario_version  INTEGER,
    scenario_title    TEXT NOT NULL,
    speed             TEXT NOT NULL,
    status            TEXT NOT NULL DEFAULT 'queued'
                      CHECK (status IN ('queued', 'running', 'done', 'stopped', 'failed', 'rejected')),
    events_sent       INTEGER NOT NULL DEFAULT 0,
    events_total      INTEGER NOT NULL DEFAULT 0,
    phase             TEXT,
    note              TEXT NOT NULL DEFAULT '',
    requested_by      INTEGER REFERENCES users(id),
    created_at        TEXT NOT NULL,
    started_at        TEXT,
    ended_at          TEXT,
    params            TEXT,
    ground_truth      TEXT,
    verify            TEXT,
    updated_at        TEXT NOT NULL
  );
  CREATE INDEX replay_sessions_class ON replay_sessions(class_id, id);
  CREATE INDEX replay_sessions_status ON replay_sessions(status);
  `,
];

function schemaVersion(db) {
  const row = db.prepare("SELECT value FROM meta WHERE key = 'schema_version'").get();
  return row ? Number(row.value) : 0;
}

function migrate(db) {
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  let version = schemaVersion(db);
  if (version > MIGRATIONS.length) {
    throw new Error(`Skema database v${version} lebih baru dari kode ini (v${MIGRATIONS.length}). Pakai build yang lebih baru.`);
  }
  for (; version < MIGRATIONS.length; version += 1) {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(MIGRATIONS[version]);
      db.prepare(
        "INSERT INTO meta (key, value) VALUES ('schema_version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
      ).run(String(version + 1));
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  return version;
}

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('PRAGMA busy_timeout = 5000');
  db.exec('PRAGMA synchronous = NORMAL');
  migrate(db);
  return db;
}

// Jalankan fn di dalam satu transaksi; rollback bila melempar error.
function tx(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { openDb, migrate, schemaVersion, tx, MIGRATIONS, SCHEMA_VERSION: MIGRATIONS.length };
