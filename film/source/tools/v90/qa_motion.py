"""QA kehalusan gerak video: (1) frame duplikat di tengah gerak (patah-patah), (2) lompatan mendadak bukan di potongan
yang disengaja, (3) translasi global per frame (korelasi fase) untuk melihat kurva kamera yang tersentak.

  python tools/v90/qa_motion.py <video> <out.json> [t0 t1]
"""
import json, subprocess, sys
import numpy as np

src, out = sys.argv[1], sys.argv[2]
t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
t1 = float(sys.argv[4]) if len(sys.argv) > 4 else None
Wd, Hd = 384, 216
cmd = ["ffmpeg", "-v", "error", "-ss", str(t0)] + (["-to", str(t1)] if t1 else []) + ["-i", src, "-vf", f"scale={Wd}:{Hd}:flags=area,format=gray", "-f", "rawvideo", "-"]
raw = subprocess.run(cmd, capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, Hd, Wd).astype(np.float32)
fps = float(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", src], capture_output=True, text=True).stdout.strip().split("/")[0]) or 60.0
n = len(fr)
mad = np.array([np.mean(np.abs(fr[i] - fr[i - 1])) for i in range(1, n)])  # mad[i-1] = beda frame i vs i-1
win = np.hanning(Wd)[None, :] * np.hanning(Hd)[:, None]
def shift(a, b):
    A = np.fft.fft2((a - a.mean()) * win); B = np.fft.fft2((b - b.mean()) * win)
    R = A * np.conj(B); R /= np.abs(R) + 1e-9
    c = np.fft.ifft2(R).real
    y, x = np.unravel_index(np.argmax(c), c.shape)
    if y > Hd // 2: y -= Hd
    if x > Wd // 2: x -= Wd
    return x * (1920 / Wd), y * (1080 / Hd), float(c.max())
sh = [shift(fr[i], fr[i - 1]) for i in range(1, n)]
dup, jumps = [], []
for i in range(3, len(mad) - 3):
    loc = np.median(np.r_[mad[i - 3:i], mad[i + 1:i + 4]])
    if loc > 0.6 and mad[i] < 0.12 * loc:  # gerak di sekitar, tapi frame ini identik dengan sebelumnya
        dup.append(round(t0 + (i + 1) / fps, 3))
    if mad[i] > 8 * max(loc, 0.4) and mad[i] > 6:
        jumps.append({"t": round(t0 + (i + 1) / fps, 3), "mad": round(float(mad[i]), 2), "local": round(float(loc), 2)})
res = {"video": src, "frames": n, "fps": fps, "duplicates_in_motion": dup, "n_duplicates": len(dup), "jumps": jumps,
       "mad_p50": round(float(np.median(mad)), 3), "mad_p99": round(float(np.percentile(mad, 99)), 3),
       "global_shift_px_per_frame": [[round(t0 + (i + 1) / fps, 3), round(x, 1), round(y, 1), round(c, 3)] for i, (x, y, c) in enumerate(sh)]}
json.dump(res, open(out, "w"))
print(json.dumps({k: v for k, v in res.items() if k != "global_shift_px_per_frame"}, ensure_ascii=False)[:2000])
