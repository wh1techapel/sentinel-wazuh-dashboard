// ANIMATIC SAJA (komposisi 30 fps): S05–S09 memakai rekaman NYATA take 8 (build 2e59b5f-13) dan kamera/penutup
// film 75 detik, dipetakan ulang ke timing VO baru secara piecewise-linear pada titik klik nyata. Ini penanda posisi
// untuk contact sheet dan uji ritme, BUKAN materi final: final memakai take 9 (60 fps) yang dijadwalkan ke VO ini.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { UIStage } from "../scenes/UIStage";
import { S09Highlights } from "../scenes/Highlights";
import { S10Closing } from "../scenes/LogoScenes";
import { FONT_MONO } from "../lib/fonts";
import { C, rgba } from "../lib/palette";
import { ws } from "./time";
import { SWEEP } from "./S4Reveal";

// (detik film baru, frame film 75 detik). Klik nyata take 8: Masuk f900, IP f1200, Lihat semua alert f1488,
// Analisis JAGAD f1710. Penutup lama: highlights f1962, garis f2106, "SENTINEL" f2128, tagline f2162.
const MAP: [number, number][] = [
  [SWEEP.t0, 738.4],
  [SWEEP.t1 + 0.02, 760],
  [ws("L09", 0) + 0.04, 900], // "Setelah masuk" → klik Masuk
  [ws("L11", 0) - 0.3, 1200], // sebelum "Saat ada aktivitas" → klik IP
  [ws("L12", 0) - 0.05, 1488], // "Melalui Security Alerts" → klik Lihat semua alert
  [ws("L13", 0) - 0.05, 1710], // "JAGAD AI" → klik Analisis JAGAD
  [ws("L14", 0) - 0.2, 1962], // "Karena keamanan…" → highlights
  [ws("L15", 0) - 0.55, 2106], // garis cahaya penutup
  [ws("L15", 0) - 0.02, 2128], // "SENTINEL" → logo membuka
  [ws("L16", 0) - 0.1, 2162], // tagline
  [92.0, 2250],
];
export const oldFrame = (t: number) =>
  interpolate(
    t,
    MAP.map((m) => m[0]),
    MAP.map((m) => m[1]),
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
export const UI_FROM = SWEEP.t0;

export const AnimaticUI: React.FC<{ t: number }> = ({ t }) => {
  const f = oldFrame(t);
  const layers: React.ReactNode[] = [];
  if (f > 735 && f < 1962) layers.push(<UIStage key="ui" frame={f} />);
  if (f >= 1962 && f < 2128) layers.push(<S09Highlights key="s09" frame={f} />);
  if (f >= 2106) layers.push(<S10Closing key="s10" frame={f} />);
  return <AbsoluteFill style={{ background: "#000" }}>{layers}</AbsoluteFill>;
};

/** Pita penanda animatic: nama adegan + status materi. */
export const AnimaticBadge: React.FC<{ t: number }> = ({ t }) => {
  const scenes: [number, string, string][] = [
    [0, "S01 DATA BSSN", "final-quality draft"],
    [ws("L04", 0), "S02 BANK JAMBI", "final-quality draft"],
    [ws("L06", 0) - 0.4, "S03 MASALAH", "final-quality draft"],
    [ws("L07", 0) - 0.4, "S04 SENTINEL", "final-quality draft"],
    [SWEEP.t0 + 0.3, "S05 LOGIN + OVERVIEW", "PLACEHOLDER take 8 → rekam ulang take 9"],
    [ws("L11", 0) - 0.3, "S06 PENELUSURAN", "PLACEHOLDER take 8 → rekam ulang take 9"],
    [ws("L12", 0) - 0.05, "S07 SECURITY ALERTS", "PLACEHOLDER take 8 → rekam ulang take 9"],
    [ws("L13", 0) - 0.05, "S08 JAGAD AI", "PLACEHOLDER take 8 → rekam ulang take 9"],
    [ws("L14", 0) - 0.2, "S09 PENUTUP", "PLACEHOLDER penutup 75 s → dibangun ulang"],
  ];
  let cur = scenes[0];
  for (const s of scenes) if (t >= s[0]) cur = s;
  const tc = `${String(Math.floor(t / 60)).padStart(2, "0")}:${(t % 60).toFixed(2).padStart(5, "0")}`;
  return (
    <div
      style={{
        position: "absolute",
        left: 24,
        top: 20,
        padding: "6px 12px",
        borderRadius: 6,
        background: "rgba(2,6,16,0.72)",
        border: `1px solid ${rgba(C.accent, 0.6)}`,
        fontFamily: FONT_MONO,
        fontSize: 17,
        color: C.t1,
        whiteSpace: "pre",
      }}
    >
      {`ANIMATIC  ${tc}  ${cur[1]}  ·  ${cur[2]}`}
    </div>
  );
};
