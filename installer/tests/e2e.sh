#!/usr/bin/env bash
# End-to-end check inside a sandbox: sign in to SENTINEL, inject one test event
# into Wazuh, and wait until SENTINEL's API returns the resulting alert.
#   e2e.sh docker   inject through the Wazuh API (POST /events)
#   e2e.sh native   append a syslog line to a file the native manager monitors
# Secrets are read from their files and passed on stdin; nothing is printed.
set -Eeuo pipefail
mode=$1
I=/opt/project-sentinel
port=$(grep '^SENTINEL_PORT=' "$I/.env" | cut -d= -f2)
user=$(grep '^ADMIN_USERNAME=' "$I/.env" | cut -d= -f2)
base=https://127.0.0.1:$port
marker="e2e$(date +%s)"
srcip=203.0.113.250

login_body() { printf '{"username":"%s","password":"%s"}' "$user" "$(cat "$I/secrets/admin-password")"; }
token=$(login_body | curl -sk -H "Origin: $base" -H 'Content-Type: application/json' --data-binary @- "$base/api/auth/login" |
        sed -n 's/.*"token":"\([^"]*\)".*/\1/p')
[[ -n $token ]] || { echo "FAIL: SENTINEL sign-in"; exit 1; }
echo "PASS: SENTINEL sign-in returned a token"

bad=$(printf '{"username":"%s","password":"wrong-password"}' "$user" |
      curl -sk -o /dev/null -w '%{http_code}' -H "Origin: $base" -H 'Content-Type: application/json' --data-binary @- "$base/api/auth/login")
[[ $bad == 401 ]] && echo "PASS: wrong password rejected (401)" || { echo "FAIL: wrong password answered $bad"; exit 1; }

line="$(LC_ALL=C date '+%b %e %H:%M:%S') $(hostname) sshd[4242]: Failed password for invalid user $marker from $srcip port 50022 ssh2"
case $mode in
  docker)
    creds=/opt/wazuh-docker/single-node/.credentials
    api_pw=$(grep '^WAZUH_API_WAZUH_WUI_PASSWORD=' "$creds" | cut -d= -f2)
    wtoken=$(printf 'user = "wazuh-wui:%s"\n' "$api_pw" |
             curl -sk -K - -X POST 'https://127.0.0.1:55000/security/user/authenticate?raw=true')
    [[ -n $wtoken && $wtoken != *error* ]] || { echo "FAIL: Wazuh API authentication with the generated password"; exit 1; }
    echo "PASS: Wazuh API accepts the generated wazuh-wui password"
    code=$(printf '{"events":["%s"]}' "$line" |
           curl -sk -o /dev/null -w '%{http_code}' -H "Authorization: Bearer $wtoken" -H 'Content-Type: application/json' \
             --data-binary @- -X POST https://127.0.0.1:55000/events)
    [[ $code == 200 ]] || { echo "FAIL: POST /events answered $code"; exit 1; }
    ;;
  native)
    printf '%s\n' "$line" >>/var/log/sbx-auth.log
    ;;
esac
echo "INFO: injected test event ($marker from $srcip)"

for i in $(seq 1 40); do
  body=$(curl -sk -H "Authorization: Bearer $token" "$base/api/alerts?agent=all&hours=1&limit=500")
  if grep -q "$marker" <<<"$body"; then
    echo "PASS: alert for $marker visible through SENTINEL /api/alerts after ~$((i * 3))s"
    grep -o '"rule_id":"[0-9]*"' <<<"$body" | sort | uniq -c | head -5 | sed 's/^/INFO: /'
    exit 0
  fi
  sleep 3
done
echo "FAIL: alert for $marker did not reach SENTINEL within 120s"
exit 1
