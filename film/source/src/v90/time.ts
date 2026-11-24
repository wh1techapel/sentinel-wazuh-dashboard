// SENTINEL 90 detik (audio-first). Semua waktu dalam DETIK film, sehingga kode tidak terikat fps.
// Sumber kebenaran timing: src/v90/vo-alignment.json (forced alignment MMS_FA atas VO ElevenLabs asli,
// diverifikasi Whisper large-v3; lihat docs/v90/audio/ALIGNMENT-REPORT.md). Film = waktu VO + VO_OFFSET.
import align from "./vo-alignment.json";

export const FPS_FINAL = 60;
export const FPS_ANIMATIC = 30;
/** Jeda pembuka sebelum VO dimulai (detik). Kata pertama jatuh di 0,80 + 0,10 = 0,90 s. */
export const VO_OFFSET = 0.8;
/** Durasi film: VO 89,809 s + offset 0,8 s + ekor tahan logo ±1,4 s. Akhir ucapan "Noise." = 90,35 s. */
export const TOTAL_S = 92.0;

type Word = { line: string; idx: number; display: string; s: number; e: number; score: number };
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
export const lineStart = (id: string) => (A.lines.find((l) => l.id === id)?.start ?? NaN) + VO_OFFSET;
export const lineEnd = (id: string) => (A.lines.find((l) => l.id === id)?.end ?? NaN) + VO_OFFSET;
export const WORDS = A.words.map((w) => ({ ...w, s: w.s + VO_OFFSET, e: w.e + VO_OFFSET }));
export const LINES = A.lines.map((l) => ({ ...l, start: l.start + VO_OFFSET, end: l.end + VO_OFFSET }));
