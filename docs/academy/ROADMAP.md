# SENTINEL Academy: Roadmap Teknis MVP

Tujuan akhir MVP: satu SENTINEL Academy di server sekolah, banyak siswa dengan Personal SOC Workspace, dan guru yang
menjalankan skenario keamanan lewat GUI. Dokumen terkait: [visi produk](../SENTINEL-FOR-SCHOOL-VISION.md),
[keputusan arsitektur](DECISIONS.md).

## 1. Ringkasan audit (12 November 2026)

| Area | Temuan | Dampak untuk Academy |
|---|---|---|
| Auth | Satu admin dari `.env`; JWT 1 jam berperan `admin`; logout tidak mencabut token di server | Perlu akun di database dan sesi yang bisa dicabut (ADR-05) |
| Penyimpanan | Tidak ada database; preferensi di localStorage browser | Perlu penyimpanan per akun (ADR-04) |
| Pipeline alert | Membaca `alerts.json` langsung, tanpa indexer; filter noise, rollup, dedup, cache, GeoIP | Dipakai ulang apa adanya sebagai telemetri bersama (ADR-07) |
| Investigasi | Filter di URL, detail alert lengkap dengan baris log dan bukti korelasi, laporan CSV/PDF | Dasar kasus, bukti, dan filter tersimpan |
| Pelabelan | Banner MODE DEMO dan LINGKUNGAN UJI, tanda `synthetic` | Pola yang sama dipakai untuk Academy dan event replay |
| Frontend | React 19 (CRA), router mini, design token navy, satu konteks global | Halaman Academy mengikuti pola yang sama dan dimuat terpisah |
| Deployment | Docker Compose; image produksi di-pin; stack uji loopback dengan kode di-mount read-only sudah pernah dipakai | Pola stack uji dipakai ulang; produksi tidak disentuh (ADR-02, ADR-11) |
| Wazuh | Stack produksi lengkap (manager, indexer, dashboard). Kit deteksi punya manager Wazuh sekali pakai untuk uji rule | Wazuh Academy cukup manager saja (ADR-10) |
| Sumber daya | Mini PC 14 GiB RAM, sekitar 7 GiB tersedia saat audit | Stack Academy tanpa indexer muat. Beban 30 pengguna belum diukur |
| Keterbatasan | Cache alert hanya menyimpan satu bentuk permintaan; arsip `alerts.json` hasil rotasi tidak dibaca | Uji beban di tahap 4; bukti disimpan sebagai snapshot (ADR-08) |

## 2. Urutan implementasi

Urutannya mengikuti ketergantungan, bukan hanya prioritas:

1. **Tahap 1. Fondasi multi-user dan Personal SOC Workspace.** Semua fitur lain butuh identitas, peran, dan penyimpanan
   per akun.
2. **Tahap 2. Investigasi SOC.** Butuh workspace (kasus, bukti) dari tahap 1.
3. **Tahap 3. Wazuh Academy dan Attack Replay Engine.** Butuh peran guru (tahap 1) dan alur investigasi (tahap 2) agar
   hasil replay bisa diselidiki.
4. **Tahap 4. Deployment dan operasi.** Dikemas setelah komponen stabil, supaya pemasang tidak berubah-ubah.

Setiap tahap ditutup dengan pengujian dan laporan hasilnya di bagian 4.

## 3. Rincian tahap

### Tahap 1. Fondasi multi-user dan Personal SOC Workspace

**Backend**
- `SENTINEL_MODE=academy`; mode `protect` tetap bawaan dan tidak berubah (ADR-01).
- SQLite (`node:sqlite`) dengan migrasi skema (ADR-04).
- Akun admin, guru, siswa; kelas; sesi yang bisa dicabut; ganti kata sandi; kata sandi awal wajib diganti (ADR-05).
- Manajemen akun: guru membuat kelas dan menambah siswa secara massal; reset kata sandi; nonaktifkan akun (ADR-06).
- Workspace: preferensi, filter tersimpan, kasus, catatan, bukti berupa snapshot alert, dan riwayat aktivitas
  (ADR-07, ADR-08).
- Tinjauan guru: baca saja, terbatas pada kelasnya, tercatat di audit log.

**Frontend**
- Login multi-akun; nama dan peran di sidebar; preferensi tersinkron ke akun.
- Layar ganti kata sandi wajib.
- Grup sidebar **Workspace** (Kasus, Riwayat) dan, untuk guru dan admin, **Kelas** (Kelola kelas, Tinjau siswa).
- "Tambah ke kasus" dari panel detail alert; filter tersimpan di Security alerts.

**Selesai bila**
- Tes backend lolos, termasuk matriks otorisasi dan regresi mode Protect.
- Tes unit frontend dan build lolos.
- Uji E2E di stack uji loopback lolos: guru membuat kelas dan siswa, siswa login dan mengganti kata sandi, membuat
  kasus dan menambah bukti, siswa lain tidak bisa melihatnya, guru bisa meninjaunya.

### Tahap 2. Investigasi SOC

- Status triase per workspace: sudah ditinjau, true positive, false positive, dieskalasi. Tampil di tabel alert.
- "Tambah ke kasus" juga dari halaman Penyerang dan dari kelompok alert per IP.
- Linimasa kasus yang lebih kaya dan laporan insiden siswa (cetak/PDF/CSV, memakai gaya Laporan yang ada).
- Umpan balik guru pada kasus, disimpan terpisah dari tulisan siswa.
- Pencarian log yang lebih nyaman di Security alerts (teks penuh `full_log` sudah ada).
- **Selesai bila:** tes backend dan frontend lolos; E2E alur triase, kasus, laporan, dan umpan balik lolos.

### Tahap 3. Wazuh Academy dan Attack Replay Engine

- Wazuh Academy: container `wazuh-manager` saja di compose Academy, dengan rule dan decoder lab (ADR-10).
- Replay Engine: layanan kecil terpisah dengan hak sempit yang hanya bisa menulis event latihan ke Wazuh Academy.
- Pustaka skenario dalam berkas definisi: tujuan, event, rule yang diharapkan, ground truth, cara reset. Skenario awal:
  SSH brute force, login mencurigakan, FIM.
- GUI guru: pilih skenario, mulai, hentikan, reset; sesi tercatat. Event latihan berlabel.
- **Selesai bila:** setiap skenario menghasilkan alert yang diharapkan di Wazuh Academy (uji otomatis dengan manager
  sandbox); E2E guru menjalankan skenario lalu siswa menyelidikinya lolos.

### Tahap 4. Deployment dan operasi

- Pemasang Academy (memakai ulang pola `setup.sh`): satu perintah, secret dibuat otomatis, compose project
  `sentinel-academy`.
- Backup database Academy dan status kesehatan di GUI admin.
- Uji beban 30 pengguna; cache alert untuk banyak bentuk permintaan bila diperlukan.
- Perilaku tanpa internet (GeoIP, peta dasar).
- Panduan guru dan admin.
- **Selesai bila:** pemasangan bersih di server uji sekali pakai lolos; uji beban lolos; panduan tersedia.

## 4. Status dan hasil uji

| Tahap | Status | Hasil uji |
|---|---|---|
| 1. Fondasi multi-user dan workspace | **Selesai** (12 Nov 2026), belum di-commit | Backend 45/45 (+2 tes lama yang butuh berkas lab dilewati), frontend 24/24, build lolos, E2E Academy 32/32, E2E Protect 11/11 |
| 2. Investigasi SOC | Belum mulai | – |
| 3. Wazuh Academy dan Attack Replay | Belum mulai | – |
| 4. Deployment dan operasi | Belum mulai | – |

### Hasil Tahap 1

**Yang dibangun**
- Backend: `SENTINEL_MODE`; modul `backend/academy/` (SQLite `node:sqlite` dengan migrasi, akun dan kelas, sesi yang
  bisa dicabut, pembatas login per akun dan per IP, workspace, tinjauan guru, audit log). `server.js` hanya berubah
  di titik pemasangan mode; mode Protect tidak memuat modul Academy sama sekali.
- Frontend: mode dibaca saat runtime; grup sidebar Workspace (Kasus, Riwayat) dan Kelas (Kelola kelas, Tinjau
  siswa); penanda Academy di topbar dan sidebar; layar wajib ganti kata sandi awal; kartu Akun di Pengaturan;
  preferensi tersinkron ke akun dan dibersihkan dari browser saat keluar; "Tambah ke kasus" di panel detail alert;
  filter tersimpan di Security alerts. Halaman Academy dimuat sebagai chunk terpisah.
- Alat uji: tes backend di image produksi, stack uji loopback, E2E Playwright untuk Academy dan Protect.

**Bukti pengujian (12 November 2026)**

| Uji | Lingkungan | Hasil |
|---|---|---|
| Tes backend (`node --test`): store, integrasi HTTP Academy, regresi Protect, tes lama | Image backend `2e59b5f-13` (Node 24.21), tanpa jaringan | 47 tes: 45 lolos, 0 gagal, 2 dilewati (tes lama yang hanya jalan bila disediakan berkas rule lab) |
| Matriks otorisasi: siswa vs siswa, guru vs guru lain, siswa vs route guru, sesi dicabut | Termasuk di atas | Lolos: data orang lain dijawab 404, route yang dilarang 403, sesi yang dicabut 401 |
| Tes unit frontend (Jest) | Host, Node 22 | 24/24 |
| Build produksi frontend | Host | Lolos; hanya 2 peringatan lama di `Map2D.js` (tidak diubah) |
| E2E Academy: admin → guru → kelas → siswa → kasus → isolasi → tinjauan | Stack uji `127.0.0.1:9447`, database baru | 32/32 |
| E2E Protect: tampilan dan fitur build -13 dengan kode yang sama | Stack uji, `SENTINEL_MODE` kosong | 11/11 |
| Produksi tidak tersentuh | `project-sentinel` dan `wazuh` | Container dan image sama (-13), bundle yang dilayani tetap `main.f5338be8.js`, checkout produksi bersih |

**Keterbatasan yang diketahui (masuk tahap berikutnya)**
- Bukti hanya bisa diambil dari alert yang masih ada di jendela data saat ini. Setelah tersimpan, bukti tetap
  terbaca walau `alerts.json` dirotasi (ADR-08).
- Status triase per alert, umpan balik guru, dan laporan insiden siswa: Tahap 2.
- Belum ada Wazuh Academy; stack uji membaca fixture sintetis: Tahap 3.
- Belum diuji dengan 30 pengguna bersamaan. Cache alert backend menyimpan satu bentuk permintaan: Tahap 4.
- Backup database Academy belum otomatis: Tahap 4.

## 5. Butuh persetujuan pemilik

- Menjalankan Academy secara permanen di Mini PC lab: port baru, aturan firewall, watchdog, dan backup. Sampai
  disetujui, Academy hanya berjalan sebagai stack uji di loopback.
- Commit dan push branch `academy`.
- Segala perubahan pada deployment produksi `project-sentinel` atau `wazuh`. Tidak ada yang direncanakan di tahap 1–3.
