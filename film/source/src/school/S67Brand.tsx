// S6 — Brand Reveal (30,3–34,6 s) + S7 — Coming Soon & loop (34,6–39,0 s).
// "Inilah langkah berikutnya": kamera ke wordmark SENTINEL di kepala laporan insiden siswa (UI asli); UI meredup ke
// panggung navy dalam, wordmark itu menjadi wordmark RESMI (berkas 1438×191 yang sama dengan iklan pertama, rasio dikunci)
// dan meluncur ke tengah. "SENTINEL.": garis cahaya + kilau (motif iklan pertama). "for": deskriptor "for School" naik dari
// mask = kunci sub-brand yang sama dengan UI (Inter SemiBold italic, tinggi huruf 6,7 % lebar wordmark seperti kartu login).
// "Coming": lencana COMING SOON. Setelah "Soon.": tagline. Akhir: larut ke bidang navy pembuka iklan pertama (loop).
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../lib/fonts";
import { EASE } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { DeepStage, Field, LightLine, MaskWord, clamp, p } from "../v90/common";
import { LOGO_H, LOGO_W, OpeningLogo } from "../v90/S4Reveal";
import { K, TOTAL_S } from "./time";
import { REPORT_MARK, S5_END, camU } from "./S5Learn";
import { Cam, ShotImg, World, coverCam } from "./ui";

export const S6T = {
  start: S5_END,
  cam1: K.berikutnya + 0.2,
  uiOut0: K.berikutnya - 0.15,
  uiOut1: K.berikutnya + 0.6,
  hand: K.berikutnya + 0.08, // wordmark resmi menggantikan wordmark UI
  glide0: K.berikutnya + 0.18,
  glide1: K.sentinel1 - 0.05,
  flash: K.sentinel1,
  forIn: K.for_ - 0.05,
  coming: K.coming - 0.06,
  tag1: K.soonE + 0.12,
  tag2: K.soonE + 0.46,
  out0: 37.85,
  out1: 38.6,
  field0: 37.95,
  field1: 38.85,
};
const T = S6T;

const HERO_CY = 412;
const TARGET: Cam = { x: 1320, y: 337, s: 1.6 };
const s6Cam = (t: number): Cam => {
  const c0 = camU(T.start);
  const u = p(t, T.start, T.cam1, "standard");
  return coverCam({
    x: c0.x + (TARGET.x - c0.x) * u,
    y: c0.y + (TARGET.y - c0.y) * u,
    s: Math.exp(Math.log(c0.s) + (Math.log(TARGET.s) - Math.log(c0.s)) * u),
  });
};
/** Kotak layar wordmark UI di laporan pada kamera saat itu. */
const uiMarkScreen = (t: number) => {
  const c = s6Cam(t);
  const b = REPORT_MARK;
  return {
    cx: 960 + (b.cx - c.x) * c.s,
    cy: 540 + (b.cy - c.y) * c.s,
    w: b.w * c.s,
  };
};

const FOR_SIZE = Math.round(LOGO_W * 0.067);

export const S67Brand: React.FC<{ t: number }> = ({ t }) => {
  const uiO = 1 - p(t, T.uiOut0, T.uiOut1, "standard");
  const deep = p(t, T.uiOut0 - 0.1, T.uiOut1 - 0.1);
  // wordmark: posisi UI → pahlawan
  const handO = p(t, T.hand - 0.06, T.hand + 0.14);
  const g = p(t, T.glide0, T.glide1, "glide");
  const m0 = uiMarkScreen(Math.min(t, T.glide0));
  // drift kamera pada seluruh kunci merek (laju ±0,008/detik seperti tahan logo iklan pertama → tidak pernah diam)
  const drift = interpolate(t, [T.glide1, TOTAL_S], [0, 0.055], {
    ...clamp,
    easing: EASE.drift,
  });
  const heroW = LOGO_W;
  const markW = m0.w + (heroW - m0.w) * g;
  const markCx = m0.cx + (960 - m0.cx) * g;
  const markCy = m0.cy + (HERO_CY - m0.cy) * g;
  const sheen = p(t, T.flash + 0.05, T.flash + 0.85, "standard");
  const lineO = interpolate(
    t,
    [T.flash - 0.16, T.flash, T.flash + 0.3, T.flash + 0.7],
    [0, 1, 0.85, 0],
    clamp,
  );
  const lineW = interpolate(
    t,
    [T.flash - 0.16, T.flash + 0.5],
    [heroW + 60, heroW + 300],
    { ...clamp, easing: EASE.glide },
  );
  const out = p(t, T.out0, T.out1, "standard");
  const fieldO = p(t, T.field0, T.field1, "standard");
  const lockS = (1 + drift) * (1 + 0.02 * out);
  const lockO = 1 - out;
  // lencana COMING SOON
  const cs = p(t, T.coming, T.coming + 0.45, "out");
  const csSweep = interpolate(
    t,
    [T.coming + 0.05, T.coming + 0.75],
    [-0.2, 1.2],
    clamp,
  );
  const ls = 0.5 - 0.08 * p(t, T.coming, T.coming + 0.9, "glide");
  const forTop = HERO_CY + (LOGO_H * heroW) / LOGO_W / 2 + 22;
  const pillTop = forTop + FOR_SIZE + 46;
  const tagTop = pillTop + 76;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {deep > 0 ? <DeepStage t={t} opacity={deep} /> : null}
      {uiO > 0 ? (
        <AbsoluteFill style={{ opacity: uiO }}>
          <World cam={s6Cam(t)}>
            <ShotImg name="andi-report" />
            {/* wordmark UI digantikan wordmark resmi yang sama posisinya → tutup dengan warna latar kepala laporan */}
            {t >= T.hand + 0.12 ? (
              <div
                style={{
                  position: "absolute",
                  left: REPORT_MARK.x - 5,
                  top: REPORT_MARK.y - 5,
                  width: REPORT_MARK.w + 10,
                  height: REPORT_MARK.h + 10,
                  background: "#0C2148",
                }}
              />
            ) : null}
          </World>
        </AbsoluteFill>
      ) : null}
      {fieldO > 0 ? <Field t={t - TOTAL_S} opacity={fieldO} /> : null}
      {lockO > 0 ? (
        <AbsoluteFill
          style={{
            opacity: lockO,
            transformOrigin: `960px ${HERO_CY + 110}px`,
            transform: `scale(${lockS})`,
          }}
        >
          {lineO > 0 ? (
            <LightLine cx={960} cy={HERO_CY} w={lineW} o={lineO * g} />
          ) : null}
          {handO > 0 ? (
            <div style={{ opacity: handO }}>
              <OpeningLogo
                open={1}
                scale={markW / LOGO_W}
                sheen={sheen}
                cy={markCy}
                cx={markCx}
              />
            </div>
          ) : null}
          {t >= T.forIn - 0.1 ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: forTop,
                textAlign: "center",
                fontFamily: FONT_UI,
                fontStyle: "italic",
                fontWeight: 600,
                fontSize: FOR_SIZE,
                letterSpacing: "0.005em",
                color: "#DCEBFF",
                lineHeight: 1.15,
              }}
            >
              {/* italic sintetis melewati kotak huruf: padding + margin negatif agar mask tidak memotong "l" terakhir */}
              <MaskWord
                t={t}
                tIn={T.forIn}
                dur={0.42}
                style={{
                  padding: "0 0.18em 0.04em 0.1em",
                  margin: "0 -0.18em 0 -0.1em",
                }}
              >
                for School
              </MaskWord>
            </div>
          ) : null}
          {cs > 0 ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: pillTop,
                display: "flex",
                justifyContent: "center",
                opacity: cs,
              }}
            >
              <div
                style={{
                  position: "relative",
                  overflow: "hidden",
                  padding: "9px 22px 9px 28px",
                  borderRadius: 999,
                  border: `1.5px solid ${rgba(C.ice, 0.55)}`,
                  background: rgba(C.navy, 0.55),
                  fontFamily: FONT_MONO,
                  fontWeight: 500,
                  fontSize: 22,
                  letterSpacing: `${ls}em`,
                  color: C.ice,
                  transform: `scale(${0.96 + 0.04 * cs})`,
                }}
              >
                COMING SOON
                {csSweep > -0.2 && csSweep < 1.2 ? (
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: `${csSweep * 100 - 20}%`,
                      width: "20%",
                      background:
                        "linear-gradient(90deg, rgba(214,248,255,0), rgba(214,248,255,0.35), rgba(214,248,255,0))",
                    }}
                  />
                ) : null}
              </div>
            </div>
          ) : null}
          {t >= T.tag1 - 0.1 ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: tagTop,
                textAlign: "center",
                fontFamily: FONT_DISPLAY,
                fontWeight: 600,
                fontStretch: "100%",
                fontSize: 36,
                letterSpacing: "0.05em",
                color: C.t1,
                whiteSpace: "pre",
              }}
            >
              <MaskWord t={t} tIn={T.tag1} dur={0.4}>
                A Real SOC Experience.
              </MaskWord>{" "}
              <MaskWord t={t} tIn={T.tag2} dur={0.4}>
                <span style={{ color: C.ice }}>Built for Learning.</span>
              </MaskWord>
            </div>
          ) : null}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
