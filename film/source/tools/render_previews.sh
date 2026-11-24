#!/usr/bin/env bash
# CP-R05: render preview untuk persetujuan pemilik (di toolbox: sudo tools/run.sh tools/render_previews.sh)
#   1. 00:12–00:25 (S02 + S03, dengan pegangan ±2 detik: akhir Transisi B dan awal Transisi D)
#   2. Contoh transisi antarhalaman dashboard: Transisi E (Overview → Penyerang lewat klik IP nyata)
# Audio: guide VO (edge-tts, sementara) + skor sementara. Subtitle tertanam.
set -euo pipefail
OUT=out/checkpoints/CPR05
mkdir -p "$OUT"
PROPS='{"animatic":false,"guideAudio":true,"captions":true,"tempScore":true}'
COMMON=(--props="$PROPS" --concurrency=4 --codec=h264 --pixel-format=yuv420p --color-space=bt709 --crf=17 --audio-codec=aac --audio-bitrate=192k)
npx remotion render Film "$OUT/CPR05-preview-1_00m12s-00m25s.mp4" --frames=300-775 "${COMMON[@]}"
npx remotion render Film "$OUT/CPR05-preview-2_transisi-dashboard-E.mp4" --frames=1130-1300 "${COMMON[@]}"
tools/qa_preview.sh "$OUT/CPR05-preview-1_00m12s-00m25s.mp4" 300 300,330,350,372,400,440,470,490,505,520,535,550,560,566,573,590,600,612,624,700,735,746,757,768 "$OUT/qa"
tools/qa_preview.sh "$OUT/CPR05-preview-2_transisi-dashboard-E.mp4" 1130 1130,1150,1170,1180,1190,1196,1200,1203,1210,1220,1230,1245,1260,1275,1290,1300 "$OUT/qa"
ls -la "$OUT" "$OUT/qa"
