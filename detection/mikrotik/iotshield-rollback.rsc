# IoT Shield: hapus semua aturan pencatatan S3/S6 dan pengiriman log ke Mini PC.
# Jalankan: /import file-name=iotshield-rollback.rsc
/ip firewall filter remove [find where comment~"^IOTS-"]
/system logging remove [find where action="iotshield"]
/system logging action remove [find where name="iotshield"]
:log info "IoT Shield: aturan pencatatan S3/S6 dihapus"
