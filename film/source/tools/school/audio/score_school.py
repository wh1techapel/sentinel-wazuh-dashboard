"""SENTINEL for School — teaser "Coming Soon": skor musik + SFX + mix. Semua bunyi DISINTESIS di sini dengan mesin dan
instrumen yang sama dengan iklan SENTINEL pertama (tools/v90/audio/dsp.py + fungsi instrumen yang disalin dari
tools/v90/audio/score.py): tanpa sampel, loop, MIDI pihak ketiga, atau soundfont → lisensi bersih untuk distribusi.
VO ElevenLabs asli TIDAK diubah isi/pitch/tempo: hanya digeser 1,0 s, di-resample 44,1 → 48 kHz (polifase), diberi gain,
kompresi ringan, dan limiter puncak — rantai yang SAMA dengan iklan pertama, supaya narasi kedua video sama keras di loop.

Identitas musik (lanjutan iklan pertama): F mayor (akhir iklan pertama) → D minor (jejak serangan) → groove investigasi →
lepas di "sekolah" → groove lebih terang → tiga akor tepat pada tiga kata kerja → impact tonal merek F(add9) di "SENTINEL."
→ motif C–G–F setelah "Soon." → pad melemah ke warna D minor = menyambung drone D pembuka iklan pertama (loop).

Linimasa buffer: -PRE … TOTAL+POST detik film (pra-gulir untuk sambungan dari iklan pertama, ekor reverb untuk loop).
Keluaran:
  public/assets/audio/school/school-{mix,music,sfx,voice}.wav   (0 … 39,0 s; mix = teaser mandiri, −16 LUFS)
  out/school/audio/ext-{music,sfx,voice}.wav                    (−PRE … TOTAL+POST, gain internal yang sama; untuk loop)
  docs/school/audio/{mix-report,cue-log}.json
Pemakaian (toolbox): /opt/py/bin/python tools/school/audio/score_school.py [--target -16]
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import lfilter, resample_poly

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "tools/v90/audio"))
from dsp import (SR, RNG, T, ns, saw, sine, fm, noise, supersaw, adsr, expdecay, fade, lp, hp, bp, sweep, pan, stereo,  # noqa: E402
                 make_ir, reverb, delay, sat, place, db, undb, tp_limit)

TARGET_LUFS = float(sys.argv[sys.argv.index("--target") + 1]) if "--target" in sys.argv else -16.0
CEIL_DBTP = -1.5  # limiter internal; AAC menambah ±0,3 dB → ≤ −1 dBTP di MP4
VO_OFFSET = 1.0
TOTAL = 39.0
PRE = 1.5
POST = 3.5
N = ns(PRE + TOTAL + POST)
OUT = ROOT / "public/assets/audio/school"
EXT = ROOT / "out/school/audio"
DOC = ROOT / "docs/school/audio"
CUELOG = []

# ── waktu kata (sama dengan src/school/time.ts) ──────────────────────────────
A = json.load(open(ROOT / "src/school/vo-alignment.json"))
W = {(w["line"], w["idx"]): w for w in A["words"]}
ws = lambda l, i: W[(l, i)]["s"] + VO_OFFSET
we = lambda l, i: W[(l, i)]["e"] + VO_OFFSET
LINES = [{**l, "start": l["start"] + VO_OFFSET, "end": l["end"] + VO_OFFSET} for l in A["lines"]]
K = dict(
    setiap=ws("L01", 0), jejak=ws("L01", 3), jejakE=we("L01", 3), namun=ws("L02", 0), membaca=ws("L02", 6), membacaE=we("L02", 6),
    di=ws("L03", 0), peringatan=ws("L03", 3), ada=ws("L03", 4), pola=ws("L03", 5), bukti=ws("L03", 9), dan=ws("L03", 13),
    keputusan=ws("L03", 14), diambil=ws("L03", 17), diambilE=we("L03", 17), bagaimana=ws("L04", 0), pengalaman=ws("L04", 2),
    dimulai=ws("L04", 5), sekolah=ws("L04", 8), sekolahE=we("L04", 8), satu=ws("L05", 0), soc=ws("L05", 2), socE=we("L05", 2),
    setiap2=ws("L06", 0), siswa=ws("L06", 1), sendiri=ws("L06", 5), sendiriE=we("L06", 5), belajar=ws("L07", 0), deteksi=ws("L07", 1),
    analisis=ws("L07", 2), memahami=ws("L07", 4), ancamanE=we("L07", 6), inilah=ws("L08", 0), berikutnya=ws("L08", 2),
    dari=ws("L08", 3), sentinel1=ws("L08", 4), sentinel1E=we("L08", 4), sentinel2=ws("L09", 0), for_=ws("L09", 1),
    school=ws("L09", 2), schoolE=we("L09", 2), coming=ws("L10", 0), soon=ws("L10", 1), soonE=we("L10", 1),
)
# ── waktu visual (rumus SAMA dengan src/school/*.tsx; ubah keduanya bersamaan) ─
S1 = dict(close0=0.42, close1=0.95, head=K["setiap"] - 0.02, step=0.19, dur=0.3, wall0=K["namun"] - 0.05, scan0=K["membaca"] - 0.08,
          scan1=K["membaca"] + 0.5, collapse0=K["membacaE"] - 0.1, collapse1=K["membacaE"] + 0.28, uiIn0=K["membacaE"] + 0.22, uiIn1=K["di"] - 0.05)
S2 = dict(click1=K["bukti"] - 0.16, open0=K["bukti"] - 0.1, open1=K["bukti"] + 0.18, scroll0=K["dan"] - 0.12, scroll1=K["dan"] + 0.2,
          click2=K["keputusan"] + 0.3, type0=K["keputusan"] + 0.52, type1=K["diambil"] + 0.02, saved=K["diambil"] + 0.06,
          pull0=K["bagaimana"] - 0.25, pull1=K["dimulai"] + 0.05, end=K["satu"] - 0.2)
S4 = dict(start=S2["end"], shrink1=S2["end"] + 0.85, soc=K["soc"] - 0.04, morph0=K["setiap2"] - 0.05, morph1=K["setiap2"] + 0.85,
          active=K["siswa"] + 0.1, out0=K["belajar"] - 0.34, out1=K["belajar"] + 0.26)
X1, X2, PUSH = K["analisis"] - 0.2, K["memahami"] - 0.16, 0.34
S5_END = K["inilah"] - 0.15
S6 = dict(cam1=K["berikutnya"] + 0.2, hand=K["berikutnya"] + 0.08, glide0=K["berikutnya"] + 0.18, glide1=K["sentinel1"] - 0.05,
          flash=K["sentinel1"], forIn=K["for_"] - 0.05, coming=K["coming"] - 0.06, tag1=K["soonE"] + 0.12, tag2=K["soonE"] + 0.46, out0=37.85, out1=38.6)


def P(t):
    """detik film → detik buffer."""
    return t + PRE


def log(kind, name, t0, t1=None, note=""):
    CUELOG.append({"bus": kind, "cue": name, "t0": round(t0, 3), "t1": round(t1, 3) if t1 is not None else None, "note": note})


def note(nm):
    names = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    k = names[nm[0]]
    rest = nm[1:]
    if rest.startswith("#"):
        k += 1
        rest = rest[1:]
    elif rest.startswith("b"):
        k -= 1
        rest = rest[1:]
    return 440.0 * 2 ** ((k - 9) / 12 + (int(rest) - 4))


def bus():
    return np.zeros((2, N))


HALL = make_ir(3.2, 2.6, 1.4, 4.5, 0.025, seed=11)
ROOM = make_ir(1.2, 0.9, 0.5, 1.6, 0.012, seed=5)
drone, pads, pulse, ticks, arp, bass, drums, lead, shimmer, hits = (bus() for _ in range(10))


# ── instrumen (disalin dari tools/v90/audio/score.py, identik) ───────────────
def pad_chord(dst, notes, t0, t1, gain=0.05, cutoff=1400, attack=1.2, release=2.0, voices=5, detune=12):
    dur = t1 - t0 + release
    n = ns(dur)
    acc = np.zeros((2, n))
    for f in notes:
        acc += supersaw(f, dur, voices=voices, detune_cents=detune)
    env = adsr(n, a=attack, d=0.4, s=0.85, r=release, hold=t1 - t0)
    acc = lp(acc * env, cutoff) * gain
    place(dst, acc, P(t0))


def bell(dst, f, t0, gain=0.05, decay=2.2, ratio=3.5, index=2.5, p=0.0):
    dur = decay * 2.5
    n = ns(dur)
    bright = min(1.0, index / 2.5)
    x = np.zeros(n)
    for r_, a_, d_ in ((1.0, 1.0, 1.0), (2.0, 0.30, 0.55), (2.76, 0.28 * bright, 0.45), (5.40, 0.13 * bright, 0.25), (8.93, 0.05 * bright, 0.12)):
        if f * r_ < 0.45 * SR:
            x += a_ * sine(f * r_, dur, phase0=RNG.random() * 6.28) * expdecay(n, decay * d_)
    x += hp(noise(dur), 6000) * expdecay(n, 0.002) * 0.15 * bright
    place(dst, pan(fade(x, 0.001, 0.3) * gain, p), P(t0))


def pluck(dst, f, t0, gain=0.04, decay=0.35, p=0.0, bright=2.2):
    x = fm(f, decay * 4, ratio=2.0, index=bright, idx_decay=decay * 0.25, amp_decay=decay)
    x += 0.4 * sine(f / 2, decay * 4) * expdecay(ns(decay * 4), decay * 0.7)
    place(dst, pan(fade(x, 0.001, 0.05) * gain, p), P(t0))


def kick(dst, t0, gain=0.5):
    n = ns(0.6)
    t = T(n)
    f = 46 + 70 * np.exp(-t / 0.035)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * expdecay(n, 0.2)
    x += hp(noise(0.6), 2500) * expdecay(n, 0.0025) * 0.25
    place(dst, lp(sat(x, 1.4), 5000) * gain, P(t0))


def hat(dst, t0, gain=0.03, decay=0.03, p=0.0, fc=7500):
    n = ns(0.2)
    x = hp(noise(0.2), fc) * expdecay(n, decay)
    place(dst, pan(x * gain, p), P(t0))


def sub(dst, f, t0, dur, gain=0.18):
    n = ns(dur + 0.15)
    x = sine(f, dur + 0.15) + 0.12 * sine(2 * f, dur + 0.15)
    x *= adsr(n, 0.012, 0.1, 0.9, 0.12, hold=dur)
    place(dst, sat(x, 1.2) * gain, P(t0))


def impact(dst, t0, chord, gain=0.5, sub_f=38.0, bright=1600, tail=2.6):
    n = ns(tail + 1.0)
    t = T(n)
    f = sub_f + 34 * np.exp(-t / 0.09)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * expdecay(n, tail * 0.45)
    body = np.sin(2 * np.pi * np.cumsum(60 + 70 * np.exp(-t / 0.04)) / SR) * expdecay(n, 0.25) * 0.5
    nz = lp(noise(tail + 1.0), 2800) * expdecay(n, 0.05) * 0.35 + lp(noise(tail + 1.0), 700) * expdecay(n, 0.9) * 0.18
    ton = np.zeros((2, n))
    for fq in chord:
        ton += supersaw(fq, tail + 1.0, voices=5, detune_cents=10)
    ton = lp(ton * adsr(n, 0.004, 0.6, 0.35, tail * 0.8), bright) * 0.12
    x = stereo(sat(s + body + nz, 1.3)) + ton
    place(dst, x * gain, P(t0))


def riser(dst, t0, t1, gain=0.06, f0=300, f1=6000, tone_f0=180, tone_f1=900):
    dur = t1 - t0
    n = ns(dur)
    t = T(n)
    u = t / dur
    fc = f0 * (f1 / f0) ** (u ** 1.5)
    x = sweep(noise(dur), fc, "band") * (u ** 2.2)
    tn = sine(tone_f0 * (tone_f1 / tone_f0) ** u, dur) * (u ** 2) * 0.25
    place(dst, stereo(fade(x + tn, 0.05, 0.03)) * gain, P(t0))


def reverse_swell(dst, t_end, dur, chord, gain=0.06):
    n = ns(dur)
    acc = np.zeros((2, n))
    for f in chord:
        acc += supersaw(f, dur, voices=3, detune_cents=8)
    acc = lp(acc, 2500) * np.linspace(0, 1, n) ** 3
    nz = stereo(hp(noise(dur), 1500) * np.linspace(0, 1, n) ** 4 * 0.5)
    place(dst, (acc * 0.12 + nz) * gain, P(t_end - dur))


def shimmer_layer(dst, chord, t0, t1, gain=0.012, sparkle=6.0):
    dur = t1 - t0
    n = ns(dur + 1.5)
    tt = T(n)
    acc = np.zeros((2, n))
    for j, f in enumerate(chord):
        am = 0.6 + 0.4 * np.sin(2 * np.pi * (0.13 + 0.07 * j) * tt + j)
        acc += pan(sine(f, dur + 1.5) * am, (-0.7 + 1.4 * j / max(1, len(chord) - 1)))
    env = adsr(n, 0.5, 0.3, 0.9, 1.5, hold=dur)
    acc *= env
    g = np.random.default_rng(int(abs(t0) * 1000) + 7)
    for _ in range(int(sparkle * dur)):
        ts = g.random() * dur
        f = chord[g.integers(len(chord))] * 2
        x = sine(f, 0.25) * expdecay(ns(0.25), 0.05)
        place(acc, pan(x * 0.5, g.uniform(-0.9, 0.9)), ts)
    place(dst, hp(acc, 1800) * gain, P(t0))


def drone_layer(dst, root, t0, t1, fin=1.5, fout=1.5, gain=1.0, cut=(220, 420)):
    """Drone gelap (D1/D2 + gergaji detune terfilter) — sama dengan drone pembuka iklan pertama."""
    dur = t1 - t0
    n = ns(dur)
    tt = T(n)
    lfo = 1 + 0.12 * np.sin(2 * np.pi * 0.07 * tt)
    dr = (sine(root, dur) * 0.55 + sine(root * 2, dur) * 0.25) * lfo
    sawl = np.stack([saw(root * 2 * 2 ** (-6 / 1200), dur) + 0.7 * saw(root * 3 * 2 ** (5 / 1200), dur),
                     saw(root * 2 * 2 ** (6 / 1200), dur) + 0.7 * saw(root * 3 * 2 ** (-5 / 1200), dur)])
    sawl = sweep(sawl, np.interp(tt, [0, dur], list(cut)), "low") * 0.11
    env = np.interp(tt, [0, fin, max(fin, dur - fout), dur], [0, 1, 1, 0])
    place(dst, (stereo(dr) * 0.16 + sawl) * env * gain, P(t0))


# ════════════════════════════════════════════════════════════════════════════
# MUSIK
# ════════════════════════════════════════════════════════════════════════════
F_ADD9 = [note("F2"), note("C3"), note("F3"), note("A3"), note("C4"), note("G4")]
FMAJ9 = [note("F2"), note("C3"), note("E3"), note("G3"), note("A3")]

# M0 (−1,2 … 1,0): F mayor iklan pertama berlanjut (pra-gulir untuk loop), lalu meredup menjadi D minor saat logo menutup
pad_chord(pads, FMAJ9, -1.3, 0.8, gain=0.042, cutoff=1600, attack=0.9, release=1.1)
shimmer_layer(shimmer, [note("F6"), note("A6"), note("C7")], -1.3, 0.45, gain=0.01, sparkle=2.0)
log("music", "M0 pad Fmaj9 (lanjutan akhir iklan pertama) + kilau tipis", -1.2, 0.75, "pra-gulir 1,2 s untuk loop")
reverse_swell(hits, S1["close1"] + 0.02, 0.6, [note("D3"), note("A3")], gain=0.035)
log("music", "tarikan napas terbalik saat logo menutup → garis", S1["close1"] - 0.58, S1["close1"] + 0.02)

# M1 (1,0 … 7,05): jejak serangan — drone D, denyut 72 BPM, Dm(add9) → Eb/D (frigia, 'Namun') → A7sus4 → Dm di alert
A_END = S1["uiIn1"]
drone_layer(drone, note("D1"), 0.75, A_END + 1.4, fin=0.9, fout=1.6, cut=(180, 700))
log("music", "M1 drone D (D1/D2 + gergaji terfilter membuka)", 0.75, A_END + 1.4)
M1 = [
    (S1["head"], K["namun"], [note("D2"), note("A2"), note("E3"), note("F3")], 0.026, 1000, "Dm(add9) — 'Setiap serangan…'"),
    (K["namun"], K["membaca"], [note("D2"), note("Eb3"), note("G3"), note("Bb3")], 0.03, 1250, "Eb/D (frigia) — 'Namun'"),
    (K["membaca"], A_END, [note("A1"), note("D3"), note("E3"), note("G3")], 0.032, 1500, "A7sus4 — memindai, menegang"),
]
for t0, t1, ch, g, fc, nm in M1:
    pad_chord(pads, ch, t0 - 0.12, t1 + 0.08, gain=g, cutoff=fc, attack=0.7, release=1.2)
    log("music", f"pad {nm}", t0, t1)
beat_a = 60 / 72
t = S1["head"]
k = 0
while t < A_END - 0.1:
    n = ns(0.45)
    x = sine(52, 0.45) * expdecay(n, 0.11) + 0.3 * sine(104, 0.45) * expdecay(n, 0.05)
    place(pulse, lp(x, 220) * 0.2 * (0.6 if t < K["namun"] else 0.85), P(t))
    if t >= K["namun"]:
        place(pulse, lp(x, 200) * 0.2 * 0.4, P(t + beat_a / 2))
    t += beat_a
t = S1["head"]
while t < A_END - 0.1:
    acc = [1.0, 0.45, 0.65, 0.45][k % 4]
    hat(ticks, t, gain=0.009 * acc * (1.4 if t > K["namun"] else 1.0), decay=0.006, p=0.25 * (-1) ** k, fc=5200)
    k += 1
    t += beat_a / 4
log("music", "denyut sub 72 BPM + tik pemantauan 16-an (8-an mulai 'Namun')", S1["head"], A_END)
bell(lead, note("A5"), K["jejak"] + 0.02, gain=0.024, decay=1.8, ratio=2.0, index=0.8, p=0.1)
log("music", "nada temuan A5 — 'jejak' (IP penyerang menyala)", K["jejak"] + 0.02)
riser(hits, K["membaca"] - 0.2, A_END, gain=0.04, f0=400, f1=6000, tone_f0=220, tone_f1=880)
log("music", "riser terkendali: pindai → 8 kejadian memadat jadi satu alert", K["membaca"] - 0.2, A_END)

# M2 (7,08 … 15,58): groove investigasi 113 BPM, 4 birama tepat sampai 'Bagaimana' (frasa VO jatuh ±0,4 s sebelum birama)
B0 = K["di"]
BAR2 = (K["bagaimana"] - B0) / 4
beat2 = BAR2 / 4
M2 = [("Dm7", ["D2", "A2", "C3", "F3", "A3"]), ("Bbmaj7", ["Bb1", "F2", "A2", "D3", "F3"]), ("F/A", ["A1", "F2", "C3", "F3", "A3"]), ("Csus4", ["C2", "G2", "C3", "F3", "G3"])]
ARP_PAT = [0, 2, 4, 3, 1, 4, 2, 3]
for b, (nm, ch) in enumerate(M2):
    tb = B0 + b * BAR2
    fr = [note(x) for x in ch]
    pad_chord(pads, fr[1:], tb, tb + BAR2, gain=0.022 + 0.002 * b, cutoff=1500 + 250 * b, attack=0.35, release=0.9, voices=4)
    for q in range(4):
        sub(bass, fr[0], tb + q * beat2, beat2 * 0.85, gain=0.11 if q % 2 == 0 else 0.075)
    for e8 in range(8):
        f = fr[1 + ARP_PAT[(e8 + b) % 8] % (len(fr) - 1)] * 2
        pluck(arp, f, tb + e8 * beat2 / 2, gain=0.013 + 0.002 * b, decay=0.2, p=0.45 * (-1) ** e8, bright=1.3 + 0.25 * b)
    if b >= 1:
        for q in (0, 2):
            kick(drums, tb + q * beat2, gain=0.2)
    if b >= 2:
        for q in range(4):
            hat(drums, tb + q * beat2 + beat2 / 2, gain=0.014, decay=0.03, p=0.2)
    if b == 3:
        for s16 in range(16):
            hat(drums, tb + s16 * beat2 / 4, gain=0.005 * (1.4 if s16 % 4 == 2 else 1.0), decay=0.015, p=-0.3, fc=9000)
    log("music", f"M2 groove investigasi birama {b + 1}: {nm} (~{60 / beat2:.0f} BPM)", tb, tb + BAR2)
riser(hits, K["bagaimana"] - 1.1, K["bagaimana"] - 0.05, gain=0.025, f0=500, f1=5000)

# M3 (15,58 … 19,39): lepas — drum berhenti di 'Bagaimana', pad terbuka Bbmaj9 → Gm9 → Csus4, swell ke 'sekolah', mekar F(add9)
pad_chord(pads, [note("Bb1"), note("F2"), note("A2"), note("C3"), note("D3")], K["bagaimana"] - 0.3, K["dimulai"], gain=0.05, cutoff=1800, attack=0.45, release=1.2)
pad_chord(pads, [note("G1"), note("D2"), note("F2"), note("A2"), note("Bb2")], K["dimulai"], K["sekolah"] - 0.05, gain=0.045, cutoff=1600, attack=0.5, release=0.8)
reverse_swell(hits, K["sekolah"] - 0.02, 0.9, [note("C3"), note("F3"), note("G3")], gain=0.045)
pad_chord(pads, F_ADD9[:5], K["sekolah"] - 0.02, K["satu"] + 0.1, gain=0.04, cutoff=1900, attack=0.12, release=1.0)
sub(bass, note("F1"), K["sekolah"], K["satu"] - K["sekolah"] - 0.1, gain=0.09)
shimmer_layer(shimmer, [note("F6"), note("A6"), note("C7"), note("G6")], K["sekolah"], K["satu"] + 0.6, gain=0.009, sparkle=3.0)
drone_layer(drone, note("F1"), K["bagaimana"] - 0.6, K["satu"] + 0.5, fin=0.7, fout=0.6, gain=0.8, cut=(260, 420))
t = K["bagaimana"]
k = 0
while t < K["sekolah"] - 0.3:
    ch = [note("D4"), note("F4"), note("A4"), note("C5")] if t < K["dimulai"] else [note("D4"), note("F4"), note("G4"), note("Bb4")]
    pluck(arp, ch[k % 4], t, gain=0.011, decay=0.3, p=0.4 * (-1) ** k, bright=1.0)
    k += 1
    t += beat2 * 2
log("music", "M3 lepas: Bbmaj9 → Gm9 → swell → F(add9) mekar di 'sekolah' (+ pedal F, pluck setengah-waktu)", K["bagaimana"], K["satu"])

# M4 (19,39 … 25,29): groove kembali lebih terang (122 BPM), F – C/E – Dm7; motif C–G–F tipis (bel)
B4 = K["satu"]
BAR4 = (K["belajar"] - B4) / 3
beat4 = BAR4 / 4
M4 = [("F", ["F2", "C3", "F3", "A3", "C4"]), ("C/E", ["E2", "C3", "E3", "G3", "C4"]), ("Dm7", ["D2", "A2", "C3", "F3", "A3"])]
for b, (nm, ch) in enumerate(M4):
    tb = B4 + b * BAR4
    fr = [note(x) for x in ch]
    pad_chord(pads, fr[1:], tb, tb + BAR4, gain=0.024, cutoff=1800 + 200 * b, attack=0.3, release=0.9, voices=4)
    for q in range(4):
        sub(bass, fr[0], tb + q * beat4, beat4 * 0.85, gain=0.12 if q % 2 == 0 else 0.08)
    for e8 in range(8):
        f = fr[1 + ARP_PAT[(e8 + b) % 8] % (len(fr) - 1)] * 2
        pluck(arp, f, tb + e8 * beat4 / 2, gain=0.016, decay=0.22, p=0.45 * (-1) ** e8, bright=1.7)
    for q in (0, 2):
        kick(drums, tb + q * beat4, gain=0.23)
    for q in range(4):
        hat(drums, tb + q * beat4 + beat4 / 2, gain=0.015, decay=0.03, p=0.2)
    log("music", f"M4 groove workspace birama {b + 1}: {nm} (~{60 / beat4:.0f} BPM)", tb, tb + BAR4)
for j, f in enumerate((note("C5"), note("G5"), note("F5"))):
    bell(lead, f, B4 + BAR4 * (0.5 + j * 0.85), gain=0.011, decay=1.6, ratio=2.0, index=0.9, p=0.15 * (j - 1))
log("music", "motif C–G–F tipis (bel) di atas groove workspace", B4 + BAR4 * 0.5, B4 + BAR4 * 2.2)

# M5 (25,29 … 30,41): DETECT → ANALYZE → UNDERSTAND — akor berganti TEPAT pada tiga kata kerja, groove penuh
M5 = [(K["belajar"], K["analisis"], "Bbmaj7", ["Bb1", "F2", "A2", "D3", "F3"]), (K["analisis"], K["memahami"], "C", ["C2", "G2", "C3", "E3", "G3"]),
      (K["memahami"], K["inilah"], "Dm7", ["D2", "A2", "C3", "F3", "A3"])]
beat5 = beat4
for i, (t0, t1, nm, ch) in enumerate(M5):
    fr = [note(x) for x in ch]
    a0 = t0 if i else K["belajar"]
    pad_chord(pads, fr[1:], a0 - 0.05, t1, gain=0.026, cutoff=2000 + 200 * i, attack=0.12, release=0.7, voices=4)
    t = a0
    q = 0
    while t < t1 - 0.05:
        sub(bass, fr[0], t, beat5 * 0.85, gain=0.12 if q % 2 == 0 else 0.08)
        if q % 2 == 0:
            kick(drums, t, gain=0.24)
        hat(drums, t + beat5 / 2, gain=0.016, decay=0.03, p=0.2)
        for s16 in range(4):
            hat(drums, t + s16 * beat5 / 4, gain=0.005 * (1.4 if s16 == 2 else 1.0), decay=0.015, p=-0.3, fc=9000)
        for e8 in range(2):
            f = fr[1 + ARP_PAT[(2 * q + e8 + i) % 8] % (len(fr) - 1)] * 2
            pluck(arp, f, t + e8 * beat5 / 2, gain=0.017, decay=0.22, p=0.45 * (-1) ** e8, bright=1.9)
        q += 1
        t += beat5
    log("music", f"M5 {['DETECT', 'ANALYZE', 'UNDERSTAND'][i]}: {nm} tepat di kata kerja", t0, t1)

# M6 (30,41 … 34,80): reveal — drum berhenti di 'Inilah'; Gm9 → Csus4; swell → IMPACT TONAL F(add9) di 'SENTINEL.'
pad_chord(pads, [note("G1"), note("D2"), note("F2"), note("A2"), note("Bb2")], K["inilah"] - 0.2, K["dari"], gain=0.045, cutoff=1700, attack=0.35, release=0.9)
drone_layer(drone, note("F1"), K["inilah"] - 0.5, K["sentinel1"] + 0.3, fin=0.6, fout=0.4, gain=0.7, cut=(240, 520))
for j, tt_ in enumerate(np.arange(K["inilah"], K["sentinel1"] - 0.3, beat5)):
    pluck(arp, [note("D5"), note("F5"), note("A5"), note("C6")][j % 4], tt_, gain=0.012 * (1 - 0.5 * j / 6), decay=0.28, p=0.4 * (-1) ** j, bright=1.2)
pad_chord(pads, [note("C2"), note("G2"), note("C3"), note("F3")], K["dari"] - 0.05, K["sentinel1"], gain=0.04, cutoff=1400, attack=0.3, release=0.6)
reverse_swell(hits, K["sentinel1"] - 0.03, 1.0, [note("F3"), note("A3"), note("C4")], gain=0.07)
impact(hits, K["sentinel1"] - 0.03, F_ADD9, gain=0.15, sub_f=43.65, bright=2200, tail=2.8)
log("music", "IMPACT TONAL MEREK ringan F(add9) + sub F1 — 'SENTINEL.'", K["sentinel1"] - 0.03, None)
pad_chord(pads, [note("F2"), note("C3"), note("E3"), note("G3"), note("A3"), note("C4")], K["sentinel1"] + 0.15, 37.6, gain=0.032, cutoff=1800, attack=0.6, release=1.6)
sub(bass, note("F1"), K["sentinel1"] + 0.2, K["coming"] - K["sentinel1"] - 0.2, gain=0.075)
shimmer_layer(shimmer, [note("F6"), note("A6"), note("C7"), note("G6")], K["sentinel1"], 37.4, gain=0.012, sparkle=3.0)
for j, f in enumerate((note("A6"), note("C7"), note("F7"))):
    bell(lead, f, S6["forIn"] + 0.02 + j * 0.07, gain=0.008, decay=1.4, ratio=2.0, index=0.7, p=0.25 * (j - 1))
log("music", "pad Fmaj9 + kilau udara; kilau lembut 'for School'", K["sentinel1"], 37.6)

# M7 (34,80 … ): COMING SOON + motif C6–G6–F6 setelah 'Soon.', bel F6 + sub F1; pad → Dm(add9) melemah (sambung loop)
syl = [K["soonE"] + 0.06, K["soonE"] + 0.2, K["soonE"] + 0.36]
for f, t0, pp in zip((note("C6"), note("G6"), note("F6")), syl, (-0.35, 0.35, 0.0)):
    bell(lead, f, t0, gain=0.02, decay=2.6, ratio=3.5, index=1.5, p=pp)
log("music", "MOTIF SENTINEL C6–G6–F6 setelah 'Soon.' (tagline masuk)", syl[0], syl[-1])
bell(lead, note("F6"), K["soonE"] + 1.05, gain=0.016, decay=3.0, ratio=2.0, index=0.7)
sub(bass, note("F1"), K["soonE"] + 1.0, 1.4, gain=0.07)
log("music", "aksen sonik merek: bel F6 + sub F1", K["soonE"] + 1.0, None)
pad_chord(pads, [note("D2"), note("A2"), note("E3"), note("F3"), note("A3")], 37.3, TOTAL + 0.3, gain=0.02, cutoff=1100, attack=1.2, release=2.2)
drone_layer(drone, note("D1"), 37.0, TOTAL + 2.6, fin=1.6, fout=2.8, gain=0.75, cut=(260, 180))
log("music", "pad Dm(add9) + drone D melemah: menyambung drone D pembuka iklan pertama", 37.3, TOTAL + 2.6)

# ── bus musik: reverb + EQ ──────────────────────────────────────────────────
dry = drone + pads + pulse + ticks + arp + bass + drums + lead + shimmer + hits
wet = reverb(pads * 0.5 + lead + shimmer + hits * 0.6 + arp * 0.5 + drone * 0.2, HALL, 0.42)
wet += delay(arp, beat2 * 0.75, fb=0.3, taps=3) * 0.12
music = hp(dry + wet, 32)
# akhir teaser: musik melemah ±6 dB menuju frame terakhir (= level pembuka iklan pertama, −40…−37 LUFS), ekornya terus
# meluruh (dilipat ke awal file loop di atas drone D yang memudar masuk)
_t = T(N) - PRE
music *= np.interp(_t, [37.6, TOTAL, TOTAL + 2.5, TOTAL + POST], [1.0, 0.5, 0.12, 0.0])

# ════════════════════════════════════════════════════════════════════════════
# SFX — hanya pada peristiwa visual, dinormalisasi per kategori relatif VO (aturan iklan pertama)
# ════════════════════════════════════════════════════════════════════════════
sfx = bus()
SFX_GROUPS = []
SFX_REL = {"texture": -22.0, "tick": -19.0, "blip": -17.0, "click": -20.0, "key": -27.0, "whoosh_s": -16.0, "whoosh_l": -13.0, "impact": -14.0}


class group:
    def __init__(self, cat, name, trim=0.0):
        self.cat, self.name, self.trim = cat, name, trim

    def __enter__(self):
        global sfx
        self.prev = sfx
        sfx = bus()

    def __exit__(self, *a):
        global sfx
        buf = sfx
        sfx = self.prev
        nz = np.where(np.abs(buf).max(axis=0) > 1e-7)[0]
        if len(nz):
            i0, i1 = max(0, nz[0] - ns(0.05)), min(N, nz[-1] + ns(0.4))
            SFX_GROUPS.append((self.cat, self.name, i0, buf[:, i0:i1].copy(), self.trim))


def tick(t0, gain=0.03, fc=4200, p=0.0, dec=0.004, tone=None):
    n = ns(0.08)
    x = bp(noise(0.08), fc * 0.7, fc * 1.4) * expdecay(n, dec)
    if tone:
        x += sine(tone, 0.08) * expdecay(n, dec * 3) * 0.6
    place(sfx, pan(x * gain, p), P(t0))


def blip(t0, f, gain=0.03, dec=0.06, p=0.0):
    n = ns(0.4)
    x = (sine(f, 0.4) + 0.2 * sine(f * 2, 0.4)) * expdecay(n, dec)
    place(sfx, pan(fade(x, 0.001, 0.02) * gain, p), P(t0))


def whoosh(t0, t1, gain=0.05, f0=300, f1=2600, p0=0.0, p1=0.0, peak=0.55):
    dur = t1 - t0
    n = ns(dur)
    u = T(n) / dur
    fc = np.where(u < peak, f0 * (f1 / f0) ** (u / peak), f1 * (f0 / f1) ** ((u - peak) / (1 - peak)))
    x = sweep(noise(dur), fc, "band")
    a = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.5)
    pp = p0 + (p1 - p0) * u
    gl, gr = np.cos((pp + 1) * np.pi / 4), np.sin((pp + 1) * np.pi / 4)
    place(sfx, np.stack([x * a * gl, x * a * gr]) * gain, P(t0))


g = np.random.default_rng(20261112)
# S1
with group("whoosh_s", "logo menutup → garis", trim=-4.0):
    whoosh(S1["close0"] - 0.05, S1["close1"] + 0.12, gain=0.02, f0=2400, f1=700, peak=0.3)
log("sfx", "whoosh halus: logo menutup menjadi garis cahaya", S1["close0"] - 0.05, S1["close1"] + 0.12, "whoosh_s −4")
with group("texture", "ketik log", trim=-3.0):
    for i in range(8):
        t0 = S1["head"] + i * S1["step"]
        for c in range(9):
            tick(t0 + c * S1["dur"] / 9 + g.uniform(0, 0.012), gain=0.006, fc=g.choice([5200.0, 6000.0, 6800.0]), p=-0.5 + 0.12 * i, dec=0.0025)
log("sfx", "tik tulis 8 baris log (sangat halus)", S1["head"], S1["head"] + 7 * S1["step"] + S1["dur"], "texture −3")
with group("texture", "dinding log", trim=-2.0):
    dur = S1["scan0"] - S1["wall0"] + 0.4
    n = ns(dur)
    tt = T(n)
    trem = 0.55 + 0.45 * (np.sin(2 * np.pi * 9.0 * tt) > 0)
    env = np.interp(tt, [0, 0.5, dur - 0.5, dur], [0, 1, 0.7, 0])
    dat = bp(noise(dur), 2500, 7000) * trem * env
    place(sfx, np.stack([dat, np.roll(dat, 517)]) * 0.006, P(S1["wall0"]))
log("sfx", "tekstur data halus saat dinding log terisi", S1["wall0"], S1["scan0"] + 0.4, "texture −2")
# pindai: garis cahaya turun; nada kecil saat melewati tiap baris jejak (pentatonik naik)
yOf = lambda j: 540 + (j - 5 - 3.5) * 42

from scipy.optimize import brentq  # noqa: E402


def ease_std(u):  # bezier(0.45,0,0.55,1)
    def bz(s, a, b):
        return 3 * a * s * (1 - s) ** 2 + 3 * b * s ** 2 * (1 - s) + s ** 3
    s = brentq(lambda s: bz(s, 0.45, 0.55) - u, 0, 1) if 0 < u < 1 else u
    return bz(s, 0.0, 1.0)


y0, y1 = yOf(0) - 30, yOf(21) + 30
pass_t = []
for i in range(8):
    target = (yOf(5 + i) - y0) / (y1 - y0)
    u = brentq(lambda u: ease_std(u) - target, 1e-6, 1 - 1e-6)
    pass_t.append(S1["scan0"] + u * (S1["scan1"] - S1["scan0"]))
with group("whoosh_s", "pindai", trim=-3.0):
    whoosh(S1["scan0"] - 0.05, S1["scan1"] + 0.1, gain=0.02, f0=900, f1=4200, p0=-0.3, p1=0.3, peak=0.5)
with group("blip", "baris terbaca", trim=-4.0):
    for i, tm in enumerate(pass_t):
        blip(tm, [note("D6"), note("F6"), note("G6"), note("A6"), note("C7"), note("D7"), note("F7"), note("A7")][i], gain=0.01, dec=0.05, p=-0.15 + 0.04 * i)
log("sfx", "pindai + 8 nada baris terbaca (pentatonik naik)", S1["scan0"], S1["scan1"], "whoosh_s/blip")
with group("whoosh_s", "memadat", trim=-2.0):
    whoosh(S1["collapse0"], S1["uiIn1"] + 0.05, gain=0.025, f0=500, f1=3000, peak=0.8)
with group("blip", "notifikasi alert"):
    bell(sfx, note("A5"), S1["uiIn1"] - 0.08, gain=0.018, decay=0.7, ratio=2.0, index=0.6, p=0.0)
    bell(sfx, note("E6"), S1["uiIn1"] + 0.03, gain=0.014, decay=0.8, ratio=2.0, index=0.6, p=0.0)
log("sfx", "8 kejadian memadat → notifikasi alert lembut (A5–E6)", S1["collapse0"], S1["uiIn1"] + 0.6, "whoosh_s/blip")
# S2
with group("click", "klik baris alert", trim=-4.0):
    tick(S2["click1"], gain=0.03, fc=3000, p=0.1, dec=0.003, tone=2200)
with group("whoosh_s", "panel terbuka", trim=-3.0):
    whoosh(S2["open0"] - 0.02, S2["open1"] + 0.25, gain=0.014, f0=900, f1=3500, p0=0.1, p1=0.4)
with group("whoosh_s", "gulir panel", trim=-5.0):
    whoosh(S2["scroll0"] - 0.03, S2["scroll1"] + 0.15, gain=0.012, f0=1200, f1=3200, p0=0.2, p1=-0.1, peak=0.4)
with group("click", "klik True positive", trim=-4.0):
    tick(S2["click2"], gain=0.03, fc=3000, p=-0.1, dec=0.003, tone=2200)
with group("key", "ketikan catatan"):
    nk = 22
    for i in range(nk):
        tick(S2["type0"] + (S2["type1"] - S2["type0"]) * i / nk + g.uniform(0, 0.012), gain=0.01, fc=g.choice([3400.0, 3900.0, 4400.0]), p=g.uniform(-0.15, 0.15), dec=0.0025)
with group("blip", "catatan tersimpan"):
    blip(S2["saved"] + 0.04, note("E6"), gain=0.016, dec=0.12)
    blip(S2["saved"] + 0.16, note("A6"), gain=0.014, dec=0.2)
log("sfx", "UI: klik alert, panel, gulir, klik True positive, ketikan, konfirmasi", S2["click1"], S2["saved"] + 0.4, "click/key/blip")
# S3–S4
with group("whoosh_s", "kamera mundur", trim=-5.0):
    whoosh(S2["pull0"], S2["pull1"], gain=0.02, f0=2200, f1=500, peak=0.25)
with group("whoosh_s", "workspace bermunculan", trim=-3.0):
    whoosh(S4["start"] - 0.05, S4["shrink1"] + 0.35, gain=0.02, f0=600, f1=2600, p0=-0.4, p1=0.4, peak=0.5)
with group("blip", "satu alert di semua workspace", trim=-3.0):
    bell(sfx, note("A5"), S4["soc"], gain=0.016, decay=0.8, ratio=2.0, index=0.6, p=-0.3)
    bell(sfx, note("E6"), S4["soc"] + 0.09, gain=0.012, decay=0.9, ratio=2.0, index=0.6, p=0.3)
with group("whoosh_s", "zoom ke panel triase", trim=-4.0):
    whoosh(S4["morph0"], S4["morph1"] + 0.1, gain=0.018, f0=500, f1=2800, peak=0.55)
with group("click", "status per siswa", trim=-5.0):
    for i in range(4):
        tick(S4["active"] + i * 0.12, gain=0.02, fc=3300 + 300 * i, p=-0.4 + 0.27 * i, dec=0.003, tone=2000 + 180 * i)
log("sfx", "S3/S4: mundur, workspace, notifikasi alert bersama, zoom triase, 4 status", S2["pull0"], S4["active"] + 0.5, "")
# S5
with group("whoosh_l", "sapuan cahaya ke S5", trim=-2.0):
    whoosh(S4["out0"], S4["out1"] + 0.1, gain=0.035, f0=600, f1=4200, p0=-0.85, p1=0.85, peak=0.5)
for nm, x in (("DETECT→ANALYZE", X1), ("ANALYZE→UNDERSTAND", X2)):
    with group("whoosh_s", f"dorong-tembus {nm}", trim=-1.0):
        whoosh(x - PUSH / 2 - 0.12, x + PUSH / 2 + 0.06, gain=0.025, f0=300, f1=2600, peak=0.62)
log("sfx", "sapuan cahaya + dua dorong-tembus (keluarga whoosh yang sama)", S4["out0"], X2 + PUSH / 2, "whoosh")
# S6–S7
with group("whoosh_s", "kamera ke wordmark", trim=-4.0):
    whoosh(S5_END, S6["cam1"] + 0.1, gain=0.016, f0=500, f1=2000, p0=0.0, p1=0.5, peak=0.6)
with group("whoosh_l", "wordmark meluncur ke logo"):
    whoosh(S6["glide0"] - 0.1, S6["glide1"] + 0.06, gain=0.04, f0=400, f1=3800, p0=0.5, p1=0.0, peak=0.92)
with group("blip", "COMING SOON", trim=-4.0):
    n = ns(0.9)
    sw = sine(1800 * 2 ** (T(n) / 0.9 * 0.5), 0.9) * np.sin(np.pi * T(n) / 0.9) ** 2 * 0.2 + hp(noise(0.9), 6000) * np.sin(np.pi * T(n) / 0.9) ** 3 * 0.15
    place(sfx, stereo(sw) * 0.04, P(S6["coming"] + 0.05))
log("sfx", "whoosh ke wordmark, whoosh premium ke logo, kilau lencana COMING SOON", S5_END, S6["coming"] + 0.95, "")

# ════════════════════════════════════════════════════════════════════════════
# VO — asli, hanya geser/resample/gain/kompresi ringan (rantai iklan pertama)
# ════════════════════════════════════════════════════════════════════════════
vo_src, sr0 = sf.read(ROOT / "public/assets/audio/vo-school/vo-school-work-44k1.wav", dtype="float64")
assert sr0 == 44100
vo48 = resample_poly(vo_src, 160, 147)
voice = np.zeros(N)
i0 = ns(P(VO_OFFSET))
m = min(N - i0, len(vo48))
voice[i0 : i0 + m] = vo48[:m]


def compress(x, thr_db=-26.0, ratio=2.0, att=0.010, rel=0.14, win=0.010):
    w_ = ns(win)
    cs = np.concatenate([[0.0], np.cumsum(x ** 2)])
    idx = np.arange(len(x))
    lo_, hi_ = np.clip(idx - w_ // 2, 0, len(x)), np.clip(idx + w_ // 2, 0, len(x))
    rms = np.sqrt((cs[hi_] - cs[lo_]) / np.maximum(hi_ - lo_, 1))
    blk = 48
    nb = int(np.ceil(len(x) / blk))
    lvl = db(np.pad(rms, (0, nb * blk - len(x))).reshape(nb, blk).max(axis=1) + 1e-9)
    gr = np.where(lvl > thr_db, (lvl - thr_db) * (1 - 1 / ratio), 0.0)
    out = np.empty(nb)
    cur = 0.0
    a, r = np.exp(-1 / (att * 1000)), np.exp(-1 / (rel * 1000))
    for k_ in range(nb):
        cur = gr[k_] + (cur - gr[k_]) * (a if gr[k_] > cur else r)
        out[k_] = cur
    g_ = np.repeat(undb(-out), blk)[: len(x)]
    return x * g_, out


voice_c, vo_gr = compress(voice)
VO_GAIN_DB = 9.0
vo_lim, vo_lim_g = tp_limit(voice_c * undb(VO_GAIN_DB), ceiling_db=-3.0, look=0.004, release=0.06)
vo = vo_lim[0]


# ════════════════════════════════════════════════════════════════════════════
# MIX — ducking adaptif per kalimat (aturan mix v2 iklan pertama: musik ±18 LU di bawah narasi, pita vokal ≥ 24 dB)
# ════════════════════════════════════════════════════════════════════════════
def bands(x):
    lo = lp(lp(x, 280), 280)
    hi = hp(hp(x, 4500), 4500)
    return lo, x - lo - hi, hi


def speech_band(x):
    return bp(x, 300, 4000, order=3)


def rms_db(x):
    return db(np.sqrt(np.mean(np.square(x))) + 1e-12)


def kweight(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=-1), axis=-1)


def loud_mask(x, mask):
    X = stereo(x)
    k_ = kweight(X)[:, mask]
    return -0.691 + 10 * np.log10(np.sum(np.mean(k_ ** 2, axis=1)) + 1e-15)


def mom_max(x):
    k_ = kweight(stereo(x))
    blk, hop = ns(0.4), ns(0.05)
    if k_.shape[1] <= blk:
        z = [np.sum(np.mean(k_ ** 2, axis=1))]
    else:
        z = [np.sum(np.mean(k_[:, i : i + blk] ** 2, axis=1)) for i in range(0, k_.shape[1] - blk, hop)]
    return -0.691 + 10 * np.log10(max(z) + 1e-15)


def lufs(x):
    X = stereo(x)
    k_ = kweight(X)
    blk, hop = ns(0.4), ns(0.1)
    zs = np.array([np.sum(np.mean(k_[:, i : i + blk] ** 2, axis=1)) for i in range(0, X.shape[1] - blk, hop)])
    l_ = -0.691 + 10 * np.log10(zs + 1e-15)
    zs = zs[l_ > -70]
    rel = -0.691 + 10 * np.log10(np.mean(zs)) - 10
    zs2 = zs[(-0.691 + 10 * np.log10(zs)) > rel]
    return -0.691 + 10 * np.log10(np.mean(zs2))


WIN = [(max(0.0, P(L["start"]) - 0.12), P(L["end"]) + 0.25, L["id"]) for L in LINES]
MARGIN = 24.0
MARGIN_LINE = {"L08": 26.0, "L09": 27.0, "L10": 27.0}  # ruang ekstra: "…SENTINEL.", "SENTINEL for School.", "Coming Soon."
BED_REL = -12.0
FULL_REL = -18.0
sp = np.zeros(N, bool)
for a, b, _ in WIN:
    sp[ns(a) : ns(b)] = True
L_vo = loud_mask(np.stack([vo, vo]), sp)
L_ms = loud_mask(music, sp)
FADER = (L_vo + BED_REL) - L_ms
m_lo, m_mid, m_hi = (b * undb(FADER) for b in bands(music))
SFX_TABLE = []
sfx = bus()
for cat, name, i0_, buf, trim in SFX_GROUPS:
    lv = mom_max(buf)
    gdb = (L_vo + SFX_REL[cat] + trim) - lv
    sfx[:, i0_ : i0_ + buf.shape[1]] += buf * undb(gdb)
    SFX_TABLE.append({"group": name, "cat": cat, "t0": round(i0_ / SR - PRE, 2), "target_rel_lu": SFX_REL[cat] + trim, "gain_db": round(gdb, 1)})
sfx = hp(sfx + reverb(sfx, ROOM, 0.18), 40)
s_lo, s_mid, s_hi = bands(sfx)
duck_db = {w[2]: -6.0 for w in WIN}


def build_curve(dd):
    c = np.zeros(N)
    for a, b, lid in WIN:
        c[ns(a) : ns(b)] = np.minimum(c[ns(a) : ns(b)], dd[lid])
    k_ = ns(0.30)
    cs = np.concatenate([[0.0], np.cumsum(c)])
    h = k_ // 2
    lo_ = np.clip(np.arange(N) - h, 0, N)
    hi_ = np.clip(np.arange(N) + h, 0, N)
    return (cs[hi_] - cs[lo_]) / np.maximum(hi_ - lo_, 1)


for it in range(20):
    curve = build_curve(duck_db)
    gm = undb(curve)
    mus = m_lo * undb(curve * 0.45) + m_mid * gm + m_hi * undb(curve * 0.7)
    sfx_d = s_lo * undb(curve * 0.25) + s_mid * undb(curve * 0.35) + s_hi * undb(curve * 0.3)
    done = True
    for a, b, lid in WIN:
        i, j = ns(a + 0.12), ns(b - 0.25)
        v = rms_db(speech_band(vo[i:j]))
        bed = rms_db(speech_band(mus[:, i:j].mean(axis=0) + sfx_d[:, i:j].mean(axis=0)))
        err_sb = (v - bed) - MARGIN_LINE.get(lid, MARGIN)
        msk = np.zeros(N, bool)
        msk[i:j] = True
        err_fb = (loud_mask(np.stack([vo, vo]), msk) - loud_mask(mus, msk)) + FULL_REL
        err = min(err_sb, err_fb)
        if abs(err) > 0.4 and not (err > 0 and duck_db[lid] >= -3.0):
            nd = float(np.clip(duck_db[lid] + err * 0.9, -14.0, -3.0))
            if abs(nd - duck_db[lid]) > 0.05:
                duck_db[lid] = nd
                done = False
    if done:
        break

# ── keluaran: buffer diperpanjang (untuk loop) + teaser mandiri (0 … TOTAL) ─
voice_stem = np.stack([vo, vo])
OUT.mkdir(parents=True, exist_ok=True)
EXT.mkdir(parents=True, exist_ok=True)
DOC.mkdir(parents=True, exist_ok=True)
wx = lambda path, x: sf.write(path, (stereo(x).T).astype(np.float32), SR, subtype="FLOAT")
wx(EXT / "ext-music.wav", mus)
wx(EXT / "ext-sfx.wav", sfx_d)
wx(EXT / "ext-voice.wav", voice_stem)
json.dump({"pre": PRE, "post": POST, "total": TOTAL, "sr": SR, "note": "gain internal (pra-master); 0 film = sampel PRE*SR"}, open(EXT / "ext.json", "w"))

a_, b_ = ns(PRE), ns(PRE + TOTAL)
pre = (voice_stem + mus + sfx_d)[:, a_:b_].copy()
# teaser mandiri: masuk lembut 0,35 s (pra-gulir tidak ada), keluar ke senyap tepat di frame terakhir
tt = T(pre.shape[1])
pre *= np.interp(tt, [0, 0.35, TOTAL - 0.6, TOTAL], [0, 1, 1, 0]) ** 1.2
mg = 0.0
for it in range(8):
    y, gr_curve = tp_limit(pre * undb(mg), ceiling_db=CEIL_DBTP)
    L_ = lufs(y)
    if abs(L_ - TARGET_LUFS) < 0.1:
        break
    mg += TARGET_LUFS - L_
mix = y
w = lambda name, x: sf.write(OUT / name, (stereo(x).T).astype(np.float32), SR, subtype="PCM_24")
w("school-music.wav", mus[:, a_:b_] * undb(mg))
w("school-sfx.wav", sfx_d[:, a_:b_] * undb(mg))
w("school-voice.wav", voice_stem[:, a_:b_] * undb(mg))
w("school-mix.wav", mix)
up = np.abs(resample_poly(mix, 4, 1, axis=1)).max()
rep = {"target_lufs": TARGET_LUFS, "lufs_internal": round(lufs(mix), 2), "true_peak_dbtp_internal": round(float(db(up)), 2), "master_gain_db": round(mg, 2),
       "vo_gain_db": VO_GAIN_DB, "music_fader_db": round(float(FADER), 2), "loudness_vo_speech_internal": round(float(L_vo), 2),
       "vo_limiter_max_gr_db": round(float(-db(vo_lim_g.min())), 2), "vo_comp_max_gr_db": round(float(vo_gr.max()), 2),
       "limiter_max_gr_db": round(float(-db(gr_curve.min())), 2), "limiter_gr_over_1db_s": round(float(np.sum(gr_curve < undb(-1.0)) / SR), 3),
       "duck_db": {k_: round(v_, 1) for k_, v_ in duck_db.items()}, "margin_target_db": MARGIN, "sfx_groups": SFX_TABLE}
lines = []
for a, b, lid in WIN:
    i, j = ns(a + 0.12), ns(b - 0.25)
    v = rms_db(speech_band(vo[i:j]))
    mb = rms_db(speech_band(mus[:, i:j].mean(axis=0)))
    sb = rms_db(speech_band(sfx_d[:, i:j].mean(axis=0)))
    bed = rms_db(speech_band(mus[:, i:j].mean(axis=0) + sfx_d[:, i:j].mean(axis=0)))
    msk = np.zeros(N, bool)
    msk[i:j] = True
    lines.append({"line": lid, "vo_db": round(v, 1), "music_db": round(mb, 1), "sfx_db": round(sb, 1), "margin_db": round(v - bed, 1),
                  "music_below_vo_lu": round(loud_mask(np.stack([vo, vo]), msk) - loud_mask(mus, msk), 1)})
rep["lines"] = lines
(DOC / "mix-report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
(DOC / "cue-log.json").write_text(json.dumps(sorted(CUELOG, key=lambda c: c["t0"]), indent=1, ensure_ascii=False))
print(json.dumps({k_: v_ for k_, v_ in rep.items() if k_ not in ("lines", "duck_db", "sfx_groups")}, indent=1))
print("margin min", min(l_["margin_db"] for l_ in lines), "music_below_vo min", min(l_["music_below_vo_lu"] for l_ in lines))
print("duck", rep["duck_db"])
