"""Take 9: frame screencast + stempel waktu → klip 60 fps dalam WAKTU VIDEO (waktu nyata × K), 4096×2304, GOP pendek.
Juga menulis penanda (dengan kotak elemen), jejak mouse, dan ketukan keyboard dalam DETIK klip.

  python capture/encode90.py <take-dir> <out.mp4>      (toolbox: ffmpeg)
"""
import json
import os
import subprocess
import sys

take, out = sys.argv[1], sys.argv[2]
FPS = 60
meta = json.load(open(f"{take}/frames.json"))
ts, K = meta["timestamps"], meta["K"]
t0 = ts[0]
wall0 = None
v = [(t - t0) * K for t in ts]  # detik waktu video per frame tersimpan
lst = f"{take}/concat-v.txt"
with open(lst, "w") as f:
    for i in range(len(v)):
        d = (v[i + 1] - v[i]) if i + 1 < len(v) else 1 / FPS
        f.write(f"file 'frames/{i:05d}.jpg'\nduration {max(d, 0.0005):.6f}\n")
    f.write(f"file 'frames/{len(v) - 1:05d}.jpg'\n")
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst,
                "-vf", f"fps={FPS},format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-g", "30", "-bf", "0",
                "-tune", "animation", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
                "-movflags", "+faststart", out], check=True)
gaps = sorted(b - a for a, b in zip(v, v[1:]))
# Jam dinding frame pertama: screencast memberi stempel waktu monotonic sendiri; penanda/mouse memakai time.time().
# Penyelarasan: frame pertama disimpan sesaat setelah r.start() (t_ref). Selisihnya kecil (< 1 frame virtual).
tref = meta["t_ref"]
sec = lambda wall: round((wall - tref) * K, 4)  # noqa: E731
marks = [{"k": m["k"], "s": sec(m["wall"]), **{x: y for x, y in m.items() if x not in ("k", "wall", "v")}} for m in meta["marks"]]
mouse = [[sec(w), x, y, k] for (w, x, y, k) in meta.get("mouse", [])]
# slot kosong: frame keluaran 60 fps yang mengulang frame sebelumnya (tanpa frame baru di slot itu)
slots = sorted(set(int(x * FPS) for x in v))
missing = [s for a, b in zip(slots, slots[1:]) for s in range(a + 1, b)]
info = {"clip": os.path.basename(out), "fps": FPS, "viewport": meta.get("viewport"), "scale": meta.get("scale"), "build": meta.get("build"),
        "frames_saved": len(ts), "frames_seen": meta.get("frames_seen"), "video_seconds": round(v[-1], 3), "K": K,
        "gap_ms_median": round(gaps[len(gaps) // 2] * 1000, 1), "gap_ms_p99": round(gaps[int(len(gaps) * 0.99)] * 1000, 1),
        "gap_ms_max": round(gaps[-1] * 1000, 1), "empty_slots": len(missing), "empty_slot_times": [round(s / FPS, 3) for s in missing[:40]],
        "mouse_note": "posisi dalam piksel CSS viewport 1600×900; kolom 1 = detik klip", "mouse": mouse, "marks": marks, "plan": meta.get("plan")}
json.dump(info, open(os.path.splitext(out)[0] + ".marks.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: info[k] for k in info if k not in ("marks", "mouse", "plan")}))
for m in marks:
    print(f"{m['s']:8.3f}s  {m['k']}")
