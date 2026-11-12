/* Attack Replay (tahap 3, ADR-19 sampai ADR-23): label dan perhitungan kecil untuk halaman Latihan dan tinjauan.
   Semua batas akses ditegakkan backend; kunci jawaban hanya datang dari route guru dan admin. */

export const REPLAY_STATUS = {
  queued: 'Menunggu engine',
  running: 'Berjalan',
  done: 'Selesai',
  stopped: 'Dihentikan',
  failed: 'Gagal',
  rejected: 'Ditolak',
};
const ACTIVE = new Set(['queued', 'running']);
export const isActiveReplay = (s) => !!s && ACTIVE.has(s.status);

export const SPEED_LABEL = { normal: 'Normal', cepat: 'Cepat', uji: 'Uji' };
export function speedText(speed, scenario) {
  const base = SPEED_LABEL[speed] || speed;
  const min = scenario?.duration_min?.[speed];
  return min ? `${base} · ${min} mnt` : base;
}

// Tahap di skenario (field `phase`), hanya tampil di sisi guru.
export const PHASE_LABEL = {
  'aktivitas-sah': 'aktivitas sah',
  'enumerasi-akun': 'enumerasi akun',
  'tebak-kata-sandi': 'tebak kata sandi',
  'akses-awal': 'akses awal',
  'eskalasi-hak': 'eskalasi hak',
  persistensi: 'persistensi',
  keluar: 'keluar',
};
export const phaseText = (p) => PHASE_LABEL[p] || (p ? String(p).replace(/-/g, ' ') : '-');

export const progressPct = (s) =>
  (s?.events_total > 0 ? Math.min(100, Math.round((s.events_sent / s.events_total) * 100)) : 0);

// Jumlah alert per sesi dari alert yang sudah dimuat dashboard (label `replay` diberi backend).
export function replayAlertCounts(alerts) {
  const out = {};
  for (const a of alerts || []) {
    const id = a?.replay?.session_id;
    if (id) out[id] = (out[id] || 0) + 1;
  }
  return out;
}

// "9/11 alert yang diharapkan muncul" dari ringkasan verifikasi engine.
export function expectedSummary(verify) {
  const list = Array.isArray(verify?.expected) ? verify.expected : [];
  if (list.length === 0) return null;
  const ok = list.filter((c) => c.ok).length;
  return { ok, total: list.length, all: ok === list.length };
}

export const TRUTH_LABEL = {
  ringkasan: 'Yang terjadi',
  penyerang: 'Penyerang',
  akun_dikuasai: 'Akun yang dikuasai',
  akun_cadangan_penyerang: 'Akun cadangan penyerang',
  aktivitas_sah: 'Aktivitas sah',
  tidak_terdeteksi: 'Tidak terdeteksi Wazuh',
  respons_yang_diharapkan: 'Respons yang diharapkan',
};
export const truthRows = (gt) => Object.entries(gt || {}).map(([key, value]) => ({
  key, label: TRUTH_LABEL[key] || key.replace(/_/g, ' '), value: String(value),
}));

// Sesi latihan yang alert-nya ada di bukti sebuah kasus (untuk tinjauan guru).
export function sessionsInEvidence(evidence) {
  const ids = new Set();
  for (const e of evidence || []) {
    const id = e?.alert?.replay?.session_id;
    if (Number.isInteger(id) && id > 0) ids.add(id);
  }
  return [...ids].sort((a, b) => a - b);
}
