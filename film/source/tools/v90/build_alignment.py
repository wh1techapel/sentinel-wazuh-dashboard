"""Gabungkan forced alignment MMS (timing utama) dengan Whisper large-v3 (verifikasi transkrip + timing kedua).
Keluaran: src/v90/vo-alignment.json (dipakai Remotion) dan docs/v90/audio/ALIGNMENT-REPORT.md
"""
import json, re, difflib, statistics as st
import sys
sys.path.insert(0, "tools/v90")
from vo_script import SCRIPT, norm

PRIMARY = "docs/v90/audio/w2v-forced-alignment.json"
prim = json.load(open(PRIMARY))
mms = prim["words"]  # nama variabel lama dipertahankan: daftar kata timing UTAMA
old = {(w["line"], w["idx"]): w for w in json.load(open("docs/v90/audio/superseded/mms-forced-alignment.json"))["words"]}
sil = json.load(open("docs/v90/audio/silences.json"))["silences"]
wh = json.load(open("docs/v90/audio/whisper-large-v3.json"))
EXP = {"2023": "dua ribu dua puluh tiga", "2024": "dua ribu dua puluh empat", "2025": "dua ribu dua puluh lima",
       "5": "lima", "16": "koma enam belas"}
VAR = {"cyber": "siber", "jagat": "jagad"}
wtoks = []  # (norm, s, e, raw)
for seg in wh["segments"]:
    for w in seg["words"]:
        raw = w["w"]; key = re.sub(r"[^0-9a-z]", "", raw.lower())
        if key in EXP:
            parts = EXP[key].split()
            for i, p in enumerate(parts):
                wtoks.append((p, w["s"] if i == 0 else None, w["e"] if i == len(parts) - 1 else None, raw))
        else:
            n = norm(raw); n = VAR.get(n, n)
            if n:
                wtoks.append((n, w["s"], w["e"], raw))
a = [m["norm"] for m in mms]; b = [t[0] for t in wtoks]
sm = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
diffs = []
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == "equal":
        for k in range(i2 - i1):
            t = wtoks[j1 + k]; m = mms[i1 + k]
            m["wh_s"], m["wh_e"], m["wh_raw"] = t[1], t[2], t[3]
    else:
        diffs.append((tag, " ".join(a[i1:i2]), " ".join(b[j1:j2])))
# varian ejaan yang dinormalisasi
raw_variants = sorted({(t[3], VAR[re.sub(r"[^a-z]", "", t[3].lower())]) for t in wtoks if re.sub(r"[^a-z]", "", t[3].lower()) in VAR})
deltas = [m["s"] - m["wh_s"] for m in mms if m.get("wh_s") is not None]
lines = []
for lid, text in SCRIPT:
    ws = [m for m in mms if m["line"] == lid]
    lines.append({"id": lid, "text": text, "start": ws[0]["s"], "end": ws[-1]["e"],
                  "min_score": min(w["score"] for w in ws)})
out = {"source_audio": "public/assets/audio/vo-roger/ElevenLabs_2026-11-11T09_58_37_Roger - Laid-Back, Casual, Resonant_pre_s50_sim75_v4.mp3",
       "sha256": "4f55ec27c6313b21b35ea1bc2be8fb7962588d9d10a82c290ce20528764db70f",
       "duration_s": 89.80898, "sample_rate": 44100, "timing_source": prim["method"],
       "lines": lines,
       "words": [{k: m.get(k) for k in ("line", "idx", "display", "s", "e", "score", "wh_s", "wh_e")} for m in mms]}
import os
os.makedirs("src/v90", exist_ok=True)
json.dump(out, open("src/v90/vo-alignment.json", "w"), ensure_ascii=False, indent=1)

# laporan
dmms = [m["s"] - old[(m["line"], m["idx"])]["s"] for m in mms if (m["line"], m["idx"]) in old]
# cek independen berbasis sinyal: awal kalimat setelah jeda vs akhir jeda silencedetect terdekat
sil_chk = []
for l in lines:
    near = min(sil, key=lambda z: abs(z["end"] - l["start"]))
    if abs(near["end"] - l["start"]) < 0.4:
        sil_chk.append((l["id"], l["start"], near["end"], l["start"] - near["end"]))
L = ["# ALIGNMENT REPORT — VO ElevenLabs \"Roger\" (CP-00)", "",
     "Dibuat oleh `tools/v90/build_alignment.py`. Timing utama: **forced alignment CTC** dengan",
     f"`{prim['method']}` terhadap naskah referensi. Verifikasi transkrip dan timing kedua: **faster-whisper large-v3**",
     "(MIT; int8, `language=id`, `word_timestamps=True`). Cek independen berbasis sinyal: `ffmpeg silencedetect` (-40 dB, 0,12 s).",
     "Data mentah: `w2v-forced-alignment.json`, `whisper-large-v3.json`, `silences.json`.", "",
     "> Catatan lisensi: alignment pertama memakai torchaudio MMS_FA, yang bobotnya berlisensi CC-BY-NC 4.0 (non-komersial).",
     "> Karena ini iklan, timing produksi diganti dengan model Apache-2.0 di atas; hasil MMS disimpan hanya sebagai riwayat",
     f"> pembanding di `superseded/` (selisih awal kata vs model baru: median {st.median(dmms):+.3f} s, rata-rata |Δ| {st.mean(abs(d) for d in dmms):.3f} s).", "",
     "Semua waktu di laporan ini = **waktu VO** (detik dalam berkas MP3). Waktu film = waktu VO + 0,80 s (`src/v90/time.ts`).", "",
     f"- Kata naskah: {len(mms)}; kata yang cocok dengan Whisper: {len(deltas)}",
     f"- Selisih awal kata alignment − Whisper: median {st.median(deltas):+.3f} s, rata-rata |Δ| {st.mean(abs(d) for d in deltas):.3f} s, "
     f"|Δ| ≤ 0,10 s: {sum(abs(d) <= 0.10 for d in deltas)}/{len(deltas)}, |Δ| ≤ 0,20 s: {sum(abs(d) <= 0.20 for d in deltas)}/{len(deltas)}",
     "", "## Cek sinyal: awal kalimat vs akhir jeda (silencedetect)", "", "| ID | Awal (alignment) | Akhir jeda | Δ |", "|---|---:|---:|---:|"]
L += [f"| {a} | {b:.3f} | {c:.3f} | {d:+.3f} |" for a, b, c, d in sil_chk]
L += ["", "## Per kalimat", "", "| ID | Mulai (s) | Selesai (s) | Skor CTC min | Teks |", "|---|---:|---:|---:|---|"]
for l in lines:
    L.append(f"| {l['id']} | {l['start']:.2f} | {l['end']:.2f} | {l['min_score']:.2f} | {l['text']} |")
L += ["", "## Perbedaan transkrip Whisper vs naskah", ""]
if diffs:
    L += ["| Jenis | Naskah | Whisper |", "|---|---|---|"] + [f"| {t} | {x} | {y} |" for t, x, y in diffs]
else:
    L.append("Tidak ada perbedaan kata setelah normalisasi angka dan varian ejaan di bawah.")
L += ["", "Varian ejaan Whisper yang dinormalisasi (bukan perbedaan isi): " + ", ".join(f"`{r}`→`{v}`" for r, v in raw_variants), ""]
L += ["## Semua kata", "", "| Baris | Kata | Mulai | Selesai | Skor CTC | Whisper mulai | Δ mulai |", "|---|---|---:|---:|---:|---:|---:|"]
for m in mms:
    ws = m.get("wh_s")
    L.append(f"| {m['line']} | {m['display']} | {m['s']:.2f} | {m['e']:.2f} | {m['score']:.2f} | "
             + (f"{ws:.2f} | {m['s'] - ws:+.2f} |" if ws is not None else "— | — |"))
open("docs/v90/audio/ALIGNMENT-REPORT.md", "w").write("\n".join(L) + "\n")
print("diffs:", diffs); print("variants:", raw_variants)
print(f"vs whisper: median {st.median(deltas):+.3f} mean|d| {st.mean(abs(d) for d in deltas):.3f} n={len(deltas)}")
print(f"vs mms (riwayat): median {st.median(dmms):+.3f} mean|d| {st.mean(abs(d) for d in dmms):.3f} max|d| {max(abs(d) for d in dmms):.3f}")
print("silence check:", [(a, round(d, 3)) for a, b, c, d in sil_chk])
for l in lines: print(l["id"], l["start"], l["end"], l["min_score"])
