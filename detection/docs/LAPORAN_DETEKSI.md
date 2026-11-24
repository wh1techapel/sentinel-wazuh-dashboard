# Laporan perbaikan deteksi S1, S3, S4, S6 — IoT Shield × SENTINEL

Tanggal: 6 November 2026. Mini PC `iotshield-soc` (10.10.10.5).
Kit: `~/sentinel-migration/detection` (git). Kode SENTINEL: `~/sentinel-migration/src`, branch `detection-scenarios`, commit `4b9d7c1`.

## Ringkasan jujur

Logika deteksi untuk keempat skenario sudah dibuat dan lolos uji di manager Wazuh sekali pakai (image produksi 4.14.8),
melalui antrean analisis yang sama dengan agent. Pipeline SENTINEL sudah diperbaiki dan lolos uji di browser memakai alert
asli dari analysisd tersebut.

**Pembaruan 6 Nov 09:04 UTC (disetujui pemilik):** penerima rsyslog MikroTik dan rules/decoder/agent.conf/localfile
**sudah terpasang di produksi**. Backup: `/var/backups/iotshield-detection/20261106T085913Z`. Mesin aturan produksi
mengevaluasi keempat urutan dengan benar (`wazuh-logtest`, tidak menulis alert).

**Pembaruan 6 Nov 09:06 UTC (disetujui pemilik):** SENTINEL **2e59b5f-13 berjalan di produksi**. Rollback:
`sudo bash ~/sentinel-migration/deploy/sentinel-sidebar-deploy.sh --rollback 2e59b5f-12`. Kode backend yang ter-deploy,
dijalankan terhadap `alerts.json` produksi (78 alert, 24 jam): 0 tujuan berisi IP container, 0 tujuan berisi nama
container manager, 0 ID ganda, 4 event `stack-verify` terlabel sintetis, cakupan dilaporkan jujur (berkas mulai
00:38 UTC). Belum ada alert skenario karena belum ada serangan. MikroTik belum diubah.

**Belum ada satu pun skenario yang lolos end-to-end.** Alasannya:

1. S3/S6 butuh perubahan konfigurasi MikroTik (akses admin router).
2. Raspberry Pi (dan agent `raspi-01`) offline sejak 13 Oktober 2026. S1 dan S4 menargetkan Pi.
3. Mini PC tidak bisa menjalankan perintah di Kali (SSH tertutup) dan tidak punya kredensial MikroTik.

Karena itu semua skenario berstatus **PARTIAL**. Tidak ada bukti yang dibuat-buat. Fixture hanya membuktikan logika rule
dan pipeline, bukan deteksi serangan jaringan nyata.

## Tabel status

| Skenario | Log | Rule | Alert Wazuh | SENTINEL | End-to-End | Status |
|---|---|---|---|---|---|---|
| S1 SSH brute force (Kali → Pi) | Jalur `journald` Pi → agent terbukti 8 Okt (5712 dari 10.10.10.5). Pi offline sekarang | 100250/100251 di atas 5712/5763/5720. **Terpasang di produksi**; sandbox dan logtest produksi: lolos | Sandbox: 100251 lvl 12 tepat sekali pada kegagalan ke-8; satu kegagalan tetap 5760 lvl 5 | Stack uji: skenario, tujuan `10.10.20.10 · raspi-01`, alasan, bukti log | **Belum.** Pi offline, Kali tak terjangkau | **PARTIAL** |
| S3 Port scan | **Belum ada.** Penerima rsyslog dan logcollector produksi aktif; MikroTik belum mengirim log | 100261 → 100260 (15 port berbeda / 20 dtk). **Terpasang**; sandbox dan logtest produksi: lolos | Sandbox: 100260 lvl 10 tepat sekali, memuat `dstip`/`dstport` | Stack uji: tujuan `10.10.20.10:34 · tercatat di log` | **Belum.** Butuh perubahan router | **PARTIAL** |
| S4 MQTT connection flood | **Belum dikumpulkan.** `agent.conf` terpasang di manager, dikirim ke Pi saat agent terhubung; Pi offline | 100270 → 100271/100272/100273 (10 koneksi / 30 dtk). **Terpasang**; sandbox dan logtest produksi: lolos | Sandbox: 100272 lvl 12 dari VLAN 99; ESP32 reconnect jadi 100273 lvl 6 | Stack uji: tujuan `10.10.20.10:1883 · raspi-01` | **Belum.** Pi offline | **PARTIAL** |
| S6 ICMP flood | **Belum ada.** Sama dengan S3 | 100281 → 100280 (10 catatan / 10 dtk, router hanya mencatat >20 ping/dtk). **Terpasang**; sandbox dan logtest produksi: lolos | Sandbox: 100280 lvl 10 tepat sekali | Stack uji: tujuan dari log MikroTik | **Belum.** Butuh perubahan router | **PARTIAL** |
| Bug Destination SENTINEL | – | – | – | Build -13 di produksi: 0 dari 78 alert produksi menampilkan IP/nama container; uji browser 29/29 | Terverifikasi di backend produksi; screenshot produksi butuh login pemilik | **PASS** (perbaikan bug, bukan skenario) |

## 1. Akar masalah

| Skenario | Akar masalah |
|---|---|
| S1 | Deteksi bawaan bekerja, tetapi hanya pernah terbukti dari Mini PC (8 Okt). Pi offline sejak 13 Okt sehingga tidak ada log baru. Tidak ada label skenario; SENTINEL menampilkannya sebagai 5712 biasa |
| S3 | Wazuh tidak menerima log MikroTik sama sekali: tidak ada `<remote>` syslog, rsyslog host tidak membuka port, tidak ada decoder MikroTik, dan tidak ada rule |
| S4 | Agent Pi hanya membaca `journald` dan `dpkg.log`. Mosquitto menulis koneksi ke `/var/log/mosquitto/mosquitto.log`, yang tidak dikumpulkan. Tidak ada decoder dan rule |
| S6 | Tidak ada telemetri ICMP di mana pun (firewall host tanpa logging, router tidak mengirim log) |
| Destination | Build -11: `destination_ip: serverIp`, dan `serverIp` berasal dari `os.networkInterfaces()` di dalam container backend, jadi IP container. Build -12 memperbaiki sebagian, tetapi tanpa `dstip` masih menampilkan `wazuh.manager (host lokal)` (hostname container manager), dan endpoint demo masih memakai IP container |
| Lain | Event sintetis `stack-verify` (203.0.113.99, lokasi `API-Webhook`) tampil sebagai serangan. `meta.coverage` mengaku lengkap walau `alerts.json` baru dimulai 00:00 UTC |

## 2. File dan konfigurasi yang diubah

Terpasang di produksi 6 Nov 08:59–09:02 UTC: penerima rsyslog, logrotate, rules, decoder, agent.conf, dan `<localfile>`
(baik di `wazuh_manager.conf` host maupun `ossec.conf` aktif). SENTINEL -13 di-deploy 09:06 UTC. Belum: MikroTik.

**Temuan saat pemasangan:** `0-wazuh-init` di image wazuh-docker gagal (exit 1) setiap `docker compose restart`. Volume
`multigroups` kosong, dan skrip mencoba menyalin dari `data_tmp` yang sudah dihapus pada start pertama. Skrip lalu keluar
sebelum menyalin `/wazuh-config-mount`, sehingga perubahan `wazuh_manager.conf` di host tidak pernah sampai ke `ossec.conf`
aktif. Masalah ini sudah ada sebelumnya; manager tetap berjalan normal. Solusinya: `ossec.conf` aktif (yang terbukti
identik dengan backup) disamakan langsung, diuji dengan `wazuh-logcollector -t` dan `wazuh-analysisd -t`, lalu daemon Wazuh
di-restart di dalam container. `install_production.sh` (fungsi `sync_active_conf`) kini melakukan ini juga saat rollback.
Perbaikan permanen hanya lewat recreate container, dan itu keputusan terpisah.

Daftar file:

| File | Tujuan di produksi | Isi |
|---|---|---|
| `wazuh/iotshield_rules.xml` | `/var/ossec/etc/rules/` (volume `wazuh_etc`) | Rule 100250–100281 |
| `wazuh/iotshield_decoders.xml` | `/var/ossec/etc/decoders/` | Decoder `iotshield-mikrotik`, `iotshield-mosquitto` (PCRE2) |
| `wazuh/agent.conf` | `/var/ossec/etc/shared/default/agent.conf` | Localfile `/var/log/mosquitto/mosquitto.log` untuk `raspi-01` |
| (sisipan) | `/opt/wazuh-docker/config/wazuh_cluster/wazuh_manager.conf` | `<localfile>` `/host/var/log/iotshield/mikrotik.log`; diuji pada salinan konfigurasi produksi |
| `host/30-iotshield-mikrotik.conf` | `/etc/rsyslog.d/` | Penerima 10.10.10.5:5514/udp, hanya dari 10.10.10.1 |
| `host/iotshield-mikrotik.logrotate` | `/etc/logrotate.d/iotshield-mikrotik` | Rotasi harian, 14 arsip |
| `mikrotik/iotshield-detection.rsc` | RouterOS (impor manual) | 7 aturan log/jump/return, tanpa blokir, laju dibatasi |
| `deploy/install_production.sh` | – | `backup`, `host`, `wazuh`, `verify`, `rollback` |
| SENTINEL `backend/lib/scenarios.js` (baru), `alertsService.js`, `alertsReader.js`, `server.js` | build -13 | Skenario, tujuan jujur, event sintetis, bukti korelasi, ID stabil, dedup, coverage |
| SENTINEL `frontend/src/…` (ScenarioPanel, AlertsTable, DataNotice, AlertsPage, App, utils/scenarios) | build -13 | Panel skenario, detail alert, filter skenario, banner lingkungan uji |
| `~/sentinel-migration/deploy/project-sentinel/patches/0003`, `0004` | build -13 | Dibuat ulang dari `git diff e0ab1f0 4b9d7c1`; versi -12 disimpan di `patches-2e59b5f-12/` |

Port 5514, bukan 514: profil AppArmor `rsyslogd` (enforce) tidak memberi izin `net_bind_service`. Port tinggi
menghindari pelonggaran profil keamanan.

## 3. Rule ID

| Skenario | Rule | Level | Kondisi | MITRE |
|---|---|---|---|---|
| S1 | 100250 | 10 | Anak 5712/5763/5720 (8 kegagalan dari IP sama dalam 120 dtk) | T1110 |
| S1 | 100251 | 12 | 100250 dengan sumber 10.10.99.0/24 | T1110 |
| S3 | 100261 | 3, no_log | Baris `IOTS-SCAN` TCP dari MikroTik (penghitung) | – |
| S3 | 100260 | 10 | 15 kali 100261, IP sumber sama, port tujuan berbeda, 20 dtk | T1046 |
| S4 | 100270 | 3, no_log | `New connection from` di `*mosquitto.log` (penghitung) | – |
| S4 | 100271 | 10 | 10 kali 100270 dari IP sama dalam 30 dtk | T1499.002 |
| S4 | 100272 | 12 | 100271 dari 10.10.99.0/24 | T1499.002 |
| S4 | 100273 | 6 | 100271 dari VLAN IoT 10.10.30.0/24 (kemungkinan reconnect sah) | T1499.002 |
| S6 | 100281 | 3, no_log | Baris `IOTS-ICMP` dari MikroTik (penghitung) | – |
| S6 | 100280 | 10 | 10 kali 100281 dari IP sama dalam 10 dtk | T1498.001 |

ID rancangan 100250, 100260, 100271, 100280 dipakai sebagai alert utama. Rentang 100250–100289 tidak bentrok dengan
rule yang ada (100001, 100200–100203).

## 4. Hasil pengujian

| Uji | Lingkungan | Hasil |
|---|---|---|
| `wazuh-analysisd -t`, `verify-agent-conf`, `wazuh-logcollector -t` (salinan conf produksi) | Manager sekali pakai | Lolos |
| `wazuh-logtest` dekode 6 format baris | Manager sekali pakai | Lolos setelah 2 perbaikan regex (koma di `(type 8, code 0)`, prematch child decoder) |
| Suite rule lewat antrean analisis → `alerts.json` (`tests/validate.py`): positif, di bawah ambang, sumber berbeda, port sama, koneksi tersebar 36 dtk, baris palsu dari syslog, reconnect ESP32, duplikasi ID | Manager sekali pakai | 33/33 |
| rsyslog fungsional (2 format RouterOS v6, tolak sumber palsu) → logtest | Container Ubuntu 24.04 | Lolos |
| Backend SENTINEL (`node --test`, 14 tes, termasuk ambang = XML dan alert asli analysisd) | Image -12, tanpa jaringan | 14/14 |
| Frontend unit (Jest, 15 tes) | Toolbox | 15/15 |
| Browser (Playwright, 29 cek) | Stack uji 127.0.0.1:9446 berbanner LINGKUNGAN UJI | 29/29 |
| Patch -13 diterapkan di atas baseline produksi dengan GNU patch | Worktree sementara | Identik dengan commit |

Temuan karakterisasi dari uji:

- `<different_dstport/>` di Wazuh membandingkan dengan event terakhir, bukan menghitung port unik. Dua port yang dipakai
  bergantian sekitar 30 kali dalam 20 detik juga memicu S3. Port layanan lab (22, 80, 443, 1883, 8080, 8443) sudah
  dikecualikan di router untuk menekan positif palsu ini.
- Atribut `ignore` berlaku per rule, bukan per IP. Dua penyerang dengan rule yang sama dalam 60 detik menghasilkan satu
  alert korelasi; baris log masing-masing tetap tercatat.
- Wazuh memotong `previous_output` sekitar 2 KB (11 baris log MikroTik). SENTINEL menulis "sisanya dipotong Wazuh".
- Predecoder Wazuh tidak mengambil hostname dari cap waktu ISO (auth.log Ubuntu 24.04). SENTINEL membacanya dari baris log.

## 5. Bukti log dan alert

- `evidence/validate-run.txt`: keluaran suite rule.
- `evidence/sandbox-alerts.jsonl`: alert yang ditulis analysisd sandbox (fixture, bukan serangan nyata).
- `evidence/rsyslog-test/`: baris hasil rsyslog dan dekode logtest.
- Bukti produksi historis: 4× 5712 di `raspi-01` dari 10.10.10.5, 8 Okt 2026 (arsip `ossec-alerts-08.json.gz`).
- Bukti end-to-end baru: **belum ada.** Dikumpulkan dengan `deploy/collect_evidence.sh` setelah uji nyata.

## 6. Bukti tampilan SENTINEL

Screenshot dari stack uji (banner LINGKUNGAN UJI, data fixture) di `sentinel-test/out/`:
`01-overview-skenario.png`, `02-detail-S3.png`, `03-detail-S1-pi.png`, `04-detail-S1-minipc.png`, `05-detail-S4.png`,
`06-detail-S6.png`, `07-uji-sistem.png`. Screenshot produksi menyusul setelah deploy -13 dan uji nyata.

## 7. Risiko dan pekerjaan tersisa

| Item | Butuh |
|---|---|
| ~~Pasang penerima rsyslog~~ | Selesai 08:59 UTC |
| ~~Pasang rules/decoder/agent.conf/localfile~~ | Selesai 09:02 UTC |
| `0-wazuh-init` gagal saat restart (perubahan conf di host tidak diterapkan) | Keputusan pemilik: recreate container, atau terus pakai `install_production.sh sync` |
| Terapkan skrip MikroTik (hanya log) | Persetujuan + akses admin router |
| ~~Deploy SENTINEL -13~~ | Selesai 09:06 UTC |
| Nyalakan Pi, pastikan `raspi-01` Active, cek path log Mosquitto | Pemilik di lab |
| Jalankan 4 uji kecil dari Kali (`docs/RUNBOOK_E2E.md` §6) | Pemilik di lab |
| Format log RouterOS asli belum pernah terlihat; cek baris pertama dengan logtest sebelum uji S3/S6 | Setelah router dikonfigurasi |
| UDP 5514 terjangkau dari semua segmen. rsyslog membuang sumber selain 10.10.10.1, tetapi UDP bisa dipalsukan dari dalam lab. Penguatan: batasi 5514 ke 10.10.10.1 di firewall host | Keputusan pemilik (firewall host dikelola `stack-firewall`) |
| S3 hanya melihat sumber VLAN 99 (membatasi beban router). Pemindaian dari segmen lain tidak tercatat | Keputusan desain |
| Segmen penyerang bisa menjangkau SSH Mini PC (temuan audit) | Di luar cakupan deteksi |
| SENTINEL hanya membaca `alerts.json` hari ini; sekarang ditandai jujur di layar | Pembacaan arsip harian, pekerjaan lanjutan |
| `wazuh-manager.service` native masih enabled (failed) | Keputusan pemilik, temuan audit sebelumnya |
| Active Response / blokir otomatis MikroTik | Tetap tidak diaktifkan, sesuai instruksi |
