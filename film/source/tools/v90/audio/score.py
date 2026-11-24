"""SENTINEL 90 detik — skor musik + SFX + mix (CP-08). Semua bunyi disintesis di sini (numpy/scipy), tanpa sampel,
loop, MIDI pihak ketiga, atau soundfont: hak cipta milik produksi. VO ElevenLabs asli TIDAK diubah isi/pitch/tempo/timing;
hanya digeser 0,8 s, di-resample 44,1 → 48 kHz (polifase, pitch tetap), diberi gain, kompresi ringan, dan limiter master.

Pemakaian (toolbox):  python tools/v90/audio/score.py [--target -15]
Keluaran: public/assets/audio/v90/{sentinel-music.wav, sentinel-sfx.wav, sentinel-voice-mix.wav, sentinel-mix.wav,
          sentinel-music-dry.wav}, docs/v90/audio/mix-report.json, docs/v90/audio/cue-log.json
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, lfilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
from dsp import (SR, RNG, T, ns, saw, sine, fm, noise, supersaw, adsr, expdecay, fade, lp, hp, bp, sweep, pan, stereo,
                 make_ir, reverb, delay, sat, place, db, undb, tp_limit)
from cues import E, LINES, WORDS, TOTAL, VO_OFFSET, EASE, prog, ui_events_take8, ui_events_take9, ROOT

TARGET_LUFS = float(sys.argv[sys.argv.index("--target") + 1]) if "--target" in sys.argv else -15.0
N = ns(TOTAL)
OUT = ROOT / "public/assets/audio/v90"
DOC = ROOT / "docs/v90/audio"
CUELOG = []


def log(kind, name, t0, t1=None, note=""):
    CUELOG.append({"bus": kind, "cue": name, "t0": round(t0, 3), "t1": round(t1, 3) if t1 else None, "note": note})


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

# ════════════════════════════════════════════════════════════════════════════
# MUSIK — stem per lapisan (kering), reverb dikirim terpisah
# ════════════════════════════════════════════════════════════════════════════
drone, pads, pulse, ticks, arp, bass, drums, lead, shimmer, hits = (bus() for _ in range(10))


def pad_chord(dst, notes, t0, t1, gain=0.05, cutoff=1400, attack=1.2, release=2.0, voices=5, detune=12):
    dur = t1 - t0 + release
    n = ns(dur)
    acc = np.zeros((2, n))
    for f in notes:
        acc += supersaw(f, dur, voices=voices, detune_cents=detune)
    env = adsr(n, a=attack, d=0.4, s=0.85, r=release, hold=t1 - t0)
    acc = lp(acc * env, cutoff) * gain
    place(dst, acc, t0)


def bell(dst, f, t0, gain=0.05, decay=2.2, ratio=3.5, index=2.5, p=0.0):
    """Bel aditif (parsial inharmonik ala batang logam), tanpa aliasing: parsial di atas 0,45·SR dibuang.
    `ratio`/`index` dipertahankan untuk kompatibilitas pemanggil: index mengatur kecerahan."""
    dur = decay * 2.5
    n = ns(dur)
    bright = min(1.0, index / 2.5)
    x = np.zeros(n)
    for r_, a_, d_ in ((1.0, 1.0, 1.0), (2.0, 0.30, 0.55), (2.76, 0.28 * bright, 0.45), (5.40, 0.13 * bright, 0.25), (8.93, 0.05 * bright, 0.12)):
        if f * r_ < 0.45 * SR:
            x += a_ * sine(f * r_, dur, phase0=RNG.random() * 6.28) * expdecay(n, decay * d_)
    x += hp(noise(dur), 6000) * expdecay(n, 0.002) * 0.15 * bright  # transien pukul
    place(dst, pan(fade(x, 0.001, 0.3) * gain, p), t0)


def pluck(dst, f, t0, gain=0.04, decay=0.35, p=0.0, bright=2.2):
    x = fm(f, decay * 4, ratio=2.0, index=bright, idx_decay=decay * 0.25, amp_decay=decay)
    x += 0.4 * sine(f / 2, decay * 4) * expdecay(ns(decay * 4), decay * 0.7)
    place(dst, pan(fade(x, 0.001, 0.05) * gain, p), t0)


def kick(dst, t0, gain=0.5):
    n = ns(0.6)
    t = T(n)
    f = 46 + 70 * np.exp(-t / 0.035)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * expdecay(n, 0.2)
    x += hp(noise(0.6), 2500) * expdecay(n, 0.0025) * 0.25
    place(dst, lp(sat(x, 1.4), 5000) * gain, t0)


def hat(dst, t0, gain=0.03, decay=0.03, p=0.0, fc=7500):
    n = ns(0.2)
    x = hp(noise(0.2), fc) * expdecay(n, decay)
    place(dst, pan(x * gain, p), t0)


def sub(dst, f, t0, dur, gain=0.18):
    n = ns(dur + 0.15)
    x = sine(f, dur + 0.15) + 0.12 * sine(2 * f, dur + 0.15)
    x *= adsr(n, 0.012, 0.1, 0.9, 0.12, hold=dur)
    place(dst, sat(x, 1.2) * gain, t0)


# ── PHASE A: ancaman siber (0–25,4 s) ────────────────────────────────────────
A_END = E["dolly"][0]
d_dur = A_END + 1.5
n_d = ns(d_dur)
t_d = T(n_d)
lfo = 1 + 0.12 * np.sin(2 * np.pi * 0.07 * t_d)
dr = (sine(note("D1"), d_dur) * 0.55 + sine(note("D2"), d_dur) * 0.25) * lfo
cut = np.interp(t_d, [0, 6, 14, 18.4, 22.4, A_END, d_dur], [160, 260, 520, 380, 700, 900, 400])
sawl = np.stack([saw(note("D2") * 2 ** (-6 / 1200), d_dur) + 0.7 * saw(note("A2") * 2 ** (5 / 1200), d_dur),
                 saw(note("D2") * 2 ** (6 / 1200), d_dur) + 0.7 * saw(note("A2") * 2 ** (-5 / 1200), d_dur)])
sawl = sweep(sawl, cut, "low") * 0.11
air = sweep(noise(d_dur), np.interp(t_d, [0, d_dur], [500, 1100]), "band") * 0.018
denv = np.interp(t_d, [0, 2.0, A_END - 0.6, A_END + 0.9, d_dur], [0, 1, 1, 0.0, 0.0])
place(drone, (stereo(dr) * 0.16 + sawl + pan(air, -0.3) + pan(air[::-1], 0.3)) * denv, 0.0)
log("music", "A1 drone gelap D (D1/D2/A2, filter membuka)", 0.0, A_END + 0.9, "fade-in 2 s")

# akor pad yang berganti TEPAT pada angka yang diucapkan (aksen harmonik, bukan impact)
D2, A2, F3, E4, D3 = note("D2"), note("A2"), note("F3"), note("E4"), note("D3")
A_CHORDS = [
    (1.2, E["y23"], [D2, A2, F3], 0.022, 700, "Dm"),
    (E["y23"], E["y24"], [D2, A2, F3, E4], 0.03, 1100, "Dm(add9) — '2023'"),
    (E["y24"], E["y25"], [D2, note("Bb2"), F3, note("A3"), note("D4")], 0.03, 1150, "Bbmaj7/D — '2024'"),
    (E["y25"], E["sekitar"], [D2, note("G2"), note("Bb2"), F3, note("A3")], 0.03, 1200, "Gm9/D — '2025'"),
    (E["sekitar"], E["miliar"], [note("A1"), D3, note("E3"), note("G3")], 0.034, 1500, "A7sus4 — tegang menuju '5,16'"),
    (E["miliar"], E["tidak"], [D2, A2, D3, F3, note("A3")], 0.032, 1300, "Dm — 'miliar'"),
    (E["tidak"], E["namun"], [D2, note("A4")], 0.02, 900, "kwint terbuka, ruang untuk 'Tidak semuanya…'"),
    (E["namun"], E["kasus"], [D2, note("Eb3"), note("G3"), note("Bb3")], 0.034, 1300, "Eb/D (frigia) — 'Namun'"),
    (E["kasus"], E["pengingat"], [D2, D3, note("E3"), F3, note("A3")], 0.036, 1500, "Dm(add9) cluster — Bank Jambi"),
    (E["pengingat"], A_END + 0.3, [note("Bb1"), note("F2"), D3, note("C4")], 0.032, 1700, "Bb(add9) — menuju dolly"),
]
for t0, t1, ch, g, fc, nm in A_CHORDS:
    pad_chord(pads, ch, t0 - 0.15, t1 + 0.1, gain=g, cutoff=fc, attack=0.9, release=1.6)
    log("music", f"pad {nm}", t0, t1)

# denyut frekuensi rendah 72 BPM (detak), menjadi 8-an saat 'Namun'
beat_a = 60 / 72
t = E["indo"] - 0.16
while t < A_END:
    dbl = t >= E["namun"]
    n = ns(0.45)
    x = sine(52, 0.45) * expdecay(n, 0.11) + 0.3 * sine(104, 0.45) * expdecay(n, 0.05)
    g = 0.22 * (0.55 if t < E["y23"] else 0.8)
    place(pulse, lp(x, 220) * g, t)
    if dbl:
        place(pulse, lp(x, 200) * g * 0.45, t + beat_a / 2)
    t += beat_a
log("music", "denyut sub 72 BPM (detak); 8-an mulai 'Namun'", E["indo"], A_END)

# tik jam pemantauan: 16-an 72 BPM, sangat halus, mulai 'BSSN mencatat'
k = 0
t = E["bssn"]
while t < A_END:
    acc = [1.0, 0.45, 0.65, 0.45][k % 4]
    hat(ticks, t, gain=0.010 * acc * (1.4 if t > E["namun"] else 1.0), decay=0.006, p=0.25 * (-1) ** k, fc=5200)
    k += 1
    t += beat_a / 4
log("music", "tik pemantauan 16-an (halus)", E["bssn"], A_END)

# impact sinematik yang tertahan — headline Bank Jambi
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
    place(dst, x * gain, t0)


impact(hits, E["headline"] - 0.02, [note("D3"), note("F3"), note("A3"), note("E4")], gain=0.42)
log("music", "IMPACT tertahan — headline Bank Jambi (Dm add9)", E["headline"] - 0.02, None, "sub 38 Hz + tonal + noise, ekor hall")

# ── PHASE B: masalah (25,4–35,3 s) ───────────────────────────────────────────
# riser transisi dolly
def riser(dst, t0, t1, gain=0.06, f0=300, f1=6000, tone_f0=180, tone_f1=900):
    dur = t1 - t0
    n = ns(dur)
    t = T(n)
    u = t / dur
    fc = f0 * (f1 / f0) ** (u ** 1.5)
    x = sweep(noise(dur), fc, "band") * (u ** 2.2)
    tn = sine(tone_f0 * (tone_f1 / tone_f0) ** u, dur) * (u ** 2) * 0.25
    place(dst, stereo(fade(x + tn, 0.05, 0.03)) * gain, t0)


riser(hits, E["dolly"][0] - 1.4, E["dolly"][0] + 0.55, gain=0.05)
log("music", "riser transisi ke dorong-tembus", E["dolly"][0] - 1.4, E["dolly"][0] + 0.55)

BPM_B = 112
beat_b = 60 / BPM_B
B0 = E["ketika"] - 0.05
B_STOP = E["stream_stop"]
B_END = E["s3_end"]
DMP = [note(x) for x in ("D4", "F4", "G4", "A4", "C5", "D5", "F5", "A5")]
B_CH = [[note("D2"), note("A2"), note("F3")], [note("Bb1"), note("F2"), note("D3")], [note("G1"), note("D2"), note("Bb2")], [note("A1"), note("E2"), note("A2")]]
bar_b = 4 * beat_b
for i in range(5):
    t0 = B0 + i * bar_b
    if t0 > E["tanpa"]:
        break
    ch = B_CH[i % 4]
    pad_chord(pads, [c * 2 for c in ch] + [ch[0] * 4], t0, min(t0 + bar_b, E["tanpa"] + 0.6), gain=0.03, cutoff=1300 + 500 * i, attack=0.4, release=1.2)
    sub(bass, ch[0], t0, min(bar_b, E["tanpa"] + 0.4 - t0) * 0.95, gain=0.10)
log("music", "B pad + sub: Dm – Bb – Gm – A (112 BPM)", B0, E["tanpa"] + 0.6)

# arpeggio terfilter: 8-an lalu 16-an ('bagaimana…'), berhenti saat aliran berhenti
k = 0
t = B0
while t < B_STOP + 0.4:
    sixteenth = t >= E["bagaimana"]
    step = beat_b / (4 if sixteenth else 2)
    seq = [0, 3, 5, 3, 1, 4, 6, 4] if not sixteenth else [0, 3, 5, 7, 6, 4, 3, 1]
    f = DMP[seq[k % 8]]
    u = min(1.0, max(0.0, (t - B0) / (B_STOP - B0)))
    g = 0.026 * (0.6 + 0.6 * u) * (1 - max(0.0, (t - B_STOP) / 0.4))
    pluck(arp, f, t, gain=g, decay=0.16 + 0.06 * u, p=0.55 * (-1) ** k, bright=1.6 + 1.6 * u)
    k += 1
    t += step
log("music", "arpeggio pentatonik D minor terfilter, 8-an → 16-an saat 'bagaimana', berhenti bersama aliran", B0, B_STOP + 0.4)
riser(hits, E["bagaimana"], B_STOP, gain=0.045, f0=500, f1=7000, tone_f0=220, tone_f1=880)
log("music", "riser ketegangan terkendali", E["bagaimana"], B_STOP)

# nada 'ditemukan' (fokus) + ruang menuju reveal
bell(lead, note("A5"), E["catatan"] - 0.05, gain=0.028, decay=1.8, ratio=2.0, index=0.8)
log("music", "nada temuan A5 (fokus satu catatan)", E["catatan"] - 0.05)
pad_chord(pads, [note("D3"), note("A3"), note("E4")], E["tanpa"], E["s3_end"] + 0.3, gain=0.02, cutoff=900, attack=0.8, release=1.0)

# ── PHASE C: reveal (35,2–39,6 s) ────────────────────────────────────────────
# swell terbalik menuju 'SENTINEL'
def reverse_swell(dst, t_end, dur, chord, gain=0.06):
    n = ns(dur)
    acc = np.zeros((2, n))
    for f in chord:
        acc += supersaw(f, dur, voices=3, detune_cents=8)
    acc = lp(acc, 2500) * np.linspace(0, 1, n) ** 3
    nz = stereo(hp(noise(dur), 1500) * np.linspace(0, 1, n) ** 4 * 0.5)
    place(dst, (acc * 0.12 + nz) * gain, t_end - dur)


F_ADD9 = [note("F2"), note("C3"), note("F3"), note("A3"), note("C4"), note("G4")]
reverse_swell(hits, E["sentinel"] - 0.04, 1.1, [note("F3"), note("A3"), note("C4")], gain=0.08)
log("music", "swell terbalik 'Perkenalkan,' → SENTINEL", E["sentinel"] - 1.14, E["sentinel"] - 0.04)
impact(hits, E["sentinel"] - 0.03, F_ADD9, gain=0.36, sub_f=43.65, bright=2600, tail=3.2)
log("music", "IMPACT TONAL MEREK — F(add9), sub F1 (D minor → F mayor)", E["sentinel"] - 0.03, None)
# motif SENTINEL (mayor): C–G–F di register tinggi, pada suku kata 'SEN-TI-NEL'
syl = [E["sentinelE"] + 0.03, E["sentinelE"] + 0.17, E["sentinelE"] + 0.33]  # menjawab nama, di jeda sebelum "Dashboard"
for f, t0, p in zip((note("C6"), note("G6"), note("F6")), syl, (-0.35, 0.35, 0.0)):
    bell(lead, f, t0, gain=0.022, decay=2.6, ratio=3.5, index=1.6, p=p)
log("music", "MOTIF SENTINEL C6–G6–F6 (bel aditif) menjawab nama di jeda", syl[0], syl[-1])
# kilau udara + pad mayor yang percaya diri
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
    g = np.random.default_rng(int(t0 * 1000))
    for _ in range(int(sparkle * dur)):
        ts = g.random() * dur
        f = chord[g.integers(len(chord))] * 2
        x = sine(f, 0.25) * expdecay(ns(0.25), 0.05)
        place(acc, pan(x * 0.5, g.uniform(-0.9, 0.9)), ts)
    place(dst, hp(acc, 1800) * gain, t0)


shimmer_layer(shimmer, [note("F6"), note("A6"), note("C7"), note("G6")], E["sentinel"], E["handoff"] + 1.0, gain=0.016)
pad_chord(pads, [note("F2"), note("C3"), note("E3"), note("G3"), note("A3")], E["sentinel"] + 0.2, E["click_masuk"], gain=0.034, cutoff=1900, attack=0.7, release=1.5)
sub(bass, note("F1"), E["sentinel"] + 0.3, E["sweep"][0] - E["sentinel"], gain=0.12)
log("music", "pad Fmaj9 + kilau udara (optimis, premium)", E["sentinel"], E["click_masuk"])

# ── PHASE D/E: pengalaman produk + JAGAD (39,6–81,8 s) ──────────────────────
# Peta tempo: setiap frasa 4 birama tepat di antara klik halaman (musik berganti frasa pada peristiwa layar).
SECTIONS = [
    (E["click_masuk"], E["click_ip"], [("F", ["F2", "C3", "F3", "A3", "C4"]), ("C/E", ["E2", "C3", "E3", "G3", "C4"]), ("Dm7", ["D2", "A2", "C3", "F3", "A3"]), ("Bbmaj7", ["Bb1", "F2", "A2", "D3", "F3"])], "Overview"),
    (E["click_ip"], E["click_alerts"], [("Dm7", ["D2", "A2", "C3", "F3", "A3"]), ("Bbmaj7", ["Bb1", "F2", "A2", "D3", "F3"]), ("F/A", ["A1", "F2", "C3", "F3", "A3"]), ("C", ["C2", "G2", "C3", "E3", "G3"])], "Penelusuran"),
    (E["click_alerts"], E["click_jagad"], [("Bbmaj7", ["Bb1", "F2", "A2", "D3", "F3"]), ("C", ["C2", "G2", "C3", "E3", "G3"]), ("Dm7", ["D2", "A2", "C3", "F3", "A3"]), ("Am7", ["A1", "E2", "G2", "C3", "E3"])], "Security Alerts"),
    (E["click_jagad"], E["closing"], [("Fmaj9", ["F2", "C3", "E3", "G3", "A3"]), ("Gm9", ["G1", "D2", "F2", "A2", "Bb2"]), ("Bbmaj9", ["Bb1", "F2", "A2", "C3", "D3"]), ("Csus4", ["C2", "G2", "C3", "F3", "G3"])], "JAGAD AI"),
]
# intro login (tanpa drum): F(add9) → C/E, motif lembut
pad_chord(pads, [note("E2"), note("C3"), note("E3"), note("G3"), note("C4")], E["handoff"] + 2.1, E["click_masuk"] + 0.3, gain=0.026, cutoff=1700, attack=0.8, release=1.0)
for i, (f, dt) in enumerate(((note("C5"), 0.0), (note("G5"), 0.42), (note("F5"), 0.86))):
    pluck(lead, f, E["handoff"] + 0.25 + dt, gain=0.022, decay=0.6, p=(-0.3, 0.3, 0.0)[i], bright=1.2)
log("music", "intro login: motif lembut + pad, tanpa drum", E["handoff"], E["click_masuk"])

ARP_PAT = [0, 2, 4, 3, 1, 4, 2, 3]
for si, (t0, t1, chords, label) in enumerate(SECTIONS):
    bar = (t1 - t0) / 4
    beat = bar / 4
    log("music", f"D{si + 1} groove {label}: {' – '.join(c[0] for c in chords)} (~{60 / beat:.1f} BPM)", t0, t1)
    for b in range(4):
        tb = t0 + b * bar
        name, ch = chords[b]
        fr = [note(x) for x in ch]
        pad_chord(pads, fr[1:], tb, tb + bar, gain=0.024 + 0.003 * si, cutoff=1600 + 300 * si, attack=0.35, release=0.9, voices=4)
        # sub bass: kuart (seperempat), jeda di kick
        for q in range(4):
            sub(bass, fr[0], tb + q * beat, beat * 0.85, gain=0.12 if q % 2 == 0 else 0.08)
        # pluck arpeggio 8-an dari nada akor (oktaf atas)
        for e8 in range(8):
            f = fr[1 + ARP_PAT[(e8 + b) % 8] % (len(fr) - 1)] * (2 if si < 3 else 4)
            pluck(arp, f, tb + e8 * beat / 2, gain=0.016 + 0.002 * si, decay=0.22, p=0.45 * (-1) ** e8, bright=1.5 + 0.3 * si)
        # drum: kick lembut (1 dan 3; JAGAD setengah), hat off-beat mulai bagian 2, shaker 16-an di bagian 3
        if si < 3:
            for q in (0, 2):
                kick(drums, tb + q * beat, gain=0.22 + 0.03 * si)
        else:
            kick(drums, tb, gain=0.18)
        if si >= 1:
            for q in range(4):
                hat(drums, tb + q * beat + beat / 2, gain=0.016, decay=0.03, p=0.2)
        if si == 2:
            for s16 in range(16):
                hat(drums, tb + s16 * beat / 4, gain=0.006 * (1.4 if s16 % 4 == 2 else 1.0), decay=0.015, p=-0.3, fc=9000)
    # melodi tandingan (motif) mulai bagian 2, panjang dan lembut
    if si >= 1:
        motif = [note("C5"), note("G5"), note("F5")] if si != 2 else [note("D5"), note("A5"), note("G5")]
        for j, f in enumerate(motif):
            bell(lead, f, t0 + bar * (1 + j), gain=0.012, decay=1.6, ratio=2.0, index=0.9, p=0.15 * (j - 1))
    if si == 3:
        shimmer_layer(shimmer, [note("C7"), note("E7"), note("G6"), note("A6")], t0 + 0.2, t1, gain=0.010, sparkle=4.0)

# ── PHASE F: penutup (81,8–92,0 s) ───────────────────────────────────────────
C0 = E["closing"]
pad_chord(pads, [note("Bb1"), note("F2"), note("A2"), note("C3"), note("D3")], C0, C0 + 2.6, gain=0.028, cutoff=1800, attack=0.2, release=1.4)
pad_chord(pads, [note("G1"), note("D2"), note("F2"), note("A2"), note("Bb2")], C0 + 2.5, C0 + 4.4, gain=0.024, cutoff=1500, attack=0.6, release=1.2)
pad_chord(pads, [note("C2"), note("G2"), note("C3"), note("F3")], C0 + 4.3, E["logo2"], gain=0.02, cutoff=1200, attack=0.6, release=0.8)
for e8 in range(6):  # arp terakhir yang meluruh
    pluck(arp, [note("D5"), note("F5"), note("A5"), note("C6"), note("A5"), note("F5")][e8], C0 + e8 * 0.29, gain=0.014 * (1 - e8 / 7), decay=0.3, p=0.4 * (-1) ** e8)
log("music", "F1 penutup: Bbmaj9 → Gm9 → Csus (kompleksitas turun, drum berhenti)", C0, E["logo2"])
reverse_swell(hits, E["logo2"] - 0.02, 0.9, [note("F3"), note("A3"), note("C4")], gain=0.05)
impact(hits, E["logo2"] - 0.02, F_ADD9, gain=0.14, sub_f=43.65, bright=2000, tail=3.6)
for f, t0, p in zip((note("C6"), note("G6"), note("F6")), (E["logo2E"] + 0.03, E["logo2E"] + 0.16, E["logo2E"] + 0.31), (-0.35, 0.35, 0.0)):
    bell(lead, f, t0, gain=0.02, decay=2.8, ratio=3.5, index=1.4, p=p)
pad_chord(pads, [note("F2"), note("C3"), note("E3"), note("G3"), note("A3"), note("C4")], E["logo2"], TOTAL - 0.4, gain=0.026, cutoff=1700, attack=0.5, release=2.0)
shimmer_layer(shimmer, [note("F6"), note("A6"), note("C7"), note("E7")], E["logo2"], TOTAL - 1.0, gain=0.012, sparkle=3.0)
log("music", "F2 logo: swell + impact merek ringan + MOTIF C6–G6–F6 (di jeda sebelum tagline), resolusi Fmaj9", E["logo2"] - 0.9, TOTAL)
# aksen sonik akhir setelah 'Noise.': bel F6 + F1 lembut, ekor reverb, fade mulus
bell(lead, note("F6"), E["voice_end"] + 0.12, gain=0.02, decay=3.0, ratio=2.0, index=0.7)
sub(bass, note("F1"), E["voice_end"] + 0.1, 1.2, gain=0.08)
log("music", "aksen sonik merek: bel F6 + sub F1, ekor reverb", E["voice_end"] + 0.1, TOTAL)

# ── bus musik: reverb + EQ + fade akhir ──────────────────────────────────────
dry = drone + pads + pulse + ticks + arp + bass + drums + lead + shimmer + hits
wet = reverb(pads * 0.5 + lead + shimmer + hits * 0.6 + arp * 0.5 + drone * 0.2, HALL, 0.42)
wet += delay(arp, 60 / BPM_B * 0.75, fb=0.3, taps=3) * 0.12
music = hp(dry + wet, 32)
fade_t = T(N)
music *= np.interp(fade_t, [0, TOTAL - 1.2, TOTAL - 0.05, TOTAL], [1, 1, 0.0, 0.0]) ** 1.5

# ════════════════════════════════════════════════════════════════════════════
# SFX — hanya pada peristiwa visual
# ════════════════════════════════════════════════════════════════════════════
sfx = bus()
SFX_GROUPS = []  # (kategori, nama, indeks mulai, buffer terpotong)
SFX_REL = {"texture": -22.0, "tick": -19.0, "blip": -17.0, "click": -20.0, "key": -27.0, "whoosh_s": -16.0, "whoosh_l": -13.0, "impact": -14.0}


class group:
    """Semua SFX di dalam blok ini menjadi satu peristiwa yang levelnya dinormalisasi ke SFX_REL[kategori]."""

    def __init__(self, cat, name):
        self.cat, self.name = cat, name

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
            SFX_GROUPS.append((self.cat, self.name, i0, buf[:, i0:i1].copy()))


def tick(t0, gain=0.03, fc=4200, p=0.0, dec=0.004, tone=None):
    n = ns(0.08)
    x = bp(noise(0.08), fc * 0.7, fc * 1.4) * expdecay(n, dec)
    if tone:
        x += sine(tone, 0.08) * expdecay(n, dec * 3) * 0.6
    place(sfx, pan(x * gain, p), t0)


def blip(t0, f, gain=0.03, dec=0.06, p=0.0):
    n = ns(0.4)
    x = (sine(f, 0.4) + 0.2 * sine(f * 2, 0.4)) * expdecay(n, dec)
    place(sfx, pan(fade(x, 0.001, 0.02) * gain, p), t0)


def whoosh(t0, t1, gain=0.05, f0=300, f1=2600, p0=0.0, p1=0.0, peak=0.55):
    dur = t1 - t0
    n = ns(dur)
    u = T(n) / dur
    fc = np.where(u < peak, f0 * (f1 / f0) ** (u / peak), f1 * (f0 / f1) ** ((u - peak) / (1 - peak)))
    x = sweep(noise(dur), fc, "band")
    a = np.where(u < peak, (u / peak) ** 2, ((1 - u) / (1 - peak)) ** 1.5)
    pp = p0 + (p1 - p0) * u
    gl, gr = np.cos((pp + 1) * np.pi / 4), np.sin((pp + 1) * np.pi / 4)
    place(sfx, np.stack([x * a * gl, x * a * gr]) * gain, t0)


def counter_ticks(t0, t1, value_fn, label, max_rate=26.0, gain=0.016, fc=3800, p=0.0, land_tone=None):
    ts = np.arange(t0, t1 + 0.5, 0.001)
    v = np.array([value_fn(x) for x in ts])
    dv = np.gradient(v, ts)
    rate = np.clip(dv / max(dv.max(), 1e-9) * max_rate, 0, max_rate)
    acc = 0.0
    last = None
    for x, r in zip(ts, rate):
        acc += r * 0.001
        if acc >= 1.0 and r > 2.0:
            acc -= 1.0
            tick(x, gain=gain * (0.6 + 0.4 * r / max_rate), fc=fc, p=p)
            last = x
    settle = next((x for x, vv in zip(ts, v) if vv >= 0.999 * v[-1]), t1)
    log("sfx", f"tik penghitung {label} (rapat → jarang)", t0, settle, "texture")
    return settle


# S01
g = np.random.default_rng(3)
a0, a1 = E["map_assemble"]
with group("texture", "kilau rakit peta"):
    for i in range(70):  # menyapu barat → timur
        u = i / 70
        tt = a0 + u * (a1 - a0 - 0.6) + g.uniform(0, 0.25)
        blip(tt, g.choice([2637.0, 3136.0, 3520.0, 3951.0]), gain=0.0065, dec=0.03, p=-0.8 + 1.6 * u)
log("sfx", "kilau rakit peta (barat → timur, pan kiri → kanan)", a0, a1, "texture")
with group("texture", "ketik kicker"):
    for i in range(9):
        tick(E["indo"] + i / 22, gain=0.006, fc=6000, p=-0.4)
    for i in range(14):
        tick(E["bssn"] + i / 30, gain=0.005, fc=6000, p=-0.4)
log("sfx", "ketik kicker sangat halus", E["indo"], E["bssn"] + 0.47, "texture, −6 dB dari kategori")
s0, s1 = E["scan"]
with group("texture", "pindai"):
    dur = s1 - s0
    n = ns(dur)
    u = T(n) / dur
    scan = bp(noise(dur), 1800, 5200) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * T(n))) * np.sin(np.pi * u) ** 1.5
    scan += sine(2400 + 600 * u, dur) * np.sin(np.pi * u) * 0.08
    pp = -0.85 + 1.7 * u
    place(sfx, np.stack([scan * np.cos((pp + 1) * np.pi / 4), scan * np.sin((pp + 1) * np.pi / 4)]) * 0.012, s0)
log("sfx", "tekstur pindai (garis pindai barat → timur)", s0, s1, "texture")
with group("texture", "kilau anomali"):
    for i in range(16):
        tt = E["specks"][0] + g.uniform(0, E["specks"][1] - E["specks"][0] - 0.5)
        blip(tt, g.choice([4186.0, 4699.0, 5274.0]), gain=0.004, dec=0.025, p=g.uniform(-0.8, 0.8))
log("sfx", "kilau anomali ilustrasi (jarang)", *E["specks"], "texture")
for lbl, key, f_land in (("2023", "count23", 1046.5), ("2024", "count24", 987.8)):
    c0, c1 = E[key]
    with group("texture", f"tik {lbl}"):
        settle = counter_ticks(c0, c1, lambda x, c0=c0, c1=c1: 1 - (1 - prog(x, c0, c1, "out")) ** 3, lbl, p=-0.25)
    with group("blip", f"darat {lbl}"):
        blip(settle, f_land, gain=0.03, dec=0.09, p=-0.25)
    log("sfx", f"nada pendaratan angka {lbl}", settle, None, "blip")
with group("whoosh_s", "tilt"):
    whoosh(E["tilt"][0] - 0.1, E["tilt"][1] + 0.1, gain=0.03, f0=250, f1=1500, peak=0.45)
log("sfx", "whoosh lembut tilt ke 2025", E["tilt"][0] - 0.1, E["tilt"][1] + 0.1, "whoosh_s")
c0, c1 = E["count25"]
with group("texture", "tik 2025"):
    counter_ticks(c0, c1, lambda x: 1 - (1 - prog(x, c0, c1, "linear")) ** 2.2, "2025", max_rate=20.0, gain=0.014, fc=3200, p=-0.1)
with group("blip", "darat 5,16"):
    blip(c1, note("A5"), gain=0.02, dec=0.12, p=-0.1)
    blip(c1 + 0.06, note("D6"), gain=0.012, dec=0.15, p=-0.1)
log("sfx", "pendaratan 5,16 (dua nada lembut)", c1, None, "blip")
with group("impact", "miliar"):
    n = ns(1.6)
    x = sine(41 + 20 * np.exp(-T(n) / 0.06), 1.6) * expdecay(n, 0.45) + lp(noise(1.6), 900) * expdecay(n, 0.12) * 0.25
    place(sfx, stereo(sat(x, 1.2)) * 0.11, E["miliar_in"])
log("sfx", "low impact terkendali — 'miliar'", E["miliar_in"], None, "impact")
with group("whoosh_s", "callout"):
    whoosh(E["callout"], E["callout"] + 0.5, gain=0.012, f0=1500, f1=5000, p0=0.4, p1=0.6, peak=0.4)
log("sfx", "sapuan halus callout", E["callout"], E["callout"] + 0.5, "whoosh_s")
# S02
with group("tick", "odometer"):
    for i in range(4):
        tick(E["roll_out"][0] + i * 0.06, gain=0.012, fc=2600, p=-0.2, tone=1500)
log("sfx", "putaran odometer (match cut 'miliar')", E["roll_out"][0], E["roll_out"][1], "tick")
with group("impact", "thud Rp"):
    n = ns(1.0)
    x = sine(55 + 30 * np.exp(-T(n) / 0.05), 1.0) * expdecay(n, 0.22)
    place(sfx, stereo(x) * 0.09, E["rp_in"])
log("sfx", "thud saat Rp144,82 mendarat", E["rp_in"], None, "impact")
f0_, f1_ = E["grid_fill"]
with group("texture", "hujan grid"):
    fill = lambda x: prog(x, f0_, f1_, "standard")
    ts = np.arange(f0_, f1_, 0.002)
    dens = np.gradient(np.array([fill(x) for x in ts]), ts)
    dens = dens / dens.max()
    for x, d in zip(ts, dens):
        if g.random() < d * 0.12:
            tick(x, gain=0.0045, fc=g.choice([3000.0, 3600.0, 4200.0]), p=0.45 + g.uniform(-0.15, 0.15), dec=0.003)
log("sfx", "hujan digital halus saat grid 6.609 terisi (pan kanan)", f0_, f1_, "texture")
with group("texture", "ketik kicker S02"):
    for i in range(15):
        tick(E["kejahatan"] + i / 30, gain=0.005, fc=6000, p=-0.4)
log("sfx", "ketik kicker 'KEJAHATAN SIBER'", E["kejahatan"], E["kejahatan"] + 0.5, "texture")
fl0, fl1 = E["flap"]
with group("tick", "split-flap"):
    for i in range(24):
        tt = fl0 + i * 0.012 + g.uniform(0, 0.05)
        tick(tt, gain=0.01, fc=g.choice([1900.0, 2300.0, 2700.0]), p=-0.45, dec=0.005, tone=None)
log("sfx", "split-flap mekanis kicker tanggal", fl0, fl1 + 0.06, "tick")
with group("whoosh_l", "dolly"):
    whoosh(E["dolly"][0] - 0.1, E["dolly"][1] + 0.15, gain=0.06, f0=120, f1=1100, peak=0.6)
log("sfx", "whoosh dalam dorong-tembus", E["dolly"][0] - 0.1, E["dolly"][1] + 0.15, "whoosh_l")
# S03
st0, st1 = E["ketika"] - 0.2, E["stream_stop"] + 0.3
with group("texture", "aliran data"):
    dur = st1 - st0
    n = ns(dur)
    tt = T(n)
    trem = 0.55 + 0.45 * (np.sin(2 * np.pi * (BPM_B / 60 * 4) * tt) > 0)
    spd = np.interp(tt + st0, [st0, E["bagaimana"], E["stream_stop"], st1], [1.0, 1.0, 0.15, 0.0])
    dat = bp(noise(dur), 2500, 7000) * trem * spd * np.clip(tt / 0.4, 0, 1)
    place(sfx, np.stack([dat, np.roll(dat, 517)]) * 0.006, st0)
log("sfx", "gerak data halus (aliran), melambat bersama aliran", st0, st1, "texture")
with group("blip", "penanda coral"):
    for i, tm in enumerate(E["marks"]):
        blip(tm, [note("D6"), note("F6"), note("G6"), note("A6"), note("C7"), note("D7"), note("F7"), note("A7")][i], gain=0.012, dec=0.05, p=-0.15 + 0.04 * i)
log("sfx", "8 penanda coral (pentatonik naik)", E["marks"][0], E["marks"][-1], "blip")
with group("whoosh_s", "menjauh"):
    whoosh(E["gather"][0], E["gather"][1], gain=0.03, f0=2400, f1=600, p0=0.0, p1=0.0, peak=0.25)
log("sfx", "whoosh menjauh: informasi lain bergeser keluar", *E["gather"], "whoosh_s")
u0, u1 = E["underline3"]
with group("whoosh_s", "garis seleksi → cahaya"):
    dur = (E["line_out"][1] + 0.1) - u0
    n = ns(dur)
    uu = T(n) / dur
    glide = sine(1200 * 2 ** (uu * 1.3), dur) * (uu ** 1.5) * 0.25 + hp(noise(dur), 5000) * (uu ** 3) * 0.3
    place(sfx, stereo(fade(glide, 0.05, 0.08)) * 0.03, u0)
log("sfx", "nada tipis garis seleksi → swell garis cahaya", u0, E["line_out"][1] + 0.1, "whoosh_s")
# S04
with group("whoosh_l", "whoosh logo"):
    whoosh(E["sentinel"] - 0.85, E["sentinel"] + 0.05, gain=0.05, f0=400, f1=3800, peak=0.92)
log("sfx", "whoosh premium berujung tepat di logo", E["sentinel"] - 0.85, E["sentinel"] + 0.05, "whoosh_l")
with group("whoosh_l", "sapuan login"):
    whoosh(E["sweep"][0], E["sweep"][1] + 0.1, gain=0.035, f0=600, f1=4200, p0=-0.85, p1=0.85, peak=0.5)
log("sfx", "swoosh sapuan cahaya kiri → kanan ke login", E["sweep"][0], E["sweep"][1] + 0.1, "whoosh_l")
# S05–S08: peristiwa NYATA take 9 (klik, ketukan, halaman, jawaban JAGAD); fallback take 8 bila take 9 belum ada
UI_CAT = {"click": "click", "key": "key", "confirm": "blip", "page": "whoosh_s", "alerts": "blip", "detail": "whoosh_s", "jagad_answer": "blip"}
try:
    UI_EVENTS, UI_SRC = ui_events_take9(), "take 9"
except FileNotFoundError:
    UI_EVENTS, UI_SRC = ui_events_take8(), "take 8 (sementara)"
keys = [tm for kind, tm in UI_EVENTS if kind == "key"]
if keys:
    with group("key", "ketukan keyboard"):
        for tm in keys:
            tick(tm, gain=0.01, fc=g.choice([3400.0, 3900.0, 4400.0]), p=g.uniform(-0.15, 0.15), dec=0.0025)
    log("sfx", f"ketukan keyboard nyata ({UI_SRC})", keys[0], keys[-1], "key")
for kind, tm in UI_EVENTS:
    if kind == "key":
        continue
    with group(UI_CAT[kind], f"UI {kind} {tm:.2f}"):
        if kind == "click":
            tick(tm, gain=0.03, fc=3000, p=0.1, dec=0.003, tone=2200)
        elif kind == "confirm":
            blip(tm + 0.05, note("E6"), gain=0.016, dec=0.12)
            blip(tm + 0.17, note("A6"), gain=0.014, dec=0.2)
        elif kind == "page":
            whoosh(tm - 0.05, tm + 0.35, gain=0.016, f0=800, f1=3000, p0=-0.3, p1=0.5)
        elif kind == "alerts":
            bell(sfx, note("A5"), tm, gain=0.018, decay=0.7, ratio=2.0, index=0.6, p=0.15)
            bell(sfx, note("E6"), tm + 0.11, gain=0.014, decay=0.8, ratio=2.0, index=0.6, p=0.15)
        elif kind == "detail":
            whoosh(tm - 0.05, tm + 0.3, gain=0.012, f0=900, f1=3500, p0=0.2, p1=0.6)
        elif kind == "jagad_answer":
            for j in range(5):
                blip(tm + j * 0.045, [note("C7"), note("E7"), note("G7"), note("A7"), note("C8")][j], gain=0.006, dec=0.05, p=0.4)
    log("sfx", f"UI ({UI_SRC}): {kind}", tm, None, UI_CAT[kind])
# S09
with group("whoosh_s", "mundur highlight"):
    whoosh(E["closing"] - 0.1, E["closing"] + 0.6, gain=0.022, f0=2000, f1=500, peak=0.3)
log("sfx", "whoosh mundur ke jendela highlight", E["closing"] - 0.1, E["closing"] + 0.6, "whoosh_s")
with group("whoosh_l", "whoosh logo penutup"):
    whoosh(E["logo2"] - 0.8, E["logo2"] + 0.05, gain=0.03, f0=500, f1=3500, peak=0.92)
log("sfx", "whoosh premium ke logo penutup", E["logo2"] - 0.8, E["logo2"] + 0.05, "whoosh_l")

# ════════════════════════════════════════════════════════════════════════════
# VO — asli, hanya geser/resample/gain/kompresi ringan
# ════════════════════════════════════════════════════════════════════════════
vo_src, sr0 = sf.read(ROOT / "public/assets/audio/vo-roger/vo-roger-work-44k1.wav", dtype="float64")
vo48 = resample_poly(vo_src, 160, 147)  # 44,1 → 48 kHz, pitch/tempo tetap
voice = np.zeros(N)
i0 = ns(VO_OFFSET)
m = min(N - i0, len(vo48))
voice[i0 : i0 + m] = vo48[:m]


def compress(x, thr_db=-26.0, ratio=2.0, att=0.010, rel=0.14, win=0.010):
    """Kompresor RMS ringan (feed-forward): detektor RMS 10 ms, kontrol per 1 ms. Tidak mengubah pitch/tempo."""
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
voice_p = vo_lim[0]  # VO terkompresi + gain + limiter puncak −3 dBTP (mono)

# ════════════════════════════════════════════════════════════════════════════
# MIX — ducking adaptif per kalimat + "EQ dinamis" (pita vokal musik turun lebih dalam)
# ════════════════════════════════════════════════════════════════════════════
def bands(x):
    lo = lp(lp(x, 280), 280)
    hi = hp(hp(x, 4500), 4500)
    return lo, x - lo - hi, hi


def speech_band(x):
    return bp(x, 300, 4000, order=3)


def rms_db(x):
    return db(np.sqrt(np.mean(np.square(x))) + 1e-12)


# jendela ucapan dari alignment (kalimat), dengan napas 0,12 s sebelum dan 0,25 s sesudah
WIN = [(max(0.0, L["start"] - 0.12), L["end"] + 0.25, L["id"]) for L in LINES]
MARGIN = 24.0  # dB pita vokal (300–4000 Hz): musik+SFX di bawah VO selama ucapan (revisi pemilik: musik terlalu keras)
MARGIN_LINE = {"L07": 25.0, "L15": 27.0, "L16": 27.0}  # ruang ekstra: "Perkenalkan, SENTINEL", "SENTINEL.", tagline
BED_REL = -12.0  # LU: loudness musik TANPA ducking (diukur di jendela ucapan) relatif VO → fader musik
FULL_REL = -18.0  # LU: loudness musik (pita penuh, K-weighted) selama kalimat ≤ loudness VO kalimat itu − 18
vo = voice_p
sp = np.zeros(N, bool)
for a, b, _ in WIN:
    sp[ns(a) : ns(b)] = True


def kweight(x):
    b1 = [1.53512485958697, -2.69169618940638, 1.19839281085285]
    a1 = [1.0, -1.69065929318241, 0.73248077421585]
    b2 = [1.0, -2.0, 1.0]
    a2 = [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=-1), axis=-1)


def loud_mask(x, mask):
    """Loudness K-weighted (tanpa gating) dari sampel yang dipilih mask."""
    X = stereo(x)
    k_ = kweight(X)[:, mask]
    return -0.691 + 10 * np.log10(np.sum(np.mean(k_ ** 2, axis=1)) + 1e-15)


L_vo = loud_mask(np.stack([vo, vo]), sp)
pause = (~sp) & (T(N) > 1.0) & (T(N) < TOTAL - 0.5)
L_mp = loud_mask(music, pause)
L_ms = loud_mask(music, sp)
FADER = (L_vo + BED_REL) - L_ms  # musik dasar 12 LU di bawah VO; ducking 3–9 dB di bawah ucapan
m_lo, m_mid, m_hi = (b * undb(FADER) for b in bands(music))
# SFX: setiap grup dinormalisasi ke target loudness momentary relatif VO (SFX_REL), lalu ruang pendek bersama
def mom_max(x):
    k_ = kweight(stereo(x))
    blk, hop = ns(0.4), ns(0.05)
    if k_.shape[1] <= blk:
        z = [np.sum(np.mean(k_ ** 2, axis=1))]
    else:
        z = [np.sum(np.mean(k_[:, i : i + blk] ** 2, axis=1)) for i in range(0, k_.shape[1] - blk, hop)]
    return -0.691 + 10 * np.log10(max(z) + 1e-15)


SFX_TABLE = []
sfx = bus()
for cat, name, i0, buf in SFX_GROUPS:
    lv = mom_max(buf)
    trim = -6.0 if "ketik" in name else 0.0  # ketik kicker: lebih halus dari tekstur lain
    gdb = (L_vo + SFX_REL[cat] + trim) - lv
    sfx[:, i0 : i0 + buf.shape[1]] += buf * undb(gdb)
    SFX_TABLE.append({"group": name, "cat": cat, "t0": round(i0 / SR, 2), "target_rel_lu": SFX_REL[cat] + trim, "gain_db": round(gdb, 1)})
sfx = hp(sfx + reverb(sfx, ROOM, 0.18), 40)
s_lo, s_mid, s_hi = bands(sfx)
duck_db = {w[2]: -6.0 for w in WIN}


def build_curve(dd):
    c = np.zeros(N)
    for a, b, lid in WIN:
        c[ns(a) : ns(b)] = np.minimum(c[ns(a) : ns(b)], dd[lid])
    k_ = ns(0.30)  # perpindahan ducking lebih halus (tidak memompa)
    cs = np.concatenate([[0.0], np.cumsum(c)])
    h = k_ // 2
    lo_ = np.clip(np.arange(N) - h, 0, N)
    hi_ = np.clip(np.arange(N) + h, 0, N)
    return (cs[hi_] - cs[lo_]) / np.maximum(hi_ - lo_, 1)


for it in range(18):
    curve = build_curve(duck_db)
    gm = undb(curve)
    mus = m_lo * undb(curve * 0.45) + m_mid * gm + m_hi * undb(curve * 0.7)
    sfx_d = s_lo * undb(curve * 0.25) + s_mid * undb(curve * 0.35) + s_hi * undb(curve * 0.3)
    done = True
    for a, b, lid in WIN:
        i, j = ns(a + 0.12), ns(b - 0.25)
        v = rms_db(speech_band(vo[i:j]))
        bed = rms_db(speech_band(mus[:, i:j].mean(axis=0) + sfx_d[:, i:j].mean(axis=0)))
        err_sb = (v - bed) - MARGIN_LINE.get(lid, MARGIN)  # < 0: musik terlalu dekat di pita vokal
        msk = np.zeros(N, bool)
        msk[i:j] = True
        err_fb = (loud_mask(np.stack([vo, vo]), msk) - loud_mask(mus, msk)) + FULL_REL  # < 0: musik terlalu keras (pita penuh)
        err = min(err_sb, err_fb)
        if abs(err) > 0.4 and not (err > 0 and duck_db[lid] >= -3.0):
            nd = float(np.clip(duck_db[lid] + err * 0.9, -14.0, -3.0))
            if abs(nd - duck_db[lid]) > 0.05:
                duck_db[lid] = nd
                done = False
    if done:
        break
music_faded = music * undb(FADER)

# ── master: gain → limiter true-peak → kejar target LUFS ────────────────────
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


voice_stem = np.stack([vo, vo])
pre = voice_stem + mus + sfx_d
mg = 0.0
for it in range(6):
    y, gr_curve = tp_limit(pre * undb(mg), ceiling_db=-1.2)
    L_ = lufs(y)
    if abs(L_ - TARGET_LUFS) < 0.15:
        break
    mg += TARGET_LUFS - L_
mix = y

# ── tulis berkas ──────────────────────────────────────────────────────────────
OUT.mkdir(parents=True, exist_ok=True)
DOC.mkdir(parents=True, exist_ok=True)
w = lambda name, x: sf.write(OUT / name, (stereo(x).T).astype(np.float32), SR, subtype="PCM_24")
w("sentinel-music.wav", mus * undb(mg))  # stem pasca-ducking, pada gain master (pra-limiter)
w("sentinel-sfx.wav", sfx_d * undb(mg))
w("sentinel-voice-mix.wav", voice_stem * undb(mg))
w("sentinel-music-dry.wav", music_faded * undb(mg))  # fader sama, tanpa ducking (untuk remix)
w("sentinel-mix.wav", mix)
up = np.abs(resample_poly(mix, 4, 1, axis=1)).max()
rep = {"target_lufs": TARGET_LUFS, "lufs_internal": round(lufs(mix), 2), "true_peak_dbtp_internal": round(float(db(up)), 2),
       "master_gain_db": round(mg, 2), "vo_gain_db": VO_GAIN_DB, "music_fader_db": round(float(FADER), 2), "vo_peak_limiter_max_gr_db": round(float(-db(vo_lim_g.min())), 2), "loudness_vo_speech": round(float(L_vo), 2), "loudness_music_pauses_unducked": round(float(L_mp + FADER), 2), "loudness_music_speech_unducked": round(float(L_ms + FADER), 2), "vo_comp_max_gr_db": round(float(vo_gr.max()), 2),
       "limiter_max_gr_db": round(float(-db(gr_curve.min())), 2),
       "vo_limiter_gr_over_1db_s": round(float(np.sum(vo_lim_g < undb(-1.0)) / SR), 2),
       "vo_limiter_gr_over_3db_s": round(float(np.sum(vo_lim_g < undb(-3.0)) / SR), 2),
       "vo_comp_gr_p50_p95_db": [round(float(np.percentile(vo_gr[vo_gr > 0.05], q)), 2) for q in (50, 95)] if np.any(vo_gr > 0.05) else [0, 0],
       "limiter_gr_over_1db_s": round(float(np.sum(gr_curve < undb(-1.0)) / SR), 2),
       "duck_db": {k_: round(v_, 1) for k_, v_ in duck_db.items()}, "margin_target_db": MARGIN, "sfx_groups": SFX_TABLE}
lines = []
for a, b, lid in WIN:
    i, j = ns(a + 0.12), ns(b - 0.25)
    v = rms_db(speech_band(vo[i:j]))
    mb = rms_db(speech_band(mus[:, i:j].mean(axis=0)))
    sb = rms_db(speech_band(sfx_d[:, i:j].mean(axis=0)))
    bed = rms_db(speech_band(mus[:, i:j].mean(axis=0) + sfx_d[:, i:j].mean(axis=0)))
    lines.append({"line": lid, "vo_db": round(v, 1), "music_db": round(mb, 1), "sfx_db": round(sb, 1), "margin_db": round(v - bed, 1)})
rep["lines"] = lines
# musik di jeda (tanpa narasi) vs selama ucapan
rep["music_rms_db_speech"] = round(rms_db(mus[:, sp].mean(axis=0)), 1)
rep["music_rms_db_pauses"] = round(rms_db(mus[:, ~sp][:, ns(0.5):].mean(axis=0)), 1)
(DOC / "mix-report.json").write_text(json.dumps(rep, indent=1, ensure_ascii=False))
(DOC / "cue-log.json").write_text(json.dumps(sorted(CUELOG, key=lambda c: c["t0"]), indent=1, ensure_ascii=False))
print(json.dumps({k_: v_ for k_, v_ in rep.items() if k_ not in ("lines", "duck_db", "sfx_groups")}, indent=1))
print("margin min", min(l_["margin_db"] for l_ in lines), "duck", rep["duck_db"])
