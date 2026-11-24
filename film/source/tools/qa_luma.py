"""QA luminans (CAMERA-CHOREOGRAPHY §5 uji 4): rata-rata luma per frame dan lompatan antar-frame.

  sudo tools/run.sh python tools/qa_luma.py <video.mp4> [ambang_persen=8]

Lompatan dihitung relatif terhadap skala penuh (0–255), jadi 8% = 20,4 tingkat luma. Hening yang disengaja
(f565–590, garis cahaya di layar gelap) tetap dicetak supaya bisa diperiksa, tetapi diberi tanda.
Juga mencetak frame nyaris hitam (luma rata-rata < 6) di luar f565–600 dan f2134–2146.
"""
import re
import subprocess
import sys

f = sys.argv[1]
thr = float(sys.argv[2]) if len(sys.argv) > 2 else 8.0
out = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", f, "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-an", "-f", "null", "-"],
    capture_output=True, text=True, check=True,
).stdout
vals = [float(x) for x in re.findall(r"YAVG=([\d.]+)", out)]
print(f"{len(vals)} frame, luma rata-rata min {min(vals):.1f} maks {max(vals):.1f}")
intended = lambda n: 565 <= n <= 600 or 2130 <= n <= 2150  # noqa: E731
jumps = [(i, vals[i] - vals[i - 1]) for i in range(1, len(vals)) if abs(vals[i] - vals[i - 1]) / 255 * 100 > thr]
print(f"lompatan > {thr}%: {len(jumps)}")
for i, d in jumps:
    print(f"  f{i}: {d:+.1f} ({abs(d) / 255 * 100:.1f}%)" + ("  [disengaja]" if intended(i) else ""))
dark = [i for i, v in enumerate(vals) if v < 6 and not intended(i)]
print(f"frame nyaris hitam di luar hening disengaja: {len(dark)}" + (f" (f{dark[0]}–f{dark[-1]})" if dark else ""))
