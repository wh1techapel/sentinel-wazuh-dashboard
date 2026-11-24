# SENTINEL films

Two finished films, made for the product website and the school exhibition (PSAJ, 17 November 2026).

| File | What it is |
|---|---|
| `SENTINEL-Commercial-92s-1080p60.mp4` | The SENTINEL commercial, 92 s, 1920×1080, 60 fps, H.264 + AAC. Same file the website plays |
| `SENTINEL-Commercial-92s.id.vtt`, `.en.vtt`, `.id.srt` | Subtitles: Indonesian and English (WebVTT), Indonesian (SRT) |
| `SENTINEL-Commercial-92s-poster.webp` | Poster frame |
| `SENTINEL-for-School-Teaser-39s-1080p60.mp4` | "SENTINEL for School — Coming Soon" teaser, 39 s, 1080p60, −16 LUFS. It starts on the last frame of the commercial and ends on its opening frame, so the two play as one seamless loop |
| `contact-sheet-*.jpg` | One frame every few seconds, for a quick look without playing |
| `source/` | Remotion project that renders both films (code, tools, storyboard, script, QA reports) |

Not in this repository because of GitHub's 100 MB file limit: the 2560×1440 60 fps masters of the commercial (with and
without burned-in subtitles) and `SENTINEL-Complete-Loop.mp4` (commercial + teaser, 131 s, for an exhibition screen).
The loop is the two films above played back to back.

## What the films follow

- Every dashboard shot is a real screen recording of SENTINEL (build `2e59b5f-13`) or SENTINEL for School
  (`academy-4249779`) running in a throwaway stack with demonstration data, labelled on screen as such. Student and
  teacher names are fictional.
- No people, faces, avatars or mascots.
- No claim that SENTINEL detects or blocks attacks; JAGAD is presented as rule-based, not as generative AI.
- Statistics shown on screen are checked against their sources in `source/FACT-CHECK-LEDGER.md`.
- No gradients or glow effects; the SENTINEL navy palette.

## Credits

- Voice-over: ElevenLabs voice "Roger", Indonesian script by the team.
- Music and sound effects: original, synthesised in code for these films (`source/tools/v90/audio/`).
- Animation: [Remotion](https://www.remotion.dev) 4.

## Rebuilding

`source/` contains the code but not the media it renders from (`public/`: voice-over, screen recordings, fonts),
which stayed on the production machine. With those assets in place:

```bash
cd source
npm ci
sudo tools/v90/render_final.sh <out>        # commercial, ~15–25 min, 2K60
sudo tools/school/render_teaser.sh <out>    # teaser, ~70 s
sudo tools/school/build_loop.sh             # complete loop
```

The PDFs cited in `source/FACT-CHECK-LEDGER.md` are not redistributed here; the ledger lists their sources.

Production notes: `source/PRODUCTION-STATUS.md`, `source/docs/school/README.md`, `source/QA-REPORT.md`.
