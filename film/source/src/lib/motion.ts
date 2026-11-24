// Gerak kamera dan kurva easing (CAMERA-CHOREOGRAPHY.md §1–2).
// - Zoom dianimasikan di ruang logaritma.
// - Lintasan berantai memakai spline kubik Hermite dengan tangen monoton (Fritsch–Carlson), jadi kecepatan
//   kontinu di keyframe tengah dan tidak ada overshoot yang tidak diminta. Keyframe `stop` memaksa kecepatan 0.
import { Easing, interpolate } from "remotion";

const BREATH = Easing.bezier(0.25, 0, 0.35, 1);

export const EASE = {
  // drift: dorongan tahan-logo yang tetap bergerak sampai akhir (60% linear + 40% breath), supaya tahan logo tidak
  // terbaca sebagai frame beku (QA CP-R05: freezedetect f673–730 dan f2210–2250 dengan breath murni).
  drift: (t: number) => 0.6 * t + 0.4 * BREATH(t),
  standard: Easing.bezier(0.45, 0, 0.55, 1),
  glide: Easing.bezier(0.33, 0, 0.15, 1),
  depart: Easing.bezier(0.55, 0, 0.85, 0.35),
  arrive: Easing.bezier(0.1, 0.45, 0.2, 1),
  breath: BREATH,
  inQuick: Easing.bezier(0.7, 0, 0.84, 0),
  out: Easing.bezier(0.16, 1, 0.3, 1),
  linear: (t: number) => t,
} as const;

export type EaseName = keyof typeof EASE;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** interpolate() dengan clamp dan easing bernama. */
export const tween = (frame: number, f0: number, f1: number, v0: number, v1: number, ease: EaseName = "standard") =>
  interpolate(frame, [f0, f1], [v0, v1], { ...clamp, easing: EASE[ease] });

/** Progres 0..1 dengan easing. */
export const prog = (frame: number, f0: number, f1: number, ease: EaseName = "standard") => tween(frame, f0, f1, 0, 1, ease);

export type Key = { f: number; v: number; stop?: boolean };

/** Spline Hermite monoton atas keyframe (frame, nilai). Di luar rentang: nilai ujung. */
export function spline(frame: number, keys: Key[]): number {
  if (keys.length === 0) return 0;
  if (keys.length === 1 || frame <= keys[0].f) return keys[0].v;
  const last = keys[keys.length - 1];
  if (frame >= last.f) return last.v;
  const n = keys.length;
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) d.push((keys[i + 1].v - keys[i].v) / (keys[i + 1].f - keys[i].f));
  const m: number[] = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (keys[i].stop || d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const h0 = keys[i].f - keys[i - 1].f;
      const h1 = keys[i + 1].f - keys[i].f;
      const w0 = 2 * h1 + h0;
      const w1 = h1 + 2 * h0;
      m[i] = (w0 + w1) / (w0 / d[i - 1] + w1 / d[i]); // rata-rata harmonik berbobot (monoton)
    }
  }
  // Ujung berhenti halus (ease-in / ease-out), kecuali keyframe ujung bukan `stop` dan ingin kecepatan sekan.
  m[0] = keys[0].stop === false ? d[0] : 0;
  m[n - 1] = last.stop === false ? d[n - 2] : 0;
  let i = 0;
  while (i < n - 2 && frame > keys[i + 1].f) i++;
  const k0 = keys[i];
  const k1 = keys[i + 1];
  const h = k1.f - k0.f;
  const t = (frame - k0.f) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * k0.v + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * k1.v + (t3 - t2) * h * m[i + 1]
  );
}

export type CamKey = { f: number; x: number; y: number; s: number; stop?: boolean };
export type Cam = { x: number; y: number; s: number };

/** Kamera 2D: (x, y) titik dunia di pusat frame, s zoom. Zoom diinterpolasi sebagai ln s. */
export function camAt(frame: number, keys: CamKey[]): Cam {
  const k = (sel: (c: CamKey) => number): Key[] => keys.map((c) => ({ f: c.f, v: sel(c), stop: c.stop }));
  return {
    x: spline(frame, k((c) => c.x)),
    y: spline(frame, k((c) => c.y)),
    s: Math.exp(spline(frame, k((c) => Math.log(c.s)))),
  };
}

/** Transform CSS untuk lapisan dunia berukuran W×H agar titik (cam.x, cam.y) berada di pusat frame 1920×1080. */
export const camTransform = (cam: Cam, fw = 1920, fh = 1080) =>
  `translate(${fw / 2}px, ${fh / 2}px) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)`;

/** Kecepatan layar (px/frame) titik pusat dan laju ln s per frame, untuk QA dan motion blur selektif. */
export function camSpeed(frame: number, keys: CamKey[]) {
  const a = camAt(frame - 0.5, keys);
  const b = camAt(frame + 0.5, keys);
  const pan = Math.hypot((b.x - a.x) * b.s, (b.y - a.y) * b.s);
  const zoom = Math.abs(Math.log(b.s) - Math.log(a.s));
  return { pan, zoom, edge: pan + zoom * 1100 }; // perkiraan kecepatan piksel di tepi frame
}

/** Noise halus deterministik (jumlah sinus) untuk napas kamera dan gerak ambien. */
export const drift = (frame: number, seed: number, amp = 1, period = 140) =>
  amp *
  (0.6 * Math.sin((frame / period) * Math.PI * 2 + seed * 1.7) +
    0.3 * Math.sin((frame / (period * 0.53)) * Math.PI * 2 + seed * 3.1) +
    0.1 * Math.sin((frame / (period * 0.29)) * Math.PI * 2 + seed * 5.3));
