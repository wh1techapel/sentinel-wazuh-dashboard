"""Konfigurasi take 9 untuk Remotion: src/v90/generated/take9.json (detik klip ↔ detik film, potongan, penanda+kotak, mouse).

  python3 tools/v90/make_take90.py [take9]

Dua potongan edit tersembunyi (dengan crossfade pendek di Remotion):
  1. blackout peta Overview bawaan aplikasi saat dashboard pertama terpasang (0,133 → 1,400 s setelah mount; perekam sudah
     menggeser jadwalnya 1,27 s, jadi klik nyata tetap jatuh di waktu film rencana);
  2. dari 0,10 s setelah klik "Analisis JAGAD" ke akhir animasi spread panel (mount + 2,1 s): layar intro JAGAD (avatar
     berwajah) dan spread tidak tampil.
"""
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
take = sys.argv[1] if len(sys.argv) > 1 else "take9"  # berkas: sentinel-session-<take>.marks.json
m = json.loads((ROOT / f"public/assets/recordings/sentinel-session-{take}.marks.json").read_text())
plan = m["plan"]
mk = {x["k"]: x for x in m["marks"]}
S = lambda k: mk[k]["s"]  # noqa: E731
cuts = [
    # Mulai 0,05 s SEBELUM dashboard terpasang (placeholder peta hitam "Initializing threat map…" 2 frame ikut terpotong),
    # panjang tetap 1,267 s (= pergeseran jadwal perekam) agar klik sesudahnya tetap jatuh di waktu film rencana.
    {"name": "overview-blackout", "from_s": round(S("dashboard_mount") - 0.05, 4), "to_s": round(S("dashboard_mount") - 0.05 + 1.267, 4)},
    {"name": "jagad-intro", "from_s": round(S("click_jagad") + 0.10, 4), "to_s": round(S("jagad_panel_mount") + 2.10, 4)},
]
H = S("login_handoff")
FH = plan["handoff"]


def film_at(s):
    rem = 0.0
    for c in cuts:
        if s < c["from_s"]:
            return FH + (s - H) - rem
        if s < c["to_s"]:
            return float("nan")
        rem += c["to_s"] - c["from_s"]
    return FH + (s - H) - rem


B = 1.2  # piksel CSS → koordinat dasar 1920×1080


def conv_box(b):
    return None if not b else {"x": round(b["x"] * B, 1), "y": round(b["y"] * B, 1), "w": round(b["width"] * B, 1), "h": round(b["height"] * B, 1)}


marks = []
for x in m["marks"]:
    o = {"k": x["k"], "s": x["s"], "film": None if math.isnan(film_at(x["s"])) else round(film_at(x["s"]), 4)}
    for kk, vv in x.items():
        if kk.startswith("bbox_"):
            o[kk[5:]] = conv_box(vv)
        elif kk not in ("k", "s"):
            o[kk] = vv
    marks.append(o)
out = {"take": take, "clip": f"assets/recordings/sentinel-session-{take}.mp4", "fps": m["fps"], "clip_seconds": m["video_seconds"],
       "film_handoff": FH, "handoff_s": H, "cuts": cuts, "scale_css_to_base": B, "marks": marks,
       "mouse": [[round(a, 4), round(b * B, 1), round(c * B, 1), k] for a, b, c, k in m["mouse"]],
       "events_film": [[None if math.isnan(film_at(a)) else round(film_at(a), 4), k] for a, b, c, k in m["mouse"] if k in ("down", "key")],
       "stats": {k: m[k] for k in ("K", "frames_saved", "frames_seen", "gap_ms_median", "gap_ms_p99", "gap_ms_max", "empty_slots")}}
(ROOT / "src/v90/generated/take9.json").write_text(json.dumps(out, ensure_ascii=False))
print("cuts:", cuts)
print(f"{'penanda':20} {'klip s':>8} {'film s':>8} {'rencana':>8} {'Δ':>6}")
for x in marks:
    p = plan.get(x["k"])
    d = (x["film"] - p) if (p is not None and x["film"] is not None) else None
    print(f"{x['k']:20} {x['s']:8.3f} {x['film'] if x['film'] is not None else float('nan'):8.3f} {p if p is not None else float('nan'):8.3f} {d if d is not None else float('nan'):+6.3f}")
