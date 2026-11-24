// S03 — Masalahnya (24,6–34,95 s): aliran aktivitas jaringan sebagai TEKS DATA MENTAH (ilustrasi berlabel), bukan UI.
// Masuk lewat dorong-tembus dari S02 (bidang D=3). Padat dan terus bergerak → satu pola mencurigakan ditandai →
// informasi lain menjauh dengan tenang → kamera menemukan satu catatan → garis seleksinya menjadi garis cahaya (S04).
// Generator baris = film 75 detik (syslog/Wazuh, IP dokumentasi RFC 5737): src/scenes/ActivityStream.tsx.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_MONO } from "../lib/fonts";
import { camAt, CamKey } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";
import { rowAt, isSus } from "../scenes/ActivityStream";
import { ws, we } from "./time";
import { DOLLY, dollyT } from "./S2Case";
import { DeepStage, LightLine, clamp, edPoint, p } from "./common";

export const S3T = {
  ketika: ws("L06", 0),
  bagaimana: ws("L06", 5),
  menemukan: ws("L06", 8),
  mencurigakan: ws("L06", 11),
  cepat: we("L06", 14),
  tanpa: ws("L06", 15),
  catatan: ws("L06", 17),
  satuE: we("L06", 20),
  perkenalkan: ws("L07", 0),
};
const T = S3T;
export const S3_START = DOLLY.t0 - 0.6;
export const S3_END = T.satuE + 0.65; // ≈ 34,95: garis cahaya selebar layar, panggung terdalam penuh

const LH = 15; // tinggi baris dunia
const FS = 10.5;
const COLX = [960 - 640, 960, 960 + 640]; // pusat kolom
const COLW = 600;
const BASE = { h: 7, m: 41, s: 12 };
const SUS0 = 120;
const SUS_N = 8;
const K_CENTER = SUS0 + 14; // pusat blok mencurigakan

// ── Gulir: kolom tengah melambat dan berhenti dengan blok mencurigakan di tengah; kolom tepi tetap hanyut ─────────
const T_A = T.ketika;
const T_STOP = T.mencurigakan + 0.85;
const V0 = [10, 14, 17];
function pos(col: number, t: number) {
  if (col === 1) {
    const span = T_STOP - T_A;
    const Dtot = (V0[1] * span) / 3;
    if (t >= T_STOP) return K_CENTER;
    if (t >= T_A) {
      const u = (t - T_A) / span;
      return K_CENTER - Dtot + Dtot * (1 - Math.pow(1 - u, 3));
    }
    return K_CENTER - Dtot - V0[1] * (T_A - t);
  }
  const vSlow = 2.2;
  const tau = 1.8;
  const base = col === 0 ? 70 : 96;
  if (t < T_A) return base + V0[col] * (t - T_A);
  return base + vSlow * (t - T_A) + (V0[col] - vSlow) * tau * (1 - Math.exp(-(t - T_A) / tau));
}

// ── Kamera aliran ─────────────────────────────────────────────────────────────
const P = edPoint(DOLLY.t1, DOLLY.px, DOLLY.py); // pusat grid di layar (kamera editorial ±3%)
const sDolly = (t: number) => 3 / (3 - dollyT(t));
const GAP_C = LH * 1.35; // jarak baris setelah dirapatkan
const FOCUS_I = 3;
const FOCUS_Y = 540 + (FOCUS_I - 3.5) * GAP_C; // y dunia catatan fokus setelah dirapatkan
const UL_Y = FOCUS_Y + 9.5; // garis seleksi di bawah teks
const sEnd = sDolly(DOLLY.t1);
const CAM: CamKey[] = [
  { f: DOLLY.t1, x: P.x - (P.x - 960) / sEnd, y: P.y - (P.y - 540) / sEnd, s: sEnd },
  { f: T.bagaimana + 0.1, x: 1075, y: 543, s: 1.52 },
  { f: T_STOP, x: 962, y: 540, s: 1.98 },
  { f: T.tanpa + 0.2, x: 960, y: 540, s: 2.04 },
  { f: T.satuE - 0.25, x: 960, y: UL_Y, s: 2.72 },
  { f: S3_END, x: 960, y: UL_Y, s: 2.8 },
];
function cam(t: number) {
  if (t <= DOLLY.t1) {
    const s = sDolly(t);
    return { x: P.x - (P.x - 960) / s, y: P.y - (P.y - 540) / s, s };
  }
  return camAt(t, CAM);
}

const susIndex = (k: number) => (k - SUS0) / 4;

const Row: React.FC<{ col: number; k: number; y: number; sus?: number; mark?: number }> = ({ col, k, y, sus = 0, mark = 0 }) => {
  const r = rowAt(col, k, BASE);
  const msgCol = sus > 0 ? interpolate(mark, [0, 1], [0, 1]) : 0;
  return (
    <div style={{ position: "absolute", left: COLX[col] - COLW / 2, top: y - LH / 2, height: LH, whiteSpace: "pre", fontFamily: FONT_MONO, fontSize: FS, lineHeight: `${LH}px` }}>
      {mark > 0 ? <div style={{ position: "absolute", left: -10, top: 2, width: 2.2, height: LH - 4, background: C.coral, opacity: mark }} /> : null}
      {mark > 0 ? <div style={{ position: "absolute", left: -6, top: 0, width: COLW + 12, height: LH, background: rgba(C.coral, 0.07 * mark) }} /> : null}
      <span style={{ color: C.t3 }}>{r.t}</span>
      <span style={{ color: rgba(C.t2, 0.9) }}>{`  ${r.host.padEnd(10)}`}</span>
      <span style={{ color: C.accent }}>{`  ${r.proc}: `}</span>
      <span style={{ color: msgCol > 0 ? (msgCol > 0.5 ? C.coralSoft : C.t1) : r.sev === 2 ? C.t2 : C.t1 }}>{r.msg}</span>
    </div>
  );
};

export const S3Noise: React.FC<{ t: number }> = ({ t }) => {
  const c = cam(t);
  const blur = interpolate(t, [DOLLY.t0 + 0.25, DOLLY.t1 - 0.1], [7, 0], clamp);
  const streamO = interpolate(t, [S3_START, DOLLY.t0 + 0.5, DOLLY.t1 - 0.2], [0, 0.35, 1], clamp);
  const gather = p(t, T.tanpa - 0.05, T.catatan + 0.25, "glide"); // informasi lain menjauh, blok merapat
  const restO = 1 - 0.93 * gather;
  const restBlur = 2.6 * gather;
  const focus = p(t, T.catatan - 0.1, T.satuE - 0.3, "standard");
  const ul = p(t, T.satuE - 0.32, T.satuE + 0.02, "glide"); // garis seleksi tumbuh di bawah catatan
  const lineOut = p(t, T.satuE + 0.02, S3_END - 0.15, "standard"); // garis meluas selebar layar
  const textOut = p(t, T.satuE + 0.05, T.satuE + 0.45);
  const stage = p(t, T.satuE + 0.1, S3_END - 0.05);
  const world = (x: number, y: number) => ({ x: (x - c.x) * c.s + 960, y: (y - c.y) * c.s + 540 });

  const cols = [0, 1, 2].map((col) => {
    const ps = pos(col, t);
    const rows: React.ReactNode[] = [];
    const span = Math.ceil(560 / (LH * Math.min(c.s, 1.2))) + 4;
    for (let k = Math.floor(ps - span); k <= Math.ceil(ps + span); k++) {
      if (k < 0 || (col === 1 && isSus(1, k))) continue;
      rows.push(<Row key={k} col={col} k={k} y={540 + (k - ps) * LH} />);
    }
    const side = col === 1 ? 0 : col === 0 ? -1 : 1;
    const shift = side * 340 * gather;
    const o = col === 1 ? restO : (1 - gather) * 1;
    return (
      <div key={col} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o, transform: `translateX(${shift}px)`, filter: restBlur > 0.05 ? `blur(${restBlur}px)` : undefined }}>
        {rows}
      </div>
    );
  });

  // Baris mencurigakan (lapisan tajam terpisah): ditandai, lalu dirapatkan di tengah.
  const ps1 = pos(1, t);
  const sus: React.ReactNode[] = [];
  for (let i = 0; i < SUS_N; i++) {
    const k = SUS0 + i * 4;
    const yFlow = 540 + (k - ps1) * LH;
    const yTight = 540 + (i - 3.5) * GAP_C;
    const st = Math.abs(i - 3.5) * 0.045;
    const g = p(t, T.tanpa - 0.05 + st, T.catatan + 0.3 + st, "glide");
    const y = yFlow + (yTight - yFlow) * g;
    const mark = p(t, T.mencurigakan - 0.3 + i * 0.07, T.mencurigakan + 0.05 + i * 0.07, "out");
    const fo = i === FOCUS_I ? 1 : 1 - 0.68 * focus;
    sus.push(
      <div key={i} style={{ opacity: fo * (1 - textOut) }}>
        <Row col={1} k={k} y={y} sus={1} mark={mark} />
      </div>,
    );
  }

  const wBase = world(COLX[1] - COLW / 2, UL_Y);
  const ulW = COLW * 0.94 * c.s * ul;
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#040A17" }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, #0a1835 0%, #061024 60%, #030812 100%)" }} />
      <AbsoluteFill style={{ opacity: streamO, filter: blur > 0.05 ? `blur(${blur}px)` : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(960px, 540px) scale(${c.s}) translate(${-c.x}px, ${-c.y}px)` }}>
          {cols}
          {sus}
          {/* garis seleksi di bawah catatan fokus (dunia), sebelum menjadi garis cahaya layar */}
          {ul > 0 && lineOut === 0 ? <div style={{ position: "absolute", left: COLX[1] - COLW / 2, top: UL_Y - 0.6, width: COLW * 0.94 * ul, height: 1.2, background: C.cyanHot }} /> : null}
        </div>
      </AbsoluteFill>
      <Vignette strength={0.55} />
      <Grain frame={Math.floor(t * 30)} opacity={0.045} />
      {/* panggung terdalam + garis cahaya selebar layar (identik dengan awal S04) */}
      {stage > 0 ? <DeepStage t={t} opacity={stage} /> : null}
      {lineOut > 0 ? (
        <LightLine cx={interpolate(lineOut, [0, 1], [wBase.x + ulW / 2, 960])} cy={interpolate(lineOut, [0, 1], [wBase.y, 540])} w={interpolate(lineOut, [0, 1], [ulW, 1920])} o={interpolate(lineOut, [0, 0.4], [0.75, 1], clamp)} />
      ) : null}
      <div
        style={{
          position: "absolute",
          right: 36,
          bottom: 30,
          padding: "8px 14px",
          borderRadius: 6,
          background: "rgba(4, 10, 23, 0.72)",
          border: `1px solid ${rgba(C.accent, 0.5)}`,
          fontFamily: FONT_MONO,
          fontSize: 17,
          color: C.t1,
          opacity: interpolate(t, [T.ketika - 0.2, T.ketika + 0.3, T.satuE - 0.1, T.satuE + 0.3], [0, 1, 1, 0], clamp),
        }}
      >
        Ilustrasi aktivitas jaringan
      </div>
    </AbsoluteFill>
  );
};

export { susIndex };
