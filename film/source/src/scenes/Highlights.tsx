// S09 — Product Highlights + Transisi H (bagian akhir) dan I.
// Layar UI penuh (lanjutan rekaman) menyusut menjadi jendela pertama; tiga jendela lain masuk berurutan, masing-masing
// memutar potongan REKAMAN ASLI (bukan screenshot). Kamera terus mundur perlahan. Lalu semua meredup ke penutup.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_UI } from "../lib/fonts";
import { EASE, prog } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";
import { ClipWindow, UIScreen, markFilm } from "./UIStage";
import take from "../generated/session-take.marks.json";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const MARK = (k: string) => (take as unknown as { marks: { k: string; frame: number }[] }).marks.find((m) => m.k === k)?.frame ?? 0;

// Grid 2×2: jendela 600×337,5 dengan jarak 40 px; label (22 px) di bawah tiap jendela tidak menyentuh jendela
// berikutnya, dan baris bawah berakhir (±850) di atas kotak subtitle (±878).
const W = 600;
const H = (W * 9) / 16;
const GX = [340, 980];
const GY = [80, 476];

type Win = { label: string; x: number; y: number; enter: number; clipStart?: number };
const WINS: Win[] = [
  { label: "JAGAD AI", x: GX[0], y: GY[0], enter: 1962 },
  { label: "Overview", x: GX[1], y: GY[0], enter: 1996, clipStart: MARK("scroll_end") + 2 },
  { label: "Penyerang · jejak aktivitas", x: GX[0], y: GY[1], enter: 2004, clipStart: MARK("hover_activity") - 20 },
  { label: "Security alerts · Log Detail", x: GX[1], y: GY[1], enter: 2012, clipStart: MARK("detail_open") + 30 },
];

export const S09Highlights: React.FC<{ frame: number }> = ({ frame }) => {
  // Jendela 1: dari layar penuh (f1962) ke posisinya (f2010).
  const p1 = prog(frame, 1962, 2010, "glide");
  const w1 = interpolate(p1, [0, 1], [1920, W]);
  const x1 = interpolate(p1, [0, 1], [0, WINS[0].x]);
  const y1 = interpolate(p1, [0, 1], [0, WINS[0].y]);
  const radius = interpolate(p1, [0, 1], [0, 14]);
  // Kamera mundur perlahan seluruh komposisi.
  const camS = interpolate(frame, [2000, 2122], [1.0, 0.95], { ...clamp, easing: EASE.breath });
  // Transisi I: semua meredup dan mundur.
  const dim = interpolate(frame, [2084, 2118], [1, 0.12], clamp);
  const sink = interpolate(frame, [2084, 2122], [1, 0.95], { ...clamp, easing: EASE.standard });
  const stage = prog(frame, 1962, 1996);
  const film = markFilm("timeline_answer");
  return (
    <AbsoluteFill style={{ background: "#071226", overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: stage }}>
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <defs>
            <pattern id="hGrid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M48 0 L0 0 0 48" fill="none" stroke={C.accent} strokeWidth="1" opacity="0.06" />
            </pattern>
          </defs>
          <rect width={1920} height={1080} fill="url(#hGrid)" />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ transformOrigin: "50% 46%", transform: `scale(${camS * sink})`, opacity: dim }}>
        {/* jendela 1: lanjutan rekaman (JAGAD) */}
        <div
          style={{
            position: "absolute",
            left: x1,
            top: y1,
            width: w1,
            height: (w1 * 9) / 16,
            borderRadius: radius,
            overflow: "hidden",
            boxShadow: p1 > 0.05 ? `0 18px 48px rgba(0,0,0,${0.45 * p1}), 0 0 0 1.5px ${rgba(C.blue, 0.9 * p1)}` : undefined,
          }}
        >
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${w1 / 1920})` }}>
            <UIScreen frame={Math.min(frame, Number.isFinite(film) ? film + 90 : frame)} cursor={false} />
          </div>
        </div>
        {WINS.slice(1).map((w) => {
          const e = prog(frame, w.enter, w.enter + 18, "out");
          if (e <= 0) return null;
          const clipF = (w.clipStart ?? 0) + (frame - w.enter) * 0.9;
          return (
            <div
              key={w.label}
              style={{
                position: "absolute",
                left: w.x,
                top: w.y + 24 * (1 - e),
                width: W,
                height: H,
                borderRadius: 14,
                overflow: "hidden",
                opacity: e,
                boxShadow: `0 18px 48px rgba(0,0,0,0.45), 0 0 0 1.5px ${rgba(C.blue, 0.9)}`,
              }}
            >
              <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${W / 1920})` }}>
                <ClipWindow clipF={clipF} />
              </div>
            </div>
          );
        })}
        {WINS.map((w, i) => {
          const o = i === 0 ? prog(frame, 2004, 2020) : prog(frame, w.enter + 8, w.enter + 22);
          return (
            <div key={`l${i}`} style={{ position: "absolute", left: w.x + 2, top: w.y + H + 10, fontFamily: FONT_UI, fontWeight: 600, fontSize: 22, color: C.t2, opacity: o, letterSpacing: 0.2 }}>
              {w.label}
            </div>
          );
        })}
      </AbsoluteFill>
      <Vignette strength={0.45 * stage} />
      <Grain frame={frame} opacity={0.04 * stage} />
    </AbsoluteFill>
  );
};
