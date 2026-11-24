#!/usr/bin/env bash
# QA preview (CP-R05): spesifikasi, segmen hitam, frame beku, versi 50%, dan lembar kontak frame demi frame.
# Pemakaian (di toolbox): tools/qa_preview.sh <video.mp4> <film_frame_awal> <frame_film,frame_film,...> <outdir>
# Frame lembar kontak ditulis dalam nomor frame FILM; skrip mengubahnya ke nomor frame klip.
set -uo pipefail
f="$1"; start="$2"; frames="$3"; out="$4"
mkdir -p "$out"
base=$(basename "$f" .mp4)
{
  echo "== $base"
  ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,nb_read_frames -of default=nw=1 "$f"
  ffprobe -v error -show_entries format=duration -of default=nw=1 "$f"
  echo "== segmen hitam (>=0,1 s, pix_th 0,04)"
  ffmpeg -v info -i "$f" -vf "blackdetect=d=0.1:pix_th=0.04" -an -f null - 2>&1 | grep -o "black_start.*" || echo "tidak ada"
  echo "== frame beku (>=1,0 s)"
  ffmpeg -v info -i "$f" -vf "freezedetect=n=0.0006:d=1.0" -an -f null - 2>&1 | grep -o "freeze_[a-z]*: [0-9.]*" || echo "tidak ada"
} | tee "$out/$base.qa.txt"
# versi kecepatan 50% (tanpa audio) untuk memeriksa kehalusan gerak
ffmpeg -v error -y -i "$f" -vf "setpts=2.0*PTS" -an -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p "$out/${base}-50pct.mp4"
# lembar kontak
sel=$(echo "$frames" | tr ',' '\n' | awk -v s="$start" '{printf "eq(n\\,%d)+", $1 - s}' | sed 's/+$//')
n=$(echo "$frames" | tr ',' '\n' | wc -l)
cols=4; rows=$(( (n + cols - 1) / cols ))
ffmpeg -v error -y -i "$f" -vf "drawtext=text='f%{eif\\:n+${start}\\:d}':x=24:y=24:fontsize=64:fontcolor=yellow:box=1:boxcolor=black@0.6,select='$sel',scale=640:-1,tile=${cols}x${rows}" -frames:v 1 -fps_mode vfr "$out/${base}-sheet.jpg"
echo "lembar kontak: $out/${base}-sheet.jpg"
