// Subtitle Bahasa Indonesia dari waktu kata NYATA (vo-alignment.json). Teks = naskah referensi (ejaan resmi: "siber",
// "JAGAD AI"); bilangan yang diucapkan ditulis sebagai angka (2023, 5,16 miliar) seperti konvensi subtitle.
// Maks 84 karakter per cue (2 baris × ±42); kalimat dipecah di tanda baca lalu, bila masih panjang, di batas kata yang
// paling seimbang. L15–L16 (logo + tagline) tanpa subtitle karena kata yang sama tampil di layar.
import React from "react";
import { FONT_UI } from "../lib/fonts";
import { WORDS } from "./time";

export type Cue = { start: number; end: number; text: string; line: string };
type Wd = (typeof WORDS)[number];
const MAX = 84;
const NUMS: [RegExp, string][] = [
  [/dua ribu dua puluh tiga/g, "2023"],
  [/dua ribu dua puluh empat/g, "2024"],
  [/dua ribu dua puluh lima/g, "2025"],
  [/lima koma enam belas miliar/g, "5,16 miliar"],
];
export const fmt = (ws: Wd[]) => NUMS.reduce((s, [re, r]) => s.replace(re, r), ws.map((w) => w.display).join(" "));

function splitBalanced(ws: Wd[]): Wd[][] {
  if (fmt(ws).length <= MAX || ws.length < 2) return [ws];
  let best = 1;
  let bestScore = Infinity;
  for (let i = 1; i < ws.length; i++) {
    const a = fmt(ws.slice(0, i)).length;
    const b = fmt(ws.slice(i)).length;
    // jangan memisahkan bilangan yang diucapkan (kata angka berurutan)
    const inNumber = /^(dua|ribu|puluh|tiga|empat|lima|koma|enam|belas)$/.test(ws[i].display) && /^(dua|ribu|puluh|lima|koma|enam)$/.test(ws[i - 1].display);
    const score = Math.abs(a - b) + (inNumber ? 1000 : 0);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return [...splitBalanced(ws.slice(0, best)), ...splitBalanced(ws.slice(best))];
}

function build(): Cue[] {
  const cues: Cue[] = [];
  const lines = [...new Set(WORDS.map((w) => w.line))].filter((l) => l !== "L15" && l !== "L16");
  for (const id of lines) {
    const ws = WORDS.filter((w) => w.line === id);
    const parts: Wd[][] = [];
    let cur: Wd[] = [];
    for (const w of ws) {
      cur.push(w);
      if (/[,.?]$/.test(w.display)) {
        parts.push(cur);
        cur = [];
      }
    }
    if (cur.length) parts.push(cur);
    const merged: Wd[][] = [];
    for (const part of parts) {
      const last = merged[merged.length - 1];
      if (last && fmt([...last, ...part]).length <= MAX) merged[merged.length - 1] = [...last, ...part];
      else merged.push(part);
    }
    for (const m of merged.flatMap(splitBalanced)) cues.push({ line: id, start: m[0].s - 0.08, end: m[m.length - 1].e + 0.3, text: fmt(m) });
  }
  // tanpa tumpang tindih; jeda < 0,35 s ditutup agar subtitle tidak berkedip
  for (let i = 0; i < cues.length - 1; i++) {
    const gap = cues[i + 1].start - cues[i].end;
    if (gap < 0.35) cues[i].end = cues[i + 1].start - 0.001;
  }
  return cues;
}
export const CUES90 = build();

export const Captions90: React.FC<{ t: number }> = ({ t }) => {
  const cue = CUES90.find((c) => t >= c.start && t < c.end);
  if (!cue) return null;
  const o = Math.min(1, (t - cue.start) / 0.12, (cue.end - t) / 0.12);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, display: "flex", justifyContent: "center", opacity: o }}>
      <div
        style={{
          maxWidth: 920, // 1000 menyentuh pojok label "Data Demonstrasi" (x ≥ 1447) pada cue dua baris; 920 → celah 27 px
          padding: "8px 20px",
          borderRadius: 7,
          background: "rgba(3, 8, 20, 0.58)",
          color: "#F8FAFC",
          fontFamily: FONT_UI,
          fontWeight: 600,
          fontSize: 31,
          lineHeight: 1.3,
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};
