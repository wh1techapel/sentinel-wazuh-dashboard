#!/usr/bin/env bash
# Lembar kontak dari video: satu frame tiap <step> detik, ubin 320×180 dengan stempel waktu.
# Pemakaian: sudo tools/v90/contact_sheet.sh <video> <out.jpg> <step_s> <cols> <rows>
set -euo pipefail
cd "$(dirname "$0")/../.."
IN="$1"; OUT="$2"; STEP="$3"; COLS="$4"; ROWS="$5"
exec tools/run.sh ffmpeg -v error -y -i "$IN" -vf "fps=1/${STEP}:start_time=0.5,scale=320:180,drawtext=text='%{pts\:hms}':x=6:y=6:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.65:boxborderw=3,tile=${COLS}x${ROWS}:padding=4:margin=4:color=0x050b1a" -frames:v 1 -q:v 3 "$OUT"
