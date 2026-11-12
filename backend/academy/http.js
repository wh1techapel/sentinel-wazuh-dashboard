'use strict';

// Kesalahan HTTP dan validasi input untuk route Academy. Pesan berbahasa Indonesia karena langsung ditampilkan di UI.

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const bad = (message, code = 'invalid') => new HttpError(400, message, code);
const notFound = (message = 'Data tidak ditemukan') => new HttpError(404, message, 'not_found');
const forbidden = (message = 'Tidak diizinkan untuk peran Anda') => new HttpError(403, message, 'forbidden');
const conflict = (message) => new HttpError(409, message, 'conflict');

const CONTROL_SINGLE = /[\x00-\x1F\x7F]/g;
const CONTROL_MULTI = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

// Teks dari pengguna: dipangkas, karakter kontrol dibuang, panjang dibatasi.
function text(value, { field, min = 0, max = 200, multiline = false, optional = false } = {}) {
  if (value === undefined || value === null) {
    if (optional) return undefined;
    throw bad(`${field} wajib diisi`);
  }
  if (typeof value !== 'string') throw bad(`${field} harus berupa teks`);
  let v = multiline
    ? value.replace(/\r\n?/g, '\n').replace(CONTROL_MULTI, '')
    : value.replace(CONTROL_SINGLE, ' ').replace(/\s+/g, ' ');
  v = v.trim();
  if (v.length < min) throw bad(min <= 1 ? `${field} wajib diisi` : `${field} minimal ${min} karakter`);
  if (v.length > max) throw bad(`${field} maksimal ${max} karakter`);
  return v;
}

// Id di path URL. Nilai yang tidak masuk akal diperlakukan seperti data yang tidak ada.
function pathId(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) throw notFound();
  return n;
}

// Id di body JSON.
function bodyId(value, field) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(n) || n <= 0 || n > 2147483647) throw bad(`${field} tidak valid`);
  return n;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw bad(`${field} tidak valid`);
  return value;
}

function flag(value, field) {
  if (typeof value !== 'boolean') throw bad(`${field} harus true atau false`);
  return value;
}

function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}

const isUniqueViolation = (err) => /UNIQUE constraint failed/i.test(String(err && err.message));

function errorHandler(log = console) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, code: err.code });
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Body JSON tidak valid', code: 'invalid_json' });
    }
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Data terlalu besar', code: 'too_large' });
    }
    log.error(`[academy] ${req.method} ${req.originalUrl}: ${(err && err.stack) || err}`);
    return res.status(500).json({ error: 'Terjadi kesalahan di server', code: 'server_error' });
  };
}

module.exports = {
  HttpError, bad, notFound, forbidden, conflict,
  text, pathId, bodyId, oneOf, flag, clampInt, isUniqueViolation, errorHandler,
};
