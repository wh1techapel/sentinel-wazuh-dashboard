#!/usr/bin/env python3
"""SENTINEL Academy Attack Replay Engine (Tahap 3, ADR-18 sampai ADR-22).

Memutar skenario dari pustaka yang disetujui menjadi baris log sintetis, lalu mengirimkannya ke Wazuh Academy lewat
relay (atau langsung ke antrean analisis) dengan pesan berformat agent, persis seperti event dari agent lab.
Wazuh yang membuat alert (decode, rule, korelasi); engine ini tidak pernah menulis alert sendiri.

Batas yang ditegakkan di sini (visi §7.4–7.5):
- hanya skenario di folder scenarios/ dan host di lab-hosts.json (allowlist); tidak ada target, IP, atau perintah bebas;
- satu penulis untuk semua sesi, laju dibatasi; bawaannya satu sesi pada satu waktu dengan jeda isolasi antarsesi
  (REPLAY_ISOLATION_S), karena jendela korelasi rule Wazuh berlaku global, bukan per sesi;
- setiap baris yang dikirim dicatat di ledger sesi (JSONL), sehingga alert bisa dicocokkan ke sesi tanpa penanda di log.

Mode `serve` (dipakai SENTINEL Academy) tidak punya jaringan, port, atau token. Backend menulis permintaan ke folder
spool, engine membalas lewat folder sesi:
  jobs/<sesi>.json      permintaan: {"session", "scenario", "speed", "class_id", "requested_by", "requested_at"}
  jobs/<sesi>.stop      hentikan satu sesi
  jobs/STOP-ALL         hentikan semua sesi yang diminta sebelum waktu berkas ini
  sessions/<sesi>.jsonl        ledger (header berisi parameter dan ground truth hasil resolusi)
  sessions/<sesi>.status.json  status: running | done | stopped | failed | rejected
  sessions/<sesi>.verify.json  hasil pencocokan alert Wazuh dengan ledger dan alert yang diharapkan
  sessions/engine.json         detak engine, sesi aktif, antrean, status Wazuh Academy (dari relay)
  sessions/catalog.json        pustaka skenario untuk GUI guru

Hanya pustaka standar Python 3. Dijalankan dengan Python bawaan image wazuh-manager (tanpa image baru).

  engine.py list
  engine.py plan   <skenario> [--seed N]
  engine.py run    <skenario> --session ID [--speed normal|cepat|uji] [--seed N] [--dry-run]
  engine.py verify --session ID --alerts /path/alerts.json [--wait S]
  engine.py serve
"""
import argparse
import datetime as dt
import hashlib
import json
import os
import random
import re
import socket
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SPEEDS = {"normal": 1.0, "cepat": 0.25, "uji": 0.04}
MAX_EVENTS = 2000                                               # batas ukuran satu sesi
SESSION_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$")
PLACEHOLDER = re.compile(r"\{([a-z_]+)\}")
STATES_FINAL = ("done", "stopped", "failed", "rejected")


class ReplayError(Exception):
    pass


class Config:
    """Konfigurasi dari environment; tes membuat objek ini langsung."""

    def __init__(self, env=None, **over):
        env = os.environ if env is None else env
        self.scenarios = env.get("REPLAY_SCENARIOS", os.path.join(HERE, "scenarios"))
        self.inventory = env.get("REPLAY_INVENTORY", os.path.join(HERE, "lab-hosts.json"))
        self.queue = env.get("WAZUH_QUEUE", "/var/ossec/queue/sockets/queue")
        # Bila engine menulis lewat relay Wazuh Academy (ADR-19), relay melaporkan apakah analysisd menerima event.
        self.relay_status = env.get("RELAY_STATUS", "")
        self.data = env.get("REPLAY_DATA", "/data")
        self.jobs = env.get("REPLAY_JOBS", "/jobs")
        self.alerts = env.get("REPLAY_ALERTS", "/wazuh-alerts/alerts.json")
        self.speeds = [s for s in env.get("REPLAY_SPEEDS", "normal,cepat").split(",") if s in SPEEDS] or ["normal"]
        # Satu sesi pada satu waktu, dengan jeda isolasi: atribut `ignore` dan jendela korelasi rule Wazuh berlaku global
        # (bukan per IP), jadi sesi yang tumpang tindih saling menghilangkan alert korelasi (ADR-25).
        self.max_active = int(env.get("REPLAY_MAX_ACTIVE", "1"))
        self.isolation_s = float(env.get("REPLAY_ISOLATION_S", "300"))
        self.min_gap = float(env.get("REPLAY_MIN_GAP_S", "0.05"))     # batas laju: maksimal 20 event/detik
        self.verify_wait = float(env.get("REPLAY_VERIFY_WAIT_S", "90"))
        self.scan_every = float(env.get("REPLAY_SCAN_S", "1.0"))
        for k, v in over.items():
            setattr(self, k, v)

    @property
    def sessions(self):
        return os.path.join(self.data, "sessions")


def load_json(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def write_json(path, doc):
    """Tulis atomik (tmp lalu rename) supaya pembaca tidak pernah melihat berkas setengah jadi."""
    tmp = f"{path}.tmp{os.getpid()}"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(doc, f, ensure_ascii=False)
    os.replace(tmp, path)


def utcnow():
    return dt.datetime.now(dt.timezone.utc)


def scenarios(cfg):
    out = {}
    for name in sorted(os.listdir(cfg.scenarios)):
        if name.endswith(".json"):
            s = load_json(os.path.join(cfg.scenarios, name))
            out[s["id"]] = s
    return out


def inventory(cfg):
    inv = load_json(cfg.inventory)
    return {h["key"]: h for h in inv["hosts"]}, inv.get("pools", {})


def resolve_params(scn, pools, rng):
    """Nilai per sesi. Hanya dari pool, daftar pilihan, atau rentang yang ditulis di skenario."""
    p = {}
    for key, spec in scn.get("params", {}).items():
        if "value" in spec:
            p[key] = spec["value"]
        elif "choice" in spec:
            p[key] = rng.choice(spec["choice"])
        elif "int" in spec:
            lo, hi = spec["int"]
            p[key] = rng.randint(lo, hi)
        elif "hex" in spec:
            p[key] = "".join(rng.choice("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/") for _ in range(spec["hex"]))
        elif "pool" in spec:
            if spec["pool"] not in pools:
                raise ReplayError(f"pool {spec['pool']} tidak ada di lab-hosts.json")
            pool = pools[spec["pool"]]
            p[key] = f'{pool["prefix"]}{rng.randint(pool["first"], pool["last"])}'
        else:
            raise ReplayError(f"parameter {key}: jenis tidak dikenal")
    return p


def render(template, ctx):
    def sub(m):
        k = m.group(1)
        if k not in ctx:
            raise ReplayError(f"placeholder {{{k}}} tidak punya nilai")
        return str(ctx[k])
    return PLACEHOLDER.sub(sub, template)


def build_plan(cfg, scn, seed):
    """Rencana konkret: daftar event berurutan dengan offset detik (kecepatan normal)."""
    hosts, pools = inventory(cfg)
    rng = random.Random(seed)
    params = resolve_params(scn, pools, rng)
    role_hosts = {}
    for role, key in scn["hosts"].items():
        if key not in hosts:
            raise ReplayError(f"host {key} tidak ada di allowlist lab-hosts.json")
        role_hosts[role] = hosts[key]
    params.update({f"{r}_name": h["name"] for r, h in role_hosts.items()})
    used_pids, used_ports = set(), set()

    def uniq(pool, lo, hi):
        while True:
            v = rng.randint(lo, hi)
            if v not in pool:
                pool.add(v)
                return v

    events = []
    for si, step in enumerate(scn["steps"]):
        if step["host"] not in role_hosts:
            raise ReplayError(f"langkah {si}: host {step['host']} tidak didefinisikan di skenario")
        host = role_hosts[step["host"]]
        items = scn["lists"][step["for_each"]] if "for_each" in step else [None] * int(step.get("repeat", 1))
        for i, item in enumerate(items):
            ctx = dict(params, item=item, pid=uniq(used_pids, 30000, 60000), port=uniq(used_ports, 32768, 60999))
            at = float(step["at"]) + i * float(step.get("every", 0))
            for line in step["lines"]:
                events.append({"at": at, "step": si, "phase": step["phase"], "host": host["key"],
                               "log": step["log"], "text": render(line, ctx)})
    events.sort(key=lambda e: e["at"])  # stabil: urutan baris dalam satu langkah tetap
    if len(events) > MAX_EVENTS:
        raise ReplayError(f"skenario terlalu besar ({len(events)} event)")
    truth = {k: render(v, params) for k, v in scn.get("ground_truth", {}).items()}
    return {"params": params, "events": events, "ground_truth": truth, "hosts": role_hosts}


def syslog_ts(now_utc, offset):
    sign = 1 if offset[0] == "+" else -1
    h, m = offset[1:].split(":")
    local = now_utc + sign * dt.timedelta(hours=int(h), minutes=int(m))
    return f"{local.strftime('%b')} {local.day:>2} {local.strftime('%H:%M:%S')}"


class QueueWriter:
    """Satu soket datagram ke relay (atau analysisd). Gagal terhubung = Wazuh Academy tidak menerima event."""

    def __init__(self, path):
        self.path = path
        self.sock = None

    def send(self, msg):
        for attempt in range(3):
            try:
                if self.sock is None:
                    self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
                    self.sock.connect(self.path)
                self.sock.send(msg.encode("utf-8"))
                return
            except OSError as e:
                if self.sock:
                    self.sock.close()
                self.sock = None
                if attempt == 2:
                    raise ReplayError(f"Wazuh Academy tidak menerima event: {e}") from e
                time.sleep(0.5)


def relay_status(cfg, newer_than=0.0, wait=0.0):
    """Status relay terbaru (None tanpa relay). Menunggu sampai status lebih baru dari `newer_than`."""
    if not cfg.relay_status:
        return None
    deadline = time.time() + wait
    while True:
        try:
            st = load_json(cfg.relay_status)
        except (OSError, ValueError):
            st = None
        if st and st.get("ts", 0) > newer_than:
            return st
        if time.time() >= deadline:
            return st
        time.sleep(1)


def relay_ok(st):
    return st is not None and bool(st.get("queue_ok")) and time.time() - st.get("ts", 0) <= 20


class SessionRun:
    """Satu sesi replay: rencana, ledger, dan status. Engine mengirim event semua sesi lewat satu penulis."""

    def __init__(self, cfg, scn, session, speed, seed=None, meta=None, dry_run=False):
        if not SESSION_RE.match(session):
            raise ReplayError("id sesi hanya huruf, angka, - dan _ (maks. 48)")
        if speed not in SPEEDS:
            raise ReplayError(f"kecepatan {speed} tidak dikenal")
        self.cfg, self.scn, self.session, self.speed = cfg, scn, session, speed
        self.seed = seed if seed is not None else int(hashlib.sha256(session.encode()).hexdigest()[:8], 16)
        self.plan = build_plan(cfg, scn, self.seed)
        self.events = self.plan["events"]
        self.factor = SPEEDS[speed]
        self.meta = meta or {}
        self.dry_run = dry_run
        self.idx = 0
        self.phase = None
        self.state = "running"
        self.note = ""
        self.relay = None
        self.started = None
        self.started_iso = None
        self.ended_iso = None
        self.last_status = 0.0
        os.makedirs(cfg.sessions, exist_ok=True)
        self.ledger_path = os.path.join(cfg.sessions, f"{session}.jsonl")
        self.status_path = os.path.join(cfg.sessions, f"{session}.status.json")
        try:
            self.ledger = open(self.ledger_path, "x", encoding="utf-8")   # x: satu id sesi hanya sekali
        except FileExistsError:
            raise ReplayError(f"sesi {session} sudah pernah dijalankan; pakai id sesi baru") from None
        try:
            self.alerts_offset = os.path.getsize(cfg.alerts)
        except OSError:
            self.alerts_offset = 0

    def start(self):
        self.relay0 = None if self.dry_run else relay_status(self.cfg)
        self.started = time.time()
        self.started_iso = utcnow().isoformat()
        self.ledger.write(json.dumps({
            "type": "session", "session": self.session, "scenario": self.scn["id"], "version": self.scn["version"],
            "title": self.scn.get("title"), "speed": self.speed, "seed": self.seed, "started_at": self.started_iso,
            "hosts": {k: {"name": h["name"], "agent_id": h["agent_id"], "ip": h["ip"]} for k, h in self.plan["hosts"].items()},
            "params": self.plan["params"], "ground_truth": self.plan["ground_truth"],
            "alerts_offset": self.alerts_offset, "dry_run": self.dry_run, **self.meta,
        }, ensure_ascii=False) + "\n")
        self.ledger.flush()
        if self.relay0 is not None and not relay_ok(self.relay0):
            self.finish("failed", "Wazuh Academy tidak menerima event (relay melaporkan antrean analisis tidak tersedia)")
            return False
        self.write_status()
        return True

    @property
    def sent(self):
        return self.idx

    def due(self):
        return self.started + self.events[self.idx]["at"] * self.factor

    def done(self):
        return self.idx >= len(self.events)

    def send_next(self, writer):
        e = self.events[self.idx]
        host = self.plan["hosts"][next(r for r, h in self.plan["hosts"].items() if h["key"] == e["host"])]
        now = utcnow()
        line = f'{syslog_ts(now, host["utc_offset"])} {host["name"]} {e["text"]}'
        msg = f'1:[{host["agent_id"]}] ({host["name"]}) {host["ip"]}->{e["log"]}:{line}'
        if writer is not None:
            writer.send(msg)
        self.ledger.write(json.dumps({"type": "event", "seq": self.idx, "sent_at": now.isoformat(), "step": e["step"],
                                      "phase": e["phase"], "agent": host["name"], "location": e["log"],
                                      "full_log": line}, ensure_ascii=False) + "\n")
        self.ledger.flush()
        self.phase = e["phase"]
        self.idx += 1

    def status_doc(self):
        return {"session": self.session, "scenario": self.scn["id"], "version": self.scn["version"],
                "speed": self.speed, "state": self.state, "sent": self.sent, "total": len(self.events),
                "phase": self.phase, "started_at": self.started_iso, "ended_at": self.ended_iso,
                "note": self.note, "relay": self.relay, "updated_at": utcnow().isoformat(), **self.meta}

    def write_status(self):
        write_json(self.status_path, self.status_doc())
        self.last_status = time.time()

    def relay_check(self, st1):
        """Selisih penghitung relay selama sesi. Event yang ditolak, dibatasi, atau gagal masuk analysisd membuat sesi
        gagal. Dengan beberapa sesi bersamaan selisihnya ikut menghitung sesi lain, jadi hasilnya berhati-hati."""
        relay = {k: (st1 or {}).get(k, 0) - self.relay0.get(k, 0)
                 for k in ("forwarded", "rejected", "rate_limited", "queue_errors")}
        relay["queue_ok"] = bool(st1 and st1.get("queue_ok"))
        bad = (relay["rejected"] or relay["rate_limited"] or relay["queue_errors"]
               or relay["forwarded"] < self.sent or not relay["queue_ok"])
        return relay, bad

    def finish(self, state, note="", check_relay=True):
        if self.state in STATES_FINAL:
            return
        if check_relay and self.relay0 is not None and state != "failed":
            self.relay, bad = self.relay_check(relay_status(self.cfg, newer_than=time.time() + 0.5, wait=12))
            if bad:
                state, note = "failed", "Sebagian event tidak sampai ke analysisd Wazuh Academy" + (f"; {note}" if note else "")
        self.state, self.note = state, note
        self.ended_ts = time.time()
        self.ended_iso = utcnow().isoformat()
        self.ledger.write(json.dumps({"type": "end", "state": state, "note": note, "sent": self.sent,
                                      "total": len(self.events), "relay": self.relay, "ended_at": self.ended_iso},
                                     ensure_ascii=False) + "\n")
        self.ledger.close()
        self.write_status()


def read_ledger(path):
    rows = []
    with open(path, encoding="utf-8") as f:
        for raw in f:
            try:
                rows.append(json.loads(raw))
            except ValueError:
                pass
    head = rows[0] if rows and rows[0].get("type") == "session" else None
    events = [r for r in rows if r.get("type") == "event"]
    end = next((r for r in rows if r.get("type") == "end"), None)
    return head, events, end


def read_alerts(path, offset=0):
    """Alert dari alerts.json mulai offset (awal sesi). Bila berkas lebih kecil (dirotasi), baca dari awal."""
    try:
        size = os.path.getsize(path)
    except OSError:
        return []
    out = []
    with open(path, "rb") as f:
        if 0 < offset <= size:
            f.seek(offset)
        for raw in f:
            try:
                out.append(json.loads(raw))
            except ValueError:
                continue
    return out


def verify_report(scn, head, events, end, alerts):
    """Cocokkan alert Wazuh ke sesi: agent dan full_log sama persis dengan baris yang dikirim."""
    by_line = {(e["agent"], e["full_log"]): e for e in events}
    matched = []
    for a in alerts:
        e = by_line.get(((a.get("agent") or {}).get("name"), a.get("full_log")))
        if e:
            matched.append((e, a))
    counts = {}
    for _, a in matched:
        counts[a["rule"]["id"]] = counts.get(a["rule"]["id"], 0) + 1
    checks = []
    for exp in scn.get("expected_alerts", []):
        got = counts.get(exp["rule"], 0)
        ok = got >= exp.get("min", 1) and got <= exp.get("max", 10 ** 9)
        checks.append({"rule": exp["rule"], "why": exp.get("why", ""), "min": exp.get("min", 1),
                       "max": exp.get("max"), "got": got, "ok": ok})
    lines_with_alert = {e["seq"] for e, _ in matched}
    rules = {}
    for _, a in matched:
        r = a["rule"]
        rules[r["id"]] = {"rule": r["id"], "level": r.get("level"), "description": r.get("description"),
                          "count": counts[r["id"]]}
    return {
        "session": head["session"], "scenario": head["scenario"],
        "state": end and end.get("state"), "sent": end and end.get("sent"), "total": len(events) if not end else end.get("total"),
        "alerts_matched": len(matched), "lines_with_alert": len(lines_with_alert), "lines_total": len(events),
        "by_rule": dict(sorted(counts.items())), "rules": sorted(rules.values(), key=lambda x: (-(x["level"] or 0), x["rule"])),
        "expected": checks, "ok": bool(checks) and all(c["ok"] for c in checks),
        "silent_lines": [e["full_log"] for e in events if e["seq"] not in lines_with_alert][:20],
        "checked_at": utcnow().isoformat(),
    }


def catalog_doc(cfg):
    out = []
    for s in scenarios(cfg).values():
        try:
            plan = build_plan(cfg, s, 1)
        except ReplayError as e:
            print(f"replay: skenario {s['id']} tidak valid: {e}", file=sys.stderr)
            continue
        phases = []
        for e in plan["events"]:
            if e["phase"] not in phases:
                phases.append(e["phase"])
        out.append({
            "id": s["id"], "version": s["version"], "title": s["title"], "summary": s.get("summary", ""),
            "learning_goals": s.get("learning_goals", []), "mitre": s.get("mitre", []),
            "difficulty": s.get("difficulty"), "duration_min": s.get("duration_min", {}),
            "events": len(plan["events"]), "phases": phases,
            "hosts": [h["name"] for h in plan["hosts"].values()],
            "expected_alerts": s.get("expected_alerts", []), "reset": s.get("reset", ""),
        })
    return {"scenarios": out, "speeds": cfg.speeds, "generated_at": utcnow().isoformat()}


# ── CLI ──────────────────────────────────────────────────────────────────────

def cmd_list(cfg, _args):
    for s in scenarios(cfg).values():
        print(f'{s["id"]}  v{s["version"]}  [{s["difficulty"]}]  {s["title"]}  '
              f'(normal {s["duration_min"]["normal"]} mnt, {len(s["steps"])} langkah)')


def cmd_plan(cfg, args):
    scn = scenarios(cfg).get(args.scenario) or sys.exit(f"skenario {args.scenario} tidak ada")
    plan = build_plan(cfg, scn, args.seed)
    print(json.dumps({"params": plan["params"], "ground_truth": plan["ground_truth"]}, ensure_ascii=False, indent=1))
    for e in plan["events"]:
        print(f'{e["at"]:7.1f}s  {e["phase"]:<17} {e["host"]}  {e["text"]}')


def cmd_run(cfg, args):
    scn = scenarios(cfg).get(args.scenario) or sys.exit(f"skenario {args.scenario} tidak ada")
    run = SessionRun(cfg, scn, args.session, args.speed, seed=args.seed, dry_run=args.dry_run)
    writer = None if args.dry_run else QueueWriter(cfg.queue)
    if run.start():
        last = 0.0
        try:
            while not run.done():
                wait = max(run.due(), last + cfg.min_gap) - time.time()
                if wait > 0:
                    time.sleep(wait)
                run.send_next(writer)
                last = time.time()
                if time.time() - run.last_status >= 1.0:
                    run.write_status()
            run.finish("done")
        except ReplayError as err:
            run.finish("failed", str(err))
        except KeyboardInterrupt:
            run.finish("stopped", "Dihentikan dari CLI")
    print(json.dumps({"session": run.session, "state": run.state, "note": run.note, "sent": run.sent,
                      "total": len(run.events), "seconds": round(time.time() - run.started, 1), "relay": run.relay,
                      "ledger": run.ledger_path}, ensure_ascii=False))
    return 0 if run.state == "done" else 1


def cmd_verify(cfg, args):
    head, events, end = read_ledger(os.path.join(cfg.sessions, f"{args.session}.jsonl"))
    scn = scenarios(cfg)[head["scenario"]]
    deadline = time.time() + args.wait
    while True:
        report = verify_report(scn, head, events, end, read_alerts(args.alerts, head.get("alerts_offset", 0)))
        if report["ok"] or time.time() >= deadline:
            break
        time.sleep(2)
    print(json.dumps(report, ensure_ascii=False, indent=1))
    return 0 if report["ok"] else 1


# ── serve: satu penulis untuk semua sesi, permintaan lewat folder spool ─────

class Server:
    def __init__(self, cfg):
        self.cfg = cfg
        self.writer = QueueWriter(cfg.queue)
        self.active = {}          # sesi -> SessionRun
        self.known = set()        # sesi yang sudah punya status akhir atau sedang berjalan
        self.verifying = {}       # sesi -> (batas waktu, skenario)
        self.last_send = 0.0
        self.next_scan = 0.0
        self.last_beat = 0.0
        self.stop_all_at = self._stop_all_mtime()   # STOP-ALL lama tidak menghentikan sesi baru
        self.catalog = {}
        self.pending = []         # sesi yang antre, urut waktu permintaan
        self.isolation_until = 0.0

    def _stop_all_mtime(self):
        try:
            return os.path.getmtime(os.path.join(self.cfg.jobs, "STOP-ALL"))
        except OSError:
            return 0.0

    def _reject(self, session, note, job=None):
        meta = {k: job.get(k) for k in ("class_id", "requested_by", "requested_at")} if isinstance(job, dict) else {}
        write_json(os.path.join(self.cfg.sessions, f"{session}.status.json"), {
            "session": session, "scenario": (job or {}).get("scenario") if isinstance(job, dict) else None,
            "state": "rejected", "sent": 0, "total": 0, "note": note, "updated_at": utcnow().isoformat(), **meta})
        self.known.add(session)

    def _job_time(self, job):
        try:
            return dt.datetime.fromisoformat(str(job.get("requested_at")).replace("Z", "+00:00")).timestamp()
        except ValueError:
            return 0.0

    def scan(self):
        cfg = self.cfg
        try:
            names = sorted(os.listdir(cfg.jobs))
        except OSError:
            names = []
        ready = []
        library = scenarios(cfg)
        stop_all = self._stop_all_mtime()
        if stop_all > self.stop_all_at:
            for key in list(self.active):
                self._end(key, "stopped", "Dihentikan admin (hentikan semua sesi)")
            self.stop_all_at = stop_all
        for name in names:
            if name.endswith(".stop"):
                key = name[:-5]
                if key in self.active:
                    self._end(key, "stopped", "Dihentikan guru")
        for name in names:
            if not name.endswith(".json"):
                continue
            key = name[:-5]
            if key in self.known or key in self.active:
                continue
            if os.path.exists(os.path.join(cfg.sessions, f"{key}.status.json")):
                self.known.add(key)
                continue
            if not SESSION_RE.match(key):
                self.known.add(key)   # backend tidak pernah menulis nama seperti ini; abaikan
                continue
            try:
                job = load_json(os.path.join(cfg.jobs, name))
            except (OSError, ValueError):
                continue   # mungkin sedang ditulis; coba lagi di putaran berikutnya
            if not isinstance(job, dict) or job.get("session") != key:
                self._reject(key, "Permintaan tidak valid", job)
                continue
            if self.stop_all_at and self._job_time(job) and self._job_time(job) <= self.stop_all_at:
                self._reject(key, "Dihentikan admin sebelum mulai (hentikan semua sesi)", job)
                continue
            if os.path.exists(os.path.join(cfg.jobs, f"{key}.stop")):
                self._reject(key, "Dihentikan guru sebelum mulai", job)
                continue
            if job.get("speed") not in cfg.speeds:
                self._reject(key, f"Kecepatan {job.get('speed')} tidak diizinkan", job)
                continue
            scn = library.get(job.get("scenario"))
            if not scn:
                self._reject(key, "Skenario tidak ada di pustaka", job)
                continue
            ready.append((self._job_time(job), key, job, scn))
        ready.sort(key=lambda r: (r[0], r[1]))
        self.pending = [key for _, key, _, _ in ready]
        for _, key, job, scn in ready:
            if len(self.active) >= cfg.max_active or time.time() < self.isolation_until:
                break   # tetap antre: sesi lain berjalan, atau jeda isolasi belum lewat
            meta = {k: job.get(k) for k in ("class_id", "requested_by", "requested_at")}
            try:
                run = SessionRun(cfg, scn, key, job["speed"], meta=meta)
            except ReplayError as e:
                self._reject(key, str(e), job)
                self.pending.remove(key)
                continue
            self.known.add(key)
            self.pending.remove(key)
            if run.start():
                self.active[key] = run
            else:
                self.verifying[key] = (time.time() + 1, scn, None)

    def _end(self, key, state, note=""):
        run = self.active.pop(key)
        gap = float(run.scn.get("isolation_s", self.cfg.isolation_s))
        self.isolation_until = max(self.isolation_until, time.time() + gap)
        # Cek relay ditunda ke tahap verifikasi supaya penulis tunggal tidak tertahan menunggu status relay.
        run.finish(state, note, check_relay=False)
        wait = self.cfg.verify_wait if run.state == "done" else min(15.0, self.cfg.verify_wait)
        self.verifying[key] = (time.time() + wait, run.scn, run)

    def verify_pending(self):
        for key, (deadline, scn, run) in list(self.verifying.items()):
            path = os.path.join(self.cfg.sessions, f"{key}.jsonl")
            try:
                head, events, end = read_ledger(path)
            except OSError:
                self.verifying.pop(key)
                continue
            report = verify_report(scn, head, events, end, read_alerts(self.cfg.alerts, head.get("alerts_offset", 0)))
            if not (report["ok"] or time.time() >= deadline):
                continue
            if run is not None and run.relay0 is not None and run.state != "failed":
                st = relay_status(self.cfg)
                # Relay menulis statusnya berkala; hanya status yang ditulis setelah sesi berakhir yang memuat semua event.
                if (st is None or st.get("ts", 0) <= run.ended_ts + 1) and time.time() < deadline + 15:
                    continue
                run.relay, bad = run.relay_check(st)
                report["relay"] = run.relay
                if bad:
                    run.state = "failed"
                    run.note = "Sebagian event tidak sampai ke analysisd Wazuh Academy" + (f"; {run.note}" if run.note else "")
                run.write_status()
            write_json(os.path.join(self.cfg.sessions, f"{key}.verify.json"), report)
            self.verifying.pop(key)

    def recover(self):
        """Sesi yang masih tercatat berjalan saat engine mulai berarti engine sempat berhenti di tengah sesi."""
        for name in os.listdir(self.cfg.sessions):
            if not name.endswith(".status.json"):
                continue
            path = os.path.join(self.cfg.sessions, name)
            try:
                st = load_json(path)
            except (OSError, ValueError):
                continue
            if st.get("state") == "running":
                st.update(state="failed", note="Replay Engine berhenti saat sesi berjalan", ended_at=utcnow().isoformat(),
                          updated_at=utcnow().isoformat())
                write_json(path, st)
            try:
                ended = dt.datetime.fromisoformat(str(st.get("ended_at")).replace("Z", "+00:00")).timestamp()
            except ValueError:
                continue
            if st.get("sent"):
                self.isolation_until = max(self.isolation_until, ended + self.cfg.isolation_s)

    def heartbeat(self):
        st = relay_status(self.cfg)
        write_json(os.path.join(self.cfg.sessions, "engine.json"), {
            "ts": int(time.time()), "pid": os.getpid(), "max_active": self.cfg.max_active, "speeds": self.cfg.speeds,
            "active": [{"session": k, "scenario": r.scn["id"], "sent": r.sent, "total": len(r.events), "phase": r.phase}
                       for k, r in self.active.items()],
            "queue": list(self.pending),
            "isolation_s": self.cfg.isolation_s,
            "next_start_at": (dt.datetime.fromtimestamp(self.isolation_until, dt.timezone.utc).isoformat()
                              if self.isolation_until > time.time() else None),
            "relay": None if st is None else {"queue_ok": relay_ok(st), "ts": st.get("ts")},
        })
        self.last_beat = time.time()

    def step(self):
        """Satu putaran loop; dipisah agar bisa diuji tanpa proses berjalan selamanya."""
        now = time.time()
        if now >= self.next_scan:
            self.scan()
            self.verify_pending()
            if now - self.last_beat >= 2.0:
                self.heartbeat()
            self.next_scan = now + self.cfg.scan_every
        if not self.active:
            time.sleep(max(0.02, min(0.25, self.next_scan - time.time())))
            return
        key, run = min(self.active.items(), key=lambda kv: kv[1].due())
        t = max(run.due(), self.last_send + self.cfg.min_gap)
        if t > now:
            time.sleep(max(0.005, min(t - now, self.next_scan - now, 0.25)))
            return
        try:
            run.send_next(self.writer)
        except ReplayError as err:
            self._end(key, "failed", str(err))
            return
        self.last_send = time.time()
        if run.done():
            self._end(key, "done")
        elif self.last_send - run.last_status >= 1.0:
            run.write_status()

    def prepare(self):
        os.makedirs(self.cfg.sessions, exist_ok=True)
        self.recover()
        write_json(os.path.join(self.cfg.sessions, "catalog.json"), catalog_doc(self.cfg))
        self.heartbeat()

    def close(self):
        for run in self.active.values():
            if not run.ledger.closed:
                run.ledger.close()
        if self.writer.sock:
            self.writer.sock.close()
            self.writer.sock = None

    def serve(self, should_stop=lambda: False):
        self.prepare()
        print(f"replay: serve, {len(scenarios(self.cfg))} skenario, kecepatan {','.join(self.cfg.speeds)}, "
              f"maks {self.cfg.max_active} sesi, jeda isolasi {self.cfg.isolation_s:.0f} detik", flush=True)
        while not should_stop():
            self.step()
        for key in list(self.active):
            self._end(key, "stopped", "Replay Engine dihentikan")
        self.close()


def cmd_serve(cfg, _args):
    os.umask(0o027)   # berkas sesi: pemilik engine, grup wazuh (backend membaca lewat grup), bukan untuk umum
    Server(cfg).serve()
    return 0


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    p = sub.add_parser("plan"); p.add_argument("scenario"); p.add_argument("--seed", type=int, default=1)
    r = sub.add_parser("run"); r.add_argument("scenario"); r.add_argument("--session", required=True)
    r.add_argument("--speed", choices=SPEEDS, default="normal"); r.add_argument("--seed", type=int)
    r.add_argument("--dry-run", action="store_true")
    v = sub.add_parser("verify"); v.add_argument("--session", required=True); v.add_argument("--alerts", required=True)
    v.add_argument("--wait", type=float, default=0)
    sub.add_parser("serve")
    args = ap.parse_args()
    cfg = Config()
    try:
        return {"list": cmd_list, "plan": cmd_plan, "run": cmd_run, "verify": cmd_verify, "serve": cmd_serve}[args.cmd](cfg, args) or 0
    except ReplayError as e:
        print(f"replay: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
