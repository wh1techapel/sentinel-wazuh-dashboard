# shellcheck shell=bash
# Base packages and Docker. Only runs actions the plan selected.

apt_update_once() {
  (( ${APT_UPDATED:-0} )) && return 0
  run env DEBIAN_FRONTEND=noninteractive apt-get update -q
  APT_UPDATED=1
}

apt_install() {
  apt_update_once
  run env DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends "$@"
}

install_base_packages() {
  (( PLAN_PKGS )) || return 0
  step "Installing base packages: ${MISSING_PKGS[*]}"
  apt_install "${MISSING_PKGS[@]}"
  ok "Installed ${MISSING_PKGS[*]}"
}

# Docker Engine from Docker's official apt repository, as described in
# https://docs.docker.com/engine/install/ubuntu/ (and /debian/).
install_docker() {
  (( PLAN_DOCKER_INSTALL )) || return 0
  step "Installing Docker Engine from download.docker.com"
  local distro=$OS_ID
  [[ $distro == ubuntu || $distro == debian ]] || die "Docker installation is only automated for Ubuntu and Debian."
  apt_install ca-certificates curl
  run install -m 0755 -d /etc/apt/keyrings
  if [[ ! -s /etc/apt/keyrings/docker.asc ]]; then
    run curl -fsSL "https://download.docker.com/linux/$distro/gpg" -o /etc/apt/keyrings/docker.asc
    run chmod a+r /etc/apt/keyrings/docker.asc
  fi
  if [[ ! -e /etc/apt/sources.list.d/docker.sources && ! -e /etc/apt/sources.list.d/docker.list ]]; then
    write_file /etc/apt/sources.list.d/docker.sources 0644 <<EOF || true
Types: deb
URIs: https://download.docker.com/linux/$distro
Suites: $OS_CODENAME
Components: stable
Architectures: $ARCH
Signed-By: /etc/apt/keyrings/docker.asc
EOF
  fi
  APT_UPDATED=0
  apt_install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  run systemctl enable --now docker.service
  ok "Docker $(docker version --format '{{.Server.Version}}' 2>/dev/null) installed and running"
}

start_docker() {
  (( PLAN_DOCKER_START )) || return 0
  step "Starting docker.service"
  run systemctl enable --now docker.service || die "docker.service did not start." "See 'systemctl status docker' and 'journalctl -u docker'."
  ok "docker.service is running"
}

install_docker_plugins() {
  if (( PLAN_COMPOSE_PKG )); then
    step "Installing $COMPOSE_PKG"
    apt_install "$COMPOSE_PKG"
    ok "Docker Compose $(docker compose version --short 2>/dev/null)"
  fi
  if (( PLAN_BUILDX_PKG )); then
    step "Installing $BUILDX_PKG"
    apt_install "$BUILDX_PKG"
    ok "Docker Buildx $(docker buildx version 2>/dev/null | awk '{print $2}')"
  fi
}

# After installing anything Docker-related, inspect again and refuse to
# continue on an engine that does not meet the requirements.
verify_docker_after_install() {
  detect_docker
  if [[ $DOCKER_STATE != ok || $COMPOSE_STATE != ok || $BUILDX_STATE != ok ]]; then
    print_findings
    die "Docker is still not usable after installation (engine: $DOCKER_STATE, compose: $COMPOSE_STATE, buildx: $BUILDX_STATE)." \
      "See the log: $LOG_FILE"
  fi
}
