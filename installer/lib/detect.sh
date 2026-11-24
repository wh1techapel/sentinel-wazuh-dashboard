# shellcheck shell=bash
# Host inspection. Everything in this file is read-only: it only reads files,
# queries Docker, systemd and dpkg, and records what it finds.

declare -ga CMP_ORDER=()
declare -gA CMP_NAME=() CMP_NEED=() CMP_STATE=() CMP_DETAIL=()
declare -ga BLOCKERS=() WARNINGS=() MISSING_PKGS=()

# cmp ID "Display name" required|optional|not-required STATE "details"
# STATE: available | missing | incompatible | conflict | stopped | unhealthy | unverified | n/a
cmp() {
  local id=$1
  [[ -n ${CMP_NAME[$id]+x} ]] || CMP_ORDER+=("$id")
  CMP_NAME[$id]=$2 CMP_NEED[$id]=$3 CMP_STATE[$id]=$4 CMP_DETAIL[$id]=$5
}

# blocker "Problem" "Proposed resolution"
blocker() { BLOCKERS+=("$1"$'\x1f'"$2"); }
warning() { WARNINGS+=("$1"); }

# ---------------------------------------------------------------------------
# System
# ---------------------------------------------------------------------------

detect_system() {
  IS_ROOT=0; [[ $EUID -eq 0 ]] && IS_ROOT=1

  OS_ID=unknown OS_VER='' OS_NAME=unknown OS_CODENAME=''
  if [[ -r /etc/os-release ]]; then
    # shellcheck disable=SC1091
    OS_ID=$(. /etc/os-release && echo "${ID:-unknown}")
    OS_VER=$(. /etc/os-release && echo "${VERSION_ID:-}")
    OS_NAME=$(. /etc/os-release && echo "${PRETTY_NAME:-unknown}")
    OS_CODENAME=$(. /etc/os-release && echo "${UBUNTU_CODENAME:-${VERSION_CODENAME:-}}")
  fi
  case "$OS_ID:$OS_VER" in
    ubuntu:24.04) cmp os "Operating system" required available "$OS_NAME (tested)" ;;
    ubuntu:22.04|debian:12) cmp os "Operating system" required unverified "$OS_NAME (expected to work, not tested)" ;;
    *)
      cmp os "Operating system" required incompatible "$OS_NAME"
      blocker "Unsupported operating system: $OS_NAME." \
        "Use Ubuntu Server 24.04 LTS (tested) or 22.04 / Debian 12. Other systems need a manual installation (see the docs)."
      ;;
  esac

  ARCH=$(dpkg --print-architecture 2>/dev/null || uname -m)
  case $ARCH in
    amd64|x86_64) ARCH=amd64; cmp arch "CPU architecture" required available "amd64 (tested)" ;;
    arm64|aarch64) ARCH=arm64; cmp arch "CPU architecture" required unverified "arm64 (images are multi-arch, not tested)" ;;
    *)
      cmp arch "CPU architecture" required incompatible "$ARCH"
      blocker "Unsupported CPU architecture: $ARCH." "SENTINEL and Wazuh images are published for amd64 and arm64 only."
      ;;
  esac

  if [[ -d /run/systemd/system ]]; then
    cmp systemd "systemd" required available "running as init"
  else
    cmp systemd "systemd" required incompatible "not running as init"
    blocker "systemd is not the init system." "The installer manages docker.service through systemd; use a standard server install."
  fi

  if (( IS_ROOT )); then
    cmp root "Administrative privileges" required available "running as root"
  else
    cmp root "Administrative privileges" required missing "not root"
  fi
}

detect_resources() {
  CPUS=$(nproc 2>/dev/null || echo 1)
  MEM_KB=$(awk '/^MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 0)
  local mem_gib=$(( MEM_KB / 1048576 ))

  # Free space where SENTINEL files and Docker data will live.
  local p=$INSTALL_DIR
  while [[ ! -d $p ]]; do p=$(dirname "$p"); done
  DISK_FREE_KB=$(df -Pk "$p" | awk 'NR==2 {print $4}')
  DOCKER_ROOT=/var/lib/docker
  p=$DOCKER_ROOT
  while [[ ! -d $p ]]; do p=$(dirname "$p"); done
  DOCKER_FREE_KB=$(df -Pk "$p" | awk 'NR==2 {print $4}')

  RES_DETAIL="$CPUS CPU, $(human_gib "$MEM_KB") RAM, $(human_gib "$DOCKER_FREE_KB") free for Docker data"
  # SENTINEL alone: the frontend build needs ~2 GiB RAM; images + build cache ~5 GiB.
  if (( MEM_KB < 1800000 )); then
    cmp resources "System resources" required incompatible "$RES_DETAIL"
    blocker "Not enough memory: $(human_gib "$MEM_KB")." "SENTINEL needs at least 2 GiB RAM to build its images."
  elif (( DOCKER_FREE_KB < 5 * 1048576 )); then
    cmp resources "System resources" required incompatible "$RES_DETAIL"
    blocker "Not enough disk space for Docker data: $(human_gib "$DOCKER_FREE_KB")." "Free at least 5 GiB (SENTINEL only) or 50 GiB (with a new Wazuh stack)."
  else
    cmp resources "System resources" required available "$RES_DETAIL"
  fi
  MEM_GIB=$mem_gib
}

# ---------------------------------------------------------------------------
# Tools
# ---------------------------------------------------------------------------

detect_tools() {
  MISSING_PKGS=()
  local -A pkg_of=([curl]=curl [git]=git [openssl]=openssl [ss]=iproute2 [perl]=perl-base)
  local tool present=() missing=()
  for tool in curl git openssl ss perl; do
    if have "$tool"; then present+=("$tool"); else missing+=("$tool"); MISSING_PKGS+=("${pkg_of[$tool]}"); fi
  done
  if [[ ! -s /etc/ssl/certs/ca-certificates.crt ]]; then
    missing+=("ca-certificates"); MISSING_PKGS+=(ca-certificates)
  fi
  if (( ${#missing[@]} == 0 )); then
    cmp tools "Base tools" required available "$(join_by ' ' "${present[@]}")"
  else
    cmp tools "Base tools" required missing "missing: $(join_by ' ' "${missing[@]}") (apt: $(join_by ' ' "${MISSING_PKGS[@]}"))"
  fi
}

# ---------------------------------------------------------------------------
# Docker
# ---------------------------------------------------------------------------

# Docker Engine 26.0 (API 1.45) added volume sub-path mounts, which SENTINEL
# uses to see only the alerts/ directory of Wazuh's logs volume.
readonly MIN_DOCKER_API=1.45
readonly MIN_COMPOSE=2.24.0

detect_docker() {
  DOCKER_STATE=missing DOCKER_VERSION='' DOCKER_API='' DOCKER_PKG='' COMPOSE_STATE=missing COMPOSE_VERSION=''
  BUILDX_STATE=missing COMPOSE_PKG='' BUILDX_PKG=''
  local bin dockerd
  bin=$(command -v docker 2>/dev/null || true)

  if [[ -z $bin ]]; then
    cmp docker "Docker Engine" required missing "not installed"
    cmp compose "Docker Compose v2" required missing "not installed"
    cmp buildx "Docker Buildx" required missing "not installed"
    local conflicts=() p
    for p in docker.io docker-doc docker-compose docker-compose-v2 podman-docker containerd runc; do
      pkg_installed "$p" && conflicts+=("$p")
    done
    if (( ${#conflicts[@]} )); then
      blocker "Docker is not usable, but packages that conflict with Docker Engine are installed: ${conflicts[*]}." \
        "Docker's install guide asks to remove them first (apt-get remove ${conflicts[*]}). The installer does not remove packages; remove them yourself if nothing else needs them, then rerun."
    fi
    return 0
  fi

  if [[ $bin == /snap/* ]]; then
    DOCKER_STATE=snap
    cmp docker "Docker Engine" required incompatible "snap package ($bin)"
    blocker "Docker is installed as a snap." \
      "The snap's confinement blocks the host paths SENTINEL mounts. Install Docker Engine from Docker's apt repository instead (the installer will not replace it)."
    return 0
  fi

  dockerd=$(command -v dockerd 2>/dev/null || true)
  if [[ -n $dockerd ]]; then
    DOCKER_PKG=$(dpkg-query -S "$(readlink -f "$dockerd")" 2>/dev/null | head -n1 | cut -d: -f1 || true)
  fi
  case $DOCKER_PKG in
    docker-ce) COMPOSE_PKG=docker-compose-plugin BUILDX_PKG=docker-buildx-plugin ;;
    docker.io) COMPOSE_PKG=docker-compose-v2 BUILDX_PKG=docker-buildx ;;
    *) DOCKER_PKG=${DOCKER_PKG:-unknown} ;;
  esac

  if ! systemctl is-active --quiet docker 2>/dev/null; then
    if docker info >/dev/null 2>&1; then
      : # daemon reachable without the systemd unit (rare); continue below
    else
      DOCKER_STATE=stopped
      cmp docker "Docker Engine" required stopped "installed ($DOCKER_PKG), docker.service not running"
      cmp compose "Docker Compose v2" required unverified "daemon not running"
      cmp buildx "Docker Buildx" required unverified "daemon not running"
      return 0
    fi
  fi
  if ! docker info >/dev/null 2>&1; then
    DOCKER_STATE=broken
    cmp docker "Docker Engine" required unhealthy "service active but 'docker info' fails"
    blocker "The Docker daemon does not answer." "Check 'systemctl status docker' and 'journalctl -u docker'. The installer will not restart a failing daemon."
    return 0
  fi

  DOCKER_VERSION=$(docker version --format '{{.Server.Version}}' 2>/dev/null || true)
  DOCKER_API=$(docker version --format '{{.Server.APIVersion}}' 2>/dev/null || true)
  DOCKER_ROOT=$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || echo /var/lib/docker)
  if ver_ge "$DOCKER_API" "$MIN_DOCKER_API"; then
    DOCKER_STATE=ok
    cmp docker "Docker Engine" required available "$DOCKER_VERSION (API $DOCKER_API, package $DOCKER_PKG), daemon running"
  else
    DOCKER_STATE=old
    cmp docker "Docker Engine" required incompatible "$DOCKER_VERSION (API $DOCKER_API) is older than Engine 26.0"
    blocker "Docker Engine $DOCKER_VERSION is too old (needs 26.0 or newer for volume sub-path mounts)." \
      "Upgrade Docker Engine (for docker-ce: apt-get install --only-upgrade docker-ce docker-ce-cli containerd.io). The installer does not upgrade a working Docker on its own."
  fi

  COMPOSE_VERSION=$(docker compose version --short 2>/dev/null || true)
  COMPOSE_VERSION=${COMPOSE_VERSION#v}
  if [[ -z $COMPOSE_VERSION ]]; then
    COMPOSE_STATE=missing
    if [[ -n $COMPOSE_PKG ]]; then
      cmp compose "Docker Compose v2" required missing "plugin not installed (apt: $COMPOSE_PKG)"
    else
      cmp compose "Docker Compose v2" required missing "plugin not installed"
      blocker "Docker Compose v2 is missing and Docker comes from an unknown source ($DOCKER_PKG)." \
        "Install the Compose v2 plugin for your Docker distribution, then rerun."
    fi
  elif ver_ge "$COMPOSE_VERSION" "$MIN_COMPOSE"; then
    COMPOSE_STATE=ok
    cmp compose "Docker Compose v2" required available "$COMPOSE_VERSION"
  else
    COMPOSE_STATE=old
    cmp compose "Docker Compose v2" required incompatible "$COMPOSE_VERSION (needs $MIN_COMPOSE or newer)"
    blocker "Docker Compose $COMPOSE_VERSION is too old." "Upgrade the Compose plugin ($COMPOSE_PKG) to $MIN_COMPOSE or newer."
  fi

  local bx
  bx=$(docker buildx version 2>/dev/null | awk '{print $2}' || true)
  if [[ -n $bx ]]; then
    BUILDX_STATE=ok
    cmp buildx "Docker Buildx" required available "${bx#v}"
  else
    BUILDX_STATE=missing
    cmp buildx "Docker Buildx" required missing "plugin not installed${BUILDX_PKG:+ (apt: $BUILDX_PKG)}"
    [[ -n $BUILDX_PKG ]] || blocker "Docker Buildx is missing and Docker comes from an unknown source." "Install the buildx plugin for your Docker distribution."
  fi
}

docker_ok() { [[ $DOCKER_STATE == ok ]]; }

# ---------------------------------------------------------------------------
# Wazuh
# ---------------------------------------------------------------------------

# mount_of CONTAINER DEST -> "type|name|source" of the mount at DEST, if any.
mount_of() {
  docker inspect --format '{{range .Mounts}}{{.Type}}|{{.Name}}|{{.Source}}|{{.Destination}}{{"\n"}}{{end}}' "$1" 2>/dev/null \
    | awk -F'|' -v d="$2" '$4 == d {print $1 "|" $2 "|" $3; exit}'
}

detect_wazuh() {
  WAZUH_MODE=none WAZUH_STATE=missing WAZUH_VERSION='' WAZUH_CONTAINER='' WAZUH_PROJECT='' WAZUH_PROJECT_DIR=''
  WAZUH_LOGS_KIND='' WAZUH_LOGS_REF='' WAZUH_LOGS_PATH='' WAZUH_ETC_KIND='' WAZUH_ETC_REF='' WAZUH_ETC_PATH=''
  WAZUH_GID='' WAZUH_DEPLOY=0
  local -a running=() stopped=()
  local line id name image state

  if docker_ok; then
    while IFS='|' read -r id name image state; do
      [[ -n $id ]] || continue
      if [[ -n ${OPT_WAZUH_CONTAINER:-} && $name != "$OPT_WAZUH_CONTAINER" ]]; then continue; fi
      if [[ $state == running ]]; then running+=("$name|$image"); else stopped+=("$name|$image|$state"); fi
    done < <(docker ps -a --format '{{.ID}}|{{.Names}}|{{.Image}}|{{.State}}' 2>/dev/null | awk -F'|' '$3 ~ /wazuh-manager/')
  fi

  local native=0 native_active=0 native_ver=''
  if [[ -x /var/ossec/bin/wazuh-control ]] && pkg_installed wazuh-manager; then
    native=1
    systemctl is-active --quiet wazuh-manager 2>/dev/null && native_active=1
    native_ver=$(/var/ossec/bin/wazuh-control info -v 2>/dev/null || true)
    native_ver=${native_ver#v}
  fi

  if (( ${#running[@]} > 1 )); then
    WAZUH_STATE=conflict
    cmp wazuh "Wazuh manager" required conflict "${#running[@]} manager containers are running"
    blocker "Several Wazuh manager containers are running: $(printf '%s ' "${running[@]%%|*}")." \
      "Choose one with --wazuh-container NAME."
    return 0
  fi

  if (( ${#running[@]} == 1 )); then
    WAZUH_MODE=docker
    WAZUH_CONTAINER=${running[0]%%|*}
    image=${running[0]#*|}
    WAZUH_VERSION=${image##*:}
    WAZUH_PROJECT=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$WAZUH_CONTAINER" 2>/dev/null || true)
    WAZUH_PROJECT_DIR=$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$WAZUH_CONTAINER" 2>/dev/null || true)
    local health
    health=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$WAZUH_CONTAINER" 2>/dev/null || echo unknown)
    local m
    m=$(mount_of "$WAZUH_CONTAINER" /var/ossec/logs)
    IFS='|' read -r WAZUH_LOGS_KIND WAZUH_LOGS_REF WAZUH_LOGS_PATH <<<"$m"
    m=$(mount_of "$WAZUH_CONTAINER" /var/ossec/etc)
    IFS='|' read -r WAZUH_ETC_KIND WAZUH_ETC_REF WAZUH_ETC_PATH <<<"$m"
    [[ $WAZUH_LOGS_KIND == bind ]] && WAZUH_LOGS_REF=$WAZUH_LOGS_PATH
    [[ $WAZUH_ETC_KIND == bind ]] && WAZUH_ETC_REF=$WAZUH_ETC_PATH

    if [[ -z $WAZUH_LOGS_KIND || -z $WAZUH_ETC_KIND ]]; then
      WAZUH_STATE=incompatible
      cmp wazuh "Wazuh manager" required incompatible "container $WAZUH_CONTAINER keeps /var/ossec/logs or /var/ossec/etc inside the container"
      blocker "The Wazuh manager container $WAZUH_CONTAINER has no volume for /var/ossec/logs or /var/ossec/etc." \
        "SENTINEL reads alerts.json and client.keys from those volumes. Recreate the manager with the official wazuh-docker volumes (keep a backup first)."
      return 0
    fi
    WAZUH_GID=$(stat -c %g "$WAZUH_LOGS_PATH/alerts" 2>/dev/null || true)
    local detail="docker container $WAZUH_CONTAINER, $image${WAZUH_PROJECT:+, compose project $WAZUH_PROJECT}, health: $health"
    if [[ $health == unhealthy ]]; then
      WAZUH_STATE=unhealthy
      cmp wazuh "Wazuh manager" required unhealthy "$detail"
      blocker "The Wazuh manager container $WAZUH_CONTAINER is unhealthy." \
        "Investigate with 'docker logs $WAZUH_CONTAINER'. The installer does not restart or modify an existing Wazuh deployment."
      return 0
    fi
    if [[ ! -e $WAZUH_LOGS_PATH/alerts/alerts.json ]]; then
      WAZUH_STATE=unverified
      cmp wazuh "Wazuh manager" required unverified "$detail; alerts.json not found yet"
      warning "Wazuh has not written alerts.json yet (new installation?). SENTINEL will show data once alerts arrive."
    else
      WAZUH_STATE=ok
      cmp wazuh "Wazuh manager" required available "$detail"
    fi
    if (( native_active )); then
      warning "A native wazuh-manager service is also active. SENTINEL will read the Docker manager ($WAZUH_CONTAINER)."
    fi
  elif (( native_active )); then
    WAZUH_MODE=native WAZUH_VERSION=$native_ver
    WAZUH_LOGS_KIND=bind WAZUH_LOGS_PATH=/var/ossec/logs WAZUH_LOGS_REF=/var/ossec/logs
    WAZUH_ETC_KIND=bind WAZUH_ETC_PATH=/var/ossec/etc WAZUH_ETC_REF=/var/ossec/etc
    WAZUH_GID=$(getent group wazuh | cut -d: -f3 || true)
    if [[ -e /var/ossec/logs/alerts/alerts.json ]]; then
      WAZUH_STATE=ok
      cmp wazuh "Wazuh manager" required available "native package wazuh-manager $WAZUH_VERSION, service active"
    else
      WAZUH_STATE=unverified
      cmp wazuh "Wazuh manager" required unverified "native $WAZUH_VERSION, alerts.json not found yet"
      warning "Wazuh has not written alerts.json yet. SENTINEL will show data once alerts arrive."
    fi
    if [[ -z $WAZUH_GID ]]; then
      WAZUH_STATE=incompatible
      blocker "The native Wazuh manager has no 'wazuh' group." "This is unexpected for the official package; check the installation."
    fi
  elif (( ${#stopped[@]} > 0 )); then
    WAZUH_STATE=stopped
    local s=${stopped[0]}
    cmp wazuh "Wazuh manager" required stopped "container ${s%%|*} is ${s##*|}"
    blocker "A Wazuh manager container exists but is not running (${s%%|*})." \
      "Start your Wazuh stack first (e.g. 'docker compose up -d' in its directory). The installer does not start or modify an existing Wazuh deployment."
    return 0
  elif (( native )); then
    WAZUH_STATE=stopped
    cmp wazuh "Wazuh manager" required stopped "native wazuh-manager $native_ver installed, service not active"
    blocker "The native wazuh-manager service is installed but not running." \
      "Start it with 'systemctl start wazuh-manager' if this is intended, or remove it before deploying Wazuh with Docker. The installer will not deploy a second manager next to it."
    return 0
  fi

  if [[ $WAZUH_MODE != none ]]; then
    if [[ $WAZUH_VERSION == "$WAZUH_TESTED_VERSION" ]]; then
      :
    elif [[ $WAZUH_VERSION =~ ^4\. ]] && ver_ge "$WAZUH_VERSION" 4.8.0; then
      warning "Wazuh $WAZUH_VERSION is not the version tested with SENTINEL ($WAZUH_TESTED_VERSION). The alerts.json format is stable across 4.x; it will be used as is (no upgrade)."
      CMP_DETAIL[wazuh]+=" (untested version)"
    elif [[ -n $WAZUH_VERSION ]] && [[ ! $WAZUH_VERSION =~ ^[0-9] ]]; then
      warning "Could not read the Wazuh version from '$WAZUH_VERSION'."
    else
      CMP_STATE[wazuh]=incompatible
      blocker "Wazuh $WAZUH_VERSION is older than 4.8." "Upgrade Wazuh following the official upgrade guide; the installer never upgrades Wazuh."
    fi
    return 0
  fi

  # No manager found.
  case ${OPT_WAZUH:-auto} in
    none)
      cmp wazuh "Wazuh manager" required missing "not found"
      blocker "No Wazuh manager was found and --wazuh none was given." \
        "SENTINEL only displays alerts that a Wazuh manager writes. Install Wazuh first, or rerun with --wazuh deploy."
      ;;
    *)
      WAZUH_DEPLOY=1
      cmp wazuh "Wazuh manager" required missing "not found; will deploy official wazuh-docker single-node v$WAZUH_DEPLOY_VERSION"
      ;;
  esac
}

detect_wazuh_deploy_prereqs() {
  (( WAZUH_DEPLOY )) || return 0
  MAX_MAP_COUNT=$(cat /proc/sys/vm/max_map_count 2>/dev/null || echo 0)
  if (( MAX_MAP_COUNT >= 262144 )); then
    cmp sysctl "vm.max_map_count" required available "$MAX_MAP_COUNT"
  else
    cmp sysctl "vm.max_map_count" required missing "$MAX_MAP_COUNT (Wazuh indexer needs 262144)"
  fi
  # Official single-node minimum: 4 CPU, 8 GB RAM, 50 GB disk.
  if (( CPUS < 4 || MEM_KB < 7600000 )); then
    blocker "This host has $CPUS CPU / $(human_gib "$MEM_KB") RAM; a Wazuh single-node stack needs at least 4 CPU and 8 GB RAM." \
      "Use a larger host for Wazuh, or point SENTINEL at an existing Wazuh manager on this host."
  fi
  if (( DOCKER_FREE_KB < 20 * 1048576 )); then
    blocker "Only $(human_gib "$DOCKER_FREE_KB") free for Docker data; a Wazuh stack needs far more (official minimum 50 GB)." \
      "Free disk space or extend the volume, then rerun."
  elif (( DOCKER_FREE_KB < 50 * 1048576 )); then
    warning "$(human_gib "$DOCKER_FREE_KB") free for Docker data is below Wazuh's 50 GB minimum.$( (( OPT_VD )) && echo ' Vulnerability detection alone downloads a feed of ~10 GB; consider --no-vulnerability-detection.')"
  fi
  if [[ -e $WAZUH_DIR ]] && [[ -n $(ls -A "$WAZUH_DIR" 2>/dev/null) ]] && [[ ! -f $WAZUH_DIR/single-node/docker-compose.yml ]]; then
    blocker "$WAZUH_DIR already exists and is not a wazuh-docker checkout." "Choose another location with --wazuh-dir, or move the directory away."
  fi
}

# ---------------------------------------------------------------------------
# SENTINEL
# ---------------------------------------------------------------------------

sn_containers() {
  docker ps -a --filter "label=com.docker.compose.project=$COMPOSE_PROJECT" \
    --format '{{.Names}}' 2>/dev/null | sort
}

# container_health NAME -> "running/healthy", "exited/none", ...
container_health() {
  docker inspect --format '{{.State.Status}}/{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$1" 2>/dev/null || echo "missing/none"
}

detect_sentinel() {
  SN_STATE=absent SN_PORT_ACTUAL='' SN_VERSION=$SENTINEL_BUILD SN_IMAGES=0 SN_FRONTEND=''
  SN_HAS_ENV=0 SN_HAS_COMPOSE=0
  [[ -f $INSTALL_DIR/.env ]] && SN_HAS_ENV=1
  [[ -f $INSTALL_DIR/docker-compose.yml ]] && SN_HAS_COMPOSE=1
  if (( SN_HAS_ENV )); then
    SN_VERSION=$(env_get "$INSTALL_DIR/.env" SENTINEL_VERSION || echo "$SENTINEL_BUILD")
  fi
  if ! docker_ok; then
    if (( SN_HAS_ENV || SN_HAS_COMPOSE )); then
      cmp sentinel "SENTINEL services" required unverified "files in $INSTALL_DIR, Docker not usable"
    else
      cmp sentinel "SENTINEL services" required missing "not installed"
    fi
    return 0
  fi

  if docker image inspect "project-sentinel-backend:$SN_VERSION" >/dev/null 2>&1 &&
     docker image inspect "project-sentinel-frontend:$SN_VERSION" >/dev/null 2>&1; then
    SN_IMAGES=1
  fi

  local names=() n st total=0 healthy=0 nrun=0 bad=()
  mapfile -t names < <(sn_containers)
  for n in "${names[@]}"; do
    [[ -n $n ]] || continue
    total=$((total + 1))
    st=$(container_health "$n")
    [[ $st == running/* ]] && nrun=$((nrun + 1))
    if [[ $st == running/healthy ]]; then healthy=$((healthy + 1)); else bad+=("$n=$st"); fi
    [[ $n == *sentinel-frontend* ]] && SN_FRONTEND=$n
  done
  if [[ -n $SN_FRONTEND ]]; then
    SN_PORT_ACTUAL=$(docker port "$SN_FRONTEND" 8443/tcp 2>/dev/null | head -n1 | awk -F: '{print $NF}' || true)
  fi

  if (( total == 0 )); then
    if (( SN_HAS_ENV || SN_HAS_COMPOSE )); then
      SN_STATE=partial
      cmp sentinel "SENTINEL services" required missing "configuration in $INSTALL_DIR, no containers"
    else
      SN_STATE=absent
      cmp sentinel "SENTINEL services" required missing "not installed"
    fi
  elif (( healthy == total && total >= 3 )); then
    SN_STATE=healthy
    cmp sentinel "SENTINEL services" required available "build $SN_VERSION, $healthy/$total containers healthy, HTTPS port ${SN_PORT_ACTUAL:-?}"
  elif (( nrun < total )); then
    SN_STATE=stopped
    cmp sentinel "SENTINEL services" required stopped "$nrun/$total containers running: ${bad[*]}"
  else
    local starting=0 b
    for b in "${bad[@]}"; do [[ $b == *starting ]] && starting=1; done
    if (( starting )); then
      SN_STATE=starting
      cmp sentinel "SENTINEL services" required unverified "containers still starting: ${bad[*]}"
    else
      SN_STATE=unhealthy
      cmp sentinel "SENTINEL services" required unhealthy "${bad[*]}"
    fi
  fi

  if (( SN_HAS_ENV )); then
    local ver
    ver=$(env_get "$INSTALL_DIR/.env" SENTINEL_VERSION || true)
    if [[ -n $ver && $ver != "$SENTINEL_BUILD" ]]; then
      warning "Installed SENTINEL build is $ver; this installer ships $SENTINEL_BUILD. The installed build is kept (no automatic upgrade)."
    fi
  fi
}

# ---------------------------------------------------------------------------
# Ports, network, reverse proxy, firewall
# ---------------------------------------------------------------------------

# port_owner tcp|udp PORT -> "process" (and container if docker-proxy) or empty.
port_owner() {
  local proto=$1 port=$2 flags line proc cname
  [[ $proto == udp ]] && flags=-Hlunp || flags=-Hltnp
  line=$(ss $flags "sport = :$port" 2>/dev/null | head -n1 || true)
  [[ -n $line ]] || return 0
  proc=$(grep -o 'users:(("[^"]*"' <<<"$line" | head -n1 | cut -d'"' -f2 || true)
  proc=${proc:-unknown process}
  if [[ $proc == docker-proxy* ]] && docker_ok; then
    cname=$(docker ps --filter "publish=$port" --format '{{.Names}}' 2>/dev/null | head -n1 || true)
    [[ -n $cname ]] && proc="container $cname"
  elif [[ $proc == dockerd ]] && docker_ok; then
    cname=$(docker ps --filter "publish=$port" --format '{{.Names}}' 2>/dev/null | head -n1 || true)
    [[ -n $cname ]] && proc="container $cname"
  fi
  printf '%s' "$proc"
}

detect_ports() {
  local port=$OPT_PORT owner
  [[ $SN_STATE != absent && $SN_STATE != partial && -n $SN_PORT_ACTUAL ]] && port=$SN_PORT_ACTUAL
  SN_PORT=$port
  owner=$(port_owner tcp "$port")
  if [[ -z $owner ]]; then
    cmp port "Dashboard port $port/tcp" required available "free"
  elif [[ $owner == "container $COMPOSE_PROJECT-sentinel-frontend"* || $owner == "container ${SN_FRONTEND:-__none__}" ]]; then
    cmp port "Dashboard port $port/tcp" required available "used by SENTINEL ($owner)"
  else
    cmp port "Dashboard port $port/tcp" required conflict "in use by $owner"
    blocker "Port $port/tcp is already used by $owner." \
      "Stop that service, or choose another dashboard port with --port (e.g. --port 9443). The installer does not stop other services."
  fi

  if (( WAZUH_DEPLOY )); then
    local spec proto p used=()
    for spec in 443/tcp 1514/tcp 1515/tcp 514/udp 55000/tcp 9200/tcp; do
      p=${spec%/*} proto=${spec#*/}
      owner=$(port_owner "$proto" "$p")
      [[ -n $owner ]] && used+=("$spec ($owner)")
    done
    if (( ${#used[@]} )); then
      cmp wazuh_ports "Wazuh ports" required conflict "in use: ${used[*]}"
      blocker "Ports needed by a new Wazuh stack are in use: ${used[*]}." \
        "Free them, or install Wazuh yourself and rerun the installer to connect SENTINEL to it."
    else
      cmp wazuh_ports "Wazuh ports" required available "443, 1514, 1515, 514/udp free; 9200 and 55000 will bind to 127.0.0.1"
    fi
  fi
}

detect_network() {
  SN_SUBNET=''
  if (( SN_HAS_ENV )); then
    SN_SUBNET=$(env_get "$INSTALL_DIR/.env" SENTINEL_SUBNET || true)
  fi
  if docker_ok; then
    local proj
    if docker network inspect sentinel-net >/dev/null 2>&1; then
      proj=$(docker network inspect --format '{{index .Labels "com.docker.compose.project"}}' sentinel-net 2>/dev/null || true)
      if [[ $proj == "$COMPOSE_PROJECT" ]]; then
        [[ -n $SN_SUBNET ]] || SN_SUBNET=$(docker network inspect --format '{{range .IPAM.Config}}{{.Subnet}}{{end}}' sentinel-net 2>/dev/null || true)
        cmp network "Docker network sentinel-net" required available "$SN_SUBNET (existing)"
        return 0
      fi
      cmp network "Docker network sentinel-net" required conflict "exists and belongs to '${proj:-another owner}'"
      blocker "A Docker network named sentinel-net already exists and is not managed by SENTINEL." \
        "Rename or remove that network (docker network rm sentinel-net) if it is unused, then rerun."
      return 0
    fi
  fi
  [[ -n $SN_SUBNET ]] || SN_SUBNET=$(pick_subnet)
  if [[ -z $SN_SUBNET ]]; then
    cmp network "Docker network sentinel-net" required conflict "no free /24 found in 172.30.10-60.0"
    blocker "No free private /24 subnet for the SENTINEL network." "Set one with --subnet A.B.C.0/24."
  else
    cmp network "Docker network sentinel-net" required missing "will create on $SN_SUBNET"
  fi
}

used_subnets() {
  if docker_ok; then
    docker network ls -q 2>/dev/null | xargs -r docker network inspect --format '{{range .IPAM.Config}}{{.Subnet}} {{end}}' 2>/dev/null | tr ' ' '\n' | grep -E '^[0-9.]+/[0-9]+$' || true
  fi
  ip -4 route show 2>/dev/null | awk '$1 ~ /\// {print $1}' || true
  ip -4 -o addr show 2>/dev/null | awk '{print $4}' || true
}

pick_subnet() {
  if [[ -n ${OPT_SUBNET:-} ]]; then echo "$OPT_SUBNET"; return 0; fi
  local used i cand u clash
  used=$(used_subnets | sort -u)
  for i in $(seq 10 60); do
    cand="172.30.$i.0/24" clash=0
    while read -r u; do
      [[ -n $u ]] || continue
      if cidr_overlap "$cand" "$u"; then clash=1; break; fi
    done <<<"$used"
    (( clash )) || { echo "$cand"; return 0; }
  done
}

detect_proxy() {
  local active=() p
  if have nginx; then
    local st=inactive valid=unknown
    systemctl is-active --quiet nginx 2>/dev/null && st=active
    if (( IS_ROOT )); then
      if nginx -t >/dev/null 2>&1; then valid="config valid (nginx -t)"; else valid="config INVALID (nginx -t fails)"; fi
    fi
    active+=("nginx ($st, $valid)")
    [[ $valid == *INVALID* ]] && warning "Host nginx has an invalid configuration (nginx -t fails). SENTINEL does not use it and leaves it untouched."
  fi
  for p in apache2 caddy haproxy traefik; do
    systemctl is-active --quiet "$p" 2>/dev/null && active+=("$p (active)")
  done
  if (( ${#active[@]} )); then
    cmp proxy "Host reverse proxy" not-required available "$(join_by ', ' "${active[@]}"); left untouched"
  else
    cmp proxy "Host reverse proxy" not-required n/a "none; SENTINEL ships its own nginx (TLS) container"
  fi
}

detect_firewall() {
  FW_NOTE=''
  if have ufw && (( IS_ROOT )); then
    local st
    st=$(ufw status 2>/dev/null | head -n1 || true)
    if [[ $st == *active* && $st != *inactive* ]]; then
      FW_NOTE="UFW is active. Docker-published ports bypass UFW rules, so restrict access to port $OPT_PORT with your network firewall or DOCKER-USER rules."
      cmp firewall "Firewall" optional available "ufw active"
      return 0
    fi
  fi
  cmp firewall "Firewall" optional n/a "no host firewall changes are made"
}

detect_certs() {
  local crt=$INSTALL_DIR/certs/sentinel.pem key=$INSTALL_DIR/certs/sentinel-key.pem
  CERT_STATE=missing
  if [[ -n ${OPT_CERT:-} ]]; then
    if ! openssl x509 -in "$OPT_CERT" -noout 2>/dev/null; then
      cmp tls "TLS certificate" required incompatible "--cert $OPT_CERT is not a PEM certificate"
      blocker "--cert $OPT_CERT is not a readable PEM certificate." "Pass a PEM file (full chain) with --cert and its key with --key."
      return 0
    fi
    if [[ -z ${OPT_KEY:-} ]] || ! cert_key_match "$OPT_CERT" "$OPT_KEY"; then
      cmp tls "TLS certificate" required incompatible "--key does not match --cert"
      blocker "The key given with --key does not match --cert." "Pass the private key that belongs to the certificate."
      return 0
    fi
    CERT_STATE=provided
    cmp tls "TLS certificate" required available "provided: $OPT_CERT"
    return 0
  fi
  if [[ -f $crt && -f $key ]]; then
    if ! cert_key_match "$crt" "$key"; then
      CERT_STATE=bad
      cmp tls "TLS certificate" required incompatible "$crt does not match its key"
      blocker "The existing SENTINEL certificate and key do not match." "Replace them (backup first) or pass --cert/--key."
    elif ! openssl x509 -in "$crt" -noout -checkend 0 >/dev/null 2>&1; then
      CERT_STATE=expired
      cmp tls "TLS certificate" required incompatible "$crt has expired"
      blocker "The SENTINEL TLS certificate has expired." "Provide a new one with --cert/--key (the old files are backed up)."
    else
      CERT_STATE=ok
      local end
      end=$(openssl x509 -in "$crt" -noout -enddate 2>/dev/null | cut -d= -f2)
      cmp tls "TLS certificate" required available "existing, valid until $end"
      openssl x509 -in "$crt" -noout -checkend $((30 * 86400)) >/dev/null 2>&1 || warning "The SENTINEL TLS certificate expires within 30 days ($end)."
    fi
  else
    cmp tls "TLS certificate" required missing "will create a local CA and a server certificate"
  fi
}

cert_key_match() {
  local a b
  a=$(openssl x509 -in "$1" -noout -pubkey 2>/dev/null | openssl sha256 2>/dev/null) || return 1
  b=$(openssl pkey -in "$2" -pubout 2>/dev/null | openssl sha256 2>/dev/null) || return 1
  [[ -n $a && $a == "$b" ]]
}

# ---------------------------------------------------------------------------

detect_all() {
  CMP_ORDER=() BLOCKERS=() WARNINGS=() MISSING_PKGS=()
  CMP_NAME=() CMP_NEED=() CMP_STATE=() CMP_DETAIL=()
  detect_system
  detect_resources
  detect_tools
  detect_docker
  detect_wazuh
  detect_wazuh_deploy_prereqs
  detect_sentinel
  detect_ports
  detect_network
  detect_certs
  detect_proxy
  detect_firewall
  cmp thingsboard "ThingsBoard / IoT Shield" not-required n/a "not used by SENTINEL; not inspected or changed"
}

print_inventory() {
  local id need state color label
  printf '\n  %-30s %-13s %-13s %s\n' "Component" "Need" "Status" "Details"
  printf '  %-30s %-13s %-13s %s\n' "---------" "----" "------" "-------"
  for id in "${CMP_ORDER[@]}"; do
    need=${CMP_NEED[$id]} state=${CMP_STATE[$id]}
    case $state in
      available) color=$C_GRN label="available" ;;
      missing) color=$C_YLW label="missing" ;;
      stopped) color=$C_YLW label="stopped" ;;
      unverified) color=$C_CYN label="not verified" ;;
      n/a) color=$C_DIM label="-" ;;
      *) color=$C_RED label=$state ;;
    esac
    printf '  %-30s %-13s %s%-13s%s %s\n' "${CMP_NAME[$id]}" "$need" "$color" "$label" "$C_RST" "${CMP_DETAIL[$id]}"
    log "inventory: ${CMP_NAME[$id]} | $need | $label | ${CMP_DETAIL[$id]}"
  done
}

print_findings() {
  local b w
  if (( ${#WARNINGS[@]} )); then
    title "Warnings"
    for w in "${WARNINGS[@]}"; do warn "$w"; done
  fi
  if (( ${#BLOCKERS[@]} )); then
    title "Blocking problems (nothing will be changed until they are resolved)"
    for b in "${BLOCKERS[@]}"; do
      err "${b%%$'\x1f'*}"
      hint "Resolution: ${b#*$'\x1f'}"
    done
  fi
}
