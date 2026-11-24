"""Loudness momentary (400 ms, K-weighted) stem SFX/musik di sekitar peristiwa kunci, relatif terhadap loudness VO."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import lfilter
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cues import E
SR = 48000
def kw(x):
    x = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585], x, axis=-1)
    return lfilter([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621], x, axis=-1)
st = {n: kw(sf.read(f"public/assets/audio/v90/sentinel-{n}.wav")[0].T) for n in ("voice-mix", "music", "sfx")}
def mom(k, t):  # loudness momentary maksimum dalam ±0,3 s di sekitar t
    best = -99
    for c in np.arange(t - 0.3, t + 0.31, 0.05):
        i = int(c * SR); j = i + int(0.4 * SR)
        if i < 0: continue
        z = np.sum(np.mean(k[:, i:j] ** 2, axis=1))
        best = max(best, -0.691 + 10 * np.log10(z + 1e-15))
    return best
ev = {"rakit peta": 1.2, "pindai": 2.9, "tik 2023": 6.1, "tilt": 9.3, "hitung 2025": 11.5, "darat 5,16": E["count25"][1], "miliar": E["miliar_in"], "callout": E["callout"] + 0.2,
      "odometer/thud": E["rp_in"], "grid isi": 20.6, "split-flap": E["flap"][0] + 0.2, "IMPACT headline": E["headline"], "dolly": 26.0, "aliran": 28.0,
      "penanda coral": E["marks"][3], "menjauh": E["gather"][0] + 0.3, "garis cahaya": E["line_out"][0] + 0.2, "whoosh logo": E["sentinel"] - 0.2,
      "IMPACT logo": E["sentinel"], "sapuan login": E["sweep"][0] + 0.35}
out = {}
for name, t in ev.items():
    out[name] = {k: round(mom(st[k], t), 1) for k in st}
print(f"{'peristiwa':18} {'VO':>7} {'musik':>7} {'SFX':>7}")
for name, v in out.items():
    print(f"{name:18} {v['voice-mix']:7.1f} {v['music']:7.1f} {v['sfx']:7.1f}")
