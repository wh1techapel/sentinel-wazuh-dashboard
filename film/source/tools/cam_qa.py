"""QA kamera (CAMERA-CHOREOGRAPHY §5): laju zoom (ln s per detik) dan kecepatan pan (px/frame di layar) per frame
untuk kamera UI (UI_CAM di src/scenes/UIStage.tsx) dan kamera aliran S02 (streamCam di ActivityStream.tsx).

Mereplikasi spline Hermite monoton di src/lib/motion.ts. Keyframe dibaca dari source (regex), nilai simbolik
(FILM_CUT, F_RISK, F_ANS, F_TL) dihitung dari src/generated/session-take.marks.json.

  python3 tools/cam_qa.py
"""
import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
take = json.loads((ROOT / "src/generated/session-take.marks.json").read_text())
off = 760 - take["handoff_clip"]
cuts = take["cuts"]


def film_at(clip):
    rem = 0
    for c in cuts:
        if clip < c["from_clip"]:
            return clip + off - rem
        if clip < c["to_clip"]:
            return float("nan")
        rem += c["to_clip"] - c["from_clip"]
    return clip + off - rem


marks = {m["k"]: m["frame"] for m in take["marks"]}
SYM = {
    "FILM_CUT": cuts[-1]["film"],
    "F_RISK": film_at(marks["click_risk"]),
    "F_ANS": film_at(marks["jagad_answer"]),
    "F_TL": film_at(marks["click_timeline"]),
}


def spline(f, keys):
    n = len(keys)
    if f <= keys[0][0]:
        return keys[0][1]
    if f >= keys[-1][0]:
        return keys[-1][1]
    d = [(keys[i + 1][1] - keys[i][1]) / (keys[i + 1][0] - keys[i][0]) for i in range(n - 1)]
    m = [0.0] * n
    for i in range(1, n - 1):
        if keys[i][2] is True or d[i - 1] * d[i] <= 0:
            m[i] = 0
        else:
            h0 = keys[i][0] - keys[i - 1][0]
            h1 = keys[i + 1][0] - keys[i][0]
            w0, w1 = 2 * h1 + h0, h1 + 2 * h0
            m[i] = (w0 + w1) / (w0 / d[i - 1] + w1 / d[i])
    m[0] = d[0] if keys[0][2] is False else 0
    m[-1] = d[-2] if keys[-1][2] is False else 0
    i = 0
    while i < n - 2 and f > keys[i + 1][0]:
        i += 1
    f0, v0 = keys[i][0], keys[i][1]
    f1, v1 = keys[i + 1][0], keys[i + 1][1]
    h = f1 - f0
    t = (f - f0) / h
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * v0 + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * v1 + (t3 - t2) * h * m[i + 1]


def parse_ui_cam():
    src = (ROOT / "src/scenes/UIStage.tsx").read_text()
    block = src[src.index("export const UI_CAM"):]
    block = block[: block.index("];")]
    keys = []
    for mm in re.finditer(r"\{ f: ([^,]+), x: ([\d.]+), y: ([\d.]+), s: ([\d.]+)(?:, stop: (true|false))? \}", block):
        expr = mm.group(1)
        for k, v in SYM.items():
            expr = expr.replace(k, str(v))
        f = eval(expr)  # noqa: S307 (ekspresi angka sederhana dari source sendiri)
        stop = None if mm.group(5) is None else mm.group(5) == "true"
        keys.append((f, float(mm.group(2)), float(mm.group(3)), float(mm.group(4)), stop))
    return keys


def clamp(x, y, s):
    hw, hh = 960 / s, 540 / s
    return min(1920 - hw, max(hw, x)), min(1080 - hh, max(hh, y))


def report(name, f0, f1, cam):
    rows = []
    prev = cam(f0)
    for f in range(f0 + 1, f1 + 1):
        cur = cam(f)
        zoom = abs(math.log(cur[2]) - math.log(prev[2])) * 30
        pan = math.hypot((cur[0] - prev[0]) * cur[2], (cur[1] - prev[1]) * cur[2])
        rows.append((f, pan, zoom))
        prev = cur
    worst_pan = max(rows, key=lambda r: r[1])
    worst_zoom = max(rows, key=lambda r: r[2])
    over9 = [r for r in rows if r[1] > 9]
    print(f"{name}: pan maks {worst_pan[1]:.1f} px/frame @f{worst_pan[0]}, zoom maks {worst_zoom[2]:.2f} ln/s @f{worst_zoom[0]}; "
          f"frame dengan pan > 9 px: {len(over9)}" + (f" (f{over9[0][0]}–f{over9[-1][0]})" if over9 else ""))
    return rows


keys = parse_ui_cam()
K = lambda i: [(k[0], k[i], k[4]) for k in keys]  # noqa: E731


def ui_cam(f):
    s = math.exp(spline(f, [(a, math.log(b), c) for a, b, c in K(3)]))
    x, y = spline(f, K(1)), spline(f, K(2))
    x, y = clamp(x, y, s)
    return x, y, s


rows = report("Kamera UI f735–1962", 735, 1962, ui_cam)
# ringkasan per segmen di sekitar transisi
for a, b, label in ((880, 960, "L login→Overview"), (1160, 1250, "E Overview→Penyerang"), (1430, 1550, "F →Security alerts"), (1680, 1760, "G →JAGAD")):
    seg = [r for r in rows if a <= r[0] <= b]
    print(f"  {label:<24} pan maks {max(r[1] for r in seg):5.1f} px/frame, zoom maks {max(r[2] for r in seg):.2f} ln/s")

LH = 18


def stream_cam(f):
    ks = [(300, math.log(1.0), None), (340, math.log(1.08), None), (380, math.log(1.31), None), (450, math.log(1.7), None), (520, math.log(1.93), None), (560, math.log(2.05), True)]
    s = math.exp(spline(f, ks))
    y = spline(f, [(300, 540, None), (450, 545, None), (560, 540 + LH * 0.75, True)])
    return 960, y, s


report("Kamera aliran S02 f300–560", 300, 560, stream_cam)
