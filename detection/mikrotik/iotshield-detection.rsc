# IoT Shield: telemetri untuk S3 (port scan) dan S6 (ICMP flood) di MikroTik RB2011, RouterOS v6.47.
#
# HANYA MENCATAT. Tidak ada aturan drop, reject, atau address-list. action=log meneruskan paket ke aturan
# berikutnya, dan rantai iots-icmp selalu kembali (return) ke rantai asal.
# Laju log dibatasi: S3 maksimal 20 baris/detik, S6 maksimal 10 baris/detik.
#
# Sebelum menjalankan (backup):
#   /export file=iotshield-pre-detection
#   /system backup save name=iotshield-pre-detection
# Jalankan:
#   /import file-name=iotshield-detection.rsc
# Batalkan:
#   /import file-name=iotshield-rollback.rsc

# 1. Kirim topik "firewall" ke rsyslog Mini PC (10.10.10.5:5514/udp).
/system logging action
:if ([:len [find where name="iotshield"]] = 0) do={
  add name=iotshield target=remote remote=10.10.10.5 remote-port=5514 src-address=10.10.10.1 bsd-syslog=no
}
/system logging
:if ([:len [find where action="iotshield"]] = 0) do={
  add topics=firewall action=iotshield
}

# 2. Hapus versi lama skrip ini (aman dijalankan ulang).
/ip firewall filter remove [find where comment~"^IOTS-"]

# 3. Rantai S6: ping sampai 20 paket/detik per IP sumber dianggap normal dan tidak dicatat.
#    Kelebihannya dicatat dengan prefix IOTS-ICMP, maksimal 10 baris/detik untuk semua sumber.
/ip firewall filter
add chain=iots-icmp action=return dst-limit=20,40,src-address/1m comment="IOTS-S6 ping <=20/detik per sumber: normal, tidak dicatat"
add chain=iots-icmp action=log log-prefix="IOTS-ICMP" limit=10,20:packet comment="IOTS-S6 catat ping di atas 20/detik, maks 10 baris/detik"
add chain=iots-icmp action=return comment="IOTS-S6 kembali ke rantai asal, aturan berikutnya tetap berlaku"

# 4. Pasang di paling atas forward dan input. Karena semuanya hanya mencatat atau melompat lalu kembali,
#    urutan ini tidak mengubah keputusan firewall yang sudah ada.
:local top [/ip firewall filter find where dynamic=no and !(comment~"^IOTS-")]
:if ([:len $top] > 0) do={
  :local p [:pick $top 0]
  add place-before=$p chain=forward action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-address=10.10.0.0/16 dst-port=!22,80,443,1883,8080,8443 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke lab, di luar port layanan, maks 20/detik"
  add place-before=$p chain=input action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-port=!53 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke router, maks 20/detik"
  add place-before=$p chain=forward action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping yang diteruskan"
  add place-before=$p chain=input action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping ke router"
} else={
  add chain=forward action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-address=10.10.0.0/16 dst-port=!22,80,443,1883,8080,8443 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke lab, di luar port layanan, maks 20/detik"
  add chain=input action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-port=!53 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke router, maks 20/detik"
  add chain=forward action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping yang diteruskan"
  add chain=input action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping ke router"
}

:log info "IoT Shield: aturan pencatatan S3/S6 terpasang"
/ip firewall filter print where comment~"^IOTS-"
