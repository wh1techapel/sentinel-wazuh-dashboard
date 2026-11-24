#!/usr/bin/env bash
# QA video: frame/durasi, segmen hitam, frame beku, loudness, lembar kontak.
# Pemakaian (di toolbox): tools/qa_video.sh <video.mp4> <frame,frame,...> <sheet.jpg>
set -uo pipefail
f="$1"
frames="${2:-}"
sheet="${3:-}"
echo "== stream"
ffprobe -v error -count_frames -select_streams v:0 \
  -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,nb_read_frames -of default=nw=1 "$f"
ffprobe -v error -show_entries format=duration -of default=nw=1 "$f"
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels -of default=nw=1 "$f" || true
echo "== segmen hitam (>0,1 s)"
ffmpeg -v info -i "$f" -vf "blackdetect=d=0.1:pix_th=0.04" -an -f null - 2>&1 | grep -o "black_start.*" || echo "tidak ada"
echo "== frame beku (>1,0 s)"
ffmpeg -v info -i "$f" -vf "freezedetect=n=0.0006:d=1.0" -an -f null - 2>&1 | grep -o "freeze_[a-z]*: [0-9.]*" || echo "tidak ada"
echo "== loudness"
ffmpeg -v info -i "$f" -vn -af "ebur128=peak=true" -f null - 2>&1 | grep -E "I:|LRA:|Peak:" | tail -3 || echo "tanpa audio"
if [ -n "$frames" ] && [ -n "$sheet" ]; then
  sel=$(echo "$frames" | tr ',' '\n' | awk '{printf "eq(n\\,%s)+", $1}' | sed 's/+$//')
  n=$(echo "$frames" | tr ',' '\n' | wc -l)
  cols=4
  rows=$(( (n + cols - 1) / cols ))
  ffmpeg -v error -y -i "$f" -vf "select='$sel',scale=640:-1,drawtext=text='%{n}':x=8:y=8:fontsize=20:fontcolor=yellow:box=1:boxcolor=black@0.6,tile=${cols}x${rows}" -frames:v 1 -fps_mode vfr "$sheet"
  echo "lembar kontak: $sheet"
fi
