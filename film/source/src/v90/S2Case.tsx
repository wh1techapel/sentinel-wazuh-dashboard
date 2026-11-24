// S02 — Dampak nyata: kasus Bank Jambi (18,5–26,5 s). Grafis editorial ORISINAL dari sumber resmi Polda Jambi
// (FACT-CHECK-LEDGER §2): tanggal, jumlah nasabah, nilai pembobolan. Tanpa logo bank/media, tanpa tersangka, tanpa
// metode peretasan. Grid satuan: tepat 6.609 kotak (1 kotak = 1 nasabah). Masuk lewat match cut "miliar" dari S01;
// keluar lewat dorong-tembus (dolly-through) ke aliran aktivitas di bidang yang lebih dalam (S03).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_DISPLAY, FONT_MONO } from "../lib/fonts";
import { C, rgba } from "../lib/palette";
import { ws, we } from "./time";
import { HERO, HeroFigure, MaskWord, TypeOn, clamp, hash, kickerStyle, labelStyle, monoSmall, p } from "./common";
import { S1T } from "./S1Data";

export const S2T = {
  namun: S1T.namun,
  dampak: ws("L04", 1),
  kejahatan: ws("L04", 2),
  nyata: we("L04", 6),
  kasus: ws("L05", 0),
  pembobolan: ws("L05", 1),
  bank: ws("L05", 2),
  jambiE: we("L05", 3),
  pengingat: ws("L05", 7),
  end5: we("L05", 7),
};
const T = S2T;

// ── Dorong-tembus ke S03: kamera maju sejauh DOLLY_T(t) (bidang kartu D=1, bidang aliran D=3) ────────────────────
export const DOLLY = { t0: T.end5 - 0.05, t1: T.end5 + 1.2, max: 0.93, px: 1627, py: 538 }; // pusat grid satuan
/** Opasitas latar editorial bersama S01/S02: memudar saat dorong-tembus agar bidang aliran S03 mengambil alih. */
export const fieldOpacity = (t: number) => interpolate(t, [0, 0.55], [0, 1], clamp) * (1 - p(t, DOLLY.t0 + 0.35, DOLLY.t1 - 0.25));
export const dollyT = (t: number) => DOLLY.max * interpolate(t, [DOLLY.t0, DOLLY.t1], [0, 1], { ...clamp, easing: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2) });

// ── Grid satuan 6.609 nasabah ─────────────────────────────────────────────────
const N = 6609;
const COLS = 70;
const PITCH = 5.0;
const SQ = 3.8;
const GX = 1452;
const GY = 300;
const ROWS = Math.ceil(N / COLS);
// urutan pengisian acak deterministik (peringkat hash)
const ORDER: number[] = (() => {
  const idx = Array.from({ length: N }, (_, i) => i);
  idx.sort((a, b) => hash(a * 3.17 + 1) - hash(b * 3.17 + 1));
  const rank = new Array<number>(N);
  idx.forEach((v, r) => (rank[v] = r));
  return rank;
})();

const UnitGrid: React.FC<{ t: number }> = ({ t }) => {
  const appear = p(t, T.namun + 0.25, T.dampak + 0.45, "standard"); // kotak netral muncul baris demi baris
  const fill = p(t, T.kejahatan - 0.05, T.nyata - 0.1, "standard"); // kotak berubah coral (rekening dibobol)
  const rowsShown = appear * ROWS;
  const nFill = Math.floor(fill * N);
  let dim = "";
  let hot = "";
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / COLS);
    if (r > rowsShown) break;
    const c = i % COLS;
    const x = (GX + c * PITCH).toFixed(1);
    const y = (GY + r * PITCH).toFixed(1);
    const sq = `M${x} ${y}h${SQ}v${SQ}h-${SQ}z`;
    if (ORDER[i] < nFill) hot += sq;
    else dim += sq;
  }
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <path d={dim} fill={rgba(C.ice, 0.2)} />
      <path d={hot} fill={C.coral} opacity={0.92} />
    </svg>
  );
};

// ── Kicker dengan putaran split-flap: "KEJAHATAN SIBER" → "22 FEBRUARI 2026 · JAMBI" ───────────────────────────
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·";
function flap(from: string, to: string, t: number, t0: number) {
  const n = Math.max(from.length, to.length);
  let out = "";
  for (let i = 0; i < n; i++) {
    const s = t0 + i * 0.012;
    const a = from[i] ?? " ";
    const b = to[i] ?? " ";
    if (t < s) out += a;
    else if (t >= s + 0.09 || a === b) out += b;
    else out += GLYPHS[Math.floor((t * 97 + i * 13) % GLYPHS.length)];
  }
  return out.replace(/\s+$/, "");
}

export const S2Case: React.FC<{ t: number }> = ({ t }) => {
  const T1 = dollyT(t);
  const M = 1 / Math.max(0.02, 1 - T1); // perbesaran bidang kartu
  const cardO = interpolate(M, [1.6, 4.2], [1, 0], clamp);
  const kick = t < T.kasus ? null : flap("KEJAHATAN SIBER", "22 FEBRUARI 2026  ·  JAMBI", t, T.kasus);
  const ul = p(t, T.bank + 0.05, T.jambiE + 0.2, "glide");
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {cardO > 0 ? (
        <AbsoluteFill style={{ opacity: cardO, transform: `translate(${DOLLY.px}px, ${DOLLY.py}px) scale(${M}) translate(${-DOLLY.px}px, ${-DOLLY.py}px)` }}>
          <div style={{ position: "absolute", left: 140, top: 98 }}>
            <div style={kickerStyle}>{kick === null ? <TypeOn t={t} t0={T.kejahatan} text="KEJAHATAN SIBER" cps={30} /> : <span style={{ whiteSpace: "pre" }}>{kick}</span>}</div>
          </div>
          <div style={{ position: "absolute", left: 140, top: 150, fontFamily: FONT_DISPLAY, fontWeight: 600, fontStretch: "85%", fontSize: 64, lineHeight: 1.08, color: C.white }}>
            <div>
              <MaskWord t={t} tIn={T.pembobolan - 0.05} dur={0.42}>
                Pembobolan rekening 6.609 nasabah
              </MaskWord>
            </div>
            <div style={{ position: "relative", display: "inline-block" }}>
              <MaskWord t={t} tIn={T.bank - 0.04} dur={0.38}>
                Bank Jambi
              </MaskWord>
              <div style={{ position: "absolute", left: 0, bottom: -2, height: 3, width: `${ul * 100}%`, background: C.ice, opacity: 0.85 }} />
            </div>
          </div>
          {/* angka hero: "miliar" tetap di tempat (match cut), angka berganti */}
          <HeroFigure
            num={
              <MaskWord t={t} tIn={T.namun + 0.22} dur={0.36}>
                Rp144,82
              </MaskWord>
            }
            unit={t >= T.namun ? "miliar" : null}
            numColor={C.coralSoft}
          />
          <div style={{ position: "absolute", right: 1920 - HERO.split, top: HERO.top + 214, textAlign: "right", whiteSpace: "nowrap" }}>
            <div style={{ ...labelStyle, opacity: p(t, T.dampak - 0.1, T.dampak + 0.35) }}>kerugian, menurut Polda Jambi</div>
            <div style={{ ...monoSmall, marginTop: 12, opacity: p(t, T.pengingat - 0.6, T.pengingat - 0.2) }}>
              Sumber: Ditreskrimsus Polda Jambi · Tribratanews Polda Jambi, 15 Juli 2026
            </div>
          </div>
          <UnitGrid t={t} />
          <div style={{ position: "absolute", left: GX, top: GY + ROWS * PITCH + 18, whiteSpace: "nowrap" }}>
            <div style={{ fontFamily: FONT_MONO, fontWeight: 500, fontSize: 17, color: C.t2, opacity: p(t, T.kejahatan + 0.4, T.kejahatan + 0.8) }}>6.609 nasabah terdampak</div>
            <div style={{ ...monoSmall, fontSize: 14, marginTop: 6, opacity: p(t, T.kejahatan + 0.6, T.kejahatan + 1.0) }}>1 kotak = 1 nasabah</div>
          </div>
          <div style={{ position: "absolute", right: 140, top: 872, ...monoSmall, fontSize: 13, color: rgba(C.t3, 0.95), opacity: p(t, T.pengingat - 0.3, T.pengingat + 0.2) }}>
            Ilustrasi editorial dari sumber publik · SENTINEL tidak terkait dengan kasus ini
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
