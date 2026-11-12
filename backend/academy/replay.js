'use strict';

// Attack Replay Engine dari sisi backend (ADR-19, ADR-20). Backend hanya menulis permintaan sesi (skenario dari
// pustaka, kecepatan, kelas) ke folder spool, lalu membaca status, ledger, dan verifikasi yang ditulis engine.
// Backend tidak pernah mengirim baris log ke Wazuh, jadi tidak bisa membuat event di luar pustaka skenario.
//
//   ACADEMY_REPLAY_JOBS      folder spool permintaan (backend menulis, engine membaca)
//   ACADEMY_REPLAY_SESSIONS  folder sesi engine (backend membaca saja)
//   ACADEMY_REPLAY_MAX_ACTIVE  sesi aktif (berjalan atau antre) di seluruh Academy (bawaan 2). Engine sendiri memutar
//                              satu sesi pada satu waktu dengan jeda isolasi (ADR-25); sisanya antre.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const FINAL = new Set(['done', 'stopped', 'failed', 'rejected']);
const ENGINE_STATES = new Set(['running', 'done', 'stopped', 'failed', 'rejected']);
const ENGINE_FRESH_MS = 15000;
const INDEX_REFRESH_MS = 2000;

// Ringkasan verifikasi yang disimpan dan ditampilkan ke guru (hasil lengkap ada di berkas engine).
function summarizeVerify(v) {
  if (!v || typeof v !== 'object') return null;
  return {
    ok: !!v.ok,
    alerts_matched: v.alerts_matched | 0,
    lines_with_alert: v.lines_with_alert | 0,
    lines_total: v.lines_total | 0,
    expected: (Array.isArray(v.expected) ? v.expected : []).slice(0, 50).map((c) => ({
      rule: String(c.rule), why: String(c.why || ''), min: c.min ?? null, max: c.max ?? null, got: c.got | 0, ok: !!c.ok,
    })),
    rules: (Array.isArray(v.rules) ? v.rules : []).slice(0, 50).map((r) => ({
      rule: String(r.rule), level: r.level ?? null, description: String(r.description || ''), count: r.count | 0,
    })),
    silent_lines: (Array.isArray(v.silent_lines) ? v.silent_lines : []).slice(0, 10).map(String),
    relay: v.relay && typeof v.relay === 'object' ? v.relay : null,
    checked_at: v.checked_at || null,
  };
}

function createReplay({ env = process.env, store, log = console } = {}) {
  const jobsDir = env.ACADEMY_REPLAY_JOBS || '';
  const sessionsDir = env.ACADEMY_REPLAY_SESSIONS || '';
  const enabled = Boolean(jobsDir && sessionsDir);
  const maxActive = Math.min(Math.max(Number.parseInt(env.ACADEMY_REPLAY_MAX_ACTIVE, 10) || 2, 1), 10);

  // Berkas JSON kecil dari engine, dibaca ulang hanya bila berubah.
  const cache = new Map();
  function readJson(file) {
    let st;
    try { st = fs.statSync(file); } catch { cache.delete(file); return null; }
    const sig = `${st.mtimeMs}:${st.size}`;
    const hit = cache.get(file);
    if (hit && hit.sig === sig) return hit.value;
    let value = null;
    try { value = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { value = null; }
    cache.set(file, { sig, value });
    return value;
  }
  const sessionFile = (key, suffix) => path.join(sessionsDir, `${key}${suffix}`);

  function catalog() {
    return enabled ? readJson(path.join(sessionsDir, 'catalog.json')) : null;
  }
  function scenario(id) {
    return (catalog()?.scenarios || []).find((s) => s.id === id) || null;
  }

  function engineStatus() {
    if (!enabled) return { enabled: false, alive: false, wazuh_ok: false, speeds: [], active: 0, checked_at: null };
    const e = readJson(path.join(sessionsDir, 'engine.json'));
    const alive = !!e && Number.isFinite(e.ts) && Date.now() - e.ts * 1000 <= ENGINE_FRESH_MS;
    return {
      enabled: true,
      alive,
      // Tanpa relay (misalnya uji tanpa Wazuh) status Wazuh tidak diketahui engine; dianggap sama dengan engine.
      wazuh_ok: alive && (e.relay ? !!e.relay.queue_ok : true),
      speeds: alive && Array.isArray(e.speeds) ? e.speeds : [],
      active: alive && Array.isArray(e.active) ? e.active.length : 0,
      queue: alive && Array.isArray(e.queue) ? e.queue.filter((k) => typeof k === 'string') : [],
      next_start_at: alive && typeof e.next_start_at === 'string' ? e.next_start_at : null,
      isolation_s: alive && Number.isFinite(e.isolation_s) ? e.isolation_s : null,
      checked_at: e && Number.isFinite(e.ts) ? new Date(e.ts * 1000).toISOString() : null,
    };
  }

  // Sesi yang antre di engine mendapat urutan dan perkiraan waktu mulai (setelah jeda isolasi antarsesi).
  function decorate(session, engine = engineStatus()) {
    if (!session || session.status !== 'queued') return session;
    const pos = engine.queue.indexOf(session.session_key);
    return { ...session, queue_position: pos >= 0 ? pos + 1 : null, starts_after: engine.next_start_at };
  }

  function writeAtomic(file, content) {
    const tmp = `${file}.tmp${process.pid}`;
    fs.writeFileSync(tmp, content, { mode: 0o644 });
    fs.renameSync(tmp, file);
  }

  // Kunci sesi untuk berkas engine: k<kelas>-<waktu UTC>-<acak>, cocok dengan pola id sesi engine.
  function newKey(classId) {
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
    return `k${classId}-${stamp}-${crypto.randomBytes(3).toString('hex')}`;
  }

  function requestStart({ key, scenarioId, speed, classId, userId }) {
    writeAtomic(path.join(jobsDir, `${key}.json`), JSON.stringify({
      session: key, scenario: scenarioId, speed, class_id: classId, requested_by: userId,
      requested_at: new Date().toISOString(),
    }));
  }
  const requestStop = (key) => writeAtomic(path.join(jobsDir, `${key}.stop`), new Date().toISOString());
  const requestStopAll = () => writeAtomic(path.join(jobsDir, 'STOP-ALL'), new Date().toISOString());

  // Baris pertama ledger: parameter dan kunci jawaban hasil resolusi untuk sesi itu.
  function ledgerHead(key) {
    let fd;
    try {
      fd = fs.openSync(sessionFile(key, '.jsonl'), 'r');
      const buf = Buffer.alloc(65536);
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      const head = JSON.parse(buf.subarray(0, n).toString('utf8').split('\n')[0]);
      return head && head.type === 'session' ? head : null;
    } catch {
      return null;
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
  }

  const needsSync = (s) => !FINAL.has(s.status)
    || (['done', 'stopped', 'failed'].includes(s.status) && !s.verify)
    || (!s.has_truth && s.status !== 'rejected');

  // Samakan baris database dengan berkas engine. Status akhir tidak berubah lagi, kecuali verifikasi dan kunci jawaban
  // yang datang belakangan.
  function sync(sessions) {
    if (!enabled) return;
    const rows = store.replaySessionRows(sessions.filter(needsSync).map((s) => s.id));
    for (const row of rows) {
      const fields = {};
      if (!FINAL.has(row.status)) {
        const st = readJson(sessionFile(row.session_key, '.status.json'));
        if (st && ENGINE_STATES.has(st.state)) {
          const next = {
            status: st.state,
            events_sent: Number.isInteger(st.sent) ? st.sent : 0,
            events_total: Number.isInteger(st.total) ? st.total : 0,
            phase: typeof st.phase === 'string' ? st.phase.slice(0, 40) : null,
            note: typeof st.note === 'string' ? st.note.slice(0, 300) : '',
            started_at: st.started_at || null,
            ended_at: st.ended_at || null,
          };
          for (const [k, v] of Object.entries(next)) if (row[k] !== v) fields[k] = v;
        }
      }
      if (!row.ground_truth) {
        const head = ledgerHead(row.session_key);
        if (head) {
          fields.ground_truth = head.ground_truth || {};
          fields.params = head.params || {};
        }
      }
      const status = fields.status || row.status;
      if (!row.verify && ['done', 'stopped', 'failed'].includes(status)) {
        const v = summarizeVerify(readJson(sessionFile(row.session_key, '.verify.json')));
        if (v) fields.verify = v;
      }
      if (Object.keys(fields).length) store.updateReplaySession(row.id, fields);
    }
  }

  // ── Label latihan pada alert (ADR-20): agent dan full_log sama persis dengan baris di ledger ──
  const index = new Map();       // `${agent}\n${full_log}` -> kunci sesi
  const ledgerPos = new Map();   // berkas ledger -> byte yang sudah dibaca
  const idByKey = new Map();
  let lastRefresh = 0;

  function refreshIndex() {
    if (Date.now() - lastRefresh < INDEX_REFRESH_MS) return;
    lastRefresh = Date.now();
    let names;
    try { names = fs.readdirSync(sessionsDir); } catch { return; }
    for (const name of names) {
      if (!name.endsWith('.jsonl')) continue;
      const file = path.join(sessionsDir, name);
      let size;
      try { size = fs.statSync(file).size; } catch { continue; }
      const pos = ledgerPos.get(file) || 0;
      if (size <= pos) continue;
      let text;
      try {
        const fd = fs.openSync(file, 'r');
        const buf = Buffer.alloc(size - pos);
        fs.readSync(fd, buf, 0, buf.length, pos);
        fs.closeSync(fd);
        text = buf.toString('utf8');
      } catch { continue; }
      const end = text.lastIndexOf('\n');
      if (end < 0) continue;   // baris yang belum selesai ditulis dibaca di putaran berikutnya
      const key = name.slice(0, -'.jsonl'.length);
      for (const line of text.slice(0, end).split('\n')) {
        try {
          const r = JSON.parse(line);
          if (r.type === 'event' && typeof r.full_log === 'string') index.set(`${r.agent}\n${r.full_log}`, key);
        } catch { /* baris rusak dilewati */ }
      }
      ledgerPos.set(file, pos + Buffer.byteLength(text.slice(0, end + 1)));
    }
  }

  function sessionIdOf(key) {
    if (!idByKey.has(key)) {
      const id = store.replaySessionIdByKey(key);
      if (!id) return null;   // sesi dari CLI (tanpa baris database): tetap berlabel latihan
      idByKey.set(key, id);
    }
    return idByKey.get(key);
  }

  function label(alerts) {
    if (!enabled || !Array.isArray(alerts)) return;
    refreshIndex();
    for (const a of alerts) {
      const key = typeof a.full_log === 'string' ? index.get(`${a.agent_name}\n${a.full_log}`) : undefined;
      if (key) a.replay = { session_id: sessionIdOf(key) };
      else if (a.replay) delete a.replay;
    }
  }

  if (enabled) log.log(`[academy] Attack Replay: spool ${jobsDir}, sesi ${sessionsDir}, maks ${maxActive} sesi bersamaan.`);

  return {
    enabled, maxActive, catalog, scenario, engineStatus, decorate, newKey, requestStart, requestStop, requestStopAll,
    sync, label, isFinal: (status) => FINAL.has(status),
  };
}

module.exports = { createReplay, summarizeVerify };
