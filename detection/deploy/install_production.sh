#!/usr/bin/env bash
# IoT Shield: pasang deteksi S1/S3/S4/S6 di Mini PC produksi (iotshield-soc).
#
#   sudo deploy/install_production.sh backup         simpan konfigurasi saat ini, tidak mengubah apa pun
#   sudo deploy/install_production.sh host           rsyslog penerima MikroTik (5514/udp) + logrotate; restart rsyslog (<1 detik)
#   sudo deploy/install_production.sh wazuh          rules, decoder, agent.conf, localfile; restart wazuh.manager (~1 menit)
#   sudo deploy/install_production.sh verify         cek tanpa mengubah apa pun
#   sudo deploy/install_production.sh sync           samakan ossec.conf aktif dengan wazuh_manager.conf (restart daemon bila beda)
#   sudo deploy/install_production.sh rollback DIR   kembalikan dari backup DIR (log di /var/log/iotshield tidak dihapus)
#
# Tidak menyentuh: volume Docker, alerts/arsip, indexer, dashboard, SENTINEL, IP/VLAN, Active Response.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Jalankan dengan sudo." >&2; exit 1; }
K="$(cd "$(dirname "$0")/.." && pwd)"
M=wazuh-wazuh.manager-1
CONF=/opt/wazuh-docker/config/wazuh_cluster/wazuh_manager.conf
RULES_SRC=/opt/wazuh-docker/config/wazuh_rules
BK_ROOT=/var/backups/iotshield-detection
MARK="IoT Shield S3/S6: log firewall MikroTik"

log() { printf '[%s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }

backup() {
  local b="$BK_ROOT/$(date -u +%Y%m%dT%H%M%SZ)"
  install -d -m 0700 "$b"
  cp -a "$CONF" "$b/wazuh_manager.conf"
  docker exec "$M" tar -C /var/ossec/etc -cf - rules decoders shared/default/agent.conf > "$b/ossec-etc.tar"
  tar -C /etc -cf "$b/etc-rsyslog-logrotate.tar" rsyslog.d logrotate.d
  ( cd "$b" && sha256sum ./* > SHA256SUMS )
  log "backup: $b"
  echo "$b"
}

host() {
  install -d -o syslog -g adm -m 0750 /var/log/iotshield
  [ -e /var/log/iotshield/mikrotik.log ] || install -o syslog -g adm -m 0640 /dev/null /var/log/iotshield/mikrotik.log
  install -o root -g root -m 0644 "$K/host/30-iotshield-mikrotik.conf" /etc/rsyslog.d/30-iotshield-mikrotik.conf
  install -o root -g root -m 0644 "$K/host/iotshield-mikrotik.logrotate" /etc/logrotate.d/iotshield-mikrotik
  if ! rsyslogd -N1 >/tmp/iotshield-rsyslog-check.txt 2>&1; then
    cat /tmp/iotshield-rsyslog-check.txt >&2
    rm -f /etc/rsyslog.d/30-iotshield-mikrotik.conf /etc/logrotate.d/iotshield-mikrotik
    echo "Konfigurasi rsyslog ditolak. Berkas dihapus, rsyslog tidak di-restart." >&2; exit 1
  fi
  logrotate -d /etc/logrotate.d/iotshield-mikrotik >/dev/null 2>&1 || { echo "logrotate menolak konfigurasi" >&2; exit 1; }
  systemctl restart rsyslog
  sleep 1
  systemctl is-active rsyslog
  # Tanpa pipe ke grep -q: di bawah pipefail, SIGPIPE bisa membuat cek gagal palsu.
  local L; L="$(ss -lun)"
  grep -q '10.10.10.5:5514' <<<"$L" && log "rsyslog mendengar 10.10.10.5:5514/udp" || { echo "rsyslog tidak mendengar 5514" >&2; exit 1; }
}

add_localfile() {
  grep -q "$MARK" "$CONF" && { log "localfile MikroTik sudah ada di wazuh_manager.conf"; return; }
  python3 - "$CONF" "$MARK" <<'PY'
import sys
p, mark = sys.argv[1], sys.argv[2]
s = open(p).read()
block = (f"  <!-- {mark} (rsyslog 5514/udp -> /var/log/iotshield). Dipasang oleh install_production.sh -->\n"
         "  <localfile>\n    <log_format>syslog</log_format>\n"
         "    <location>/host/var/log/iotshield/mikrotik.log</location>\n  </localfile>\n\n")
i = s.rfind("</ossec_config>")
assert i > 0, "tidak menemukan </ossec_config>"
open(p, "w").write(s[:i] + block + s[i:])
PY
  log "localfile MikroTik ditambahkan ke $CONF"
}

# Di stack ini 0-wazuh-init (image wazuh-docker 4.14.8) gagal saat `docker compose restart`: volume multigroups
# kosong, skrip mencoba menyalin dari data_tmp yang sudah dihapus pada start pertama, lalu keluar sebelum menyalin
# /wazuh-config-mount. Akibatnya perubahan wazuh_manager.conf tidak pernah sampai ke ossec.conf aktif. Fungsi ini
# menyamakan keduanya langsung di volume lalu me-restart daemon Wazuh di dalam container.
sync_active_conf() {
  local a b
  a=$(docker exec "$M" sha256sum /wazuh-config-mount/etc/ossec.conf | cut -d' ' -f1)
  b=$(docker exec "$M" sha256sum /var/ossec/etc/ossec.conf | cut -d' ' -f1)
  [ "$a" = "$b" ] && { log "ossec.conf aktif sudah sama dengan wazuh_manager.conf"; return; }
  docker exec "$M" sh -c 'cp /var/ossec/etc/ossec.conf /var/ossec/etc/ossec.conf.bak-$(date -u +%Y%m%dT%H%M%SZ) &&
    cp /wazuh-config-mount/etc/ossec.conf /var/ossec/etc/ossec.conf.new && chown root:wazuh /var/ossec/etc/ossec.conf.new &&
    chmod 640 /var/ossec/etc/ossec.conf.new && mv /var/ossec/etc/ossec.conf.new /var/ossec/etc/ossec.conf'
  docker exec "$M" /var/ossec/bin/wazuh-logcollector -t && docker exec "$M" /var/ossec/bin/wazuh-analysisd -t \
    || { echo "ossec.conf baru ditolak Wazuh; salinan .bak ada di /var/ossec/etc" >&2; exit 1; }
  docker exec "$M" /var/ossec/bin/wazuh-control restart >/dev/null
  log "ossec.conf aktif disamakan dan daemon Wazuh di-restart"
}

wazuh() {
  [ -e /var/log/iotshield/mikrotik.log ] || { echo "Jalankan 'host' dulu." >&2; exit 1; }
  touch /etc/stack-watchdog/maintenance; trap 'rm -f /etc/stack-watchdog/maintenance' EXIT
  docker cp "$K/wazuh/iotshield_rules.xml" "$M:/var/ossec/etc/rules/iotshield_rules.xml"
  docker cp "$K/wazuh/iotshield_decoders.xml" "$M:/var/ossec/etc/decoders/iotshield_decoders.xml"
  docker cp "$K/wazuh/agent.conf" "$M:/var/ossec/etc/shared/default/agent.conf"
  docker exec "$M" chown wazuh:wazuh /var/ossec/etc/rules/iotshield_rules.xml /var/ossec/etc/decoders/iotshield_decoders.xml /var/ossec/etc/shared/default/agent.conf
  docker exec "$M" chmod 660 /var/ossec/etc/rules/iotshield_rules.xml /var/ossec/etc/decoders/iotshield_decoders.xml /var/ossec/etc/shared/default/agent.conf
  if ! docker exec "$M" /var/ossec/bin/wazuh-analysisd -t || ! docker exec "$M" /var/ossec/bin/verify-agent-conf; then
    echo "Wazuh menolak konfigurasi. Pulihkan dengan: $0 rollback <dir backup terakhir>" >&2; exit 1
  fi
  # Salinan sumber di samping stack_watchdog_rules.xml (tidak di-mount; aturan aktif ada di volume wazuh_etc).
  install -m 0644 "$K/wazuh/iotshield_rules.xml" "$K/wazuh/iotshield_decoders.xml" "$K/wazuh/agent.conf" "$RULES_SRC/"
  add_localfile
  log "restart wazuh.manager (agent menyangga event, SENTINEL tetap jalan)"
  ( cd /opt/wazuh-docker && docker compose restart wazuh.manager )
  for _ in $(seq 1 60); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' "$M")" = healthy ] && break; sleep 5
  done
  docker inspect -f 'manager: {{.State.Health.Status}}' "$M"
  sync_active_conf
  verify
}

verify() {
  local ok=0
  docker exec "$M" sh -c 'ls /var/ossec/etc/rules/iotshield_rules.xml /var/ossec/etc/decoders/iotshield_decoders.xml' >/dev/null && log "OK rules/decoder terpasang" || ok=1
  docker exec "$M" grep -q '/host/var/log/iotshield/mikrotik.log' /var/ossec/etc/ossec.conf && log "OK logcollector membaca mikrotik.log" || { log "BELUM logcollector mikrotik.log"; ok=1; }
  docker exec "$M" sh -c "grep -q 'raspi-01' /var/ossec/etc/shared/default/agent.conf" && log "OK agent.conf memuat log Mosquitto untuk raspi-01" || ok=1
  local line='2026-11-06T09:00:01.000000+00:00 mikrotik mikrotik-fw: firewall,info IOTS-SCAN forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, proto TCP (SYN), 10.10.99.253:40001->10.10.20.10:21, len 60'
  local out; out="$(echo "$line" | docker exec -i "$M" /var/ossec/bin/wazuh-logtest 2>&1)"
  grep -q "id: '100261'" <<<"$out" && log "OK logtest: baris MikroTik -> aturan 100261" || { log "GAGAL logtest 100261"; ok=1; }
  local L; L="$(ss -lun)"
  systemctl is-active --quiet rsyslog && grep -q '10.10.10.5:5514' <<<"$L" && log "OK rsyslog 10.10.10.5:5514/udp" || { log "BELUM rsyslog 5514"; ok=1; }
  docker exec "$M" /var/ossec/bin/agent_control -l | grep raspi-01 || true
  command -v stack-verify >/dev/null && stack-verify 2>&1 | tail -4 || true
  return $ok
}

rollback() {
  local b="${1:?Usage: $0 rollback /var/backups/iotshield-detection/<ts>}"
  [ -f "$b/wazuh_manager.conf" ] || { echo "Backup tidak lengkap: $b" >&2; exit 1; }
  ( cd "$b" && sha256sum -c SHA256SUMS )
  touch /etc/stack-watchdog/maintenance; trap 'rm -f /etc/stack-watchdog/maintenance' EXIT
  cp -a "$b/wazuh_manager.conf" "$CONF"
  docker exec "$M" rm -f /var/ossec/etc/rules/iotshield_rules.xml /var/ossec/etc/decoders/iotshield_decoders.xml
  docker exec -i "$M" tar -C /var/ossec/etc -xf - shared/default/agent.conf < "$b/ossec-etc.tar"
  rm -f "$RULES_SRC/iotshield_rules.xml" "$RULES_SRC/iotshield_decoders.xml" "$RULES_SRC/agent.conf"
  rm -f /etc/rsyslog.d/30-iotshield-mikrotik.conf /etc/logrotate.d/iotshield-mikrotik
  systemctl restart rsyslog
  ( cd /opt/wazuh-docker && docker compose restart wazuh.manager )
  for _ in $(seq 1 60); do
    [ "$(docker inspect -f '{{.State.Health.Status}}' "$M")" = healthy ] && break; sleep 5
  done
  sync_active_conf
  log "rollback selesai dari $b (log /var/log/iotshield dibiarkan)"
}

case "${1:-}" in
  backup) backup ;;
  host) host ;;
  wazuh) wazuh ;;
  verify) verify ;;
  sync) sync_active_conf ;;
  rollback) rollback "${2:-}" ;;
  *) sed -n '2,12p' "$0"; exit 2 ;;
esac
