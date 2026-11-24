// S4 — Personal SOC Workspace (19,2–25,1 s). Layar Andi mengecil menjadi satu dari EMPAT workspace siswa (screenshot asli
// tiap akun, alert yang sama: korelasi brute force 5712). "SOC": satu garis cahaya melintasi baris alert yang sama di
// keempat workspace = satu lingkungan SOC bersama. "Setiap siswa": tiap jendela memperbesar panel Triase saya-nya menjadi
// strip yang terbaca → alert sama, keputusan berbeda (True positive · Diselidiki · Dieskalasi · False positive).
// "sendiri": teks UI asli "Status ini milik Anda saja; siswa lain menilai alert yang sama secara mandiri." disorot.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_UI } from "../lib/fonts";
import { C } from "../lib/palette";
import { Vignette } from "../components/Grade";
import { LightLine, clamp, p } from "../v90/common";
import { K } from "./time";
import { S2T, s2Cam } from "./S2Investigate";
import { Cam, FocusRing, ShotImg, UIWindow, bx, cssBox } from "./ui";

export const S4T = {
  start: S2T.end,
  shrink1: S2T.end + 0.85,
  soc: K.soc - 0.04,
  morph0: K.setiap2 - 0.05,
  morph1: K.setiap2 + 0.85,
  active: K.siswa + 0.1,
  help: K.sendiri - 0.1,
  out0: K.belajar - 0.34, // sapuan cahaya ke S5 (S4 tetap utuh di bawahnya sampai tertutup)
  out1: K.belajar + 0.26,
};
const T = S4T;

type WS = { shot: string; name: string; status: string };
export const WORKSPACES: WS[] = [
  { shot: "andi-ip-detail-tp", name: "Andi Pratama", status: "True positive" },
  { shot: "bunga-ip-detail", name: "Bunga Lestari", status: "Diselidiki" },
  { shot: "citra-ip-detail", name: "Citra Maharani", status: "Dieskalasi" },
  { shot: "dimas-ip-detail", name: "Dimas Saputra", status: "False positive" },
];

// grid 2×2
const GW = 760;
const GH = (GW * 9) / 16;
const GX = [176, 984];
const GY = [46, 46 + GH + 92];
const gridRect = (i: number) => ({
  x: GX[i % 2],
  y: GY[Math.floor(i / 2)],
  w: GW,
  h: GH,
});
const FULL: Cam = { x: 960, y: 540, s: 1 };
// strip 2×2: potongan panel Triase saya (tombol status, catatan, teks bantuan); tiap jendela berubah di kuadrannya sendiri
const CROP = cssBox(408, 688, 556, 112);
const SW = 800; // margin kiri 130 px: tetap ≥ 96 px (title-safe) walau panggung didorong 3 %
const SS = SW / CROP.w;
const SH = CROP.h * SS;
const LABH = 44;
const SCOL = [(1920 - 2 * SW - 60) / 2, (1920 - 2 * SW - 60) / 2 + SW + 60];
const SBLOCK = LABH + SH;
const STOP = (1080 - (2 * SBLOCK + 64)) / 2;
const SROW = [STOP + LABH, STOP + SBLOCK + 64 + LABH];
const stripRect = (i: number) => ({
  x: SCOL[i % 2],
  y: SROW[Math.floor(i / 2)],
  w: SW,
  h: SH,
});
const ROWY = bx("andi-ip-detail-tp", "row_corr").cy;
const HELP = bx("andi-ip-detail-tp", "tri_help");

const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const logLerp = (a: number, b: number, u: number) =>
  Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * u);

export const S4Workspaces: React.FC<{ t: number }> = ({ t }) => {
  // 0: layar penuh (kamera S3 terakhir) → sel grid kiri atas
  const sh = p(t, T.start, T.shrink1, "standard");
  const lineW = interpolate(t, [T.soc, T.soc + 0.45], [0, 1700], {
    ...clamp,
    easing: (u) => 1 - Math.pow(1 - u, 3),
  });
  const lineO = interpolate(
    t,
    [T.soc, T.soc + 0.12, K.socE + 0.15, K.socE + 0.55],
    [0, 1, 1, 0],
    clamp,
  );
  const wins: React.ReactNode[] = [];
  const labels: React.ReactNode[] = [];
  WORKSPACES.forEach((w, i) => {
    const g = gridRect(i);
    const enter =
      i === 0
        ? 1
        : p(t, T.start + 0.3 + i * 0.13, T.start + 0.7 + i * 0.13, "out");
    if (enter <= 0) return;
    const m = p(t, T.morph0 + i * 0.07, T.morph1 + i * 0.07, "standard");
    const st = stripRect(i);
    let r = {
      x: lerp(g.x, st.x, m),
      y: lerp(g.y, st.y, m),
      w: lerp(g.w, st.w, m),
      h: lerp(g.h, st.h, m),
    };
    const gridCam: Cam = { x: 960, y: 540, s: r.w / 1920 };
    const stripCam: Cam = { x: CROP.cx, y: CROP.cy, s: SS };
    let cam: Cam = {
      x: lerp(gridCam.x, stripCam.x, m),
      y: lerp(gridCam.y, stripCam.y, m),
      s: logLerp(GW / 1920, SS, m),
    };
    if (i === 0 && sh < 1) {
      // dari layar penuh: kamera S3 → tampilan utuh di dalam jendela yang mengecil
      const c0 = s2Cam(Math.min(t, T.start + 0.02));
      r = {
        x: lerp(0, g.x, sh),
        y: lerp(0, g.y, sh),
        w: lerp(1920, g.w, sh),
        h: lerp(1080, g.h, sh),
      };
      const k = r.w / 1920;
      cam = {
        x: lerp(c0.x, FULL.x, sh),
        y: lerp(c0.y, FULL.y, sh),
        s: logLerp(c0.s, 1, sh) * k,
      };
    }
    const act = bx(w.shot, "tri_active");
    const actO = interpolate(
      t,
      [
        T.active + i * 0.12,
        T.active + i * 0.12 + 0.2,
        T.out0 - 0.1,
        T.out0 + 0.1,
      ],
      [0, 1, 1, 0],
      clamp,
    );
    const helpO = interpolate(
      t,
      [T.help + i * 0.05, T.help + i * 0.05 + 0.25, T.out0 - 0.1, T.out0 + 0.1],
      [0, 1, 1, 0],
      clamp,
    );
    const dy = i === 0 ? 0 : 22 * (1 - enter);
    const keep = 1;
    wins.push(
      <div
        key={w.shot}
        style={{ opacity: enter * keep, transform: `translateY(${dy}px)` }}
      >
        <UIWindow
          x={r.x}
          y={r.y}
          w={r.w}
          h={r.h}
          cam={cam}
          radius={interpolate(sh, [0, 1], [0, 14]) * (1 - 0.3 * m)}
          border={i === 0 ? sh : 1}
          shadow={i === 0 ? sh : 1}
        >
          <ShotImg name={w.shot} />
          <FocusRing b={act} o={actO} pad={3} r={7} w={2.2} />
          <FocusRing
            b={{ ...HELP, w: HELP.w * 0.83 }}
            o={helpO}
            pad={4}
            r={5}
            w={1.6}
            color={C.cyan}
          />
        </UIWindow>
      </div>,
    );
    // label: nama di bawah jendela grid → kolom kiri strip
    const gl =
      p(t, T.start + 0.55 + i * 0.13, T.start + 0.9 + i * 0.13) *
      (1 - p(t, T.morph0 - 0.05, T.morph0 + 0.25));
    const sl = p(t, T.morph1 - 0.25 + i * 0.07, T.morph1 + 0.1 + i * 0.07);
    if (gl > 0)
      labels.push(
        <div
          key={`g${i}`}
          style={{
            position: "absolute",
            left: g.x + 2,
            top: g.y + GH + 12,
            fontFamily: FONT_UI,
            fontWeight: 600,
            fontSize: 22,
            color: C.t2,
            opacity: gl,
            letterSpacing: 0.2,
          }}
        >
          {w.name}
        </div>,
      );
    if (sl > 0)
      labels.push(
        <div
          key={`s${i}`}
          style={{
            position: "absolute",
            left: st.x + 2,
            top: st.y - LABH,
            height: LABH - 10,
            display: "flex",
            alignItems: "baseline",
            gap: 14,
            opacity: sl,
            whiteSpace: "nowrap",
          }}
        >
          <span
            style={{
              fontFamily: FONT_UI,
              fontWeight: 600,
              fontSize: 26,
              color: C.t1,
            }}
          >
            {w.name}
          </span>
          <span
            style={{
              fontFamily: FONT_UI,
              fontWeight: 500,
              fontSize: 17,
              color: C.t3,
            }}
          >
            Siswa · XI TJKT 1
          </span>
        </div>,
      );
  });
  // garis "satu lingkungan SOC": melintasi baris alert yang sama di dua baris grid
  const rowScreen = (gy: number) => gy + GH / 2 + (ROWY - 540) * (GW / 1920);
  const stageO = p(t, T.start, T.shrink1);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#071226" }}>
      <AbsoluteFill style={{ opacity: stageO }}>
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          <defs>
            <pattern
              id="s4grid"
              width="48"
              height="48"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M48 0 L0 0 0 48"
                fill="none"
                stroke={C.accent}
                strokeWidth="1"
                opacity="0.06"
              />
            </pattern>
          </defs>
          <rect width={1920} height={1080} fill="url(#s4grid)" />
        </svg>
        <Vignette strength={0.45} />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          transformOrigin: "960px 540px",
          transform: `scale(${1 + 0.03 * p(t, T.shrink1 - 0.2, T.out1, "linear")})`,
        }}
      >
        {wins}
        {labels}
        {lineO > 0 ? (
          <>
            <LightLine
              cx={960}
              cy={rowScreen(GY[0])}
              w={lineW}
              o={lineO * (1 - p(t, T.morph0, T.morph0 + 0.2))}
              thick={2}
            />
            <LightLine
              cx={960}
              cy={rowScreen(GY[1])}
              w={lineW}
              o={lineO * (1 - p(t, T.morph0, T.morph0 + 0.2))}
              thick={2}
            />
          </>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
