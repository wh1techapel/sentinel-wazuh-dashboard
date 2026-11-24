// S2 — Understanding the Threat (7,05–15,3 s) + S3 — A New Learning Environment (15,3–19,2 s).
// UI ASLI workspace siswa "Andi Pratama" (build academy-4249779, data demonstrasi lab), tabel Security alerts disaring IP
// penyerang. Kamera dibangun dari kotak elemen yang dicatat perekam. Narasi → bidikan:
//   "Di balik setiap peringatan"  → baris alert CRITICAL rule 5712 (korelasi brute force)
//   "ada pola yang harus dipahami" → IP yang sama berulang di 8 percobaan login (sorotan pencarian bawaan UI)
//   "bukti yang harus ditelusuri" → klik alert → Log Detail: "Bukti korelasi: 8 baris log" (baris yang sama dengan S1)
//   "dan keputusan yang harus diambil" → gulir ke Triase saya → klik True positive → catatan diketik (teks asli tangkapan)
//   S3 "…sejak bangku sekolah?" → kamera mundur ke layar penuh: SENTINEL for School · Andi Pratama · Siswa · XI TJKT 1.
import React from "react";
import { interpolate } from "remotion";
import { camAt, CamKey } from "../lib/motion";
import { C } from "../lib/palette";
import { clamp, p } from "../v90/common";
import { K } from "./time";
import { S1T } from "./S1Trace";
import {
  Box,
  Cam,
  Cursor,
  FocusRing,
  FullBleed,
  ShotImg,
  World,
  bx,
  coverCam,
  cssBox,
} from "./ui";

// ── Waktu ────────────────────────────────────────────────────────────────────
export const S2T = {
  start: S1T.uiIn0,
  rowRing: K.peringatan - 0.02,
  colRing: K.pola - 0.05,
  click1: K.bukti - 0.16, // klik baris alert → Log Detail
  open0: K.bukti - 0.1,
  open1: K.bukti + 0.18,
  evRing: K.bukti + 0.3,
  scroll0: K.dan - 0.12, // gulir panel ke Triase saya
  scroll1: K.dan + 0.2,
  click2: K.keputusan + 0.3, // klik "True positive"
  type0: K.keputusan + 0.52,
  type1: K.diambil + 0.02,
  saved: K.diambil + 0.06,
  pull0: K.bagaimana - 0.25,
  pull1: K.dimulai + 0.05,
  brand: K.dimulai - 0.05,
  user: K.sekolah - 0.06,
  end: K.satu - 0.2, // S4 mengambil alih layar ini
};
const T = S2T;

// ── Geometri (dunia 1920×1080 = CSS × 1,2) ───────────────────────────────────
const ROW = bx("andi-alerts-ip", "row_corr");
const IPCOL = cssBox(462, 545, 102, 360); // kolom SOURCE IP: 10.99.0.50 berulang (sorotan bawaan pencarian UI)
const EVID = bx("andi-ip-detail-end", "ld_evidence");
const LOGT = bx("andi-ip-detail-end", "ld_log");
const PANEL = bx("andi-ip-detail-new", "detail");
const TP_BTN = bx("andi-ip-detail-tp-empty", "tri_active");
const NOTE = bx("andi-ip-detail-tp-empty", "tri_note");
const BRAND = bx("andi-ip-detail-tp", "brand");
const USER = bx("andi-ip-detail-tp", "user");
const TYPED = { x0: 432.5 * 1.2, x1: 768.4 * 1.2 }; // lebar teks catatan yang benar-benar diketik (piksel tangkapan)
const NOTE_BG = "#0C2145"; // warna latar field catatan (sampel dari screenshot)
const PANEL_BG = "#10254B"; // warna latar panel Log Detail (sampel)
const ROW_E = bx("andi-ip-detail-end", "row_corr"); // baris yang sama setelah panel terbuka (tabel terdorong naik)

const CAM: CamKey[] = [
  { f: T.start, x: 1010, y: ROW.cy, s: 1.5 },
  { f: K.peringatanE + 0.1, x: 1070, y: 705, s: 1.4 },
  { f: K.dipahamiE + 0.05, x: 1010, y: 690, s: 1.3 },
  { f: T.open1 + 0.15, x: 1000, y: 715, s: 1.44 },
  { f: T.scroll0, x: 985, y: 720, s: 1.5 },
  { f: T.click2 - 0.05, x: 935, y: 720, s: 1.62 },
  { f: T.pull0, x: 925, y: 720, s: 1.66 },
  { f: T.pull1, x: 960, y: 540, s: 1.0 },
  { f: T.end + 0.4, x: 942, y: 551, s: 1.03 }, // dorong sangat pelan: layar penuh tidak pernah diam
];
/** Kamera S2/S3 (dunia screenshot workspace Andi). */
export const s2Cam = (t: number): Cam => coverCam(camAt(t, CAM));

// kursor: dari kanan bawah ke deskripsi baris alert, klik; lalu ke tombol True positive, klik
const CUR: { t: number; x: number; y: number }[] = [
  { t: T.click1 - 0.62, x: 1290, y: 960 },
  { t: T.click1, x: 760, y: ROW.cy - 6 },
  { t: T.click1 + 0.25, x: 768, y: ROW.cy - 2 },
  { t: T.click2 - 0.55, x: 980, y: 960 },
  { t: T.click2, x: TP_BTN.cx + 6, y: TP_BTN.cy + 2 },
  { t: T.type0 + 0.4, x: TP_BTN.cx + 40, y: TP_BTN.cy + 46 },
];
const curAt = (t: number) => {
  const seg = t < T.click1 + 0.4 ? CUR.slice(0, 3) : CUR.slice(3);
  const xs = seg.map((c) => c.x);
  const ys = seg.map((c) => c.y);
  const ts = seg.map((c) => c.t);
  const e = {
    ...clamp,
    easing: (u: number) =>
      u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
  };
  return { x: interpolate(t, ts, xs, e), y: interpolate(t, ts, ys, e) };
};

const clipBox = (b: Box) =>
  `inset(${b.y}px ${1920 - b.x - b.w}px ${1080 - b.y - b.h}px ${b.x}px)`;

export const S2Investigate: React.FC<{ t: number }> = ({ t }) => {
  const cam = s2Cam(t);
  const opened = p(t, T.open0, T.open1, "out");
  const sc = p(t, T.scroll0, T.scroll1, "standard"); // gulir panel: bukti → triase
  const typing = p(t, T.type0, T.type1, "linear");
  // satu lapisan aktif + transisi
  const layers: React.ReactNode[] = [];
  const panelOf = (name: string, dy: number, o: number, key: string) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 1920,
        height: 1080,
        clipPath: clipBox(PANEL),
        opacity: o,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          top: dy,
          width: 1920,
          height: 1080,
        }}
      >
        <ShotImg name={name} />
      </div>
    </div>
  );
  if (t < T.open0) layers.push(<ShotImg key="a" name="andi-alerts-ip" />);
  else if (t < T.open1) {
    // klik → Log Detail terbuka dan mendorong tabel naik (baris kedua screenshot bergerak bersama → tanpa bayangan ganda)
    const lift = (ROW_E.y - ROW.y) * opened;
    layers.push(
      <div
        key="a"
        style={{
          position: "absolute",
          left: 0,
          top: lift,
          width: 1920,
          height: 1080,
          opacity: 1 - opened,
        }}
      >
        <ShotImg name="andi-alerts-ip" />
      </div>,
    );
    layers.push(
      <div
        key="e"
        style={{
          position: "absolute",
          left: 0,
          top: lift - (ROW_E.y - ROW.y),
          width: 1920,
          height: 1080,
          opacity: opened,
        }}
      >
        <ShotImg name="andi-ip-detail-end" />
      </div>,
    );
  } else if (t < T.scroll0)
    layers.push(<ShotImg key="e" name="andi-ip-detail-end" />);
  else if (t < T.scroll1) {
    // gulir panel naik ke Triase saya: di luar panel kedua screenshot identik (diperiksa piksel), di dalam panel isi bergeser
    layers.push(<ShotImg key="n" name="andi-ip-detail-new" />);
    layers.push(
      <div
        key="bd"
        style={{
          position: "absolute",
          left: PANEL.x,
          top: PANEL.y,
          width: PANEL.w,
          height: PANEL.h,
          background: PANEL_BG,
        }}
      />,
    );
    layers.push(panelOf("andi-ip-detail-end", 95 * sc, 1 - sc, "pe"));
    layers.push(panelOf("andi-ip-detail-new", -95 * (1 - sc), sc, "pn"));
  } else if (t < T.click2)
    layers.push(<ShotImg key="n" name="andi-ip-detail-new" />);
  else if (t < T.type1) {
    layers.push(<ShotImg key="te" name="andi-ip-detail-tp-empty" />);
    if (t >= T.type0) {
      // field catatan: placeholder hilang saat huruf pertama diketik; teks asli tangkapan terungkap kiri → kanan
      const nb = {
        x: NOTE.x + 6,
        y: NOTE.y + 5,
        w: NOTE.w - 12,
        h: NOTE.h - 10,
      };
      const edge = TYPED.x0 + (TYPED.x1 - TYPED.x0) * typing;
      layers.push(
        <div
          key="bg"
          style={{
            position: "absolute",
            left: nb.x,
            top: nb.y,
            width: nb.w,
            height: nb.h,
            background: NOTE_BG,
          }}
        />,
      );
      layers.push(
        <ShotImg
          key="tp-r"
          name="andi-ip-detail-tp"
          clip={`inset(${nb.y}px ${1920 - edge}px ${1080 - nb.y - nb.h}px ${nb.x}px)`}
        />,
      );
      layers.push(
        <div
          key="caret"
          style={{
            position: "absolute",
            left: edge + 1.5,
            top: NOTE.cy - 10,
            width: 1.6,
            height: 20,
            background: C.t1,
            opacity: 0.85,
          }}
        />,
      );
    }
  } else layers.push(<ShotImg key="tp" name="andi-ip-detail-tp" />);

  const rowRing =
    interpolate(
      t,
      [T.rowRing, T.rowRing + 0.25, K.dipahamiE - 0.6, K.dipahamiE - 0.25],
      [0, 1, 1, 0],
      clamp,
    ) *
    (1 - p(t, K.pola - 0.2, K.pola + 0.1));
  const colRing = interpolate(
    t,
    [T.colRing, T.colRing + 0.3, T.click1 - 0.2, T.click1 + 0.05],
    [0, 1, 1, 0],
    clamp,
  );
  const evRing = interpolate(
    t,
    [T.evRing, T.evRing + 0.3, T.scroll0 - 0.15, T.scroll0 + 0.05],
    [0, 1, 1, 0],
    clamp,
  );
  const brandRing = interpolate(
    t,
    [T.brand, T.brand + 0.3, T.end - 0.5, T.end - 0.2],
    [0, 1, 1, 0],
    clamp,
  );
  const userRing = interpolate(
    t,
    [T.user, T.user + 0.3, T.end - 0.5, T.end - 0.2],
    [0, 1, 1, 0],
    clamp,
  );
  const cur = curAt(t);
  const curO =
    interpolate(
      t,
      [T.click1 - 0.62, T.click1 - 0.45, T.click1 + 0.3, T.click1 + 0.5],
      [0, 1, 1, 0],
      clamp,
    ) +
    interpolate(
      t,
      [T.click2 - 0.55, T.click2 - 0.38, T.type0 + 0.25, T.type0 + 0.5],
      [0, 1, 1, 0],
      clamp,
    );
  return (
    <FullBleed>
      <World cam={cam}>
        {layers}
        <FocusRing b={ROW} o={rowRing} pad={2} r={6} />
        <FocusRing b={IPCOL} o={colRing} pad={4} r={6} color={C.cyan} />
        <FocusRing
          b={{
            ...EVID,
            w: 760 * 1.2,
            y: LOGT.y - 6,
            h: EVID.y + EVID.h - LOGT.y + 6,
            cy: 0,
            cx: 0,
          }}
          o={evRing}
          pad={6}
          r={8}
          color={C.cyan}
        />
        <FocusRing b={BRAND} o={brandRing} pad={7} r={8} />
        <FocusRing b={USER} o={userRing} pad={4} r={10} />
        <Cursor
          x={cur.x}
          y={cur.y}
          o={Math.min(1, curO)}
          t={t}
          clickT={t < T.click1 + 0.6 ? T.click1 : T.click2}
        />
      </World>
    </FullBleed>
  );
};
