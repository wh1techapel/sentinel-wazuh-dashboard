"""Frame screencast + stempel waktu → klip 30 fps dalam WAKTU VIDEO (waktu nyata × K), GOP pendek untuk Remotion.
Juga menulis penanda (marks) dan jejak mouse nyata dalam nomor frame klip.

  python encode_v2.py <take-dir> <out.mp4> [--preview]   (jalan di toolbox: ffmpeg)
"""
import json
import os
import subprocess
import sys

take, out = sys.argv[1], sys.argv[2]
preview = "--preview" in sys.argv
meta = json.load(open(f"{take}/frames.json"))
ts, K = meta["timestamps"], meta["K"]
t0 = ts[0]
v = [(t - t0) * K for t in ts]  # detik waktu video
lst = f"{take}/concat-v.txt"
with open(lst, "w") as f:
    for i in range(len(v)):
        d = (v[i + 1] - v[i]) if i + 1 < len(v) else 1 / 30
        f.write(f"file 'frames/{i:05d}.jpg'\nduration {max(d, 0.0005):.6f}\n")
    f.write(f"file 'frames/{len(v) - 1:05d}.jpg'\n")
vf = "fps=30,format=yuv420p" + (",scale=960:-2" if preview else "")
enc = ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23"] if preview else ["-c:v", "libx264", "-preset", "slow", "-crf", "12", "-g", "15", "-bf", "0"]
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-vf", vf, *enc,
                "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-movflags", "+faststart", out], check=True)
gaps = sorted(b - a for a, b in zip(v, v[1:]))
marks = [{"k": m["k"], "v": round((m["wall"] - t0) * K, 3), "frame": int(round((m["wall"] - t0) * K * 30)), **{x: y for x, y in m.items() if x not in ("k", "wall", "v")}} for m in meta["marks"]]
mouse = [[round((w - t0) * K * 30, 2), x, y, k] for (w, x, y, k) in meta.get("mouse", [])]
info = {"clip": os.path.basename(out), "viewport": meta.get("viewport"), "scale": meta.get("scale"), "build": meta.get("build"),
        "mouse_note": "posisi mouse nyata dalam piksel CSS viewport; kolom 1 = nomor frame klip (30 fps)", "mouse": mouse, "frames_in": len(ts), "video_seconds": round(v[-1], 3), "K": K,
        "virtual_fps_mean": round(len(v) / max(v[-1], 1e-6), 1), "gap_ms_median": round(gaps[len(gaps) // 2] * 1000, 1),
        "gap_ms_p99": round(gaps[int(len(gaps) * 0.99)] * 1000, 1), "gap_ms_max": round(gaps[-1] * 1000, 1), "marks": marks}
json.dump(info, open(os.path.splitext(out)[0] + ".marks.json", "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: info[k] for k in info if k not in ("marks", "mouse")}))
for m in marks:
    print(f"{m['v']:7.2f}s  f{m['frame']:5d}  {m['k']}")
