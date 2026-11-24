#!/usr/bin/env bash
# Tes backend SENTINEL (branch detection-scenarios) di image produksi, tanpa jaringan. Ikut membandingkan ambang
# dengan iotshield_rules.xml dan memproses alert asli dari sandbox analysisd. Usage: sudo tests/sentinel_backend_test.sh
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; B="$D/../src/tools/project-sentinel/backend"
exec docker run --rm --network none --entrypoint node \
  -v "$B/lib:/app/lib:ro" -v "$B/test:/app/test:ro" \
  -v "$D/wazuh/iotshield_rules.xml:/kit/iotshield_rules.xml:ro" -v "$D/evidence/sandbox-alerts.jsonl:/kit/sandbox-alerts.jsonl:ro" \
  -e IOTSHIELD_RULES=/kit/iotshield_rules.xml -e SANDBOX_ALERTS=/kit/sandbox-alerts.jsonl \
  -w /app project-sentinel-backend:2e59b5f-12 --test test/alerts.test.js test/scenarios.test.js
