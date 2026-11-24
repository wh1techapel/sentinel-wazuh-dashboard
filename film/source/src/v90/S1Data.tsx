// S01 — Data keamanan siber Indonesia (0,0–19,3 s). Tipografi data premium: buku besar (ledger) yang dimiringkan
// kamera dari 2023 → 2024 → 2025. Setiap angka muncul tepat saat diucapkan (vo-alignment.json) dan selalu membawa
// sumbernya sendiri. TIDAK ada grafik tren, panah, atau batang yang membandingkan antarperiode (FACT-CHECK-LEDGER §1).
// Peta titik Indonesia = siluet geografis (Natural Earth), bukan data; kilau titik saat "anomali" berlabel Ilustrasi.
import React from "react";
import { AbsoluteFill } from "remotion";
import dotsData from "./generated/indonesia-dots.json";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../lib/fonts";
import { camAt, CamKey } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { ws, we } from "./time";
import { HERO, HeroFigure, MaskWord, TypeOn, hash, idNum, kickerStyle, labelStyle, monoSmall, p } from "./common";

// ── Waktu kunci (detik film, dari alignment) ─────────────────────────────────
export const S1T = {
  indo: ws("L01", 1), // "Indonesia"
  bssn: ws("L01", 2),
  ratusan: ws("L01", 4),
  anomali: ws("L01", 6),
  y23: ws("L01", 9),
  y23e: we("L01", 13),
  y24: ws("L01", 15),
  y24e: we("L01", 19),
  sepanjang: ws("L02", 0),
  y25: ws("L02", 1),
  jumlah: ws("L02", 6),
  sekitar: ws("L02", 10),
  lima: ws("L02", 11),
  koma: ws("L02", 12),
  enam: ws("L02", 13),
  miliar: ws("L02", 15),
  anomali2: ws("L02", 16),
  tidak: ws("L03", 0),
  merupakan: ws("L03", 2),
  serangan: ws("L03", 3),
  sibere: we("L03", 4),
  namun: ws("L04", 0),
};
const T = S1T;
/** Awal keluarnya S01 (match cut "miliar" ke S02). */
export const S1_OUT = T.namun;

// ── Kamera ledger: hanya kemiringan vertikal (tilt) dari blok 2023/2024 ke 2025 ─────────────────────────────
const C_TOP = 1240; // posisi dunia blok 2025
const A_TOP = 300;
const DY = C_TOP - A_TOP; // 940
const CAM: CamKey[] = [
  { t: 0, y: 0 },
  { t: T.sepanjang - 0.12, y: 0 },
  { t: T.sepanjang + 0.95, y: DY },
].map((k) => ({ f: k.t, x: 0, y: k.y, s: 1 }));
const camY = (t: number) => camAt(t, CAM).y;

// ── Peta titik Indonesia ──────────────────────────────────────────────────────
type DotMap = { bbox: [number, number, number, number]; dots: [number, number][] };
const MAP = dotsData as unknown as DotMap;
const [BX0, BY0, BX1, BY1] = MAP.bbox;
const MW = BX1 - BX0;
const MH = BY1 - BY0;

const DotMapLayer: React.FC<{ t: number; cy: number }> = ({ t, cy }) => {
  // Penempatan: intro besar di tengah → mundur ke kanan (5,0–6,2 s) → memudar saat tilt ke 2025.
  const rec = p(t, T.y23 - 0.6, T.y23 + 0.6, "glide");
  const scale = 0.78 + (0.5 - 0.78) * rec + 0.012 * p(t, 0, T.y23, "linear");
  const cx = 960 + (1395 - 960) * rec;
  const cyy = 575 + (650 - 575) * rec - cy * 0.22; // parallax 0,22 terhadap tilt
  const fadeOut = 1 - p(t, T.sepanjang - 0.1, T.sepanjang + 0.7);
  const baseO = (0.95 - 0.62 * rec) * fadeOut;
  if (baseO <= 0.002) return null;
  const scanX = BX0 + MW * p(t, T.bssn + 0.05, T.bssn + 1.35, "standard"); // pindai barat→timur saat "BSSN mencatat"
  const scanOn = t > T.bssn && t < T.bssn + 1.45;
  const speck = p(t, T.ratusan - 0.1, T.ratusan + 0.8) * (1 - p(t, T.y23 - 0.4, T.y23 + 0.3));
  const r = 2.6 / Math.max(0.5, scale / 0.78);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <g transform={`translate(${cx} ${cyy}) scale(${scale}) translate(${-(BX0 + MW / 2)} ${-(BY0 + MH / 2)})`}>
        {MAP.dots.map(([x, y], i) => {
          // Rakit: titik datang dari posisi acak, menyapu barat → timur (0,22–2,5 s).
          const d0 = 0.22 + ((x - BX0) / MW) * 1.05 + hash(i) * 0.35;
          const a = p(t, d0, d0 + 0.9, "out");
          if (a <= 0) return null;
          const ang = hash(i + 7) * Math.PI * 2;
          const rad = (1 - a) * (120 + hash(i + 3) * 260);
          const px = x + Math.cos(ang) * rad;
          const py = y + Math.sin(ang) * rad;
          const near = scanOn ? Math.max(0, 1 - Math.abs(x - scanX) / 46) : 0;
          // Kilau "anomali" ilustratif: jarang, acak deterministik, hanya selama frasa "ratusan juta anomali trafik".
          const ph = (t * 1.7 + hash(i + 11) * 9) % 1;
          const sp = speck > 0 && hash(i + 19) < 0.11 * speck ? Math.max(0, 1 - Math.abs(ph - 0.5) * 5) : 0;
          const o = a * (0.42 + 0.5 * near + 0.55 * sp);
          const col = sp > near ? C.cyan : C.ice;
          return <circle key={i} cx={px} cy={py} r={r * (1 + 0.6 * sp)} fill={col} opacity={o * baseO} />;
        })}
        {scanOn ? (
          <rect x={scanX - 1} y={BY0 - 30} width={2} height={MH + 60} fill={C.cyanHot} opacity={0.55 * baseO * (1 - p(t, T.bssn + 1.2, T.bssn + 1.45))} />
        ) : null}
      </g>
      <text
        x={cx + (MW * scale) / 2 - 4}
        y={cyy + (MH * scale) / 2 + 26}
        textAnchor="end"
        style={{ fontFamily: FONT_MONO, fontSize: 14, letterSpacing: "0.12em" }}
        fill={C.t3}
        opacity={speck * baseO * 0.95}
      >
        ILUSTRASI
      </text>
    </svg>
  );
};

// ── Entri ledger 2023 / 2024 (rata kiri, margin 140) ─────────────────────────
const Entry: React.FC<{ t: number; top: number; year: string; tYear: number; value: number; tCount0: number; tCount1: number; label: string; source: string }> = ({
  t,
  top,
  year,
  tYear,
  value,
  tCount0,
  tCount1,
  label,
  source,
}) => {
  if (t < tYear - 0.05) return null;
  const c = p(t, tCount0, tCount1, "out");
  const shown = value * (1 - Math.pow(1 - c, 3));
  const figO = p(t, tCount0 - 0.05, tCount0 + 0.2);
  const rule = p(t, tYear, tYear + 0.6, "glide");
  return (
    <div style={{ position: "absolute", left: 140, top }}>
      <div style={{ ...kickerStyle, fontSize: 24, letterSpacing: "0.22em" }}>
        <TypeOn t={t} t0={tYear} text={year} cps={14} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 46, width: 520 * rule, height: 1, background: rgba(C.ice, 0.35) }} />
      <div
        style={{
          position: "absolute",
          top: 58,
          left: -6,
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontStretch: "80%",
          fontSize: 150,
          lineHeight: 1,
          color: C.white,
          fontVariantNumeric: "tabular-nums lining-nums",
          whiteSpace: "nowrap",
          opacity: figO,
          transform: `translateY(${(1 - figO) * 14}px)`,
        }}
      >
        {idNum(shown)}
      </div>
      <div style={{ position: "absolute", top: 222, whiteSpace: "nowrap", ...labelStyle, opacity: p(t, tCount0 + 0.35, tCount0 + 0.75) }}>{label}</div>
      <div style={{ position: "absolute", top: 262, whiteSpace: "nowrap", ...monoSmall, opacity: p(t, tCount0 + 0.55, tCount0 + 0.95) }}>{source}</div>
    </div>
  );
};

/** Angka hero 2025 sebagai token yang muncul sesuai ucapan: "5" · "," · "16" · "miliar". Dipakai S02 untuk keluar. */
export const COUNT25 = { t0: T.y25 + 0.42, t1: T.enam + 0.22 };
export const Hero2025Num: React.FC<{ t: number; tOut?: number }> = ({ t, tOut }) => {
  const c = p(t, COUNT25.t0, COUNT25.t1, "linear");
  const v = 5.16 * (1 - Math.pow(1 - c, 2.2));
  const txt = v.toFixed(2).replace(".", ",");
  const o = p(t, COUNT25.t0 - 0.05, COUNT25.t0 + 0.3) * (0.5 + 0.5 * p(t, COUNT25.t1 - 0.04, COUNT25.t1 + 0.16, "out"));
  return (
    <MaskWord t={t} tIn={COUNT25.t0 - 0.05} tOut={tOut} dur={0.3} dir={-1}>
      <span style={{ opacity: o }}>{txt}</span>
    </MaskWord>
  );
};

export const S1Data: React.FC<{ t: number }> = ({ t }) => {
  const cy = camY(t);
  // Konteks 2025 keluar SEBELUM angka Bank Jambi masuk (18,72 s), agar "sekitar"/"anomali terpantau" tidak pernah
  // tampil bersama angka kerugian.
  const exit = (k: number) => {
    const e = p(t, T.namun - 0.12 + k * 0.03, T.namun + 0.2 + k * 0.03, "standard");
    return { opacity: 1 - e, transform: `translateX(${-44 * e}px)` };
  };
  // Blok 2025 (koordinat layar setelah tilt; sebelum tilt berada di bawah layar).
  const cTop = C_TOP - cy;
  const gauge = p(t, T.y25 + 0.3, T.enam + 0.22, "standard");
  const dim = 1 - 0.38 * p(t, T.tidak, T.tidak + 0.5) * (1 - p(t, T.namun - 0.4, T.namun - 0.02));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <DotMapLayer t={t} cy={cy} />

      {/* Kepala halaman (tetap, tidak ikut tilt) */}
      <div style={{ position: "absolute", left: 140, top: 98, ...exit(0) }}>
        <div style={kickerStyle}>
          <TypeOn t={t} t0={T.indo} text="INDONESIA" cps={22} />
          <TypeOn t={t} t0={T.bssn} text="  ·  DATA BSSN" cps={30} style={{ color: C.t2 }} />
        </div>
        <div style={{ marginTop: 14, fontFamily: FONT_UI, fontWeight: 600, fontSize: 30, color: C.t1, opacity: p(t, T.anomali - 0.05, T.anomali + 0.45) }}>
          <MaskWord t={t} tIn={T.anomali - 0.05} dur={0.45}>Anomali trafik yang tercatat</MaskWord>
        </div>
      </div>

      {/* Blok 2023 dan 2024 (ikut tilt) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 205px, #000 300px)",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 205px, #000 300px)",
        }}
      >
      <div style={{ position: "absolute", left: 0, top: -cy, width: 1920, height: 1080 }}>
        <Entry
          t={t}
          top={A_TOP}
          year="2023"
          tYear={T.y23}
          value={403990813}
          tCount0={T.y23 + 0.04}
          tCount1={T.y23e + 0.3}
          label="anomali tercatat"
          source="Sumber: BSSN — Lanskap Keamanan Siber Indonesia 2023"
        />
        <Entry
          t={t}
          top={A_TOP + 310}
          year="2024"
          tYear={T.y24}
          value={330527636}
          tCount0={T.y24 + 0.04}
          tCount1={T.y24e + 0.25}
          label="anomali tercatat"
          source="Sumber: Peraturan BSSN No. 5/2025 — laporan Hasil Monitoring Keamanan Siber 2024"
        />
      </div>
      </div>

      {/* Blok 2025: komposisi ber-sumbu di HERO.split (meta rata kanan ke sumbu, satuan "miliar" di kanannya) */}
      {t > T.sepanjang - 0.2 ? (
        <>
          <div style={{ position: "absolute", right: 1920 - HERO.split, top: cTop, textAlign: "right", ...exit(1) }}>
            <div style={{ ...kickerStyle, fontSize: 24, letterSpacing: "0.22em" }}>
              <TypeOn t={t} t0={T.y25} text="2025" cps={14} caret={false} />
            </div>
          </div>
          {/* garis ukur saat "jumlah yang terpantau mencapai sekitar" */}
          <div style={{ position: "absolute", left: HERO.split - 470 * gauge, top: cTop + 44, width: 470 * gauge, height: 1, background: rgba(C.ice, 0.4), ...exit(1) }} />
          {gauge > 0 && gauge < 1 ? (
            <div style={{ position: "absolute", left: HERO.split - 470 * gauge - 3, top: cTop + 42, width: 6, height: 5, borderRadius: 3, background: C.cyanHot, opacity: 0.9 }} />
          ) : null}
          <div style={{ position: "absolute", right: 1920 - HERO.split, top: cTop + 56, textAlign: "right", ...labelStyle, fontSize: 30, ...exit(2) }}>
            <MaskWord t={t} tIn={T.sekitar - 0.04} dur={0.3}>sekitar</MaskWord>
          </div>
          <div style={{ position: "absolute", left: 0, top: cTop - 300, width: 1920, height: 1080, opacity: dim }}>
            <HeroFigure
              num={<Hero2025Num t={t} tOut={T.namun} />}
              unit={t < T.namun ? <MaskWord t={t} tIn={T.miliar - 0.02} dur={0.34}>miliar</MaskWord> : null}
            />
          </div>
          <div style={{ position: "absolute", right: 1920 - HERO.split, top: cTop + 316, textAlign: "right", whiteSpace: "nowrap", ...exit(3) }}>
            <div style={{ ...labelStyle, opacity: p(t, T.anomali2 - 0.05, T.anomali2 + 0.35) }}>anomali terpantau</div>
            <div style={{ ...monoSmall, marginTop: 12, opacity: p(t, T.anomali2 + 0.25, T.anomali2 + 0.7) }}>Sumber: BSSN, dikutip ANTARA · 6 Agustus 2026</div>
          </div>
          {/* catatan: angka antarperiode tidak untuk dibandingkan */}
          <div style={{ position: "absolute", left: 140, top: cTop + 478, width: 1640, ...monoSmall, fontSize: 15, color: rgba(C.t3, 0.9), ...exit(4), opacity: p(t, T.anomali2 + 0.55, T.anomali2 + 1.0) * (1 - p(t, T.namun - 0.12, T.namun + 0.2)) }}>
            Angka tiap tahun berasal dari publikasi berbeda; metode pencatatannya dapat berbeda, sehingga tidak dimaksudkan sebagai tren.
          </div>
          {/* callout: "Tidak semuanya merupakan serangan siber." */}
          <div style={{ position: "absolute", left: 1440, top: cTop + 128, ...exit(2) }}>
            <div style={{ position: "absolute", left: -28, top: 4, width: 2, height: 150 * p(t, T.tidak - 0.05, T.tidak + 0.45, "glide"), background: rgba(C.ice, 0.6) }} />
            <div style={{ fontFamily: FONT_UI, fontWeight: 600, fontSize: 36, lineHeight: 1.22, color: C.t1, width: 420 }}>
              <div><MaskWord t={t} tIn={T.tidak} dur={0.36}>Anomali trafik</MaskWord></div>
              <div><MaskWord t={t} tIn={T.merupakan} dur={0.36}>belum tentu</MaskWord></div>
              <div><MaskWord t={t} tIn={T.serangan} dur={0.36}>serangan siber.</MaskWord></div>
            </div>
            <div style={{ ...monoSmall, marginTop: 16, opacity: p(t, T.sibere - 0.1, T.sibere + 0.35) }}>— BSSN, dikutip ANTARA</div>
          </div>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
