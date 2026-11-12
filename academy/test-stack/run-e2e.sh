#!/usr/bin/env bash
# Playwright terhadap stack uji 127.0.0.1:9447 saja.
#   sudo bash run-e2e.sh academy               alur admin, guru, dan siswa (stack harus `up academy`, database baru)
#   sudo bash run-e2e.sh academy-rotated       setelah alerts.json fixture diganti (lihat README)
#   sudo bash run-e2e.sh protect               regresi tampilan Protect (stack harus `up protect`)
#   sudo bash run-e2e.sh academy-replay        Tahap 3: guru memulai sesi di halaman Latihan, siswa menyelidiki alert
#                                              Wazuh Academy hasilnya, guru meninjau dengan kunci jawaban
#                                              (stack `up academy-wazuh`, database baru, Wazuh Academy kosong)
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
# Paket Python Playwright yang dipasang sekali (lihat web-qa). PYDEPS bisa diisi manual; bawaannya di home pengguna
# yang menjalankan sudo.
C="${PYDEPS:-$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)/sentinel-migration/pydeps}"
MODE="${1:-academy}"
SCRIPT=e2e.py
if [ "$MODE" = academy-replay ]; then
  SCRIPT=e2e_replay.py   # guru memulai sesi dari halaman Latihan; nilai sesi dibaca dari kunci jawaban di GUI
fi
mkdir -p "$D/out"
chown 1000:1000 "$D/out"
exec docker run --rm --network host --ipc host --user 1000:1000 --cpus=4 --cpu-shares=256 -e HOME=/tmp -e PYTHONPATH=/pydeps \
  -e T_PW="$(cat "$D/secrets/pw")" -e T_MODE="$MODE" \
  -v "$D/$SCRIPT:/work/e2e.py:ro" -v "$D/out:/out" -v "$C:/pydeps:ro" \
  mcr.microsoft.com/playwright/python:v1.49.1-noble python /work/e2e.py
