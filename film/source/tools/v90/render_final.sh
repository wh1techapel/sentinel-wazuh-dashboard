#!/usr/bin/env bash
# Render master SENTINEL 90 detik: 2560×1440, 60 fps, H.264 High (CRF 14, preset slow), frame PNG (tanpa JPEG antara),
# tiga bagian dengan konkurensi sesuai beban (UI 4K & 4 jendela video), digabung tanpa encode ulang, lalu audio = mix master
# (public/assets/audio/v90/sentinel-mix.wav) di-mux langsung (AAC 320 kb/s) agar sama persis dengan mix yang diukur.
# Pemakaian: sudo tools/v90/render_final.sh <out.mp4> [propsJSON]
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT="$1"; PROPS="${2:-}"
TMP="out/v90/final/.parts-$(basename "$OUT" .mp4)"
install -d -o 1000 -g 1000 "$TMP"
COMMON=(--scale=1.3333333333333333 --image-format=png --codec=h264 --crf=14 --x264-preset=slow --pixel-format=yuv420p --color-space=bt709 --muted --offthreadvideo-video-threads=2)
[ -n "$PROPS" ] && COMMON+=(--props="$PROPS")
part() { # nama frames konkurensi cache
  FILM_MEM=9g tools/run.sh npx remotion render V90 "$TMP/$1.mp4" --frames="$2" --concurrency="$3" --offthreadvideo-cache-size-in-bytes="$4" "${COMMON[@]}"
}
part a 0-2369 6 400000000
part b 2370-4909 3 1200000000
part c 4910-5519 2 1500000000
printf "file 'a.mp4'\nfile 'b.mp4'\nfile 'c.mp4'\n" > "$TMP/list.txt"
tools/run.sh ffmpeg -v error -y -f concat -safe 0 -i "$TMP/list.txt" -i public/assets/audio/v90/sentinel-mix.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
rm -rf "$TMP"
echo "selesai: $OUT"
