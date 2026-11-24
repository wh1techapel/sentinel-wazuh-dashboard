#!/usr/bin/env bash
# Playwright terhadap stack uji 127.0.0.1:9446 saja. Usage: sudo ./run-e2e.sh
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"; C=/home/kelompokiot2/sentinel-migration/pydeps; mkdir -p "$D/out"; chown 1000:1000 "$D/out" "$D/fixture" "$D/fixture/alerts.json"
exec docker run --rm --network host --ipc host --user 1000:1000 --cpus=4 --cpu-shares=256 -e HOME=/tmp -e PYTHONPATH=/pydeps -e T_PW="$(cat "$D/secrets/pw")" \
  -v "$D/e2e.py:/work/e2e.py:ro" -v "$D/out:/out" -v "$C:/pydeps:ro" -v "$D/fixture:/fixture" mcr.microsoft.com/playwright/python:v1.49.1-noble python /work/e2e.py
