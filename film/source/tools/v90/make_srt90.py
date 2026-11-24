"""SRT Bahasa Indonesia untuk film 90 detik — aturan SAMA dengan src/v90/Captions90.tsx (maks 84 karakter, pecah di tanda
baca lalu di batas kata paling seimbang, bilangan sebagai angka, L15–L16 tanpa subtitle karena tampil sebagai logo/tagline).
  python3 tools/v90/make_srt90.py <out.srt>"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
A = json.loads((ROOT / "src/v90/vo-alignment.json").read_text())
OFF, MAX = 0.8, 84
W = [dict(w, s=w["s"] + OFF, e=w["e"] + OFF) for w in A["words"]]
NUMS = [("dua ribu dua puluh tiga", "2023"), ("dua ribu dua puluh empat", "2024"), ("dua ribu dua puluh lima", "2025"), ("lima koma enam belas miliar", "5,16 miliar")]
NUMW = set("dua ribu puluh tiga empat lima koma enam belas".split()); PREV = set("dua ribu puluh lima koma enam".split())
def fmt(ws):
    s = " ".join(w["display"] for w in ws)
    for a, b in NUMS:
        s = s.replace(a, b)
    return s
def split(ws):
    if len(fmt(ws)) <= MAX or len(ws) < 2:
        return [ws]
    best, bs = 1, 1e9
    for i in range(1, len(ws)):
        sc = abs(len(fmt(ws[:i])) - len(fmt(ws[i:]))) + (1000 if ws[i]["display"] in NUMW and ws[i - 1]["display"] in PREV else 0)
        if sc < bs:
            bs, best = sc, i
    return split(ws[:best]) + split(ws[best:])
cues = []
for lid in dict.fromkeys(w["line"] for w in W):
    if lid in ("L15", "L16"):
        continue
    ws = [w for w in W if w["line"] == lid]
    parts, cur = [], []
    for w in ws:
        cur.append(w)
        if re.search(r"[,.?]$", w["display"]):
            parts.append(cur); cur = []
    if cur:
        parts.append(cur)
    merged = []
    for p in parts:
        if merged and len(fmt(merged[-1] + p)) <= MAX:
            merged[-1] = merged[-1] + p
        else:
            merged.append(p)
    for m in [x for mm in merged for x in split(mm)]:
        cues.append([m[0]["s"] - 0.08, m[-1]["e"] + 0.3, fmt(m)])
for i in range(len(cues) - 1):
    if cues[i + 1][0] - cues[i][1] < 0.35:
        cues[i][1] = cues[i + 1][0] - 0.001
ts = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round((t % 1) * 1000)) % 1000:03d}"
out = "\n".join(f"{i}\n{ts(a)} --> {ts(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues, 1))
Path(sys.argv[1]).write_text(out, encoding="utf-8")
print(len(cues), "cue →", sys.argv[1])
