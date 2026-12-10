# shellcheck shell=bash
# SENTINEL: source, images, configuration, TLS, compose file, start.
# Every step keeps what already exists: files are only written when missing.

readonly AGENTS_DIR=/var/lib/project-sentinel/agents

# Names and addresses the dashboard is reached on: certificate SANs and CORS origins.
compute_names() {
  CERT_NAMES=()
  local short fqdn ip extra n
  short=$(hostname -s 2>/dev/null || hostname)
  fqdn=$(hostname -f 2>/dev/null || true)
  SN_HOSTNAME=$short
  CERT_NAMES+=("$short")
  [[ -n $fqdn && $fqdn != "$short" && $fqdn == *.* ]] && CERT_NAMES+=("$fqdn")
  while read -r ip; do
    [[ -n $ip ]] && CERT_NAMES+=("$ip")
  done < <(ip -4 -o addr show scope global 2>/dev/null |
             awk '$2 !~ /^(docker|br-|veth|virbr|lxdbr|cni|flannel)/ {split($4, a, "/"); print a[1]}')
  if [[ -n ${OPT_HOSTNAMES:-} ]]; then
    IFS=',' read -r -a extra <<<"$OPT_HOSTNAMES"
    for n in "${extra[@]}"; do n=${n// /}; [[ -n $n ]] && CERT_NAMES+=("$n"); done
  fi
  CERT_NAMES+=(localhost 127.0.0.1)
  # De-duplicate, keep order.
  local -A seen=() ; local out=()
  for n in "${CERT_NAMES[@]}"; do [[ -n ${seen[$n]+x} ]] || { seen[$n]=1; out+=("$n"); }; done
  CERT_NAMES=("${out[@]}")
}

cors_origins() {
  local port=$1 n out=()
  for n in "${CERT_NAMES[@]}"; do
    out+=("https://$n:$port")
    [[ $port == 443 ]] && out+=("https://$n")
  done
  join_by ',' "${out[@]}"
}

# ---------------------------------------------------------------------------

sn_prepare() {
  step "Preparing $INSTALL_DIR"
  if ! getent group sentinel-cfg >/dev/null; then
    run groupadd --system sentinel-cfg
    ok "Created group sentinel-cfg"
  fi
  SENTINEL_CFG_GID=$(getent group sentinel-cfg | cut -d: -f3)
  run install -d -m 0750 -o root -g root "$INSTALL_DIR"
  run install -d -m 0750 -o root -g root "$INSTALL_DIR/docker" "$INSTALL_DIR/lockfiles" "$INSTALL_DIR/patches"
  run install -d -m 0755 -o root -g root "$INSTALL_DIR/config"
  run install -d -m 0750 -o root -g sentinel-cfg "$INSTALL_DIR/certs"
  run install -d -m 0700 -o root -g root "$INSTALL_DIR/secrets"
  run install -d -m 0755 -o root -g root "$(dirname "$AGENTS_DIR")"
  [[ -d $AGENTS_DIR ]] || run install -d -m 0755 -o 65534 -g root "$AGENTS_DIR"

  # Build recipe: copy only what is missing; never replace an operator's file.
  local f rel dst
  for f in "$PAYLOAD_DIR"/docker/* "$PAYLOAD_DIR"/lockfiles/* "$PAYLOAD_DIR"/patches/*; do
    rel=${f#"$PAYLOAD_DIR"/}
    dst=$INSTALL_DIR/$rel
    if [[ ! -e $dst ]]; then
      install -m 0644 -o root -g root "$f" "$dst"
      log "installed $dst"
    elif ! cmp -s "$f" "$dst"; then
      warning "$dst differs from the installer's copy; keeping yours."
    fi
  done
  ok "Directories and build files in place"
}

# Locate the pinned commit: fetch it into $INSTALL_DIR/src, or read it from the
# local clone given with --source. Either way the build reads that commit only.
sn_source() {
  local src
  if [[ -n ${OPT_SOURCE:-} ]]; then
    local out
    src=$(cd "$OPT_SOURCE" 2>/dev/null && pwd -P) || die "--source $OPT_SOURCE is not a directory."
    [[ -e $src/.git ]] || die "--source $src is not the top folder of a git clone." "Pass a full clone of $SENTINEL_REPO."
    # Git's ownership check stays on: under sudo it trusts clones owned by root or by the sudo user.
    # Read the answer from stdout only: git writes warnings and trace output to stderr.
    if ! out=$(git -C "$src" rev-parse --is-shallow-repository 2>/dev/null); then
      out=$(git -C "$src" rev-parse --is-shallow-repository 2>&1 >/dev/null) || true
      local why
      why=$(grep -m1 '^fatal:' <<<"$out") || why=${out%%$'\n'*}
      die "Git refuses to read --source $src." "$why" "Pass a clone owned by root or by the user running sudo."
    fi
    # Reading a shallow or partial clone could make git download into the operator's clone as root.
    [[ $out == false ]] || die "--source $src is a shallow clone." "Pass a full clone of $SENTINEL_REPO."
    [[ -z $(git -C "$src" config --get-regexp '^(extensions\.partialclone|remote\..+\.promisor)$' | awk '$2 != "false"') ]] ||
      die "--source $src is a partial clone." "Pass a full clone of $SENTINEL_REPO."
    git -C "$src" cat-file -e "$SENTINEL_COMMIT^{commit}" 2>/dev/null ||
      die "--source $src does not contain commit ${SENTINEL_COMMIT:0:7}." "Run 'git fetch origin' there, or pass a full clone of $SENTINEL_REPO."
    SRC_DIR=$src
    return 0
  fi
  src=$INSTALL_DIR/src
  if [[ -d $src/.git ]] && git -C "$src" cat-file -e "$SENTINEL_COMMIT^{commit}" 2>/dev/null; then
    info "Source commit ${SENTINEL_COMMIT:0:7} already present in $src"
  else
    info "Fetching $SENTINEL_REPO @ ${SENTINEL_COMMIT:0:7}"
    if [[ ! -d $src/.git ]]; then
      run install -d -m 0755 "$src"
      run git -C "$src" init -q
    fi
    # By URL, not through a remote: a folder left by installer 1.0.0 has an origin
    # that points at another repository.
    run env GIT_TERMINAL_PROMPT=0 git -C "$src" fetch --quiet --depth 1 "$SENTINEL_REPO" "$SENTINEL_COMMIT" ||
      die "Could not fetch SENTINEL source from $SENTINEL_REPO." "Check access to github.com, or pass a full local clone with --source DIR."
  fi
  git -C "$src" cat-file -e "$SENTINEL_COMMIT^{commit}" 2>/dev/null || die "Commit $SENTINEL_COMMIT is not available in $src."
  SRC_DIR=$src
}

sn_build_images() {
  if (( SN_IMAGES )); then
    ok "Images project-sentinel-{backend,frontend}:$SN_VERSION already exist; reusing them"
    return 0
  fi
  step "Building SENTINEL $SENTINEL_BUILD images"
  sn_source
  local b=$INSTALL_DIR/build
  info "Recreating the generated build context $b"
  rm -rf -- "$b"
  install -d -m 0755 "$b"
  # The source sits at $SENTINEL_SUBDIR in the build context, where the patches and Dockerfiles expect it.
  git -C "$SRC_DIR" archive --format=tar --prefix="$SENTINEL_SUBDIR/" "$SENTINEL_COMMIT" | tar -x -C "$b" ||
    die "Could not extract commit ${SENTINEL_COMMIT:0:7} from $SRC_DIR."
  cp -a "$INSTALL_DIR/docker" "$INSTALL_DIR/lockfiles" "$b/"
  local p
  for p in "$INSTALL_DIR"/patches/*.patch; do
    info "Applying $(basename "$p")"
    (cd "$b" && GIT_CEILING_DIRECTORIES=$INSTALL_DIR run git apply -p1 --whitespace=nowarn "$p") ||
      die "Patch $(basename "$p") does not apply to the SENTINEL source."
  done
  printf '%s\n' '**/node_modules' '**/.env' '**/.cache' '**/build' >"$b/.dockerignore"

  info "Building the backend image (Node.js)"
  run_visible docker build --progress=plain -f "$b/docker/backend.Dockerfile" -t "project-sentinel-backend:$SN_VERSION" "$b" ||
    die "Backend image build failed." "See $LOG_FILE"
  info "Building the frontend image (React production build + nginx); this is the slow step"
  run_visible docker build --progress=plain -f "$b/docker/frontend.Dockerfile" -t "project-sentinel-frontend:$SN_VERSION" "$b" ||
    die "Frontend image build failed." "See $LOG_FILE"
  SN_IMAGES=1
  ok "Built project-sentinel-backend:$SN_VERSION and project-sentinel-frontend:$SN_VERSION"
}

bcrypt_hash() {
  # Password on stdin, never on a command line.
  docker run --rm -i --network none --entrypoint node "project-sentinel-backend:$SN_VERSION" \
    -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(require('bcrypt').hashSync(s.replace(/\n\$/,''),12)))"
}

parse_location() {
  LOC_LAT='' LOC_LON='' LOC_CITY='' LOC_COUNTRY=''
  local loc=${OPT_LOCATION:-}
  if [[ -z $loc ]] && is_interactive; then
    say ""
    say "  The threat map draws attack paths towards this server. Enter its location,"
    say "  as LAT,LON,City,Country (e.g. -7.4333,109.2333,Purwokerto,Indonesia), or leave empty."
    ask loc "Server location" ""
  fi
  [[ -n $loc ]] || return 0
  IFS=',' read -r LOC_LAT LOC_LON LOC_CITY LOC_COUNTRY <<<"$loc"
  [[ $LOC_LAT =~ ^-?[0-9]+(\.[0-9]+)?$ && $LOC_LON =~ ^-?[0-9]+(\.[0-9]+)?$ ]] ||
    die "--location must look like LAT,LON,City,Country (got '$loc')."
  [[ $LOC_CITY$LOC_COUNTRY =~ ^[A-Za-z0-9\ .\'-]*$ ]] || die "City and country may only contain letters, digits, spaces, dots, apostrophes and dashes."
}

sn_config() {
  local envf=$INSTALL_DIR/.env key
  if [[ -f $envf ]]; then
    for key in SENTINEL_VERSION ADMIN_USERNAME ADMIN_PASSWORD_HASH JWT_SECRET CORS_ORIGINS; do
      env_get "$envf" "$key" >/dev/null || die "$envf exists but has no $key." "Fix the file (a backup is advisable) and rerun; the installer does not rewrite an existing configuration."
    done
    ok "Keeping the existing configuration $envf"
    return 0
  fi
  step "Generating configuration"
  parse_location
  local pw hash jwt
  pw=$(gen_password 20)
  hash=$(printf '%s' "$pw" | bcrypt_hash) || die "Could not hash the admin password."
  [[ $hash == \$2* ]] || die "Unexpected bcrypt output while hashing the admin password."
  jwt=$(rand_chars 64 'A-Za-z0-9')
  (umask 077; printf '%s\n' "$pw" >"$INSTALL_DIR/secrets/admin-password")
  chmod 0600 "$INSTALL_DIR/secrets/admin-password"

  write_file "$envf" 0600 <<EOF || true
# SENTINEL configuration, generated by setup.sh $INSTALLER_VERSION on $(date -u +%FT%TZ).
# root:root 0600. Never commit or share this file. Values containing \$ are single-quoted.

# --- build (source: $SENTINEL_REPO) ---
SENTINEL_COMMIT=$SENTINEL_COMMIT
SENTINEL_VERSION=$SN_VERSION
SENTINEL_CFG_GID=$SENTINEL_CFG_GID

# --- network ---
SENTINEL_PORT=$SN_PORT
SENTINEL_SUBNET=$SN_SUBNET
SENTINEL_HOSTNAME=$SN_HOSTNAME
WAZUH_GID=$WAZUH_GID

# --- sign-in (password: $INSTALL_DIR/secrets/admin-password) ---
ADMIN_USERNAME=$OPT_ADMIN_USER
ADMIN_PASSWORD_HASH='$hash'
JWT_SECRET=$jwt

# --- browser origins allowed to call the API ---
CORS_ORIGINS=$(cors_origins "$SN_PORT")

# --- map destination marker (empty = application default) ---
SERVER_LAT=$LOC_LAT
SERVER_LON=$LOC_LON
SERVER_CITY=$LOC_CITY
SERVER_COUNTRY=$LOC_COUNTRY
EOF
  ok "Wrote $envf (0600) and $INSTALL_DIR/secrets/admin-password (0600)"
}

sn_certs() {
  local d=$INSTALL_DIR/certs crt=$INSTALL_DIR/certs/sentinel.pem key=$INSTALL_DIR/certs/sentinel-key.pem
  case $CERT_STATE in
    ok)
      ok "Keeping the existing TLS certificate"
      return 0 ;;
    provided)
      step "Installing the provided TLS certificate"
      backup_file "$crt"; backup_file "$key"
      install -m 0440 -o root -g sentinel-cfg "$OPT_CERT" "$crt"
      install -m 0440 -o root -g sentinel-cfg "$OPT_KEY" "$key"
      ok "Installed $crt"
      return 0 ;;
  esac
  step "Creating a local CA and TLS certificate"
  local ca_dir=$INSTALL_DIR/secrets/ca san n tmp
  install -d -m 0700 "$ca_dir"
  if [[ ! -s $ca_dir/ca-key.pem ]]; then
    run openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
      -keyout "$ca_dir/ca-key.pem" -out "$d/sentinel-ca.pem" -days 3650 \
      -subj "/O=SENTINEL/CN=SENTINEL local CA ($SN_HOSTNAME)" \
      -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign"
    chmod 0600 "$ca_dir/ca-key.pem"; chmod 0444 "$d/sentinel-ca.pem"
  fi
  san=''
  for n in "${CERT_NAMES[@]}"; do
    if [[ $n =~ ^[0-9.]+$ ]]; then san+="IP:$n,"; else san+="DNS:$n,"; fi
  done
  san=${san%,}
  tmp=$(mktemp -d)
  run openssl req -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes \
    -keyout "$tmp/key.pem" -out "$tmp/req.csr" -subj "/O=SENTINEL/CN=$SN_HOSTNAME"
  printf 'subjectAltName=%s\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=serverAuth\n' "$san" >"$tmp/ext.cnf"
  run openssl x509 -req -in "$tmp/req.csr" -CA "$d/sentinel-ca.pem" -CAkey "$ca_dir/ca-key.pem" \
    -CAcreateserial -CAserial "$ca_dir/ca.srl" -out "$tmp/cert.pem" -days 825 -sha256 -extfile "$tmp/ext.cnf"
  install -m 0440 -o root -g sentinel-cfg "$tmp/cert.pem" "$crt"
  install -m 0440 -o root -g sentinel-cfg "$tmp/key.pem" "$key"
  rm -rf -- "$tmp"
  ok "Certificate for: $(join_by ', ' "${CERT_NAMES[@]}") (valid 825 days)"
  info "Browsers trust it once the CA is imported: $d/sentinel-ca.pem"
}

sn_compose() {
  local f=$INSTALL_DIR/docker-compose.yml
  if [[ -f $f ]]; then
    ok "Keeping the existing $f"
    return 0
  fi
  step "Writing $f"
  local alerts_mount etc_mount vols=''
  if [[ $WAZUH_LOGS_KIND == volume ]]; then
    alerts_mount=$'      - type: volume\n        source: wazuh_logs\n        target: /var/ossec/logs/alerts\n        read_only: true\n        volume:\n          subpath: alerts\n          nocopy: true'
    vols+=$'  wazuh_logs:\n    external: true\n    name: '"$WAZUH_LOGS_REF"$'\n'
  else
    alerts_mount=$'      - type: bind\n        source: '"$WAZUH_LOGS_PATH/alerts"$'\n        target: /var/ossec/logs/alerts\n        read_only: true'
  fi
  if [[ $WAZUH_ETC_KIND == volume ]]; then
    etc_mount=$'      - type: volume\n        source: wazuh_etc\n        target: /wazuh-etc\n        read_only: true\n        volume:\n          nocopy: true'
    vols+=$'  wazuh_etc:\n    external: true\n    name: '"$WAZUH_ETC_REF"$'\n'
  else
    etc_mount=$'      - type: bind\n        source: '"$WAZUH_ETC_PATH"$'\n        target: /wazuh-etc\n        read_only: true'
  fi
  local source_note
  if [[ $WAZUH_MODE == docker ]]; then
    source_note="Wazuh manager container $WAZUH_CONTAINER (volumes $WAZUH_LOGS_REF, $WAZUH_ETC_REF)"
  else
    source_note="native Wazuh manager ($WAZUH_LOGS_PATH, $WAZUH_ETC_PATH)"
  fi

  HDR_DATE=$(date -u +%FT%TZ) HDR_VER=$INSTALLER_VERSION SRC_NOTE=$source_note \
  ALERTS_MOUNT=$alerts_mount ETC_MOUNT=$etc_mount EXT_VOLS=$vols AGENTS=$AGENTS_DIR \
  perl -0pe 's/@@(\w+)@@/$ENV{$1}/g' "$PAYLOAD_DIR/compose.template.yml" | write_file "$f" 0640 || true
  run docker compose --project-directory "$INSTALL_DIR" -f "$f" config -q ||
    die "The generated compose file does not validate with this Docker Compose version." \
      "See $LOG_FILE. Volume sub-paths need Docker Engine 26+ and a recent Compose v2."
  ok "Wrote and validated $f"
}

sn_up() {
  step "Starting SENTINEL"
  run docker compose --project-directory "$INSTALL_DIR" -f "$INSTALL_DIR/docker-compose.yml" up -d --no-build ||
    die "docker compose up failed." "See: docker compose --project-directory $INSTALL_DIR logs"
  sn_wait_healthy 300
}

sn_wait_healthy() {
  local limit=$1 waited=0 names n st all
  info "Waiting for the containers to report healthy (up to $((limit / 60)) minutes)"
  while (( waited < limit )); do
    mapfile -t names < <(sn_containers)
    all=1
    (( ${#names[@]} >= 3 )) || all=0
    for n in "${names[@]}"; do
      st=$(container_health "$n")
      [[ $st == running/healthy ]] || all=0
      if [[ $st == exited/* || $st == */unhealthy ]]; then
        err "$n is $st"
        hint "Logs: docker logs $n"
        return 1
      fi
    done
    (( all )) && { ok "All SENTINEL containers are healthy"; return 0; }
    sleep 5; waited=$((waited + 5))
  done
  err "SENTINEL containers did not become healthy within $((limit / 60)) minutes."
  return 1
}

install_sentinel() {
  if (( PLAN_SN_START )); then
    sn_up
    return
  fi
  (( PLAN_SENTINEL )) || return 0
  # After a fresh Wazuh deployment the integration parameters are known only now.
  if (( PLAN_WAZUH )); then
    detect_wazuh
    [[ $WAZUH_MODE == docker && -n $WAZUH_GID ]] || die "Could not locate the new Wazuh manager's volumes."
  fi
  [[ -n $WAZUH_GID ]] || die "Could not determine the Wazuh group id that owns alerts.json."
  sn_prepare
  sn_build_images
  sn_config
  sn_certs
  sn_compose
  sn_up
}
