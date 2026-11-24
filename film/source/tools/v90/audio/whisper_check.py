"""Uji keterbacaan narasi pada mix: transkripsi faster-whisper large-v3 atas mix final, dibandingkan dengan naskah
(setelah normalisasi bilangan/ejaan) dan dengan transkripsi VO bersih. Keluaran: daftar perbedaan kata + WER."""
import json, re, sys, difflib
sys.path.insert(0, "tools/v90")
from vo_script import SCRIPT, norm
from faster_whisper import WhisperModel
wav, out = sys.argv[1], sys.argv[2]
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=8)
segs, _ = m.transcribe(wav, language="id", beam_size=5, condition_on_previous_text=False, temperature=0.0)
text = " ".join(s.text for s in segs)
EXP = {"2023": "dua ribu dua puluh tiga", "2024": "dua ribu dua puluh empat", "2025": "dua ribu dua puluh lima", "5,16": "lima koma enam belas", "5": "lima", "16": "enam belas", ",16": "koma enam belas"}
VAR = {"cyber": "siber", "jagat": "jagad", "jagad": "jagad"}
def toks(t):
    t = t.replace("5,16", " 5,16 ")
    out = []
    for w in t.split():
        k = w.strip(".,?!;:\"'").lower()
        if k in EXP:
            out += EXP[k].split(); continue
        n = VAR.get(norm(k), norm(k))
        if n: out.append(n)
    return out
ref = [norm(w) for _, s in SCRIPT for w in s.split() if norm(w)]
hyp = toks(text)
sm = difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False)
diffs = [(tag, " ".join(ref[i1:i2]), " ".join(hyp[j1:j2])) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal"]
errs = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
res = {"file": wav, "ref_words": len(ref), "hyp_words": len(hyp), "word_errors": errs, "wer": round(errs / len(ref), 4), "diffs": diffs, "text": text.strip()}
json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
print(json.dumps({k: v for k, v in res.items() if k != "text"}, ensure_ascii=False, indent=1))
