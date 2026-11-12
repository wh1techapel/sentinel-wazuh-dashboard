#!/usr/bin/env bash
# SENTINEL Academy watchdog.
#
# Docker does NOT recover a container that healthchecks report "unhealthy" (a restart policy only acts
# when a container EXITS). The Wazuh Academy manager also runs with restart:"no" on purpose (its
# 0-wazuh-init fails on restart). So this watchdog — run every couple of minutes by a systemd timer —
# (re)CREATES any Academy service that is unhealthy, exited, dead or restarting. It never `docker restart`s.
#
# Run from the install directory (the dir that holds compose.yml), as root.
set -Eeuo pipefail
cd "$(dirname "$(readlink -f "$0")")"

COMPOSE=(docker compose -f compose.yml)
dc() { "${COMPOSE[@]}" "$@"; }
ts() { date -u +%FT%TZ; }

# wazuh-academy first so its dependents reconnect to a healthy manager.
SERVICES=(wazuh-academy academy-replay academy-agents-sync sentinel-backend sentinel-frontend)
acted=0

for svc in "${SERVICES[@]}"; do
  cid=$(dc ps -q "$svc" 2>/dev/null || true)
  if [[ -z $cid ]]; then
    echo "$(ts) watchdog: $svc has no container — creating it"; dc up -d --force-recreate --no-deps "$svc"; acted=1; continue
  fi
  status=$(docker inspect -f '{{.State.Status}}' "$cid" 2>/dev/null || echo missing)
  health=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid" 2>/dev/null || echo none)
  case "$status/$health" in
    running/healthy|running/none|running/starting)
      : ;;  # healthy, no healthcheck, or still inside its start_period — leave it alone
    *)
      echo "$(ts) watchdog: $svc is $status/$health — recreating"
      dc up -d --force-recreate --no-deps "$svc"; acted=1 ;;
  esac
done

(( acted )) || echo "$(ts) watchdog: all Academy services healthy"
