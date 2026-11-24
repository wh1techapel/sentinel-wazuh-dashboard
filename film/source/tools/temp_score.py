"""CP-08: skor SEMENTARA untuk animatic (bukan musik final). Disintesis dengan numpy, tanpa sampel pihak ketiga.

Mengikuti bagian musik dan transisi di TIMELINE.json: tegang (berita) → kebisingan memuncak → hening → logo →
groove produk → tenang → penutup. Ducking otomatis di jendela narasi. Juga klik UI di frame klik rekaman nyata.

  sudo tools/run.sh python tools/temp_score.py  →  public/assets/generated/audio/temp-score.wav
"""
import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "TIMELINE.json").read_text())
MARKS = json.loads((ROOT / "src/generated/session-take.marks.json").read_text()) if (ROOT / "src/generated/session-take.marks.json").exists() else None
OUT = ROOT / "public/assets/generated/audio"
SR = 48000
FPS = 30
N = int(SR * TL["meta"]["durationInFrames"] / FPS)
RNG = np.random.default_rng(20261111)
t_all = np.arange(N) / SR
BEAT = 0.5  # 120 BPM


def f2s(f):
    return int(round(f / FPS * SR))


def env(n, a=0.005, r=0.2):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def tone(freq, dur, kind="sine", decay=None):
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "sine":
        x = np.sin(2 * np.pi * freq * t)
    elif kind == "saw":
        x = 2 * ((t * freq) % 1) - 1
    else:  # pluck-ish (sine + 2nd harmonic)
        x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(4 * np.pi * freq * t)
    if decay:
        x *= np.exp(-t / decay)
    return x


def lp(x, fc):
    return sosfilt(butter(2, fc / (SR / 2), "low", output="sos"), x)


def hp(x, fc):
    return sosfilt(butter(2, fc / (SR / 2), "high", output="sos"), x)


def add(buf, x, at, gain=1.0):
    i = f2s(at) if isinstance(at, (int, np.integer)) else int(at * SR)
    j = min(len(buf), i + len(x))
    if i < len(buf):
        buf[i:j] += x[: j - i] * gain


def note(name):
    names = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    n = names[name[0]] + (1 if "#" in name else 0) - (1 if name[1:2] == "b" else 0)
    octv = int(name[-1])
    return 440 * 2 ** ((n - 9) / 12 + (octv - 4))


music = np.zeros(N)
sfx = np.zeros(N)
clicks = np.zeros(N)  # klik UI: tidak di-duck

# ── M1 Tension f0–420: drone + tik ──
drone = (np.sin(2 * np.pi * note("D2") * t_all) + 0.6 * np.sin(2 * np.pi * note("A2") * t_all)) * 0.18
drone *= np.clip((t_all - 0.0) / 1.5, 0, 1) * np.clip((18.8 - t_all) / 0.2, 0, 1)
drone = lp(drone, 400)
music += drone
for b in np.arange(0.5, 18.8, BEAT):
    click = hp(RNG.standard_normal(int(0.03 * SR)), 5000) * env(int(0.03 * SR), 0.001, 0.025) * (0.05 + 0.05 * (b > 12))
    add(music, click, b)
for cut in (108, 198):  # hit di match cut kartu
    noise = np.zeros(int(1.2 * SR))
    noise[: int(0.4 * SR)] = lp(RNG.standard_normal(int(0.4 * SR)), 900) * env(int(0.4 * SR), 0.002, 0.35) * 0.25
    boom = tone(55, 1.2, decay=0.35) * 0.55 + noise
    add(music, boom, cut)
for f in range(127, 190, 3):  # digit bergulir
    add(sfx, tone(2400, 0.02, decay=0.008) * 0.05, f)

# ── M2 Overload f420–565: pad naik + ping notifikasi makin rapat ──
o0, o1 = 420 / FPS, 565 / FPS
seg = (t_all >= o0) & (t_all < o1)
ramp = np.clip((t_all - o0) / (o1 - o0), 0, 1)
pad = sum(np.sin(2 * np.pi * note(n) * t_all) for n in ("D3", "Eb3", "A3", "Bb3")) * 0.07 * ramp * seg
music += lp(pad, 1800)
# Aliran data: tik halus yang rapat (kebisingan), lalu menipis saat satu pola ditemukan (f480–560).
t = 300 / FPS
while t < o1:
    dens = 0.05 if t < 480 / FPS else 0.05 + 0.25 * (t - 480 / FPS) / ((560 - 480) / FPS)
    fr = [2600, 3100, 3700, 4400][int(t * 97) % 4]
    add(sfx, tone(fr, 0.025, decay=0.006) * 0.04, t)
    t += dens * (0.6 + 0.8 * RNG.random())
# tanda coral per baris mencurigakan (f420–478), nada rendah yang sama
for k, fr in enumerate(range(424, 478, 7)):
    add(sfx, tone(880, 0.09, decay=0.04) * 0.06, fr)
# fokus ditemukan: satu nada jernih
add(sfx, tone(1320, 0.5, decay=0.25) * 0.07, 540)
# napas di hening
breath = lp(RNG.standard_normal(int(0.8 * SR)), 1200) * np.hanning(int(0.8 * SR)) * 0.08
add(sfx, breath, 576)

# ── M4 Reveal f590–750 + M5 Product f750–1950 + M6 Clarity + M7 Closing ──
chord_F = [note(n) for n in ("F3", "A3", "C4", "G4")]
chord_Dm = [note(n) for n in ("D3", "F3", "A3", "E4")]
chord_Bb = [note(n) for n in ("Bb2", "D3", "F3", "C4")]
chord_C = [note(n) for n in ("C3", "E3", "G3", "D4")]
prog = [chord_Dm, chord_Bb, chord_F, chord_C]
pad2 = np.zeros(N)
for k, start in enumerate(np.arange(590 / FPS, 2118 / FPS, 4.0)):
    ch = prog[k % 4]
    dur = 4.2
    x = sum(tone(f, dur, "saw") for f in ch) * 0.025
    x = lp(x, 1400) * env(len(x), 0.6, 1.0)
    add(pad2, x, start)
music += pad2
add(music, tone(note("A5"), 3.0, decay=1.1) * 0.22 + tone(note("E6"), 3.0, decay=0.8) * 0.08, 618)  # bel "Inilah SENTINEL"
# groove produk: kick lembut, sub, pluck arpeggio, hat
for b in np.arange(960 / FPS, 1950 / FPS, BEAT):
    k = int(round((b - 960 / FPS) / BEAT))
    if k % 2 == 0:
        add(music, tone(52, 0.35, decay=0.09) * 0.45, b)
    add(music, hp(RNG.standard_normal(int(0.02 * SR)), 7000) * env(int(0.02 * SR), 0.001, 0.015) * 0.05, b + BEAT / 2)
    ch = prog[int((b - 590 / FPS) // 4.0) % 4]
    add(music, tone(ch[k % 4] * 2, 0.4, "pluck", decay=0.16) * 0.07, b)
for b in np.arange(780 / FPS, 1950 / FPS, 2 * BEAT):
    ch = prog[int((b - 590 / FPS) // 4.0) % 4]
    add(music, lp(tone(ch[0] / 2, 1.0, "saw", decay=0.6), 220) * 0.12, b)
for lift in (1200, 1500, 1710):  # swell kecil
    sw = hp(RNG.standard_normal(int(1.0 * SR)), 3000) * np.linspace(0, 1, int(1.0 * SR)) ** 2 * 0.05
    add(music, sw, lift - 30)
# tenang: pluck jarang
for b in np.arange(1950 / FPS, 2118 / FPS, 1.0):
    ch = prog[int((b - 590 / FPS) // 4.0) % 4]
    add(music, tone(ch[2] * 2, 1.2, "pluck", decay=0.5) * 0.06, b)
# penutup: akor resolusi + sting (CP-R06: −12 frame, sting = logo membuka f2128)
for f in (note("F2"), note("C3"), note("F3"), note("A3"), note("C4"), note("G4")):
    add(music, lp(tone(f, 4.0, "saw") * env(int(4.0 * SR), 0.05, 2.5), 1500) * 0.03, 2130)
add(music, tone(note("C6"), 3.2, decay=1.2) * 0.2 + tone(note("F5"), 3.2, decay=1.4) * 0.12, 2136)
add(music, tone(48, 1.6, decay=0.5) * 0.4, 2136)
music[f2s(2118):] = lp(music[f2s(2118):], 2600)

# ── SFX transisi ──
def whoosh(dur, gain, fc=1800):
    n = int(dur * SR)
    x = lp(RNG.standard_normal(n), fc) * np.hanning(n) * gain
    return x


for a, b, g in ((262, 338, 0.06), (346, 378, 0.07), (520, 556, 0.06), (735, 757, 0.07), (1935, 1990, 0.05), (2098, 2124, 0.05)):
    add(sfx, whoosh((b - a) / FPS, g), a)
add(sfx, tone(880, 0.6, decay=0.25) * 0.08 + tone(1320, 0.6, decay=0.2) * 0.05, 2128)
# klik UI pada frame klik rekaman nyata
if MARKS:
    off = MARKS["film_offset"]
    CUTS = MARKS["cuts"]

    def film_at(c):
        rem = 0
        for k in CUTS:
            if c < k["from_clip"]:
                return c + off - rem
            if c < k["to_clip"]:
                return None
            rem += k["to_clip"] - k["from_clip"]
        return c + off - rem

    for m in MARKS["mouse"]:
        if m[3] == "down":
            fa = film_at(m[0])
            if fa is not None:
                add(clicks, hp(tone(3200, 0.03, decay=0.006), 1500) * 0.12, int(round(fa)))

# ── Ducking adaptif di bawah narasi (CP-R06) ──
# Dulu: satu kedalaman (×0,45 = −6,9 dB) untuk semua baris; QA tools/qa_mix.py menemukan N01/N02 hanya ±6 dB dan
# N11a 3,6 dB di atas musik. Kini kedalaman dicari per baris sampai musik+SFX ≥ 12 dB di bawah narasi (diukur pada
# rentang ucapan nyata berkas guide, pada level akhir setelah normalisasi). Klik UI tidak di-duck.
import subprocess  # noqa: E402

VODIR = ROOT / "public/assets/generated/vo-guide"


def load_vo(nid):
    f = VODIR / (f"{nid}.wav" if nid.startswith("N11") else f"{nid}.mp3")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


MARGIN = 12.0
LINES = []
for n in TL["narration"]:
    vo = load_vo(n["id"])
    idx = np.where(np.abs(vo) > 10 ** (-45 / 20))[0]
    s0 = f2s(n["start"])
    LINES.append({"id": n["id"], "win": (s0 - int(0.15 * SR), f2s(n["end"]) + int(0.2 * SR)),
                  "speech": (s0 + idx[0], min(N, s0 + idx[-1])), "vo_db": rms_db(vo[idx[0]:idx[-1]])})
gains = {L["id"]: 0.45 for L in LINES}
bed = music + sfx
k = int(0.12 * SR)
for _ in range(8):
    duck = np.ones(N)
    for L in LINES:
        a, b = max(0, L["win"][0]), min(N, L["win"][1])
        duck[a:b] = np.minimum(duck[a:b], gains[L["id"]])
    duck = np.convolve(duck, np.ones(k) / k, mode="same")
    mix = bed * duck + clicks
    scale = 0.7 / (np.max(np.abs(mix)) or 1)
    done = True
    for L in LINES:
        a, b = L["speech"]
        lvl = rms_db(bed[a:b] * duck[a:b] * scale)
        need = L["vo_db"] - MARGIN
        if lvl > need + 0.3:
            gains[L["id"]] = max(0.08, gains[L["id"]] * 10 ** ((need - lvl) / 20))
            done = False
    if done:
        break
mix = mix * scale
for L in LINES:
    a, b = L["speech"]
    print(f"  duck {L['id']:5} ×{gains[L['id']]:.2f}  VO {L['vo_db']:6.1f} dB  musik {rms_db(bed[a:b] * duck[a:b] * scale):6.1f} dB")
OUT.mkdir(parents=True, exist_ok=True)
sf.write(OUT / "temp-score.wav", np.stack([mix, mix], 1).astype(np.float32), SR, subtype="PCM_24")
print("temp-score.wav", N / SR, "s")
