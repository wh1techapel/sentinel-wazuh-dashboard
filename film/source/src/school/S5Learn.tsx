// S5 — Learning Through Investigation (25,1–30,3 s): DETECT → ANALYZE → UNDERSTAND. Tiga bidikan UI asli yang dihubungkan
// satu benang: alamat penyerang 10.99.0.50. Setiap transisi = dorong-tembus (kamera masuk ke IP di bidikan lama, bidikan baru
// mulai dari IP yang sama lalu mundur): baris alert (Security alerts) → profil IP (Penyerang) → laporan insiden siswa.
// Penanda langkah kecil (gaya label iklan pertama), tiga kata kerja jatuh tepat pada kata yang diucapkan.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_MONO } from "../lib/fonts";
import { camAt, CamKey } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { clamp, p } from "../v90/common";
import { K } from "./time";
import { S4T } from "./S4Workspaces";
import { Cam, FocusRing, ShotImg, World, bx, coverCam, cssBox } from "./ui";

// IP penyerang di tiap bidikan (dunia): sel IP baris korelasi, kepala profil IP, judul laporan
const ROW = bx("andi-alerts-ip", "row_corr");
const IP_D = { x: 512 * 1.2, y: ROW.cy };
const IP_A = { x: (1173.2 + 60) * 1.2, y: (210.4 + 13.1) * 1.2 };
const IP_U = { x: 590 * 1.2, y: 208 * 1.2 };
export const REPORT_MARK = cssBox(1356.7, 166.7, 193.7, 25.7); // wordmark SENTINEL di kepala laporan (diukur dari piksel)

export const S5T = {
  in0: S4T.out0,
  in1: S4T.out1,
  d: K.deteksi,
  a: K.analisis,
  u: K.memahami,
  push: 0.34, // durasi dorong-tembus
};
const T = S5T;
const X1 = T.a - 0.2; // transisi DETECT → ANALYZE (tengah)
const X2 = T.u - 0.16; // ANALYZE → UNDERSTAND
export const S5_END = K.inilah - 0.15;
/** Sapuan cahaya masuk S5 (posisi berkas, px). */
export const sweepX = (t: number) =>
  interpolate(t, [S5T.in0, S5T.in1], [-140, 2060], {
    ...clamp,
    easing: (u) => u * u * (3 - 2 * u),
  });
export const stepperO = (t: number) =>
  p(t, S5T.in1 - 0.1, S5T.d - 0.05) *
  (1 - p(t, K.inilah - 0.1, K.inilah + 0.25));

const ZIN = 2.3; // zoom di titik sambung (IP memenuhi pusat)
const CAM_D: CamKey[] = [
  { f: T.in0, x: 1010, y: 700, s: 1.2 },
  { f: T.d + 0.2, x: 900, y: 715, s: 1.42 },
  { f: X1 - T.push / 2, x: 820, y: 717, s: 1.6 },
  { f: X1 + T.push / 2, x: IP_D.x, y: IP_D.y, s: ZIN, stop: false },
];
// ANALYZE: masuk pada "10.99.0.50" di daftar IP sumber (kiri; huruf mono tebal seperti sel tabel DETECT), lalu pan ke kanan
// TERUS-MENERUS (x monoton → kamera tidak pernah berhenti) sambil mundur ke profil, lalu dorong ke IP kepala profil.
const IP_LIST = { x: 322 * 1.2, y: 310 * 1.2 };
const CAM_A: CamKey[] = [
  { f: X1 - T.push / 2, x: IP_LIST.x, y: IP_LIST.y, s: ZIN, stop: false },
  { f: X1 + T.push / 2 + 0.3, x: 1150, y: 575, s: 1.3 },
  { f: X2 - T.push / 2, x: 1182, y: 545, s: 1.3 },
  { f: X2 + T.push / 2, x: IP_A.x, y: IP_A.y, s: ZIN, stop: false },
];
// UNDERSTAND: mulai pada IP di judul laporan (ukuran tampak ≈ IP kepala profil), x monoton ke kanan
const CAM_U: CamKey[] = [
  { f: X2 - T.push / 2, x: IP_U.x, y: IP_U.y, s: ZIN * 0.96, stop: false },
  { f: X2 + T.push / 2 + 0.2, x: IP_U.x + 70, y: IP_U.y + 90, s: 1.7 },
  { f: K.ancamanE, x: 930, y: 440, s: 1.25 },
  { f: S5_END + 0.6, x: 1080, y: 400, s: 1.3 },
];
export const camU = (t: number): Cam => coverCam(camAt(t, CAM_U));

const STEPS = ["DETECT", "ANALYZE", "UNDERSTAND"] as const;

export const Stepper: React.FC<{ t: number; o: number }> = ({ t, o }) => {
  const at = [T.d - 0.06, T.a - 0.06, T.u - 0.06];
  return o <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        left: 96, // title-safe
        bottom: 54,
        padding: "9px 16px",
        borderRadius: 6,
        background: "rgba(4, 10, 23, 0.78)",
        border: `1px solid ${rgba(C.accent, 0.5)}`,
        fontFamily: FONT_MONO,
        fontSize: 19,
        letterSpacing: "0.16em",
        display: "flex",
        alignItems: "center",
        gap: 14,
        opacity: o,
      }}
    >
      {STEPS.map((s, i) => {
        const on = p(t, at[i], at[i] + 0.25);
        const next = i < 2 ? p(t, at[i + 1], at[i + 1] + 0.25) : 0;
        const fill = i < 2 ? p(t, at[i] + 0.1, at[i + 1], "standard") : 0;
        const col = on > 0 ? (next > 0.5 ? C.t2 : C.ice) : C.t3;
        return (
          <React.Fragment key={s}>
            <span
              style={{
                color: col,
                opacity: 0.45 + 0.55 * Math.max(on * (1 - 0.35 * next), 0),
              }}
            >
              <span style={{ color: C.t3, marginRight: 8 }}>{`0${i + 1}`}</span>
              {s}
            </span>
            {i < 2 ? (
              <span
                style={{
                  position: "relative",
                  width: 38,
                  height: 1.5,
                  background: rgba(C.t3, 0.35),
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    height: 1.5,
                    width: 38 * fill,
                    background: C.ice,
                  }}
                />
              </span>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const S5Learn: React.FC<{ t: number }> = ({ t }) => {
  const bx0 = sweepX(t);
  const swept =
    t < T.in1 ? `inset(0 ${Math.max(0, 1920 - bx0)}px 0 0)` : undefined;
  const x1 = p(t, X1 - T.push / 2, X1 + T.push / 2, "linear");
  const x2 = p(t, X2 - T.push / 2, X2 + T.push / 2, "linear");
  const blur = (u: number) =>
    u > 0 && u < 1 ? 3.5 * Math.sin(Math.PI * u) : 0;
  const views: React.ReactNode[] = [];
  if (t < X1 + T.push / 2) {
    const cam = coverCam(camAt(t, CAM_D));
    const ring = interpolate(
      t,
      [T.d - 0.05, T.d + 0.2, X1 - 0.3, X1 - 0.1],
      [0, 1, 1, 0],
      clamp,
    );
    views.push(
      <AbsoluteFill
        key="d"
        style={{
          clipPath: swept,
          filter: blur(x1) ? `blur(${blur(x1)}px)` : undefined,
        }}
      >
        <World cam={cam}>
          <ShotImg name="andi-alerts-ip" />
          <FocusRing b={ROW} o={ring} pad={2} r={6} />
        </World>
      </AbsoluteFill>,
    );
  }
  if (t >= X1 - T.push / 2 && t < X2 + T.push / 2) {
    const cam = coverCam(camAt(t, CAM_A));
    const mitre = bx("andi-attacker", "mitre");
    const ring = interpolate(
      t,
      [X1 + 0.3, X1 + 0.5, X2 - 0.3, X2 - 0.12],
      [0, 1, 1, 0],
      clamp,
    );
    views.push(
      <AbsoluteFill
        key="a"
        style={{
          opacity: x1,
          filter:
            blur(x1) + blur(x2) ? `blur(${blur(x1) + blur(x2)}px)` : undefined,
        }}
      >
        <World cam={cam}>
          <ShotImg name="andi-attacker" />
          <FocusRing b={mitre} o={ring} pad={2} r={6} color={C.cyan} />
        </World>
      </AbsoluteFill>,
    );
  }
  if (t >= X2 - T.push / 2) {
    const cam = camU(t);
    views.push(
      <AbsoluteFill
        key="u"
        style={{
          opacity: x2,
          filter: blur(x2) ? `blur(${blur(x2)}px)` : undefined,
        }}
      >
        <World cam={cam}>
          <ShotImg name="andi-report" />
        </World>
      </AbsoluteFill>,
    );
  }
  // lapisan lama tetap penuh di bawah, lapisan baru memudar di atas → tanpa celah kecerahan di dorong-tembus
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {views}
      {t >= T.in0 && t <= T.in1 + 0.03 ? (
        <>
          <div
            style={{
              position: "absolute",
              left: bx0 - 90,
              top: 0,
              width: 180,
              height: 1080,
              background:
                "linear-gradient(90deg, rgba(95,216,245,0), rgba(95,216,245,0.2) 45%, rgba(214,248,255,0.5) 50%, rgba(95,216,245,0.2) 55%, rgba(95,216,245,0))",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: bx0 - 1.5,
              top: 0,
              width: 3,
              height: 1080,
              background: "#E6FAFF",
              opacity: 0.9,
            }}
          />
        </>
      ) : null}
    </AbsoluteFill>
  );
};
