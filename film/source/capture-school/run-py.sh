#!/usr/bin/env bash
# sudo ./run-py.sh <script.py> [args...] — Playwright (Python) di image resmi, hanya ke stack rekam lokal 127.0.0.1:9449.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
IMAGE=mcr.microsoft.com/playwright/python:v1.49.1-noble
PYDEPS=/home/kelompokiot2/sentinel-migration/pydeps
SCRIPT="$1"; shift
mkdir -p "$DIR/out"
chown -R 1000:1000 "$DIR/out"
docker run --rm --network host --ipc host --user 1000:1000 --cpus="${CAP_CPUS:-4}" --cpu-shares=256 -e HOME=/tmp -e PYTHONPATH=/pydeps \
  -e CAP_PW="$(cat "$DIR/secrets/pw")" \
  -v "$DIR:/work:ro" -v "$DIR/out:/out" -v "$PYDEPS:/pydeps:ro" -w /work \
  "$IMAGE" python "/work/$SCRIPT" "$@"
