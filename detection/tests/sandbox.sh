#!/usr/bin/env bash
# Manager Wazuh sekali pakai (image produksi 4.14.8) tanpa jaringan, dengan rules/decoder IoT Shield.
# Produksi tidak disentuh. Usage: sudo tests/sandbox.sh up|down|reload
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; N=iots-detect-sbx
case "${1:-up}" in
  up)
    docker rm -f "$N" >/dev/null 2>&1 || true
    docker run -d --name "$N" --network none --memory=2g --cpus=2 --cpu-shares=256 \
      -v "$D/wazuh/iotshield_rules.xml:/wazuh-config-mount/etc/rules/iotshield_rules.xml:ro" \
      -v "$D/wazuh/iotshield_decoders.xml:/wazuh-config-mount/etc/decoders/iotshield_decoders.xml:ro" \
      wazuh/wazuh-manager:4.14.8 >/dev/null
    for _ in $(seq 1 80); do
      docker exec "$N" sh -c 'test -S /var/ossec/queue/sockets/logtest && test -S /var/ossec/queue/sockets/queue' 2>/dev/null && break; sleep 3
    done
    docker exec "$N" sh -c '/var/ossec/bin/wazuh-analysisd -t 2>&1 | tail -5; echo "analysisd -t exit=$?"'
    ;;
  reload)
    docker cp "$D/wazuh/iotshield_rules.xml" "$N:/var/ossec/etc/rules/iotshield_rules.xml"
    docker cp "$D/wazuh/iotshield_decoders.xml" "$N:/var/ossec/etc/decoders/iotshield_decoders.xml"
    docker exec "$N" sh -c 'chown wazuh:wazuh /var/ossec/etc/rules/iotshield_rules.xml /var/ossec/etc/decoders/iotshield_decoders.xml; /var/ossec/bin/wazuh-analysisd -t 2>&1 | tail -5; /var/ossec/bin/wazuh-control restart >/dev/null 2>&1; echo restarted'
    for _ in $(seq 1 60); do
      docker exec "$N" sh -c 'test -S /var/ossec/queue/sockets/logtest && test -S /var/ossec/queue/sockets/queue' 2>/dev/null && break; sleep 2
    done
    ;;
  down) docker rm -f "$N" >/dev/null 2>&1 || true; echo removed ;;
esac
