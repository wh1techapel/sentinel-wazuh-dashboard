"""QA (disalin dari V1 CP-10, keluaran via argumen ke-3): cocokkan subtitle (.srt) dengan suara di video final memakai faster-whisper (offline).

  docker run ... -v <cache hf>:/hf:ro -e HF_HOME=/hf -e HF_HUB_OFFLINE=1 ... python tools/verify_captions.py <video> <srt>
"""
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

from faster_whisper import WhisperModel

video, srt = sys.argv[1], sys.argv[2]
wav = "/tmp/qa_audio.wav"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-ac", "1", "-ar", "16000", wav], check=True)

model = WhisperModel("small", device="cpu", compute_type="int8", local_files_only=True)
segs, info = model.transcribe(wav, language="id", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
words = []
for s in segs:
    for w in s.words or []:
        words.append({"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2)})


def norm(t: str) -> str:
    t = t.lower().replace("\n", " ")
    t = t.replace("2026", "dua ribu dua puluh enam").replace("iot", "ai o ti").replace("smk", "es em ka").replace("dashboard", "desbor")
    return re.sub(r"[^a-z0-9 ]", "", t).strip()


def ts(x: str) -> float:
    h, m, rest = x.split(":")
    s, ms = rest.split(",")
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


cues = []
for block in Path(srt).read_text(encoding="utf-8").strip().split("\n\n"):
    lines = block.strip().splitlines()
    a, b = lines[1].split(" --> ")
    cues.append({"start": ts(a), "end": ts(b), "text": " ".join(lines[2:])})

report = []
for c in cues:
    heard = [w for w in words if w["s"] >= c["start"] - 0.35 and w["e"] <= c["end"] + 0.45]
    said = " ".join(w["w"] for w in heard)
    sim = difflib.SequenceMatcher(None, norm(c["text"]), norm(said)).ratio()
    first = heard[0]["s"] if heard else None
    report.append(
        {
            "cue": c["text"],
            "start": round(c["start"], 2),
            "end": round(c["end"], 2),
            "heard": said,
            "similarity": round(sim, 3),
            "onset_offset_s": round(first - c["start"], 2) if first is not None else None,
        }
    )
ok = sum(1 for r in report if r["similarity"] >= 0.8)
out = {"language": info.language, "lang_prob": round(info.language_probability, 3), "cues": len(report), "cues_ok_sim>=0.8": ok, "report": report}
print(json.dumps(out, ensure_ascii=False, indent=1))
Path(sys.argv[3] if len(sys.argv) > 3 else "/work/out/captions-verify.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
