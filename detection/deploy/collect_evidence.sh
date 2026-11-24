#!/usr/bin/env bash
# Kumpulkan bukti end-to-end dari produksi setelah pengujian nyata. HANYA MEMBACA.
#   sudo deploy/collect_evidence.sh "2026-11-06T09:00:00Z" [label]
# Hasil: evidence/e2e-<label>-<ts>/ berisi
#   alerts.jsonl        alert skenario (dan pendukung 5710/5760) sejak waktu mulai, dari alerts.json produksi
#   mikrotik.log        baris IOTS- dari /var/log/iotshield/mikrotik.log sejak waktu mulai
#   agents.txt          status agent Wazuh
#   sentinel-view.txt   cara backend SENTINEL (kode branch ini) menormalkan alert tersebut: skenario, tujuan, alasan
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Jalankan dengan sudo." >&2; exit 1; }
SINCE="${1:?Usage: $0 <waktu-mulai ISO, mis. 2026-11-06T09:00:00Z> [label]}"; LABEL="${2:-run}"
K="$(cd "$(dirname "$0")/.." && pwd)"; M=wazuh-wazuh.manager-1
OUT="$K/evidence/e2e-$LABEL-$(date -u +%Y%m%dT%H%M%SZ)"; mkdir -p "$OUT"
SINCE_EPOCH=$(date -u -d "$SINCE" +%s)

docker exec "$M" cat /var/ossec/logs/alerts/alerts.json | python3 -c '
import json, sys, datetime as dt
since = int(sys.argv[1]); keep = {"100250","100251","100260","100271","100272","100273","100280","5712","5763","5720","5710","5760"}
for line in sys.stdin:
    try: a = json.loads(line)
    except Exception: continue
    t = dt.datetime.strptime(a["timestamp"][:19], "%Y-%m-%dT%H:%M:%S").replace(tzinfo=dt.timezone.utc).timestamp()
    if t >= since and a["rule"]["id"] in keep: print(json.dumps(a))
' "$SINCE_EPOCH" > "$OUT/alerts.jsonl"

if [ -r /var/log/iotshield/mikrotik.log ]; then
  python3 -c '
import sys, datetime as dt
since = int(sys.argv[1])
for line in open("/var/log/iotshield/mikrotik.log", errors="replace"):
    try: t = dt.datetime.fromisoformat(line.split(" ", 1)[0]).timestamp()
    except Exception: continue
    if t >= since and "IOTS-" in line: sys.stdout.write(line)
' "$SINCE_EPOCH" > "$OUT/mikrotik.log"
else
  echo "(belum ada /var/log/iotshield/mikrotik.log)" > "$OUT/mikrotik.log"
fi

docker exec "$M" /var/ossec/bin/agent_control -l > "$OUT/agents.txt" 2>&1 || true

B="$K/../src/tools/project-sentinel/backend"
docker run --rm --network none --entrypoint node -v "$B/lib:/app/lib:ro" -v "$OUT/alerts.jsonl:/tmp/alerts.json:ro" -w /app \
  project-sentinel-backend:2e59b5f-12 -e "
const {createAlertsService}=require('./lib/alertsService');
const s=createAlertsService({alertsPath:'/tmp/alerts.json',serverIp:'172.30.10.2',target:{lat:-7,lon:109,city:'Purwokerto',country:'Indonesia'},clientKeysPath:'/none'});
s.getAlerts({hours:168,limit:5000}).then(r=>{for(const a of r.alerts.reverse()){if(!a.scenario)continue;
console.log([a.timestamp,a.rule_id,'lvl'+a.rule_level,a.scenario.code,a.scenario.name,'src='+a.source_ip,'dst='+(a.destination_ip||'Tidak diketahui')+(a.destination_port?':'+a.destination_port:''),'('+(a.destination_source||'-')+')','host='+(a.destination_host||'-'),'bukti='+(a.correlation?a.correlation.evidence_lines:0)+' baris'].join(' | '));}});" \
  > "$OUT/sentinel-view.txt" 2>&1 || true

chown -R "${SUDO_UID:-1000}:${SUDO_GID:-1000}" "$OUT"
echo "Bukti: $OUT"
for f in alerts.jsonl mikrotik.log sentinel-view.txt; do printf '  %-18s %s baris\n' "$f" "$(wc -l < "$OUT/$f")"; done
python3 -c '
import json, sys, collections
c = collections.Counter((a["rule"]["id"], (a.get("data") or {}).get("srcip")) for a in map(json.loads, open(sys.argv[1])))
for (r, s), n in sorted(c.items()): print(f"  rule {r:>6}  src {s}  x{n}")
' "$OUT/alerts.jsonl"
