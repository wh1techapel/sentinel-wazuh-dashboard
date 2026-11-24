"""Bangun docs/v90/audio/MUSIC-CUE-SHEET.md dari cue-log.json + mix-report.json (bagian tabel) dan teks pengantar."""
import json
from pathlib import Path
D = Path("docs/v90/audio")
cues = json.loads((D / "cue-log.json").read_text())
rep = json.loads((D / "mix-report.json").read_text())
SCN = [(0, "S01"), (18.45, "S02"), (25.37, "S03"), (35.21, "S04"), (38.92, "S05"), (53.87, "S06"), (63.44, "S07"), (72.66, "S08"), (81.75, "S09")]
def scene(t):
    s = "S01"
    for a, n in SCN:
        if t >= a: s = n
    return s
fmt = lambda t: f"{int(t // 60):02d}:{t % 60:05.2f}"
head = (D / "MUSIC-CUE-SHEET.head.md").read_text()
rows = ["| # | Bus | Mulai | Selesai | Adegan | Isyarat | Kategori/catatan |", "|---:|---|---|---|---|---|---|"]
for i, c in enumerate(cues, 1):
    rows.append(f"| {i} | {'Musik' if c['bus'] == 'music' else 'SFX'} | {fmt(c['t0'])} | {fmt(c['t1']) if c['t1'] else '—'} | {scene(c['t0'])} | {c['cue']} | {c['note'] or ''} |")
duck = " · ".join(f"{k} {v:+.1f}" for k, v in rep["duck_db"].items())
tail = f"""

## Ducking hasil solver (dB, pita vokal; musik di jeda = 0 dB)

{duck}

Target jarak pita vokal (300–4000 Hz) musik+SFX di bawah VO: 15 dB; L07 18 dB; L15–L16 20 dB (ruang nama merek dan tagline).
"""
(D / "MUSIC-CUE-SHEET.md").write_text(head + "\n".join(rows) + tail)
print("rows", len(cues))
