'use strict';

// Route Attack Replay untuk guru dan admin (/api/academy/replay, ADR-19 sampai ADR-23). Guru hanya mengelola sesi
// kelasnya sendiri; sesi kelas lain dijawab 404. Siswa tidak punya akses (403). Semua tindakan tercatat di audit.
// Tidak ada isian teks bebas: guru memilih kelas, skenario dari pustaka, dan kecepatan yang diizinkan engine.

const express = require('express');
const { HttpError, bad, notFound, conflict, pathId, bodyId, oneOf, clampInt } = require('./http');

const unavailable = (message, code) => new HttpError(503, message, code);

function replayRouter({ store, authenticate, requireRole, replay }) {
  const r = express.Router();
  r.use(authenticate, requireRole('admin', 'teacher'));

  const isAdmin = (req) => req.user.role === 'admin';

  function classFor(req, classId) {
    const cls = store.classById(classId);
    if (!cls || (!isAdmin(req) && cls.teacher_id !== req.user.id)) throw notFound('Kelas tidak ditemukan');
    return cls;
  }

  // Sesi yang boleh dilihat pemohon; sesi kelas guru lain diperlakukan seperti tidak ada.
  function sessionFor(req, id) {
    const s = store.replaySessionById(id);
    if (!s) throw notFound('Sesi latihan tidak ditemukan');
    const cls = store.classById(s.class_id);
    if (!isAdmin(req) && (!cls || cls.teacher_id !== req.user.id)) throw notFound('Sesi latihan tidak ditemukan');
    return s;
  }

  const fresh = (s) => {
    replay.sync([s]);
    return store.replaySessionById(s.id);
  };

  function ensureEnabled() {
    if (!replay.enabled) throw unavailable('Attack Replay Engine belum dipasang di server ini', 'replay_disabled');
  }

  // Pustaka skenario (tanpa kunci jawaban) dan status engine serta Wazuh Academy.
  r.get('/', (req, res) => {
    const cat = replay.catalog();
    res.json({
      enabled: replay.enabled,
      engine: replay.engineStatus(),
      scenarios: cat?.scenarios || [],
      max_active: replay.maxActive,
    });
  });

  r.get('/sessions', (req, res) => {
    let classIds = isAdmin(req) ? null : store.classIdsOfTeacher(req.user.id);
    if (req.query.class_id !== undefined) classIds = [classFor(req, pathId(req.query.class_id)).id];
    const limit = clampInt(req.query.limit, 1, 200, 50);
    replay.sync(store.listReplaySessions({ classIds, limit }));
    const engine = replay.engineStatus();
    res.json({ sessions: store.listReplaySessions({ classIds, limit }).map((s) => replay.decorate(s, engine)), engine });
  });

  r.post('/sessions', (req, res) => {
    ensureEnabled();
    const body = req.body || {};
    const cls = classFor(req, bodyId(body.class_id, 'Kelas'));
    if (cls.archived) throw bad('Kelas ini sudah diarsipkan');
    const scn = replay.scenario(typeof body.scenario_id === 'string' ? body.scenario_id : '');
    if (!scn) throw bad('Skenario tidak ada di pustaka');
    const engine = replay.engineStatus();
    if (!engine.alive) throw unavailable('Attack Replay Engine tidak aktif. Hubungi admin sekolah.', 'engine_offline');
    if (!engine.wazuh_ok) throw unavailable('Wazuh Academy tidak menerima event saat ini. Hubungi admin sekolah.', 'wazuh_offline');
    const speed = oneOf(body.speed, engine.speeds, 'Kecepatan');

    replay.sync(store.activeReplaySessions());
    const active = store.activeReplaySessions();
    if (active.some((s) => s.class_id === cls.id)) throw conflict('Kelas ini masih punya sesi latihan yang berjalan');
    if (active.length >= replay.maxActive) {
      throw conflict(`Paling banyak ${replay.maxActive} sesi latihan aktif sekaligus (berjalan atau antre). Tunggu sesi lain selesai.`);
    }

    const key = replay.newKey(cls.id);
    const id = store.createReplaySession({
      session_key: key, class_id: cls.id, scenario_id: scn.id, scenario_version: scn.version ?? null,
      scenario_title: scn.title, speed, requested_by: req.user.id,
    });
    try {
      replay.requestStart({ key, scenarioId: scn.id, speed, classId: cls.id, userId: req.user.id });
    } catch (err) {
      store.updateReplaySession(id, { status: 'failed', note: 'Permintaan tidak bisa diteruskan ke Replay Engine' });
      throw unavailable('Permintaan tidak bisa diteruskan ke Replay Engine. Hubungi admin sekolah.', 'spool_error');
    }
    store.audit(req.user.id, 'replay.start', null, { session_id: id, class_id: cls.id, scenario: scn.id, speed });
    res.status(201).json({ session: replay.decorate(store.replaySessionById(id), engine) });
  });

  r.get('/sessions/:id', (req, res) => {
    const s = fresh(sessionFor(req, pathId(req.params.id)));
    const engine = replay.engineStatus();
    res.json({ session: replay.decorate(s, engine), engine });
  });

  r.post('/sessions/:id/stop', (req, res) => {
    ensureEnabled();
    let s = fresh(sessionFor(req, pathId(req.params.id)));
    if (replay.isFinal(s.status)) throw conflict('Sesi ini sudah berakhir');
    replay.requestStop(s.session_key);
    // Engine yang mati tidak akan membalas; tutup sesi di sini supaya kelas tidak terkunci. Bila engine hidup lagi,
    // berkas .stop membuatnya menolak sesi ini.
    if (!replay.engineStatus().alive) {
      store.updateReplaySession(s.id, { status: 'stopped', note: 'Dihentikan guru saat Replay Engine tidak aktif',
        ended_at: new Date().toISOString() });
    }
    store.audit(req.user.id, 'replay.stop', null, { session_id: s.id, class_id: s.class_id });
    s = store.replaySessionById(s.id);
    res.json({ session: s });
  });

  // Kunci jawaban hanya untuk guru kelas itu dan admin; setiap pembukaan tercatat.
  r.get('/sessions/:id/truth', (req, res) => {
    const s = fresh(sessionFor(req, pathId(req.params.id)));
    const truth = store.replayTruth(s.id);
    if (!truth || !truth.ground_truth) throw conflict('Kunci jawaban belum tersedia: sesi belum dimulai oleh Replay Engine');
    store.audit(req.user.id, 'replay.truth', null, { session_id: s.id, class_id: s.class_id });
    res.json({ session: s, ground_truth: truth.ground_truth, params: truth.params });
  });

  // Tombol henti untuk semua sesi (admin).
  r.post('/stop-all', requireRole('admin'), (req, res) => {
    ensureEnabled();
    replay.requestStopAll();
    replay.sync(store.activeReplaySessions());
    const active = store.activeReplaySessions();
    if (!replay.engineStatus().alive) {
      for (const s of active) {
        store.updateReplaySession(s.id, { status: 'stopped', note: 'Dihentikan admin saat Replay Engine tidak aktif',
          ended_at: new Date().toISOString() });
      }
    }
    store.audit(req.user.id, 'replay.stop_all', null, { sessions: active.map((s) => s.id) });
    res.json({ requested: active.length });
  });

  return r;
}

module.exports = { replayRouter };
