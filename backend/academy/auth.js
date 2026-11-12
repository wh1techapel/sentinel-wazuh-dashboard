'use strict';

// Autentikasi mode Academy (ADR-05): akun di database, JWT yang menunjuk ke sesi di database, sehingga logout,
// penonaktifan akun, dan reset kata sandi langsung mengakhiri sesi.

const crypto = require('node:crypto');
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// 3–32 karakter, huruf kecil/angka/titik/garis bawah/strip, diawali dan diakhiri huruf atau angka.
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/;

const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwertyui', 'qwerty123',
  'sentinel', 'sentinel1', 'sentinel123', 'admin123', 'katasandi', 'rahasia1', 'rahasia123', 'iloveyou',
]);

function passwordProblem(password, username) {
  if (typeof password !== 'string' || password.length < 8) return 'Kata sandi minimal 8 karakter';
  if (password.length > 200) return 'Kata sandi maksimal 200 karakter';
  if (username && password.toLowerCase().includes(String(username).toLowerCase())) {
    return 'Kata sandi tidak boleh memuat username';
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) return 'Kata sandi terlalu umum, pilih yang lain';
  return null;
}

// Kata sandi awal yang mudah didiktekan guru: tanpa huruf/angka yang mirip (i, l, o, 0, 1). Contoh: "k7mp-3xqa".
const PASSWORD_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
function generatePassword() {
  const part = () => Array.from({ length: 4 }, () => PASSWORD_ALPHABET[crypto.randomInt(PASSWORD_ALPHABET.length)]).join('');
  return `${part()}-${part()}`;
}

// Pembatas percobaan login. Kunci per (IP, username) supaya satu siswa yang salah ketik tidak mengunci seluruh kelas
// yang keluar lewat NAT yang sama, ditambah batas per IP untuk menahan tebakan ke banyak akun sekaligus.
function createLoginLimiter({ windowMs = 15 * 60 * 1000, perAccount = 8, perIp = 40 } = {}) {
  const hits = new Map();
  const live = (key) => {
    const h = hits.get(key);
    if (!h) return null;
    if (Date.now() - h.start > windowMs) { hits.delete(key); return null; }
    return h;
  };
  const keys = (ip, username) => [`a|${ip}|${username}`, `i|${ip}`];
  return {
    blockedUntil(ip, username) {
      const [ka, ki] = keys(ip, username);
      const a = live(ka);
      const i = live(ki);
      const until = [];
      if (a && a.count >= perAccount) until.push(a.start + windowMs);
      if (i && i.count >= perIp) until.push(i.start + windowMs);
      return until.length ? Math.max(...until) : 0;
    },
    fail(ip, username) {
      for (const key of keys(ip, username)) {
        const h = live(key);
        if (h) h.count += 1;
        else hits.set(key, { count: 1, start: Date.now() });
      }
      if (hits.size > 20000) for (const key of hits.keys()) live(key);
    },
    success(ip, username) { hits.delete(keys(ip, username)[0]); },
  };
}

function bootstrapAdmin({ store, env, log }) {
  if (store.countUsers() > 0) return null;
  const username = String(env.ADMIN_USERNAME || '').trim().toLowerCase();
  const hash = env.ADMIN_PASSWORD_HASH || '';
  if (!username || !hash) {
    throw new Error('Database Academy masih kosong: isi ADMIN_USERNAME dan ADMIN_PASSWORD_HASH untuk membuat admin pertama');
  }
  if (!USERNAME_RE.test(username)) throw new Error('ADMIN_USERNAME harus 3–32 karakter: huruf kecil, angka, titik, garis bawah, strip');
  if (!/^\$2[aby]\$\d{2}\$/.test(hash)) throw new Error('ADMIN_PASSWORD_HASH bukan hash bcrypt (buat dengan: npm run hash)');
  // ADMIN_MUST_CHANGE=1 (set by the permanent installer) forces the first admin to replace the printed
  // one-time password on first login. Unset (test-stack, dev) keeps the admin logging straight in.
  const mustChange = /^(1|true|yes)$/i.test(String(env.ADMIN_MUST_CHANGE || '').trim());
  const id = store.createUser({ username, display_name: 'Administrator', role: 'admin', password_hash: hash, must_change_password: mustChange });
  store.audit(null, 'user.bootstrap_admin', id);
  log.log(`[academy] Admin pertama dibuat dari .env: ${username}${mustChange ? ' (wajib ganti kata sandi saat login pertama)' : ''}`);
  return id;
}

function createAuth({ store, secret, sessionHours = 10, bcryptCost = 12, log = console, limiter = createLoginLimiter() }) {
  const ttlSec = Math.round(sessionHours * 3600);
  // Hash pembanding untuk username yang tidak ada, agar waktu respons tidak membocorkan akun mana yang ada.
  const dummyHash = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), bcryptCost);
  const hashPassword = (password) => bcrypt.hash(password, bcryptCost);

  function issueSession(user, req) {
    const sid = crypto.randomBytes(24).toString('base64url');
    store.createSession({
      id: sid,
      user_id: user.id,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
      ip: req.ip || null,
    });
    const token = jwt.sign({ sid, sub: String(user.id), role: user.role }, secret, { expiresIn: ttlSec });
    return { token, expiresIn: ttlSec };
  }

  const sessionInvalid = (res) =>
    res.status(401).json({ error: 'Sesi berakhir. Silakan masuk lagi.', code: 'session_invalid' });

  // allowPending: izinkan akun yang wajib ganti kata sandi (hanya untuk endpoint akun).
  function authenticate({ allowPending = false } = {}) {
    return (req, res, next) => {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      if (!token) return res.status(401).json({ error: 'Silakan masuk dulu', code: 'auth_required' });
      let payload;
      try {
        payload = jwt.verify(token, secret);
      } catch {
        return sessionInvalid(res);
      }
      const s = payload && typeof payload.sid === 'string' ? store.sessionWithUser(payload.sid) : null;
      if (!s || s.revoked_at || s.expires_at <= new Date().toISOString()
        || String(s.user_id) !== String(payload.sub) || !s.user || !s.user.active) {
        return sessionInvalid(res);
      }
      if (!allowPending && s.user.must_change_password) {
        return res.status(403).json({ error: 'Ganti kata sandi awal Anda dulu', code: 'password_change_required' });
      }
      req.user = s.user;
      req.sessionId = s.sid;
      return next();
    };
  }

  const requireRole = (...roles) => (req, res, next) => (
    req.user && roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ error: 'Tidak diizinkan untuk peran Anda', code: 'forbidden' })
  );

  const router = express.Router();
  const pending = authenticate({ allowPending: true });

  router.post('/login', async (req, res) => {
    const ip = req.ip || 'unknown';
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      return res.status(400).json({ error: 'Username dan kata sandi wajib diisi', code: 'invalid' });
    }
    if (username.length > 64 || password.length > 200) {
      return res.status(400).json({ error: 'Username atau kata sandi terlalu panjang', code: 'invalid' });
    }
    const uname = username.trim().toLowerCase();
    const until = limiter.blockedUntil(ip, uname);
    if (until) {
      const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60000));
      return res.status(429).json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`, code: 'rate_limited' });
    }
    const cred = store.credentialsByUsername(uname);
    const ok = await bcrypt.compare(password, cred ? cred.password_hash : dummyHash);
    if (!cred || !ok) {
      limiter.fail(ip, uname);
      log.warn(`[AUTH] Login gagal dari ${ip}`);
      return res.status(401).json({ error: 'Username atau kata sandi salah', code: 'invalid_credentials' });
    }
    if (!cred.active) {
      return res.status(403).json({ error: 'Akun ini dinonaktifkan. Hubungi guru atau admin.', code: 'account_disabled' });
    }
    limiter.success(ip, uname);
    store.touchLogin(cred.id);
    const user = store.userById(cred.id);
    const session = issueSession(user, req);
    store.logActivity(user.id, 'login');
    log.log(`[AUTH] Login ${user.username} (${user.role}) dari ${ip}`);
    return res.json({ ...session, user });
  });

  router.get('/verify', pending, (req, res) => res.json({ valid: true, user: req.user }));

  router.post('/logout', pending, (req, res) => {
    store.revokeSession(req.sessionId);
    store.logActivity(req.user.id, 'logout');
    res.json({ message: 'Logged out' });
  });

  router.post('/password', pending, async (req, res) => {
    const ip = req.ip || 'unknown';
    const { current_password: current, new_password: next } = req.body || {};
    if (typeof current !== 'string' || typeof next !== 'string') {
      return res.status(400).json({ error: 'Isi kata sandi lama dan kata sandi baru', code: 'invalid' });
    }
    if (limiter.blockedUntil(ip, req.user.username)) {
      return res.status(429).json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.', code: 'rate_limited' });
    }
    if (!(await bcrypt.compare(current, store.passwordHashById(req.user.id) || dummyHash))) {
      limiter.fail(ip, req.user.username);
      return res.status(400).json({ error: 'Kata sandi lama salah', code: 'wrong_password' });
    }
    const problem = passwordProblem(next, req.user.username);
    if (problem) return res.status(400).json({ error: problem, code: 'weak_password' });
    if (next === current) return res.status(400).json({ error: 'Kata sandi baru harus berbeda dari yang lama', code: 'weak_password' });
    store.setPassword(req.user.id, await hashPassword(next), false);
    // Sesi lain (komputer lain) diakhiri; sesi yang sedang dipakai tetap berlaku.
    store.revokeUserSessions(req.user.id, req.sessionId);
    store.logActivity(req.user.id, 'password_change');
    return res.json({ user: store.userById(req.user.id) });
  });

  return { router, authenticate, requireRole, hashPassword };
}

module.exports = {
  createAuth, createLoginLimiter, bootstrapAdmin, passwordProblem, generatePassword, USERNAME_RE,
};
