"""Tes unit Replay Engine (pustaka standar saja).

  python3 -m unittest discover -s academy/replay -v

Analysisd diganti soket datagram palsu di folder sementara; "Wazuh palsu" menulis alert untuk baris yang diterimanya,
sehingga alur serve -> ledger -> verifikasi bisa diuji tanpa Wazuh. Logika rule Wazuh sungguhan diuji terpisah dengan
`stack.sh verify` terhadap Wazuh Academy sandbox."""
import json
import os
import shutil
import socket
import sys
import tempfile
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import engine  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))

MINI = {
    "id": "mini", "version": 1, "title": "Mini", "summary": "", "difficulty": "dasar",
    "duration_min": {"normal": 1}, "hosts": {"target": "lab-srv-01"},
    "params": {"attacker_ip": {"pool": "lab_attacker"}, "victim_user": {"choice": ["labuser"]}},
    "lists": {"users": ["admin", "test"]},
    "steps": [
        {"at": 0, "every": 1, "for_each": "users", "phase": "enumerasi", "host": "target", "log": "/var/log/auth.log",
         "lines": ["sshd[{pid}]: Invalid user {item} from {attacker_ip} port {port}"]},
        {"at": 3, "phase": "akses", "host": "target", "log": "/var/log/auth.log",
         "lines": ["sshd[{pid}]: Accepted password for {victim_user} from {attacker_ip} port {port} ssh2"]},
    ],
    "expected_alerts": [{"rule": "5710", "min": 2, "max": 2}, {"rule": "5715", "min": 1, "max": 1}],
    "ground_truth": {"penyerang": "{attacker_ip}"},
}
# Versi lambat untuk uji henti: event tersebar 120 detik pada kecepatan normal.
SLOW = dict(MINI, id="slow", steps=[dict(MINI["steps"][0], every=60), dict(MINI["steps"][1], at=120)])


class Env:
    """Folder sementara: skenario, inventaris, spool job, data sesi, alerts.json, dan soket analysisd palsu."""

    def __init__(self, extra_scenarios=(MINI, SLOW), **cfg_over):
        self.dir = tempfile.mkdtemp(prefix="replay-test-")
        sc = os.path.join(self.dir, "scenarios")
        os.makedirs(sc)
        for s in extra_scenarios:
            with open(os.path.join(sc, f"{s['id']}.json"), "w") as f:
                json.dump(s, f)
        shutil.copy(os.path.join(HERE, "scenarios", "ssh-bruteforce-lab-server.json"), sc)
        os.makedirs(os.path.join(self.dir, "jobs"))
        self.alerts = os.path.join(self.dir, "alerts.json")
        open(self.alerts, "w").close()
        self.qpath = os.path.join(self.dir, "queue")
        self.q = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
        self.q.bind(self.qpath)
        self.q.setblocking(False)
        self.received = []
        opts = dict(scenarios=sc, inventory=os.path.join(HERE, "lab-hosts.json"), queue=self.qpath, relay_status="",
                    data=os.path.join(self.dir, "data"), jobs=os.path.join(self.dir, "jobs"), alerts=self.alerts,
                    speeds=["uji", "normal"], max_active=1, isolation_s=0.0, min_gap=0.0, verify_wait=3.0, scan_every=0.05)
        opts.update(cfg_over)
        self.cfg = engine.Config(env={}, **opts)

    def job(self, session, scenario="mini", speed="uji", requested_at=None):
        doc = {"session": session, "scenario": scenario, "speed": speed, "class_id": 7, "requested_by": 3,
               "requested_at": requested_at or engine.utcnow().isoformat()}
        with open(os.path.join(self.cfg.jobs, f"{session}.json"), "w") as f:
            json.dump(doc, f)

    def drain(self, fake_wazuh=True):
        """Ambil pesan dari soket palsu; Wazuh palsu menulis satu alert per baris yang dikenalnya."""
        while True:
            try:
                msg = self.q.recv(65536).decode()
            except BlockingIOError:
                return
            self.received.append(msg)
            if not fake_wazuh:
                continue
            head, line = msg.split("->", 1)[0], msg.split("->", 1)[1].split(":", 1)[1]
            agent = head.split("(", 1)[1].split(")", 1)[0]
            rule = "5710" if "Invalid user" in line else "5715" if "Accepted" in line else None
            if rule:
                with open(self.alerts, "a") as f:
                    f.write(json.dumps({"rule": {"id": rule, "level": 5, "description": "x"},
                                        "agent": {"id": "001", "name": agent}, "full_log": line}) + "\n")

    def status(self, session):
        p = os.path.join(self.cfg.sessions, f"{session}.status.json")
        return engine.load_json(p) if os.path.exists(p) else None

    def run_until(self, server, cond, timeout=15.0, fake_wazuh=True):
        end = time.time() + timeout
        while time.time() < end:
            server.step()
            self.drain(fake_wazuh)
            if cond():
                return True
        return False

    def close(self):
        self.q.close()
        shutil.rmtree(self.dir, ignore_errors=True)


class PlanTests(unittest.TestCase):
    def setUp(self):
        self.env = Env()

    def tearDown(self):
        self.env.close()

    def test_plan_is_deterministic_and_fully_resolved(self):
        scn = engine.scenarios(self.env.cfg)["ssh-bruteforce-lab-server"]
        a = engine.build_plan(self.env.cfg, scn, 42)
        b = engine.build_plan(self.env.cfg, scn, 42)
        self.assertEqual([e["text"] for e in a["events"]], [e["text"] for e in b["events"]])
        self.assertEqual(len(a["events"]), 62)
        self.assertFalse(any("{" in e["text"] for e in a["events"]))
        ip = a["params"]["attacker_ip"]
        self.assertTrue(ip.startswith("10.99.0.") and 10 <= int(ip.rsplit(".", 1)[1]) <= 250, ip)
        self.assertIn(ip, a["ground_truth"]["penyerang"])
        self.assertEqual([e["at"] for e in a["events"]], sorted(e["at"] for e in a["events"]))

    def test_unknown_host_is_refused(self):
        bad = dict(MINI, hosts={"target": "prod-server"})
        with self.assertRaises(engine.ReplayError):
            engine.build_plan(self.env.cfg, bad, 1)

    def test_unknown_placeholder_is_refused(self):
        bad = dict(MINI, steps=[dict(MINI["steps"][1], lines=["sshd[{pid}]: {target_ip} {rm_rf}"])])
        with self.assertRaises(engine.ReplayError):
            engine.build_plan(self.env.cfg, bad, 1)

    def test_session_id_is_validated_and_used_once(self):
        scn = engine.scenarios(self.env.cfg)["mini"]
        with self.assertRaises(engine.ReplayError):
            engine.SessionRun(self.env.cfg, scn, "../etc/passwd", "uji")
        engine.SessionRun(self.env.cfg, scn, "once-1", "uji", dry_run=True).ledger.close()
        with self.assertRaises(engine.ReplayError):
            engine.SessionRun(self.env.cfg, scn, "once-1", "uji", dry_run=True)


class ServeTests(unittest.TestCase):
    def setUp(self):
        self.env = Env()
        self.server = engine.Server(self.env.cfg)
        self.server.prepare()

    def tearDown(self):
        self.server.close()
        self.env.close()

    def test_job_runs_through_one_writer_and_is_verified(self):
        self.env.job("kls7-a")
        ok = self.env.run_until(self.server, lambda: os.path.exists(os.path.join(self.env.cfg.sessions, "kls7-a.verify.json")))
        self.assertTrue(ok, "verify.json tidak muncul")
        st = self.env.status("kls7-a")
        self.assertEqual((st["state"], st["sent"], st["total"], st["class_id"]), ("done", 3, 3, 7))
        self.assertEqual(len(self.env.received), 3)
        self.assertTrue(all(m.startswith("1:[001] (lab-srv-01) 10.20.0.10->/var/log/auth.log:") for m in self.env.received))
        rep = engine.load_json(os.path.join(self.env.cfg.sessions, "kls7-a.verify.json"))
        self.assertTrue(rep["ok"], rep)
        self.assertEqual(rep["by_rule"], {"5710": 2, "5715": 1})
        head, events, end = engine.read_ledger(os.path.join(self.env.cfg.sessions, "kls7-a.jsonl"))
        self.assertEqual((head["class_id"], end["state"], len(events)), (7, "done", 3))
        cat = engine.load_json(os.path.join(self.env.cfg.sessions, "catalog.json"))
        self.assertIn("ssh-bruteforce-lab-server", [s["id"] for s in cat["scenarios"]])
        self.assertIn("ground_truth", head)
        self.assertNotIn("ground_truth", json.dumps(cat))   # kunci jawaban tidak pernah ada di katalog

    def test_missing_alerts_are_reported_not_hidden(self):
        self.env.job("kls7-b")
        self.env.run_until(self.server, lambda: os.path.exists(os.path.join(self.env.cfg.sessions, "kls7-b.verify.json")),
                           fake_wazuh=False)
        rep = engine.load_json(os.path.join(self.env.cfg.sessions, "kls7-b.verify.json"))
        self.assertFalse(rep["ok"])
        self.assertEqual(len(rep["silent_lines"]), 3)

    def test_stop_file_stops_a_running_session(self):
        self.env.job("kls7-c", scenario="slow", speed="normal")
        self.env.run_until(self.server, lambda: (self.env.status("kls7-c") or {}).get("sent", 0) >= 1, timeout=5)
        open(os.path.join(self.env.cfg.jobs, "kls7-c.stop"), "w").close()
        self.env.run_until(self.server, lambda: (self.env.status("kls7-c") or {}).get("state") == "stopped", timeout=5)
        st = self.env.status("kls7-c")
        self.assertEqual(st["state"], "stopped")
        self.assertLess(st["sent"], st["total"])

    def test_sessions_are_serialized_with_an_isolation_gap(self):
        self.server.cfg.isolation_s = 1.5
        self.env.job("kls7-l", requested_at="2026-11-12T10:00:00+00:00")
        self.env.job("kls8-m", requested_at="2026-11-12T10:00:01+00:00")
        self.env.run_until(self.server, lambda: (self.env.status("kls7-l") or {}).get("state") == "done", timeout=5)
        self.assertIsNone(self.env.status("kls8-m"), "sesi kedua menunggu jeda isolasi")
        self.server.heartbeat()
        beat = engine.load_json(os.path.join(self.env.cfg.sessions, "engine.json"))
        self.assertEqual(beat["queue"], ["kls8-m"])
        self.assertIsNotNone(beat["next_start_at"])
        ended = time.time()
        self.env.run_until(self.server, lambda: (self.env.status("kls8-m") or {}).get("state") == "done", timeout=8)
        st = self.env.status("kls8-m")
        self.assertEqual(st["state"], "done")
        started = engine.dt.datetime.fromisoformat(st["started_at"]).timestamp()
        self.assertGreaterEqual(started, ended + 1.0, "sesi kedua mulai setelah jeda isolasi")

    def test_queue_limit_and_stop_all(self):
        self.server.cfg.max_active = 1
        self.env.job("kls7-d", scenario="slow", speed="normal")
        self.env.run_until(self.server, lambda: "kls7-d" in self.server.active, timeout=5)
        self.env.job("kls8-e", scenario="slow", speed="normal")
        self.env.run_until(self.server, lambda: False, timeout=0.5)
        self.assertIsNone(self.env.status("kls8-e"), "sesi kedua harus antre, belum berjalan")
        time.sleep(0.05)
        with open(os.path.join(self.env.cfg.jobs, "STOP-ALL"), "w") as f:
            f.write(engine.utcnow().isoformat())
        self.env.run_until(self.server, lambda: self.env.status("kls8-e") is not None, timeout=5)
        self.assertEqual(self.env.status("kls7-d")["state"], "stopped")
        self.assertEqual(self.env.status("kls8-e")["state"], "rejected")
        self.assertEqual(self.server.active, {})

    def test_disallowed_speed_and_unknown_scenario_are_rejected(self):
        self.env.job("kls7-f", speed="cepat")
        self.env.job("kls7-g", scenario="tidak-ada")
        self.env.run_until(self.server, lambda: self.env.status("kls7-f") and self.env.status("kls7-g"), timeout=3)
        self.assertEqual(self.env.status("kls7-f")["state"], "rejected")
        self.assertEqual(self.env.status("kls7-g")["state"], "rejected")
        self.assertEqual(self.env.received, [])

    def test_unreachable_wazuh_fails_the_session(self):
        os.unlink(self.env.qpath)   # analysisd/relay tidak ada
        self.env.job("kls7-h")
        self.env.run_until(self.server, lambda: (self.env.status("kls7-h") or {}).get("state") == "failed", timeout=8)
        self.assertEqual(self.env.status("kls7-h")["state"], "failed")
        self.assertIn("tidak menerima event", self.env.status("kls7-h")["note"])

    def test_relay_counters_are_checked_only_after_a_fresh_relay_status(self):
        relay = os.path.join(self.env.dir, "relay-status.json")
        self.server.cfg.relay_status = relay

        def relay_doc(forwarded, ts):
            engine.write_json(relay, {"forwarded": forwarded, "rejected": 0, "rate_limited": 0, "queue_errors": 0,
                                      "queue_ok": True, "ts": ts})

        relay_doc(10, int(time.time()))
        self.env.job("kls7-j")
        done = lambda: (self.env.status("kls7-j") or {}).get("state") == "done"  # noqa: E731
        self.env.run_until(self.server, done, timeout=5)
        # Status relay masih yang lama (ditulis sebelum event terakhir): engine harus menunggu, bukan menggagalkan sesi.
        self.env.run_until(self.server, lambda: False, timeout=1.0)
        self.assertEqual(self.env.status("kls7-j")["state"], "done")
        self.assertFalse(os.path.exists(os.path.join(self.env.cfg.sessions, "kls7-j.verify.json")))
        relay_doc(13, int(time.time()) + 3)   # 3 event diteruskan sejak awal sesi
        ok = self.env.run_until(self.server, lambda: os.path.exists(os.path.join(self.env.cfg.sessions, "kls7-j.verify.json")), timeout=5)
        self.assertTrue(ok)
        st = self.env.status("kls7-j")
        self.assertEqual(st["state"], "done", st)
        self.assertEqual(st["relay"]["forwarded"], 3)

    def test_events_lost_between_relay_and_analysisd_fail_the_session(self):
        relay = os.path.join(self.env.dir, "relay-status.json")
        self.server.cfg.relay_status = relay
        engine.write_json(relay, {"forwarded": 0, "rejected": 0, "rate_limited": 0, "queue_errors": 0, "queue_ok": True,
                                  "ts": int(time.time())})
        self.env.job("kls7-k")
        self.env.run_until(self.server, lambda: (self.env.status("kls7-k") or {}).get("state") == "done", timeout=5)
        engine.write_json(relay, {"forwarded": 3, "rejected": 0, "rate_limited": 0, "queue_errors": 2, "queue_ok": True,
                                  "ts": int(time.time()) + 3})
        self.env.run_until(self.server, lambda: (self.env.status("kls7-k") or {}).get("state") == "failed", timeout=5)
        st = self.env.status("kls7-k")
        self.assertEqual(st["state"], "failed")
        self.assertIn("tidak sampai ke analysisd", st["note"])

    def test_restart_marks_interrupted_session_failed(self):
        self.env.job("kls7-i", scenario="slow", speed="normal")
        self.env.run_until(self.server, lambda: "kls7-i" in self.server.active, timeout=5)
        restarted = engine.Server(self.env.cfg)   # engine baru setelah yang lama "mati"
        restarted.prepare()
        restarted.close()
        st = self.env.status("kls7-i")
        self.assertEqual(st["state"], "failed")
        self.assertIn("berhenti", st["note"])


if __name__ == "__main__":
    unittest.main()
