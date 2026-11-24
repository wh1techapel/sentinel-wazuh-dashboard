#!/usr/bin/env bash
# Menjalankan perintah di toolbox Docker `iotshield-film:tools` (Node 24, FFmpeg, pustaka Chrome),
# dengan batas CPU dan memori agar Wazuh, SENTINEL, dan ThingsBoard di host tetap lancar.
# Pemakaian: sudo tools/run.sh <perintah...>    contoh: sudo tools/run.sh npx remotion render Placeholder
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -d "$ROOT/.home" ] || install -d -o 1000 -g 1000 "$ROOT/.home"
exec docker run --rm --network host --user 1000:1000 \
  --cpus="${FILM_CPUS:-8}" --cpu-shares=256 --memory="${FILM_MEM:-6g}" --memory-swap="${FILM_MEM:-6g}" \
  --shm-size=2g -e HOME=/work/.home -e NPM_CONFIG_UPDATE_NOTIFIER=false -e COMP \
  -v "$ROOT:/work" -w /work iotshield-film:tools "$@"
