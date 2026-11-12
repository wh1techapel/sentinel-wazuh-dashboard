#!/usr/bin/env bash
# SENTINEL Academy backup.
#
# Writes one timestamped, consistent archive per run and prunes old ones. Covers:
#   - the Academy database (academy.db) via SQLite's online backup API — WAL-safe, no service stop;
#   - the Replay Engine session folder (ledger, status, verification);
#   - the Wazuh Academy agent registrations (client.keys) and the current alert archive;
#   - the configuration (.env, certs) so a restore has everything in one place.
#
# Run from the install directory (the dir that holds compose.yml), as root (a systemd timer does this daily).
#
#   ACADEMY_BACKUP_DIR           where archives go (default /var/backups/sentinel-academy)
#   ACADEMY_BACKUP_RETAIN_DAYS   keep archives newer than this many days (default 14)
set -Eeuo pipefail
cd "$(dirname "$(readlink -f "$0")")"

BACKUP_DIR=${ACADEMY_BACKUP_DIR:-/var/backups/sentinel-academy}
RETAIN_DAYS=${ACADEMY_BACKUP_RETAIN_DAYS:-14}
ts() { date -u +%FT%TZ; }
PROJECT_PREFIX=sentinel-academy   # compose project name -> volume prefix

install -d -m 0700 "$BACKUP_DIR"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
work=$(mktemp -d); trap 'rm -rf -- "$work"' EXIT

# 1) Academy database — online backup (reads a consistent snapshot even while the backend writes).
if [[ -f data/db/academy.db ]]; then
  python3 - data/db/academy.db "$work/academy.db" <<'PY'
import sqlite3, sys
src = sqlite3.connect(sys.argv[1])          # backup() only reads the source; it is not modified
dst = sqlite3.connect(sys.argv[2])
with dst:
    src.backup(dst)
src.close(); dst.close()
PY
  echo "$(ts) backup: academy.db snapshot taken"
else
  echo "$(ts) backup: WARNING data/db/academy.db not found"
fi

# 2) Replay Engine session folder (ledger, status, verify).
[[ -d data/replay-data/sessions ]] && cp -a data/replay-data/sessions "$work/replay-sessions" || true

# 3) Wazuh Academy agent registrations + current alert archive (from the named volumes).
docker run --rm -v "${PROJECT_PREFIX}_wazuh-academy-etc:/v:ro" -v "$work:/out" busybox:1.37.0 \
  sh -c 'cd /v && tar czf /out/wazuh-academy-etc.tgz client.keys 2>/dev/null || true' || true
docker run --rm -v "${PROJECT_PREFIX}_wazuh-academy-logs:/v:ro" -v "$work:/out" busybox:1.37.0 \
  sh -c 'cd /v/alerts 2>/dev/null && tar czf /out/wazuh-academy-alerts.tgz . 2>/dev/null || true' || true

# 4) Configuration (secrets kept 0600 inside the 0600 archive).
tar czf "$work/config.tgz" .env certs 2>/dev/null || true

out="$BACKUP_DIR/academy-backup-$stamp.tar.gz"
tar czf "$out" -C "$work" .
chmod 0600 "$out"
bytes=$(stat -c %s "$out" 2>/dev/null || echo 0)
echo "$(ts) backup: wrote $out (${bytes} bytes)"

# Marker the backend reads for the admin "Status sistem" view (world-readable; data/db is the backend's /data).
if [[ -d data/db ]]; then
  printf '{"at":"%s","bytes":%s,"file":"%s"}\n' "$(ts)" "$bytes" "$(basename "$out")" >data/db/.last-backup.json
  chmod 0644 data/db/.last-backup.json
fi

# 5) Retention.
deleted=$(find "$BACKUP_DIR" -maxdepth 1 -name 'academy-backup-*.tar.gz' -type f -mtime +"$RETAIN_DAYS" -print -delete | wc -l)
echo "$(ts) backup: kept archives newer than ${RETAIN_DAYS} days (pruned ${deleted})"
