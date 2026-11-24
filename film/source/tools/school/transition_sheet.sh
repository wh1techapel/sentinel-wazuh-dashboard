#!/usr/bin/env bash
# Lembar QA transisi: frame sebelum / selama / sesudah setiap transisi, diambil dari VIDEO FINAL (bukan source).
# Pemakaian: sudo tools/school/transition_sheet.sh <video> <out.jpg> "<t1,t2,...>"
set -euo pipefail
cd "$(dirname "$0")/../.."
V="$1"; OUT="$2"; TS="$3"
TMP="$(dirname "$OUT")/.tsheet"; rm -rf "$TMP"; mkdir -p "$TMP"; chown 1000:1000 "$TMP"
i=0
for t in ${TS//,/ }; do
  tools/run.sh ffmpeg -v error -y -ss "$t" -i "$V" -frames:v 1 -vf "scale=480:270,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='$t':x=6:y=6:fontsize=16:fontcolor=yellow:box=1:boxcolor=black@0.6" "$TMP/$(printf %03d $i).png" 2>/dev/null \
  || tools/run.sh ffmpeg -v error -y -ss "$t" -i "$V" -frames:v 1 -vf "scale=480:270" "$TMP/$(printf %03d $i).png"
  i=$((i+1))
done
tools/run.sh ffmpeg -v error -y -framerate 1 -i "$TMP/%03d.png" -vf "tile=6x$(( (i+5)/6 )):padding=3:color=0x050b1a" -frames:v 1 -q:v 3 "$OUT"
rm -rf "$TMP"
