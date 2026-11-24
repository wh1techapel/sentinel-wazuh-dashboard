// STREAM-01 (S02 The Problem): aliran aktivitas jaringan sebagai TEKS DATA MENTAH, bukan UI aplikasi.
// Tiga kolom log (format syslog/Wazuh, IP dokumentasi RFC 5737) bergerak terstruktur. Kamera mendekat, satu pola
// mencurigakan (gagal login SSH berulang dari 203.0.113.24) ditandai, sisanya memudar, lalu satu catatan menjadi fokus
// dan garis seleksinya menjadi garis cahaya (Transisi C). ILUSTRASI: tidak diklaim sebagai fitur SENTINEL.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT_MONO } from "../lib/fonts";
import { EASE, Key, prog, spline } from "../lib/motion";
import { C, rgba } from "../lib/palette";
import { Grain, Vignette } from "../components/Grade";

const LH = 18; // tinggi baris (dunia)
const FS = 11; // ukuran huruf (dunia)
const COL_W = 700;
const COLS = [960 - 740, 960, 960 + 740]; // pusat kolom (dunia)
const SUS_IP = "203.0.113.24";

const h = (i: number) => {
  const x = Math.sin(i * 78.233 + 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const HOSTS = ["srv-web-01", "gw-edge", "srv-db-02", "app-03", "raspi-01", "mail-01"];
const IPS = ["192.0.2.88", "198.51.100.140", "203.0.113.9", "192.0.2.45", "198.51.100.17", "203.0.113.150", "203.0.113.77"];
const USERS = ["admin", "test", "ubuntu", "guest", "user1", "pi"];

// Pola mencurigakan di kolom tengah: 8 baris, tiap 4 baris, mulai dari indeks SUS0.
const SUS0 = 120;
const SUS_STEP = 4;
const SUS_N = 8;
export const isSus = (col: number, k: number) => col === 1 && k >= SUS0 && k < SUS0 + SUS_STEP * SUS_N && (k - SUS0) % SUS_STEP === 0;
const susIndex = (k: number) => (k - SUS0) / SUS_STEP;

type Row = { t: string; host: string; proc: string; msg: string; sev: 0 | 1 | 2 };

export function rowAt(col: number, k: number, baseTime: { h: number; m: number; s: number }): Row {
  const sec = baseTime.h * 3600 + baseTime.m * 60 + baseTime.s + Math.floor(k * 1.7) + col * 3;
  const hh = String(Math.floor(sec / 3600) % 24).padStart(2, "0");
  const mm = String(Math.floor(sec / 60) % 60).padStart(2, "0");
  const ss = String(sec % 60).padStart(2, "0");
  const t = `Nov 11 ${hh}:${mm}:${ss}`;
  if (isSus(col, k)) {
    const i = susIndex(k);
    return { t, host: "raspi-01", proc: `sshd[${3101 + i * 3}]`, msg: `Failed password for root from ${SUS_IP} port ${41866 + i * 137} ssh2`, sev: 1 };
  }
  const r = h(col * 10007 + k);
  const host = HOSTS[Math.floor(h(col * 31 + k * 7) * HOSTS.length)];
  const ip = IPS[Math.floor(h(col * 17 + k * 3) * IPS.length)];
  if (r < 0.22) return { t, host, proc: `sshd[${2000 + Math.floor(h(k + col) * 7000)}]`, msg: `Invalid user ${USERS[Math.floor(h(k * 5) * USERS.length)]} from ${ip} port ${30000 + Math.floor(h(k * 9) * 30000)}`, sev: 0 };
  if (r < 0.42) return { t, host, proc: "kernel", msg: `[UFW BLOCK] IN=eth0 SRC=${ip} DST=10.10.20.10 PROTO=TCP DPT=${[22, 23, 80, 443, 3389, 8080][Math.floor(h(k * 11) * 6)]}`, sev: 0 };
  if (r < 0.58) return { t, host, proc: "nginx", msg: `${ip} - - "GET /${["wp-login.php", "admin", ".env", "phpmyadmin", "login"][Math.floor(h(k * 13) * 5)]} HTTP/1.1" 404 162`, sev: 0 };
  if (r < 0.72) return { t, host, proc: "systemd[1]", msg: "backup.service: Main process exited, code=exited, status=1/FAILURE", sev: 2 };
  if (r < 0.86) return { t, host, proc: "sudo", msg: "admin : TTY=pts/0 ; PWD=/home/admin ; USER=root ; COMMAND=/usr/bin/systemctl restart app", sev: 0 };
  return { t, host, proc: "CRON[412]", msg: "(root) CMD (/usr/local/bin/healthcheck.sh)", sev: 0 };
}

// Posisi gulir per kolom (dalam baris), sebagai fungsi frame yang mulus dan deterministik.
// Kolom tengah berhenti dengan pola mencurigakan tepat di tengah layar (dunia y = 540).
const STOP_F = 505;
function scrollRows(col: number, f: number) {
  const speed0 = [1.7, 1.25, 2.1][col]; // baris per frame di awal (terlalu cepat untuk dibaca = kebisingan)
  const u = Math.min(1, Math.max(0, (f - 300) / (STOP_F - 300)));
  const travel = speed0 * (STOP_F - 300) / 3; // integral kecepatan yang melambat kubik
  const eased = travel * (1 - Math.pow(1 - u, 3));
  const before = f < 300 ? (f - 300) * speed0 : 0;
  return eased + before + (f > STOP_F ? (f - STOP_F) * 0.0 : 0);
}
// Pergeseran agar baris SUS ke-4 (tengah blok) berada di y = 540 saat berhenti.
const centerRow = SUS0 + SUS_STEP * 3.5;
const colOffset = (col: number) => (col === 1 ? centerRow - scrollRows(1, STOP_F) : 37 * col);

/** Kamera aliran (ln s spline): melanjutkan Transisi B (s 1,0 → 1,31 di f380) lalu mendekat ke satu catatan. */
export function streamCam(f: number) {
  const keys: Key[] = [
    { f: 300, v: Math.log(1.0) },
    { f: 340, v: Math.log(1.08) },
    { f: 380, v: Math.log(1.31) },
    { f: 450, v: Math.log(1.7) },
    { f: 520, v: Math.log(1.93) },
    { f: 560, v: Math.log(2.05), stop: true },
  ];
  const s = Math.exp(spline(f, keys));
  // Akhirnya garis seleksi (dunia y = 540 + 0,75 LH) tepat di tengah layar, sama dengan garis cahaya S03.
  const y = spline(f, [
    { f: 300, v: 540 },
    { f: 450, v: 545 },
    { f: 560, v: 540 + LH * 0.75, stop: true },
  ]);
  return { x: 960, y, s };
}

const SEVC = [C.t3, C.coralSoft, "#E9C46A"];

export const ActivityStream: React.FC<{ frame: number; baseTime?: { h: number; m: number; s: number } }> = ({ frame, baseTime = { h: 12, m: 41, s: 7 } }) => {
  const f = Math.min(frame, 575);
  const cam = streamCam(f);
  // Bidang aliran saat Transisi B: awalnya redup dan buram di belakang kartu berita.
  const pre = prog(f, 330, 372, "glide");
  const planeBlur = interpolate(pre, [0, 1], [10, 0]);
  const planeDim = interpolate(pre, [0, 1], [0.35, 1]);
  const mark = prog(f, 418, 478, "standard"); // penandaan coral
  const fade = prog(f, 478, 520, "standard"); // informasi lain memudar
  const merge = prog(f, 488, 528, "glide"); // 8 baris merapat
  const focus = prog(f, 520, 556, "glide"); // satu catatan menjadi fokus
  const underline = prog(f, 538, 552, "glide");
  const extend = prog(f, 555, 566, "glide");
  const textOut = prog(f, 560, 573, "standard");
  const rows: React.ReactNode[] = [];
  const winH = 1080 / cam.s;
  const top = cam.y - winH / 2 - LH * 2;
  const bottom = cam.y + winH / 2 + LH * 2;
  COLS.forEach((cx, col) => {
    const off = scrollRows(col, f) + colOffset(col);
    // Baris k berada di dunia y = 540 + (k − off)·LH: blok pola berhenti tepat di tengah (y = 540).
    const k0 = Math.floor((top - 540) / LH + off) - 1;
    const k1 = Math.ceil((bottom - 540) / LH + off) + 1;
    for (let k = k0; k <= k1; k++) {
      let y = 540 + (k - off) * LH;
      const sus = isSus(col, k);
      const r = rowAt(col, k, baseTime);
      let o = 1;
      let blur = 0;
      let scale = 1;
      if (sus) {
        const i = susIndex(k);
        // merapat: baris i bergerak ke blok kontigu yang berpusat di y=540
        const target = 540 + (i - 3.5) * LH * 1.15;
        y = y + (target - y) * merge;
        if (i !== 7) o = 1 - focus * 0.92; // catatan terakhir (i = 7) menjadi fokus
        else {
          y = y + (540 - y) * focus;
          scale = 1 + 0.22 * focus;
        }
        o *= 1 - textOut;
      } else {
        o = 1 - fade * 0.94;
        blur = fade * 2.4;
      }
      if (y < top - LH * 2 || y > bottom + LH * 2) continue;
      const markA = sus ? mark : 0;
      rows.push(
        <div
          key={`${col}-${k}`}
          style={{
            position: "absolute",
            left: cx - COL_W / 2,
            top: y - LH / 2,
            width: COL_W,
            height: LH,
            fontFamily: FONT_MONO,
            fontSize: FS,
            lineHeight: `${LH}px`,
            whiteSpace: "nowrap",
            display: "flex",
            gap: sus ? 8 + 10 * focus : 8,
            opacity: o,
            filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: "50% 50%",
            background: markA > 0 ? rgba(C.coral, 0.1 * markA) : undefined,
            borderLeft: markA > 0 ? `3px solid ${rgba(C.coral, 0.9 * markA)}` : "3px solid transparent",
            paddingLeft: 6,
          }}
        >
          <span style={{ color: "#5d7395" }}>{r.t}</span>
          <span style={{ color: "#7ea6d8" }}>{r.host}</span>
          <span style={{ color: sus ? (markA > 0.5 ? C.coralSoft : C.t2) : "#8fb0d6" }}>{r.proc}</span>
          <span style={{ color: sus ? (markA > 0.5 ? "#FFD1CC" : C.t2) : SEVC[r.sev] }}>{r.msg}</span>
        </div>,
      );
    }
  });
  return (
    <AbsoluteFill style={{ background: "#061024", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 1920,
          height: 1080,
          transformOrigin: "0 0",
          transform: `translate(960px, 540px) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)`,
          filter: planeBlur > 0.3 ? `blur(${planeBlur}px) brightness(${planeDim})` : planeDim < 1 ? `brightness(${planeDim})` : undefined,
        }}
      >
        {/* label sumber kolom: tipografis, bukan chrome aplikasi */}
        {["/var/log/auth.log", "journald · sshd", "/var/log/syslog"].map((lab, i) => (
          <div key={lab} style={{ position: "absolute", left: COLS[i] - COL_W / 2 + 6, top: cam.y - 1080 / cam.s / 2 + 26 / cam.s, fontFamily: FONT_MONO, fontSize: 12, color: C.t3, letterSpacing: 2, opacity: (1 - fade) * 0.8 }}>
            {lab}
          </div>
        ))}
        {rows}
        {/* garis seleksi di bawah catatan fokus → memanjang menjadi garis cahaya selebar layar (Transisi C) */}
        {underline > 0 ? (
          <div
            style={{
              position: "absolute",
              left: 956 - (680 * 1.22 * underline) / 2 - extend * 2400,
              top: 540 + LH * 0.75,
              width: 680 * 1.22 * underline + extend * 4800,
              height: 2.2 / cam.s * 1.4,
              background: C.cyanHot,
              boxShadow: `0 0 ${10 / cam.s}px ${rgba(C.cyan, 0.8)}`,
              opacity: 1,
            }}
          />
        ) : null}
      </div>
      <Vignette strength={0.55 * (1 - textOut)} />
      <Grain frame={frame} opacity={0.045} />
      {/* Kejujuran data: baris log di adegan ini rekaan (IP dokumentasi RFC 5737), bukan rekaman sistem nyata.
          Ruang layar, gaya sama dengan label data demonstrasi di S04–S09. */}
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
          opacity: prog(frame, 352, 372) * (1 - prog(frame, 548, 562)),
        }}
      >
        Ilustrasi aktivitas jaringan
      </div>
    </AbsoluteFill>
  );
};

export const STREAM_EASE = EASE;
