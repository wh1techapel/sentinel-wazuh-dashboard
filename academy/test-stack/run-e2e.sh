#!/usr/bin/env bash
# Playwright terhadap stack uji 127.0.0.1:9447 saja.
#   sudo bash run-e2e.sh academy    alur admin, guru, dan siswa (stack harus `up academy`, database baru)
#   sudo bash run-e2e.sh protect    regresi tampilan Protect (stack harus `up protect`)
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
# Paket Python Playwright yang dipasang sekali (lihat web-qa). PYDEPS bisa diisi manual; bawaannya di home pengguna
# yang menjalankan sudo.
C="${PYDEPS:-$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)/sentinel-migration/pydeps}"
mkdir -p "$D/out"
chown 1000:1000 "$D/out"
exec docker run --rm --network host --ipc host --user 1000:1000 --cpus=4 --cpu-shares=256 -e HOME=/tmp -e PYTHONPATH=/pydeps \
  -e T_PW="$(cat "$D/secrets/pw")" -e T_MODE="${1:-academy}" \
  -v "$D/e2e.py:/work/e2e.py:ro" -v "$D/out:/out" -v "$C:/pydeps:ro" \
  mcr.microsoft.com/playwright/python:v1.49.1-noble python /work/e2e.py
