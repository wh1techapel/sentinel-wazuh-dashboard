#!/usr/bin/env bash
# Kendali stack uji Academy (compose project sentinel-academy-test, 127.0.0.1:9447 saja).
#   sudo bash stack.sh up [academy|protect]   mulai (mode backend; bawaan academy)
#   sudo bash stack.sh down                   hentikan dan hapus container serta jaringan stack uji ini
#   sudo bash stack.sh ps | logs [n]
set -euo pipefail
cd "$(dirname "$0")"
case "${1:-}" in
  up)
    export STACK_MODE="${2:-academy}"
    docker compose up -d --force-recreate
    for _ in $(seq 1 30); do
      curl -sk -o /dev/null https://127.0.0.1:9447/api/health && break
      sleep 1
    done
    curl -sk https://127.0.0.1:9447/api/health; echo
    ;;
  down) docker compose down --remove-orphans ;;
  ps) docker compose ps ;;
  logs) docker compose logs --no-color --tail="${2:-80}" ;;
  *) echo "Usage: sudo bash stack.sh up [academy|protect] | down | ps | logs [n]" >&2; exit 2 ;;
esac
