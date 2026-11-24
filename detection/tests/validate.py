#!/usr/bin/env python3
"""Validasi rules IoT Shield di manager Wazuh sekali pakai (tests/sandbox.sh up).

Baris log disuntik ke antrean analisis (/var/ossec/queue/sockets/queue) dengan format lokasi yang sama
seperti agent (raspi-01) dan logcollector manager, lalu hasilnya dibaca dari alerts.json, yaitu satu-satunya
yang dilihat SENTINEL. Ini fixture terisolasi: membuktikan logika rule, BUKAN bukti serangan jaringan nyata.

Usage: sudo python3 tests/validate.py [--out evidence/sandbox-alerts.jsonl]
"""
import json, subprocess, sys, time, argparse

N = "iots-detect-sbx"
PI = "1:[001] (raspi-01) 10.10.20.10->"
INJECT = r'''
import socket, sys, time
s = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM); s.connect("/var/ossec/queue/sockets/queue")
gap = float(sys.argv[1])
for raw in sys.stdin:
    raw = raw.rstrip("\n")
    if raw: s.send(raw.encode()); time.sleep(gap)
'''
FAILS = []
NOTES = []


def dx(*a, **k):
    return subprocess.run(["docker", "exec", "-i", N, *a], capture_output=True, text=True, timeout=300, **k)


def send(lines, gap=0.02):
    dx("/var/ossec/framework/python/bin/python3", "-c", INJECT, str(gap), input="\n".join(lines) + "\n")


def ssh_fail(ip, i, user="kelompok2"):
    return f"{PI}journald:Nov 06 09:00:{i % 60:02d} iotshield-pi sshd[{5000 + i}]: Failed password for {user} from {ip} port {40000 + i} ssh2"


def ssh_invalid(ip, i, user="admin"):
    return f"{PI}journald:Nov 06 09:01:{i % 60:02d} iotshield-pi sshd[{6000 + i}]: Invalid user {user}{i} from {ip} port {41000 + i}"


def soc_fail(ip, i):
    return (f"1:/host/var/log/auth.log:2026-11-06T09:02:{i % 60:02d}.123456+00:00 iotshield-soc sshd[{7000 + i}]: "
            f"Failed password for invalid user admin{i} from {ip} port {42000 + i} ssh2")


def mt(kind, src, dst, dport=None):
    if kind == "SCAN":
        body = f"proto TCP (SYN), {src}:{50000 + (dport or 0) % 10000}->{dst}:{dport}, len 60"
    else:
        body = f"proto ICMP (type 8, code 0), {src}->{dst}, len 84"
    return (f"1:/host/var/log/iotshield/mikrotik.log:2026-11-06T09:03:00.000000+00:00 mikrotik mikrotik-fw: "
            f"firewall,info IOTS-{kind} forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, {body}")


def mqtt(src, i, location=PI + "/var/log/mosquitto/mosquitto.log"):
    return f"{location}:{1762419600 + i}: New connection from {src}:{51000 + i} on port 1883."


def alerts():
    # analysisd bisa sedang menulis baris terakhir; baris parsial dilewati (seperti backend SENTINEL).
    out = dx("cat", "/var/ossec/logs/alerts/alerts.json").stdout
    rows = []
    for l in out.splitlines():
        try:
            rows.append(json.loads(l))
        except ValueError:
            pass
    return rows


def by_src(rows, ip):
    return [a for a in rows if (a.get("data") or {}).get("srcip") == ip]


def expect(name, cond, detail=""):
    print(("PASS " if cond else "FAIL ") + name + (f"  [{detail}]" if detail else ""), flush=True)
    if not cond:
        FAILS.append(name)


def ids(rows):
    return [a["rule"]["id"] for a in rows]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default="")
    args = ap.parse_args()
    t0 = time.time()

    # ---------------- Fase 1: negatif dulu (sebelum ignore aktif), lalu positif ----------------
    send([ssh_fail("10.10.99.201", 0)])                                       # S1-a satu kegagalan
    send([ssh_fail(f"10.10.99.{211 + i}", i) for i in range(8)])               # S1-e 8 IP berbeda
    send([mt("SCAN", "10.10.99.221", "10.10.20.10", 23) for _ in range(30)])   # S3 port sama berulang
    send([mt("SCAN", f"10.10.99.{150 + i}", "10.10.20.10", 1000 + i) for i in range(20)])  # S3 sumber berbeda
    send([mt("SCAN", "10.10.99.222", "10.10.20.10", 2000 + i) for i in range(14)])          # S3 di bawah ambang
    send([mqtt("10.10.99.224", i) for i in range(9)])                          # S4 di bawah ambang
    send([mqtt(f"10.10.99.{170 + i}", i) for i in range(10)])                  # S4 sumber berbeda
    send([mqtt("10.10.99.226", i, "1:/host/var/log/syslog") for i in range(12)])  # S4 bukan dari log Mosquitto
    send([mt("ICMP", "10.10.99.227", "10.10.20.10") for _ in range(9)])        # S6 di bawah ambang
    send([mt("ICMP", f"10.10.99.{190 + i}", "10.10.20.10") for i in range(12)])  # S6 sumber berbeda
    time.sleep(3)

    send([ssh_fail("10.10.99.253", i) for i in range(10)])                     # S1-b Kali -> Pi, 10 kegagalan
    send([mt("SCAN", "10.10.99.253", "10.10.20.10", p) for p in range(20, 40)])  # S3 20 port berbeda
    send([mqtt("10.10.99.253", i) for i in range(12)])                         # S4 12 koneksi
    send([mt("ICMP", "10.10.99.253", "10.10.20.10") for _ in range(12)])       # S6 12 catatan
    time.sleep(4)
    r = alerts()

    a = by_src(r, "10.10.99.201")
    expect("S1 satu kegagalan login: hanya alert 5760 level 5", ids(a) == ["5760"] and a[0]["rule"]["level"] == 5, str(ids(a)))
    multi = [x for i in range(8) for x in by_src(r, f"10.10.99.{211 + i}")]
    expect("S1 delapan IP berbeda: tidak ada brute force", not ({"5763", "100250", "100251"} & set(ids(multi))), str(sorted(set(ids(multi)))))
    k = by_src(r, "10.10.99.253")
    s1 = [x for x in k if x["rule"]["id"] in ("100250", "100251", "5763")]
    expect("S1 Kali -> Pi: tepat satu alert 100251 level 12", ids(s1) == ["100251"] and s1[0]["rule"]["level"] == 12, str(ids(s1)))
    order = [x["rule"]["id"] for x in k if x["rule"]["id"] in ("5760", "100251")]
    expect("S1 Kali -> Pi: alert korelasi pada kegagalan ke-8", order.index("100251") == 7 if "100251" in order else False, str(order))
    if s1:
        expect("S1 alert memuat previous_output (7 baris bukti)", s1[0].get("previous_output", "").count("\n") == 6, str(s1[0].get("previous_output", "").count("\n") + 1))
        expect("S1 deskripsi memuat IP sumber", "10.10.99.253" in s1[0]["rule"]["description"], s1[0]["rule"]["description"])
        expect("S1 agent pelapor raspi-01 10.10.20.10", s1[0]["agent"].get("name") == "raspi-01" and s1[0]["agent"].get("ip") == "10.10.20.10", str(s1[0]["agent"]))
        expect("S1 MITRE T1110", s1[0]["rule"].get("mitre", {}).get("id") == ["T1110"], str(s1[0]["rule"].get("mitre")))

    expect("S3 port sama berulang: tidak ada scan", "100260" not in ids(by_src(r, "10.10.99.221")), str(ids(by_src(r, "10.10.99.221"))))
    expect("S3 sumber berbeda: tidak ada scan", not any(x["rule"]["id"] == "100260" for i in range(20) for x in by_src(r, f"10.10.99.{150 + i}")))
    expect("S3 14 port: di bawah ambang", "100260" not in ids(by_src(r, "10.10.99.222")))
    s3 = [x for x in k if x["rule"]["id"] == "100260"]
    expect("S3 Kali 20 port: tepat satu alert 100260", len(s3) == 1, str(len(s3)))
    if s3:
        d = s3[0]["data"]
        expect("S3 alert memuat target dan port", d.get("dstip") == "10.10.20.10" and d.get("dstport") == "34" and d.get("protocol") == "TCP", str(d))
        # Wazuh memotong previous_output sekitar 2 KB, jadi hanya sebagian baris bukti yang ikut.
        po = s3[0].get("previous_output", "")
        expect("S3 previous_output memuat baris bukti MikroTik", po.count("\n") >= 9 and "IOTS-SCAN" in po, f"{po.count(chr(10)) + 1} baris")
        expect("S3 MITRE T1046", s3[0]["rule"].get("mitre", {}).get("id") == ["T1046"])

    expect("S4 9 koneksi: di bawah ambang", not ({"100271", "100272"} & set(ids(by_src(r, "10.10.99.224")))))
    expect("S4 sumber berbeda: tidak ada flood", not any(x["rule"]["id"].startswith("10027") for i in range(10) for x in by_src(r, f"10.10.99.{170 + i}")))
    expect("S4 baris serupa di syslog tidak dihitung", not any(x["rule"]["id"].startswith("10027") for x in by_src(r, "10.10.99.226")))
    s4 = [x for x in k if x["rule"]["id"].startswith("10027")]
    expect("S4 Kali 12 koneksi: tepat satu alert 100272 level 12", ids(s4) == ["100272"] and s4[0]["rule"]["level"] == 12, str(ids(s4)))
    if s4:
        expect("S4 alert memuat port broker dan lokasi log", s4[0]["data"].get("dstport") == "1883" and s4[0]["location"].endswith("mosquitto.log"), str(s4[0]["data"]))
        expect("S4 MITRE T1499.002", s4[0]["rule"].get("mitre", {}).get("id") == ["T1499.002"], str(s4[0]["rule"].get("mitre")))

    expect("S6 9 catatan: di bawah ambang", "100280" not in ids(by_src(r, "10.10.99.227")))
    expect("S6 sumber berbeda: tidak ada flood", not any(x["rule"]["id"] == "100280" for i in range(12) for x in by_src(r, f"10.10.99.{190 + i}")))
    s6 = [x for x in k if x["rule"]["id"] == "100280"]
    expect("S6 Kali: tepat satu alert 100280", len(s6) == 1, str(len(s6)))
    if s6:
        expect("S6 alert memuat target", s6[0]["data"].get("dstip") == "10.10.20.10" and s6[0]["data"].get("protocol") == "ICMP", str(s6[0]["data"]))
        expect("S6 MITRE T1498.001", s6[0]["rule"].get("mitre", {}).get("id") == ["T1498.001"])

    expect("Baris penghitung tidak masuk alerts.json", not ({"100261", "100270", "100281"} & set(ids(r))))
    other = [x["rule"]["id"] for x in k if x["rule"]["id"] not in ("5760", "100251", "100260", "100272", "100280")]
    NOTES.append(f"Alert lain dari 10.10.99.253 pada fase 1: {other}")

    # ---------------- Fase 2: setelah jendela ignore 60 detik lewat ----------------
    wait = 62 - (time.time() - t0)
    if wait > 0:
        print(f"... menunggu {wait:.0f} detik agar jendela ignore 60 detik habis", flush=True); time.sleep(wait)
    t1 = time.time()
    send([ssh_invalid("10.10.10.5", i) for i in range(8)])                     # S1-d Mini PC -> Pi (pola 8 Okt)
    send([mqtt("10.10.99.225", i) for i in range(10)], gap=4.0)                 # S4 tersebar 36 detik
    send([mqtt("10.10.30.10", i) for i in range(10)])                          # S4 ESP32 reconnect
    alt = []
    for i in range(40):
        alt.append(mt("SCAN", "10.10.99.223", "10.10.20.10", 3389 if i % 2 else 5900))
    send(alt)                                                                  # S3 dua port bergantian (karakterisasi)
    send([ssh_fail("10.10.99.254", i) for i in range(8)])                      # S1 penyerang kedua dalam 60 detik
    time.sleep(4)
    r = alerts()
    d = [x for x in by_src(r, "10.10.10.5") if x["rule"]["id"] in ("100250", "100251", "5712")]
    expect("S1 Mini PC -> Pi (user tidak ada): tepat satu 100250 level 10", ids(d) == ["100250"] and d[0]["rule"]["level"] == 10, str(ids(d)))
    expect("S4 10 koneksi tersebar 36 detik: tidak ada flood", not any(x["rule"]["id"].startswith("10027") for x in by_src(r, "10.10.99.225")), str(ids(by_src(r, "10.10.99.225"))))
    e = [x for x in by_src(r, "10.10.30.10") if x["rule"]["id"].startswith("10027")]
    expect("S4 ESP32 reconnect: dilaporkan sebagai 100273 level 6", ids(e) == ["100273"] and e[0]["rule"]["level"] == 6, str(ids(e)))
    alt_ids = ids(by_src(r, "10.10.99.223"))
    NOTES.append(f"S3 dua port bergantian 40 kali dalam ~1 detik: {'MEMICU 100260' if '100260' in alt_ids else 'tidak memicu'}")
    second = [x["rule"]["id"] for x in by_src(r, "10.10.99.254")]
    NOTES.append(f"S1 penyerang kedua (10.10.99.254) dalam 60 detik setelah 100250: {sorted(set(second))}")

    # ---------------- Fase 3: brute force ke SSH Mini PC (auth.log host) ----------------
    wait = 62 - (time.time() - t1)
    if wait > 0:
        print(f"... menunggu {wait:.0f} detik", flush=True); time.sleep(wait)
    send([soc_fail("10.10.99.252", i) for i in range(8)])
    time.sleep(4)
    r = alerts()
    m = [x for x in by_src(r, "10.10.99.252") if x["rule"]["id"] in ("100250", "100251", "5712", "5763")]
    expect("S1 Kali -> Mini PC (auth.log host): tepat satu 100251", ids(m) == ["100251"], str(ids(m)))
    if m:
        # Cap waktu ISO (rsyslog Ubuntu 24.04) tidak menghasilkan predecoder.hostname. Nama host hanya ada di full_log,
        # dan agent.name untuk 000 adalah hostname container manager, bukan host yang diserang.
        expect("S1 Mini PC: agent 000, host iotshield-soc hanya di full_log", m[0]["agent"]["id"] == "000" and "hostname" not in m[0].get("predecoder", {}) and m[0]["full_log"].split()[1] == "iotshield-soc", str(m[0]["agent"]))

    allid = [x["id"] for x in r]
    expect("Tidak ada ID alert ganda di alerts.json", len(allid) == len(set(allid)), f"{len(allid)} alert")
    for n in NOTES:
        print("NOTE", n)
    if args.out:
        keep = [x for x in r if (x.get("data") or {}).get("srcip")]
        open(args.out, "w").write("\n".join(json.dumps(x) for x in keep) + "\n")
        print(f"alerts tersimpan: {args.out} ({len(keep)} baris)")
    print("SEMUA LOLOS" if not FAILS else f"GAGAL: {len(FAILS)}")
    sys.exit(1 if FAILS else 0)


if __name__ == "__main__":
    main()
