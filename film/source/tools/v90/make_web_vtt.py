"""Subtitle WebVTT untuk website (bahasa Indonesia + terjemahan Inggris) dari SRT final.

  python3 tools/v90/make_web_vtt.py <out_dir>

Timing diambil apa adanya dari out/v90/final/SENTINEL-90s.id.srt (waktu kata nyata). Terjemahan Inggris
satu-banding-satu per cue (22 cue); L15–L16 ("SENTINEL." / tagline) tidak disubtitle karena tampil di layar.
Media web lain (dibuat dengan ffmpeg di toolbox, lihat SESSION-HANDOFF.md):
  sentinel-film-v1-1080p.mp4  = master 2K60 → 1920×1080 60 fps, x264 slow CRF 21 maxrate 8M, audio sentinel-mix.wav AAC 192k
  sentinel-film-v1-poster.webp = frame 47,2 s master → 1920×1080 WebP q82
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRT = ROOT / "out/v90/final/SENTINEL-90s.id.srt"

EN = [
    "In Indonesia, BSSN recorded hundreds of millions of traffic anomalies in 2023 and 2024.",
    "Throughout 2025, the number observed reached about 5.16 billion anomalies.",
    "Not all of them are cyberattacks.",
    "But the impact of cybercrime can be very real.",
    "The Bank Jambi account breach is one reminder.",
    "As network activity keeps flowing,",
    "how can we spot what looks suspicious more quickly,",
    "without checking every record one by one?",
    "Introducing SENTINEL.",
    "A security monitoring dashboard that helps present",
    "information in one clearer view.",
    "After you sign in, the Overview page shows a summary of activity and system status.",
    "From here, you can decide which parts need a closer look.",
    "When something unusual happens, SENTINEL helps you trace the available records,",
    "check the details, and understand the context worth reviewing.",
    "Through Security Alerts,",
    "alerts and supporting information are shown in a more structured way,",
    "so reviews can be more focused.",
    "JAGAD AI adds an overview of conditions",
    "based on programmed checks,",
    "to help you decide the next step of your analysis.",
    "Because security should be easier to understand, not overwhelming.",
]


def cues(text: str):
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = block.strip().splitlines()
        start, end = (t.strip().replace(",", ".") for t in lines[1].split("-->"))
        yield start, end, " ".join(l.strip() for l in lines[2:])


def main(out: Path) -> None:
    items = list(cues(SRT.read_text(encoding="utf-8")))
    assert len(items) == len(EN), (len(items), len(EN))
    out.mkdir(parents=True, exist_ok=True)
    for lang, texts in (("id", [c[2] for c in items]), ("en", EN)):
        body = ["WEBVTT", ""]
        for i, ((start, end, _), text) in enumerate(zip(items, texts), 1):
            body += [str(i), f"{start} --> {end}", text, ""]
        (out / f"sentinel-film-v1.{lang}.vtt").write_text("\n".join(body), encoding="utf-8")
        print(out / f"sentinel-film-v1.{lang}.vtt", len(texts), "cue")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
