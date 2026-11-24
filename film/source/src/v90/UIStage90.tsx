// S05–S08: rekaman NYATA SENTINEL build 2e59b5f-13 (take 9: 4096×2304, 60 fps, jadwal = VO) dengan kamera virtual.
// Semua waktu dalam DETIK film. Tidak ada elemen UI yang ditambahkan; kursor digambar dari jejak mouse nyata (take9.json).
// Kamera dibangun dari kotak elemen yang dicatat perekam pada saat penanda, jadi bidikan tepat pada elemen yang dibahas narasi.
import React from "react";
import { AbsoluteFill, Freeze, OffthreadVideo, staticFile, useVideoConfig } from "remotion";
import take from "./generated/take9.json";
import { CamKey, camAt } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { SWEEP, LOGO_W } from "./S4Reveal";

type Box = { x: number; y: number; w: number; h: number };
type Mark = { k: string; s: number; film: number | null; [key: string]: unknown };
type Cut = { name: string; from_s: number; to_s: number };
type Take = { clip: string; fps: number; clip_seconds: number; film_handoff: number; handoff_s: number; cuts: Cut[]; marks: Mark[]; mouse: [number, number, number, string][] };
const T9 = take as unknown as Take;

const markOf = (k: string) => T9.marks.find((m) => m.k === k);
/** Waktu film sebuah penanda (detik). */
export const mf = (k: string, fallback = NaN) => markOf(k)?.film ?? fallback;
const isBox = (v: unknown): v is Box =>
  typeof v === "object" && v !== null && ["x", "y", "w", "h"].every((q) => Number.isFinite((v as Record<string, unknown>)[q]));
/** Kotak elemen (koordinat dasar 1920×1080) yang dicatat pada penanda; null bila tidak ada atau bukan kotak. */
const mb = (k: string, name: string): Box | null => {
  const v = markOf(k)?.[name];
  return isBox(v) ? v : null;
};

/** Detik klip untuk detik film. */
export function clipAt(t: number) {
  let s = T9.handoff_s + (t - T9.film_handoff);
  for (const c of T9.cuts) if (s >= c.from_s) s += c.to_s - c.from_s;
  return s;
}
/** Waktu film setiap potongan (titik sambung). */
const CUT_FILM = T9.cuts.map((c) => {
  let rem = 0;
  for (const d of T9.cuts) if (d.from_s < c.from_s) rem += d.to_s - d.from_s;
  return T9.film_handoff + (c.from_s - T9.handoff_s) - rem;
});
const JAGAD_CUT = CUT_FILM[1];
const XFADE = [0.25, 0.07]; // potongan 1: larut lembut "Akses diberikan" → dashboard; potongan 2 (JAGAD): di puncak dorongan

// ── kursor ──────────────────────────────────────────────────────────────────
const MOUSE = T9.mouse.filter((m) => m[3] !== "key");
const DOWNS = MOUSE.filter((m) => m[3] === "down");
function mouseAt(s: number) {
  if (MOUSE.length === 0) return { x: 1548, y: 924 };
  if (s <= MOUSE[0][0]) return { x: MOUSE[0][1], y: MOUSE[0][2] };
  let lo = 0;
  let hi = MOUSE.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (MOUSE[mid][0] <= s) lo = mid;
    else hi = mid - 1;
  }
  const a = MOUSE[lo];
  const b = MOUSE[Math.min(lo + 1, MOUSE.length - 1)];
  const u = b[0] > a[0] ? Math.min(1, (s - a[0]) / (b[0] - a[0])) : 0;
  return { x: a[1] + (b[1] - a[1]) * u, y: a[2] + (b[2] - a[2]) * u };
}

const Cursor: React.FC<{ s: number; visible: number }> = ({ s, visible }) => {
  if (visible <= 0) return null;
  const p = mouseAt(s);
  const pressed = DOWNS.some((d) => s >= d[0] && s < d[0] + 0.07);
  return (
    <>
      {DOWNS.map((d, i) => {
        const u = (s - d[0]) / 0.42;
        if (u < 0 || u > 1) return null;
        const r = 10 + 26 * (1 - Math.pow(1 - u, 3));
        return (
          <div
            key={i}
            style={{ position: "absolute", left: d[1] - r, top: d[2] - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `2.4px solid ${rgba(C.ice, 0.9 * (1 - u))}` }}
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

/** Satu frame rekaman pada detik klip s. */
const ClipFrame: React.FC<{ s: number; opacity?: number }> = ({ s, opacity = 1 }) => {
  const { fps } = useVideoConfig();
  const f = Math.max(0, Math.min(Math.round(s * fps), Math.floor(T9.clip_seconds * fps) - 1));
  return (
    <Freeze frame={f}>
      <OffthreadVideo src={staticFile(T9.clip)} muted style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity }} />
    </Freeze>
  );
};

/** Layar UI 1920×1080 tanpa kamera (rekaman + kursor), pada detik film t. */
export const UIScreen90: React.FC<{ t: number; cursor?: boolean }> = ({ t, cursor = true }) => {
  const s = clipAt(t);
  const ci = CUT_FILM.findIndex((cf, i) => t >= cf && t < cf + XFADE[i]);
  const xf = ci >= 0 ? (t - CUT_FILM[ci]) / XFADE[ci] : 1;
  const formReady = markOf("login_form_ready")?.s ?? T9.handoff_s;
  const nearJagad = Math.min(1, Math.abs(t - JAGAD_CUT) / 0.09);
  const vis = Math.min(1, Math.max(0, (s - formReady + 0.1) / 0.15)) * nearJagad * Math.min(1, Math.max(0, (T9.clip_seconds - 0.3 - s) / 0.3));
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "#0F2854", overflow: "hidden" }}>
      {ci >= 0 ? <ClipFrame s={T9.cuts[ci].from_s - 1 / 60} /> : null}
      <ClipFrame s={s} opacity={xf} />
      {cursor ? <Cursor s={s} visible={vis} /> : null}
    </div>
  );
};

/** Potongan rekaman langsung pada detik klip (untuk jendela highlight S09). */
export const ClipWindow90: React.FC<{ s: number }> = ({ s }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: "#0F2854", overflow: "hidden" }}>
    <ClipFrame s={s} />
  </div>
);

// ── kamera ──────────────────────────────────────────────────────────────────
const S_MAX = 1.6;
/** Bidik kotak: pusat kotak, zoom sebesar mungkin (≤ sMax) dengan margin pad (dasar). */
function aim(b: Box | null, pad = 90, sMax = S_MAX, dx = 0, dy = 0): { x: number; y: number; s: number } {
  if (!b) return { x: 960, y: 540, s: 1 };
  const s = Math.max(1, Math.min(sMax, 1920 / (b.w + 2 * pad), 1080 / (b.h + 2 * pad)));
  return { x: b.x + b.w / 2 + dx, y: b.y + b.h / 2 + dy, s };
}
const union = (...bs: (Box | null)[]): Box | null => {
  const v = bs.filter(Boolean) as Box[];
  if (!v.length) return null;
  const x0 = Math.min(...v.map((b) => b.x));
  const y0 = Math.min(...v.map((b) => b.y));
  const x1 = Math.max(...v.map((b) => b.x + b.w));
  const y1 = Math.max(...v.map((b) => b.y + b.h));
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
};
const key = (f: number, c: { x: number; y: number; s: number }, stop?: boolean): CamKey => ({ f, x: c.x, y: c.y, s: c.s, stop });
const FULL = { x: 960, y: 540, s: 1.0 };

// Kalibrasi Transisi T5: wordmark intro login (rekaman) tepat di bawah wordmark film (lebar LOGO_W, pusat 960,540).
const intro = mb("login_handoff", "intro_logo");
const CALIB = intro ? { x: intro.x + intro.w / 2, y: intro.y + intro.h / 2, s: LOGO_W / intro.w } : { x: 960, y: 391.2, s: 1.54 };

function buildCam(): CamKey[] {
  const K: CamKey[] = [];
  const add = (f: number, c: { x: number; y: number; s: number }, stop?: boolean) => {
    if ([f, c.x, c.y, c.s].every(Number.isFinite)) K.push(key(f, c, stop)); // keyframe tak-hingga/NaN ditolak (merusak spline)
  };
  const card = mb("login_form_ready", "card");
  const user = mb("login_form_ready", "user");
  const pwd = mb("login_form_ready", "pwd");
  const submit = mb("login_form_ready", "submit");
  const handoff = T9.film_handoff;
  // Login: tahan kalibrasi selama sapuan, ikuti wordmark terbang ke kartu, dekati field, dorong ke Masuk, mundur ke dashboard.
  add(SWEEP.t0 - 0.2, CALIB);
  add(handoff, CALIB);
  add(handoff + 0.75, aim(card, 70, 1.5));
  add(mf("type_user"), aim(union(user, pwd), 150, 1.6));
  add(mf("type_password") + 0.6, aim(union(pwd, submit), 140, 1.6));
  add(mf("click_masuk") - 0.25, aim(submit, 150, 1.6));
  add(mf("click_masuk") + 0.05, aim(submit, 160, 1.6), true);
  add(mf("login_success") + 0.35, aim(card, 60, 1.45));
  // Dashboard muncul (larut 0,25 s) → kamera terus bergerak: geser pelan ke arah KPI tanpa berhenti di tampilan penuh
  // (dulu zoom berbalik di 1,0 → kecepatan nol ±1,5 s, terdeteksi sebagai diam).
  // Dashboard muncul lewat larut 0,25 s pada potongan 1 (penanda dashboard_* berada DI DALAM potongan, jadi waktunya diambil
  // dari titik potong). Titik balik zoom jatuh di dalam larut; sesudahnya kamera terus mendorong pelan ke baris KPI.
  const reveal = CUT_FILM[0];
  add(reveal + 0.1, { x: 968, y: 532, s: 1.02 });
  // Overview: KPI → kondisi sistem (LIVE + diperbarui) → gulir ke peta/IP → baris IP.
  const kpis = union(mb("dashboard_data", "kpi0"), mb("dashboard_data", "kpi5"));
  const kpiAim = aim(kpis, 70, 1.4);
  add(mf("hover_total") - 0.55, { x: (968 + kpiAim.x) / 2, y: (532 + kpiAim.y) / 2, s: Math.sqrt(1.02 * kpiAim.s) });
  add(mf("hover_critical") + 0.2, aim(kpis, 70, 1.4, 20, 4));
  const status = union(mb("hover_live", "live"), mb("hover_live", "updated"));
  add(mf("hover_live") - 0.05, aim(status, 260, 1.55));
  add(mf("hover_live") + 0.55, aim(status, 260, 1.6, -8, 6)); // dorongan pelan agar tidak diam
  add(mf("scroll_start") + 0.35, { x: 980, y: 560, s: 1.08 });
  add(mf("scroll_end") + 0.15, aim(union(mb("scroll_end", "country"), mb("scroll_end", "ipcard")), 80, 1.3));
  add(mf("hover_ip") - 0.15, aim(mb("hover_ip", "iprow"), 260, 1.5));
  add(mf("click_ip") + 0.05, aim(mb("hover_ip", "iprow"), 260, 1.5, 30, 0));
  // Penyerang: lanjut searah klik ke panel detail → aktivitas → event terbaru → satu event → konteks (MITRE/agent) → mundur.
  const det = mb("attackers_page", "detail");
  add(mf("attackers_page") + 0.55, det ? aim({ x: det.x, y: det.y, w: det.w, h: Math.min(det.h, 420) }, 60, 1.5) : FULL);
  add(mf("hover_activity") - 0.1, aim(mb("hover_activity", "activity"), 90, 1.55));
  add(mf("hover_activity") + 0.9, aim(mb("hover_activity", "activity"), 90, 1.55, 0, 6));
  add(mf("hover_feed") - 0.05, aim(mb("hover_feed", "feed"), 70, 1.5));
  add(mf("hover_event") + 0.05, aim(mb("hover_event", "event"), 230, 1.58));
  add(mf("scroll_detail") + 0.2, aim(mb("hover_event", "event"), 260, 1.5, 0, 40));
  add(mf("scroll_detail_end") + 0.15, aim(union(mb("scroll_detail_end", "mitre"), mb("scroll_detail_end", "target")), 70, 1.45));
  add(mf("click_all_alerts") - 0.95, aim(union(mb("scroll_detail_end", "mitre"), mb("scroll_detail_end", "target")), 70, 1.45, 0, 10));
  add(mf("click_all_alerts") - 0.05, { x: 1010, y: 560, s: 1.06 });
  add(mf("alerts_page") + 0.5, FULL);
  // Security alerts: kotak cari (ketik "brute", saran, sorotan) → tabel tersaring → baris critical → Log Detail → tombol JAGAD.
  const search = mb("alerts_page", "search");
  const searchArea = search ? { x: search.x - 40, y: search.y - 20, w: search.w + 80, h: search.h + 300 } : null;
  add(mf("click_search") - 0.45, aim(searchArea, 60, 1.45));
  add(mf("search_enter") + 0.05, aim(searchArea, 60, 1.45, 0, 10));
  const rows = mb("hover_rows", "rows");
  add(mf("hover_rows") + 0.2, rows ? aim({ x: rows.x, y: rows.y, w: rows.w, h: Math.min(rows.h, 380) }, 60, 1.35) : FULL);
  const rowBox = mb("click_row", "row") ?? (rows ? { x: rows.x, y: rows.y, w: rows.w, h: 72 } : null); // baris critical = baris pertama hasil cari
  add(mf("click_row") - 0.05, aim(rowBox, 40, 1.45)); // sedikit lebih dekat dari bidikan tabel: kamera tetap bergerak
  const body = mb("detail_open", "body");
  add(mf("detail_read") + 0.1, body ? aim({ x: body.x, y: body.y, w: body.w * 0.9, h: Math.min(body.h, 420) }, 60, 1.42) : FULL);
  add(mf("hover_jagad_btn") - 0.35, aim(union(body, mb("hover_jagad_btn", "jagad_btn")), 40, 1.3));
  add(JAGAD_CUT - 0.02, aim(mb("hover_jagad_btn", "jagad_btn"), 200, 1.6));
  // JAGAD: setelah potongan mundur hingga panel utuh → dorong ke Risk Score + dasar perhitungan → chip Rekomendasi → daftar.
  const panel = mb("panel_visible", "panel");
  add(JAGAD_CUT + 0.55, aim(panel, 40, 1.4));
  add(mf("click_risk") + 0.1, { x: 1680, y: 560, s: 1.06 }); // dorongan pelan ke panel JAGAD sebelum jawaban
  const riskArea = union(mb("jagad_answer", "card"), mb("jagad_answer", "msg"));
  add(mf("jagad_answer") + 0.75, aim(riskArea, 60, 1.6));
  add(mf("before_reko") - 0.2, aim(riskArea, 60, 1.6, 0, 40));
  add(mf("click_reko") + 0.05, aim(union(mb("before_reko", "chip_reko"), riskArea), 60, 1.45));
  const recs = union(mb("reko_answer", "recs"), mb("reko_answer", "card"));
  // tepi atas bingkai tepat di atas judul kartu REKOMENDASI (kalimat pengantar aplikasi tidak terpotong di tepi)
  add(mf("reko_answer") + 0.8, aim(recs, 60, 1.55, 0, 56));
  add(mf("end", 83.4), aim(recs, 60, 1.55, 0, 62));
  K.sort((a, b) => a.f - b.f);
  // buang keyframe yang terlalu rapat (< 0,25 s) agar spline tidak tersentak
  const out: CamKey[] = [];
  for (const k of K) if (!out.length || k.f - out[out.length - 1].f >= 0.25) out.push(k);
  return out;
}
export const UI_CAM90 = buildCam();

export function clampCam(c: { x: number; y: number; s: number }) {
  const hw = 960 / c.s;
  const hh = 540 / c.s;
  return { s: c.s, x: Math.min(1920 - hw, Math.max(hw, c.x)), y: Math.min(1080 - hh, Math.max(hh, c.y)) };
}
export const uiCam = (t: number) => clampCam(camAt(t, UI_CAM90));

export const UIStage90: React.FC<{ t: number }> = ({ t }) => {
  const cam = uiCam(t);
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
        <UIScreen90 t={t} />
      </div>
    </AbsoluteFill>
  );
};
