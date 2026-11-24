"""Waktu peristiwa visual SENTINEL 90 detik (detik film), diturunkan dari src/v90/vo-alignment.json dengan rumus yang
SAMA seperti kode adegan (src/v90/S1Data.tsx, S2Case.tsx, S3Noise.tsx, S4Reveal.tsx, AnimaticUI.tsx). Bila rumus di TSX
berubah, ubah juga di sini (lihat komentar per baris)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
A = json.loads((ROOT / "src/v90/vo-alignment.json").read_text())
VO_OFFSET = 0.8
TOTAL = 92.0
_W = {(w["line"], w["idx"]): w for w in A["words"]}


def ws(line, idx):
    return _W[(line, idx)]["s"] + VO_OFFSET


def we(line, idx):
    return _W[(line, idx)]["e"] + VO_OFFSET


LINES = [{"id": l["id"], "start": l["start"] + VO_OFFSET, "end": l["end"] + VO_OFFSET, "text": l["text"]} for l in A["lines"]]
WORDS = [{**w, "s": w["s"] + VO_OFFSET, "e": w["e"] + VO_OFFSET} for w in A["words"]]


# ── easing (= src/lib/motion.ts, cubic-bezier seperti CSS) ────────────────────
def bezier(x1, y1, x2, y2):
    def f(u):
        if u <= 0:
            return 0.0
        if u >= 1:
            return 1.0
        lo, hi = 0.0, 1.0
        for _ in range(60):
            m = (lo + hi) / 2
            x = 3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m * m * x2 + m ** 3
            if x < u:
                lo = m
            else:
                hi = m
        m = (lo + hi) / 2
        return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m * m * y2 + m ** 3
    return f


EASE = {"out": bezier(0.16, 1, 0.3, 1), "standard": bezier(0.45, 0, 0.55, 1), "glide": bezier(0.33, 0, 0.15, 1),
        "inQuick": bezier(0.7, 0, 0.84, 0), "breath": bezier(0.25, 0, 0.35, 1), "linear": lambda u: u}


def prog(t, a, b, ease="standard"):
    u = min(1.0, max(0.0, (t - a) / (b - a)))
    return EASE[ease](u)


# ── S01 (S1Data.tsx: S1T) ─────────────────────────────────────────────────────
E = {}
E["indo"] = ws("L01", 1)
E["bssn"] = ws("L01", 2)
E["ratusan"] = ws("L01", 4)
E["anomali"] = ws("L01", 6)
E["y23"] = ws("L01", 9)
E["y23e"] = we("L01", 13)
E["y24"] = ws("L01", 15)
E["y24e"] = we("L01", 19)
E["sepanjang"] = ws("L02", 0)
E["y25"] = ws("L02", 1)
E["jumlah"] = ws("L02", 6)
E["sekitar"] = ws("L02", 10)
E["lima"] = ws("L02", 11)
E["enam"] = ws("L02", 13)
E["miliar"] = ws("L02", 15)
E["anomali2"] = ws("L02", 16)
E["tidak"] = ws("L03", 0)
E["merupakan"] = ws("L03", 2)
E["serangan"] = ws("L03", 3)
E["namun"] = ws("L04", 0)
E["map_assemble"] = (0.22, 0.22 + 1.05 + 0.35 + 0.9)            # d0 = 0.22 + x/MW·1.05 + hash·0.35, durasi 0,9
E["scan"] = (E["bssn"] + 0.05, E["bssn"] + 1.35)                 # scanX
E["specks"] = (E["ratusan"] - 0.1, E["y23"] + 0.3)
E["count23"] = (E["y23"] + 0.04, E["y23e"] + 0.3)                 # tCount0/tCount1, easing out + kubik
E["count24"] = (E["y24"] + 0.04, E["y24e"] + 0.25)
E["tilt"] = (E["sepanjang"] - 0.12, E["sepanjang"] + 0.95)
E["count25"] = (E["y25"] + 0.42, E["enam"] + 0.22)                # COUNT25, linear + (1-(1-c)^2.2)
E["miliar_in"] = E["miliar"] - 0.02
E["callout"] = E["tidak"] - 0.05
# ── S02 (S2Case.tsx: S2T, DOLLY) ──────────────────────────────────────────────
E["dampak"] = ws("L04", 1)
E["kejahatan"] = ws("L04", 2)
E["nyata"] = we("L04", 6)
E["kasus"] = ws("L05", 0)
E["pembobolan"] = ws("L05", 1)
E["bank"] = ws("L05", 2)
E["jambiE"] = we("L05", 3)
E["pengingat"] = ws("L05", 7)
E["end5"] = we("L05", 7)
E["s1_exit"] = (E["namun"] - 0.12, E["namun"] + 0.2)
E["roll_out"] = (E["namun"], E["namun"] + 0.255)
E["rp_in"] = E["namun"] + 0.22
E["grid_appear"] = (E["namun"] + 0.25, E["dampak"] + 0.45)
E["grid_fill"] = (E["kejahatan"] - 0.05, E["nyata"] - 0.1)
E["flap"] = (E["kasus"], E["kasus"] + 0.012 * 24 + 0.09)
E["headline"] = E["pembobolan"] - 0.05
E["underline"] = (E["bank"] + 0.05, E["jambiE"] + 0.2)
E["dolly"] = (E["end5"] - 0.05, E["end5"] + 1.2)
# ── S03 (S3Noise.tsx: S3T) ────────────────────────────────────────────────────
E["ketika"] = ws("L06", 0)
E["bagaimana"] = ws("L06", 5)
E["menemukan"] = ws("L06", 8)
E["mencurigakan"] = ws("L06", 11)
E["tanpa"] = ws("L06", 15)
E["catatan"] = ws("L06", 17)
E["satuE"] = we("L06", 20)
E["stream_stop"] = E["mencurigakan"] + 0.85                       # T_STOP
E["marks"] = [E["mencurigakan"] - 0.3 + i * 0.07 for i in range(8)]
E["gather"] = (E["tanpa"] - 0.05, E["catatan"] + 0.25)
E["underline3"] = (E["satuE"] - 0.32, E["satuE"] + 0.02)
E["line_out"] = (E["satuE"] + 0.02, E["satuE"] + 0.5)
E["s3_end"] = E["satuE"] + 0.65
# ── S04 (S4Reveal.tsx) ────────────────────────────────────────────────────────
E["perkenalkan"] = ws("L07", 0)
E["sentinel"] = ws("L07", 1)
E["sentinelE"] = we("L07", 1)
E["logo_open"] = (E["sentinel"] - 0.12, E["sentinel"] + 0.5)
E["dashboard"] = ws("L08", 0)
E["yang"] = ws("L08", 3)
E["sweep"] = (E["yang"] - 0.14, E["yang"] + 0.56)
# ── S05–S09 (AnimaticUI.tsx MAP; jadwal klik take 9 mengikuti titik yang sama) ─
E["handoff"] = E["sweep"][1] + 0.02
E["click_masuk"] = ws("L09", 0) + 0.04
E["click_ip"] = ws("L11", 0) - 0.3
E["click_alerts"] = ws("L12", 0) - 0.05
E["click_jagad"] = ws("L13", 0) - 0.05
E["closing"] = ws("L14", 0) - 0.2
E["closing_line"] = ws("L15", 0) - 0.55
E["logo2"] = ws("L15", 0) - 0.02
E["logo2E"] = we("L15", 0)
E["tagline"] = ws("L16", 0) - 0.1
E["voice_end"] = LINES[-1]["end"]
ANIM_MAP = [(E["sweep"][0], 738.4), (E["handoff"], 760), (E["click_masuk"], 900), (E["click_ip"], 1200),
            (E["click_alerts"], 1488), (E["click_jagad"], 1710), (E["closing"], 1962), (E["closing_line"], 2106),
            (E["logo2"], 2128), (E["tagline"], 2162), (TOTAL, 2250)]


def old_to_new(f_old):
    """Frame film 75 detik → detik film baru (invers AnimaticUI.oldFrame)."""
    for (t0, f0), (t1, f1) in zip(ANIM_MAP, ANIM_MAP[1:]):
        if f0 <= f_old <= f1:
            return t0 + (f_old - f0) / (f1 - f0) * (t1 - t0)
    return None


def ui_events_take8():
    """Klik/penanda nyata take 8 dipetakan ke waktu film baru (SEMENTARA, animatic). Take 9 akan menggantinya."""
    mk = json.loads((ROOT / "src/generated/session-take.marks.json").read_text())
    off, cuts = mk["film_offset"], mk["cuts"]

    def film_at(c):
        rem = 0
        for k in cuts:
            if c < k["from_clip"]:
                return c + off - rem
            if c < k["to_clip"]:
                return None
            rem += k["to_clip"] - k["from_clip"]
        return c + off - rem

    ev = []
    for m in mk["mouse"]:
        if m[3] == "down":
            f = film_at(m[0])
            t = old_to_new(f) if f is not None else None
            if t is not None and t > E["handoff"]:
                ev.append(("click", round(t, 3)))
    marks = {x["k"]: x["frame"] for x in mk["marks"]}
    for k, name in (("login_success", "confirm"), ("alerts_page", "alerts"), ("jagad_answer", "jagad_answer"),
                    ("timeline_answer", "jagad_answer"), ("attackers_page", "page"), ("detail_open", "detail")):
        if k in marks:
            f = film_at(marks[k])
            t = old_to_new(f) if f is not None else None
            if t is not None:
                ev.append((name, round(t, 3)))
    return sorted(ev, key=lambda e: e[1])


if __name__ == "__main__":
    for k, v in E.items():
        print(f"{k:14} {v}")
    print(ui_events_take8())


def ui_events_take9():
    """Klik, ketukan keyboard, dan peristiwa halaman NYATA take 9 dalam detik film (src/v90/generated/take9.json)."""
    tk = json.loads((ROOT / "src/v90/generated/take9.json").read_text())
    ev = [("click" if k == "down" else "key", t) for t, k in tk["events_film"] if t is not None and t > E["handoff"] - 0.5]
    mk = {m["k"]: m["film"] for m in tk["marks"] if m.get("film") is not None}
    for k, name in (("login_success", "confirm"), ("attackers_page", "page"), ("alerts_page", "alerts"), ("detail_open", "detail"),
                    ("jagad_answer", "jagad_answer"), ("reko_answer", "jagad_answer")):
        if k in mk:
            ev.append((name, mk[k]))
    return sorted(ev, key=lambda e: e[1])
