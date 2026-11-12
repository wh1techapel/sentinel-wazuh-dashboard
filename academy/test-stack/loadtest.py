#!/usr/bin/env python3
"""Load test for SENTINEL Academy: many students polling the dashboard at once.

Creates a class and N students (admin), signs each one in and clears the forced password change,
then for a fixed time has every student concurrently hit the busiest read paths — /api/alerts
(with SEVERAL query shapes, to stress the backend alert cache), /api/workspace/cases and
/api/workspace/triage — and reports latency percentiles, throughput and errors.

Stdlib only. Example:
  python3 loadtest.py --base https://127.0.0.1:9448 --admin-pass 'PW' --students 30 --seconds 45
"""
import argparse, json, ssl, statistics, sys, threading, time, urllib.request, urllib.error

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE

# Four distinct (hours, limit) shapes so the alert cache is asked for more than one request shape.
SHAPES = [(24, 500), (12, 200), (48, 500), (6, 100)]


def call(base, method, path, token=None, body=None, timeout=30):
    url = base + path
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    t0 = time.monotonic()
    try:
        with urllib.request.urlopen(req, context=CTX, timeout=timeout) as r:
            payload = r.read()
            dt = time.monotonic() - t0
            return r.status, json.loads(payload) if payload else {}, dt
    except urllib.error.HTTPError as e:
        dt = time.monotonic() - t0
        try:
            return e.code, json.loads(e.read()), dt
        except Exception:
            return e.code, {}, dt
    except Exception as e:
        dt = time.monotonic() - t0
        return 0, {"_exc": str(e)}, dt


def login(base, username, password):
    st, body, _ = call(base, "POST", "/api/auth/login", body={"username": username, "password": password})
    if st != 200 or "token" not in body:
        return None, body
    return body, None


def ensure_password(base, username, current, new):
    """Log in; if a password change is required, perform it; return a usable token."""
    body, err = login(base, username, current)
    if not body:
        return None
    if body["user"].get("must_change_password"):
        tok = body["token"]
        st, resp, _ = call(base, "POST", "/api/auth/password", token=tok,
                           body={"current_password": current, "new_password": new})
        if st != 200:
            return None
        body, _ = login(base, username, new)
        if not body:
            return None
    return body["token"]


def setup(base, admin_pass, n):
    admin = ensure_password(base, "admin", admin_pass, "OpsPengelola9Zulu")
    if not admin:
        sys.exit("admin login/change failed — check --admin-pass")
    cname = "Load Test %d" % int(time.time())
    st, resp, _ = call(base, "POST", "/api/academy/classes", token=admin, body={"name": cname})
    if st != 201:
        sys.exit("class create failed: %s" % resp)
    class_id = resp["class"]["id"]
    text = "\n".join("loadstudent%02d, Load Student %02d" % (i, i) for i in range(1, n + 1))
    st, resp, _ = call(base, "POST", "/api/academy/users/bulk", token=admin,
                       body={"class_id": class_id, "text": text})
    if st != 201:
        sys.exit("bulk students failed: %s" % resp)
    students = [(c["user"]["username"], c["initial_password"]) for c in resp["created"]]

    tokens = [None] * len(students)

    def prep(i, u, p):
        tokens[i] = ensure_password(base, u, p, "LatihanSiswa9Zulu")

    threads = [threading.Thread(target=prep, args=(i, u, p)) for i, (u, p) in enumerate(students)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    ready = [t for t in tokens if t]
    if len(ready) != n:
        sys.exit("only %d/%d students became ready" % (len(ready), n))
    return admin, class_id, ready


def worker(base, token, shape, stop_at, out):
    hours, limit = shape
    paths = [
        ("alerts", "/api/alerts?agent=all&hours=%d&limit=%d" % (hours, limit)),
        ("cases", "/api/workspace/cases"),
        ("triage", "/api/workspace/triage"),
    ]
    while time.monotonic() < stop_at:
        for name, path in paths:
            st, _, dt = call(base, "GET", path, token=token)
            out.append((name, st, dt))


def pct(xs, p):
    if not xs:
        return 0.0
    xs = sorted(xs)
    k = min(len(xs) - 1, int(round((p / 100.0) * (len(xs) - 1))))
    return xs[k]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://127.0.0.1:9448")
    ap.add_argument("--admin-pass", required=True)
    ap.add_argument("--students", type=int, default=30)
    ap.add_argument("--seconds", type=int, default=45)
    a = ap.parse_args()

    print("setup: creating class + %d students..." % a.students)
    _, _, tokens = setup(a.base, a.admin_pass, a.students)
    print("setup: %d students ready. Load for %ds across %d shapes: %s"
          % (len(tokens), a.seconds, len(SHAPES), SHAPES))

    results, threads = [], []
    stop_at = time.monotonic() + a.seconds
    for i, tok in enumerate(tokens):
        buf = []
        results.append(buf)
        shape = SHAPES[i % len(SHAPES)]
        threads.append(threading.Thread(target=worker, args=(a.base, tok, shape, stop_at, buf)))
    t0 = time.monotonic()
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    wall = time.monotonic() - t0

    rows = [r for buf in results for r in buf]
    total = len(rows)
    errors = [r for r in rows if r[1] >= 400 or r[1] == 0]
    by = {}
    for name, st, dt in rows:
        by.setdefault(name, []).append(dt)

    print("\n==== RESULT ====")
    print("students        : %d" % len(tokens))
    print("wall clock       : %.1fs" % wall)
    print("requests         : %d  (%.0f req/s)" % (total, total / wall if wall else 0))
    print("errors           : %d  (%.2f%%)" % (len(errors), 100.0 * len(errors) / total if total else 0))
    alldt = [dt for _, _, dt in rows]
    print("latency ms (all) : p50 %.0f  p95 %.0f  p99 %.0f  max %.0f"
          % (pct(alldt, 50) * 1000, pct(alldt, 95) * 1000, pct(alldt, 99) * 1000, max(alldt) * 1000 if alldt else 0))
    for name in ("alerts", "cases", "triage"):
        d = by.get(name, [])
        if d:
            print("  %-7s (%5d) : p50 %.0f  p95 %.0f  p99 %.0f"
                  % (name, len(d), pct(d, 50) * 1000, pct(d, 95) * 1000, pct(d, 99) * 1000))
    if errors:
        sample = {}
        for name, st, _ in errors:
            sample[(name, st)] = sample.get((name, st), 0) + 1
        print("error breakdown  : %s" % dict(sample))
    print("================")
    return 0 if len(errors) == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
