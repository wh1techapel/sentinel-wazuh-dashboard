import { TRIAGE } from './academy';

/* Triase per workspace (ADR-13): peta alert_id -> { status, note, updated_at } milik akun yang sedang masuk.
   Alert tanpa tanda berstatus "new" (Baru). */

export const triageStatusOf = (marks, alertId) => (marks && marks[alertId] ? marks[alertId].status : 'new');

export function countByTriage(alerts, marks) {
  const out = Object.fromEntries(TRIAGE.map((t) => [t.id, 0]));
  for (const a of alerts) out[triageStatusOf(marks, a.id)] += 1;
  return out;
}

export function filterByTriage(alerts, marks, status) {
  if (!status) return alerts;
  return alerts.filter((a) => triageStatusOf(marks, a.id) === status);
}

// Batas server untuk satu kali tandai massal dan tambah bukti massal.
export const TRIAGE_BATCH = 200;
export const EVIDENCE_BATCH = 50;

// Alert terbaru lebih dulu; dipakai saat daftar lebih panjang dari batas satu permintaan.
export const newestFirst = (alerts) =>
  [...alerts].sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
