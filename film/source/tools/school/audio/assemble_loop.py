"""Audio SENTINEL-Complete-Loop (131,0 s = iklan pertama 92,0 s + teaser 39,0 s), dirancang untuk diputar berulang.

- Iklan pertama: mix master asli (public/assets/audio/v90/sentinel-mix.wav, TIDAK diubah isinya) dikali satu gain g90 supaya
  narasi Roger di kedua bagian sama keras (loudness ucapan diukur dari stem suara masing-masing).
- Teaser: stem diperpanjang (out/school/audio/ext-*.wav, gain internal) dikali gain master teaser (mix-report), diletakkan
  sehingga 0 film teaser = 92,0 s. Pra-gulir 1,5 s (pad F) jatuh di atas fade-out akhir iklan pertama (tanpa lubang).
- Ekor teaser setelah 39,0 s (reverb + drone D yang meluruh) DILIPAT ke awal file, di atas drone D pembuka iklan pertama
  yang memudar masuk → sambungan loop (131,0 → 0,0) mulus secara audio.
- Master: limiter true-peak −1,5 dBTP, lalu kejar −16 LUFS integrated.
Pemakaian (toolbox): /opt/py/bin/python tools/school/audio/assemble_loop.py
Keluaran: out/school/loop/loop-mix.wav, docs/school/audio/loop-report.json
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import lfilter, resample_poly

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/v90/audio"))
from dsp import SR, db, undb, tp_limit, stereo  # noqa: E402

TARGET = -16.0
CEIL = -1.5
V90_LEN = 92.0
TEASER_LEN = 39.0
LOOP_LEN = V90_LEN + TEASER_LEN
N = int(round(LOOP_LEN * SR))


def kweight(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=-1), axis=-1)


def lufs(x, gate=True):
    X = stereo(x)
    k_ = kweight(X)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    zs = np.array([np.sum(np.mean(k_[:, i : i + blk] ** 2, axis=1)) for i in range(0, X.shape[1] - blk, hop)])
    l_ = -0.691 + 10 * np.log10(zs + 1e-15)
    zs = zs[l_ > -70]
    if not gate:
        return -0.691 + 10 * np.log10(np.mean(zs))
    rel = -0.691 + 10 * np.log10(np.mean(zs)) - 10
    zs2 = zs[(-0.691 + 10 * np.log10(zs)) > rel]
    return -0.691 + 10 * np.log10(np.mean(zs2))


def read(p):
    x, sr = sf.read(p, dtype="float64", always_2d=True)
    assert sr == SR, (p, sr)
    return x.T


v90 = read(ROOT / "public/assets/audio/v90/sentinel-mix.wav")
v90_voice = read(ROOT / "public/assets/audio/v90/sentinel-voice-mix.wav")
ext = json.load(open(ROOT / "out/school/audio/ext.json"))
PRE = ext["pre"]
em, es, ev = (read(ROOT / f"out/school/audio/ext-{k}.wav") for k in ("music", "sfx", "voice"))
rep_t = json.load(open(ROOT / "docs/school/audio/mix-report.json"))
mgA = rep_t["master_gain_db"]
teaser = (em + es + ev) * undb(mgA)
teaser_voice = ev * undb(mgA)

# loudness ucapan (gated, hanya stem suara) → gain iklan pertama agar narasi sama keras
L_v90 = lufs(v90_voice)
L_t = lufs(teaser_voice)
g90 = L_t - L_v90
print(f"narasi: iklan pertama {L_v90:.2f} LUFS, teaser {L_t:.2f} LUFS (gain master teaser {mgA:+.2f} dB) → g90 {g90:+.2f} dB")

loop = np.zeros((2, N))
assert v90.shape[1] == int(round(V90_LEN * SR)), v90.shape
loop[:, : v90.shape[1]] += v90 * undb(g90)
start = int(round((V90_LEN - PRE) * SR))  # sampel ext 0 = film teaser −PRE
L = teaser.shape[1]
head = min(L, N - start)
loop[:, start : start + head] += teaser[:, :head]
tail = teaser[:, head:]
fold = tail.shape[1]
loop[:, :fold] += tail  # ekor setelah akhir file → awal file (loop)

# master
mg = 0.0
for it in range(8):
    y, gr = tp_limit(loop * undb(mg), ceiling_db=CEIL)
    Lx = lufs(y)
    if abs(Lx - TARGET) < 0.08:
        break
    mg += TARGET - Lx
up = np.abs(resample_poly(y, 4, 1, axis=1)).max()
out = ROOT / "out/school/loop/loop-mix.wav"
sf.write(out, y.T.astype(np.float32), SR, subtype="PCM_24")


def st(x, t0, t1):
    a, b = int(t0 * SR), int(t1 * SR)
    k_ = kweight(stereo(x[:, a:b]))
    return round(-0.691 + 10 * np.log10(np.sum(np.mean(k_ ** 2, axis=1)) + 1e-15), 1)


seam = {f"{t:.1f}": st(y, t, t + 0.5) for t in [89.5, 90.0, 90.5, 91.0, 91.5, 92.0, 92.5, 93.0, 128.5, 129.0, 129.5, 130.0, 130.5]}
seam.update({f"{t:.1f}": st(y, t, t + 0.5) for t in [0.0, 0.5, 1.0, 1.5]})
rep = {"loop_len_s": LOOP_LEN, "samples": int(y.shape[1]), "g90_db": round(g90, 2), "teaser_master_gain_db": mgA, "master_gain_db": round(mg, 2),
       "lufs_internal": round(lufs(y), 2), "true_peak_dbtp_internal": round(float(db(up)), 2), "limiter_max_gr_db": round(float(-db(gr.min())), 2),
       "limiter_gr_over_1db_s": round(float(np.sum(gr < undb(-1.0)) / SR), 3), "tail_folded_s": round(fold / SR, 3),
       "narration_lufs_v90_part": round(lufs(v90_voice * undb(g90 + mg)), 2), "narration_lufs_teaser_part": round(lufs(teaser_voice * undb(mg)), 2),
       "seam_loudness_0p5s": seam}
(ROOT / "docs/school/audio/loop-report.json").write_text(json.dumps(rep, indent=1))
print(json.dumps(rep, indent=1))
