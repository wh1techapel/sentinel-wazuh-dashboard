#!/usr/bin/env bash
#
# SENTINEL website: install, deploy, and redeploy on Ubuntu Server.
#
#   bash setup-web.sh              First install. Expects sentinel-website.zip
#                                  next to this script (or pass --zip PATH).
#   bash setup-web.sh --redeploy   Build the workspace into a new release and
#                                  switch to it. Use after editing the code.
#   bash setup-web.sh --rollback   Switch back to the previous release.
#   bash setup-web.sh --status     Show service, release, and URL.
#
# Run as your normal login user (not root). sudo is used where needed.
#
# Layout:
#   ~/sentinel-website                   workspace (git) where you develop
#   /opt/sentinel-website/releases/<ts>  built releases, owned by sentinelweb
#   /opt/sentinel-website/current        symlink to the live release
#   /opt/sentinel-website/deploy.conf    ports and site URL, reused on redeploy
#
# Traffic: browser -> nginx :WEB_PORT -> Next.js on 127.0.0.1:APP_PORT
# (systemd service "sentinel-website"). Existing nginx sites are not touched.

set -Eeuo pipefail

# ---------------------------------------------------------------------------
# Settings. Environment variables win, then deploy.conf, then these defaults.
# ---------------------------------------------------------------------------
readonly SERVICE_NAME="sentinel-website"
readonly SERVICE_USER="sentinelweb"
readonly INSTALL_ROOT="/opt/sentinel-website"
readonly RELEASES_DIR="$INSTALL_ROOT/releases"
readonly CURRENT_LINK="$INSTALL_ROOT/current"
readonly CONF_FILE="$INSTALL_ROOT/deploy.conf"
readonly NGINX_SITE="/etc/nginx/sites-available/$SERVICE_NAME"
readonly NGINX_LINK="/etc/nginx/sites-enabled/$SERVICE_NAME"
readonly UNIT_FILE="/etc/systemd/system/$SERVICE_NAME.service"
readonly ZIP_NAME="sentinel-website.zip"
readonly PACKAGE_NAME="sentinel-website"
readonly MIN_NODE="20.9.0"
readonly NODE_MAJOR_TO_INSTALL="22"
readonly KEEP_RELEASES=3

WEB_PORT="${WEB_PORT:-}"   # public port served by nginx (default 8080)
APP_PORT="${APP_PORT:-}"   # Next.js production server, localhost only (default 3300)
DEV_PORT="${DEV_PORT:-}"   # npm run dev:lan (default 3200)
LAN_CIDR="${LAN_CIDR:-}"   # ufw source range for the ports above (default 10.0.0.0/8)
SITE_URL="${SITE_URL:-}"   # public URL baked into metadata (default http://<ip>:WEB_PORT)
ZIP_PATH=""
MODE="install"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# ---------------------------------------------------------------------------
# Output and error handling
# ---------------------------------------------------------------------------
step() { printf '\n\033[1;34m==>\033[0m %s\n' "$*"; }
info() { printf '    %s\n' "$*"; }
warn() { printf '\033[1;33mWARN:\033[0m %s\n' "$*" >&2; }
die() {
  printf '\n\033[1;31mERROR:\033[0m %s\n' "$*" >&2
  exit 1
}
on_error() {
  local code=$1 line=$2 cmd=$3
  printf '\n\033[1;31mERROR:\033[0m command failed (exit %s) at line %s:\n    %s\n' "$code" "$line" "$cmd" >&2
  printf 'Nothing after this step was changed. Fix the cause and run the script again.\n' >&2
  exit "$code"
}
trap 'on_error $? $LINENO "$BASH_COMMAND"' ERR

usage() {
  sed -n '3,21p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'
  exit 0
}

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
as_root() { if ((EUID == 0)); then "$@"; else sudo "$@"; fi; }
as_owner() { if ((EUID == 0)); then sudo -u "$OWNER" -H -- "$@"; else "$@"; fi; }
as_service() { sudo -u "$SERVICE_USER" -H -- "$@"; }

# apt without prompts. NEEDRESTART_SUSPEND stops Ubuntu's needrestart from
# restarting other services (e.g. wazuh-manager) after packages are installed.
apt_install() {
  as_root env DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1 \
    apt-get install -y -qq --no-install-recommends "$@" >/dev/null
}

# version_ge A B: true when version A >= version B.
version_ge() { [[ "$(printf '%s\n%s\n' "$2" "$1" | sort -V | head -n1)" == "$2" ]]; }

port_in_use() { ss -Hltn "sport = :$1" 2>/dev/null | grep -q .; }

wait_for_http() {
  local url=$1 seconds=$2 i
  for ((i = 0; i < seconds; i++)); do
    if curl -fsS -o /dev/null --max-time 3 "$url"; then return 0; fi
    sleep 1
  done
  return 1
}

# Write a root-owned file only when its content changes. Returns 0 if changed.
write_root_file() {
  local path=$1 content=$2 mode=${3:-644}
  if [[ -f "$path" ]] && [[ "$(as_root cat "$path")" == "$content" ]]; then return 1; fi
  printf '%s\n' "$content" | as_root tee "$path" >/dev/null
  as_root chmod "$mode" "$path"
  return 0
}

detect_ip() {
  local ip
  ip=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit }}')
  [[ -n "$ip" ]] || ip=$(hostname -I 2>/dev/null | awk '{print $1}')
  [[ -n "$ip" ]] || ip="localhost"
  printf '%s' "$ip"
}

load_settings() {
  if [[ -r "$CONF_FILE" ]]; then
    local key value
    while IFS='=' read -r key value; do
      case "$key" in
        WEB_PORT | APP_PORT | DEV_PORT | LAN_CIDR | SITE_URL)
          [[ -n "${!key}" ]] || printf -v "$key" '%s' "$value"
          ;;
      esac
    done <"$CONF_FILE"
  fi
  WEB_PORT="${WEB_PORT:-8080}"
  APP_PORT="${APP_PORT:-3300}"
  DEV_PORT="${DEV_PORT:-3200}"
  LAN_CIDR="${LAN_CIDR:-10.0.0.0/8}"
  SITE_URL="${SITE_URL:-http://$(detect_ip):$WEB_PORT}"

  local port
  for port in "$WEB_PORT" "$APP_PORT" "$DEV_PORT"; do
    [[ "$port" =~ ^[0-9]+$ ]] && ((port > 0 && port < 65536)) || die "Invalid port: $port"
  done
  [[ "$SITE_URL" =~ ^https?://[A-Za-z0-9.:-]+(/.*)?$ ]] || die "Invalid SITE_URL: $SITE_URL"
  [[ "$LAN_CIDR" =~ ^[0-9./]+$ ]] || die "Invalid LAN_CIDR: $LAN_CIDR"
}

save_settings() {
  write_root_file "$CONF_FILE" "WEB_PORT=$WEB_PORT
APP_PORT=$APP_PORT
DEV_PORT=$DEV_PORT
LAN_CIDR=$LAN_CIDR
SITE_URL=$SITE_URL" 644 || true
}

# ---------------------------------------------------------------------------
# Steps
# ---------------------------------------------------------------------------
resolve_owner() {
  if ((EUID == 0)); then
    [[ -n "${SUDO_USER:-}" && "${SUDO_USER}" != "root" ]] ||
      die "Run this as your normal user (e.g. kelompok2), not as root. sudo is used when needed."
    OWNER="$SUDO_USER"
  else
    OWNER="$(id -un)"
    command -v sudo >/dev/null || die "sudo is required."
    step "Checking sudo access"
    sudo -v || die "This user needs sudo rights."
  fi
  OWNER_HOME="$(getent passwd "$OWNER" | cut -d: -f6)"
  [[ -d "$OWNER_HOME" ]] || die "Home directory for $OWNER not found."
  WORKSPACE="${WORKSPACE:-$OWNER_HOME/sentinel-website}"
}

check_system() {
  step "Checking the system"
  [[ -r /etc/os-release ]] || die "Cannot read /etc/os-release."
  # shellcheck disable=SC1091
  . /etc/os-release
  [[ "${ID:-}" == "ubuntu" ]] || warn "Tested on Ubuntu Server; this is ${PRETTY_NAME:-unknown}."
  [[ -d /run/systemd/system ]] || die "systemd is required."
  info "OS: ${PRETTY_NAME:-unknown} ($(uname -m))"
  info "Owner: $OWNER, workspace: $WORKSPACE"
}

install_packages() {
  step "Installing system packages (nginx, curl, unzip, rsync, git)"
  local missing=() pkg
  for pkg in ca-certificates curl unzip rsync git nginx; do
    dpkg-query -W -f='${Status}' "$pkg" 2>/dev/null | grep -q "install ok installed" || missing+=("$pkg")
  done
  if ((${#missing[@]} == 0)); then
    info "All present."
    return
  fi
  info "Installing: ${missing[*]}"
  as_root apt-get update -qq
  apt_install "${missing[@]}"
}

ensure_node() {
  step "Checking Node.js (needs >= $MIN_NODE)"
  if command -v node >/dev/null; then
    local version
    version="$(node -v | sed 's/^v//')"
    version_ge "$version" "$MIN_NODE" ||
      die "Node.js $version is too old. Upgrade it yourself: the SENTINEL dashboard backend may share this Node.js, so the script will not change it."
    info "Found Node.js $version"
  else
    info "Node.js not found. Installing Node.js $NODE_MAJOR_TO_INSTALL LTS from NodeSource."
    local setup
    setup="$(mktemp)"
    curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR_TO_INSTALL}.x" -o "$setup"
    as_root env NEEDRESTART_SUSPEND=1 bash "$setup"
    rm -f "$setup"
    apt_install nodejs
    info "Installed Node.js $(node -v)"
  fi
  command -v npm >/dev/null || die "npm not found next to Node.js."
  NODE_BIN="$(readlink -f "$(command -v node)")"
  [[ "$NODE_BIN" != /home/* ]] ||
    die "Node.js is installed in a home directory ($NODE_BIN). The service cannot read it; install Node.js system-wide (NodeSource) first."
}

check_ports() {
  step "Checking ports $WEB_PORT (web), $APP_PORT (app), $DEV_PORT (dev)"
  if port_in_use "$WEB_PORT" && [[ ! -e "$NGINX_LINK" ]]; then
    die "Port $WEB_PORT is already used by another program. Pick another: WEB_PORT=8081 bash $0"
  fi
  if port_in_use "$APP_PORT" && ! systemctl is-active --quiet "$SERVICE_NAME"; then
    die "Port $APP_PORT is already used by another program. Pick another: APP_PORT=3301 bash $0"
  fi
  info "Ports are available."
}

unpack_workspace() {
  step "Unpacking the website into $WORKSPACE"
  if [[ -e "$WORKSPACE" ]]; then
    # Never overwrite a workspace: it may hold development work. Resume with it.
    grep -q "\"name\": \"$PACKAGE_NAME\"" "$WORKSPACE/package.json" 2>/dev/null ||
      die "$WORKSPACE exists but is not the SENTINEL website. Move it away or set WORKSPACE=/other/path."
    warn "$WORKSPACE already exists. Keeping it as is; the zip is not unpacked again."
    return
  fi
  local zip="${ZIP_PATH:-$SCRIPT_DIR/$ZIP_NAME}"
  [[ -f "$zip" ]] || die "Cannot find $zip. Put $ZIP_NAME next to this script or pass --zip PATH."

  local tmp
  tmp="$(as_owner mktemp -d)"
  as_owner unzip -q "$zip" -d "$tmp"
  [[ -f "$tmp/$PACKAGE_NAME/package.json" ]] || die "$zip does not contain $PACKAGE_NAME/package.json."
  grep -q "\"name\": \"$PACKAGE_NAME\"" "$tmp/$PACKAGE_NAME/package.json" || die "$zip is not the SENTINEL website."
  as_owner mv "$tmp/$PACKAGE_NAME" "$WORKSPACE"
  as_owner rm -rf "$tmp"
  info "Workspace ready."
}

setup_workspace() {
  step "Preparing the workspace for development"
  local dev_env="$WORKSPACE/.env.development.local"
  if [[ ! -f "$dev_env" ]]; then
    printf '# Lets `npm run dev:lan` be opened from other machines on the LAN.\nDEV_ORIGINS=%s\n' "$(detect_ip)" | as_owner tee "$dev_env" >/dev/null
    info "Wrote .env.development.local (DEV_ORIGINS=$(detect_ip))"
  fi

  if [[ ! -d "$WORKSPACE/node_modules" ]]; then
    info "Installing dependencies (npm ci). This takes a minute."
    (cd "$WORKSPACE" && as_owner env NEXT_TELEMETRY_DISABLED=1 npm ci --no-audit --no-fund --loglevel=error)
  fi

  if [[ ! -d "$WORKSPACE/.git" ]]; then
    local name email
    name="$(as_owner git config --global user.name || true)"
    email="$(as_owner git config --global user.email || true)"
    as_owner git -C "$WORKSPACE" init -q -b main
    as_owner git -C "$WORKSPACE" add -A
    as_owner git -C "$WORKSPACE" -c user.name="${name:-$OWNER}" -c user.email="${email:-$OWNER@$(hostname)}" \
      commit -q -m "Import SENTINEL website"
    info "Initialized git repository with the imported code."
    [[ -n "$name" ]] || info "Tip: set your identity with git config --global user.name / user.email."
  fi
}

ensure_service_user() {
  if ! id -u "$SERVICE_USER" >/dev/null 2>&1; then
    as_root useradd --system --home-dir "/var/lib/$SERVICE_USER" --create-home \
      --shell /usr/sbin/nologin "$SERVICE_USER"
    info "Created system user $SERVICE_USER."
  fi
  as_root install -d -o root -g root -m 755 "$INSTALL_ROOT"
  as_root install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 755 "$RELEASES_DIR"
}

write_unit() {
  local unit
  unit="[Unit]
Description=SENTINEL website (Next.js)
After=network.target

[Service]
Type=simple
User=$SERVICE_USER
Group=$SERVICE_USER
WorkingDirectory=$CURRENT_LINK
Environment=NODE_ENV=production
Environment=NEXT_TELEMETRY_DISABLED=1
ExecStart=$NODE_BIN $CURRENT_LINK/node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port $APP_PORT
Restart=on-failure
# Next.js exits 143 on SIGTERM; that is a clean stop, not a failure.
SuccessExitStatus=143
RestartSec=3

# Hardening: read-only system, no home directories, writable releases only.
NoNewPrivileges=true
PrivateTmp=true
PrivateDevices=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$RELEASES_DIR
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
LockPersonality=true

[Install]
WantedBy=multi-user.target"
  if write_root_file "$UNIT_FILE" "$unit"; then
    as_root systemctl daemon-reload
    info "Wrote $UNIT_FILE"
  fi
}

prune_releases() {
  local live old
  live="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"
  # Newest first; keep KEEP_RELEASES, never the live one.
  mapfile -t old < <(find "$RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r | tail -n +$((KEEP_RELEASES + 1)))
  for rel in "${old[@]}"; do
    [[ "$RELEASES_DIR/$rel" == "$live" ]] && continue
    as_root rm -rf -- "${RELEASES_DIR:?}/$rel"
    info "Removed old release $rel"
  done
}

switch_to() {
  local target=$1
  as_root ln -sfn "$target" "$CURRENT_LINK.next"
  as_root mv -Tf "$CURRENT_LINK.next" "$CURRENT_LINK"
  as_root systemctl enable --quiet "$SERVICE_NAME"
  as_root systemctl restart "$SERVICE_NAME"
}

deploy_release() {
  [[ -f "$WORKSPACE/package.json" ]] || die "No workspace at $WORKSPACE."
  ensure_service_user
  save_settings

  local release previous
  release="$RELEASES_DIR/$(date +%Y%m%d-%H%M%S)"
  previous="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"

  step "Building a new release: $(basename "$release")"
  info "Site URL: $SITE_URL"
  as_root install -d -o "$SERVICE_USER" -g "$SERVICE_USER" -m 755 "$release"
  as_root rsync -a --delete --chown="$SERVICE_USER:$SERVICE_USER" \
    --exclude node_modules --exclude .next --exclude .git --exclude '.env*' \
    --exclude release --exclude .claude \
    "$WORKSPACE/" "$release/"

  info "Installing dependencies and building. This takes a few minutes."
  # Run from inside the release so the service user never needs access to the
  # caller's current directory (home directories are usually 750).
  if ! (cd "$release" && as_service env NEXT_TELEMETRY_DISABLED=1 NEXT_PUBLIC_SITE_URL="$SITE_URL" \
    bash -c 'npm ci --no-audit --no-fund --loglevel=error && npm run build'); then
    as_root rm -rf -- "$release"
    die "Build failed. The live site was not changed. Fix the error in $WORKSPACE and run --redeploy."
  fi

  write_unit

  step "Switching the live site to the new release"
  switch_to "$release"
  if ! wait_for_http "http://127.0.0.1:$APP_PORT/" 45; then
    if [[ -n "$previous" && -d "$previous" ]]; then
      warn "New release did not respond. Rolling back to $(basename "$previous")."
      switch_to "$previous"
      die "Deploy failed; the previous release is live again. Logs: journalctl -u $SERVICE_NAME -n 50"
    fi
    die "The app did not respond on 127.0.0.1:$APP_PORT. Logs: journalctl -u $SERVICE_NAME -n 50"
  fi
  info "App responds on 127.0.0.1:$APP_PORT"
  prune_releases
}

configure_nginx() {
  step "Configuring nginx on port $WEB_PORT"
  local listen="    listen $WEB_PORT;"
  [[ -f /proc/net/if_inet6 ]] && listen+=$'\n'"    listen [::]:$WEB_PORT;"

  local site
  site="# SENTINEL website, managed by setup-web.sh. Edits are overwritten.
server {
$listen
    server_name _;

    access_log /var/log/nginx/$SERVICE_NAME.access.log;
    error_log /var/log/nginx/$SERVICE_NAME.error.log;

    server_tokens off;
    client_max_body_size 1m;

    add_header X-Content-Type-Options \"nosniff\" always;
    add_header X-Frame-Options \"DENY\" always;
    add_header Referrer-Policy \"strict-origin-when-cross-origin\" always;
    add_header Permissions-Policy \"camera=(), microphone=(), geolocation=()\" always;

    location / {
        proxy_pass http://127.0.0.1:$APP_PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}"
  write_root_file "$NGINX_SITE" "$site" || true
  as_root ln -sfn "$NGINX_SITE" "$NGINX_LINK"

  if ! as_root nginx -t >/dev/null 2>&1; then
    as_root rm -f "$NGINX_LINK"
    as_root nginx -t || true
    die "nginx rejected the configuration, so the new site was disabled again. Other sites are unchanged."
  fi
  as_root systemctl enable --quiet nginx
  if systemctl is-active --quiet nginx; then as_root systemctl reload nginx; else as_root systemctl start nginx; fi

  wait_for_http "http://127.0.0.1:$WEB_PORT/" 15 ||
    die "nginx does not answer on port $WEB_PORT. Check: sudo tail -n 50 /var/log/nginx/$SERVICE_NAME.error.log"
  info "nginx serves the site on port $WEB_PORT"
}

configure_firewall() {
  step "Checking the firewall (ufw)"
  if ! command -v ufw >/dev/null || ! as_root ufw status | grep -q "Status: active"; then
    info "ufw is not active; nothing changed."
    return
  fi
  as_root ufw allow from "$LAN_CIDR" to any port "$WEB_PORT" proto tcp comment "SENTINEL website" >/dev/null
  as_root ufw allow from "$LAN_CIDR" to any port "$DEV_PORT" proto tcp comment "SENTINEL website dev" >/dev/null
  info "Allowed $LAN_CIDR to ports $WEB_PORT and $DEV_PORT."
}

rollback() {
  step "Rolling back to the previous release"
  local live candidates previous=""
  live="$(readlink -f "$CURRENT_LINK" 2>/dev/null || true)"
  [[ -n "$live" ]] || die "No live release found."
  mapfile -t candidates < <(find "$RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%f\n' | sort -r)
  local rel found_live=0
  for rel in "${candidates[@]}"; do
    if ((found_live)); then previous="$RELEASES_DIR/$rel"; break; fi
    [[ "$RELEASES_DIR/$rel" == "$live" ]] && found_live=1
  done
  [[ -n "$previous" ]] || die "There is no older release to roll back to."
  switch_to "$previous"
  wait_for_http "http://127.0.0.1:$APP_PORT/" 45 || die "Previous release did not start. Logs: journalctl -u $SERVICE_NAME -n 50"
  info "Live release is now $(basename "$previous")"
}

status() {
  step "Status"
  info "Service: $(systemctl is-active "$SERVICE_NAME" 2>/dev/null || true)"
  info "Live release: $(basename "$(readlink -f "$CURRENT_LINK" 2>/dev/null || echo none)")"
  info "Releases: $(find "$RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | wc -l)"
  info "Site: $SITE_URL"
  if curl -fsS -o /dev/null --max-time 3 "http://127.0.0.1:$WEB_PORT/"; then info "HTTP: OK"; else warn "HTTP: no answer on port $WEB_PORT"; fi
}

summary() {
  printf '\n\033[1;32mDone.\033[0m SENTINEL website is live.\n\n'
  printf '  Open:        %s\n' "$SITE_URL"
  printf '  Workspace:   %s\n' "$WORKSPACE"
  printf '  Develop:     cd %s && npm run dev:lan   (then http://%s:%s)\n' "$WORKSPACE" "$(detect_ip)" "$DEV_PORT"
  printf '  Redeploy:    bash %s/deploy/setup-web.sh --redeploy\n' "$WORKSPACE"
  printf '  Roll back:   bash %s/deploy/setup-web.sh --rollback\n' "$WORKSPACE"
  printf '  Logs:        journalctl -u %s -f\n\n' "$SERVICE_NAME"
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
while (($#)); do
  case "$1" in
    --redeploy) MODE="redeploy" ;;
    --rollback) MODE="rollback" ;;
    --status) MODE="status" ;;
    --zip)
      [[ $# -ge 2 ]] || die "--zip needs a path."
      ZIP_PATH="$(readlink -f "$2")"
      shift
      ;;
    -h | --help) usage ;;
    *) die "Unknown option: $1 (see --help)" ;;
  esac
  shift
done

resolve_owner
load_settings

case "$MODE" in
  install)
    check_system
    install_packages
    ensure_node
    check_ports
    unpack_workspace
    setup_workspace
    deploy_release
    configure_nginx
    configure_firewall
    summary
    ;;
  redeploy)
    check_system
    ensure_node
    deploy_release
    configure_nginx
    summary
    ;;
  rollback)
    rollback
    status
    ;;
  status)
    status
    ;;
esac
