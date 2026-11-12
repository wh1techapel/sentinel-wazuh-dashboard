import axios from 'axios';
import { API_BASE } from './api';
import { auth } from './auth';

/* Klien API mode Academy (Personal SOC Workspace, kelas, tinjauan guru). Semua batas akses ditegakkan backend;
   fungsi di sini hanya memanggilnya. */

const cfg = () => ({ headers: auth.getAuthHeaders() });
const u = (path) => `${API_BASE}${path}`;
const body = (p) => p.then((r) => r.data);

export const academyApi = {
  me: () => body(axios.get(u('/api/me'), cfg())),
  changePassword: (currentPassword, newPassword) =>
    body(axios.post(u('/api/auth/password'), { current_password: currentPassword, new_password: newPassword }, cfg())),

  getPreferences: () => body(axios.get(u('/api/me/preferences'), cfg())),
  savePreferences: (data) => body(axios.put(u('/api/me/preferences'), { data }, cfg())),

  queries: () => body(axios.get(u('/api/workspace/queries'), cfg())),
  saveQuery: (q) => body(axios.post(u('/api/workspace/queries'), q, cfg())),
  deleteQuery: (id) => body(axios.delete(u(`/api/workspace/queries/${id}`), cfg())),

  cases: () => body(axios.get(u('/api/workspace/cases'), cfg())),
  createCase: (title) => body(axios.post(u('/api/workspace/cases'), { title }, cfg())),
  getCase: (id) => body(axios.get(u(`/api/workspace/cases/${id}`), cfg())),
  updateCase: (id, patch) => body(axios.patch(u(`/api/workspace/cases/${id}`), patch, cfg())),
  deleteCase: (id) => body(axios.delete(u(`/api/workspace/cases/${id}`), cfg())),
  addNote: (caseId, text) => body(axios.post(u(`/api/workspace/cases/${caseId}/notes`), { body: text }, cfg())),
  updateNote: (id, text) => body(axios.patch(u(`/api/workspace/notes/${id}`), { body: text }, cfg())),
  deleteNote: (id) => body(axios.delete(u(`/api/workspace/notes/${id}`), cfg())),
  addEvidence: (caseId, payload) => body(axios.post(u(`/api/workspace/cases/${caseId}/evidence`), payload, cfg())),
  updateEvidence: (id, note) => body(axios.patch(u(`/api/workspace/evidence/${id}`), { note }, cfg())),
  deleteEvidence: (id) => body(axios.delete(u(`/api/workspace/evidence/${id}`), cfg())),
  activity: () => body(axios.get(u('/api/workspace/activity'), cfg())),

  classes: () => body(axios.get(u('/api/academy/classes'), cfg())),
  createClass: (payload) => body(axios.post(u('/api/academy/classes'), payload, cfg())),
  updateClass: (id, patch) => body(axios.patch(u(`/api/academy/classes/${id}`), patch, cfg())),
  users: (params = {}) => body(axios.get(u(`/api/academy/users?${new URLSearchParams(params)}`), cfg())),
  createUser: (payload) => body(axios.post(u('/api/academy/users'), payload, cfg())),
  bulkStudents: (classId, text) => body(axios.post(u('/api/academy/users/bulk'), { class_id: classId, text }, cfg())),
  resetPassword: (id) => body(axios.post(u(`/api/academy/users/${id}/reset-password`), {}, cfg())),
  updateUser: (id, patch) => body(axios.patch(u(`/api/academy/users/${id}`), patch, cfg())),

  reviewClass: (id) => body(axios.get(u(`/api/academy/review/classes/${id}`), cfg())),
  reviewUser: (id) => body(axios.get(u(`/api/academy/review/users/${id}`), cfg())),
  reviewCase: (userId, caseId) => body(axios.get(u(`/api/academy/review/users/${userId}/cases/${caseId}`), cfg())),
};

export const errorText = (err, fallback = 'Terjadi kesalahan. Coba lagi.') =>
  err?.response?.data?.error || (err?.response ? fallback : 'Tidak bisa menghubungi server');

export const ROLE_LABEL = { admin: 'Administrator', teacher: 'Guru', student: 'Siswa' };
export const roleLabel = (user) => ROLE_LABEL[user?.role] || 'Analis SOC';
export const isStaff = (user) => user?.role === 'admin' || user?.role === 'teacher';

export function initials(user) {
  const name = (user?.display_name || user?.username || 'admin').trim();
  const parts = name.split(/\s+/).filter(Boolean);
  const text = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
  return text.toUpperCase();
}

export const VERDICTS = [
  { id: 'undetermined', label: 'Belum ditentukan' },
  { id: 'true_positive', label: 'True positive' },
  { id: 'false_positive', label: 'False positive' },
  { id: 'benign', label: 'Aktivitas sah' },
];
export const VERDICT_LABEL = Object.fromEntries(VERDICTS.map((v) => [v.id, v.label]));
export const CASE_SEVERITIES = ['low', 'medium', 'high', 'critical'];

const ACTIVITY_LABEL = {
  login: 'Masuk',
  logout: 'Keluar',
  password_change: 'Mengganti kata sandi',
  'case.create': 'Membuat kasus',
  'case.update': 'Mengubah kasus',
  'case.close': 'Menutup kasus',
  'case.reopen': 'Membuka lagi kasus',
  'case.delete': 'Menghapus kasus',
  'note.add': 'Menambah catatan',
  'note.update': 'Mengubah catatan',
  'note.delete': 'Menghapus catatan',
  'evidence.add': 'Menambah bukti',
  'evidence.update': 'Mengubah catatan bukti',
  'evidence.remove': 'Menghapus bukti',
  'query.save': 'Menyimpan filter',
  'query.delete': 'Menghapus filter',
};

export function activityText(entry) {
  const label = ACTIVITY_LABEL[entry.action] || entry.action;
  const d = entry.detail || {};
  const parts = [];
  if (d.title) parts.push(`"${d.title}"`);
  if (d.name) parts.push(`"${d.name}"`);
  if (d.rule_id) parts.push(`rule ${d.rule_id}`);
  return { label, detail: parts.join(' · ') };
}

/* Preferensi akun <-> state dashboard. Server hanya menyimpan kunci yang dikenal; sisanya diabaikan di sini juga. */
const SETTING_KEYS = ['refreshSec', 'hours', 'limit', 'tz'];

export function prefsPayload({ settings, dataSource, agentScope, sidebarCollapsed }) {
  const out = {};
  for (const k of SETTING_KEYS) if (settings[k] !== undefined) out[k] = settings[k];
  out.dataSource = dataSource;
  out.agentScope = agentScope;
  out.sidebar = sidebarCollapsed ? 'rail' : 'full';
  return out;
}

export function splitPrefs(data = {}) {
  const settingsPatch = {};
  for (const k of SETTING_KEYS) if (data[k] !== undefined) settingsPatch[k] = data[k];
  return {
    settingsPatch,
    dataSource: data.dataSource,
    agentScope: data.agentScope,
    sidebarCollapsed: data.sidebar === undefined ? undefined : data.sidebar === 'rail',
  };
}

// Kunci localStorage berisi preferensi pengguna sebelumnya. Dibersihkan saat keluar di komputer lab bersama.
export const PERSONAL_STORAGE_KEYS = ['sn_settings', 'sn_dataSource', 'sn_agentScope'];

export function clearPersonalStorage() {
  for (const k of PERSONAL_STORAGE_KEYS) {
    try { localStorage.removeItem(k); } catch { /* storage tidak tersedia */ }
  }
}
