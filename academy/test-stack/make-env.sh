#!/usr/bin/env bash
# Kredensial, sertifikat TLS, dan fixture sekali pakai untuk stack uji ini saja. Tidak ada yang dicetak.
# Database Academy (data/) dikosongkan setiap kali, jadi setiap uji mulai dari nol.
#   sudo bash make-env.sh
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p fixture certs secrets out
rm -rf data && mkdir -p data
umask 077
[ -s secrets/pw ] || head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' > secrets/pw
# Hash dibuat dengan bcrypt di image backend produksi (modul yang sama dengan yang memverifikasinya).
HASH=$(docker run --rm -i --network none --entrypoint node project-sentinel-backend:2e59b5f-13 \
  -e 'let s="";process.stdin.on("data",(d)=>{s+=d;}).on("end",()=>console.log(require("/app/node_modules/bcrypt").hashSync(s.trim(),12)))' < secrets/pw)
# Kutip tunggal: Compose tidak menafsirkan "$" di dalam hash bcrypt.
printf "ADMIN_PASSWORD_HASH='%s'\nJWT_SECRET=%s\n" "$HASH" "$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')" > .env
umask 022
openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 3 -subj /CN=localhost \
  -addext subjectAltName=IP:127.0.0.1 -keyout certs/sentinel-key.pem -out certs/sentinel.pem 2>/dev/null
chmod 644 certs/*
node make-fixture.js fixture
chown -R 1000:1000 secrets fixture data out certs .env
