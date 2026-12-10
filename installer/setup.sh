#!/usr/bin/env bash
# SENTINEL installer.
#
# Inspects the host, reuses what is already installed and healthy, installs what
# is missing, and stops with an explanation when something is in the way.
#
#   sudo ./setup.sh            guided installation
#   sudo ./setup.sh --check    inspect the host (read-only)
#   sudo ./setup.sh --plan     show what --install would do (read-only)
#   sudo ./setup.sh --install  install (asks for confirmation; add --yes to skip)
#   sudo ./setup.sh --status   health of an existing installation (read-only)
#
# Exit codes: 0 success, 1 error, 2 blocked by a conflict (nothing changed),
#             3 cancelled or confirmation unavailable, 64 usage error.
set -Eeuo pipefail
umask 022

readonly INSTALLER_VERSION=1.0.1
SETUP_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
readonly SETUP_DIR
readonly PAYLOAD_DIR=$SETUP_DIR/payload

# --- pinned versions (what this installer was tested with) -------------------
# SENTINEL source: commit c56adad of the public repository. Its tree is identical to
# tools/project-sentinel at commit 2e59b5f of the original portfolio monorepo, which
# gave build 2e59b5f its name. Tag installer-source-2e59b5f keeps the commit reachable.
readonly SENTINEL_REPO=https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
readonly SENTINEL_COMMIT=c56adadec8d0b5568441385bdf7eb06c2046f961
readonly SENTINEL_SUBDIR=tools/project-sentinel  # source path inside the build context (patches, Dockerfiles)
readonly SENTINEL_BUILD=2e59b5f-11      # upstream tree 2e59b5f + payload/patches 0001-0004
readonly WAZUH_TESTED_VERSION=4.14.8
readonly COMPOSE_PROJECT=project-sentinel

# --- options -----------------------------------------------------------------
CMD=guided
OPT_YES=0 OPT_COLOR=1 OPT_VD=1
OPT_PORT=8443
INSTALL_DIR=/opt/project-sentinel
WAZUH_DIR=/opt/wazuh-docker
WAZUH_DEPLOY_VERSION=$WAZUH_TESTED_VERSION
OPT_WAZUH=auto OPT_WAZUH_CONTAINER='' OPT_CERT='' OPT_KEY='' OPT_HOSTNAMES='' OPT_LOCATION=''
OPT_ADMIN_USER=admin OPT_SOURCE='' OPT_SUBNET='' LOG_FILE=''

usage() {
  cat <<EOF
SENTINEL installer $INSTALLER_VERSION (SENTINEL build $SENTINEL_BUILD, tested with Wazuh $WAZUH_TESTED_VERSION)

Usage: sudo ./setup.sh [COMMAND] [OPTIONS]

Commands:
  (none)            Guided installation: inspect, show the plan, ask, install.
  --check           Inspect the host and list every component (read-only).
  --plan            Inspect and show the actions --install would take (read-only).
  --install         Run the plan. Asks for confirmation unless --yes is given.
  --status          Health checks of an existing installation (read-only).
  -h, --help        Show this help.

Options:
  -y, --yes                  Answer yes to the confirmation (non-interactive use).
  --port N                   HTTPS port for the dashboard (default 8443).
  --install-dir DIR          SENTINEL files (default /opt/project-sentinel).
  --location LAT,LON,CITY,COUNTRY
                             Server position for the threat map.
  --hostnames LIST           Extra names/IPs for the certificate and allowed origins,
                             comma-separated (hostname and IPv4 addresses are added).
  --cert FILE --key FILE     Use your own TLS certificate (PEM) instead of a local CA.
  --admin-user NAME          Dashboard user name (default admin).
  --subnet CIDR              Private /24 for the SENTINEL network (default: first free 172.30.x.0/24).
  --source DIR               Read the pinned commit from a full local clone of the SENTINEL
                             repository instead of fetching it.

  Wazuh (SENTINEL reads the alerts a Wazuh manager writes):
  --wazuh auto|deploy|none   auto (default): use the running manager, or deploy one if
                             none exists. deploy: same, stated explicitly.
                             none: never deploy; stop if no manager is found.
  --wazuh-container NAME     Use this manager container when several are running.
  --wazuh-dir DIR            Where a new Wazuh stack is deployed (default /opt/wazuh-docker).
  --wazuh-version V          Version for a new Wazuh stack (default $WAZUH_TESTED_VERSION, tested).
  --no-vulnerability-detection
                             New Wazuh stack only: disable vulnerability detection
                             (avoids a ~10 GB feed download).

  --no-color                 Plain output.
  --log-file FILE            Install log (default /var/log/sentinel-setup/setup-<time>.log).

The installer never upgrades or reconfigures an existing Wazuh, never deletes volumes,
and never overwrites existing SENTINEL configuration. --check, --plan and --status
change nothing.
EOF
}

parse_args() {
  while (( $# )); do
    case $1 in
      --check) CMD=check ;;
      --plan) CMD=plan ;;
      --install) CMD=install ;;
      --status) CMD=status ;;
      -h|--help) CMD=help ;;
      -y|--yes) OPT_YES=1 ;;
      --no-color) OPT_COLOR=0 ;;
      --no-vulnerability-detection) OPT_VD=0 ;;
      --port|--install-dir|--location|--hostnames|--cert|--key|--admin-user|--subnet|--source|--wazuh|--wazuh-container|--wazuh-dir|--wazuh-version|--log-file)
        (( $# >= 2 )) || { echo "Option $1 needs a value." >&2; exit 64; }
        case $1 in
          --port) OPT_PORT=$2 ;;
          --install-dir) INSTALL_DIR=$2 ;;
          --location) OPT_LOCATION=$2 ;;
          --hostnames) OPT_HOSTNAMES=$2 ;;
          --cert) OPT_CERT=$2 ;;
          --key) OPT_KEY=$2 ;;
          --admin-user) OPT_ADMIN_USER=$2 ;;
          --subnet) OPT_SUBNET=$2 ;;
          --source) OPT_SOURCE=$2 ;;
          --wazuh) OPT_WAZUH=$2 ;;
          --wazuh-container) OPT_WAZUH_CONTAINER=$2 ;;
          --wazuh-dir) WAZUH_DIR=$2 ;;
          --wazuh-version) WAZUH_DEPLOY_VERSION=${2#v} ;;
          --log-file) LOG_FILE=$2 ;;
        esac
        shift ;;
      *) echo "Unknown option: $1 (see --help)" >&2; exit 64 ;;
    esac
    shift
  done
  [[ $OPT_PORT =~ ^[0-9]+$ ]] && (( OPT_PORT >= 1 && OPT_PORT <= 65535 )) || { echo "--port must be 1-65535." >&2; exit 64; }
  [[ $OPT_WAZUH =~ ^(auto|deploy|none)$ ]] || { echo "--wazuh must be auto, deploy or none." >&2; exit 64; }
  [[ $OPT_ADMIN_USER =~ ^[A-Za-z0-9._-]{1,32}$ ]] || { echo "--admin-user: letters, digits, . _ - (max 32)." >&2; exit 64; }
  [[ -z $OPT_SUBNET || $OPT_SUBNET =~ ^([0-9]{1,3}\.){3}0/24$ ]] || { echo "--subnet must be an A.B.C.0/24 network." >&2; exit 64; }
  [[ $INSTALL_DIR == /* && $WAZUH_DIR == /* ]] || { echo "--install-dir and --wazuh-dir must be absolute paths." >&2; exit 64; }
  [[ -z $OPT_CERT && -z $OPT_KEY ]] || [[ -n $OPT_CERT && -n $OPT_KEY ]] || { echo "--cert and --key go together." >&2; exit 64; }
  [[ $WAZUH_DEPLOY_VERSION =~ ^4\.[0-9]+\.[0-9]+$ ]] || { echo "--wazuh-version must look like 4.14.8." >&2; exit 64; }
  return 0
}

load_libs() {
  local f
  for f in common detect plan docker wazuh sentinel status; do
    # shellcheck disable=SC1090
    source "$SETUP_DIR/lib/$f.sh"
  done
  mapfile -t PATCH_FILES < <(ls "$PAYLOAD_DIR"/patches/*.patch 2>/dev/null)
}

header() {
  printf '%sSENTINEL setup %s%s  %s(build %s, Wazuh tested: %s)%s\n' "$C_BOLD" "$INSTALLER_VERSION" "$C_RST" "$C_DIM" "$SENTINEL_BUILD" "$WAZUH_TESTED_VERSION" "$C_RST"
}

require_root() {
  if (( EUID != 0 )); then
    die "This needs root: sudo $0 $*" \
      "--check, --plan and --status are read-only but need root to read Docker and Wazuh state."
  fi
}

on_error() {
  local rc=$? line=${BASH_LINENO[0]:-?}
  (( rc == 0 )) && return 0
  log "error: exit $rc near line $line (${FUNCNAME[1]:-main})"
  if [[ -n ${LOG_FILE:-} ]]; then
    printf '\n  %sStopped (exit %s).%s Nothing is rolled back automatically; rerunning is safe.\n  Log: %s\n' "$C_RED" "$rc" "$C_RST" "$LOG_FILE" >&2
  fi
}

start_log() {
  if [[ -z $LOG_FILE ]]; then
    install -d -m 0700 /var/log/sentinel-setup
    LOG_FILE=/var/log/sentinel-setup/setup-$(timestamp).log
  fi
  ( umask 077; : >>"$LOG_FILE" )
  chmod 0600 "$LOG_FILE"
  log "SENTINEL setup $INSTALLER_VERSION, command: $CMD, args: ${ORIG_ARGS[*]}"
}

take_lock() {
  exec 9>/run/sentinel-setup.lock
  flock -n 9 || die "Another setup.sh is running."
}

inspect() {
  compute_names
  detect_all
  build_plan
}

cmd_check() {
  header
  title "Host inspection (read-only)"
  print_inventory
  print_findings
  if (( ${#BLOCKERS[@]} )); then return 2; fi
  return 0
}

cmd_plan() {
  cmd_check || true
  if (( ${#BLOCKERS[@]} )); then
    say ""
    err "No plan: resolve the blocking problems above first."
    return 2
  fi
  print_plan
  if plan_has_changes; then
    say ""
    say "  Run 'sudo ./setup.sh --install' to apply this plan."
  else
    say ""
    ok "Nothing to install: everything SENTINEL needs is present and healthy."
  fi
}

cmd_install() {
  cmd_plan || exit $?
  if ! plan_has_changes; then
    show_status || true
    return 0
  fi
  say ""
  if ! confirm "Apply this plan?"; then
    if [[ ! -t 0 && $OPT_YES == 0 ]]; then
      err "No terminal to confirm on. Rerun with --yes to apply the plan non-interactively."
    else
      say "  Cancelled; nothing was changed."
    fi
    exit 3
  fi
  take_lock
  start_log
  print_inventory >/dev/null
  install_base_packages
  install_docker
  start_docker
  install_docker_plugins
  if (( PLAN_DOCKER_INSTALL || PLAN_DOCKER_START || PLAN_COMPOSE_PKG || PLAN_BUILDX_PKG )); then
    verify_docker_after_install
  fi
  if (( PLAN_PKGS || PLAN_DOCKER_INSTALL || PLAN_DOCKER_START || PLAN_COMPOSE_PKG || PLAN_BUILDX_PKG )); then
    # Tools such as ss and ip may only exist now: inspect again before going on.
    step "Inspecting the host again with the prerequisites in place"
    compute_names
    detect_all
    if (( ${#BLOCKERS[@]} )); then
      print_findings
      block_exit "New blocking problems were found after installing the prerequisites." \
        "Nothing else was changed. Resolve them and rerun setup.sh."
    fi
    ok "No new problems"
  fi
  ensure_max_map_count
  deploy_wazuh
  install_sentinel
  detect_all
  show_status || { err "Installed, but some health checks failed. Log: $LOG_FILE"; exit 1; }
  say ""
  ok "Done. Log: $LOG_FILE"
}

cmd_guided() {
  header
  say ""
  say "  This guided setup inspects the host first and changes nothing until you confirm."
  if ! is_interactive; then
    die "Guided mode needs a terminal. Use --check, --plan, or --install --yes."
  fi
  local p
  ask p "HTTPS port for the dashboard" "$OPT_PORT"
  [[ $p =~ ^[0-9]+$ ]] && (( p >= 1 && p <= 65535 )) || die "Invalid port: $p"
  OPT_PORT=$p
  inspect
  if (( WAZUH_DEPLOY )); then
    say ""
    say "  No Wazuh manager was found. SENTINEL needs one: it displays the alerts Wazuh writes."
    if confirm "Deploy the official Wazuh $WAZUH_DEPLOY_VERSION single-node stack with Docker (~2.3 GB of images, 8 GB RAM)?"; then
      if ! confirm "Keep Wazuh vulnerability detection enabled (downloads a ~10 GB feed)?"; then OPT_VD=0; fi
      inspect
    else
      OPT_WAZUH=none
      inspect
    fi
  fi
  cmd_install
}

main() {
  ORIG_ARGS=("$@")
  parse_args "$@"
  load_libs
  setup_colors
  trap on_error ERR
  case $CMD in
    help) usage; exit 0 ;;
  esac
  require_root "${ORIG_ARGS[@]}"
  case $CMD in
    check) inspect; cmd_check ;;
    plan) inspect; cmd_plan ;;
    install) inspect; cmd_install ;;
    status) header; inspect; show_status ;;
    guided) cmd_guided ;;
  esac
}

main "$@"
