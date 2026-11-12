#!/usr/bin/env bash
# Kendali stack uji Academy (compose project sentinel-academy-test, 127.0.0.1:9447 saja).
#   sudo bash stack.sh up [academy|protect]        mulai dengan fixture alert (mode backend; bawaan academy)
#   sudo bash stack.sh up academy-wazuh            PoC Tahap 3: Wazuh Academy sandbox + Replay Engine, backend membaca
#                                                  alert Wazuh Academy (overlay compose.wazuh.yml)
#   sudo bash stack.sh replay <skenario> <sesi> [normal|cepat|uji]   minta engine memutar skenario (lewat spool,
#                                                  seperti guru di halaman Latihan) dan tunggu sampai selesai
#   sudo bash stack.sh verify <sesi> [tunggu-detik]                  hasil verifikasi engine untuk sesi itu
#   sudo bash stack.sh down                        hentikan dan hapus container, jaringan, dan volume stack uji ini
#   sudo bash stack.sh ps | logs [n]
set -euo pipefail
cd "$(dirname "$0")"
FILES=(-f compose.yml)
[ -e .wazuh-overlay ] && FILES+=(-f compose.wazuh.yml)
dc() { docker compose "${FILES[@]}" "$@"; }

wait_health() {
  # -f: jawaban 502 dari nginx (backend belum siap) bukan tanda siap.
  for _ in $(seq 1 60); do
    curl -sfk -o /dev/null https://127.0.0.1:9447/api/health && break
    sleep 1
  done
  curl -sk https://127.0.0.1:9447/api/health; echo
}

register_lab_hosts() {
  # Host lab virtual (allowlist replay) didaftarkan sebagai agent agar tampil di Agents; urutan = id agent.
  local hosts
  hosts=$(python3 -c 'import json,sys; [print(h["agent_id"], h["ip"], h["name"]) for h in sorted(json.load(open(sys.argv[1]))["hosts"], key=lambda h: h["agent_id"])]' ../replay/lab-hosts.json)
  while read -r id ip name; do
    if ! dc exec -T wazuh-academy /var/ossec/bin/manage_agents -l | grep -q "Name: ${name},"; then
      dc exec -T wazuh-academy /var/ossec/bin/manage_agents -a "$ip" -n "$name" >/dev/null
    fi
    dc exec -T wazuh-academy /var/ossec/bin/manage_agents -l | grep -q "ID: ${id}, Name: ${name}," \
      || { echo "host lab ${name} tidak terdaftar sebagai agent ${id}" >&2; exit 1; }
  done <<< "$hosts"
  for _ in $(seq 1 30); do grep -q . agents/agents.list 2>/dev/null && break; sleep 1; done
  echo "agents.list: $(tr '\n' ';' < agents/agents.list)"
}

case "${1:-}" in
  up)
    mode="${2:-academy}"
    if [ "$mode" = academy-wazuh ]; then
      touch .wazuh-overlay; FILES=(-f compose.yml -f compose.wazuh.yml)
      # replay-data: milik engine (uid 999), backend membaca lewat grup 999. replay-spool/jobs: backend (uid 1000) menulis,
      # engine membaca lewat grup 999. agents: agents-sync menulis, backend membaca.
      mkdir -p replay-data/sessions replay-spool/jobs agents
      chown -R 999:999 replay-data && chmod 0750 replay-data replay-data/sessions
      chown -R 1000:999 replay-spool && chmod 0750 replay-spool replay-spool/jobs
      chown 65534:999 agents && chmod 0775 agents
      export STACK_MODE=academy
      dc up -d --force-recreate --wait wazuh-academy academy-agents-sync
      register_lab_hosts
      dc up -d --force-recreate --no-deps --wait academy-replay
      dc up -d --force-recreate --no-deps sentinel-backend sentinel-frontend
    else
      rm -f .wazuh-overlay; FILES=(-f compose.yml)
      export STACK_MODE="$mode"
      dc up -d --force-recreate --remove-orphans
    fi
    wait_health
    ;;
  replay)
    [ -e .wazuh-overlay ] || { echo "jalankan dulu: stack.sh up academy-wazuh" >&2; exit 2; }
    [[ "${3:-}" =~ ^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$ ]] || { echo "id sesi: huruf, angka, - dan _" >&2; exit 2; }
    job="replay-spool/jobs/$3.json"
    printf '{"session":"%s","scenario":"%s","speed":"%s","class_id":null,"requested_by":null,"requested_at":"%s"}\n' \
      "$3" "$2" "${4:-normal}" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$job.tmp"
    chown 1000:999 "$job.tmp" && chmod 0640 "$job.tmp" && mv "$job.tmp" "$job"
    st="replay-data/sessions/$3.status.json"
    for _ in $(seq 1 900); do
      if [ -e "$st" ] && python3 -c 'import json,sys; sys.exit(0 if json.load(open(sys.argv[1]))["state"] in ("done","stopped","failed","rejected") else 1)' "$st" 2>/dev/null; then
        break
      fi
      sleep 1
    done
    cat "$st"; echo
    ;;
  verify)
    [ -e .wazuh-overlay ] || { echo "jalankan dulu: stack.sh up academy-wazuh" >&2; exit 2; }
    v="replay-data/sessions/$2.verify.json"
    for _ in $(seq 1 "${3:-0}"); do [ -e "$v" ] && break; sleep 1; done
    if [ -e "$v" ]; then
      python3 -c 'import json,sys; r=json.load(open(sys.argv[1])); print(json.dumps(r, ensure_ascii=False, indent=1)); sys.exit(0 if r["ok"] else 1)' "$v"
    else
      dc exec -T academy-replay /var/ossec/framework/python/bin/python3 /replay/engine.py verify --session "$2" \
        --alerts /wazuh-alerts/alerts.json
    fi
    ;;
  down)
    docker compose -f compose.yml -f compose.wazuh.yml down -v --remove-orphans
    rm -rf .wazuh-overlay replay-data replay-spool agents   # data uji replay ikut dibersihkan bersama volume Wazuh
    ;;
  ps) dc ps ;;
  logs) dc logs --no-color --tail="${2:-80}" ;;
  *) echo "Usage: sudo bash stack.sh up [academy|protect|academy-wazuh] | replay <skenario> <sesi> [kecepatan] | verify <sesi> [detik] | down | ps | logs [n]" >&2; exit 2 ;;
esac
