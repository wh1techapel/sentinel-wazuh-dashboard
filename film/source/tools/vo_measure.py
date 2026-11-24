"""CP-03: ukur durasi narasi dengan guide TTS (bukan suara final).

Membaca narasi dari TIMELINE.json, mensintesis tiap baris dengan edge-tts, lalu mencatat durasi ucapan,
suku kata, waktu per kata, dan apakah baris muat di jendelanya.

  sudo tools/run.sh python tools/vo_measure.py [rate] [voice]     contoh: sudo tools/run.sh python tools/vo_measure.py -4%

Keluaran: out/checkpoints/CP03-vo-timing/<id>.mp3 + <id>.json + summary.json
"""
import asyncio
import json
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TL = json.loads((ROOT / "TIMELINE.json").read_text())
OUT = ROOT / "out/checkpoints/CP03-vo-timing"
SR = 48000
FPS = TL["meta"]["fps"]
RATE = sys.argv[1] if len(sys.argv) > 1 else "-4%"
VOICE = sys.argv[2] if len(sys.argv) > 2 else "id-ID-ArdiNeural"

# Ejaan lisan untuk guide TTS. Teks subtitle tetap memakai ejaan aslinya.
SPOKEN = [
    ("SENTINEL", "Sentinel"),
    ("JAGAD AI", "Jagad ei ai"),
    ("Security alerts", "Sekyuriti alerts"),
    ("Dashboard", "Dasbor"),
    ("dashboard", "dasbor"),
]


def spoken(text: str) -> str:
    for a, b in SPOKEN:
        text = text.replace(a, b)
    return text


def syllables(s: str) -> int:
    s = s.lower()
    for d in ("ai", "au", "oi", "ei"):
        s = s.replace(d, "a")
    n, prev = 0, False
    for ch in s:
        v = ch in "aiueo"
        if v and not prev:
            n += 1
        prev = v
    return n


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def speech_bounds(x: np.ndarray, thresh_db: float = -45.0) -> tuple[float, float]:
    win = int(SR * 0.01)
    n = len(x) // win
    rms = np.sqrt(np.mean(x[: n * win].reshape(n, win) ** 2, axis=1) + 1e-12)
    idx = np.where(20 * np.log10(rms) > thresh_db)[0]
    if len(idx) == 0:
        return 0.0, 0.0
    return idx[0] * win / SR, (idx[-1] + 1) * win / SR


async def synth(text: str, mp3: Path) -> list[dict]:
    import edge_tts

    words = []
    com = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    with mp3.open("wb") as fh:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7, "w": chunk["text"]})
    return words


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    for line in TL["narration"]:
        say = line.get("tts") or spoken(line["text"])
        mp3 = OUT / f"{line['id']}.mp3"
        for attempt in range(6):
            try:
                words = asyncio.run(synth(say, mp3))
                break
            except Exception as e:  # noqa: BLE001  (429 dari layanan: tunggu lalu ulangi)
                print("retry", line["id"], e, flush=True)
                time.sleep(4 * (attempt + 1))
        else:
            raise SystemExit(f"gagal: {line['id']}")
        a, b = speech_bounds(decode(mp3))
        window = (line["end"] - line["start"]) / FPS
        row = {
            "id": line["id"], "text": line["text"], "spoken": say, "rate": RATE, "voice": VOICE,
            "syllables": syllables(say), "speech_s": round(float(b - a), 2), "lead_s": round(float(a), 3),
            "window_s": round(window, 2), "fits": bool((b - a) <= window),
            "syl_per_s": round(float(syllables(say) / max(b - a, 1e-6)), 2),
            "words": [{**w, "t": round(w["t"] - a, 3)} for w in words],
        }
        (OUT / f"{line['id']}.json").write_text(json.dumps(row, ensure_ascii=False, indent=1))
        rows.append(row)
        print(f"{row['id']}  {row['speech_s']:5.2f}s / jendela {row['window_s']:5.2f}s  {'OK ' if row['fits'] else 'LEBIH'}  "
              f"{row['syl_per_s']:.2f} suku/s  {line['text']}", flush=True)
        time.sleep(1.2)
    total = sum(r["speech_s"] for r in rows)
    summary = {"rate": RATE, "voice": VOICE, "total_speech_s": round(total, 2), "lines": rows}
    (OUT / f"summary{RATE.replace('%', 'pct')}.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1))
    print(f"total ucapan {total:.1f} s dari 75 s")


if __name__ == "__main__":
    main()
