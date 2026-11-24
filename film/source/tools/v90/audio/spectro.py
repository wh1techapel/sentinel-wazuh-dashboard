"""Spektrogram log-frekuensi cepat (numpy STFT) → PGM → PNG via ffmpeg. QA visual mix/stem.
Pemakaian: python tools/v90/audio/spectro.py <wav> <out.png> [t0 t1] [width height]"""
import subprocess, sys
import numpy as np, soundfile as sf
x, sr = sf.read(sys.argv[1]); x = x.mean(axis=1) if x.ndim > 1 else x
t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
t1 = float(sys.argv[4]) if len(sys.argv) > 4 else len(x) / sr
W = int(sys.argv[5]) if len(sys.argv) > 5 else 1800
H = int(sys.argv[6]) if len(sys.argv) > 6 else 320
x = x[int(t0 * sr):int(t1 * sr)]
nfft = 4096
hop = max(1, (len(x) - nfft) // W)
win = np.hanning(nfft)
frames = np.stack([x[i:i + nfft] * win for i in range(0, hop * W, hop) if i + nfft <= len(x)])[:W]
S = 20 * np.log10(np.abs(np.fft.rfft(frames, axis=1)) + 1e-9)
f = np.fft.rfftfreq(nfft, 1 / sr)
fl = np.geomspace(30, 16000, H)
img = np.stack([np.interp(fl, f, s) for s in S], axis=1)[::-1]  # (H, W), atas = frekuensi tinggi
img = np.clip((img + 30) / 90, 0, 1)  # −120..−30 dB → 0..1 (relatif)
img = (img ** 0.8 * 255).astype(np.uint8)
pgm = sys.argv[2] + ".pgm"
with open(pgm, "wb") as fh:
    fh.write(f"P5 {img.shape[1]} {img.shape[0]} 255\n".encode()); fh.write(img.tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", pgm, "-vf", "format=gray,pseudocolor=preset=magma", sys.argv[2]], check=True)
print("ok", sys.argv[2], img.shape)
