#!/usr/bin/env bash
# QA film utuh (CP-R05/R08): spesifikasi, hitam, beku, loudness, lembar kontak tiap 30 frame (per 20 frame satu
# lembar) dan lembar padat di setiap transisi (TIMELINE.json). Jalankan di toolbox:
#   sudo tools/run.sh tools/qa_full.sh <video.mp4> <outdir>
set -uo pipefail
f="$1"; out="$2"
mkdir -p "$out"
base=$(basename "$f" .mp4)
tools/qa_video.sh "$f" | tee "$out/$base.qa.txt"
sheet() { # sheet <nama> <frame,frame,...>
  local name="$1" frames="$2"
  local sel n cols rows
  sel=$(echo "$frames" | tr ',' '\n' | awk '{printf "eq(n\\,%d)+", $1}' | sed 's/+$//')
  n=$(echo "$frames" | tr ',' '\n' | wc -l)
  cols=4; rows=$(( (n + cols - 1) / cols ))
  ffmpeg -v error -y -i "$f" -vf "drawtext=text='f%{n}':x=24:y=24:fontsize=56:fontcolor=yellow:box=1:boxcolor=black@0.6,select='$sel',scale=640:-1,tile=${cols}x${rows}" -frames:v 1 -fps_mode vfr "$out/$base-$name.jpg"
  echo "lembar: $out/$base-$name.jpg"
}
# ikhtisar: tiap 30 frame, 20 frame per lembar
for start in 0 600 1200 1800; do
  end=$(( start + 570 )); [ $end -gt 2249 ] && end=2249
  sheet "overview-$(printf %04d $start)" "$(seq -s, $start 30 $end)"
done
# transisi (±, padat)
sheet "trans-A1-A2" "100,106,110,114,118,122,196,200,204,208,212,216"
sheet "trans-B" "296,310,322,334,346,358,370,382,394,410,430,450"
sheet "trans-C-S03" "540,550,558,564,570,576,584,592,600,610,622,640"
sheet "trans-D" "728,736,742,748,754,760,766,772,780,790,800,812"
sheet "trans-L" "880,890,898,902,906,912,920,930,940,948,956,966"
sheet "trans-E" "1176,1186,1194,1198,1202,1206,1212,1220,1230,1244,1260,1276"
sheet "trans-F" "1440,1456,1470,1482,1488,1492,1498,1506,1518,1530,1546,1560"
sheet "trans-G" "1690,1698,1704,1708,1711,1713,1715,1718,1722,1728,1740,1756"
sheet "trans-H" "1930,1940,1950,1958,1962,1968,1976,1986,1996,2006,2016,2030"
sheet "trans-I-S10" "2090,2100,2110,2120,2130,2138,2146,2156,2170,2186,2210,2249"
