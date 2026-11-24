"""Ekspor subtitle yang DIRENDER (logika sama dengan src/components/Captions.tsx) ke SRT.

  python3 tools/make_srt.py out/checkpoints/CPR05/subtitles-guide.srt
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "TIMELINE.json").read_text())
GUIDE = json.loads((ROOT / "src/generated/vo-guide.json").read_text())
cues = []
for n in TL["narration"]:
    if n["id"].startswith("N11"):
        continue
    g = GUIDE.get(n["id"]) or GUIDE.get(n["id"].rstrip("ab"))
    speech = g["speech"] * 30 * 1.06 if g else n["end"] - n["start"]
    start = n["start"]
    end = min(n["end"] + 18, round(start + speech + 14))
    cues.append((start, end, n["text"]))


def tc(f):
    ms = round(f / 30 * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


out = "\n".join(f"{i}\n{tc(a)} --> {tc(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues, 1))
Path(sys.argv[1]).write_text(out, encoding="utf-8")
print(f"{len(cues)} cue → {sys.argv[1]}")
