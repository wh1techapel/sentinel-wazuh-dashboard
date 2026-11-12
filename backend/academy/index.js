'use strict';

// Mode Academy (ADR-01): dipasang oleh server.js hanya bila SENTINEL_MODE=academy. Di mode protect modul ini tidak
// pernah dimuat, jadi route di bawah ini tidak ada sama sekali.

const { openDb } = require('./db');
const { createStore } = require('./store');
const { createAuth, bootstrapAdmin } = require('./auth');
const { meRouter, workspaceRouter, managementRouter, healthRouter } = require('./routes');
const { createReplay } = require('./replay');
const { replayRouter } = require('./replayRoutes');
const { errorHandler, clampInt } = require('./http');

function createAcademy({ env = process.env, log = console } = {}) {
  const secret = env.JWT_SECRET || '';
  if (secret.length < 32) throw new Error('JWT_SECRET wajib diisi, minimal 32 karakter, di mode academy');

  const dbPath = env.ACADEMY_DB_PATH || '/data/academy.db';
  const sessionHours = clampInt(env.ACADEMY_SESSION_HOURS, 1, 24, 10);
  const bcryptCost = clampInt(env.ACADEMY_BCRYPT_COST, 4, 14, 12);

  const db = openDb(dbPath);
  const store = createStore(db);
  bootstrapAdmin({ store, env, log });
  store.pruneSessions();

  const auth = createAuth({ store, secret, sessionHours, bcryptCost, log });
  const replay = createReplay({ env, store, log });
  const authenticate = auth.authenticate();
  const authenticatePending = auth.authenticate({ allowPending: true });

  log.log(`[academy] Mode Academy aktif. Database: ${dbPath}. Sesi ${sessionHours} jam.`);

  return {
    store,
    replay,
    authRouter: auth.router,
    authenticate,
    requireRole: auth.requireRole,
    // Alert dari sesi Attack Replay diberi label latihan (ADR-20) di satu titik: semua pemakai alertsService (route
    // alert, bukti, triase) melihat label yang sama. Mode Protect tidak pernah memanggil ini.
    attachAlerts(alertsService) {
      const getAlerts = alertsService.getAlerts.bind(alertsService);
      alertsService.getAlerts = async (opts) => {
        const payload = await getAlerts(opts);
        replay.label(payload.alerts);
        return payload;
      };
    },
    // Route workspace dan manajemen butuh alertsService (untuk mengambil bukti), jadi dipasang setelah dibuat.
    mount(app, { alertsService }) {
      app.use('/api/me', meRouter({ store, authenticate, authenticatePending }));
      app.use('/api/workspace', workspaceRouter({ store, authenticate, alertsService }));
      app.use('/api/academy/replay', replayRouter({ store, authenticate, requireRole: auth.requireRole, replay }));
      app.use('/api/academy/health', healthRouter({ authenticate, requireRole: auth.requireRole, replay, alertsService, env }));
      app.use('/api/academy', managementRouter({
        store, authenticate, requireRole: auth.requireRole, hashPassword: auth.hashPassword,
      }));
      app.use(errorHandler(log));
    },
    close() {
      db.close();
    },
  };
}

module.exports = { createAcademy };
