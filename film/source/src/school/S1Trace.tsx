// S1 — The Digital Trace (0,00–7,05 s). Frame pertama = frame terakhir iklan pertama (wordmark + "Security, Without the
// Noise." di panggung navy dalam, drift skala berlanjut). Tagline turun ke mask, logo menutup vertikal menjadi garis cahaya
// (kebalikan reveal iklan pertama). Garis menjadi kepala tulis: 8 baris log autentikasi lab ditulis (fixture yang sama
// dengan UI). "jejak": IP penyerang menyala + jalur penghubung. "Namun": baris log lain host yang sama mengisi layar, jejak
// tenggelam. "membacanya": garis cahaya memindai, jejak terbaca lagi, 8 kejadian memadat menjadi SATU alert (korelasi 5712).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import lines from "./generated/fixture-lines.json";
import { FONT_DISPLAY, FONT_MONO } from "../lib/fonts";
import { EASE } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Vignette } from "../components/Grade";
import { DeepStage, LightLine, MaskWord, clamp, p } from "../v90/common";
import { LOGO_W, OpeningLogo } from "../v90/S4Reveal";
import { K } from "./time";

type FL = {
  ts: string;
  id: string;
  rule: string;
  level: number;
  desc: string;
  agent: string;
  log: string;
};
const DATA = lines as unknown as { now: string; attacker: string; lines: FL[] };
const NOW = Date.parse(DATA.now);
/** Dinding log: semua baris log nyata fixture dalam 24 jam (alert korelasi 5712 tidak punya baris log sendiri). */
export const WALL = DATA.lines.filter(
  (l) => NOW - Date.parse(l.ts) < 24 * 3600e3 && l.rule !== "5712",
);
const BRUTE0 = WALL.findIndex((l) => l.rule === "5710");
const ATTACKER = DATA.attacker;

// ── Tata letak tipografi log ─────────────────────────────────────────────────
const FS = 24;
const CW = FS * 0.6; // JetBrains Mono: advance 600/1000 em
const LH = 42;
const LEFT = 340;
const yOf = (j: number) => 540 + (j - BRUTE0 - 3.5) * LH; // pusat baris j (dunia log)
const ipX = (j: number) =>
  LEFT + (WALL[j].log.indexOf(ATTACKER) + ATTACKER.length / 2) * CW;

// ── Akhir iklan pertama (replika frame 92,0 s) ───────────────────────────────
const V90_SCALE_END = 1.012;
const V90_DRIFT_V = 0.00664; // skala/detik pada akhir iklan pertama (EASE.drift' = 0,6 → 0,05·0,6/4,521 s)
const TAG_WORDS = ["Security,", "Without", "the", "Noise."];

// ── Waktu S1 ─────────────────────────────────────────────────────────────────
export const S1T = {
  tagOut: 0.18,
  close0: 0.42,
  close1: 0.95,
  head: K.setiap - 0.02,
  step: 0.19,
  dur: 0.3,
  wall0: K.namun - 0.05,
  scan0: K.membaca - 0.08,
  scan1: K.membaca + 0.5,
  collapse0: K.membacaE - 0.1,
  collapse1: K.membacaE + 0.28,
  uiIn0: K.membacaE + 0.22,
  uiIn1: K.di - 0.05,
};
const T = S1T;
export const S1_END = T.uiIn1 + 0.02;
/** Garis cahaya hasil memadatnya 8 kejadian → satu alert; digambar di atas UI saat serah terima (menutup potongan). */
export const s1Merged = (t: number) => {
  const o = interpolate(
    t,
    [T.collapse1 - 0.15, T.collapse1, T.uiIn1 - 0.05, T.uiIn1 + 0.12],
    [0, 1, 1, 0],
    clamp,
  );
  return { o, w: 1500 * (0.6 + 0.4 * Math.min(1, o)) };
};

const typeR = (t: number, i: number) =>
  p(t, T.head + i * T.step, T.head + i * T.step + T.dur, "linear");

/** Satu baris log: ruang tata letak selalu dipesan; huruf yang belum ditulis transparan. */
const LogLine: React.FC<{
  j: number;
  t: number;
  shown: number; // 0..1 bagian yang sudah ditulis
  base: number; // opasitas teks
  hot: number; // 0..1 sorotan (teks terang)
  ipHot: number; // 0..1 IP menyala
  dy?: number;
}> = ({ j, shown, base, hot, ipHot, dy = 0 }) => {
  const text = WALL[j].log;
  const n = Math.round(text.length * shown);
  const ipI = text.indexOf(ATTACKER);
  const headEnd = text.indexOf(": ") + 1; // "Nov 12 22:13:20 lab-target sshd[800]:"
  const col = (k: number) => {
    if (ipI >= 0 && k >= ipI && k < ipI + ATTACKER.length && ipHot > 0)
      return { c: C.cyan, o: 0.55 + 0.45 * ipHot };
    if (k < headEnd) return { c: C.t3, o: 0.75 + 0.25 * hot };
    return { c: hot > 0.5 ? C.t1 : C.t2, o: 0.62 + 0.38 * hot };
  };
  const spans: React.ReactNode[] = [];
  let k = 0;
  while (k < text.length) {
    const a = col(k);
    let e = k + 1;
    while (
      e < text.length &&
      col(e).c === a.c &&
      col(e).o === a.o &&
      e < n === k < n
    )
      e++;
    spans.push(
      <span key={k} style={{ color: a.c, opacity: k < n ? a.o : 0 }}>
        {text.slice(k, e)}
      </span>,
    );
    k = e;
  }
  return (
    <div
      style={{
        position: "absolute",
        left: LEFT,
        top: yOf(j) - LH / 2 + dy,
        height: LH,
        lineHeight: `${LH}px`,
        whiteSpace: "pre",
        fontFamily: FONT_MONO,
        fontWeight: 500,
        fontSize: FS,
        opacity: base,
      }}
    >
      {ipI >= 0 && ipHot > 0 && n > ipI + ATTACKER.length ? (
        <div
          style={{
            position: "absolute",
            left: ipI * CW - 5,
            top: 7,
            width: ATTACKER.length * CW + 10,
            height: LH - 14,
            borderRadius: 5,
            background: rgba(C.cyan, 0.13 * ipHot),
            border: `1px solid ${rgba(C.cyan, 0.35 * ipHot)}`,
          }}
        />
      ) : null}
      <span style={{ position: "relative" }}>{spans}</span>
    </div>
  );
};

export const S1Trace: React.FC<{ t: number }> = ({ t }) => {
  // ── 1. Replika akhir iklan pertama → logo menutup menjadi garis cahaya ──
  const scale = V90_SCALE_END + V90_DRIFT_V * Math.min(t, T.close1);
  const open = 1 - p(t, T.close0, T.close1, "standard");
  const lineO = interpolate(
    t,
    [T.close0 + 0.12, T.close0 + 0.3, T.close1 + 0.06, T.head + 0.16],
    [0, 1, 1, 0],
    clamp,
  );
  const lineWv = interpolate(
    t,
    [T.close0, T.close1],
    [LOGO_W * scale + 110, LOGO_W * 0.92],
    { ...clamp, easing: EASE.standard },
  );
  // garis meluncur ke awal baris pertama dan menyempit menjadi kepala tulis
  const hand = p(t, T.close1 - 0.09, T.head + 0.1, "glide");
  const lineCx = interpolate(hand, [0, 1], [960, LEFT + 18]);
  const lineCy = interpolate(hand, [0, 1], [500, yOf(BRUTE0)]);
  const lineW = interpolate(hand, [0, 1], [lineWv, 36]);

  // ── 2. Kamera dunia log ──
  const pull = p(t, T.wall0 + 0.1, T.scan0 + 0.15, "standard");
  const camS =
    interpolate(pull, [0, 1], [1.0, 0.86]) *
    (1 + 0.012 * p(t, T.head, T.wall0, "linear"));
  const camY = interpolate(pull, [0, 1], [540, 624]);
  // memadat → satu alert
  const col = p(t, T.collapse0, T.collapse1, "inQuick");
  const wallOut = 1 - p(t, T.collapse0, T.collapse1 - 0.05);
  const pushIn = 1 + 0.35 * p(t, T.collapse0, T.uiIn1, "depart");

  const jejak = p(t, K.jejak - 0.04, K.jejak + 0.32, "out");
  const lost = p(t, K.namun + 0.25, K.namun + 1.1, "standard");
  const scanY = interpolate(
    t,
    [T.scan0, T.scan1],
    [yOf(0) - 30, yOf(WALL.length - 1) + 30],
    { ...clamp, easing: EASE.standard },
  );
  const scanO = interpolate(
    t,
    [T.scan0 - 0.05, T.scan0 + 0.08, T.scan1 - 0.08, T.scan1 + 0.05],
    [0, 1, 1, 0],
    clamp,
  );
  const trail =
    p(t, K.jejak, K.jejakE + 0.05, "standard") * (1 - 0.8 * lost) +
    0.8 *
      p(t, T.scan1 - 0.05, T.scan1 + 0.25) *
      (1 - p(t, T.collapse0, T.collapse0 + 0.15));

  const rows: React.ReactNode[] = [];
  for (let j = 0; j < WALL.length; j++) {
    const brute = j >= BRUTE0 && j < BRUTE0 + 8;
    const i = j - BRUTE0;
    if (brute) {
      const shown = typeR(t, i);
      if (shown <= 0) continue;
      const read = p(
        t,
        interpolate(
          yOf(j),
          [yOf(0) - 30, yOf(WALL.length - 1) + 30],
          [T.scan0, T.scan1],
        ) - 0.02,
        interpolate(
          yOf(j),
          [yOf(0) - 30, yOf(WALL.length - 1) + 30],
          [T.scan0, T.scan1],
        ) + 0.12,
      );
      const hot = Math.max(1 - lost, read);
      const ipHot = Math.max(jejak * (1 - lost), read);
      const dy = (540 - yOf(j)) * col; // memadat ke garis tengah
      rows.push(
        <LogLine
          key={j}
          j={j}
          t={t}
          shown={shown}
          base={
            (0.55 + 0.45 * Math.max(1 - 0.6 * lost, read)) * (1 - 0.85 * col)
          }
          hot={hot}
          ipHot={ipHot}
          dy={dy}
        />,
      );
    } else {
      const d = j < BRUTE0 ? BRUTE0 - j : j - (BRUTE0 + 7);
      const a = p(t, T.wall0 + 0.06 * d, T.wall0 + 0.06 * d + 0.4, "out");
      if (a <= 0) continue;
      const dimmed = 1 - 0.35 * p(t, T.scan0 - 0.1, T.scan1);
      rows.push(
        <LogLine
          key={j}
          j={j}
          t={t}
          shown={1}
          base={0.5 * a * dimmed * wallOut}
          hot={0}
          ipHot={0}
        />,
      );
    }
  }
  // kepala tulis (caret cahaya) di ujung baris yang sedang ditulis
  let head: React.ReactNode = null;
  for (let i = 0; i < 8; i++) {
    const r = typeR(t, i);
    if (r > 0 && r < 1) {
      const j = BRUTE0 + i;
      const x = LEFT + WALL[j].log.length * r * CW;
      head = (
        <>
          <div
            style={{
              position: "absolute",
              left: x - 30,
              top: yOf(j) - 16,
              width: 60,
              height: 32,
              background:
                "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(95,216,245,0.35), rgba(95,216,245,0) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: x,
              top: yOf(j) - 14,
              width: 2.5,
              height: 28,
              background: "#E6FAFF",
            }}
          />
        </>
      );
    }
  }
  // jalur jejak: menghubungkan IP penyerang di 8 baris
  const pts = Array.from(
    { length: 8 },
    (_, i) =>
      [
        ipX(BRUTE0 + i),
        yOf(BRUTE0 + i) + (540 - yOf(BRUTE0 + i)) * col,
      ] as const,
  );

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <DeepStage t={t} />
      {/* lapisan dunia log baru ada setelah logo mulai menutup: frame awal = struktur DOM akhir iklan pertama (rasterisasi teks identik) */}
      {t >= T.close0 ? (
        <AbsoluteFill
          style={{
            transformOrigin: "960px 540px",
            transform: `scale(${pushIn})`,
            opacity: 1 - p(t, T.uiIn0 + 0.1, T.uiIn1),
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 1920,
              height: 1080,
              transformOrigin: "0 0",
              transform: `translate(960px, 540px) scale(${camS}) translate(-960px, ${-camY}px)`,
            }}
          >
            {rows}
            {head}
            {trail > 0.01 && t >= K.jejak ? (
              <svg
                width={1920}
                height={1400}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  overflow: "visible",
                }}
              >
                {pts.slice(1).map((q, i) => {
                  // penghubung dari tepi bawah kotak IP baris i ke tepi atas kotak IP baris i+1 (di celah antarbaris)
                  const a = pts[i];
                  const y0 = a[1] + (LH - 14) / 2 + 1;
                  const y1 = q[1] - (LH - 14) / 2 - 1;
                  const k = p(
                    t,
                    K.jejak + 0.02 + i * 0.045,
                    K.jejak + 0.1 + i * 0.045,
                    "out",
                  );
                  return k <= 0 ? null : (
                    <line
                      key={i}
                      x1={a[0]}
                      y1={y0}
                      x2={a[0] + (q[0] - a[0]) * k}
                      y2={y0 + (y1 - y0) * k}
                      stroke={C.cyan}
                      strokeWidth={2}
                      strokeLinecap="round"
                      opacity={0.85 * trail * (1 - col)}
                    />
                  );
                })}
              </svg>
            ) : null}
            {scanO > 0 ? (
              <LightLine
                cx={960}
                cy={scanY}
                w={1640}
                o={scanO * 0.9}
                thick={2}
              />
            ) : null}
          </div>
        </AbsoluteFill>
      ) : null}
      {/* replika logo iklan pertama + tagline yang turun ke mask */}
      {open > 0 ? (
        <OpeningLogo open={open} scale={scale} sheen={0} cy={500} />
      ) : null}
      {t < 1.2 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 590,
            textAlign: "center",
            fontFamily: FONT_DISPLAY,
            fontWeight: 600,
            fontStretch: "100%",
            fontSize: 40,
            letterSpacing: "0.08em",
            color: C.ice,
            transform: `scale(${scale})`,
            transformOrigin: "960px -90px",
            whiteSpace: "pre",
          }}
        >
          {TAG_WORDS.map((w, i) => (
            <React.Fragment key={w}>
              <MaskWord t={t} tIn={-10} tOut={T.tagOut + i * 0.06} dur={0.34}>
                {w}
              </MaskWord>
              {i < TAG_WORDS.length - 1 ? " " : ""}
            </React.Fragment>
          ))}
        </div>
      ) : null}
      {lineO > 0 ? (
        <LightLine cx={lineCx} cy={lineCy} w={lineW} o={lineO} />
      ) : null}
      {/* frame 0 harus identik dengan frame terakhir iklan pertama (DeepStage sudah membawa grain), jadi vignette masuk
          belakangan, hanya untuk dinding log */}
      {t >= 1.0 ? <Vignette strength={0.42 * p(t, 1.0, 1.8)} /> : null}
    </AbsoluteFill>
  );
};
