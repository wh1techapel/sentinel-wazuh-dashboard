"""Ukur musik relatif VO per kalimat (loudness K-weighted pita penuh, tanpa gating, jendela kalimat) dari stem final, lalu
gabungkan dengan hasil QA master (ebur128 + sinkron) menjadi JSON untuk make_audio_qa.py.

  python tools/v90/audio/line_loudness.py <qa-dir master> <out.json>
"""
import json, re, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import lfilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cues import LINES  # noqa: E402

qa, out = Path(sys.argv[1]), Path(sys.argv[2])
A = Path("public/assets/audio/v90")
mus, sr = sf.read(A / "sentinel-music.wav", always_2d=True)
vo, sr2 = sf.read(A / "sentinel-voice-mix.wav", always_2d=True)
assert sr == sr2


def kw(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)


km, kv = kw(mus), kw(vo)


def L(k, i, j):
    return -0.691 + 10 * np.log10(np.sum(np.mean(k[i:j] ** 2, axis=0)) + 1e-15)


rel = {}
for ln in LINES:
    i, j = int(ln["start"] * sr), int(ln["end"] * sr)
    rel[ln["id"]] = round(float(L(km, i, j) - L(kv, i, j)), 1)
vals = np.array(list(rel.values()))
eb = (qa / "ebur128.txt").read_text()
I = re.search(r"I:\s+(-?[0-9.]+) LUFS", eb).group(1)
LRA = re.search(r"LRA:\s+(-?[0-9.]+) LU", eb).group(1)
TP = re.search(r"Peak:\s+(-?[0-9.]+) dBFS", eb).group(1)
sync = (qa / "sync.txt").read_text().strip()
offs = [float(x) for x in re.findall(r"\(([-0-9.]+)\)", sync)] or [float(x) for x in re.findall(r"-?\d+\.\d+", sync.split(":")[-1])]
res = {
    "music_minus_vo_lu": rel,
    "music_minus_vo_lu_mean": round(float(vals.mean()), 1),
    "music_minus_vo_lu_range": [round(float(vals.min()), 1), round(float(vals.max()), 1)],
    "master_loudness": f"{I.replace('.', ',')} LUFS, LRA {LRA.replace('.', ',')} LU, true peak {TP.replace('.', ',')} dBTP (ebur128 pada audio MP4)",
    "vo_offset_check": "korelasi silang audio MP4 master vs mix WAV di 5–15, 40–50, 80–89 s: " + ", ".join(f"{o:.3f}" for o in offs) + " s; mix vs VO asli: 0,800 s",
}
out.write_text(json.dumps(res, indent=1, ensure_ascii=False))
print(json.dumps(res, ensure_ascii=False))
