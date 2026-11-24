#!/usr/bin/env python3
"""Fixture untuk stack uji: alert asli yang ditulis analysisd di manager sandbox (evidence/sandbox-alerts.jsonl),
ditambah satu event stack-verify asli dari arsip produksi. Waktu digeser ke 40 menit terakhir dengan urutan tetap,
supaya masuk jendela 24 jam. Isi alert lain tidak diubah."""
import json, sys, datetime as dt
src, sv, out = sys.argv[1], sys.argv[2], sys.argv[3]
rows = [json.loads(l) for l in open(src) if l.strip()]
syn = json.loads(open(sv).readline())
now = dt.datetime.now(dt.timezone.utc)
fmt = lambda t: t.strftime('%Y-%m-%dT%H:%M:%S.') + f"{t.microsecond // 1000:03d}+0000"
allr = rows[:]
allr.insert(len(allr) // 2, syn)
for i, a in enumerate(allr):
    a["timestamp"] = fmt(now - dt.timedelta(minutes=40) + dt.timedelta(seconds=i * 40))
open(out, "w").write("\n".join(json.dumps(a, separators=(",", ":")) for a in allr) + "\n")
print(f"{len(allr)} alert -> {out}")
