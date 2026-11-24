#!/usr/bin/env bash
# Bangun SENTINEL-Complete-Loop.mp4 (131,0 s, 1080p60) = pembuka iklan pertama yang ditambal (60 frame, V90-LoopIn 2K)
# + master asli iklan pertama mulai frame 60 (2K) + teaser final, digabung di ruang YUV (tanpa konversi RGB → warna kedua
# bagian identik), satu kali encode x264 + audio loop terukur (tools/school/audio/assemble_loop.py).
# Pemakaian: sudo tools/school/build_loop.sh            (butuh teaser final + out/school/loop/loop-mix.wav)
#            REPATCH=1 sudo tools/school/build_loop.sh  (render ulang tambalan V90-LoopIn dulu, ±20 s)
set -euo pipefail
cd "$(dirname "$0")/../.."
install -d -o 1000 -g 1000 out/school/loop
if [ "${REPATCH:-0}" = 1 ] || [ ! -s out/school/loop/v90-loopin-2k.mp4 ]; then
  FILM_MEM=9g tools/run.sh npx remotion render V90-LoopIn out/school/loop/v90-loopin-2k.mp4 --scale=1.3333333333333333 \
    --image-format=png --codec=h264 --crf=14 --x264-preset=slow --pixel-format=yuv420p --color-space=bt709 --muted --concurrency=4
fi
tools/run.sh ffmpeg -v error -y \
  -i out/school/loop/v90-loopin-2k.mp4 -i out/v90/final/SENTINEL-90s-2K60-master.mp4 -i out/school/final/SENTINEL-for-School-Teaser.mp4 \
  -i out/school/loop/loop-mix.wav \
  -filter_complex "[0:v]scale=1920:1080:flags=lanczos:in_range=tv:out_range=tv,setsar=1,format=yuv420p[a];[1:v]trim=start_frame=60,setpts=PTS-STARTPTS,scale=1920:1080:flags=lanczos:in_range=tv:out_range=tv,setsar=1,format=yuv420p[b];[2:v]setsar=1,format=yuv420p[c];[a][b][c]concat=n=3:v=1:a=0[v]" \
  -map "[v]" -map 3:a -c:v libx264 -preset slow -crf 14 -profile:v high -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -r 60 \
  -c:a aac -b:a 320k -ar 48000 -movflags +faststart -shortest out/school/final/SENTINEL-Complete-Loop.mp4
echo "selesai: out/school/final/SENTINEL-Complete-Loop.mp4"
