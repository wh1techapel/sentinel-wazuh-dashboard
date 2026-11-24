"""Bangun src/school/vo-alignment.json: waktu kata VO teaser SENTINEL for School (detik VO, belum digeser offset).

Sumber: transkrip faster-whisper small (docs/school/audio/whisper-small.json, timestamp 20 ms) dicocokkan 1:1 dengan naskah,
lalu batas kata dihaluskan dengan selubung energi VO asli:
  - awal kata setelah jeda  -> akhir jeda (onset energi), presisi 5 ms;
  - akhir kata sebelum jeda -> awal jeda;
  - batas antar-kata tanpa jeda -> minimum energi lokal dalam ±70 ms dari tebakan Whisper.
Pemakaian (toolbox, butuh numpy+soundfile):  /opt/py/bin/python tools/school/build_alignment.py
"""
import json
import re

import numpy as np
import soundfile as sf

WAV = "public/assets/audio/vo-school/vo-school-work-44k1.wav"
WHISPER = "docs/school/audio/whisper-small.json"
OUT = "src/school/vo-alignment.json"
REPORT = "docs/school/audio/alignment-report.json"

SCRIPT = [
    ("L01", "Setiap serangan meninggalkan jejak."),
    ("L02", "Namun, tidak semua orang tahu cara membacanya."),
    ("L03", "Di balik setiap peringatan, ada pola yang harus dipahami, bukti yang harus ditelusuri, dan keputusan yang harus diambil."),
    ("L04", "Bagaimana jika pengalaman itu bisa dimulai sejak bangku sekolah?"),
    ("L05", "Satu lingkungan SOC."),
    ("L06", "Setiap siswa, dengan ruang investigasinya sendiri."),
    ("L07", "Belajar mendeteksi. Menganalisis. Dan memahami setiap ancaman."),
    ("L08", "Inilah langkah berikutnya dari SENTINEL."),
    ("L09", "SENTINEL for School."),
    ("L10", "Coming Soon."),
]

norm = lambda w: re.sub(r"[^a-z0-9]", "", w.lower())

x, sr = sf.read(WAV, dtype="float64")
if x.ndim > 1:
    x = x.mean(axis=1)
hop = int(sr * 0.005)
win = int(sr * 0.020)
n = 1 + (len(x) - win) // hop
rms = np.array([np.sqrt(np.mean(x[i * hop : i * hop + win] ** 2) + 1e-12) for i in range(n)])
db = 20 * np.log10(rms)
tt = (np.arange(n) * hop + win / 2) / sr
peak = np.percentile(db, 99)


def silences(thr_rel, min_d):
    """Interval senyap: dB < peak + thr_rel selama >= min_d detik."""
    low = db < peak + thr_rel
    out, i = [], 0
    while i < n:
        if low[i]:
            j = i
            while j < n and low[j]:
                j += 1
            if (j - i) * hop / sr >= min_d:
                out.append((float(tt[i]), float(tt[j - 1])))
            i = j
        else:
            i += 1
    return out


SIL = silences(-38.0, 0.15)  # jeda kalimat/koma
MICRO = silences(-30.0, 0.06)  # jeda mikro (koma pendek)

wh = json.load(open(WHISPER))
wwords = [w for s in wh["segments"] for w in s["words"]]
swords = [(lid, i, w) for lid, text in SCRIPT for i, w in enumerate(text.split())]
assert len(wwords) == len(swords), (len(wwords), len(swords))
diffs = [(a[2], b["w"]) for a, b in zip(swords, wwords) if norm(a[2]) != norm(b["w"])]
assert not diffs, diffs


# Jeda kalimat/koma: setiap kata bertanda baca (kecuali kata terakhir) diikuti tepat satu jeda, berurutan.
pause_after = [k for k, (_, _, disp) in enumerate(swords[:-1]) if re.search(r"[.,?]$", disp)]
sil = [iv for iv in SIL if iv[0] < len(x) / sr - 0.3]  # tanpa senyap ekor
assert len(sil) == len(pause_after), (len(sil), len(pause_after), sil)


def local_min(t, r=0.08):
    m = (tt >= t - r) & (tt <= t + r)
    idx = np.where(m)[0]
    return float(tt[idx[np.argmin(db[idx])]]) if len(idx) else t


S = [w["s"] for w in wwords]
E = [w["e"] for w in wwords]
how = [["whisper", "whisper"] for _ in wwords]
anch = {}
for k, (a, b) in zip(pause_after, sil):
    E[k], S[k + 1] = a, b
    how[k][1], how[k + 1][0] = "jeda", "jeda"
    anch[k] = True
for k in range(len(wwords) - 1):
    if k in anch:
        continue
    g = local_min((wwords[k]["e"] + wwords[k + 1]["s"]) / 2)
    E[k] = S[k + 1] = g
    how[k][1] = how[k + 1][0] = "minimum"
# Kata pertama: onset energi nyata (pertama kali > peak-30 dB); kata terakhir: akhir energi (> peak-38 dB).
S[0] = float(tt[np.argmax(db > peak - 30)])
how[0][0] = "onset"
E[-1] = float(tt[len(db) - 1 - np.argmax(db[::-1] > peak - 38)])
how[-1][1] = "offset"
words = []
for k, ((lid, i, disp), w) in enumerate(zip(swords, wwords)):
    assert E[k] > S[k], (disp, S[k], E[k])
    words.append({"line": lid, "idx": i, "display": disp, "s": round(S[k], 3), "e": round(E[k], 3), "ws": w["s"], "we": w["e"], "how": how[k], "p": w["p"]})

lines = []
for lid, text in SCRIPT:
    ws_ = [w for w in words if w["line"] == lid]
    lines.append({"id": lid, "text": text, "start": ws_[0]["s"], "end": ws_[-1]["e"]})

dur = len(x) / sr
json.dump(
    {
        "source": "vo-school.mp3 (ElevenLabs Roger, 2026-11-12T15:35:08), SHA256 3052e6bae7f2b5ec4a5e587e029a33c80078c5c80a450bdf78d64a9a9fe5bee6",
        "method": "faster-whisper small word timestamps + energy refinement (tools/school/build_alignment.py)",
        "duration": round(dur, 3),
        "lines": lines,
        "words": [{k: w[k] for k in ("line", "idx", "display", "s", "e")} for w in words],
    },
    open(OUT, "w"),
    ensure_ascii=False,
    indent=1,
)
json.dump({"silences": SIL, "micro": MICRO, "peak_db": float(peak), "words": words}, open(REPORT, "w"), ensure_ascii=False, indent=1)
for l in lines:
    print(f"{l['id']} {l['start']:6.3f}–{l['end']:6.3f}  {l['text']}")
print("jeda:", [(round(a, 2), round(b, 2)) for a, b in SIL])
for w in words:
    print(f"  {w['line']}#{w['idx']:<2} {w['display']:<16} {w['s']:6.3f}–{w['e']:6.3f}  (whisper {w['ws']:.2f}–{w['we']:.2f}; {w['how'][0]}/{w['how'][1]})")
