// S03 + S10: logo resmi SENTINEL dibuka dari garis cahaya. Transisi D: sapuan cahaya membuka halaman login asli.
// Logo: berkas resmi (sentinel-wordmark, 1438×191), rasio dikunci, tanpa recolor dan tanpa distorsi.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import { FONT_DISPLAY } from "../lib/fonts";
import { prog, tween } from "../lib/motion";
import { C } from "../lib/palette";
import { Grain } from "../components/Grade";

export const LOGO_W = 640;
export const LOGO_H = (LOGO_W * 191) / 1438;

/** Garis cahaya horizontal di tengah (inti tipis + pendar lembut). */
export const LightLine: React.FC<{ cx: number; cy: number; w: number; o: number; thick?: number }> = ({ cx, cy, w, o, thick = 2.5 }) =>
  o <= 0 ? null : (
    <>
      <div style={{ position: "absolute", left: cx - w / 2, top: cy - 26, width: w, height: 52, opacity: o * 0.5, background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(95,216,245,0.55), rgba(95,216,245,0) 100%)` }} />
      <div
        style={{
          position: "absolute",
          left: cx - w / 2,
          top: cy - thick / 2,
          width: w,
          height: thick,
          opacity: o,
          background: `linear-gradient(90deg, rgba(185,241,255,0) 0%, rgba(214,248,255,1) 18%, #FFFFFF 50%, rgba(214,248,255,1) 82%, rgba(185,241,255,0) 100%)`,
        }}
      />
    </>
  );

/** Panggung gelap S03/S10. */
const Stage: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse 70% 60% at 50% 52%, #0a1733 0%, #050b1a 55%, #02050d 100%)" }}>
    <Grain frame={frame} opacity={0.05} />
  </AbsoluteFill>
);

/** Logo yang "membuka" secara vertikal dari garis tengah. open 0..1. */
const OpeningLogo: React.FC<{ open: number; scale: number; sheen: number; cy?: number }> = ({ open, scale, sheen, cy = 540 }) => {
  const inset = ((1 - open) / 2) * 100;
  return (
    <div
      style={{
        position: "absolute",
        left: 960 - (LOGO_W * scale) / 2,
        top: cy - (LOGO_H * scale) / 2,
        width: LOGO_W * scale,
        height: LOGO_H * scale,
        clipPath: `inset(${inset}% -2% ${inset}% -2%)`,
      }}
    >
      <Img src={staticFile("assets/brand/sentinel-wordmark.png")} style={{ width: "100%", height: "100%" }} />
      {/* kilau tipis yang hanya mengenai piksel logo (mask = alpha logo) */}
      {sheen > 0 && sheen < 1 ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            WebkitMaskImage: `url(${staticFile("assets/brand/sentinel-wordmark.png")})`,
            WebkitMaskSize: "100% 100%",
            maskImage: `url(${staticFile("assets/brand/sentinel-wordmark.png")})`,
            maskSize: "100% 100%",
            background: `linear-gradient(105deg, rgba(255,255,255,0) ${sheen * 140 - 30}%, rgba(255,255,255,0.75) ${sheen * 140 - 15}%, rgba(255,255,255,0) ${sheen * 140}%)`,
          }}
        />
      ) : null}
    </div>
  );
};

/** S03: f565 (runtuh) – f764 (logo film dilepas di atas logo rekaman). */
export const S03Logo: React.FC<{ frame: number; uiBehind: React.ReactNode }> = ({ frame, uiBehind }) => {
  // Garis: f573 selebar layar → f592 selebar logo; logo membuka f592–622; garis memudar f606–632.
  const w = interpolate(frame, [573, 592, 622], [1920, LOGO_W + 120, LOGO_W - 40], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - Math.pow(1 - t, 3) });
  const lineO = interpolate(frame, [565, 573, 590, 604, 622], [0, 1, 0.75, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const open = prog(frame, 594, 624, "glide");
  // Napas kamera yang terasa (bukan frame beku), berakhir tepat 1,0 di f735 agar wordmark menumpuk dengan rekaman login.
  const scale = tween(frame, 594, 735, 0.95, 1.0, "drift");
  const sheen = prog(frame, 662, 708, "standard");
  // Transisi D: sapuan cahaya vertikal kiri→kanan f735–757 membuka UI di belakangnya.
  const beamX = interpolate(frame, [735, 757], [-140, 2060], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) });
  const logoO = 1 - prog(frame, 760, 764);
  const swept = frame >= 735;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {swept ? uiBehind : null}
      <AbsoluteFill style={{ clipPath: swept ? `inset(0 0 0 ${Math.max(0, beamX)}px)` : undefined }}>
        <Stage frame={frame} />
      </AbsoluteFill>
      {frame < 640 ? <LightLine cx={960} cy={540} w={w} o={lineO} /> : null}
      {logoO > 0 ? (
        <div style={{ opacity: logoO }}>
          <OpeningLogo open={open} scale={scale} sheen={sheen} />
        </div>
      ) : null}
      {swept && frame <= 760 ? (
        <>
          <div style={{ position: "absolute", left: beamX - 90, top: 0, width: 180, height: 1080, background: "linear-gradient(90deg, rgba(95,216,245,0), rgba(95,216,245,0.22) 45%, rgba(214,248,255,0.55) 50%, rgba(95,216,245,0.22) 55%, rgba(95,216,245,0))" }} />
          <div style={{ position: "absolute", left: beamX - 1.5, top: 0, width: 3, height: 1080, background: "#E6FAFF", opacity: 0.9 }} />
        </>
      ) : null}
    </AbsoluteFill>
  );
};

/** S10: garis cahaya (Transisi I) → logo + tagline. */
export const S10Closing: React.FC<{ frame: number }> = ({ frame }) => {
  // Dimajukan 12 frame (CP-R06): suara "SENTINEL" f2128–2150 = logo membuka f2128–2156; suara tagline f2169–2231.
  const open = prog(frame, 2128, 2156, "glide");
  const lineO = interpolate(frame, [2106, 2116, 2144, 2164], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const scale = tween(frame, 2128, 2250, 0.962, 1.012, "drift");
  const tag = prog(frame, 2162, 2186, "out");
  const tracking = interpolate(tag, [0, 1], [0.32, 0.08]);
  const sheen = prog(frame, 2190, 2230, "standard");
  const stageIn = prog(frame, 2122, 2134);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity: stageIn }}>
        <Stage frame={frame} />
      </AbsoluteFill>
      <LightLine cx={960} cy={500} w={interpolate(frame, [2106, 2128], [40, LOGO_W + 120], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} o={lineO} />
      <OpeningLogo open={open} scale={scale} sheen={sheen} cy={500} />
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
          letterSpacing: `${tracking}em`,
          color: C.ice,
          opacity: tag,
          // ikut napas logo (pusat skala = pusat logo, y 500) agar komposisi akhir bergerak sebagai satu kesatuan
          transform: `translateY(${(1 - tag) * 10}px) scale(${scale})`,
          transformOrigin: "960px -90px",
        }}
      >
        Security, Without the Noise.
      </div>
    </AbsoluteFill>
  );
};
