"""Siapkan konfigurasi take untuk Remotion: src/generated/session-take.marks.json.

  python3 tools/make_take.py take3

Membaca public/assets/recordings/sentinel-session-<take>.marks.json (hasil capture/encode.py), menentukan frame
handoff login dan dua POTONGAN edit (masing-masing dengan crossfade pendek di Remotion):
  1. blackout peta Overview bawaan aplikasi saat dashboard pertama terpasang (38 frame, sama dengan pergeseran jadwal
     perekam), sehingga dashboard tampil dengan peta yang sudah selesai digambar;
  2. dari tepat setelah klik "Analisis JAGAD" ke akhir animasi spread panel (2.000 ms setelah panel terpasang, sesuai
     JAGADSpread.js), sehingga layar intro JAGAD (avatar berwajah) tidak tampil.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
take = sys.argv[1]
src = ROOT / f"public/assets/recordings/sentinel-session-{take}.marks.json"
m = json.loads(src.read_text())
marks = {x["k"]: x["frame"] for x in m["marks"]}
handoff = marks["login_handoff"]
mount = marks["dashboard_mount"]
cuts = [
    {"name": "overview-blackout", "from_clip": mount + 4, "to_clip": mount + 42},
    {"name": "jagad-intro", "from_clip": marks["click_jagad"] + 3, "to_clip": marks["jagad_panel_mount"] + 63},
]
out = {
    "take": take,
    "clip": f"assets/recordings/sentinel-session-{take}.mp4",
    "last": f"assets/recordings/{take}-last.jpg",
    "clip_frames": int(round(m["video_seconds"] * 30)),
    "handoff_clip": handoff,
    "film_offset": 760 - handoff,
    "cuts": cuts,
    "build": m.get("build"),
    "viewport": m.get("viewport"),
    "mouse": m["mouse"],
    "marks": [{"k": x["k"], "frame": x["frame"]} for x in m["marks"]],
}
(ROOT / "src/generated/session-take.marks.json").write_text(json.dumps(out, ensure_ascii=False))
off = 760 - handoff
removed = 0
for c in cuts:
    c["film"] = c["from_clip"] + off - removed
    removed += c["to_clip"] - c["from_clip"]
out["cuts"] = cuts
(ROOT / "src/generated/session-take.marks.json").write_text(json.dumps(out, ensure_ascii=False))


def film_at(f):
    rem = 0
    for c in cuts:
        if f < c["from_clip"]:
            return f + off - rem
        if f < c["to_clip"]:
            return float("nan")
        rem += c["to_clip"] - c["from_clip"]
    return f + off - rem


print(f"handoff klip {handoff} → film 760, offset {off}")
for c in cuts:
    print(f"  potongan {c['name']}: film {c['film']} — klip {c['from_clip']} → {c['to_clip']} ({c['to_clip'] - c['from_clip']} frame)")
for x in m["marks"]:
    print(f"  {x['k']:<22} klip {x['frame']:5d}  film {film_at(x['frame']):7.1f}")
