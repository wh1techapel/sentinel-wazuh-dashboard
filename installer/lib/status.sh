# shellcheck shell=bash
# Health report for an installed SENTINEL. Read-only.

http_code() {
  curl -sk -m 8 -o /dev/null -w '%{http_code}' "$1" 2>/dev/null || echo 000
}

show_status() {
  local fails=0 n st port code crt end age agents
  title "SENTINEL status"
  if ! docker_ok; then
    err "Docker is not usable ($DOCKER_STATE); cannot inspect SENTINEL."
    return 1
  fi

  mapfile -t names < <(sn_containers)
  if (( ${#names[@]} == 0 )); then
    err "No SENTINEL containers (compose project $COMPOSE_PROJECT) on this host."
    return 1
  fi
  # Right after a (re)start, health checks need up to a minute or two to run.
  local waited=0 starting
  while :; do
    starting=0
    for n in "${names[@]}"; do [[ $(container_health "$n") == running/starting ]] && starting=1; done
    (( starting && waited < 150 )) || break
    (( waited == 0 )) && info "Some containers are still starting; waiting for their health checks (up to 150 s)"
    sleep 5; waited=$((waited + 5))
  done
  for n in "${names[@]}"; do
    st=$(container_health "$n")
    if [[ $st == running/healthy ]]; then ok "$n: $st"; else err "$n: $st"; fails=$((fails + 1)); fi
  done

  port=${SN_PORT_ACTUAL:-$OPT_PORT}
  code=$(http_code "https://127.0.0.1:$port/")
  if [[ $code == 200 ]]; then ok "Dashboard https://127.0.0.1:$port/ answers 200"; else err "Dashboard https://127.0.0.1:$port/ answers $code"; fails=$((fails + 1)); fi
  code=$(http_code "https://127.0.0.1:$port/api/health")
  if [[ $code == 200 ]]; then ok "API /api/health answers 200"; else err "API /api/health answers $code"; fails=$((fails + 1)); fi
  code=$(http_code "https://127.0.0.1:$port/api/alerts")
  if [[ $code == 401 ]]; then ok "API /api/alerts requires sign-in (401 without a token)"; else err "API /api/alerts without a token answered $code (expected 401)"; fails=$((fails + 1)); fi

  agents=$AGENTS_DIR/agents.list
  if [[ -f $agents ]]; then
    age=$(( $(date +%s) - $(stat -c %Y "$agents") ))
    if (( age < 180 )); then ok "Agent list refreshed ${age}s ago ($(wc -l <"$agents") entries)"; else warn "Agent list is ${age}s old"; fi
  else
    warn "Agent list $agents not written yet"
  fi

  crt=$INSTALL_DIR/certs/sentinel.pem
  if [[ -f $crt ]]; then
    end=$(openssl x509 -in "$crt" -noout -enddate 2>/dev/null | cut -d= -f2)
    if openssl x509 -in "$crt" -noout -checkend $((30 * 86400)) >/dev/null 2>&1; then ok "TLS certificate valid until $end"; else warn "TLS certificate expires soon: $end"; fi
  fi

  case $WAZUH_MODE in
    docker) ok "Wazuh source: container $WAZUH_CONTAINER ($WAZUH_VERSION)" ;;
    native) ok "Wazuh source: native manager ($WAZUH_VERSION)" ;;
    *) err "No running Wazuh manager found"; fails=$((fails + 1)) ;;
  esac

  title "Access"
  local n2
  for n2 in "${CERT_NAMES[@]}"; do
    [[ $n2 == localhost || $n2 == 127.0.0.1 ]] && continue
    info "https://$n2:$port/"
  done
  if [[ -f $INSTALL_DIR/secrets/admin-password ]]; then
    info "Sign in as '$(env_get "$INSTALL_DIR/.env" ADMIN_USERNAME 2>/dev/null || echo admin)'; password: sudo cat $INSTALL_DIR/secrets/admin-password"
  fi
  [[ -f $INSTALL_DIR/certs/sentinel-ca.pem ]] && info "Import $INSTALL_DIR/certs/sentinel-ca.pem into your browser to trust the certificate"
  [[ -n ${FW_NOTE:-} ]] && warn "$FW_NOTE"

  if (( fails )); then
    err "$fails check(s) failed"
    return 1
  fi
  ok "All checks passed"
}
