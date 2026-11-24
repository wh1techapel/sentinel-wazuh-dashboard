# shellcheck shell=bash
# Wazuh: kernel setting and a new single-node deployment based on the official
# wazuh-docker repository. Existing Wazuh installations are never modified.
#
# Reference: https://documentation.wazuh.com/current/deployment-options/docker/wazuh-container.html

ensure_max_map_count() {
  (( PLAN_SYSCTL )) || return 0
  step "Setting vm.max_map_count=262144"
  write_file /etc/sysctl.d/99-wazuh-max-map-count.conf 0644 <<<"vm.max_map_count=262144" || true
  run sysctl -w vm.max_map_count=262144
  ok "vm.max_map_count is $(cat /proc/sys/vm/max_map_count)"
}

# Literal (non-regex) replacement in a file; values come from the environment
# so they never appear on a command line or in the log.
replace_literal() {
  local file=$1
  FROM=$2 TO=$3 perl -0pi -e 's/\Q$ENV{FROM}\E/$ENV{TO}/g' "$file"
}

# Hash a password with the indexer's own tool (bcrypt, as the docs describe).
indexer_hash() {
  local pw=$1 image="wazuh/wazuh-indexer:$WAZUH_DEPLOY_VERSION" out
  out=$(WZ_PW=$pw docker run --rm --network none -e WZ_PW -e JAVA_HOME=/usr/share/wazuh-indexer/jdk \
        --entrypoint bash "$image" /usr/share/wazuh-indexer/plugins/opensearch-security/tools/hash.sh -env WZ_PW 2>>"$LOG_FILE" | tail -n1)
  [[ $out == \$2* ]] || die "Could not hash a password with $image (hash.sh)."
  printf '%s' "$out"
}

# Rewrite internal_users.yml: new hashes for admin and kibanaserver, and drop
# the demo accounts (kibanaro, logstash, readall, snapshotrestore) whose
# passwords are published in the upstream file. Wazuh does not use them.
write_internal_users() {
  local file=$1 admin_hash=$2 kibana_hash=$3
  ADMIN_HASH=$admin_hash KIBANA_HASH=$kibana_hash perl -0pi -e '
    my @keep = ("admin", "kibanaserver");
    my ($head, @blocks) = split /^(?=[a-z][A-Za-z0-9_-]*:\s*$)/m, $_;
    my $out = $head;
    for my $b (@blocks) {
      my ($name) = $b =~ /^([A-Za-z0-9_-]+):/;
      next unless grep { $_ eq $name } @keep;
      my $h = $name eq "admin" ? $ENV{ADMIN_HASH} : $ENV{KIBANA_HASH};
      $b =~ s/^(\s+hash:\s*).*$/$1"$h"/m;
      $out .= $b;
    }
    $_ = $out;
  ' "$file"
}

deploy_wazuh() {
  (( PLAN_WAZUH )) || return 0
  local v=$WAZUH_DEPLOY_VERSION dir=$WAZUH_DIR sn=$WAZUH_DIR/single-node
  step "Deploying Wazuh $v single-node (Docker) in $dir"

  if [[ -f $sn/docker-compose.yml ]]; then
    info "Using the existing checkout in $dir"
    local tag
    tag=$(git -C "$dir" describe --tags --exact-match 2>/dev/null || true)
    [[ -z $tag || $tag == "v$v" ]] || block_exit "$dir is a wazuh-docker checkout of $tag, not v$v." \
      "Remove or move it, or pass --wazuh-version ${tag#v}."
  else
    run install -d -m 0750 "$dir"
    run git clone --quiet --depth 1 --branch "v$v" https://github.com/wazuh/wazuh-docker.git "$dir" ||
      die "Could not clone wazuh-docker v$v." "Check access to github.com."
  fi
  chmod 0750 "$dir"

  local creds=$sn/.credentials
  if [[ -f $creds ]]; then
    info "Credentials already generated earlier ($creds); not regenerating"
  else
    info "Pulling Wazuh $v images (about 2.3 GB, takes a while on first install)"
    run docker compose --project-directory "$sn" -f "$sn/docker-compose.yml" pull ||
      die "Could not pull the Wazuh images." "Check access to Docker Hub."

    # Keep pristine copies of the upstream files we edit.
    local f
    for f in docker-compose.yml config/wazuh_indexer/internal_users.yml config/wazuh_dashboard/wazuh.yml config/wazuh_cluster/wazuh_manager.conf; do
      [[ -e $sn/$f.orig ]] || cp -p "$sn/$f" "$sn/$f.orig"
    done

    local admin_pw kibana_pw api_pw admin_hash kibana_hash
    admin_pw=$(gen_password 24)
    kibana_pw=$(gen_password 24)
    api_pw=$(gen_password 24)
    info "Hashing the new indexer passwords with hash.sh"
    admin_hash=$(indexer_hash "$admin_pw") || exit 1
    kibana_hash=$(indexer_hash "$kibana_pw") || exit 1
    write_internal_users "$sn/config/wazuh_indexer/internal_users.yml" "$admin_hash" "$kibana_hash"
    grep -qF "$admin_hash" "$sn/config/wazuh_indexer/internal_users.yml" ||
      die "internal_users.yml was not updated as expected; stopping before the first start."

    replace_literal "$sn/docker-compose.yml" "INDEXER_PASSWORD=SecretPassword" "INDEXER_PASSWORD=$admin_pw"
    replace_literal "$sn/docker-compose.yml" "DASHBOARD_PASSWORD=kibanaserver" "DASHBOARD_PASSWORD=$kibana_pw"
    replace_literal "$sn/docker-compose.yml" "API_PASSWORD=MyS3cr37P450r.*-" "API_PASSWORD=$api_pw"
    replace_literal "$sn/config/wazuh_dashboard/wazuh.yml" 'password: "MyS3cr37P450r.*-"' "password: \"$api_pw\""
    # Back-end ports stay on the host only.
    replace_literal "$sn/docker-compose.yml" '"9200:9200"' '"127.0.0.1:9200:9200"'
    replace_literal "$sn/docker-compose.yml" '"55000:55000"' '"127.0.0.1:55000:55000"'
    if (( ! OPT_VD )); then
      perl -0pi -e 's{(<vulnerability-detection>\s*<enabled>)yes(</enabled>)}{${1}no$2}' "$sn/config/wazuh_cluster/wazuh_manager.conf"
    fi
    if grep -q -e 'SecretPassword' -e 'MyS3cr37P450r' -e 'DASHBOARD_PASSWORD=kibanaserver' "$sn/docker-compose.yml" "$sn/config/wazuh_dashboard/wazuh.yml"; then
      die "A default Wazuh password is still present after editing; stopping before the first start." \
        "The upstream files may have changed. Compare $sn/docker-compose.yml with docker-compose.yml.orig."
    fi
    chmod 0600 "$sn/docker-compose.yml" "$sn/config/wazuh_dashboard/wazuh.yml"

    (
      umask 077
      cat >"$creds" <<EOF
# Wazuh $v credentials generated by SENTINEL setup.sh on $(date -u +%FT%TZ)
# Dashboard: https://<this host>/  (user admin)
WAZUH_INDEXER_ADMIN_PASSWORD=$admin_pw
WAZUH_KIBANASERVER_PASSWORD=$kibana_pw
WAZUH_API_WAZUH_WUI_PASSWORD=$api_pw
EOF
    )
    ok "Random passwords set for admin, kibanaserver and wazuh-wui (stored in $creds)"
  fi

  if [[ ! -s $sn/config/wazuh_indexer_ssl_certs/root-ca.pem ]]; then
    info "Generating indexer certificates (official wazuh-certs-generator)"
    run docker compose --project-directory "$sn" -f "$sn/generate-indexer-certs.yml" run --rm generator ||
      die "Certificate generation failed."
  else
    info "Indexer certificates already exist; reusing them"
  fi

  info "Starting the Wazuh stack"
  run docker compose --project-directory "$sn" -f "$sn/docker-compose.yml" up -d || die "Wazuh did not start." "See: docker compose -f $sn/docker-compose.yml logs"
  wait_for_wazuh "$sn"
  ok "Wazuh $v is running"
}

wait_for_wazuh() {
  local sn=$1 mgr i logs st
  info "Waiting for the Wazuh manager (up to 10 minutes)"
  for i in $(seq 1 120); do
    mgr=$(docker compose --project-directory "$sn" -f "$sn/docker-compose.yml" ps -q wazuh.manager 2>/dev/null || true)
    if [[ -n $mgr ]]; then
      logs=$(mount_of "$mgr" /var/ossec/logs | cut -d'|' -f3)
      st=$(docker exec "$mgr" /var/ossec/bin/wazuh-control status 2>/dev/null || true)
      if [[ -n $logs && -d $logs/alerts && $st == *"wazuh-analysisd is running"* ]]; then
        info "Manager ready after $((i * 5)) s"
        return 0
      fi
    fi
    sleep 5
  done
  die "The Wazuh manager did not become ready within 10 minutes." "Check: docker compose -f $sn/docker-compose.yml logs wazuh.manager"
}
