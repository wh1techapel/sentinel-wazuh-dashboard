// S04 — SENTINEL reveal (34,95–39,6 s). Garis cahaya dari catatan terpilih S03 → menyempit selebar logo →
// wordmark RESMI (1438×191, rasio dikunci, tanpa recolor/distorsi) membuka secara vertikal tepat saat "SENTINEL"
// diucapkan → tahan dengan napas pelan + deskriptor → sapuan cahaya membuka halaman login asli (Transisi D).
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import { FONT_UI } from "../lib/fonts";
import { EASE } from "../lib/motion";
import { C } from "../lib/palette";
import { ws, we } from "./time";
import { DeepStage, LightLine, clamp, p } from "./common";
import { S3_END } from "./S3Noise";

export const LOGO_W = 640;
export const LOGO_H = (LOGO_W * 191) / 1438; // rasio berkas resmi, dikunci
const LOGO_SRC = "assets/brand/sentinel-wordmark.png";

export const S4T = {
  start: S3_END,
  perkenalkan: ws("L07", 0),
  sentinel: ws("L07", 1),
  sentinelE: we("L07", 1),
  dashboard: ws("L08", 0),
  keamananE: we("L08", 2),
  yang: ws("L08", 3),
};
const T = S4T;
/** Sapuan cahaya ke login (Transisi D). Logo film = 1,0 tepat di awal sapuan. */
export const SWEEP = { t0: T.yang - 0.14, t1: T.yang + 0.56 };

export const OpeningLogo: React.FC<{ open: number; scale: number; sheen: number; cy?: number; cx?: number }> = ({ open, scale, sheen, cy = 540, cx = 960 }) => {
  const inset = ((1 - open) / 2) * 100;
  const src = staticFile(LOGO_SRC);
  return (
    <div
      style={{
        position: "absolute",
        left: cx - (LOGO_W * scale) / 2,
        top: cy - (LOGO_H * scale) / 2,
        width: LOGO_W * scale,
        height: LOGO_H * scale,
        clipPath: `inset(${inset}% -2% ${inset}% -2%)`,
      }}
    >
      <Img src={src} style={{ width: "100%", height: "100%" }} />
      {sheen > 0 && sheen < 1 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            WebkitMaskImage: `url(${src})`,
            WebkitMaskSize: "100% 100%",
            maskImage: `url(${src})`,
            maskSize: "100% 100%",
            background: `linear-gradient(105deg, rgba(255,255,255,0) ${sheen * 140 - 30}%, rgba(255,255,255,0.7) ${sheen * 140 - 15}%, rgba(255,255,255,0) ${sheen * 140}%)`,
          }}
        />
      ) : null}
    </div>
  );
};

export const S4Reveal: React.FC<{ t: number; uiBehind?: React.ReactNode; logoOut?: number }> = ({ t, uiBehind, logoOut }) => {
  // Garis: selebar layar (warisan S03) → bernapas saat "Perkenalkan," → menyempit ke lebar logo → memudar.
  const settle = interpolate(t, [T.start, T.sentinel - 0.42], [0, 1], { ...clamp, easing: EASE.breath });
  const narrow = interpolate(t, [T.sentinel - 0.42, T.sentinel - 0.02], [0, 1], { ...clamp, easing: EASE.glide });
  const wSettle = 1920 - 330 * settle;
  const w = wSettle + (LOGO_W + 110 - wSettle) * narrow - 150 * p(t, T.sentinel, T.sentinel + 0.45, "glide");
  const lineO = interpolate(t, [T.start, T.perkenalkan, T.perkenalkan + 0.5, T.sentinel - 0.1, T.sentinel + 0.2, T.sentinel + 0.55], [1, 0.82, 1, 1, 0.9, 0], clamp);
  const open = p(t, T.sentinel - 0.12, T.sentinel + 0.5, "glide");
  const scale = interpolate(t, [T.sentinel - 0.12, SWEEP.t0], [0.95, 1.0], { ...clamp, easing: EASE.drift });
  const sheen = p(t, T.dashboard + 0.15, T.dashboard + 0.95, "standard");
  const desc = p(t, T.dashboard - 0.05, T.dashboard + 0.55, "out") * (1 - p(t, SWEEP.t0 - 0.32, SWEEP.t0 - 0.02));
  const beamX = interpolate(t, [SWEEP.t0, SWEEP.t1], [-140, 2060], { ...clamp, easing: (u) => u * u * (3 - 2 * u) });
  const swept = t >= SWEEP.t0 && uiBehind !== undefined;
  const lo = logoOut ?? 1 - p(t, SWEEP.t1 + 0.02, SWEEP.t1 + 0.12);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {swept ? uiBehind : null}
      <AbsoluteFill style={{ clipPath: swept ? `inset(0 0 0 ${Math.max(0, beamX)}px)` : undefined }}>
        <DeepStage t={t} />
      </AbsoluteFill>
      {lineO > 0 ? <LightLine cx={960} cy={540} w={w} o={lineO} /> : null}
      {lo > 0 ? (
        <div style={{ opacity: lo }}>
          <OpeningLogo open={open} scale={scale} sheen={sheen} />
        </div>
      ) : null}
      {desc > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 540 + LOGO_H / 2 + 40,
            textAlign: "center",
            fontFamily: FONT_UI,
            fontWeight: 500,
            fontSize: 21,
            letterSpacing: `${0.42 - 0.1 * desc}em`,
            color: C.t2,
            opacity: desc,
          }}
        >
          DASHBOARD PEMANTAUAN KEAMANAN
        </div>
      ) : null}
      {swept && t <= SWEEP.t1 + 0.05 ? (
        <>
          <div
            style={{
              position: "absolute",
              left: beamX - 90,
              top: 0,
              width: 180,
              height: 1080,
              background: "linear-gradient(90deg, rgba(95,216,245,0), rgba(95,216,245,0.2) 45%, rgba(214,248,255,0.5) 50%, rgba(95,216,245,0.2) 55%, rgba(95,216,245,0))",
            }}
          />
          <div style={{ position: "absolute", left: beamX - 1.5, top: 0, width: 3, height: 1080, background: "#E6FAFF", opacity: 0.9 }} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
