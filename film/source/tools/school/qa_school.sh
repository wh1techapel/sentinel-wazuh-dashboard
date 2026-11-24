#!/usr/bin/env bash
# QA otomatis video teaser/loop: format, loudness + true peak, clipping, hitam, beku, kehalusan gerak (duplikat/lompatan),
# sinkron audio MP4 vs mix acuan (korelasi silang), keterbacaan narasi (faster-whisper small pada audio MP4).
# Pemakaian (host): sudo tools/school/qa_school.sh <video.mp4> <outdir> [mix-acuan.wav] [titik-sinkron "t0,t1;t0,t1"]
set -euo pipefail
cd "$(dirname "$0")/../.."
V="$1"; O="$2"; REF="${3:-public/assets/audio/school/school-mix.wav}"; SYNC="${4:-5,12;20,28;30,36}"
mkdir -p "$O"; chown 1000:1000 "$O"
R="docker run --rm --user 1000:1000 --cpus=6 --memory=8g -v $PWD:/work -w /work -e HOME=/work/.home iotshield-film:tools"
$R bash -c "ffprobe -v error -show_entries stream=codec_name,profile,width,height,r_frame_rate,avg_frame_rate,nb_frames,pix_fmt,color_space,color_range,sample_rate,channels,bit_rate -show_entries format=duration,size,bit_rate -of json '$V' > '$O/probe.json'
ffmpeg -nostats -hide_banner -i '$V' -map 0:a -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,\$p' > '$O/ebur128.txt'
ffmpeg -nostats -hide_banner -i '$V' -map 0:a -af astats=measure_overall=Peak_level+Number_of_samples+Max_level:measure_perchannel=none -f null - 2>&1 | grep -E 'Peak level|Max level|Number of samples' > '$O/astats.txt' || true
ffmpeg -nostats -hide_banner -i '$V' -vf 'scale=640:-2,blackdetect=d=0.03:pix_th=0.04' -an -f null - 2>&1 | grep -oE 'black_(start|duration):[0-9.]+' | paste - - > '$O/black.txt' || true
ffmpeg -nostats -hide_banner -i '$V' -vf 'scale=640:-2,freezedetect=n=0.002:d=0.5' -an -f null - 2>&1 | grep -oE 'freeze_(start|duration): ?[0-9.]+' | paste - - > '$O/freeze.txt' || true
ffmpeg -nostats -hide_banner -i '$V' -map 0:a -af silencedetect=n=-60dB:d=0.4 -f null - 2>&1 | grep -oE 'silence_(start|end): ?-?[0-9.]+' | paste - - > '$O/silence.txt' || true
ffmpeg -v error -y -i '$V' -map 0:a -ac 2 -ar 48000 -c:a pcm_s24le '$O/audio.wav'"
$R /opt/py/bin/python tools/v90/qa_motion.py "$V" "$O/motion.json" > "$O/motion.txt"
$R /opt/py/bin/python -c "
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve
a,_=sf.read('$O/audio.wav'); a=a.mean(axis=1)
m,_=sf.read('$REF'); m=m.mean(axis=1)
res=[]
for pair in '$SYNC'.split(';'):
    t0,t1=map(float,pair.split(','))
    seg=m[int(t0*48000):int(t1*48000)]
    c=fftconvolve(a, seg[::-1], mode='valid'); res.append(round(np.argmax(c)/48000-t0,4))
print('offset audio MP4 vs mix acuan (s):', res)
" > "$O/sync.txt"
docker run --rm --user 1000:1000 --cpus=6 --memory=4g -e HOME=/work/.home -e HF_HOME=/hf -e HF_HUB_OFFLINE=1 -v "$PWD:/work" \
  -v /home/kelompokiot2/iotshield-film-v2/.home/hf:/hf:ro -w /work iotshield-film:tools \
  /opt/py/bin/python tools/school/transcribe_school.py "$O/audio.wav" "$O/whisper.json" > "$O/whisper.txt" 2>&1 || true
rm -f "$O/audio.wav"
echo "== $V"; grep -E "I:|LRA:|Peak:" "$O/ebur128.txt"; cat "$O/astats.txt"; echo "black:"; cat "$O/black.txt"; echo "freeze:"; cat "$O/freeze.txt"
echo "silence (<-60 dB, >=0.4 s):"; cat "$O/silence.txt"; cut -c1-600 "$O/motion.txt"; cat "$O/sync.txt"; cat "$O/whisper.txt"
