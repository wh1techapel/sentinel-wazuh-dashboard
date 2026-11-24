#!/usr/bin/env bash
# Animatic penuh 30 fps dalam dua bagian (bagian akhir memutar 4 klip 3200×1800 sekaligus → konkurensi 1), lalu digabung.
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="$1"; TMP="out/v90/previews/.anim-parts"; install -d -o 1000 -g 1000 "$TMP"
FILM_MEM=8g CONC=3 tools/v90/render.sh V90-Animatic "$TMP/a.mp4" 0-2549 0.5
FILM_MEM=8g CONC=1 tools/v90/render.sh V90-Animatic "$TMP/b.mp4" 2550-2759 0.5
printf "file 'a.mp4'\nfile 'b.mp4'\n" > "$TMP/list.txt"
tools/run.sh ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -c copy -movflags +faststart "$OUT"
