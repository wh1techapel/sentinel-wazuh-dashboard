// UI ASLI SENTINEL for School (build academy-4249779): screenshot 3840×2160 (viewport 1600×900 CSS px, DPR 2,4) dari stack
// rekam sekali pakai (capture-school/). Dunia setiap screenshot = 1920×1080 px (1 px CSS = 1,2 px dunia), jadi zoom kamera
// sampai 2× tetap 1:1 dengan piksel sumber. Tidak ada elemen UI yang digambar ulang: overlay hanya cincin fokus, kursor,
// dan penutup latar field catatan saat mengetik (warna latar field yang sama, diambil dari screenshot).
import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import shotsData from "./generated/shots.json";
import { FONT_MONO } from "../lib/fonts";
import { C, rgba } from "../lib/palette";

export const CSS2W = 1.2;
type RawBox = { x: number; y: number; w: number; h: number };
type ShotMeta = {
  boxes: Record<string, RawBox>;
  full: boolean;
  page_h?: number;
};
const SHOTS = (shotsData as unknown as { shots: Record<string, ShotMeta> })
  .shots;

export type Box = {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
};
/** Kotak dari koordinat CSS (viewport 1600×900) ke dunia 1920×1080. */
export const cssBox = (x: number, y: number, w: number, h: number): Box => ({
  x: x * CSS2W,
  y: y * CSS2W,
  w: w * CSS2W,
  h: h * CSS2W,
  cx: (x + w / 2) * CSS2W,
  cy: (y + h / 2) * CSS2W,
});
/** Kotak elemen yang dicatat perekam pada screenshot itu. */
export const bx = (shot: string, name: string): Box => {
  const b = SHOTS[shot]?.boxes?.[name];
  if (!b) throw new Error(`kotak ${shot}.${name} tidak ada di shots.json`);
  return cssBox(b.x, b.y, b.w, b.h);
};

export const uiSrc = (name: string) =>
  staticFile(`assets/school/ui/${name}.png`);

/** Screenshot sebagai lapisan dunia (1920 lebar; tinggi 1080 atau tinggi halaman penuh). */
export const ShotImg: React.FC<{
  name: string;
  opacity?: number;
  h?: number;
  clip?: string;
}> = ({ name, opacity = 1, h = 1080, clip }) =>
  opacity <= 0 ? null : (
    <Img
      src={uiSrc(name)}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: h,
        opacity,
        clipPath: clip,
      }}
    />
  );

export type Cam = { x: number; y: number; s: number };
export const camT = (c: Cam, fw = 1920, fh = 1080) =>
  `translate(${fw / 2}px, ${fh / 2}px) scale(${c.s}) translate(${-c.x}px, ${-c.y}px)`;

/** Jaga kamera agar screenshot (worldW×worldH) selalu menutupi layar (tanpa tepi kosong) bila s ≥ 1. */
export const coverCam = (c: Cam, worldW = 1920, worldH = 1080): Cam => {
  const hw = 960 / c.s;
  const hh = 540 / c.s;
  return {
    s: c.s,
    x: hw * 2 >= worldW ? worldW / 2 : Math.min(Math.max(c.x, hw), worldW - hw),
    y: hh * 2 >= worldH ? worldH / 2 : Math.min(Math.max(c.y, hh), worldH - hh),
  };
};

/** Lapisan dunia dengan kamera. */
export const World: React.FC<{
  cam: Cam;
  children: React.ReactNode;
  fw?: number;
  fh?: number;
}> = ({ cam, children, fw = 1920, fh = 1080 }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      top: 0,
      width: 1920,
      height: 1080,
      transformOrigin: "0 0",
      transform: camT(cam, fw, fh),
    }}
  >
    {children}
  </div>
);

/** Cincin fokus tipis (koordinat dunia), tanpa glow berlebihan. */
export const FocusRing: React.FC<{
  b: Box;
  o: number;
  pad?: number;
  r?: number;
  color?: string;
  w?: number;
}> = ({ b, o, pad = 6, r = 8, color = C.ice, w = 2.4 }) =>
  o <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        left: b.x - pad,
        top: b.y - pad,
        width: b.w + pad * 2,
        height: b.h + pad * 2,
        borderRadius: r,
        border: `${w}px solid ${rgba(color, 0.95 * o)}`,
        boxShadow: `0 0 0 ${4 * o}px ${rgba(color, 0.12 * o)}`,
      }}
    />
  );

/** Kursor (gaya sama dengan iklan pertama) + riak klik. Koordinat dunia. */
export const Cursor: React.FC<{
  x: number;
  y: number;
  o: number;
  clickT?: number;
  t: number;
  scale?: number;
}> = ({ x, y, o, clickT, t, scale = 1 }) => {
  if (o <= 0) return null;
  const pressed = clickT !== undefined && t >= clickT && t < clickT + 0.08;
  const u = clickT === undefined ? -1 : (t - clickT) / 0.42;
  const r = 10 + 26 * (1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3));
  return (
    <>
      {u >= 0 && u <= 1 ? (
        <div
          style={{
            position: "absolute",
            left: x - r * scale,
            top: y - r * scale,
            width: r * 2 * scale,
            height: r * 2 * scale,
            borderRadius: "50%",
            border: `${2.4 * scale}px solid ${rgba(C.ice, 0.9 * (1 - u) * o)}`,
          }}
        />
      ) : null}
      <svg
        width={26 * scale}
        height={31 * scale}
        viewBox="0 0 20 24"
        style={{
          position: "absolute",
          left: x - 2.3 * scale,
          top: y - 2.3 * scale,
          opacity: o,
          transform: `scale(${pressed ? 0.88 : 1})`,
          transformOrigin: `${2 * scale}px ${2 * scale}px`,
          filter: "drop-shadow(0 1.5px 2px rgba(0,0,0,.45))",
        }}
      >
        <path
          d="M2 2 L2 19 L6.5 14.8 L9.6 21.6 L12.4 20.4 L9.4 13.8 L15.6 13.8 Z"
          fill="#F8FAFC"
          stroke="#0B1F42"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
};

/** Label kejujuran (gaya label iklan pertama): semua bidikan UI memakai data demonstrasi. */
export const DemoLabelSchool: React.FC<{ opacity: number }> = ({ opacity }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        right: 96, // di dalam title-safe 90 % (monitor pameran dengan overscan)
        bottom: 54,
        padding: "8px 14px",
        borderRadius: 6,
        background: "rgba(4, 10, 23, 0.72)",
        border: `1px solid ${rgba(C.accent, 0.5)}`,
        fontFamily: FONT_MONO,
        fontSize: 18,
        color: C.t1,
        letterSpacing: 0.5,
        opacity,
      }}
    >
      Tampilan SENTINEL for School — Data Demonstrasi
    </div>
  );

/** Bingkai jendela workspace (sudut membulat, tepi biru UI), isi = dunia screenshot dengan kamera lokal. */
export const UIWindow: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  cam: Cam;
  radius?: number;
  border?: number;
  shadow?: number;
  children: React.ReactNode;
}> = ({ x, y, w, h, cam, radius = 14, border = 1, shadow = 1, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      width: w,
      height: h,
      borderRadius: radius,
      overflow: "hidden",
      background: "#0F2854",
      boxShadow: `0 18px 48px rgba(0,0,0,${0.45 * shadow}), 0 0 0 1.5px ${rgba(C.blue, 0.9 * border)}`,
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
        transform: camT(cam, w, h),
      }}
    >
      {children}
    </div>
  </div>
);

export const FullBleed: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <AbsoluteFill style={{ overflow: "hidden", background: "#0F2854" }}>
    {children}
  </AbsoluteFill>
);
