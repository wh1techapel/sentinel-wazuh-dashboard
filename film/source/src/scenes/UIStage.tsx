// S04–S08: rekaman NYATA SENTINEL build 2e59b5f-13 (take terbaru, lihat session-take.marks.json) dengan kamera virtual.
// Tidak ada elemen UI yang ditambahkan. Kursor digambar dari jejak mouse yang sebenarnya (marks.json).
// Koordinat dasar: rekaman 3200×1800 ditampilkan 1920×1080 (basis = px CSS × 1,2).
import React from "react";
import { AbsoluteFill, Freeze, Img, OffthreadVideo, staticFile } from "remotion";
import take from "../generated/session-take.marks.json";
import { FONT_MONO } from "../lib/fonts";
import { CamKey, camAt } from "../lib/motion";
import { C, rgba } from "../lib/palette";

// Konfigurasi take (dibuat tools/make_take.py): offset film↔klip dan DUA potongan edit, masing-masing dengan crossfade
// pendek: (1) blackout peta Overview bawaan aplikasi saat dashboard pertama terpasang, (2) layar intro JAGAD (avatar
// berwajah) + animasi spread. Perekam menggeser jadwalnya sepanjang potongan (1), jadi klik nyata tetap di frame
// TIMELINE.json. Tidak ada UI yang diubah.
type Cut = { name: string; from_clip: number; to_clip: number; film: number };
type Take = {
  clip: string;
  last: string;
  clip_frames: number;
  handoff_clip: number;
  cuts: Cut[];
  mouse: [number, number, number, string][];
  marks: { k: string; frame: number }[];
};
const T = take as unknown as Take;
export const CLIP_OFFSET = 760 - T.handoff_clip; // frame film = frame klip + offset (sebelum potongan pertama)
export const UI_START = 735;
export const CUTS = T.cuts;
export const FILM_CUT = CUTS[CUTS.length - 1].film; // potongan JAGAD
const CSS2BASE = 1.2;
const XFADE = 4; // crossfade potongan (frame)

/** Frame klip untuk frame film. */
export function clipAt(film: number) {
  let clip = film - CLIP_OFFSET;
  for (const c of CUTS) {
    if (film >= c.film) clip = c.to_clip + (film - c.film);
  }
  return clip;
}
/** Frame film untuk frame klip (NaN bila klip itu berada di bagian yang dipotong). */
export function filmAt(clip: number) {
  let removed = 0;
  for (const c of CUTS) {
    if (clip < c.from_clip) return clip + CLIP_OFFSET - removed;
    if (clip < c.to_clip) return NaN;
    removed += c.to_clip - c.from_clip;
  }
  return clip + CLIP_OFFSET - removed;
}
export const markFilm = (k: string) => {
  const m = T.marks.find((x) => x.k === k);
  return m ? filmAt(m.frame) : NaN;
};

type MouseEv = [number, number, number, string];
const MOUSE: MouseEv[] = T.mouse;

function mouseAt(clipF: number) {
  if (MOUSE.length === 0) return { x: 1290 * CSS2BASE, y: 764 * CSS2BASE };
  if (clipF <= MOUSE[0][0]) return { x: MOUSE[0][1] * CSS2BASE, y: MOUSE[0][2] * CSS2BASE };
  let lo = 0;
  let hi = MOUSE.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (MOUSE[mid][0] <= clipF) lo = mid;
    else hi = mid - 1;
  }
  const a = MOUSE[lo];
  const b = MOUSE[Math.min(lo + 1, MOUSE.length - 1)];
  const t = b[0] > a[0] ? Math.min(1, (clipF - a[0]) / (b[0] - a[0])) : 0;
  return { x: (a[1] + (b[1] - a[1]) * t) * CSS2BASE, y: (a[2] + (b[2] - a[2]) * t) * CSS2BASE };
}

const DOWNS = MOUSE.filter((m) => m[3] === "down").map((m) => ({ f: m[0], x: m[1] * CSS2BASE, y: m[2] * CSS2BASE }));

/** Kursor (sprite panah putih bergaris navy) + cincin klik. Koordinat dasar. */
const Cursor: React.FC<{ clipF: number; visible: number }> = ({ clipF, visible }) => {
  if (visible <= 0) return null;
  const p = mouseAt(clipF);
  const pressed = DOWNS.some((d) => clipF >= d.f && clipF < d.f + 3);
  return (
    <>
      {DOWNS.map((d, i) => {
        const t = (clipF - d.f) / 14;
        if (t < 0 || t > 1) return null;
        const r = 10 + 26 * (1 - Math.pow(1 - t, 3));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: d.x - r,
              top: d.y - r,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              border: `2.4px solid ${rgba(C.ice, 0.9 * (1 - t))}`,
            }}
          />
        );
      })}
      <svg
        width={26}
        height={31}
        viewBox="0 0 20 24"
        style={{ position: "absolute", left: p.x - 2.3, top: p.y - 2.3, opacity: visible, transform: `scale(${pressed ? 0.88 : 1})`, transformOrigin: "2px 2px", filter: "drop-shadow(0 1.5px 2px rgba(0,0,0,.45))" }}
      >
        <path d="M2 2 L2 19 L6.5 14.8 L9.6 21.6 L12.4 20.4 L9.4 13.8 L15.6 13.8 Z" fill="#F8FAFC" stroke="#0B1F42" strokeWidth={1.3} strokeLinejoin="round" />
      </svg>
    </>
  );
};

/** Layar UI 1920×1080 tanpa kamera: video rekaman + kursor. Dipakai juga di monitor ruang kerja (S09). */
const ClipFrame: React.FC<{ clipF: number; opacity?: number }> = ({ clipF, opacity = 1 }) => {
  const last = T.clip_frames - 1;
  return clipF <= last ? (
    <Freeze frame={Math.max(0, Math.round(clipF))}>
      <OffthreadVideo src={staticFile(T.clip)} muted style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }} />
    </Freeze>
  ) : (
    <Img src={staticFile(T.last)} style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }} />
  );
};

/** Layar UI 1920×1080 tanpa kamera: video rekaman + kursor. Dipakai juga di jendela highlights (S09). */
export const UIScreen: React.FC<{ frame: number; cursor?: boolean }> = ({ frame, cursor = true }) => {
  const clipF = clipAt(frame);
  const last = T.clip_frames - 1;
  // Crossfade di setiap potongan; kursor memudar hanya di potongan JAGAD (posisinya berbeda di kedua sisi).
  const cut = CUTS.find((c) => frame >= c.film && frame < c.film + XFADE);
  const xf = cut ? (frame - cut.film + 1) / (XFADE + 1) : 1;
  const aroundCut = Math.min(1, Math.abs(frame - FILM_CUT) / 5);
  const cursorVis = Math.min(1, Math.max(0, (clipF - 110) / 8)) * (1 - Math.min(1, Math.max(0, (clipF - (last - 40)) / 20))) * aroundCut;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "#0F2854", overflow: "hidden" }}>
      {cut ? <ClipFrame clipF={cut.from_clip - 1} /> : null}
      <ClipFrame clipF={clipF} opacity={xf} />
      {cursor ? <Cursor clipF={clipF} visible={cursorVis} /> : null}
    </div>
  );
};

/** Potongan rekaman untuk jendela highlights: frame klip langsung (tanpa offset film). */
export const ClipWindow: React.FC<{ clipF: number }> = ({ clipF }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "#0F2854", overflow: "hidden" }}>
    <ClipFrame clipF={clipF} />
  </div>
);

// Kamera UI (frame film). Batas: s ≤ 1,6; pusat dijepit agar tepi rekaman tidak terlihat.
// Keyframe sebelum potongan mengikuti jadwal perekam (klik nyata di frame TIMELINE.json); sesudahnya dihitung dari penanda.
const F_RISK = markFilm("click_risk");
const F_ANS = markFilm("jagad_answer");
const F_TL = markFilm("click_timeline");
export const UI_CAM: CamKey[] = [
  { f: 735, x: 960, y: 391.2, s: 1.54 },
  { f: 760, x: 960, y: 391.2, s: 1.54 },
  { f: 786, x: 956, y: 528, s: 1.55 },
  { f: 846, x: 940, y: 556, s: 1.6 },
  { f: 900, x: 952, y: 596, s: 1.58 },
  { f: 914, x: 955, y: 575, s: 1.5 },
  { f: 952, x: 960, y: 540, s: 1.02 },
  { f: 1004, x: 960, y: 540, s: 1.0 },
  { f: 1058, x: 1010, y: 330, s: 1.3 },
  { f: 1076, x: 1010, y: 340, s: 1.3 },
  { f: 1143, x: 1000, y: 430, s: 1.2 },
  { f: 1186, x: 1015, y: 600, s: 1.45 },
  { f: 1202, x: 1030, y: 606, s: 1.5 },
  { f: 1264, x: 1240, y: 456, s: 1.5 },
  { f: 1306, x: 1240, y: 470, s: 1.5 },
  { f: 1362, x: 1240, y: 700, s: 1.5 },
  { f: 1420, x: 1236, y: 705, s: 1.5 },
  { f: 1488, x: 960, y: 540, s: 1.0 },
  { f: 1500, x: 960, y: 548, s: 1.02 },
  { f: 1546, x: 900, y: 640, s: 1.3 },
  { f: 1600, x: 960, y: 680, s: 1.36 },
  { f: 1690, x: 1100, y: 680, s: 1.36 },
  { f: 1710, x: 1290, y: 728, s: 1.52 },
  { f: FILM_CUT, x: 1320, y: 736, s: 1.6 },
  // Setelah potongan (CAMERA-CHOREOGRAPHY Transisi G): mundur ke s 1,24 yang membingkai panel JAGAD utuh, dari
  // sambutan (dasar y ±140–190) sampai chip (y ±940–990), sehingga panel tidak tampak kosong dan klik Risk Score
  // terlihat. Mundur 32 frame (zoom ≤ 0,36 ln/s, pan puncak 15 px/frame saat belum ada teks untuk dibaca), lalu
  // dorong pelan ke jawaban (y ±300–660) yang muncul di tengah gerak; tahan s 1,6 sampai klik Timeline.
  { f: F_RISK + 16, x: 1150, y: 565, s: 1.24 },
  { f: F_ANS + 29, x: 1320, y: 470, s: 1.6 },
  { f: F_ANS + 40, x: 1320, y: 470, s: 1.6 },
  { f: F_TL - 8, x: 1320, y: 520, s: 1.6 },
  { f: F_TL + 30, x: 1320, y: 650, s: 1.6 },
  { f: 1928, x: 1316, y: 655, s: 1.6 },
  { f: 1962, x: 960, y: 540, s: 1.0, stop: false },
];

export function clampCam(c: { x: number; y: number; s: number }) {
  const hw = 960 / c.s;
  const hh = 540 / c.s;
  return { s: c.s, x: Math.min(1920 - hw, Math.max(hw, c.x)), y: Math.min(1080 - hh, Math.max(hh, c.y)) };
}

export const UIStage: React.FC<{ frame: number }> = ({ frame }) => {
  const cam = clampCam(camAt(frame, UI_CAM));
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#0F2854" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: "0 0",
          transform: `translate(960px, 540px) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)`,
        }}
      >
        <UIScreen frame={frame} />
      </div>
    </AbsoluteFill>
  );
};

/** Label wajib selama UI tampil (FEATURE-AUDIT.md §5). Ruang layar, tidak ikut kamera. */
export const DemoLabel: React.FC<{ opacity: number }> = ({ opacity }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        right: 36,
        bottom: 30,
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
      Tampilan SENTINEL — Data Demonstrasi
    </div>
  );
