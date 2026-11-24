#!/usr/bin/env bash
# Installer acceptance scenarios, each in a disposable sandbox (see sandbox.sh).
#
#   sudo tests/scenarios.sh a    fresh server: installs Docker, Wazuh and SENTINEL
#   sudo tests/scenarios.sh c    rerun on scenario A's sandbox: nothing may change
#   sudo tests/scenarios.sh b    partial server: distro Docker + native Wazuh exist
#   sudo tests/scenarios.sh d    conflicts on scenario B's sandbox before SENTINEL is installed
#
# Output is also written to tests/results/scenario-<x>.log.
set -Euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SBX=$HERE/sandbox.sh
RES=$HERE/results
mkdir -p "$RES"
FAILS=0
LOCATION="-7.4333,109.2333,Purwokerto,Indonesia"

pass() { echo "PASS: $*"; }
fail() { echo "FAIL: $*"; FAILS=$((FAILS + 1)); }
in_sbx() { "$SBX" exec "$NAME" "$@"; }
setup_sh() { in_sbx /root/sentinel-installer/setup.sh --no-color "$@"; }
expect_rc() { # expect_rc WANT LABEL CMD...
  local want=$1 label=$2 rc; shift 2
  "$@"; rc=$?
  if [[ $rc == "$want" ]]; then pass "$label (exit $rc)"; else fail "$label: exit $rc, expected $want"; fi
}
section() { printf '\n======== %s ========\n' "$*"; }

# Everything that must not change between runs of the installer.
snapshot() {
  in_sbx sh -c '
    docker ps -a --format "{{.Names}}" | sort | while read -r c; do
      docker inspect --format "{{.Name}} {{.Id}} {{.State.StartedAt}} restarts={{.RestartCount}}" "$c"
    done
    for f in /opt/project-sentinel/.env /opt/project-sentinel/docker-compose.yml /opt/project-sentinel/certs/sentinel.pem \
             /opt/project-sentinel/secrets/admin-password /opt/wazuh-docker/single-node/docker-compose.yml \
             /opt/wazuh-docker/single-node/.credentials /var/ossec/etc/ossec.conf; do
      [ -e "$f" ] && sha256sum "$f"
    done
    docker volume ls -q | sort
    ls /opt/project-sentinel | grep -c "bak-" || true
    systemctl show -p ActiveEnterTimestampMonotonic --value wazuh-manager 2>/dev/null || true
  ' 2>/dev/null
}

check_secrets_not_logged() {
  in_sbx sh -c '
    pw=$(cat /opt/project-sentinel/secrets/admin-password)
    jwt=$(grep "^JWT_SECRET=" /opt/project-sentinel/.env | cut -d= -f2)
    [ -n "$pw" ] && [ -n "$jwt" ] || exit 2
    hit=0
    for f in /var/log/sentinel-setup/*.log; do
      grep -qF "$pw" "$f" && hit=1
      grep -qF "$jwt" "$f" && hit=1
      if [ -f /opt/wazuh-docker/single-node/.credentials ]; then
        for v in $(grep -v "^#" /opt/wazuh-docker/single-node/.credentials | cut -s -d= -f2); do
          [ -n "$v" ] && grep -qF "$v" "$f" && hit=1
        done
      fi
    done
    exit $hit'
  case $? in
    0) pass "no generated secret appears in the install logs" ;;
    2) fail "secrets missing, cannot check the logs" ;;
    *) fail "a secret was found in an install log" ;;
  esac
}

check_perms() {
  local out
  out=$(in_sbx sh -c 'stat -c "%n %U:%G %a" /opt/project-sentinel /opt/project-sentinel/.env /opt/project-sentinel/secrets \
        /opt/project-sentinel/secrets/admin-password /opt/project-sentinel/certs/sentinel-key.pem /var/log/sentinel-setup/*.log \
        $( [ -d /opt/wazuh-docker ] && echo /opt/wazuh-docker/single-node/.credentials /opt/wazuh-docker/single-node/docker-compose.yml )')
  echo "$out" | sed 's/^/INFO: /'
  if grep -Eq '\.env root:root 600$' <<<"$out" && grep -Eq 'admin-password root:root 600$' <<<"$out" &&
     grep -Eq 'sentinel-key.pem root:sentinel-cfg 440$' <<<"$out" && ! grep -Eq '\.log .* 6[0-9][1-9]$' <<<"$out"; then
    pass "secret files are root-only (0600/0440)"
  else
    fail "unexpected permissions on secret files"
  fi
}

# ---------------------------------------------------------------------------

scenario_a() {
  NAME=sbx-a
  section "Scenario A: fresh server"
  "$SBX" destroy "$NAME"; "$SBX" create "$NAME" && "$SBX" push "$NAME" || { fail "sandbox setup"; return; }
  in_sbx sh -c 'for t in docker git curl openssl; do command -v $t >/dev/null && echo "present: $t"; done; echo "(none of docker git curl openssl should be listed above)"'

  section "A1 --check (read-only)"
  expect_rc 0 "check on a fresh host" setup_sh --check
  section "A2 --plan (read-only)"
  expect_rc 0 "plan on a fresh host" setup_sh --plan
  if in_sbx sh -c '[ ! -e /opt/project-sentinel ] && [ ! -e /opt/wazuh-docker ] && ! command -v docker'; then
    pass "--check/--plan changed nothing"; else fail "--check/--plan left changes behind"; fi

  section "A3 --install without --yes and without a terminal"
  expect_rc 3 "install refuses to proceed without confirmation" setup_sh --install

  section "A4 --install --yes"
  local t0=$SECONDS
  expect_rc 0 "full installation" setup_sh --install --yes --no-vulnerability-detection --location "$LOCATION"
  echo "INFO: installation took $(( (SECONDS - t0) / 60 )) min $(( (SECONDS - t0) % 60 )) s"

  section "A5 verification"
  in_sbx sh -c 'dpkg-query -W -f="\${Package} \${Version}\n" docker-ce docker-compose-plugin docker-buildx-plugin git curl openssl' | sed 's/^/INFO: /'
  expect_rc 0 "status" setup_sh --status
  in_sbx /root/sentinel-installer/tests/e2e.sh docker; [[ $? == 0 ]] && pass "end-to-end alert flow" || fail "end-to-end alert flow"
  local c
  c=$(in_sbx sh -c 'curl -sk -o /dev/null -w "%{http_code}" -u admin:SecretPassword https://127.0.0.1:9200/')
  [[ $c == 401 ]] && pass "documented default indexer password rejected (401)" || fail "default indexer password answered $c"
  c=$(in_sbx sh -c 'curl -sk -o /dev/null -w "%{http_code}" -u kibanaro:kibanaro https://127.0.0.1:9200/')
  [[ $c == 401 ]] && pass "demo user kibanaro removed (401)" || fail "demo user kibanaro answered $c"
  c=$(in_sbx sh -c 'pw=$(grep ^WAZUH_INDEXER_ADMIN_PASSWORD= /opt/wazuh-docker/single-node/.credentials | cut -d= -f2); printf "user = \"admin:%s\"\n" "$pw" | curl -sk -K - -o /dev/null -w "%{http_code}" https://127.0.0.1:9200/')
  [[ $c == 200 ]] && pass "generated indexer admin password works (200)" || fail "generated indexer password answered $c"
  in_sbx sh -c 'ss -Hltn | awk "{print \$4}" | grep -E ":(9200|55000|443|1514|1515|8443)$" | sort' | sed 's/^/INFO: listening /'
  if in_sbx sh -c 'ss -Hltn | awk "{print \$4}" | grep -E ":(9200|55000)$" | grep -vq "^127.0.0.1:"'; then
    fail "9200 or 55000 listens beyond 127.0.0.1"; else pass "9200 and 55000 listen on 127.0.0.1 only"; fi
  check_perms
  check_secrets_not_logged
  snapshot >"$RES/sbx-a.snapshot"
  echo "INFO: snapshot saved for scenario C"
}

scenario_c() {
  NAME=sbx-a
  section "Scenario C: existing SENTINEL deployment (rerun on scenario A's host)"
  [[ -s $RES/sbx-a.snapshot ]] || { fail "run scenario a first"; return; }
  "$SBX" push "$NAME"
  local before after
  before=$(snapshot)
  expect_rc 0 "check" setup_sh --check
  setup_sh --plan 2>&1 | tee "$RES/.c-plan.txt"
  grep -q "Nothing to install" "$RES/.c-plan.txt" && pass "plan reports nothing to install" || fail "plan proposes changes"
  expect_rc 0 "install --yes on an installed host" setup_sh --install --yes
  expect_rc 0 "status" setup_sh --status
  after=$(snapshot)
  if [[ $before == "$after" ]]; then
    pass "containers (ids, start times, restarts), configuration files, volumes and backups are unchanged"
  else
    fail "the rerun changed something:"; diff <(echo "$before") <(echo "$after") | sed 's/^/    /'
  fi
  in_sbx /root/sentinel-installer/tests/e2e.sh docker; [[ $? == 0 ]] && pass "alert flow still works" || fail "alert flow after rerun"

  section "C2 other options do not alter an existing deployment"
  before=$(snapshot)
  expect_rc 0 "install --yes --port 9443 on an installed host" setup_sh --install --yes --port 9443
  after=$(snapshot)
  [[ $before == "$after" ]] && pass "existing port and configuration kept" || fail "option changed the existing deployment"
}

scenario_b() {
  NAME=sbx-b
  section "Scenario B: partially configured server"
  "$SBX" destroy "$NAME"; "$SBX" create "$NAME" && "$SBX" push "$NAME" || { fail "sandbox setup"; return; }
  echo "INFO: preparing: Ubuntu's docker.io + docker-compose-v2 + docker-buildx, git/curl, native wazuh-manager $WAZUH_V"
  in_sbx bash -s <<'EOF' >"$RES/.b-prep.log" 2>&1 || fail "preparation (see results/.b-prep.log)"
set -e
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q curl git gnupg ca-certificates docker.io docker-compose-v2 docker-buildx
systemctl enable --now docker
curl -fsSL https://packages.wazuh.com/key/GPG-KEY-WAZUH | gpg --no-default-keyring --keyring gnupg-ring:/usr/share/keyrings/wazuh.gpg --import
chmod 644 /usr/share/keyrings/wazuh.gpg
echo "deb [signed-by=/usr/share/keyrings/wazuh.gpg] https://packages.wazuh.com/4.x/apt/ stable main" >/etc/apt/sources.list.d/wazuh.list
apt-get update -q
apt-get install -y -q wazuh-manager=4.14.8-1
# Test-host settings: no CVE feed download, no indexer, and one extra log file to inject events.
sed -i '0,/<vulnerability-detection>/{n;s|<enabled>yes</enabled>|<enabled>no</enabled>|}' /var/ossec/etc/ossec.conf
sed -i '/<indexer>/,/<\/indexer>/ s|<enabled>yes</enabled>|<enabled>no</enabled>|' /var/ossec/etc/ossec.conf
touch /var/log/sbx-auth.log
sed -i 's|</ossec_config>|  <localfile>\n    <log_format>syslog</log_format>\n    <location>/var/log/sbx-auth.log</location>\n  </localfile>\n</ossec_config>|' /var/ossec/etc/ossec.conf
systemctl daemon-reload
systemctl enable --now wazuh-manager
for i in $(seq 1 60); do [ -e /var/ossec/logs/alerts/alerts.json ] && break; sleep 2; done
EOF
  in_sbx sh -c 'docker version --format "docker.io {{.Server.Version}}"; docker compose version --short; /var/ossec/bin/wazuh-control info -v; systemctl is-active wazuh-manager' | sed 's/^/INFO: /'

  section "B1 --check"
  expect_rc 0 "check on a partial host" setup_sh --check
  section "B2 --plan"
  setup_sh --plan 2>&1 | tee "$RES/.b-plan.txt"
  if grep -q "Install Docker Engine" "$RES/.b-plan.txt" || grep -q "Deploy Wazuh" "$RES/.b-plan.txt"; then
    fail "plan would reinstall Docker or deploy Wazuh"; else pass "plan reuses Docker and the native Wazuh manager"; fi
  grep -q "Reuse the existing Wazuh manager" "$RES/.b-plan.txt" && pass "plan states the Wazuh reuse" || fail "plan does not mention reusing Wazuh"
}

scenario_b_install() {
  NAME=sbx-b
  section "B3 --install --yes (only SENTINEL is installed)"
  local pid_before pid_after pkgs_before pkgs_after
  pid_before=$(in_sbx systemctl show -p ActiveEnterTimestampMonotonic --value wazuh-manager)
  pkgs_before=$(in_sbx dpkg-query -W -f='${Package} ${Version}\n' | sort)
  expect_rc 0 "install on a partial host" setup_sh --install --yes --location "$LOCATION"
  pid_after=$(in_sbx systemctl show -p ActiveEnterTimestampMonotonic --value wazuh-manager)
  pkgs_after=$(in_sbx dpkg-query -W -f='${Package} ${Version}\n' | sort)
  [[ $pid_before == "$pid_after" ]] && pass "wazuh-manager was not restarted (active since monotonic $pid_after)" || fail "wazuh-manager restarted ($pid_before -> $pid_after)"
  [[ $pkgs_before == "$pkgs_after" ]] && pass "no packages were installed, removed or upgraded" || { fail "package set changed:"; diff <(echo "$pkgs_before") <(echo "$pkgs_after") | sed 's/^/    /'; }
  in_sbx sh -c '! dpkg-query -W docker-ce >/dev/null 2>&1' && pass "docker-ce was not installed over docker.io" || fail "docker-ce got installed"
  expect_rc 0 "status" setup_sh --status
  in_sbx /root/sentinel-installer/tests/e2e.sh native; [[ $? == 0 ]] && pass "end-to-end alert flow (native Wazuh)" || fail "end-to-end alert flow (native Wazuh)"
  check_perms
  check_secrets_not_logged
  section "B4 rerun"
  local before after
  before=$(snapshot)
  expect_rc 0 "second install --yes" setup_sh --install --yes
  after=$(snapshot)
  [[ $before == "$after" ]] && pass "rerun changed nothing" || { fail "rerun changed:"; diff <(echo "$before") <(echo "$after") | sed 's/^/    /'; }
}

scenario_d() {
  NAME=sbx-b
  section "Scenario D: conflicting configuration (sandbox B, before SENTINEL is installed)"
  in_sbx sh -c '[ ! -e /opt/project-sentinel ]' || { fail "SENTINEL already installed in sbx-b; run d before b-install"; return; }
  local before after

  section "D1 dashboard port taken by another service"
  # An unrelated program listening on the dashboard port. (The script is a file:
  # systemd-run would expand "$s" on its command line.)
  printf '%s\n' 'use IO::Socket::INET;' \
    'my $s = IO::Socket::INET->new(LocalPort => 8443, Listen => 5, ReuseAddr => 1) or die "bind: $!";' \
    'sleep 3600;' | in_sbx sh -c 'cat > /root/dummy-8443.pl'
  in_sbx systemd-run --unit=sbx-dummy-8443 --quiet perl /root/dummy-8443.pl
  sleep 2
  in_sbx ss -Hltn 'sport = :8443' | sed 's/^/INFO: listening: /'
  before=$(snapshot)
  setup_sh --plan 2>&1 | tee "$RES/.d1.txt"; local rc=${PIPESTATUS[0]}
  [[ $rc == 2 ]] && pass "plan blocked (exit 2)" || fail "plan exit $rc, expected 2"
  grep -q "Port 8443/tcp is already used by perl" "$RES/.d1.txt" && pass "conflict names the port and the process" || fail "conflict message unclear"
  expect_rc 2 "install --yes stops safely" setup_sh --install --yes
  after=$(snapshot)
  if [[ $before == "$after" ]] && in_sbx sh -c '[ ! -e /opt/project-sentinel ] && ! getent group sentinel-cfg && ! docker network inspect sentinel-net >/dev/null 2>&1'; then
    pass "nothing was created or changed"; else fail "blocked install left changes"; fi
  expect_rc 0 "--port 9443 avoids the conflict (plan)" setup_sh --plan --port 9443
  in_sbx systemctl stop sbx-dummy-8443

  section "D2 a foreign Docker network named sentinel-net"
  in_sbx docker network create --subnet 172.31.99.0/24 sentinel-net >/dev/null
  setup_sh --plan 2>&1 | tee "$RES/.d2.txt"; rc=${PIPESTATUS[0]}
  [[ $rc == 2 ]] && grep -q "sentinel-net already exists" "$RES/.d2.txt" && pass "foreign network detected, blocked (exit 2)" || fail "foreign network not handled (exit $rc)"
  in_sbx docker network rm sentinel-net >/dev/null

  section "D3 Wazuh manager installed but stopped"
  in_sbx systemctl stop wazuh-manager
  setup_sh --plan 2>&1 | tee "$RES/.d3.txt"; rc=${PIPESTATUS[0]}
  [[ $rc == 2 ]] && grep -q "installed but not running" "$RES/.d3.txt" && pass "stopped Wazuh reported, not started, not replaced (exit 2)" || fail "stopped Wazuh not handled (exit $rc)"
  in_sbx sh -c '! systemctl is-active --quiet wazuh-manager' && pass "installer did not start wazuh-manager itself" || fail "wazuh-manager was started by the installer"
  in_sbx systemctl start wazuh-manager
  sleep 5

  section "D4 Docker daemon stopped"
  in_sbx systemctl stop docker.socket docker.service
  setup_sh --plan 2>&1 | tee "$RES/.d4.txt"; rc=${PIPESTATUS[0]}
  grep -q "Enable and start the existing docker.service" "$RES/.d4.txt" && pass "stopped daemon detected; plan proposes starting it, not reinstalling" || fail "stopped daemon not handled (exit $rc)"
  in_sbx systemctl start docker.service
}

WAZUH_V=4.14.8
for s in "$@"; do
  case $s in
    a) scenario_a ;;
    c) scenario_c ;;
    b) scenario_b ;;
    b-install) scenario_b_install ;;
    d) scenario_d ;;
    *) echo "unknown scenario $s" >&2; exit 64 ;;
  esac
done
section "Result"
if (( FAILS )); then echo "$FAILS check(s) FAILED"; exit 1; fi
echo "all checks passed"
