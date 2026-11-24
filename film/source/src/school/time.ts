// SENTINEL for School — teaser "Coming Soon" (audio-first). Semua waktu dalam DETIK film, jadi kode tidak terikat fps.
// Sumber kebenaran timing: src/school/vo-alignment.json (faster-whisper small + batas kata dikunci ke 16 jeda nyata VO,
// tools/school/build_alignment.py). Film = waktu VO + VO_OFFSET. VO ElevenLabs asli TIDAK diubah tempo/pitch-nya.
import align from "./vo-alignment.json";

export const FPS = 60;
/** Jeda pembuka sebelum VO: logo iklan pertama menutup menjadi garis cahaya (kata pertama jatuh di 1,055 s). */
export const VO_OFFSET = 1.0;
/** Durasi teaser: VO 34,77 s + offset 1,0 s + tahan Coming Soon/tagline + larut ke bidang pembuka iklan pertama. */
export const TOTAL_S = 39.0;

type Word = { line: string; idx: number; display: string; s: number; e: number };
type Line = { id: string; text: string; start: number; end: number };
const A = align as unknown as { words: Word[]; lines: Line[] };

const find = (line: string, idx: number) => {
  const w = A.words.find((x) => x.line === line && x.idx === idx);
  if (!w) throw new Error(`kata ${line}#${idx} tidak ada di vo-alignment.json`);
  return w;
};
/** Awal kata (detik film). */
export const ws = (line: string, idx: number) => find(line, idx).s + VO_OFFSET;
/** Akhir kata (detik film). */
export const we = (line: string, idx: number) => find(line, idx).e + VO_OFFSET;
export const LINES = A.lines.map((l) => ({ ...l, start: l.start + VO_OFFSET, end: l.end + VO_OFFSET }));
export const lineStart = (id: string) => (A.lines.find((l) => l.id === id)?.start ?? NaN) + VO_OFFSET;
export const lineEnd = (id: string) => (A.lines.find((l) => l.id === id)?.end ?? NaN) + VO_OFFSET;

/** Waktu kunci narasi (detik film). */
export const K = {
  setiap: ws("L01", 0),
  serangan: ws("L01", 1),
  jejak: ws("L01", 3),
  jejakE: we("L01", 3),
  namun: ws("L02", 0),
  membaca: ws("L02", 6),
  membacaE: we("L02", 6),
  di: ws("L03", 0),
  peringatan: ws("L03", 3),
  peringatanE: we("L03", 3),
  ada: ws("L03", 4),
  pola: ws("L03", 5),
  dipahamiE: we("L03", 8),
  bukti: ws("L03", 9),
  ditelusuriE: we("L03", 12),
  dan: ws("L03", 13),
  keputusan: ws("L03", 14),
  yang3: ws("L03", 15),
  diambil: ws("L03", 17),
  diambilE: we("L03", 17),
  bagaimana: ws("L04", 0),
  pengalaman: ws("L04", 2),
  dimulai: ws("L04", 5),
  sekolah: ws("L04", 8),
  sekolahE: we("L04", 8),
  satu: ws("L05", 0),
  soc: ws("L05", 2),
  socE: we("L05", 2),
  setiap2: ws("L06", 0),
  siswa: ws("L06", 1),
  ruang: ws("L06", 3),
  sendiri: ws("L06", 5),
  sendiriE: we("L06", 5),
  belajar: ws("L07", 0),
  deteksi: ws("L07", 1),
  deteksiE: we("L07", 1),
  analisis: ws("L07", 2),
  analisisE: we("L07", 2),
  dan7: ws("L07", 3),
  memahami: ws("L07", 4),
  ancamanE: we("L07", 6),
  inilah: ws("L08", 0),
  berikutnya: ws("L08", 2),
  dari: ws("L08", 3),
  sentinel1: ws("L08", 4),
  sentinel1E: we("L08", 4),
  sentinel2: ws("L09", 0),
  for_: ws("L09", 1),
  school: ws("L09", 2),
  schoolE: we("L09", 2),
  coming: ws("L10", 0),
  soon: ws("L10", 1),
  soonE: we("L10", 1),
};
