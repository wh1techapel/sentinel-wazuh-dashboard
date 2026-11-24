// Peta Indonesia untuk S01–S02 (ilustrasi). Sumber geometri: Natural Earth 1:10m lewat paket world-atlas 2.0.2
// (Natural Earth = domain publik; world-atlas = ISC). Proyeksi Mercator yang dipas ke wilayah Indonesia.
// Keluaran: src/generated/map-indonesia.json (path SVG + titik kota + titik cahaya kecil).
// Pemakaian (di toolbox): node tools/make-map.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { feature } from "topojson-client";
import { geoMercator, geoPath, geoContains, geoArea } from "d3-geo";

const W = 2400;
const H = 1000;
const topo = JSON.parse(readFileSync("node_modules/world-atlas/countries-10m.json", "utf8"));
const countries = feature(topo, topo.objects.countries).features;
const byName = (n) => countries.find((c) => c.properties.name === n);
const indo = byName("Indonesia");
if (!indo) throw new Error("Indonesia tidak ditemukan");
const NEIGHBORS = ["Malaysia", "Brunei", "Timor-Leste", "Papua New Guinea", "Philippines", "Australia", "Singapore", "Thailand", "Vietnam", "Cambodia", "Myanmar"];

// Pas ke kotak Indonesia dengan margin agar kamera punya ruang bergerak.
const proj = geoMercator().fitExtent([[150, 170], [W - 150, H - 150]], indo);
const path = geoPath(proj);

// Buang pulau sangat kecil agar path ringan (area dalam steradian).
const MIN_AREA = 2.5e-7;
function prune(f) {
  if (f.geometry.type !== "MultiPolygon") return f;
  const polys = f.geometry.coordinates.filter((p) => geoArea({ type: "Polygon", coordinates: p }) > MIN_AREA);
  return { ...f, geometry: { type: "MultiPolygon", coordinates: polys } };
}
const round = (d) => d.replace(/(\d+\.\d{1})\d+/g, "$1");
const indoP = prune(indo);
const indonesia = round(path(indoP));
// Negara tetangga hanya digambar di sekitar bingkai (dipotong), lebih kasar, agar path ringan.
proj.clipExtent([[-160, -160], [W + 160, H + 160]]);
const MIN_AREA_N = 2e-6;
const pruneN = (f) => f.geometry.type !== "MultiPolygon" ? f : { ...f, geometry: { type: "MultiPolygon",
  coordinates: f.geometry.coordinates.filter((p) => geoArea({ type: "Polygon", coordinates: p }) > MIN_AREA_N) } };
const neighbors = NEIGHBORS.map(byName).filter(Boolean).map((f) => round(path(pruneN(f)) || "")).join("");

// Kota besar (koordinat publik). Tidak ada label nama di film; ukuran = perkiraan kecerahan lampu kota.
const CITIES = [
  ["Jakarta", 106.85, -6.21, 1.0], ["Surabaya", 112.75, -7.25, 0.85], ["Bandung", 107.61, -6.92, 0.8],
  ["Medan", 98.67, 3.59, 0.8], ["Semarang", 110.42, -6.97, 0.7], ["Makassar", 119.43, -5.15, 0.7],
  ["Palembang", 104.76, -2.99, 0.65], ["Denpasar", 115.22, -8.65, 0.6], ["Balikpapan", 116.83, -1.24, 0.5],
  ["Pontianak", 109.34, -0.03, 0.5], ["Manado", 124.84, 1.47, 0.5], ["Jayapura", 140.72, -2.53, 0.45],
  ["Ambon", 128.18, -3.7, 0.4], ["Kupang", 123.59, -10.18, 0.4], ["Padang", 100.35, -0.95, 0.5],
  ["Pekanbaru", 101.45, 0.51, 0.55], ["Banjarmasin", 114.59, -3.32, 0.5], ["Yogyakarta", 110.37, -7.8, 0.6],
  ["Malang", 112.63, -7.98, 0.55], ["Mataram", 116.12, -8.58, 0.45], ["Jambi", 103.61, -1.61, 0.45],
  ["Batam", 104.03, 1.13, 0.5], ["Samarinda", 117.15, -0.5, 0.5], ["Palu", 119.87, -0.9, 0.4],
  ["Kendari", 122.51, -3.97, 0.35], ["Sorong", 131.26, -0.88, 0.35], ["Ternate", 127.38, 0.79, 0.3],
  ["Bengkulu", 102.26, -3.8, 0.35], ["Bandar Lampung", 105.26, -5.43, 0.5], ["Purwokerto", 109.24, -7.43, 0.5],
  ["Surakarta", 110.82, -7.57, 0.55], ["Cirebon", 108.55, -6.71, 0.5], ["Tasikmalaya", 108.22, -7.33, 0.4],
  ["Banda Aceh", 95.32, 5.55, 0.4], ["Gorontalo", 123.06, 0.54, 0.3], ["Merauke", 140.4, -8.49, 0.25],
  ["Tarakan", 117.59, 3.3, 0.3], ["Palangka Raya", 113.92, -2.21, 0.35], ["Serang", 106.15, -6.12, 0.5],
  ["Bogor", 106.8, -6.6, 0.6], ["Tegal", 109.14, -6.87, 0.4], ["Kediri", 112.01, -7.82, 0.4],
  ["Jember", 113.7, -8.17, 0.4], ["Madiun", 111.52, -7.63, 0.35], ["Pematangsiantar", 99.07, 2.96, 0.35],
];
const cities = CITIES.map(([name, lon, lat, b]) => {
  const [x, y] = proj([lon, lat]);
  return { name, x: +x.toFixed(1), y: +y.toFixed(1), b };
});

// Titik cahaya kecil di daratan (tekstur malam). Jawa lebih padat. Deterministik.
let seed = 20261111;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const dots = [];
const [[lon0, lat0], [lon1, lat1]] = [[94.5, -11.2], [141.2, 6.2]];
let tries = 0;
while (dots.length < 1400 && tries < 200000) {
  tries++;
  const lon = lon0 + rand() * (lon1 - lon0);
  const lat = lat0 + rand() * (lat1 - lat0);
  const java = lon > 105 && lon < 114.7 && lat < -5.8 && lat > -8.9;
  if (!java && rand() < 0.62) continue; // di luar Jawa lebih jarang
  if (!geoContains(indoP, [lon, lat])) continue;
  const [x, y] = proj([lon, lat]);
  dots.push([+x.toFixed(1), +y.toFixed(1), +(0.25 + rand() * 0.75).toFixed(2)]);
}

mkdirSync("src/generated", { recursive: true });
const out = {
  source: "Natural Earth 1:10m (domain publik) via world-atlas 2.0.2 (ISC). Proyeksi Mercator.",
  width: W, height: H,
  target: cities.find((c) => c.name === "Purwokerto"),
  indonesia, neighbors, cities, dots,
};
writeFileSync("src/generated/map-indonesia.json", JSON.stringify(out));
console.log("indonesia path", indonesia.length, "neighbors", neighbors.length, "cities", cities.length, "dots", dots.length);
