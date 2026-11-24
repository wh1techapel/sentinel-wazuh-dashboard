# Audit read-only: deteksi S1, S3, S4, S6

Audit pada 6 November 2026 di Mini PC `iotshield-soc` (10.10.10.5). Tidak ada konfigurasi yang diubah selama audit.

## Kondisi sistem

| Komponen | Temuan | Bukti |
|---|---|---|
| Wazuh | Docker, `wazuh/wazuh-manager:4.14.8`, compose di `/opt/wazuh-docker` | `docker ps` |
| `ossec.conf` | Bind-mount dari `config/wazuh_cluster/wazuh_manager.conf`, disalin ulang tiap start. Edit langsung di container hilang saat restart | `docker-compose.yml` baris 68 |
| Rules kustom | Hanya `local_rules.xml` (contoh 100001) dan `stack_watchdog_rules.xml` (100200–100203) | `ls /var/ossec/etc/rules` |
| Decoder kustom | Hanya contoh bawaan `local_decoder_example` | `local_decoder.xml` |
| Penerima syslog | Tidak ada. `<remote>` hanya `secure` 1514/tcp. rsyslog host tidak membuka UDP/TCP 514 | `ossec.conf`, `/etc/rsyslog.conf` |
| Log MikroTik | **Tidak masuk ke Wazuh sama sekali.** Tidak ada decoder MikroTik di ruleset | Tidak ada penerima, `grep -ril mikrotik ruleset/` kosong |
| MikroTik | RouterOS **v6.47.10**, terjangkau (22, 80, 8291, 8728). Tidak ada kredensial di Mini PC | Halaman webfig |
| Agent Pi `raspi-01` | Terdaftar (grup `default`), **Disconnected sejak 2026-10-13 07:49 UTC**, Wazuh agent 4.14.7, membaca `journald` | `agent_control -i 001` |
| Raspberry Pi 10.10.20.10 | **Tidak terjangkau** (ping, 22, 1883 gagal). Gateway ThingsBoard gagal konek ke broker tiap 15 detik | `ping`, log `tb-gateway` |
| ESP32 10.10.30.10 | Tidak terjangkau | `ping` |
| Kali | 10.10.99.253 membalas ping, SSH tertutup. Mini PC tidak bisa menjalankan perintah di Kali | `ping`, `/dev/tcp` |
| Mosquitto | 2.0.18 di Pi, ACL terpasang. Pi agent tidak membaca log Mosquitto (hanya `journald` dan `dpkg.log`) | README ThingsBoard, alert arsip |
| Telemetri ICMP | Tidak ada. Firewall host Mini PC tanpa logging (UFW nonaktif, INPUT ACCEPT) | `ufw status`, `iptables -S` |
| Active Response | Tidak aktif (blok `<active-response>` kosong) | `ossec.conf` |
| `agent.conf` grup default | Kosong | `shared/default/agent.conf` |

## Rule ID 100250, 100260, 100271, 100280

Keempat ID **tidak ada** di konfigurasi Wazuh mana pun (manager, kit lama, `/opt`, `/etc`). Kemunculan di `fixture/alerts.json`
hanyalah potongan angka di field lain, bukan rule ID. Jobsheet tidak ditemukan di mesin ini.

Rentang 100250–100289 **bebas konflik**: rule ≥100000 yang terpasang hanya 100001 dan 100200–100203. Kit lama
(`deploy/iotshield-detection`, belum pernah dipasang) memakai 100310–100331 dan tidak dipakai lagi.

## Bukti historis di arsip alert (91.361 alert, 8 Okt–6 Nov)

| Temuan | Jumlah | Catatan |
|---|---|---|
| 5712 di `raspi-01`, sumber 10.10.10.5 | 4 | 8 Okt. Mini PC → Pi, bukan Kali |
| 5710 di `raspi-01`, sumber 203.0.113.50 | 6 | Alamat dokumentasi (RFC 5737), baris uji buatan |
| 5710 di manager, sumber 203.0.113.77/.88/.99, lokasi `API-Webhook` | 26 | **Event sintetis `stack-verify`** yang disuntik lewat API. Ikut tampil di SENTINEL sebagai serangan |
| 5715/5762/5710 di manager dari 10.10.99.242/.252/.253 | 21 | Segmen penyerang menjangkau SSH Mini PC |
| Alert scan, MQTT, ICMP | 0 | Tidak ada sumber log dan rule |

## Matriks skenario (sebelum perbaikan)

| | S1 SSH brute force | S3 Port scan | S4 MQTT flood | S6 ICMP flood |
|---|---|---|---|---|
| Sumber serangan | Kali 10.10.99.x | Kali 10.10.99.x | Kali 10.10.99.x | Kali 10.10.99.x |
| Target | Pi 10.10.20.10:22 | Pi / Mini PC / ESP32 | Mosquitto Pi :1883 | Pi / Mini PC / ESP32 |
| Sumber log | `journald` Pi (sshd) via agent | Tidak ada | Tidak ada (log Mosquitto tidak dibaca agent) | Tidak ada |
| Decoder | `sshd` bawaan | Tidak ada | Tidak ada | Tidak ada |
| Rule Wazuh | 5710→5712, 5760→5763, 5716→5720 bawaan | Tidak ada | Tidak ada | Tidak ada |
| Rule ID rancangan | 100250 (belum ada) | 100260 (belum ada) | 100271 (belum ada) | 100280 (belum ada) |
| Severity | 10 (bawaan) | – | – | – |
| Status deteksi | Bawaan bekerja, terbukti hanya dari Mini PC | Tidak terdeteksi | Tidak terdeteksi | Tidak terdeteksi |
| Integrasi SENTINEL | Tampil sebagai 5712, tanpa label skenario | – | – | – |
| Bukti | 4× 5712, 8 Okt, sumber 10.10.10.5 | Tidak ada | Tidak ada | Tidak ada |
| Masalah | Pi offline sejak 13 Okt; belum pernah diuji dari Kali | Log MikroTik tidak diterima, tidak ada rule | Log Mosquitto tidak dikumpulkan, tidak ada rule | Tidak ada telemetri ICMP |

## SENTINEL (build produksi `2e59b5f-12`)

| Temuan | Detail |
|---|---|
| Alur data | Backend membaca `alerts.json` (mount baca-saja) dari belakang, frontend polling 5 detik, daftar alert diganti utuh tiap polling |
| Bug Destination (build -11) | `destination_ip: serverIp`, dan `serverIp` berasal dari `os.networkInterfaces()` di dalam container, yaitu IP container backend. Diperbaiki sebagian di -12 |
| Sisa masalah di -12 | Tanpa `dstip`, detail menampilkan `wazuh.manager (host lokal)`, yaitu nama container. Endpoint demo masih memakai IP container sebagai tujuan |
| Skenario | Tidak ada pemetaan rule ID ke skenario, tidak ada alasan deteksi |
| Event sintetis | Alert `stack-verify` (203.0.113.99) tampil sebagai serangan nyata |
| Duplikasi | Daftar diganti per polling, peta memakai `seenIds`. ID cadangan `file-${idx}` tidak stabil antar polling |
| Status data | `meta.coverage` menyatakan lengkap walau `alerts.json` baru berputar 00:00 UTC |
