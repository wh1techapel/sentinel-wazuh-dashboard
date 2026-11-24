/export file=iotshield-pre-detection
/system backup save name=iotshield-pre-detection
{
:if ([:len [/system logging action find where name="iotshield"]] = 0) do={/system logging action add name=iotshield target=remote remote=10.10.10.5 remote-port=5514 src-address=10.10.10.1 bsd-syslog=no}
:if ([:len [/system logging find where action="iotshield"]] = 0) do={/system logging add topics=firewall action=iotshield}
/ip firewall filter remove [/ip firewall filter find where comment~"^IOTS-"]
/ip firewall filter add chain=iots-icmp action=return dst-limit=20,40,src-address/1m comment="IOTS-S6 ping normal maks 20 per detik per sumber, tidak dicatat"
/ip firewall filter add chain=iots-icmp action=log log-prefix="IOTS-ICMP" limit=10,20:packet comment="IOTS-S6 catat ping di atas 20 per detik, maks 10 baris per detik"
/ip firewall filter add chain=iots-icmp action=return comment="IOTS-S6 kembali ke rantai asal"
:local top [/ip firewall filter find where dynamic=no and !(comment~"^IOTS-")]
:if ([:len $top] > 0) do={
:local p [:pick $top 0]
/ip firewall filter add place-before=$p chain=forward action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-address=10.10.0.0/16 dst-port=!22,80,443,1883,8080,8443 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke lab"
/ip firewall filter add place-before=$p chain=input action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-port=!53 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke router"
/ip firewall filter add place-before=$p chain=forward action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping yang diteruskan"
/ip firewall filter add place-before=$p chain=input action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping ke router"
} else={
/ip firewall filter add chain=forward action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-address=10.10.0.0/16 dst-port=!22,80,443,1883,8080,8443 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke lab"
/ip firewall filter add chain=input action=log log-prefix="IOTS-SCAN" protocol=tcp tcp-flags=syn,!ack connection-state=new src-address=10.10.99.0/24 dst-port=!53 limit=20,40:packet comment="IOTS-S3 catat SYN baru VLAN 99 ke router"
/ip firewall filter add chain=forward action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping yang diteruskan"
/ip firewall filter add chain=input action=jump jump-target=iots-icmp protocol=icmp icmp-options=8:0 comment="IOTS-S6 periksa laju ping ke router"
}
:log info "IoT Shield: aturan pencatatan S3/S6 terpasang"
}
/system logging action print where name="iotshield"
/ip firewall filter print terse
