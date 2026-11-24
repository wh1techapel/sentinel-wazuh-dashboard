// MAP-01: peta Indonesia 2D (ILUSTRASI, bukan pemetaan serangan nyata).
// Geometri: Natural Earth 1:10m (domain publik) via world-atlas, lihat tools/make-map.mjs.
// `night` 0 = gaya infografis kartu berita, 1 = gaya malam sinematik. Dunia peta 2400×1000.
import React from "react";
import map from "../generated/map-indonesia.json";
import { C } from "../lib/palette";

export const MAP_W = map.width;
export const MAP_H = map.height;
export const MAP_TARGET = map.target as { x: number; y: number };

const mix = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
};

const h = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// Arus data ilustratif antar-kota besar (indeks ke map.cities).
const FLOWS: [string, string][] = [
  ["Jakarta", "Surabaya"], ["Jakarta", "Medan"], ["Jakarta", "Makassar"], ["Surabaya", "Denpasar"],
  ["Jakarta", "Pontianak"], ["Makassar", "Manado"], ["Makassar", "Jayapura"], ["Jakarta", "Palembang"],
  ["Surabaya", "Balikpapan"], ["Jakarta", "Batam"], ["Medan", "Banda Aceh"], ["Makassar", "Ambon"],
  ["Jakarta", "Purwokerto"], ["Semarang", "Purwokerto"], ["Bandung", "Purwokerto"],
];

type Props = {
  frame: number;
  night: number; // 0..1
  flows?: number; // 0..1 intensitas arus data
  anomalies?: number; // 0..1 titik anomali coral (gaya infografis)
  targetGlow?: number; // 0..1 cahaya titik tujuan (Transisi B)
  scaleHint?: number; // zoom kamera saat ini, untuk menjaga tebal garis
};

export const MapIndonesia: React.FC<Props> = ({ frame, night, flows = 0, anomalies = 0, targetGlow = 0, scaleHint = 1 }) => {
  const ocean = mix("#0d2350", "#040c1f", night);
  const land = mix("#1C4D8D", "#0f2a55", night);
  const neighbor = mix("#132f60", "#081833", night);
  const coast = night > 0.5 ? C.accent : C.ice;
  const k = 1 / Math.max(0.6, scaleHint); // tebal garis kira-kira konstan di layar
  const cities = map.cities as { name: string; x: number; y: number; b: number }[];
  const byName = (n: string) => cities.find((c) => c.name === n)!;
  return (
    <svg width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`} style={{ position: "absolute", overflow: "visible" }}>
      <defs>
        <radialGradient id="mapCityGlow">
          <stop offset="0" stopColor="#E6FAFF" stopOpacity="1" />
          <stop offset="0.25" stopColor={C.cyan} stopOpacity="0.55" />
          <stop offset="1" stopColor={C.cyan} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="mapWarmGlow">
          <stop offset="0" stopColor="#FFF4E0" stopOpacity="1" />
          <stop offset="0.3" stopColor={C.amber} stopOpacity="0.45" />
          <stop offset="1" stopColor={C.amber} stopOpacity="0" />
        </radialGradient>
        <pattern id="mapGrid" width="120" height="120" patternUnits="userSpaceOnUse">
          <path d="M120 0 L0 0 0 120" fill="none" stroke={C.accent} strokeWidth={0.8 * k} opacity="0.18" />
        </pattern>
      </defs>
      <rect x={-2400} y={-1500} width={7200} height={4000} fill={ocean} />
      <rect x={-2400} y={-1500} width={7200} height={4000} fill="url(#mapGrid)" opacity={0.5 + 0.5 * night} />
      <path d={map.neighbors} fill={neighbor} stroke={coast} strokeOpacity={0.12} strokeWidth={0.8 * k} />
      <path d={map.indonesia} fill={land} stroke={coast} strokeOpacity={0.55 + 0.2 * night} strokeWidth={1.1 * k} strokeLinejoin="round" />
      {/* tekstur lampu kecil di daratan (malam) */}
      {night > 0.02
        ? (map.dots as number[][]).map(([x, y, b], i) => (
            <circle key={i} cx={x} cy={y} r={1.6 * k + 0.6} fill={h(i) > 0.7 ? "#FFD9A0" : "#BDEFFF"} opacity={night * b * (0.35 + 0.25 * Math.sin(frame / 23 + i))} />
          ))
        : null}
      {/* arus data ilustratif */}
      {flows > 0
        ? FLOWS.map(([a, b], i) => {
            const A = byName(a);
            const B = byName(b);
            const mx = (A.x + B.x) / 2;
            const my = (A.y + B.y) / 2 - Math.hypot(B.x - A.x, B.y - A.y) * 0.18;
            const d = `M${A.x} ${A.y} Q${mx} ${my} ${B.x} ${B.y}`;
            const t = ((frame * 0.012 + h(i)) % 1 + 1) % 1;
            const px = (1 - t) * (1 - t) * A.x + 2 * (1 - t) * t * mx + t * t * B.x;
            const py = (1 - t) * (1 - t) * A.y + 2 * (1 - t) * t * my + t * t * B.y;
            return (
              <g key={i} opacity={flows}>
                <path d={d} fill="none" stroke={C.cyan} strokeOpacity={0.22} strokeWidth={1.4 * k} />
                <circle cx={px} cy={py} r={3.2 * k} fill={C.cyanHot} />
              </g>
            );
          })
        : null}
      {/* kota besar */}
      {cities.map((c, i) => {
        const r = (10 + c.b * 22) * Math.max(0.55, k);
        const warm = h(i + 7) > 0.6;
        return (
          <g key={c.name} opacity={0.35 + 0.65 * night}>
            <circle cx={c.x} cy={c.y} r={r} fill={warm ? "url(#mapWarmGlow)" : "url(#mapCityGlow)"} opacity={0.75 + 0.25 * Math.sin(frame / 31 + i)} />
            <circle cx={c.x} cy={c.y} r={(2.2 + c.b * 2) * Math.max(0.55, k)} fill="#F4FCFF" />
          </g>
        );
      })}
      {/* anomali (gaya infografis kartu 3): titik coral yang berkedip */}
      {anomalies > 0
        ? Array.from({ length: 140 }).map((_, i) => {
            const c = cities[i % cities.length];
            const x = c.x + (h(i * 3) - 0.5) * 140;
            const y = c.y + (h(i * 5) - 0.5) * 90;
            const on = 0.5 + 0.5 * Math.sin(frame / (6 + h(i) * 10) + i * 1.7);
            return <circle key={`an${i}`} cx={x} cy={y} r={5 * k + 2} fill={C.coral} opacity={anomalies * on * 0.8} />;
          })
        : null}
      {/* titik tujuan Transisi B (tanpa label nama kota) */}
      {targetGlow > 0 ? (
        <g>
          <circle cx={MAP_TARGET.x} cy={MAP_TARGET.y} r={(26 + 40 * targetGlow) * k} fill="url(#mapCityGlow)" opacity={targetGlow} />
          <circle cx={MAP_TARGET.x} cy={MAP_TARGET.y} r={(4 + 3 * targetGlow) * k} fill="#FFFFFF" opacity={targetGlow} />
        </g>
      ) : null}
    </svg>
  );
};
