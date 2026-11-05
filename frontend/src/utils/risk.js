/* Skor risiko JAGAD: aturan terprogram, bukan model AI.
   Yang dinilai hanya sinyal serangan, dan yang baru lebih berat dari yang lama, supaya
   kebisingan host atau alert lama tidak pernah terbaca sebagai "sedang diserang". */
const WINDOW_MS = 3600000; // 60 menit
const WINDOW_LABEL = '60 menit terakhir';

const ts = (a) => new Date(a.timestamp).getTime() || 0;
const hasSource = (a) => a.has_source_ip !== false;

/* Event lokal host (systemd, sudo, FIM) tidak punya IP sumber. Baru dihitung bila critical. */
const isSignal = (a) => hasSource(a) || (a.rule_level || 0) >= 9;

export function riskLabel(score) {
  if (score >= 70) return 'CRITICAL';
  if (score >= 45) return 'HIGH';
  if (score >= 20) return 'MEDIUM';
  return 'LOW';
}

export function computeRisk(alerts, now = Date.now()) {
  const signals = (alerts || []).filter(isSignal);
  const recent = signals.filter((a) => now - ts(a) <= WINDOW_MS);
  const older = signals.filter((a) => now - ts(a) > WINDOW_MS);

  const count = (list, min, max = 99) => list.filter((a) => (a.rule_level || 0) >= min && (a.rule_level || 0) <= max).length;
  const crit = count(recent, 9);
  const high = count(recent, 7, 8);
  const med = count(recent, 5, 6);
  const oldCrit = count(older, 9);
  const sources = new Set(recent.filter(hasSource).map((a) => a.source_ip)).size;

  let raw = 0;
  if (crit > 0) raw += 35 + Math.min(crit, 5) * 7;
  raw += Math.min(high, 5) * 4;
  raw += Math.min(med, 20) * 0.5;
  raw += Math.max(0, Math.min(sources, 5) - 1) * 2.5;
  raw += Math.min(oldCrit, 3) * 5;
  const score = Math.min(100, Math.round(raw));

  let summary;
  if (recent.length > 0) {
    summary = `Dalam ${WINDOW_LABEL} tercatat **${crit} critical**, **${high} high**, dan **${med} medium** dari **${sources} IP sumber**.`;
  } else if (older.length > 0) {
    summary = `Tidak ada event serangan dalam ${WINDOW_LABEL}. Pada data yang dimuat ada ${older.length} event lebih lama, ${oldCrit} di antaranya critical.`;
  } else {
    summary = 'Tidak ada event serangan pada data yang dimuat. Event lokal host tanpa IP sumber tidak dihitung sebagai serangan.';
  }

  return {
    score,
    label: riskLabel(score),
    active: recent.length > 0,
    crit, high, med, oldCrit, sources,
    summary,
    basis: `Skor dihitung dengan aturan terprogram, bukan model AI: critical, high, dan medium dalam ${WINDOW_LABEL}, jumlah IP sumber, dan critical yang lebih lama. Event lokal host diabaikan kecuali critical.`,
  };
}
