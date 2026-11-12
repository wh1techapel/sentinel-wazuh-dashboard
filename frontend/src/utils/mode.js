import { API_BASE } from './api';

/* Mode backend (docs/academy/DECISIONS.md, ADR-01). Hanya backend Academy yang menyebut modenya di /api/health;
   tanpa field itu, atau bila backend belum terjangkau, dashboard berperilaku seperti biasa (Protect). */
export async function fetchMode() {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.mode === 'academy' ? 'academy' : 'protect';
  } catch {
    return null;
  }
}

/* Cadangan bila /api/health gagal saat halaman dimuat: akun Academy selalu punya id, akun Protect tidak. */
export const modeFromUser = (user) => (user && user.id !== undefined ? 'academy' : null);
