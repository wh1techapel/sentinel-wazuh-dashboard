// MON-NOISE: isi monitor analis di S02 (ILUSTRASI, bukan SENTINEL dan bukan produk lain; tanpa nama aplikasi).
// Log berformat syslog yang terus menggulir dan notifikasi yang makin menumpuk. `load` 0..1 menaikkan kepadatan.
// Alamat IP memakai blok dokumentasi RFC 5737 dan jaringan privat.
import React from "react";
import { C } from "../lib/palette";
import { FONT_MONO, FONT_UI } from "../lib/fonts";

const HOSTS = ["srv-web-01", "srv-db-02", "gw-edge", "app-03", "mail-01", "fw-core"];
const IPS = ["192.0.2.88", "198.51.100.140", "203.0.113.9", "203.0.113.24", "192.0.2.45", "198.51.100.17", "203.0.113.150"];
const USERS = ["root", "admin", "test", "ubuntu", "guest", "user1"];

const h = (i: number) => {
  const x = Math.sin(i * 91.3 + 17.1) * 43758.5453;
  return x - Math.floor(x);
};

export function logLine(i: number) {
  const r = h(i);
  const host = HOSTS[Math.floor(h(i + 1) * HOSTS.length)];
  const ip = IPS[Math.floor(h(i + 2) * IPS.length)];
  const sec = String(10 + (i % 50)).padStart(2, "0");
  const t = `Nov 11 12:${String(41 + Math.floor(i / 50) % 18).padStart(2, "0")}:${sec}`;
  if (r < 0.34) return { t, host, sev: 1, msg: `sshd[${2000 + Math.floor(h(i + 3) * 7000)}]: Failed password for ${USERS[Math.floor(h(i + 4) * USERS.length)]} from ${ip} port ${30000 + Math.floor(h(i + 5) * 30000)} ssh2` };
  if (r < 0.52) return { t, host, sev: 0, msg: `kernel: [UFW BLOCK] IN=eth0 SRC=${ip} DST=10.10.20.10 PROTO=TCP DPT=${[22, 23, 80, 443, 3389, 8080][Math.floor(h(i + 6) * 6)]}` };
  if (r < 0.66) return { t, host, sev: 0, msg: `nginx: ${ip} - - "GET /${["wp-login.php", "admin", ".env", "phpmyadmin", "login"][Math.floor(h(i + 7) * 5)]} HTTP/1.1" 404 162` };
  if (r < 0.78) return { t, host, sev: 2, msg: `systemd[1]: backup.service: Main process exited, code=exited, status=1/FAILURE` };
  if (r < 0.88) return { t, host, sev: 0, msg: `sudo: admin : TTY=pts/0 ; PWD=/home/admin ; USER=root ; COMMAND=/usr/bin/systemctl restart app` };
  return { t, host, sev: 2, msg: `sshd[${3000 + i}]: error: maximum authentication attempts exceeded for root from ${ip}` };
}

const SEV = [C.t3, C.coral, "#F5B94A"];

/** Layar utama 640×360. `frame` lokal; `load` 0..1. */
export const MainNoise: React.FC<{ frame: number; load: number }> = ({ frame, load }) => {
  const lineH = 9.6;
  // Kecepatan gulir naik bersama load (baris per frame).
  const speed = 0.25 + load * load * 2.2;
  const pos = frame * 0.25 + load * load * load * frame * 1.4 + speed * 0;
  const first = Math.floor(pos);
  const frac = pos - first;
  const rows = 36;
  const toasts = Math.min(9, Math.floor(1 + load * 9 + frame / 40));
  return (
    <div style={{ position: "absolute", inset: 0, background: "#060c18", fontFamily: FONT_MONO, color: C.t2, overflow: "hidden" }}>
      {/* bilah atas generik */}
      <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 18, background: "#0b1426", display: "flex", alignItems: "center", gap: 10, padding: "0 10px", fontSize: 7, color: C.t3, fontFamily: FONT_UI }}>
        <span style={{ width: 6, height: 6, borderRadius: 3, background: C.coral, opacity: 0.6 + 0.4 * Math.sin(frame / 4) }} />
        <span>syslog — live</span>
        <span style={{ marginLeft: "auto" }}>{(1840 + Math.floor(frame * (3 + load * 40))).toLocaleString("id-ID")} baris</span>
      </div>
      {/* kolom log */}
      <div style={{ position: "absolute", left: 8, top: 22, width: 452, bottom: 4, overflow: "hidden" }}>
        <div style={{ transform: `translateY(${-frac * lineH}px)` }}>
          {Array.from({ length: rows }).map((_, k) => {
            const L = logLine(first + k);
            return (
              <div key={first + k} style={{ height: lineH, fontSize: 6.6, lineHeight: `${lineH}px`, whiteSpace: "nowrap", display: "flex", gap: 6 }}>
                <span style={{ color: "#5d7395" }}>{L.t}</span>
                <span style={{ color: "#7ea6d8" }}>{L.host}</span>
                <span style={{ color: SEV[L.sev] }}>{L.msg}</span>
              </div>
            );
          })}
        </div>
      </div>
      {/* tumpukan notifikasi di kanan */}
      <div style={{ position: "absolute", right: 8, top: 24, width: 160, display: "flex", flexDirection: "column", gap: 5 }}>
        {Array.from({ length: toasts }).map((_, k) => {
          const age = frame - k * (40 - load * 30);
          const crit = h(k + 40) > 0.5;
          return (
            <div
              key={k}
              style={{
                height: 28,
                borderRadius: 4,
                background: crit ? "#2a1220" : "#22200f",
                borderLeft: `3px solid ${crit ? C.coral : "#F5B94A"}`,
                fontFamily: FONT_UI,
                fontSize: 6.8,
                padding: "4px 6px",
                color: C.t1,
                opacity: Math.min(1, Math.max(0, age / 6)),
                transform: `translateX(${Math.max(0, 12 - age * 2)}px)`,
              }}
            >
              <div style={{ fontWeight: 700, color: crit ? C.coralSoft : "#F5C76A" }}>{crit ? "ALERT · level 10" : "WARN · level 5"}</div>
              <div style={{ color: C.t2, whiteSpace: "nowrap", overflow: "hidden" }}>{logLine(500 + k).msg.slice(0, 34)}…</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Layar kedua 360×300: dinding penghitung dan grafik generik yang berkedip. */
export const SideNoise: React.FC<{ frame: number; load: number }> = ({ frame, load }) => {
  const bars = 28;
  return (
    <div style={{ position: "absolute", inset: 0, background: "#070d1a", fontFamily: FONT_UI, color: C.t2, padding: 10 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6 }}>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const v = Math.floor(120 + h(k) * 900 + frame * (1 + load * 9) * (0.4 + h(k + 9)));
          const hot = h(k + 3) > 0.45;
          return (
            <div key={k} style={{ background: "#0d1730", borderRadius: 4, padding: "6px 7px", borderTop: `2px solid ${hot ? C.coral : C.accent}` }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: hot ? C.coralSoft : C.ice, fontFamily: FONT_MONO }}>{v.toLocaleString("id-ID")}</div>
              <div style={{ fontSize: 7, color: C.t3 }}>{["events", "auth fail", "blocked", "warnings", "errors", "hosts"][k]}</div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 10, height: 120, display: "flex", alignItems: "flex-end", gap: 3 }}>
        {Array.from({ length: bars }).map((_, k) => {
          const base = 0.2 + 0.5 * h(k + Math.floor(frame / 6));
          const spike = k > bars - 6 ? load * 0.6 : 0;
          const v = Math.min(1, base + spike);
          return <div key={k} style={{ flex: 1, height: `${v * 100}%`, background: v > 0.75 ? C.coral : C.accent, opacity: 0.85 }} />;
        })}
      </div>
      <div style={{ marginTop: 8, fontSize: 7, color: C.t3, fontFamily: FONT_MONO }}>
        {Array.from({ length: 4 }).map((_, k) => (
          <div key={k} style={{ whiteSpace: "nowrap", overflow: "hidden" }}>{logLine(900 + k + Math.floor(frame / 5)).msg}</div>
        ))}
      </div>
    </div>
  );
};
