#!/usr/bin/env bash
# Ordered bring-up for the SENTINEL Academy stack.
#
# Used by install-academy.sh and by sentinel-academy.service on boot. The Wazuh Academy
# manager is always (re)CREATED, never `docker restart`ed, because the image's 0-wazuh-init
# exits 1 on restart and would then not re-apply the mounted ossec.conf.
#
# Run from the install directory (the dir that holds compose.yml), as root.
set -Eeuo pipefail
cd "$(dirname "$(readlink -f "$0")")"

COMPOSE=(docker compose -f compose.yml)
dc() { "${COMPOSE[@]}" "$@"; }

register_lab_hosts() {
  # Virtual lab hosts on the replay allowlist are registered as Wazuh agents so they show on the
  # Agents page; the agent id equals the order in lab-hosts.json. Idempotent (skips names already present).
  local hosts id ip name
  hosts=$(python3 -c 'import json,sys; [print(h["agent_id"], h["ip"], h["name"]) for h in sorted(json.load(open(sys.argv[1]))["hosts"], key=lambda h: h["agent_id"])]' replay/lab-hosts.json)
  while read -r id ip name; do
    [ -n "${id:-}" ] || continue
    if ! dc exec -T wazuh-academy /var/ossec/bin/manage_agents -l | grep -q "Name: ${name},"; then
      dc exec -T wazuh-academy /var/ossec/bin/manage_agents -a "$ip" -n "$name" >/dev/null
    fi
  done <<< "$hosts"
}

# 1) Wazuh Academy manager: recreate and wait until analysisd + relay sockets accept connections.
dc up -d --force-recreate --wait wazuh-academy
# 2) Agent publisher (no --wait: on the very first boot client.keys may not exist yet).
dc up -d --no-deps academy-agents-sync
# 3) Register the virtual lab hosts (persisted in the wazuh-academy-etc volume).
register_lab_hosts
# 4) Replay Engine: recreate and wait for its heartbeat.
dc up -d --force-recreate --no-deps --wait academy-replay
# 5) SENTINEL backend + frontend (restart: unless-stopped keeps them up afterwards).
dc up -d --no-deps sentinel-backend sentinel-frontend

echo "sentinel-academy: stack is up."
