"""Uji keterbacaan per kalimat: potong tiap kalimat (±0,3 s) dari berkas audio film, transkripsi Whisper large-v3,
bandingkan kata dengan naskah. Lebih tahan daripada transkripsi berkas utuh (segmentasi long-form bisa membuang segmen)."""
import json, sys, difflib
sys.path.insert(0, "tools/v90"); sys.path.insert(0, "tools/v90/audio")
from vo_script import norm
from cues import LINES
from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
EXP = {"2023": "dua ribu dua puluh tiga", "2024": "dua ribu dua puluh empat", "2025": "dua ribu dua puluh lima", "5,16": "lima koma enam belas"}
VAR = {"cyber": "siber", "jagat": "jagad", "persatu": "per satu"}
def toks(t):
    t = t.replace("5,16", " 5,16 ")
    out = []
    for w in t.split():
        k = w.strip(".,?!;:\"'").lower()
        k = EXP.get(k, VAR.get(k, k))
        out += [norm(x) for x in k.split() if norm(x)]
    return out
m = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=6)
res = {}
for f in sys.argv[2:]:
    x = decode_audio(f, sampling_rate=16000)
    rows = []
    for L in LINES:
        seg = x[int((L["start"] - 0.3) * 16000):int((L["end"] + 0.3) * 16000)]
        lang = "en" if L["id"] == "L16" else "id"
        segs, _ = m.transcribe(seg, language=lang, beam_size=5, condition_on_previous_text=False, temperature=0.0)
        hyp = toks(" ".join(s.text for s in segs))
        ref = [norm(w) for w in L["text"].split() if norm(w)]
        sm = difflib.SequenceMatcher(a=ref, b=hyp, autojunk=False)
        err = sum(max(i2 - i1, j2 - j1) for tag, i1, i2, j1, j2 in sm.get_opcodes() if tag != "equal")
        rows.append({"line": L["id"], "errors": err, "ref": len(ref), "hyp": " ".join(hyp)})
    res[f] = {"word_errors": sum(r["errors"] for r in rows), "ref_words": sum(r["ref"] for r in rows), "lines": rows}
    print(f, "errors", res[f]["word_errors"], "/", res[f]["ref_words"], [(r["line"], r["errors"]) for r in rows if r["errors"]])
json.dump(res, open(sys.argv[1], "w"), ensure_ascii=False, indent=1)
