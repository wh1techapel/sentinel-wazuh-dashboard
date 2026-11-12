#!/usr/bin/env bash
# SENTINEL Academy installer — permanent deployment of the Academy stack.
#
# Builds thin Academy images over the pinned production base (build 2e59b5f-13), generates
# secrets and a TLS certificate, lays out persistent data directories with the right owners,
# brings the stack up (compose project sentinel-academy), and (optionally) installs the boot,
# watchdog and backup systemd units.
#
#   sudo ./install-academy.sh --check      inspect the host (read-only)
#   sudo ./install-academy.sh --plan       show what --install would do (read-only)
#   sudo ./install-academy.sh --install    install (asks to confirm; add --yes to skip)
#   sudo ./install-academy.sh --status     health of an existing installation (read-only)
#   sudo ./install-academy.sh --backup-now run a backup now (needs an existing installation)
#   sudo ./install-academy.sh --uninstall  stop and remove the stack (keeps data unless --purge)
#
# It never touches the production project-sentinel or wazuh stacks, never deletes their volumes,
# and never rewrites an existing Academy configuration (.env). --check, --plan and --status
# change nothing.
#
# Exit codes: 0 ok, 1 error, 2 blocked by a conflict (nothing changed), 3 cancelled, 64 usage.
set -Eeuo pipefail
umask 022

readonly INSTALLER_VERSION=1.0.0
readonly BASE_BACKEND=project-sentinel-backend:2e59b5f-13
readonly BASE_FRONTEND=project-sentinel-frontend:2e59b5f-13
readonly WAZUH_IMAGE=wazuh/wazuh-manager:4.14.8
readonly PROJECT=sentinel-academy
# Fixed uids/gids from the images (same as the tested test-stack).
readonly UID_NODE=1000 GID_WAZUH=999 UID_ENGINE=999 UID_NOBODY=65534

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
readonly SCRIPT_DIR
# Default source = the worktree this script ships in (tools/project-sentinel).
DEFAULT_SRC=$(cd "$SCRIPT_DIR/../.." && pwd)

# --- options -----------------------------------------------------------------
CMD=help
OPT_YES=0 OPT_COLOR=1
OPT_DIR=/opt/sentinel-academy
OPT_PORT=8444
OPT_BIND=0.0.0.0
OPT_SUBNET=172.31.47.0/24
OPT_ADMIN_USER=admin
OPT_HOSTNAMES=''
OPT_LOCATION='-7.4333,109.2333,Purwokerto,Indonesia'
OPT_CERT='' OPT_KEY=''
OPT_SRC=$DEFAULT_SRC
OPT_SYSTEMD=1
OPT_FIREWALL_APPLY=0
OPT_LAN_CIDR=''
OPT_PURGE=0

usage() {
  cat <<EOF
SENTINEL Academy installer $INSTALLER_VERSION
  (Academy images built over base $BASE_BACKEND / $BASE_FRONTEND, Wazuh $WAZUH_IMAGE)

Usage: sudo ./install-academy.sh COMMAND [OPTIONS]

Commands:
  --check        Inspect the host and list every prerequisite (read-only).
  --plan         Inspect and show the actions --install would take (read-only).
  --install      Run the plan. Asks for confirmation unless --yes is given.
  --status       Health of an existing installation (read-only).
  --backup-now   Run a backup immediately (needs an existing installation).
  --uninstall    Stop and remove the stack. Keeps data and volumes unless --purge.
  -h, --help     Show this help.

Options:
  -y, --yes               Answer yes to the confirmation (non-interactive).
  --dir DIR               Install directory (default $OPT_DIR).
  --port N                HTTPS port for the dashboard (default $OPT_PORT).
  --bind ADDR             Host address to publish the port on (default $OPT_BIND;
                          use 127.0.0.1 for a loopback test install).
  --subnet CIDR           Private /24 for the Academy bridge network (default $OPT_SUBNET).
  --admin-user NAME       First admin user name (default $OPT_ADMIN_USER).
  --hostnames LIST        Extra names/IPs for the certificate and allowed origins, comma-separated
                          (e.g. the LAN hostname and the Tailscale MagicDNS name).
  --location LAT,LON,CITY,COUNTRY
                          Server marker on the threat map (default Purwokerto).
  --cert FILE --key FILE  Use your own TLS certificate (PEM) instead of a local CA.
  --source DIR            Academy source checkout (default this worktree: $DEFAULT_SRC).
  --no-systemd            Do not install the boot/watchdog/backup systemd units
                          (use for a loopback test install).
  --lan-cidr CIDR         LAN subnet allowed through the firewall snippet (e.g. 10.10.20.0/24).
  --apply-firewall        Apply the firewall rules with ufw (default: only write + print them).
  --purge                 With --uninstall: also delete data directories and volumes.
  --no-color              Plain output.
EOF
}

# --- output helpers ----------------------------------------------------------
setup_colors() {
  if (( OPT_COLOR )) && [[ -t 1 ]]; then
    C_RST=$'\e[0m'; C_BOLD=$'\e[1m'; C_DIM=$'\e[2m'; C_RED=$'\e[31m'; C_GRN=$'\e[32m'; C_YEL=$'\e[33m'; C_BLU=$'\e[34m'
  else C_RST='' C_BOLD='' C_DIM='' C_RED='' C_GRN='' C_YEL='' C_BLU=''; fi
}
say()  { printf '%s\n' "$*"; }
title(){ printf '\n%s== %s ==%s\n' "$C_BOLD" "$*" "$C_RST"; }
step() { printf '%s->%s %s\n' "$C_BLU" "$C_RST" "$*"; }
ok()   { printf '  %s[ok]%s %s\n' "$C_GRN" "$C_RST" "$*"; }
warn() { printf '  %s[!]%s %s\n' "$C_YEL" "$C_RST" "$*"; }
err()  { printf '  %s[x]%s %s\n' "$C_RED" "$C_RST" "$*" >&2; }
die()  { err "$1"; [[ -n ${2:-} ]] && say "      ${2}"; exit 1; }
confirm() {
  (( OPT_YES )) && return 0
  [[ -t 0 ]] || return 1
  local a; read -r -p "  $1 [y/N] " a; [[ $a == [yY]* ]]
}

rand_chars() {
  # pipefail would turn head's early close of an infinite source into SIGPIPE (141); tolerate it.
  local n=${1:-20} set=${2:-A-Za-z0-9} out
  out=$(LC_ALL=C tr -dc "$set" </dev/urandom 2>/dev/null | head -c "$n") || true
  printf '%s' "$out"
}

require_root() { (( EUID == 0 )) || die "This needs root. Run: sudo $0 ${ORIG_ARGS[*]}"; }

# --- argument parsing --------------------------------------------------------
parse_args() {
  (( $# )) || { CMD=help; return 0; }
  while (( $# )); do
    case $1 in
      --check) CMD=check ;;
      --plan) CMD=plan ;;
      --install) CMD=install ;;
      --status) CMD=status ;;
      --backup-now) CMD=backup ;;
      --uninstall) CMD=uninstall ;;
      -h|--help) CMD=help ;;
      -y|--yes) OPT_YES=1 ;;
      --no-color) OPT_COLOR=0 ;;
      --no-systemd) OPT_SYSTEMD=0 ;;
      --apply-firewall) OPT_FIREWALL_APPLY=1 ;;
      --purge) OPT_PURGE=1 ;;
      --dir|--port|--bind|--subnet|--admin-user|--hostnames|--location|--cert|--key|--source|--lan-cidr)
        (( $# >= 2 )) || { echo "Option $1 needs a value." >&2; exit 64; }
        case $1 in
          --dir) OPT_DIR=$2 ;; --port) OPT_PORT=$2 ;; --bind) OPT_BIND=$2 ;;
          --subnet) OPT_SUBNET=$2 ;; --admin-user) OPT_ADMIN_USER=$2 ;;
          --hostnames) OPT_HOSTNAMES=$2 ;; --location) OPT_LOCATION=$2 ;;
          --cert) OPT_CERT=$2 ;; --key) OPT_KEY=$2 ;; --source) OPT_SRC=$2 ;;
          --lan-cidr) OPT_LAN_CIDR=$2 ;;
        esac; shift ;;
      *) echo "Unknown option: $1 (see --help)" >&2; exit 64 ;;
    esac; shift
  done
  [[ $OPT_PORT =~ ^[0-9]+$ ]] && (( OPT_PORT >= 1 && OPT_PORT <= 65535 )) || { echo "--port must be 1-65535." >&2; exit 64; }
  [[ $OPT_SUBNET =~ ^([0-9]{1,3}\.){3}0/24$ ]] || { echo "--subnet must be an A.B.C.0/24 network." >&2; exit 64; }
  [[ $OPT_ADMIN_USER =~ ^[A-Za-z0-9._-]{1,32}$ ]] || { echo "--admin-user: letters, digits, . _ - (max 32)." >&2; exit 64; }
  [[ $OPT_DIR == /* ]] || { echo "--dir must be an absolute path." >&2; exit 64; }
  [[ -z $OPT_CERT && -z $OPT_KEY ]] || [[ -n $OPT_CERT && -n $OPT_KEY ]] || { echo "--cert and --key go together." >&2; exit 64; }
}

# --- host inspection ---------------------------------------------------------
have() { command -v "$1" >/dev/null 2>&1; }
img_present() { docker image inspect "$1" >/dev/null 2>&1; }

port_in_use() {
  if have ss; then ss -ltn "( sport = :$1 )" 2>/dev/null | grep -q LISTEN
  else netstat -ltn 2>/dev/null | grep -q ":$1 "; fi
}

compute_names() {
  CERT_NAMES=()
  local short fqdn ip extra n
  short=$(hostname -s 2>/dev/null || hostname)
  fqdn=$(hostname -f 2>/dev/null || true)
  SN_HOSTNAME=$short
  CERT_NAMES+=("$short")
  [[ -n $fqdn && $fqdn != "$short" && $fqdn == *.* ]] && CERT_NAMES+=("$fqdn")
  # Global-scope IPv4 of real interfaces (includes the Tailscale 100.x address; excludes docker/bridges).
  while read -r ip; do [[ -n $ip ]] && CERT_NAMES+=("$ip"); done < <(
    ip -4 -o addr show scope global 2>/dev/null |
      awk '$2 !~ /^(docker|br-|veth|virbr|lxdbr|cni|flannel)/ {split($4,a,"/"); print a[1]}')
  if [[ -n $OPT_HOSTNAMES ]]; then
    IFS=',' read -r -a extra <<<"$OPT_HOSTNAMES"
    for n in "${extra[@]}"; do n=${n// /}; [[ -n $n ]] && CERT_NAMES+=("$n"); done
  fi
  CERT_NAMES+=(localhost 127.0.0.1)
  local -A seen=(); local out=()
  for n in "${CERT_NAMES[@]}"; do [[ -n ${seen[$n]+x} ]] || { seen[$n]=1; out+=("$n"); }; done
  CERT_NAMES=("${out[@]}")
}

cors_origins() {
  local n out=()
  for n in "${CERT_NAMES[@]}"; do
    out+=("https://$n:$OPT_PORT")
    [[ $OPT_PORT == 443 ]] && out+=("https://$n")
  done
  local IFS=,; echo "${out[*]}"
}

INSTALLED=0
detect() {
  BLOCKERS=()
  have docker || BLOCKERS+=("Docker is not installed.")
  if have docker; then
    docker info >/dev/null 2>&1 || BLOCKERS+=("Cannot talk to the Docker daemon (is it running? are you root?).")
    docker compose version >/dev/null 2>&1 || BLOCKERS+=("Docker Compose v2 is not available.")
  fi
  img_present "$BASE_BACKEND"  || BLOCKERS+=("Base image $BASE_BACKEND is missing (install production SENTINEL -13 first).")
  img_present "$BASE_FRONTEND" || BLOCKERS+=("Base image $BASE_FRONTEND is missing (install production SENTINEL -13 first).")
  img_present "$WAZUH_IMAGE"   || BLOCKERS+=("Image $WAZUH_IMAGE is missing (it is already used by the production Wazuh stack).")
  [[ -d $OPT_SRC/backend && -d $OPT_SRC/frontend/build && -d $OPT_SRC/academy/wazuh && -d $OPT_SRC/academy/replay ]] \
    || BLOCKERS+=("Source $OPT_SRC is incomplete (need backend/, frontend/build, academy/wazuh, academy/replay). Build the frontend first or pass --source.")
  [[ -f $OPT_DIR/.env ]] && INSTALLED=1 || INSTALLED=0
  if (( ! INSTALLED )) && port_in_use "$OPT_PORT"; then
    BLOCKERS+=("Port $OPT_PORT is already in use. Pick another with --port.")
  fi
  MEM_AVAIL_MB=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo 2>/dev/null || echo 0)
  DISK_AVAIL_MB=$(df -Pm "$(dirname "$OPT_DIR")" 2>/dev/null | awk 'NR==2{print $4}' || echo 0)
}

print_inventory() {
  say "  Docker:        $(have docker && docker --version 2>/dev/null | sed 's/,.*//' || echo 'missing')"
  say "  Compose:       $(docker compose version --short 2>/dev/null || echo 'missing')"
  say "  Base backend:  $(img_present "$BASE_BACKEND" && echo present || echo MISSING)  ($BASE_BACKEND)"
  say "  Base frontend: $(img_present "$BASE_FRONTEND" && echo present || echo MISSING)  ($BASE_FRONTEND)"
  say "  Wazuh image:   $(img_present "$WAZUH_IMAGE" && echo present || echo MISSING)  ($WAZUH_IMAGE)"
  say "  Source:        $OPT_SRC"
  say "  Install dir:   $OPT_DIR  ($( ((INSTALLED)) && echo 'existing install' || echo 'new'))"
  say "  Port/bind:     ${OPT_BIND}:${OPT_PORT}  ($(port_in_use "$OPT_PORT" && echo 'in use' || echo free))"
  say "  RAM available: ${MEM_AVAIL_MB} MiB    Disk available: ${DISK_AVAIL_MB} MiB"
  if (( MEM_AVAIL_MB < 800 )); then warn "Less than 800 MiB RAM available; the Academy stack needs ~400 MiB plus build headroom."; fi
  if (( DISK_AVAIL_MB < 2000 )); then warn "Less than 2 GiB disk available."; fi
  return 0
}

print_blockers() { local b; for b in "${BLOCKERS[@]}"; do err "$b"; done; }

# --- build -------------------------------------------------------------------
assemble_context() {
  local b=$OPT_DIR/build
  rm -rf -- "$b"; install -d -m 0755 "$b/backend" "$b/frontend" "$b/docker"
  cp -a "$OPT_SRC/backend/server.js" "$b/backend/server.js"
  cp -a "$OPT_SRC/backend/lib" "$b/backend/lib"
  cp -a "$OPT_SRC/backend/academy" "$b/backend/academy"
  cp -a "$OPT_SRC/frontend/build" "$b/frontend/build"
  cp -a "$SCRIPT_DIR/docker/." "$b/docker/"
}

build_images() {
  step "Building Academy images ($VERSION)"
  assemble_context
  docker build -q -f "$OPT_DIR/build/docker/backend.Dockerfile"  -t "sentinel-academy-backend:$VERSION"  "$OPT_DIR/build" >/dev/null \
    || die "Backend image build failed."
  docker build -q -f "$OPT_DIR/build/docker/frontend.Dockerfile" -t "sentinel-academy-frontend:$VERSION" "$OPT_DIR/build" >/dev/null \
    || die "Frontend image build failed."
  rm -rf -- "$OPT_DIR/build"
  ok "Built sentinel-academy-backend:$VERSION and sentinel-academy-frontend:$VERSION"
}

bcrypt_hash() { # password on stdin
  docker run --rm -i --network none --entrypoint node "sentinel-academy-backend:$VERSION" \
    -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(require('bcrypt').hashSync(s.replace(/\n\$/,''),12)))"
}

# --- layout, config, certs ---------------------------------------------------
ensure_cert_group() {
  # A group that owns the TLS key, so the unprivileged nginx (via group_add) can read it
  # without the key being world-readable (same pattern as the production installer).
  getent group sentinel-academy-cfg >/dev/null || groupadd --system sentinel-academy-cfg
  CERT_GID=$(getent group sentinel-academy-cfg | cut -d: -f3)
}

prepare_dirs() {
  step "Preparing $OPT_DIR"
  install -d -m 0750 "$OPT_DIR"
  install -d -m 0755 "$OPT_DIR/config"
  install -d -m 0750 "$OPT_DIR/certs"
  install -d -m 0700 "$OPT_DIR/secrets"
  cp -a "$SCRIPT_DIR/compose.yml" "$OPT_DIR/compose.yml"
  cp -a "$SCRIPT_DIR/academy-up.sh" "$OPT_DIR/academy-up.sh"; chmod 0755 "$OPT_DIR/academy-up.sh"
  cp -a "$SCRIPT_DIR/config/known-locations.json" "$OPT_DIR/config/known-locations.json"
  rm -rf -- "$OPT_DIR/wazuh" "$OPT_DIR/replay"
  cp -a "$OPT_SRC/academy/wazuh" "$OPT_DIR/wazuh"
  cp -a "$OPT_SRC/academy/replay" "$OPT_DIR/replay"
  # Data directories with the owners each container runs as (same as the tested test-stack).
  install -d -m 0770 -o "$UID_NODE"   -g "$UID_NODE"   "$OPT_DIR/data/db"
  install -d -m 0750 -o "$UID_ENGINE" -g "$GID_WAZUH"  "$OPT_DIR/data/replay-data" "$OPT_DIR/data/replay-data/sessions"
  install -d -m 0750 -o "$UID_NODE"   -g "$GID_WAZUH"  "$OPT_DIR/data/replay-spool" "$OPT_DIR/data/replay-spool/jobs"
  install -d -m 0775 -o "$UID_NOBODY" -g "$GID_WAZUH"  "$OPT_DIR/data/agents"
  ok "Directories and runtime files in place"
}

write_config() {
  local envf=$OPT_DIR/.env
  if [[ -f $envf ]]; then
    # Redeploy: keep all secrets (admin password, JWT, TLS), but advance ACADEMY_VERSION to the
    # freshly built images so new code actually ships (compose pins images by this tag).
    if grep -qE '^ACADEMY_VERSION=' "$envf"; then
      sed -i -E "s|^ACADEMY_VERSION=.*|ACADEMY_VERSION=$VERSION|" "$envf"
    else
      printf 'ACADEMY_VERSION=%s\n' "$VERSION" >>"$envf"
    fi
    ok "Keeping existing configuration $envf (secrets preserved); ACADEMY_VERSION -> $VERSION"
    return 0
  fi
  step "Generating configuration and the first admin password"
  local pw hash jwt lat lon city country
  pw=$(rand_chars 20); hash=$(printf '%s' "$pw" | bcrypt_hash) || die "Could not hash the admin password."
  [[ $hash == \$2* ]] || die "Unexpected bcrypt output."
  jwt=$(rand_chars 64)
  IFS=',' read -r lat lon city country <<<"$OPT_LOCATION"
  (umask 077; printf '%s\n' "$pw" >"$OPT_DIR/secrets/admin-password"); chmod 0600 "$OPT_DIR/secrets/admin-password"
  (umask 077; cat >"$envf" <<EOF
# SENTINEL Academy configuration, generated by install-academy.sh $INSTALLER_VERSION on $(date -u +%FT%TZ).
# root:root 0600. Never commit or share. The admin password is $OPT_DIR/secrets/admin-password.
ACADEMY_VERSION=$VERSION
ACADEMY_PORT=$OPT_PORT
ACADEMY_BIND=$OPT_BIND
ACADEMY_SUBNET=$OPT_SUBNET
ACADEMY_CERT_GID=$CERT_GID
ADMIN_USERNAME=$OPT_ADMIN_USER
ADMIN_PASSWORD_HASH='$hash'
ADMIN_MUST_CHANGE=1
JWT_SECRET=$jwt
CORS_ORIGINS=$(cors_origins)
ACADEMY_ENV_LABEL=SENTINEL for School — lingkungan latihan. Alert dibuat Wazuh Academy dari replay sintetis, bukan serangan jaringan nyata.
SERVER_LAT=$lat
SERVER_LON=$lon
SERVER_CITY=$city
SERVER_COUNTRY=$country
EOF
  ); chmod 0600 "$envf"
  ok "Wrote $envf (0600) and secrets/admin-password (0600)"
}

make_certs() {
  local d=$OPT_DIR/certs; local crt=$d/sentinel.pem key=$d/sentinel-key.pem
  if [[ -s $crt && -s $key ]]; then ok "Keeping existing TLS certificate"; return 0; fi
  if [[ -n $OPT_CERT ]]; then
    step "Installing the provided TLS certificate"
    install -m 0444 -g "$CERT_GID" "$OPT_CERT" "$crt"; install -m 0440 -g "$CERT_GID" "$OPT_KEY" "$key"; ok "Installed $crt"; return 0
  fi
  step "Creating a local CA and TLS certificate"
  local ca=$OPT_DIR/secrets/ca san n tmp; install -d -m 0700 "$ca"
  if [[ ! -s $ca/ca-key.pem ]]; then
    openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
      -keyout "$ca/ca-key.pem" -out "$d/sentinel-ca.pem" -days 3650 \
      -subj "/O=SENTINEL Academy/CN=SENTINEL Academy local CA ($SN_HOSTNAME)" \
      -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" 2>/dev/null
    chmod 0600 "$ca/ca-key.pem"; chmod 0444 "$d/sentinel-ca.pem"
  fi
  san=''; for n in "${CERT_NAMES[@]}"; do if [[ $n =~ ^[0-9.]+$ ]]; then san+="IP:$n,"; else san+="DNS:$n,"; fi; done; san=${san%,}
  tmp=$(mktemp -d)
  openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -keyout "$tmp/key.pem" -out "$tmp/req.csr" -subj "/O=SENTINEL Academy/CN=$SN_HOSTNAME" 2>/dev/null
  printf 'subjectAltName=%s\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\n' "$san" >"$tmp/ext.cnf"
  openssl x509 -req -in "$tmp/req.csr" -CA "$d/sentinel-ca.pem" -CAkey "$ca/ca-key.pem" \
    -CAcreateserial -CAserial "$ca/ca.srl" -out "$tmp/cert.pem" -days 825 -sha256 -extfile "$tmp/ext.cnf" 2>/dev/null
  install -m 0444 -g "$CERT_GID" "$tmp/cert.pem" "$crt"; install -m 0440 -g "$CERT_GID" "$tmp/key.pem" "$key"; rm -rf -- "$tmp"
  ok "Certificate for: ${CERT_NAMES[*]} (valid 825 days). Import $d/sentinel-ca.pem into browsers to trust it."
}

write_firewall() {
  local f=$OPT_DIR/firewall-academy.sh
  {
    echo "#!/usr/bin/env bash"
    echo "# Restrict the Academy port ($OPT_PORT) to the LAN and Tailscale. Review before running."
    echo "set -e"
    [[ -n $OPT_LAN_CIDR ]] && echo "ufw allow from $OPT_LAN_CIDR to any port $OPT_PORT proto tcp comment 'SENTINEL Academy LAN'" \
                           || echo "# ufw allow from <LAN_CIDR> to any port $OPT_PORT proto tcp comment 'SENTINEL Academy LAN'  # pass --lan-cidr"
    echo "ufw allow in on tailscale0 to any port $OPT_PORT proto tcp comment 'SENTINEL Academy Tailscale'"
    echo "ufw deny $OPT_PORT/tcp comment 'SENTINEL Academy: block all other sources'"
  } >"$f"; chmod 0750 "$f"
  if (( OPT_FIREWALL_APPLY )) && have ufw && ufw status 2>/dev/null | grep -q "Status: active"; then
    step "Applying firewall rules with ufw"; bash "$f" && ok "Firewall rules applied"
  else
    warn "Firewall rules written to $f but NOT applied (run it after review, or pass --apply-firewall with ufw active)."
  fi
}

install_systemd() {
  (( OPT_SYSTEMD )) || { warn "Skipping systemd units (--no-systemd)."; return 0; }
  step "Installing systemd units (boot, watchdog, backup)"
  cat >/etc/systemd/system/sentinel-academy.service <<EOF
[Unit]
Description=SENTINEL Academy stack
Requires=docker.service
After=docker.service network-online.target
[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=$OPT_DIR
ExecStart=/usr/bin/env bash $OPT_DIR/academy-up.sh
ExecStop=/usr/bin/docker compose -f $OPT_DIR/compose.yml stop
[Install]
WantedBy=multi-user.target
EOF
  if [[ -f $SCRIPT_DIR/watchdog-academy.sh ]]; then
    cp -a "$SCRIPT_DIR/watchdog-academy.sh" "$OPT_DIR/watchdog-academy.sh"; chmod 0755 "$OPT_DIR/watchdog-academy.sh"
    cat >/etc/systemd/system/sentinel-academy-watchdog.service <<EOF
[Unit]
Description=SENTINEL Academy watchdog (recreate unhealthy Wazuh Academy / relay)
After=sentinel-academy.service
[Service]
Type=oneshot
ExecStart=/usr/bin/env bash $OPT_DIR/watchdog-academy.sh
EOF
    cat >/etc/systemd/system/sentinel-academy-watchdog.timer <<EOF
[Unit]
Description=Run the SENTINEL Academy watchdog every 2 minutes
[Timer]
OnBootSec=3min
OnUnitActiveSec=2min
[Install]
WantedBy=timers.target
EOF
  fi
  if [[ -f $SCRIPT_DIR/backup-academy.sh ]]; then
    cp -a "$SCRIPT_DIR/backup-academy.sh" "$OPT_DIR/backup-academy.sh"; chmod 0755 "$OPT_DIR/backup-academy.sh"
    cat >/etc/systemd/system/sentinel-academy-backup.service <<EOF
[Unit]
Description=SENTINEL Academy backup (database + replay ledger)
[Service]
Type=oneshot
ExecStart=/usr/bin/env bash $OPT_DIR/backup-academy.sh
EOF
    cat >/etc/systemd/system/sentinel-academy-backup.timer <<EOF
[Unit]
Description=Daily SENTINEL Academy backup
[Timer]
OnCalendar=*-*-* 01:30:00
Persistent=true
[Install]
WantedBy=timers.target
EOF
  fi
  systemctl daemon-reload
  systemctl enable sentinel-academy.service >/dev/null 2>&1 || true
  [[ -f /etc/systemd/system/sentinel-academy-watchdog.timer ]] && systemctl enable --now sentinel-academy-watchdog.timer >/dev/null 2>&1 || true
  [[ -f /etc/systemd/system/sentinel-academy-backup.timer ]] && systemctl enable --now sentinel-academy-backup.timer >/dev/null 2>&1 || true
  ok "systemd units installed and enabled"
}

wait_healthy() {
  step "Waiting for the dashboard to answer on https://${OPT_BIND}:${OPT_PORT}"
  local probe=$OPT_BIND; [[ $probe == 0.0.0.0 ]] && probe=127.0.0.1
  local i
  for i in $(seq 1 120); do
    curl -skf -o /dev/null "https://${probe}:${OPT_PORT}/api/health" && { ok "Dashboard is answering"; return 0; }
    sleep 2
  done
  err "The dashboard did not answer within 4 minutes."; return 1
}

# --- commands ----------------------------------------------------------------
version_from_src() {
  if git -C "$OPT_SRC" rev-parse --short HEAD >/dev/null 2>&1; then
    VERSION="academy-$(git -C "$OPT_SRC" rev-parse --short HEAD)"
  else VERSION="academy-$(date -u +%Y%m%d%H%M%S)"; fi
}

cmd_check() {
  title "SENTINEL Academy — host inspection (read-only)"; print_inventory
  if (( ${#BLOCKERS[@]} )); then say ""; print_blockers; return 2; fi
  ok "All prerequisites are present."
}

print_plan() {
  title "Plan"
  say "  1. Build images sentinel-academy-{backend,frontend}:$VERSION over the pinned base."
  say "  2. Lay out $OPT_DIR (compose, wazuh/, replay/, config/, certs/, data/)."
  say "  3. Generate JWT secret, first admin password (one-time, must change on first login), TLS cert"
  say "     for: ${CERT_NAMES[*]}."
  say "  4. Bring up the stack (compose project $PROJECT) on ${OPT_BIND}:${OPT_PORT}."
  (( OPT_SYSTEMD )) && say "  5. Install + enable systemd units: boot, watchdog, daily backup." \
                    || say "  5. (skipped) systemd units — --no-systemd."
  say "  6. Write a firewall snippet (LAN + Tailscale)$( ((OPT_FIREWALL_APPLY)) && echo ' and apply it' )."
  say ""
  say "  It does NOT touch the production project-sentinel or wazuh stacks or their volumes."
}

cmd_plan() { cmd_check || return $?; version_from_src; print_plan; }

cmd_install() {
  cmd_check || { say ""; err "Resolve the problems above first."; return 2; }
  [[ -f $OPT_DIR/.env ]] && WAS_INSTALLED=1 || WAS_INSTALLED=0
  version_from_src; print_plan; say ""
  confirm "Apply this plan?" || { say "  Cancelled; nothing changed."; exit 3; }
  ensure_cert_group
  prepare_dirs
  build_images
  write_config
  make_certs
  docker compose --project-directory "$OPT_DIR" -f "$OPT_DIR/compose.yml" config -q \
    || die "The generated compose file does not validate."
  step "Starting the Academy stack"
  bash "$OPT_DIR/academy-up.sh"
  install_systemd
  write_firewall
  wait_healthy || { err "Installed, but health checks failed. See: docker compose --project-directory $OPT_DIR logs"; exit 1; }
  print_summary
}

print_summary() {
  local url_host=$OPT_BIND; [[ $url_host == 0.0.0.0 ]] && url_host=$SN_HOSTNAME
  if [[ ${WAS_INSTALLED:-0} == 1 ]]; then
    title "SENTINEL Academy redeployed"
    ok "Dashboard:  https://${url_host}:${OPT_PORT}/   (version $VERSION)"
    ok "Existing admin credentials, TLS and data kept."
    say ""
    return 0
  fi
  title "SENTINEL Academy is installed"
  ok "Dashboard:  https://${url_host}:${OPT_PORT}/"
  ok "Admin user: $OPT_ADMIN_USER"
  ok "One-time password: $(cat "$OPT_DIR/secrets/admin-password")"
  say "      (you must change it on first login; it is also stored at $OPT_DIR/secrets/admin-password)"
  say ""
  say "  Next: sign in as the admin, create teacher accounts (they also get a one-time password), and"
  say "  create classes and students. Teachers run exercises from the Latihan page."
  say "  Certificate authority to trust in browsers: $OPT_DIR/certs/sentinel-ca.pem"
  (( OPT_SYSTEMD )) || say "  (systemd not installed: start on boot yourself, or rerun without --no-systemd.)"
}

cmd_status() {
  title "SENTINEL Academy — status"
  [[ -f $OPT_DIR/.env ]] || die "No installation at $OPT_DIR."
  docker compose --project-directory "$OPT_DIR" -f "$OPT_DIR/compose.yml" ps
  say ""
  local port bind; port=$(grep -E '^ACADEMY_PORT=' "$OPT_DIR/.env" | cut -d= -f2); bind=$(grep -E '^ACADEMY_BIND=' "$OPT_DIR/.env" | cut -d= -f2)
  local probe=$bind; [[ $probe == 0.0.0.0 ]] && probe=127.0.0.1
  say "  Health: $(curl -skf "https://${probe}:${port}/api/health" 2>/dev/null || echo 'no answer')"
}

cmd_backup() {
  [[ -x $OPT_DIR/backup-academy.sh ]] || die "No backup script at $OPT_DIR/backup-academy.sh (reinstall or copy it)."
  bash "$OPT_DIR/backup-academy.sh"
}

cmd_uninstall() {
  title "Uninstall SENTINEL Academy"
  [[ -f $OPT_DIR/compose.yml ]] || die "No installation at $OPT_DIR."
  confirm "Stop and remove the Academy stack$( ((OPT_PURGE)) && echo ' AND delete all data and volumes' )?" || { say "  Cancelled."; exit 3; }
  for u in sentinel-academy-watchdog.timer sentinel-academy-backup.timer sentinel-academy.service; do
    systemctl disable --now "$u" >/dev/null 2>&1 || true
  done
  rm -f /etc/systemd/system/sentinel-academy*.{service,timer}; systemctl daemon-reload 2>/dev/null || true
  if (( OPT_PURGE )); then
    docker compose --project-directory "$OPT_DIR" -f "$OPT_DIR/compose.yml" down -v --remove-orphans || true
    rm -rf -- "$OPT_DIR/data"
    warn "Data directories and volumes deleted."
  else
    docker compose --project-directory "$OPT_DIR" -f "$OPT_DIR/compose.yml" down --remove-orphans || true
    ok "Stack stopped and removed; data kept in $OPT_DIR/data and the named volumes."
  fi
}

main() {
  ORIG_ARGS=("$@")
  parse_args "$@"
  setup_colors
  case $CMD in help) usage; exit 0 ;; esac
  require_root
  compute_names
  case $CMD in
    check)    detect; cmd_check ;;
    plan)     detect; cmd_plan ;;
    install)  detect; cmd_install ;;
    status)   cmd_status ;;
    backup)   cmd_backup ;;
    uninstall) cmd_uninstall ;;
  esac
}
main "$@"
