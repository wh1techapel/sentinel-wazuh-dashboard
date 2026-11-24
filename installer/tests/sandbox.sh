#!/usr/bin/env bash
# Disposable test hosts for setup.sh.
#
# Each sandbox is a privileged Ubuntu 24.04 container running systemd with its
# own Docker daemon inside (image and container data on dedicated volumes,
# because overlayfs cannot be stacked on the sandbox's own overlay root), its own network, no
# published ports, and memory/CPU limits so the machine running the tests is
# protected. AppArmor is reported as disabled inside the sandbox so the nested
# Docker never loads profiles into the shared kernel.
#
#   sudo tests/sandbox.sh image            build the base image
#   sudo tests/sandbox.sh create NAME      start a fresh sandbox
#   sudo tests/sandbox.sh exec NAME CMD..  run a command inside as root
#   sudo tests/sandbox.sh push NAME        copy the installer to /root/sentinel-installer
#   sudo tests/sandbox.sh destroy NAME     remove the sandbox and its Docker volume
set -Eeuo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
ROOT=$(dirname "$HERE")
IMAGE=sentinel-sbx:noble
NET=sentinel-sbx-net
SUBNET=10.250.0.0/24
STATE=$HERE/.state
mkdir -p "$STATE"

image() {
  local ctx=$STATE/image
  mkdir -p "$ctx"
  cat >"$ctx/Dockerfile" <<'EOF'
FROM ubuntu:24.04
ENV container=docker DEBIAN_FRONTEND=noninteractive
# A minimal server: systemd, networking tools. No curl, git or openssl, so the
# installer's own package handling is exercised.
RUN apt-get update \
 && apt-get install -y --no-install-recommends systemd systemd-sysv dbus iproute2 kmod procps less \
 && apt-get clean && rm -rf /var/lib/apt/lists/* \
 && systemctl mask systemd-udevd.service systemd-udevd-kernel.socket systemd-udevd-control.socket \
      getty.target console-getty.service systemd-firstboot.service systemd-resolved.service
STOPSIGNAL SIGRTMIN+3
CMD ["/sbin/init"]
EOF
  docker build -q -t "$IMAGE" "$ctx"
}

ensure_net() {
  docker network inspect "$NET" >/dev/null 2>&1 ||
    docker network create --driver bridge --subnet "$SUBNET" --label sentinel-test=1 "$NET" >/dev/null
}

create() {
  local name=$1
  docker image inspect "$IMAGE" >/dev/null 2>&1 || image
  ensure_net
  printf 'N\n' >"$STATE/apparmor-disabled"
  docker run -d --name "$name" --hostname "$name" \
    --label sentinel-test=1 \
    --privileged --cgroupns=private \
    --memory 6g --memory-swap 6g --cpus 4 --pids-limit 4096 \
    --tmpfs /run --tmpfs /run/lock \
    -v "$STATE/apparmor-disabled:/sys/module/apparmor/parameters/enabled:ro" \
    --mount "type=volume,source=$name-docker,target=/var/lib/docker,volume-label=sentinel-test=1" \
    --mount "type=volume,source=$name-containerd,target=/var/lib/containerd,volume-label=sentinel-test=1" \
    --network "$NET" \
    --dns 1.1.1.1 --dns 8.8.8.8 \
    "$IMAGE" >/dev/null
  local i st
  for i in $(seq 1 60); do
    st=$(docker exec "$name" systemctl is-system-running 2>/dev/null || true)
    if [[ $st == running || $st == degraded ]]; then
      echo "sandbox $name is up"
      return 0
    fi
    sleep 1
  done
  echo "sandbox $name did not finish booting" >&2
  docker exec "$name" systemctl --failed --no-pager >&2 || true
  return 1
}

push() {
  local name=$1
  docker exec "$name" rm -rf /root/sentinel-installer
  tar -C "$ROOT" --exclude=tests/.state --exclude=tests/results -cf - . |
    docker exec -i "$name" sh -c 'mkdir -p /root/sentinel-installer && tar -C /root/sentinel-installer -xf -'
}

sexec() {
  local name=$1; shift
  docker exec -i "$name" "$@"
}

destroy() {
  local name=$1
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker volume rm "$name-docker" "$name-containerd" >/dev/null 2>&1 || true
  echo "sandbox $name removed"
}

case ${1:-} in
  image) image ;;
  create) create "$2" ;;
  push) push "$2" ;;
  exec) shift; sexec "$@" ;;
  destroy) destroy "$2" ;;
  *) sed -n '2,15p' "$0"; exit 64 ;;
esac
