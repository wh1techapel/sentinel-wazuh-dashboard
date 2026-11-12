#!/usr/bin/env bash
# Tes backend di image backend produksi (Node 24.21 beserta node_modules produksi), kode worktree di-mount read-only,
# tanpa jaringan dan tanpa akses ke data produksi (ADR-11).
#   sudo bash academy/scripts/backend-tests.sh [image]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"   # tools/project-sentinel
IMAGE="${1:-project-sentinel-backend:2e59b5f-13}"
exec docker run --rm --network none --read-only --tmpfs /tmp:size=64m --user 1000:1000 \
  -e NODE_PATH=/app/node_modules -e NODE_OPTIONS=--disable-warning=ExperimentalWarning \
  -v "$ROOT/backend:/src:ro" -w /src --entrypoint node "$IMAGE" --test 'test/*.test.js'
