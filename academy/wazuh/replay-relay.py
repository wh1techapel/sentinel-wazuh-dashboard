#!/usr/bin/env python3
"""Relay event latihan Wazuh Academy (PoC Tahap 3, ADR-19).

Berjalan di dalam container wazuh-academy sebagai layanan s6 (pengguna wazuh). Mendengarkan di satu soket datagram
(/academy-relay/sock/in) yang hanya dibagi dengan container Replay Engine, memeriksa setiap pesan, lalu meneruskannya ke
antrean analisis Wazuh (/var/ossec/queue/sockets/queue). Dengan begitu Replay Engine tidak pernah melihat soket kendali
Wazuh lain (control, com, wdb, ...), dan meski engine disusupi, yang bisa masuk ke Wazuh hanya event dari host lab di
allowlist, dengan berkas log yang diizinkan, panjang terbatas, dan laju terbatas.

Format pesan yang diterima (sama dengan pesan agent ke analysisd):
  1:[<id agent>] (<nama>) <ip>-><berkas log>:<baris log>
"""
import json
import os
import re
import socket
import sys
import time

LISTEN = os.environ.get("RELAY_SOCKET", "/academy-relay/sock/in")
STATUS = os.path.join(os.path.dirname(LISTEN), "status.json")   # dibaca engine: apakah analysisd menerima event
QUEUE = "/var/ossec/queue/sockets/queue"
INVENTORY = os.environ.get("RELAY_INVENTORY", "/academy-relay/lab-hosts.json")
ALLOWED_LOGS = {"/var/log/auth.log", "/var/log/syslog", "/var/log/secure", "journald"}
MAX_LINE = 2048
RATE = 20.0          # event per detik (token bucket)
BURST = 40
MSG_RE = re.compile(r"^1:\[(\d{3})\] \(([A-Za-z0-9._-]{1,64})\) (\d{1,3}(?:\.\d{1,3}){3})->([^:]{1,128}):(.+)$", re.S)


def log(msg):
    print(f"academy-relay: {msg}", flush=True)


def write_status(stats, queue_ok):
    tmp = STATUS + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dict(stats, queue_ok=queue_ok, ts=int(time.time())), f)
    os.chmod(tmp, 0o640)
    os.replace(tmp, STATUS)


def queue_alive():
    probe = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
    try:
        probe.connect(QUEUE)
        return True
    except OSError:
        return False
    finally:
        probe.close()


def allowlist():
    hosts = json.load(open(INVENTORY, encoding="utf-8"))["hosts"]
    return {(h["agent_id"], h["name"], h["ip"]) for h in hosts}


def main():
    allowed = allowlist()
    try:
        os.unlink(LISTEN)
    except FileNotFoundError:
        pass
    srv = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
    srv.bind(LISTEN)
    os.chmod(LISTEN, 0o660)
    out = None
    tokens, last = float(BURST), time.monotonic()
    stats = {"forwarded": 0, "rejected": 0, "rate_limited": 0, "queue_errors": 0}
    report_at = time.monotonic() + 60
    status_at = 0.0
    log(f"listening on {LISTEN}; {len(allowed)} lab host(s) allowed")
    while True:
        srv.settimeout(5.0)
        try:
            data = srv.recv(MAX_LINE + 256)
        except socket.timeout:
            data = None
        now = time.monotonic()
        if now >= report_at:
            log(" ".join(f"{k}={v}" for k, v in stats.items()))
            report_at = now + 60
        if now >= status_at:
            write_status(stats, queue_alive())
            status_at = now + 5
        if data is None:
            continue
        tokens = min(BURST, tokens + (now - last) * RATE)
        last = now
        if tokens < 1:
            stats["rate_limited"] += 1
            continue
        tokens -= 1
        try:
            msg = data.decode("utf-8")
        except UnicodeDecodeError:
            stats["rejected"] += 1
            continue
        m = MSG_RE.match(msg)
        if not m or (m.group(1), m.group(2), m.group(3)) not in allowed or m.group(4) not in ALLOWED_LOGS \
                or len(m.group(5)) > MAX_LINE or "\n" in m.group(5):
            stats["rejected"] += 1
            continue
        for attempt in range(2):
            try:
                if out is None:
                    out = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
                    out.connect(QUEUE)
                out.send(data)
                stats["forwarded"] += 1
                break
            except OSError as e:
                if out:
                    out.close()
                out = None
                if attempt == 1:
                    stats["queue_errors"] += 1
                    log(f"analysisd queue unavailable: {e}")
                else:
                    time.sleep(0.5)


if __name__ == "__main__":
    sys.exit(main())
