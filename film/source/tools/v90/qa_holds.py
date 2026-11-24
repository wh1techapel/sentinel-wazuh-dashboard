"""QA tahan/diam: untuk tiap interval dari freezedetect, ukur beda antar-frame pada resolusi PENUH (grayscale) agar terlihat
apakah interval itu benar-benar beku (frame identik) atau gerak pelan di bawah ambang freezedetect.

  python tools/v90/qa_holds.py <video> <freeze.txt> <out.json>

Keluaran per interval: jumlah pasangan frame, pasangan identik (MAD < 0,02 dari 255), median MAD, median frame-berubah (%).
"""
import json, re, subprocess, sys
import numpy as np

src, ftxt, out = sys.argv[1], sys.argv[2], sys.argv[3]
probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,r_frame_rate",
                        "-of", "csv=p=0", src], capture_output=True, text=True, check=True).stdout.strip().split(",")
W, H = int(probe[0]), int(probe[1])
fps = float(probe[2].split("/")[0]) / float(probe[2].split("/")[1])
dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src],
                           capture_output=True, text=True, check=True).stdout.strip())
iv = []
for line in open(ftxt):
    s = re.search(r"freeze_start: ?([0-9.]+)", line)
    d = re.search(r"freeze_duration: ?([0-9.]+)", line)
    if s:
        t0 = float(s.group(1))
        iv.append((t0, float(d.group(1)) if d else max(0.0, dur - t0)))
res = []
for t0, d in iv:
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{t0:.4f}", "-t", f"{d:.4f}", "-i", src, "-vf", "format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W)
    mads, changed = [], []
    for i in range(1, len(fr)):
        a = fr[i].astype(np.int16) - fr[i - 1].astype(np.int16)
        mads.append(float(np.mean(np.abs(a))))
        changed.append(float(np.mean(a != 0)) * 100)
    mads = np.array(mads) if mads else np.zeros(1)
    res.append({"start": round(t0, 3), "dur": round(d, 3), "pairs": int(len(fr) - 1), "identical_pairs": int(np.sum(mads < 0.02)),
                "mad_median": round(float(np.median(mads)), 4), "changed_pct_median": round(float(np.median(changed or [0])), 2)})
json.dump({"video": src, "fps": fps, "intervals": res}, open(out, "w"), indent=1)
for r in res:
    print(f"{r['start']:8.3f} +{r['dur']:5.2f}s  pairs {r['pairs']:3d}  identical {r['identical_pairs']:3d}  "
          f"MAD med {r['mad_median']:.4f}  changed px med {r['changed_pct_median']:.2f}%")
