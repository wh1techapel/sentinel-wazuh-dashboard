#!/usr/bin/env bash
# Fresh throwaway login and TLS key for this test stack only. Nothing is printed.
set -euo pipefail
cd "$(dirname "$0")"; mkdir -p fixture certs secrets; umask 077
[ -s secrets/pw ] || head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > secrets/pw
HASH=$(docker run --rm --network none -e PW="$(cat secrets/pw)" --entrypoint node project-sentinel-backend:2e59b5f-12 -e "process.stdout.write(require('bcrypt').hashSync(process.env.PW, 10))")
printf "ADMIN_PASSWORD_HASH='%s'\nJWT_SECRET=%s\n" "$HASH" "$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')" > .env
umask 022
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 3 -subj /CN=localhost -addext subjectAltName=IP:127.0.0.1 -keyout certs/sentinel-key.pem -out certs/sentinel.pem 2>/dev/null
chmod 644 certs/*; chown -R 1000:1000 secrets fixture .env
