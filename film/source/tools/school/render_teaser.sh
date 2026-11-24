#!/usr/bin/env bash
# Render final teaser SENTINEL for School: 1920×1080, 60 fps, H.264 High (CRF 14, preset slow), frame PNG (tanpa JPEG
# antara), BT.709; audio = mix terukur public/assets/audio/school/school-mix.wav di-mux langsung (AAC 320 kb/s, 48 kHz).
# Pemakaian: sudo tools/school/render_teaser.sh <out.mp4> [CompId] [frames a-b] [scale]
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="$1"; COMP="${2:-School}"; FR="${3:-}"; SC="${4:-1}"
TMP="out/school/final/.parts-$(basename "$OUT" .mp4)"
install -d -o 1000 -g 1000 "$TMP"
ARGS=(npx remotion render "$COMP" "$TMP/v.mp4" --image-format=png --codec=h264 --crf=14 --x264-preset=slow --pixel-format=yuv420p --color-space=bt709 --muted --scale="$SC" --concurrency="${CONC:-6}" --props='{"audio":"none"}')
[ -n "$FR" ] && ARGS+=(--frames="$FR")
FILM_MEM="${FILM_MEM:-8g}" tools/run.sh "${ARGS[@]}"
if [ "${NOAUDIO:-0}" = 1 ]; then
  mv "$TMP/v.mp4" "$OUT"
else
  tools/run.sh ffmpeg -v error -y -i "$TMP/v.mp4" -i public/assets/audio/school/school-mix.wav -map 0:v:0 -map 1:a:0 \
    -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
fi
rm -rf "$TMP"
echo "selesai: $OUT"
