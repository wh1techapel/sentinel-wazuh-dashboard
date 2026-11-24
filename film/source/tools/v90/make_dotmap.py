"""Titik matriks siluet Indonesia dari src/generated/map-indonesia.json (Natural Earth 1:10m, domain publik).
Keluaran: src/v90/generated/indonesia-dots.json  — titik pada grid PITCH px (dunia peta 2400×1000) yang jatuh di daratan."""
import json, re
m = json.load(open("src/generated/map-indonesia.json"))
polys = []
for sub in re.findall(r"M[^MZ]*Z?", m["indonesia"]):
    pts = [tuple(map(float, p.split(","))) for p in re.findall(r"-?\d+\.?\d*,-?\d+\.?\d*", sub)]
    if len(pts) >= 3:
        polys.append(pts)
def inside(x, y, poly):
    c = False; n = len(poly); j = n - 1
    for i in range(n):
        xi, yi = poly[i]; xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            c = not c
        j = i
    return c
bbs = [(min(p[0] for p in P), min(p[1] for p in P), max(p[0] for p in P), max(p[1] for p in P), P) for P in polys]
PITCH = 11.0
dots = []
y = PITCH / 2
while y < m["height"]:
    x = PITCH / 2
    while x < m["width"]:
        for (x0, y0, x1, y1, P) in bbs:
            if x0 <= x <= x1 and y0 <= y <= y1 and inside(x, y, P):
                dots.append([round(x, 1), round(y, 1)]); break
        x += PITCH
    y += PITCH
xs = [d[0] for d in dots]; ys = [d[1] for d in dots]
out = {"source": "Natural Earth 1:10m via world-atlas 2.0.2 (src/generated/map-indonesia.json)", "pitch": PITCH,
       "bbox": [min(xs), min(ys), max(xs), max(ys)], "dots": dots}
json.dump(out, open("src/v90/generated/indonesia-dots.json", "w"))
print(len(polys), "polygons", len(dots), "dots", out["bbox"])
