#!/usr/bin/env bash
# QA otomatis video final: format, loudness/true peak, hitam, diam (frame penuh + area UI), kehalusan (duplikat/lompatan),
# sinkron audio vs mix master (korelasi silang), keterbacaan narasi (Whisper per kalimat pada audio MP4).
# Pemakaian (host): sudo tools/v90/qa_final.sh <video.mp4> <outdir>
set -euo pipefail
cd "$(dirname "$0")/../.."
V="$1"; O="$2"; mkdir -p "$O"; chown 1000:1000 "$O"
R="docker run --rm --user 1000:1000 --cpus=6 --memory=8g -v $PWD:/work -w /work -e HOME=/work/.home iotshield-film:tools"
$R bash -c "ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,nb_frames,pix_fmt,sample_rate,channels,bit_rate -show_entries format=duration,size,bit_rate -of json '$V' > '$O/probe.json'
ffmpeg -nostats -hide_banner -i '$V' -map 0:a -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,\$p' > '$O/ebur128.txt'
ffmpeg -nostats -hide_banner -i '$V' -vf 'scale=640:-2,blackdetect=d=0.05:pix_th=0.04' -an -f null - 2>&1 | grep -oE 'black_(start|duration):[0-9.]+' | paste - - > '$O/black.txt' || true
ffmpeg -nostats -hide_banner -i '$V' -vf 'scale=640:-2,freezedetect=n=0.002:d=0.6' -an -f null - 2>&1 | grep -oE 'freeze_(start|duration): ?[0-9.]+' | paste - - > '$O/freeze.txt' || true
ffmpeg -v error -y -i '$V' -map 0:a -ac 2 -ar 48000 -c:a pcm_s24le '$O/audio.wav'"
$R /opt/py/bin/python tools/v90/qa_motion.py "$V" "$O/motion.json" > "$O/motion.txt"
$R /opt/py/bin/python -c "
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
a,_=sf.read('$O/audio.wav'); a=a.mean(axis=1)
m,_=sf.read('public/assets/audio/v90/sentinel-mix.wav'); m=m.mean(axis=1)
res=[]
for t0,t1 in ((5,15),(40,50),(80,89)):
    seg=m[int(t0*48000):int(t1*48000)]
    c=fftconvolve(a, seg[::-1], mode='valid'); res.append(round(np.argmax(c)/48000-t0,4))
print('offset audio MP4 vs mix master (s):', res)
" > "$O/sync.txt"
$R bash -c "HF_HOME=/work/.home/hf HF_HUB_OFFLINE=1 /opt/py/bin/python tools/v90/audio/whisper_lines.py '$O/whisper-lines.json' '$O/audio.wav' 2>&1 | grep -v -i warn" > "$O/whisper.txt"
rm -f "$O/audio.wav"
echo "== $V"; cat "$O/ebur128.txt" | grep -E "I:|LRA:|Peak:"; echo "black:"; cat "$O/black.txt"; echo "freeze:"; cat "$O/freeze.txt"; cat "$O/motion.txt" | cut -c1-400; cat "$O/sync.txt"; cat "$O/whisper.txt"
