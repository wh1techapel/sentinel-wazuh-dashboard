// Komponen bersama SENTINEL 90 detik: latar, tipografi kinetik, angka hero (dipakai bersama S01/S02 untuk match cut
// "miliar"), label sumber. Palet dan font sama dengan aplikasi SENTINEL (ART-DIRECTION.md). Tanpa gradien dekoratif:
// gradien hanya sebagai jatuhan cahaya (vignette, panggung).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../lib/fonts";
import { EASE, EaseName } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Progres 0..1 antara a dan b (detik) dengan easing bernama. */
export const p = (t: number, a: number, b: number, ease: EaseName = "standard") =>
  interpolate(t, [a, b], [0, 1], { ...clamp, easing: EASE[ease] });

/** Kamera editorial S01–S02: dorongan sangat pelan dan kontinu (tidak pernah diam), sama untuk kedua adegan sehingga
 *  match cut "miliar" tetap 0 px. Skala di sekitar pusat layar. ED_END = akhir dorong-tembus S02. */
export const ED_END = 26.7;
export const edScale = (t: number) => 1 + 0.045 * interpolate(t, [0, ED_END], [0, 1], { ...clamp, easing: EASE.drift });
/** Titik layar dari titik lokal editorial (x, y) pada waktu t. */
export const edPoint = (t: number, x: number, y: number) => ({ x: 960 + (x - 960) * edScale(t), y: 540 + (y - 540) * edScale(t) });
export const EdCam: React.FC<{ t: number; children: React.ReactNode }> = ({ t, children }) => (
  <AbsoluteFill style={{ transformOrigin: "960px 540px", transform: `scale(${edScale(t)})` }}>{children}</AbsoluteFill>
);

/** Latar editorial navy (S01–S02): bidang navy, grid titik halus (parallax lebih lambat dari isi), vignette, grain. */
export const Field: React.FC<{ t: number; opacity?: number }> = ({ t, opacity = 1 }) => (
  <AbsoluteFill style={{ opacity }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 75% at 42% 44%, #0d1f42 0%, #091733 52%, #050d20 100%)" }} />
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(circle, ${rgba(C.ice, 0.07)} 1px, rgba(0,0,0,0) 1.6px)`,
        backgroundSize: "24px 24px",
        backgroundPosition: "12px 12px",
        transformOrigin: "960px 540px",
        transform: `scale(${1 + (edScale(t) - 1) * 0.45})`,
      }}
    />
    <Vignette strength={0.5} />
    <Grain frame={Math.floor(t * 30)} opacity={0.05} />
  </AbsoluteFill>
);

/** Panggung terdalam S03 (akhir) / S04 / penutup. Identik dengan panggung logo film 75 detik. */
export const DeepStage: React.FC<{ t: number; opacity?: number }> = ({ t, opacity = 1 }) => (
  <AbsoluteFill style={{ opacity, background: "radial-gradient(ellipse 70% 60% at 50% 52%, #0a1733 0%, #050b1a 55%, #02050d 100%)" }}>
    <Grain frame={Math.floor(t * 30)} opacity={0.05} />
  </AbsoluteFill>
);

/** Teks yang diketik per karakter mulai t0 (cps karakter/detik). Kursor blok tipis saat mengetik. */
export const TypeOn: React.FC<{ t: number; t0: number; text: string; cps?: number; style?: React.CSSProperties; caret?: boolean }> = ({
  t,
  t0,
  text,
  cps = 26,
  style,
  caret = true,
}) => {
  const n = Math.max(0, Math.min(text.length, Math.floor((t - t0) * cps)));
  const typing = t >= t0 && n < text.length;
  return (
    <span style={{ whiteSpace: "pre", ...style }}>
      {text.slice(0, n)}
      {caret && typing ? <span style={{ display: "inline-block", width: 0, overflow: "visible", opacity: 0.8 }}>▍</span> : null}
      <span style={{ opacity: 0 }}>{text.slice(n)}</span>
    </span>
  );
};

/** Kata yang naik dari balik mask (masuk) dan bisa turun keluar. Ruang tata letak selalu dipesan. */
export const MaskWord: React.FC<{
  t: number;
  tIn: number;
  tOut?: number;
  dur?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  dir?: 1 | -1; // arah keluar: 1 = turun, -1 = naik
}> = ({ t, tIn, tOut, dur = 0.32, children, style, dir = 1 }) => {
  const a = p(t, tIn, tIn + dur, "out");
  const b = tOut === undefined ? 0 : p(t, tOut, tOut + dur * 0.85, "inQuick");
  const y = (1 - a) * 104 + b * 104 * dir;
  return (
    <span style={{ display: "inline-block", overflow: "hidden", verticalAlign: "bottom", paddingBottom: "0.04em", ...style }}>
      <span style={{ display: "inline-block", transform: `translateY(${y}%)`, opacity: a > 0 && b < 1 ? 1 : 0 }}>{children}</span>
    </span>
  );
};

// ── Angka hero: satu komponen untuk S01 (2025) dan S02 (Bank Jambi) agar match cut "miliar" tepat 0 px ─────────
export const HERO = { top: 392, split: 900, size: 200, gap: 28 } as const;

export const heroNumberStyle: React.CSSProperties = {
  fontFamily: FONT_DISPLAY,
  fontWeight: 700,
  fontStretch: "80%",
  fontSize: HERO.size,
  lineHeight: 1,
  letterSpacing: "-0.01em",
  fontVariantNumeric: "tabular-nums lining-nums",
};

/** Bagian angka rata kanan berakhir di HERO.split; kata satuan mulai HERO.split + gap. */
export const HeroFigure: React.FC<{ num: React.ReactNode; unit: React.ReactNode; numColor?: string; unitColor?: string; opacity?: number }> = ({
  num,
  unit,
  numColor = C.white,
  unitColor = C.white,
  opacity = 1,
}) => (
  <div style={{ position: "absolute", left: 0, top: HERO.top, width: 1920, height: HERO.size * 1.08, opacity }}>
    <div style={{ position: "absolute", right: 1920 - HERO.split, top: 0, ...heroNumberStyle, color: numColor, whiteSpace: "nowrap" }}>{num}</div>
    <div style={{ position: "absolute", left: HERO.split + HERO.gap, top: 0, ...heroNumberStyle, color: unitColor, whiteSpace: "nowrap" }}>{unit}</div>
  </div>
);

export const monoSmall: React.CSSProperties = { fontFamily: FONT_MONO, fontSize: 15, letterSpacing: "0.02em", color: C.t3 };
export const kickerStyle: React.CSSProperties = { fontFamily: FONT_MONO, fontWeight: 500, fontSize: 21, letterSpacing: "0.3em", color: C.ice };
export const labelStyle: React.CSSProperties = { fontFamily: FONT_UI, fontWeight: 500, fontSize: 27, color: C.t2 };

/** Garis cahaya horizontal (inti tipis + pendar lembut). Sama dengan film 75 detik. */
export const LightLine: React.FC<{ cx: number; cy: number; w: number; o: number; thick?: number }> = ({ cx, cy, w, o, thick = 2.5 }) =>
  o <= 0 || w <= 0 ? null : (
    <>
      <div
        style={{
          position: "absolute",
          left: cx - w / 2,
          top: cy - 26,
          width: w,
          height: 52,
          opacity: o * 0.5,
          background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(95,216,245,0.55), rgba(95,216,245,0) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: cx - w / 2,
          top: cy - thick / 2,
          width: w,
          height: thick,
          opacity: o,
          background: "linear-gradient(90deg, rgba(185,241,255,0) 0%, rgba(214,248,255,1) 18%, #FFFFFF 50%, rgba(214,248,255,1) 82%, rgba(185,241,255,0) 100%)",
        }}
      />
    </>
  );

/** Format angka Indonesia (titik ribuan). */
export const idNum = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Hash deterministik 0..1. */
export const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
