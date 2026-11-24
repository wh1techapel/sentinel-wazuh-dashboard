// S09 — Penutup merek (81,8–92,0 s). Layar JAGAD menyusut menjadi salah satu dari empat jendela UI hidup (klip take 9
// yang bergerak, bukan screenshot) → komposisi makin bersih ("bukan membuat Anda kewalahan") → garis cahaya → wordmark
// resmi tepat saat "SENTINEL." → tagline per kata tepat saat diucapkan → tahan tenang dengan drift sampai frame terakhir.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_DISPLAY, FONT_UI } from "../lib/fonts";
import { EASE } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";
import { ws, we } from "./time";
import { DeepStage, LightLine, MaskWord, clamp, p } from "./common";
import { LOGO_W, OpeningLogo } from "./S4Reveal";
import { ClipWindow90, UIScreen90, clipAt, mf, uiCam } from "./UIStage90";

export const S9T = {
  start: ws("L14", 0) - 0.2,
  bukan: ws("L14", 7),
  sentinel: ws("L15", 0),
  sentinelE: we("L15", 0),
  sec: ws("L16", 0),
  without: ws("L16", 1),
  the: ws("L16", 2),
  noise: ws("L16", 3),
  noiseE: we("L16", 3),
};
const T = S9T;
const WW = 600;
const WH = (WW * 9) / 16;
const GX = [340, 980];
const GY = [80, 476];
const clipS = (k: string, d: number) => clipAt(mf(k)) + d;

type Win = { label: string; x: number; y: number; enter: number; clip?: number };
const WINS: Win[] = [
  { label: "JAGAD AI", x: GX[0], y: GY[0], enter: T.start },
  { label: "Overview", x: GX[1], y: GY[0], enter: T.start + 0.42, clip: clipS("scroll_end", 0.25) },
  { label: "Penyerang · jejak aktivitas", x: GX[0], y: GY[1], enter: T.start + 0.55, clip: clipS("hover_activity", -0.3) },
  { label: "Security alerts · Log Detail", x: GX[1], y: GY[1], enter: T.start + 0.68, clip: clipS("detail_open", 0.45) },
];

export const S9Closing: React.FC<{ t: number }> = ({ t }) => {
  // Jendela 1: layar UI penuh (kamera ikut mundur ke tampilan utuh) → posisi grid.
  const p1 = p(t, T.start, T.start + 0.95, "standard"); // ease-in-out simetris: mulai selembut berhenti (tanpa sentakan awal)
  const w1 = interpolate(p1, [0, 1], [1920, WW]);
  const x1 = interpolate(p1, [0, 1], [0, WINS[0].x]);
  const y1 = interpolate(p1, [0, 1], [0, WINS[0].y]);
  const radius = interpolate(p1, [0, 1], [0, 14]);
  const tUi = Math.min(t, mf("end", 83.4) - 0.05);
  const c0 = uiCam(tUi); // kamera hidup (bukan dibekukan di awal S09): frame pertama S09 = frame UI terakhir, lalu terus bergerak
  const cs = interpolate(p1, [0, 1], [c0.s, 1]);
  const cx = interpolate(p1, [0, 1], [c0.x, 960]);
  const cy = interpolate(p1, [0, 1], [c0.y, 540]);
  // Kamera komposisi: mundur pelan; lalu "bukan membuat Anda kewalahan": jendela tepi mundur dan hilang, panggung bersih.
  const camS = interpolate(t, [T.start + 0.3, T.bukan], [1.0, 0.955], { ...clamp, easing: EASE.breath });
  const fadeAll = p(t, T.bukan - 0.15, T.sentinel - 0.75, "standard");
  const stageGrid = p(t, T.start, T.start + 0.5);
  // Penutup: garis cahaya → logo → tagline.
  const deep = p(t, T.sentinel - 1.0, T.sentinel - 0.45);
  const lineW = interpolate(t, [T.sentinel - 0.55, T.sentinel - 0.02], [40, LOGO_W + 110], { ...clamp, easing: EASE.glide });
  const lineO = interpolate(t, [T.sentinel - 0.55, T.sentinel - 0.4, T.sentinel + 0.2, T.sentinel + 0.55], [0, 1, 1, 0], clamp);
  const open = p(t, T.sentinel - 0.03, T.sentinel + 0.5, "glide");
  const scale = interpolate(t, [T.sentinel - 0.03, 92.0], [0.962, 1.012], { ...clamp, easing: EASE.drift });
  const sheen = p(t, T.noiseE + 0.05, T.noiseE + 0.9, "standard");
  const words: [string, number][] = [
    ["Security,", T.sec],
    ["Without", T.without],
    ["the", T.the],
    ["Noise.", T.noise],
  ];
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#071226" }}>
      {fadeAll < 1 ? (
        <AbsoluteFill style={{ opacity: 1 - fadeAll }}>
          <AbsoluteFill style={{ opacity: stageGrid }}>
            <svg width={1920} height={1080} style={{ position: "absolute" }}>
              <defs>
                <pattern id="s9grid" width="48" height="48" patternUnits="userSpaceOnUse">
                  <path d="M48 0 L0 0 0 48" fill="none" stroke={C.accent} strokeWidth="1" opacity="0.06" />
                </pattern>
              </defs>
              <rect width={1920} height={1080} fill="url(#s9grid)" />
            </svg>
          </AbsoluteFill>
          <AbsoluteFill style={{ transformOrigin: "50% 46%", transform: `scale(${camS})` }}>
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
                <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(960px, 540px) scale(${cs}) translate(${-cx}px, ${-cy}px)` }}>
                  <UIScreen90 t={tUi} cursor={false} />
                </div>
              </div>
            </div>
            {WINS.slice(1).map((w, i) => {
              const e = p(t, w.enter, w.enter + 0.32, "out");
              const recede = p(t, T.bukan - 0.15 + i * 0.07, T.bukan + 0.55 + i * 0.07, "standard");
              if (e <= 0) return null;
              const dirX = w.x > 960 ? 1 : -1;
              return (
                <div
                  key={w.label}
                  style={{
                    position: "absolute",
                    left: w.x + dirX * 40 * recede,
                    top: w.y + 24 * (1 - e) + (w.y > 300 ? 30 : -30) * recede,
                    width: WW,
                    height: WH,
                    borderRadius: 14,
                    overflow: "hidden",
                    opacity: e * (1 - recede),
                    transform: `scale(${1 - 0.04 * recede})`,
                    boxShadow: `0 18px 48px rgba(0,0,0,0.45), 0 0 0 1.5px ${rgba(C.blue, 0.9)}`,
                  }}
                >
                  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `scale(${WW / 1920})` }}>
                    <ClipWindow90 s={(w.clip ?? 0) + Math.max(0, t - w.enter)} />
                  </div>
                </div>
              );
            })}
            {WINS.map((w, i) => {
              const o = (i === 0 ? p(t, T.start + 0.5, T.start + 0.8) : p(t, w.enter + 0.15, w.enter + 0.4)) * (1 - p(t, T.bukan - 0.2, T.bukan + 0.3));
              return o <= 0 ? null : (
                <div key={`l${i}`} style={{ position: "absolute", left: w.x + 2, top: w.y + WH + 10, fontFamily: FONT_UI, fontWeight: 600, fontSize: 22, color: C.t2, opacity: o, letterSpacing: 0.2 }}>
                  {w.label}
                </div>
              );
            })}
          </AbsoluteFill>
          <Vignette strength={0.45 * stageGrid} />
          <Grain frame={Math.floor(t * 30)} opacity={0.035 * stageGrid} />
        </AbsoluteFill>
      ) : null}
      {deep > 0 ? <DeepStage t={t} opacity={deep} /> : null}
      {lineO > 0 ? <LightLine cx={960} cy={500} w={lineW} o={lineO} /> : null}
      {t >= T.sentinel - 0.05 ? <OpeningLogo open={open} scale={scale} sheen={sheen} cy={500} /> : null}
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
        {words.map(([w, tw], i) => (
          <React.Fragment key={w}>
            <MaskWord t={t} tIn={tw - 0.06} dur={0.34}>
              {w}
            </MaskWord>
            {i < words.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </div>
    </AbsoluteFill>
  );
};
