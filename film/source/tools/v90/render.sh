#!/usr/bin/env bash
# Render SENTINEL 90 detik. Pemakaian: sudo tools/v90/render.sh <CompId> <out.mp4> [frames a-b] [scale] [propsJSON]
set -euo pipefail
cd "$(dirname "$0")/../.."
COMP="$1"; OUT="$2"; FR="${3:-}"; SC="${4:-1}"; PROPS="${5:-}"
ARGS=(npx remotion render "$COMP" "$OUT" --codec=h264 --pixel-format=yuv420p --color-space=bt709 --crf=16 --audio-codec=aac --audio-bitrate=256k --scale="$SC" --concurrency="${CONC:-6}" --offthreadvideo-cache-size-in-bytes=700000000 --offthreadvideo-video-threads=2)
[ -n "$FR" ] && ARGS+=(--frames="$FR")
[ -n "$PROPS" ] && ARGS+=(--props="$PROPS")
exec env FILM_MEM="${FILM_MEM:-6g}" tools/run.sh "${ARGS[@]}"
