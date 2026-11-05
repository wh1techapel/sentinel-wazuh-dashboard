// Preferensi per-browser (bukan data bersama). Semua akses localStorage dibungkus
// try/catch: mode privat / storage diblokir tidak boleh membuat dashboard gagal.
const KEY = 'sn_settings';

export const DEFAULT_SETTINGS = {
  refreshSec: 5,   // polling mode Real; 0 = manual
  hours: 24,       // rentang data yang diminta ke /api/alerts (1-168)
  limit: 1000,     // batas jumlah alert per permintaan
  tz: 'WIB',
  wazuhUrl: '',    // kosong = https://<host yang sama>/
};

export const REFRESH_OPTIONS = [5, 10, 30, 60, 0];
export const HOURS_OPTIONS = [1, 6, 24, 72, 168];
export const LIMIT_OPTIONS = [500, 1000, 2000];

export function loadSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    const s = { ...DEFAULT_SETTINGS, ...raw };
    if (!REFRESH_OPTIONS.includes(s.refreshSec)) s.refreshSec = DEFAULT_SETTINGS.refreshSec;
    if (!HOURS_OPTIONS.includes(s.hours)) s.hours = DEFAULT_SETTINGS.hours;
    if (!LIMIT_OPTIONS.includes(s.limit)) s.limit = DEFAULT_SETTINGS.limit;
    if (!['WIB', 'WITA', 'WIT'].includes(s.tz)) s.tz = DEFAULT_SETTINGS.tz;
    if (typeof s.wazuhUrl !== 'string' || (s.wazuhUrl && !isHttpUrl(s.wazuhUrl))) s.wazuhUrl = '';
    return s;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage tidak tersedia */ }
}

export function isHttpUrl(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export const wazuhDashboardUrl = (s) => s.wazuhUrl || `https://${window.location.hostname}/`;

export function readPref(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : v; } catch { return fallback; }
}
export function writePref(key, value) {
  try { localStorage.setItem(key, value); } catch { /* storage tidak tersedia */ }
}
