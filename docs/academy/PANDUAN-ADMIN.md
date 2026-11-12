# Panduan Admin — SENTINEL Academy

Panduan operasi untuk admin sekolah: memasang, menjalankan, mencadangkan, dan memelihara SENTINEL Academy
di server (Mini PC lab, berdampingan dengan produksi). Perintah server dijalankan dengan `sudo` dari folder
`tools/project-sentinel/`.

Academy berdiri sendiri dari produksi: ia memakai **Wazuh Academy** (manajer Wazuh terpisah, tanpa jaringan,
tanpa port) dan **Replay Engine** sendiri; tidak pernah menyentuh stack `project-sentinel` atau `wazuh` produksi.
Semua alert Academy berasal dari **replay sintetis**, bukan serangan jaringan nyata.

## 1. Memasang

Pemasang: [`academy/deploy/install-academy.sh`](../../academy/deploy/install-academy.sh).

```bash
sudo bash academy/deploy/install-academy.sh --check     # periksa prasyarat (tidak mengubah apa pun)
sudo bash academy/deploy/install-academy.sh --plan      # tampilkan rencana
sudo bash academy/deploy/install-academy.sh --install   # pasang (minta konfirmasi)
```

Opsi penting:

| Opsi | Arti | Bawaan |
|---|---|---|
| `--port N` | Port HTTPS dashboard | `8444` |
| `--bind ADDR` | Alamat host yang dipublikasikan | `0.0.0.0` (LAN + Tailscale) |
| `--hostnames LIST` | Nama/IP tambahan untuk sertifikat & origin (mis. nama MagicDNS Tailscale) | — |
| `--lan-cidr CIDR` | Subnet LAN untuk aturan firewall | — |
| `--admin-user NAME` | Nama admin pertama | `admin` |
| `--apply-firewall` | Terapkan aturan firewall (ufw) langsung | tulis + cetak saja |

Pemasang: membangun image Academy di atas base produksi `-13` (tanpa unduhan besar), membuat secret
(JWT, hash admin, sertifikat TLS untuk nama LAN + Tailscale), menata folder data dengan pemilik yang benar,
menyalakan stack, lalu memasang **systemd unit** untuk boot, watchdog, dan backup harian.

> Setelah mengubah kode frontend, bangun ulang dulu: `cd frontend && CI= REACT_APP_API_BASE= npx react-scripts build`,
> baru jalankan pemasang (pemasang membakar `frontend/build` apa adanya).

Selesai memasang, pemasang mencetak **kata sandi admin sekali pakai**. Juga tersimpan di
`/opt/sentinel-academy/secrets/admin-password` (root, 0600).

## 2. Login admin pertama dan membuat guru

1. Buka `https://<host>:8444/`, masuk sebagai `admin` dengan kata sandi sekali pakai. Anda **wajib menggantinya**.
2. **Kelas → Kelola kelas** → buat akun **guru** (peran Guru). Tiap guru mendapat kata sandi sekali pakai
   yang wajib diganti saat login pertama. Bagikan ke guru masing-masing.
3. Guru membuat kelas dan siswa sendiri (lihat [Panduan Guru](PANDUAN-GURU.md)).

**Mempercayai sertifikat di browser**: impor `/opt/sentinel-academy/certs/sentinel-ca.pem` sebagai otoritas
tepercaya di browser guru/siswa agar tidak ada peringatan sertifikat.

## 3. Status sistem

Menu **Sistem → Status sistem** (hanya admin) merangkum:

- **Replay Engine**: aktif/tidak, sesi aktif, antrean, jeda isolasi, detak terakhir.
- **Wazuh Academy**: apakah menerima event (pipa deteksi jalan).
- **Sumber alert**: apakah `alerts.json` terbaca, jumlah alert 24 jam, cakupan.
- **Backup terakhir**: waktu dan ukuran.

## 4. Menjalankan, menghentikan, memulihkan

Academy dikelola systemd (compose project `sentinel-academy`).

```bash
sudo systemctl start sentinel-academy.service    # nyalakan stack (dipakai juga saat boot)
sudo systemctl stop  sentinel-academy.service    # hentikan stack
sudo bash /opt/sentinel-academy/academy-up.sh    # nyalakan berurutan secara manual
sudo bash /opt/sentinel-academy/install-academy.sh --status   # ringkas kesehatan
```

> **Penting:** Wazuh Academy **selalu dibuat ulang, tidak pernah `docker restart`**. Image Wazuh gagal di
> `0-wazuh-init` saat restart, sehingga konfigurasi tidak diterapkan. `academy-up.sh` dan watchdog memakai
> `up --force-recreate`. Jangan jalankan `docker restart` pada container `sentinel-academy-wazuh-academy-1`.

### Watchdog

Docker tidak memulihkan container yang **unhealthy** (hanya yang keluar). Timer
`sentinel-academy-watchdog.timer` menjalankan [`watchdog-academy.sh`](../../academy/deploy/watchdog-academy.sh)
tiap 2 menit; ia **membuat ulang** service yang unhealthy/mati (Wazuh Academy, Replay Engine, dll.).

```bash
sudo systemctl status sentinel-academy-watchdog.timer
sudo bash /opt/sentinel-academy/watchdog-academy.sh      # jalankan sekali manual
```

## 5. Backup dan restore

Timer `sentinel-academy-backup.timer` menjalankan [`backup-academy.sh`](../../academy/deploy/backup-academy.sh)
tiap hari 01:30. Backup berisi: **database Academy** (`academy.db`, snapshot konsisten lewat SQLite online
backup — tanpa menghentikan layanan), **ledger Replay Engine**, **registrasi agent Wazuh Academy**
(`client.keys`), **arsip alert Wazuh Academy**, dan **konfigurasi** (`.env`, sertifikat).

```bash
sudo bash /opt/sentinel-academy/install-academy.sh --backup-now   # backup sekarang
ls -l /var/backups/sentinel-academy/                              # arsip (0600)
```

Retensi: simpan 14 hari (atur dengan `ACADEMY_BACKUP_RETAIN_DAYS`). Lokasi: `ACADEMY_BACKUP_DIR`
(bawaan `/var/backups/sentinel-academy`).

**Restore** (saat stack berhenti): buka arsip, kembalikan `academy.db` ke `/opt/sentinel-academy/data/db/`
(pemilik uid 1000), `replay-sessions/` ke `data/replay-data/sessions/` (uid 999), lalu nyalakan stack.
Registrasi agent (`client.keys`) ada di `wazuh-academy-etc.tgz` bila volume Wazuh Academy dibuat ulang dari nol.

## 6. Firewall dan akses

Pemasang menulis `/opt/sentinel-academy/firewall-academy.sh` (aturan ufw: izinkan port Academy dari LAN dan
antarmuka `tailscale0`, tolak sumber lain). Tinjau lalu jalankan, atau pasang dengan `--apply-firewall`
(saat ufw aktif). Server tanpa IP publik sudah efektif hanya LAN + Tailscale walau firewall belum dipasang.

## 7. Perilaku tanpa internet

- **Peta**: komponen peta (Leaflet) dimuat **lokal** dari server, jadi peta tetap tampil tanpa internet.
  Hanya **petak dasar** (raster Esri) yang butuh internet; saat offline muncul catatan jujur dan penanda
  serta jalur serangan tetap tergambar.
- **GeoIP**: lokasi IP publik memakai cache lokal dan override; tanpa internet, pencarian baru ditunda
  (tidak error). IP lab privat (mis. 10.x) dipetakan sebagai segmen internal tanpa perlu internet.

## 8. Uninstall dan rollback

```bash
sudo bash academy/deploy/install-academy.sh --uninstall           # hentikan & hapus stack, DATA TETAP
sudo bash academy/deploy/install-academy.sh --uninstall --purge   # plus hapus data dan volume
```

`--uninstall` juga mematikan systemd unit. `--purge` menghapus `data/` dan volume — hanya bila Anda yakin.

## 9. Sumber daya

Seluruh stack Academy ±370 MiB RAM saat jalan (Wazuh Academy ±316 MiB, batas 1 GiB). Diuji beban 30 pengguna
bersamaan: 0 error, p95 ±200 ms. Untuk 30 pengguna, cache alert bawaan sudah cukup (tidak perlu diperbesar).
