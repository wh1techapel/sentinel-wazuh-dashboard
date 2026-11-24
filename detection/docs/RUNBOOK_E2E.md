# Runbook: pemasangan dan uji end-to-end S1, S3, S4, S6

Setiap langkah bertanda **[PERSETUJUAN]** mengubah produksi dan hanya dijalankan setelah pemilik menyetujui.
Semua perintah `sudo` dijalankan di Mini PC dari folder `~/sentinel-migration/detection`.

## 0. Backup (tidak mengubah apa pun)

```bash
sudo deploy/install_production.sh backup
```

Mencetak folder backup `/var/backups/iotshield-detection/<waktu>`. Catat untuk rollback.

## 1. [PERSETUJUAN] Penerima log MikroTik di Mini PC

```bash
sudo deploy/install_production.sh host
```

- Memasang `/etc/rsyslog.d/30-iotshield-mikrotik.conf` dan `/etc/logrotate.d/iotshield-mikrotik`.
- rsyslog mendengar **10.10.10.5:5514/udp**, hanya menerima pesan dari 10.10.10.1, menulis ke `/var/log/iotshield/mikrotik.log`.
- Restart rsyslog di bawah satu detik. Log host lain tidak berubah tempat.

## 2. [PERSETUJUAN] Rules, decoder, dan agent.conf di Wazuh

```bash
sudo deploy/install_production.sh wazuh
```

- Menyalin `iotshield_rules.xml`, `iotshield_decoders.xml`, dan `agent.conf` (log Mosquitto untuk raspi-01).
- Menambah `<localfile>` `/host/var/log/iotshield/mikrotik.log` ke `wazuh_manager.conf`.
- Menjalankan `wazuh-analysisd -t` dan `verify-agent-conf`. Bila ditolak, berhenti sebelum restart.
- `docker compose restart wazuh.manager`: sekitar satu menit. Agent menyangga event, SENTINEL dan indexer tetap jalan.
- Mode maintenance watchdog aktif selama proses.

Cek: `sudo deploy/install_production.sh verify`.

Catatan: `0-wazuh-init` gagal saat restart (volume `multigroups` kosong), jadi `wazuh_manager.conf` host tidak otomatis
disalin. Skrip menyamakan `ossec.conf` aktif sendiri (`sync_active_conf`). Bisa juga dipanggil manual:
`sudo deploy/install_production.sh sync`.

**Status: langkah 0–2 selesai 6 Nov 2026 08:59–09:02 UTC.**

## 3. [PERSETUJUAN] MikroTik (RouterOS v6.47.10)

Butuh akses admin MikroTik (Winbox atau SSH). Kredensial tidak disimpan di Mini PC.

1. Backup di router:
   ```
   /export file=iotshield-pre-detection
   /system backup save name=iotshield-pre-detection
   ```
2. Unggah `mikrotik/iotshield-detection.rsc` lewat Winbox (Files), lalu `/import file-name=iotshield-detection.rsc`.
3. Cek: `/ip firewall filter print where comment~"^IOTS-"` menampilkan 7 aturan, semuanya `log`, `jump`, atau `return`.

Isi skrip: aturan hanya mencatat, tidak ada drop atau reject. Log dibatasi 20 baris/detik (S3) dan 10 baris/detik (S6).
Rollback: `/import file-name=iotshield-rollback.rsc`.

**Status: selesai 16 Nov 2026 ~10:27 UTC.** Pemilik menempel `mikrotik/iotshield-detection-paste.rsc` di Winbox Terminal
(versi tempel: semua dalam satu blok `{ }` agar `:local` tetap terbaca; backup router `iotshield-pre-detection` dibuat).
Baris asli RouterOS 6.47.10 cocok dengan decoder (`IOTS-ICMP iots-icmp: in:ether2 out:(unknown 0), ...` → 100281).

Perbaikan di Mini PC hari itu: Ubuntu menyalakan `$RepeatedMsgReduction`, sehingga baris ping flood yang identik
digabung menjadi satu dan S6 tidak pernah terpicu. Dipasang `host/29-iotshield-repeat-off.conf`
(`/etc/rsyslog.d/`, global; rsyslog 8.2312 tidak punya opsi per-action). Uji dari Mini PC
`sudo ping -i 0.02 -c 150 10.10.10.1`: 37/37 baris tertulis, alert **100280** level 10, panel S6 SENTINEL menampilkannya.
Jalur forward (ke host VLAN lain) juga tercatat; efek FastTrack pada ping yang dibalas belum diperiksa, jadi untuk demo
S6 paling aman menembak alamat router (mis. gateway VLAN 99 `10.10.99.1`).

Cek dari Mini PC setelah langkah 1 sampai 3:

```bash
sudo tail -f /var/log/iotshield/mikrotik.log
```

Baris pertama yang benar-benar dikirim router harus dicocokkan dengan decoder:

```bash
sudo tail -1 /var/log/iotshield/mikrotik.log | sudo docker exec -i wazuh-wazuh.manager-1 /var/ossec/bin/wazuh-logtest
```

Format router asli belum pernah terlihat di mesin ini. Decoder sudah diuji untuk dua format RouterOS v6
(dengan dan tanpa header waktu), tetapi baris asli tetap harus dicek di sini sebelum uji S3/S6.

## 4. [PERSETUJUAN] SENTINEL build 2e59b5f-13

```bash
sudo bash ~/sentinel-migration/deploy/sentinel-sidebar-deploy.sh
```

Downtime sekitar 5 detik. Rollback: `sudo bash ~/sentinel-migration/deploy/sentinel-sidebar-deploy.sh --rollback 2e59b5f-12`.

**Status: selesai 6 Nov 2026 09:06 UTC (2e59b5f-13 berjalan).** Patch -12 produksi dicadangkan di
`/var/backups/iotshield-detection/sentinel-patches-2e59b5f-12/`.

## 5. Raspberry Pi

Pi dan agent `raspi-01` offline sejak 13 Oktober. Nyalakan Pi, lalu dari Mini PC:

```bash
sudo docker exec wazuh-wazuh.manager-1 /var/ossec/bin/agent_control -l
```

`raspi-01` harus `Active`. Agent menerima agent.conf baru otomatis dan restart sendiri.

Cek log Mosquitto di Pi (butuh sudo di Pi, password diketik pemilik di terminal):

```bash
ssh -t -i ~/.ssh/id_ed25519_iotshield_pi kelompok2@10.10.20.10 'grep -hE "^(log_dest|log_type|connection_messages|log_timestamp)" /etc/mosquitto/mosquitto.conf /etc/mosquitto/conf.d/*.conf; sudo tail -3 /var/log/mosquitto/mosquitto.log'
```

Yang diharapkan: `log_dest file /var/log/mosquitto/mosquitto.log` dan baris `New connection from ...`. Bila Mosquitto
menulis ke tempat lain, ubah `<location>` di `wazuh/agent.conf` dan pasang ulang langkah 2 (tanpa restart manager,
cukup salin agent.conf).

## 6. Uji dari Kali (lab, terotorisasi, kecil dan singkat)

Catat waktu mulai (UTC) sebelum uji pertama:

```bash
date -u +%Y-%m-%dT%H:%M:%SZ
```

Beri jeda sekitar 90 detik antar-skenario agar jendela `ignore` 60 detik di Wazuh habis.

| Skenario | Perintah di Kali | Beban | Alert yang diharapkan |
|---|---|---|---|
| S1 | `printf 'salah%02d\n' $(seq 1 12) > /tmp/iots-wl.txt; hydra -l kelompok2 -P /tmp/iots-wl.txt -t 2 ssh://10.10.20.10` | 12 percobaan login | 5760 tujuh kali, lalu **100251** level 12 |
| S3 | `sudo nmap -sS -Pn -T3 --top-ports 100 10.10.20.10` | 100 SYN, beberapa detik | **100260** level 10 |
| S4 | `for i in $(seq 1 15); do mosquitto_sub -h 10.10.20.10 -t iotshield/uji -C 1 -W 1 >/dev/null 2>&1 & done; wait` | 15 koneksi, ±1 detik | **100272** level 12 |
| S6 | `sudo ping -i 0.02 -c 150 10.10.20.10` | 50 ping/detik selama 3 detik | **100280** level 10 |

Alternatif S4 tanpa klien MQTT: `for i in $(seq 1 15); do nc -z -w1 10.10.20.10 1883; done`.

Jangan memperbesar beban di atas angka ini. Pi juga menjalankan broker untuk ThingsBoard dan ESP32.

## 7. Kumpulkan bukti

```bash
sudo deploy/collect_evidence.sh "<waktu mulai UTC>" e2e
```

Hasilnya di `evidence/e2e-<label>-<waktu>/`: alert Wazuh, baris log MikroTik, status agent, dan tampilan normalisasi
backend SENTINEL. Ambil juga screenshot SENTINEL: Overview (panel Skenario deteksi) dan detail tiap alert di
Security alerts (`/alerts?scenario=S1`, `S3`, `S4`, `S6`).

## Rollback penuh

```bash
sudo deploy/install_production.sh rollback /var/backups/iotshield-detection/<waktu>
sudo bash ~/sentinel-migration/deploy/sentinel-sidebar-deploy.sh --rollback 2e59b5f-12
```

Di MikroTik: `/import file-name=iotshield-rollback.rsc`. Log di `/var/log/iotshield` tidak dihapus.
