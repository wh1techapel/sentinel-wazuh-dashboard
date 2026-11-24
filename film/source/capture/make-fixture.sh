#!/usr/bin/env bash
# Data demonstrasi V1/V2 ditambah satu rangkaian brute force SSH berlabel cerita (lihat make-fixture.mjs). Hanya stempel waktunya
# yang mengikuti "sekarang", agar masuk jendela 24 jam dashboard. Dijalankan tanpa jaringan.
set -euo pipefail
cd "$(dirname "$0")"
docker run --rm --network none --user 1000:1000 -v "$PWD:/w" -w /w node:24.21.0-bookworm-slim node make-fixture.mjs fixture
sha256sum fixture/agents.list fixture/known-locations.json
