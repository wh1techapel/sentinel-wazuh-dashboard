# shellcheck shell=bash
# Turns the inspection results into an ordered list of actions. Read-only.

declare -ga ACTIONS=()

act() { ACTIONS+=("$1"); }

build_plan() {
  ACTIONS=()
  PLAN_PKGS=0 PLAN_DOCKER_INSTALL=0 PLAN_DOCKER_START=0 PLAN_COMPOSE_PKG=0 PLAN_BUILDX_PKG=0
  PLAN_SYSCTL=0 PLAN_WAZUH=0 PLAN_SENTINEL=0 PLAN_SN_START=0

  if (( ${#MISSING_PKGS[@]} )); then
    PLAN_PKGS=1
    act "Install base packages with apt: ${MISSING_PKGS[*]}"
  fi

  case $DOCKER_STATE in
    missing)
      PLAN_DOCKER_INSTALL=1
      act "Install Docker Engine, Compose and Buildx from Docker's apt repository (download.docker.com), then enable docker.service"
      ;;
    stopped)
      PLAN_DOCKER_START=1
      act "Enable and start the existing docker.service (Docker itself is not reinstalled)"
      ;;
  esac
  if [[ $DOCKER_STATE != missing && $COMPOSE_STATE == missing && -n $COMPOSE_PKG ]]; then
    PLAN_COMPOSE_PKG=1; act "Install the Compose v2 plugin: $COMPOSE_PKG"
  fi
  if [[ $DOCKER_STATE != missing && $BUILDX_STATE == missing && -n $BUILDX_PKG ]]; then
    PLAN_BUILDX_PKG=1; act "Install the Buildx plugin: $BUILDX_PKG"
  fi

  if (( WAZUH_DEPLOY )); then
    PLAN_WAZUH=1
    if (( ${MAX_MAP_COUNT:-0} < 262144 )); then
      PLAN_SYSCTL=1
      act "Set vm.max_map_count=262144 now and in /etc/sysctl.d/99-wazuh-max-map-count.conf (Wazuh indexer requirement)"
    fi
    act "Deploy Wazuh $WAZUH_DEPLOY_VERSION single-node with Docker in $WAZUH_DIR (official wazuh-docker v$WAZUH_DEPLOY_VERSION):"
    act "  - generate the indexer certificates with the official generator"
    act "  - replace the documented default passwords with random ones; remove unused demo users"
    act "  - publish 1514, 1515, 514/udp and 443; bind 9200 and 55000 to 127.0.0.1 only"
    (( OPT_VD )) || act "  - disable vulnerability detection (--no-vulnerability-detection)"
    act "  - store the generated Wazuh passwords in $WAZUH_DIR/single-node/.credentials (root, 0600)"
  elif [[ $WAZUH_MODE != none ]]; then
    local how
    if [[ $WAZUH_MODE == docker ]]; then
      how="container $WAZUH_CONTAINER, volumes ${WAZUH_LOGS_REF:-?} and ${WAZUH_ETC_REF:-?}"
    else
      how="native install, /var/ossec/logs/alerts and /var/ossec/etc"
    fi
    act "Reuse the existing Wazuh manager $WAZUH_VERSION ($how) read-only; it is not modified or restarted"
  fi

  case $SN_STATE in
    healthy)
      act "Reuse the running SENTINEL deployment in $INSTALL_DIR (build $SN_VERSION, port $SN_PORT): no changes"
      ;;
    starting)
      act "Wait for the SENTINEL containers that are still starting; no changes"
      ;;
    unhealthy)
      act "Leave the existing SENTINEL deployment as it is (unhealthy containers are reported, not restarted)"
      ;;
    stopped)
      PLAN_SN_START=1
      act "Start the stopped SENTINEL containers with 'docker compose up -d' in $INSTALL_DIR (configuration and data are kept)"
      ;;
    absent|partial)
      PLAN_SENTINEL=1
      act "Install SENTINEL $SENTINEL_BUILD in $INSTALL_DIR:"
      getent group sentinel-cfg >/dev/null 2>&1 || act "  - create the system group sentinel-cfg (read access to TLS files)"
      if (( SN_IMAGES )); then
        act "  - reuse the existing images project-sentinel-{backend,frontend}:$SN_VERSION"
      else
        if [[ -n ${OPT_SOURCE:-} ]]; then
          act "  - read SENTINEL source @ ${SENTINEL_COMMIT:0:7} from $OPT_SOURCE, apply ${#PATCH_FILES[@]} patches, build the images (several minutes)"
        else
          act "  - fetch SENTINEL source @ ${SENTINEL_COMMIT:0:7}, apply ${#PATCH_FILES[@]} patches, build the images (several minutes)"
        fi
      fi
      if (( SN_HAS_ENV )); then
        act "  - keep the existing configuration $INSTALL_DIR/.env"
      else
        act "  - generate $INSTALL_DIR/.env (0600): random admin password and JWT secret"
      fi
      case $CERT_STATE in
        ok) act "  - keep the existing TLS certificate" ;;
        provided) act "  - install the provided TLS certificate and key" ;;
        *) act "  - create a local CA and a TLS certificate for: $(join_by ', ' "${CERT_NAMES[@]}")" ;;
      esac
      if (( SN_HAS_COMPOSE )); then
        act "  - keep the existing $INSTALL_DIR/docker-compose.yml"
      else
        act "  - write $INSTALL_DIR/docker-compose.yml (network $SN_SUBNET, HTTPS port $SN_PORT)"
      fi
      act "  - start the containers and wait until they are healthy"
      ;;
  esac
  act "Run health checks and print the final status"
}

print_plan() {
  local a i=0
  title "Installation plan"
  for a in "${ACTIONS[@]}"; do
    if [[ $a == "  "* ]]; then
      printf '       %s\n' "${a#  }"
    else
      i=$((i + 1))
      printf '  %2d. %s\n' "$i" "$a"
    fi
    log "plan: $a"
  done
}

plan_has_changes() {
  (( PLAN_PKGS || PLAN_DOCKER_INSTALL || PLAN_DOCKER_START || PLAN_COMPOSE_PKG || PLAN_BUILDX_PKG || PLAN_SYSCTL || PLAN_WAZUH || PLAN_SENTINEL || PLAN_SN_START ))
}
