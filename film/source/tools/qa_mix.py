"""QA mix (CP-R06): rasio narasi terhadap musik+SFX di setiap rentang ucapan, dari berkas sumber yang dipakai Film.

  sudo tools/run.sh python tools/qa_mix.py

Narasi ditempatkan di frame TIMELINE.json (sama dengan Film.tsx: Sequence dari n.start, berkas utuh). Skor =
public/assets/generated/audio/temp-score.wav (sudah di-duck). Target: narasi ≥ 10 dB di atas musik di setiap baris,
dan tidak ada ucapan yang melewati akhir film.
"""
import json
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "TIMELINE.json").read_text())
G = json.loads((ROOT / "src/generated/vo-guide.json").read_text())
SR, FPS = 48000, 30
TOTAL = TL["meta"]["durationInFrames"]
score, sr = sf.read(ROOT / "public/assets/generated/audio/temp-score.wav")
score = score.mean(axis=1) if score.ndim > 1 else score
assert sr == SR


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


ok = True
print(f"{'baris':6} {'ucapan (frame)':>16} {'VO dB':>7} {'musik dB':>9} {'selisih':>8}")
for n in TL["narration"]:
    f = ROOT / "public/assets/generated/vo-guide" / (f"{n['id']}.wav" if n["id"].startswith("N11") else f"{n['id']}.mp3")
    vo = load(f)
    th = 10 ** (-45 / 20)
    idx = np.where(np.abs(vo) > th)[0]
    a, b = idx[0], idx[-1]
    s0 = int(n["start"] / FPS * SR)
    seg_vo = vo[a:b]
    seg_mu = score[s0 + a:s0 + b]
    end_f = (s0 + b) / SR * FPS
    d = db(seg_vo) - db(seg_mu)
    flag = ""
    if d < 10:
        flag += "  ! < 10 dB"
        ok = False
    if end_f > TOTAL - 6:
        flag += "  ! melewati/terlalu dekat akhir film"
        ok = False
    print(f"{n['id']:6} {(s0 + a) / SR * FPS:7.1f}–{end_f:7.1f} {db(seg_vo):7.1f} {db(seg_mu):9.1f} {d:8.1f}{flag}")
print("LULUS" if ok else "PERIKSA")
