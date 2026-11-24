// S01 — Cyber Threat (product-first): tiga kartu editorial orisinal (FACT-CHECK.md §4) dengan match cut tipografis,
// lalu Transisi B: dorong-tembus judul kartu 3 ke aliran aktivitas di bidang yang lebih dalam.
// Tanpa logo bank/media, tanpa footage, tanpa manusia. Satu kamera kontinu (push-in pelan) untuk seluruh montase.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { MAP_W, MapIndonesia } from "../art/MapIndonesia";
import { FONT_DISPLAY, FONT_MONO, FONT_UI } from "../lib/fonts";
import { prog, tween } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";
import { streamCam } from "./ActivityStream";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const A1 = 108; // match cut tanggal
export const A2 = 198; // match cut "miliar"

/** Perbesaran bidang kartu (D = 1) dari kamera aliran (D = 4) agar parallax konsisten (CAMERA-CHOREOGRAPHY §1.3). */
export function cardMag(f: number) {
  const Ms = streamCam(f).s;
  const T = 4 * (1 - 1 / Ms);
  return 1 / Math.max(0.02, 1 - T);
}

// ── Kicker tanggal dengan putaran split-flap ─────────────────────────────────
const GLYPHS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·";
function flap(from: string, to: string, frame: number, f0: number) {
  const n = Math.max(from.length, to.length);
  let out = "";
  for (let i = 0; i < n; i++) {
    const start = f0 + i * 0.45;
    const a = from[i] ?? " ";
    const b = to[i] ?? " ";
    if (frame < start) out += a;
    else if (frame >= start + 4 || a === b) out += b;
    else out += GLYPHS[Math.floor((frame * 7 + i * 13) % GLYPHS.length)];
  }
  return out.replace(/\s+$/, "");
}

const Kicker: React.FC<{ frame: number }> = ({ frame }) => {
  let date: string;
  if (frame < A1) date = "8 MEI 2023".slice(0, Math.max(0, Math.floor((frame - 4) * 1.2)));
  else if (frame < A2) date = flap("8 MEI 2023", "22 FEBRUARI 2026", frame, A1);
  else date = flap("22 FEBRUARI 2026", "DATA BSSN · 2025", frame, A2);
  const labels = ["INSIDEN SIBER · PERBANKAN", "KEJAHATAN SIBER · PERBANKAN", "ANOMALI TRAFIK INTERNET"];
  const li = frame < A1 + 6 ? 0 : frame < A2 + 6 ? 1 : 2;
  const lo = interpolate(frame, [A1, A1 + 6, A1 + 12, A2, A2 + 6, A2 + 12], [1, 0, 1, 1, 0, 1], clamp) * prog(frame, 12, 26);
  return (
    <div style={{ position: "absolute", left: 140, top: 238 }}>
      <div style={{ fontFamily: FONT_MONO, fontWeight: 700, fontSize: 30, letterSpacing: 6, color: C.ice, whiteSpace: "pre" }}>{date}</div>
      <div style={{ marginTop: 10, fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.t3, opacity: lo }}>{labels[li]}</div>
    </div>
  );
};

// ── Judul per kartu: baris masuk dari bawah (mask), keluar ke atas ─────────────
const HeadlineSet: React.FC<{ frame: number; lines: string[]; fIn: number; fOut?: number; top?: number; size?: number }> = ({ frame, lines, fIn, fOut, top = 350, size = 82 }) => (
  <div style={{ position: "absolute", left: 140, top, width: 880 }}>
    {lines.map((l, i) => {
      const pin = prog(frame, fIn + i * 4, fIn + i * 4 + 16, "out");
      const pout = fOut === undefined ? 0 : prog(frame, fOut + i * 2, fOut + i * 2 + 8, "inQuick");
      if (pout >= 1) return null;
      return (
        <div key={i} style={{ overflow: "hidden", height: size * 1.06 }}>
          <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontStretch: "78%", fontSize: size, lineHeight: 1.0, color: C.white, transform: `translateY(${((1 - pin) - pout) * size * 1.05}px)` }}>{l}</div>
        </div>
      );
    })}
  </div>
);

const Credit: React.FC<{ frame: number }> = ({ frame }) => {
  const texts = [
    "Sumber: Laporan Tahunan BSI 2023 (Catatan 47f); keterangan Dirut BSI, 10–11 Mei 2023",
    "Sumber: Polda Jambi, 15 Juli 2026 (Tribratanews Polri)",
    "Sumber: BSSN, dikutip ANTARA, 6 Agustus 2026 · peta: ilustrasi",
  ];
  const i = frame < A1 + 6 ? 0 : frame < A2 + 6 ? 1 : 2;
  const o = interpolate(frame, [A1, A1 + 6, A1 + 12, A2, A2 + 6, A2 + 12], [1, 0, 1, 1, 0, 1], clamp) * prog(frame, 40, 52);
  return (
    <div style={{ position: "absolute", left: 140, top: 880, width: 1640 }}>
      <div style={{ height: 1, background: rgba(C.accent, 0.35), marginBottom: 16, width: interpolate(prog(frame, 40, 64, "glide"), [0, 1], [0, 1640]) }} />
      <div style={{ fontFamily: FONT_MONO, fontSize: 20, color: C.t2, letterSpacing: 0.5, opacity: o }}>{texts[i]}</div>
    </div>
  );
};

// ── Kartu 1: ikon layanan ─────────────────────────────────────────────────────
const Icon: React.FC<{ kind: "atm" | "bank" | "phone"; down: number }> = ({ kind, down }) => {
  const col = down > 0.5 ? C.coralSoft : C.ice;
  return (
    <svg width={190} height={190} viewBox="0 0 190 190" style={{ opacity: 1 - 0.5 * down }}>
      <g fill="none" stroke={col} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
        {kind === "atm" ? (
          <>
            <rect x={45} y={30} width={100} height={130} rx={10} />
            <rect x={62} y={48} width={66} height={44} rx={4} />
            <path d="M70 112 H120 M70 128 H104" />
            <path d="M82 160 V172 H108 V160" />
          </>
        ) : kind === "bank" ? (
          <>
            <path d="M25 70 L95 30 L165 70 Z" />
            <path d="M45 78 V140 M75 78 V140 M115 78 V140 M145 78 V140" />
            <path d="M25 150 H165 M35 162 H155" />
          </>
        ) : (
          <>
            <rect x={60} y={20} width={70} height={150} rx={14} />
            <path d="M84 34 H106" />
            <circle cx={95} cy={150} r={6} />
            <path d="M74 64 H116 M74 82 H116 M74 100 H102" />
          </>
        )}
      </g>
      {down > 0.02 ? (
        <g opacity={down}>
          <circle cx={152} cy={36} r={22} fill={C.coral} />
          <path d="M143 27 L161 45 M161 27 L143 45" stroke="#2a0b10" strokeWidth={5} strokeLinecap="round" />
        </g>
      ) : null}
    </svg>
  );
};

const RightVisual: React.FC<{ frame: number }> = ({ frame }) => {
  // Kartu 1: ikon (keluar ke kiri di A1); kartu 2: bidang 6.609 kotak (masuk dari kanan di A1, memudar di A2);
  // kartu 3: peta infografis di bingkai yang sama (masuk di A2).
  const out1 = prog(frame, A1, A1 + 10, "standard");
  const in2 = prog(frame, A1 + 2, A1 + 14, "out");
  const out2 = prog(frame, A2, A2 + 10, "standard");
  const in3 = prog(frame, A2 + 4, A2 + 18, "out");
  const icons: ("atm" | "bank" | "phone")[] = ["atm", "bank", "phone"];
  const t2 = frame - A1;
  const sweep = prog(t2, 14, 72, "standard");
  const cells: React.ReactNode[] = [];
  if (frame >= A1 && out2 < 1) {
    for (let i = 0; i < 6609; i++) {
      const cx = i % 100;
      const cy = Math.floor(i / 100);
      const on = sweep > (cx / 100) * 0.7 + (cy / 67) * 0.3;
      cells.push(<rect key={i} x={cx * 7.4} y={cy * 7.4} width={4.6} height={4.6} rx={1.2} fill={on ? C.coral : C.blue} opacity={on ? 0.95 : 0.5} />);
    }
  }
  const MAP_S = 820 / MAP_W;
  return (
    <>
      {out1 < 1 ? (
        <div style={{ position: "absolute", left: 1060, top: 330, display: "flex", gap: 40, opacity: 1 - out1, transform: `translateX(${-40 * out1}px)` }}>
          {icons.map((k, i) => {
            const down = prog(frame, 44 + i * 12, 54 + i * 12, "out");
            return (
              <div key={k} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                <Icon kind={k} down={down} />
                <div style={{ width: 150, height: 6, borderRadius: 3, background: down > 0.5 ? C.coral : C.cyan, opacity: 0.85 }} />
                <div style={{ fontFamily: FONT_MONO, fontSize: 18, color: down > 0.5 ? C.coralSoft : C.t3, letterSpacing: 2 }}>{down > 0.5 ? "TERGANGGU" : "NORMAL"}</div>
              </div>
            );
          })}
        </div>
      ) : null}
      {frame >= A1 && out2 < 1 ? (
        <div style={{ position: "absolute", left: 1056, top: 300, opacity: in2 * (1 - out2), transform: `translateX(${40 * (1 - in2)}px)` }}>
          <svg width={740} height={500}>{cells}</svg>
          <div style={{ marginTop: 14, fontFamily: FONT_MONO, fontSize: 19, color: C.t3, letterSpacing: 1 }}>1 kotak = 1 nasabah · 6.609 nasabah</div>
        </div>
      ) : null}
      {frame >= A2 ? (
        <div style={{ position: "absolute", left: 1010, top: 330, width: 820, height: 1000 * MAP_S, opacity: in3, borderRadius: 18, overflow: "hidden", border: `2px solid ${rgba(C.accent, 0.4)}` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: MAP_W, height: 1000, transformOrigin: "0 0", transform: `scale(${MAP_S})` }}>
            <MapIndonesia frame={frame} night={0.15} anomalies={prog(frame, A2 + 10, A2 + 26)} flows={0} scaleHint={MAP_S} />
          </div>
          <div style={{ position: "absolute", right: 14, bottom: 10, fontFamily: FONT_MONO, fontSize: 15, color: C.t3, letterSpacing: 2 }}>ILUSTRASI</div>
        </div>
      ) : null}
    </>
  );
};

// ── Angka besar dengan match cut "miliar" ─────────────────────────────────────
const BigNumber: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < A1 + 10) return null;
  const t = frame - A1;
  const amount = tween(t, 14, 66, 0, 144.82, "glide");
  const swap = prog(frame, A2, A2 + 12, "standard");
  const appear = prog(t, 12, 24);
  const capOut = prog(frame, A2, A2 + 8);
  const capIn = prog(frame, A2 + 8, A2 + 18);
  return (
    <div style={{ position: "absolute", left: 140, top: 640, opacity: appear, transform: `translateX(${-303 * prog(frame, A2 + 12, A2 + 30, "glide")}px)` }}>
      <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 800, fontStretch: "86%", fontSize: 104, lineHeight: 1, height: 108, overflow: "hidden", display: "flex" }}>
        <span style={{ position: "relative", display: "inline-block" }}>
          <span style={{ display: "inline-block", color: C.coralSoft, transform: `translateY(${swap * 110}px)` }}>{`Rp${amount.toFixed(2).replace(".", ",")}`}</span>
          <span style={{ position: "absolute", right: 0, top: 0, color: C.ice, transform: `translateY(${(swap - 1) * 110}px)`, whiteSpace: "nowrap" }}>&gt; 5</span>
        </span>
        <span style={{ color: swap < 0.5 ? C.coralSoft : C.ice, whiteSpace: "pre" }}> miliar</span>
      </div>
      <div style={{ marginTop: 8, fontFamily: FONT_UI, fontSize: 28, color: C.t2, position: "relative", height: 40, transform: `translateX(${303 * prog(frame, A2 + 12, A2 + 30, "glide")}px)` }}>
        <span style={{ position: "absolute", opacity: 1 - capOut, whiteSpace: "nowrap" }}>kerugian, menurut polisi</span>
        <span style={{ position: "absolute", opacity: capIn, whiteSpace: "nowrap" }}>anomali trafik internet dalam data BSSN 2025</span>
      </div>
    </div>
  );
};

const Card1Body: React.FC<{ frame: number }> = ({ frame }) => {
  const out = prog(frame, A1, A1 + 8);
  return (
    <div style={{ position: "absolute", left: 140, top: 680, width: 820, fontFamily: FONT_UI, fontWeight: 500, fontSize: 30, lineHeight: 1.35, color: C.t2, opacity: prog(frame, 34, 50) * (1 - out), transform: `translateX(${-40 * out}px)` }}>
      ATM, kantor cabang, dan mobile banking sempat terganggu hingga 11 Mei.
    </div>
  );
};

const Card3Note: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "absolute", left: 1010, top: 690, width: 820, fontFamily: FONT_UI, fontWeight: 500, fontSize: 26, lineHeight: 1.35, color: C.t2, opacity: prog(frame, A2 + 16, A2 + 30) }}>
    Anomali belum tentu serangan, tetapi berpotensi menjadi serangan.
  </div>
);

const TopLabel: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{ position: "absolute", left: 140, top: 96, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT_MONO, fontSize: 18, letterSpacing: 4, color: C.t3 }}>
    <span style={{ width: 10, height: 10, borderRadius: 5, background: C.coral, opacity: 0.55 + 0.45 * Math.sin(frame / 6) }} />
    ANCAMAN SIBER DI INDONESIA
  </div>
);

/** Bidang kartu (semua kartu), di atas aliran aktivitas yang menunggu di bidang dalam. */
export const S01News: React.FC<{ frame: number }> = ({ frame }) => {
  const s = tween(frame, 0, 300, 1.0, 1.1, "standard");
  const M = frame < 300 ? 1 : cardMag(frame);
  const backdrop = 1 - prog(frame, 286, 322, "standard");
  const cardFade = 1 - interpolate(M, [2.4, 4.2], [0, 1], clamp);
  // Fokus dorong-tembus: kata "Anomali trafik" pada judul kartu 3.
  const fx = 470;
  const fy = 392;
  const k = Math.min(1, (M - 1) / 3);
  const blur = interpolate(M, [1.6, 4.5], [0, 6], clamp);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {backdrop > 0 ? (
        <AbsoluteFill style={{ background: "#050d22", opacity: backdrop }}>
          <svg width={1920} height={1080} style={{ position: "absolute" }}>
            <defs>
              <pattern id="nGrid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M48 0 L0 0 0 48" fill="none" stroke={C.accent} strokeWidth="1" opacity="0.07" />
              </pattern>
              <radialGradient id="nLight" cx="0.3" cy="0.35" r="0.8">
                <stop offset="0" stopColor="#123064" stopOpacity="0.7" />
                <stop offset="1" stopColor="#050d22" stopOpacity="0" />
              </radialGradient>
            </defs>
            <rect width={1920} height={1080} fill="url(#nLight)" />
            <rect width={1920} height={1080} fill="url(#nGrid)" />
          </svg>
        </AbsoluteFill>
      ) : null}
      {cardFade > 0 ? (
        <AbsoluteFill
          style={{
            transformOrigin: "0 0",
            transform: `translate(960px, 540px) scale(${s * M}) translate(${-(960 + (fx - 960) * k)}px, ${-(540 + (fy - 540) * k)}px)`,
            opacity: cardFade,
            filter: blur > 0.3 ? `blur(${blur}px)` : undefined,
          }}
        >
          <TopLabel frame={frame} />
          <Kicker frame={frame} />
          <HeadlineSet frame={frame} lines={["Insiden siber", "mengganggu", "layanan BSI"]} fIn={14} fOut={A1} />
          {frame >= A1 ? <HeadlineSet frame={frame} lines={["Rekening 6.609", "nasabah Bank Jambi", "dibobol"]} fIn={A1 + 12} fOut={A2} size={80} /> : null}
          {frame >= A2 ? <HeadlineSet frame={frame} lines={["Anomali trafik", "internet"]} fIn={A2 + 12} size={80} /> : null}
          <Card1Body frame={frame} />
          <BigNumber frame={frame} />
          <RightVisual frame={frame} />
          {frame >= A2 ? <Card3Note frame={frame} /> : null}
          <Credit frame={frame} />
        </AbsoluteFill>
      ) : null}
      {backdrop > 0.01 ? <Vignette strength={0.5 * backdrop} /> : null}
      {backdrop > 0.01 ? <Grain frame={frame} opacity={0.05 * backdrop} /> : null}
    </AbsoluteFill>
  );
};
