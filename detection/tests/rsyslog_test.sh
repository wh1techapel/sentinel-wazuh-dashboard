#!/usr/bin/env bash
# Uji fungsional penerima rsyslog MikroTik di container sekali pakai (Ubuntu 24.04, rsyslog dari arsip Ubuntu).
# Produksi tidak disentuh: konfigurasi diuji dengan alamat 127.0.0.1 sebagai "MikroTik", lalu baris hasilnya
# diumpankan ke wazuh-logtest di sandbox. Usage: sudo tests/rsyslog_test.sh
set -euo pipefail
D="$(cd "$(dirname "$0")/.." && pwd)"; N=iots-rsyslog-test; OUT="$D/evidence/rsyslog-test"
mkdir -p "$OUT"
docker rm -f "$N" >/dev/null 2>&1 || true
trap 'docker rm -f "$N" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$N" --memory=512m --cpus=1 -v "$D/host:/kit:ro" --entrypoint sleep sentinel-sbx:noble 600 >/dev/null
docker exec "$N" sh -c 'apt-get update -qq >/dev/null 2>&1 && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq --no-install-recommends rsyslog >/dev/null 2>&1; rsyslogd -v | head -1'
docker exec "$N" bash -c '
  set -e
  sed -e "s/address=\"10.10.10.5\"/address=\"0.0.0.0\"/" -e "s/\$fromhost-ip == \"10.10.10.1\"/\$fromhost-ip == \"127.0.0.1\"/" /kit/30-iotshield-mikrotik.conf > /etc/rsyslog-test.conf
  install -d -o syslog -g adm -m 0750 /var/log/iotshield
  rsyslogd -N1 -f /etc/rsyslog-test.conf 2>&1 | tail -1
  rsyslogd -f /etc/rsyslog-test.conf -i /run/rsyslog-test.pid
  sleep 1
  ETH=$(hostname -I | awk "{print \$1}")
  # Format RouterOS v6 bsd-syslog=no (tanpa header waktu) dan bsd-syslog=yes (dengan header RFC 3164).
  printf "<134>firewall,info IOTS-SCAN forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, proto TCP (SYN), 10.10.99.253:40001->10.10.20.10:21, len 60" > /dev/udp/127.0.0.1/5514
  printf "<134>Nov  6 09:00:01 MikroTik firewall,info IOTS-ICMP forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, proto ICMP (type 8, code 0), 10.10.99.253->10.10.20.10, len 84" > /dev/udp/127.0.0.1/5514
  # Pemalsuan: sumber bukan MikroTik harus dibuang.
  printf "<134>firewall,info IOTS-SCAN forward: in:vlan99 out:vlan20, src-mac 00:0c:29:aa:bb:cc, proto TCP (SYN), 10.10.99.66:40001->10.10.20.10:22, len 60" > /dev/udp/$ETH/5514
  sleep 1
  ls -l /var/log/iotshield/
  cat /var/log/iotshield/mikrotik.log
' | tee "$OUT/rsyslog-run.txt"
docker exec "$N" cat /var/log/iotshield/mikrotik.log > "$OUT/mikrotik.log"
echo "--- dekode di sandbox Wazuh:"
docker exec -i iots-detect-sbx /var/ossec/bin/wazuh-logtest < "$OUT/mikrotik.log" 2>&1 | grep -E "name:|action:|srcip:|dstip:|dstport:|id:" | tee "$OUT/logtest.txt"
lines=$(wc -l < "$OUT/mikrotik.log")
spoof=$(grep -c '10.10.99.66' "$OUT/mikrotik.log" || true)
[ "$lines" = 2 ] && [ "$spoof" = 0 ] && echo "PASS 2 baris MikroTik ditulis, baris dari sumber lain dibuang" || echo "FAIL baris=$lines palsu=$spoof"
