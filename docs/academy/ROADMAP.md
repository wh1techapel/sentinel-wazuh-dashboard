# SENTINEL Academy: Roadmap Teknis MVP

Tujuan akhir MVP: satu SENTINEL Academy di server sekolah, banyak siswa dengan Personal SOC Workspace, dan guru yang
menjalankan skenario keamanan lewat GUI. Dokumen terkait: [visi produk](../SENTINEL-FOR-SCHOOL-VISION.md),
[keputusan arsitektur](DECISIONS.md), [rancangan Tahap 3](TAHAP3-RANCANGAN.md).

> **Status (12 November 2026):** Tahap 1–3 selesai dan di-commit hanya di branch lokal `academy` (worktree
> `~/sentinel-academy`): Tahap 1 `cf67ea2`, Tahap 2 `ce73a47`, Tahap 3 dengan pesan
> `feat(academy): implement controlled Wazuh replay and teacher review` (cari dengan `git log --grep "controlled Wazuh
> replay"`). Belum di-push, di-merge, atau di-deploy. **Tahap 4 (deployment dan operasi) sudah dibangun dan diuji penuh
> di stack loopback** (keputusan pemilik: Mini PC dekat produksi, akses LAN + Tailscale, kata sandi awal sekali pakai):
> pemasang, watchdog, backup, halaman Status sistem, uji beban 30 pengguna, perilaku tanpa internet, dan panduan
> guru/admin. **Deploy permanen ke Mini PC menunggu konfirmasi cut-over pemilik.** Prasyarat dan cara melanjutkan ada
> di bagian 3 (Tahap 4), 5, dan 6.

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

- Status triase per workspace: Diselidiki, True positive, False positive, Aktivitas sah, Dieskalasi. Tampil di
  tabel alert (ADR-13).
- "Tambah ke kasus" juga dari halaman Penyerang, MITRE ATT&CK, dan Agents, termasuk banyak alert sekaligus.
- Laporan insiden siswa ala analis SOC, dicetak memakai gaya Laporan yang ada (ADR-14).
- Umpan balik guru pada kasus, disimpan terpisah dari tulisan siswa (ADR-15).
- Pencarian di baris log mentah. Koreksi: dokumen ini sebelumnya menyebut pencarian `full_log` "sudah ada". Itu keliru;
  pencarian yang ada hanya mencocokkan deskripsi, IP, rule, dan kolom sejenis.
- Bukti dan triase tetap terbaca setelah rotasi `alerts.json` (ADR-16).
- **Selesai bila:** tes backend dan frontend lolos; E2E alur triase, kasus, laporan, dan umpan balik lolos.

### Tahap 3. Wazuh Academy dan Attack Replay Engine

Rancangan lengkap: [TAHAP3-RANCANGAN.md](TAHAP3-RANCANGAN.md). Audit, PoC sandbox, dan implementasi di stack uji sudah
selesai (hasil di bagian 4).

- Wazuh Academy: container `wazuh-manager` saja di compose Academy, tanpa port dan tanpa jaringan, konfigurasi ringan
  (ADR-10, ADR-21).
- Replay Engine: container terpisah dengan hak sempit, mode `serve` lewat folder spool. Event masuk lewat relay di Wazuh
  Academy yang hanya menerima host lab di allowlist (ADR-18, ADR-19, ADR-24).
- Satu sesi pada satu waktu, dengan jeda isolasi 300 detik; sesi lain antre (ADR-25).
- Pustaka skenario dalam berkas JSON: tujuan, langkah, alert yang diharapkan, ground truth, cara reset (ADR-22).
  Skenario pertama, SSH brute force terhadap server lab, sudah ada. Login mencurigakan dan FIM ditentukan bersama guru.
- Sesi dikenali lewat ledger, tanpa penanda di log; alert latihan diberi catatan netral "Latihan" (ADR-20).
- GUI guru: halaman Latihan di grup Kelas, berisi pilih kelas, pustaka, sesi berjalan, hentikan, verifikasi, kunci
  jawaban, dan riwayat. Tinjau siswa menampilkan kunci jawaban sesi di samping kasus siswa (ADR-23).
- **Keputusan pemilik (12 November 2026):**
  - label latihan pilihan (a) dipertahankan;
  - satu sesi replay aktif pada satu waktu dengan jeda 300 detik (ADR-25), dengan antrean yang terlihat oleh guru;
  - replay paralel tidak dipaksakan selama pembatasan korelasi global Wazuh belum terselesaikan;
  - isolasi Replay Engine dan semua pembatasan akses Academy dipertahankan.
- **Sisa pekerjaan:** skenario kedua dan ketiga bersama guru, dan menjalankan Academy secara permanen (Tahap 4).
- **Selesai bila:** setiap skenario menghasilkan alert yang diharapkan di Wazuh Academy (verifikasi engine); E2E guru
  menjalankan skenario lalu siswa menyelidikinya lolos; E2E Protect tetap lolos. Terpenuhi untuk skenario pertama.

### Tahap 4. Deployment dan operasi

**Dibangun dan diuji penuh di stack loopback (12 Nov 2026); deploy permanen ke Mini PC menunggu konfirmasi cut-over
pemilik.** Kitnya ada di [`academy/deploy/`](../../academy/deploy/) (pemasang, compose produksi, watchdog, backup,
systemd). Rincian ADR-26..32. Panduan: [PANDUAN-ADMIN.md](PANDUAN-ADMIN.md) dan [PANDUAN-GURU.md](PANDUAN-GURU.md).

**Pekerjaan**
- **Pemasang Academy** (memakai ulang pola `~/sentinel-installer/setup.sh`):
  - satu perintah;
  - compose project `sentinel-academy`;
  - secret dibuat otomatis: `JWT_SECRET`, hash admin pertama, sertifikat TLS;
  - folder dengan uid dan gid yang benar: data engine 999:999, spool 1000:999, agents 65534:999;
  - `REPLAY_SPEEDS=normal,cepat` (tanpa `uji`);
  - pendaftaran host lab virtual (`manage_agents`).
- **Operasi Wazuh Academy:**
  - container selalu dibuat ulang (`up --force-recreate`), tidak pernah `restart` (pitfall `0-wazuh-init`);
  - watchdog untuk healthcheck analysisd dan relay, karena Docker tidak memulihkan container yang `unhealthy`;
  - opsional, menimbang mematikan `wazuh-apid` untuk menghemat RAM, setelah diukur.
- **Backup:** database Academy (`academy.db`, mode WAL) dan folder sesi Replay Engine (ledger, verifikasi). Juga status
  kesehatan engine dan Wazuh Academy di GUI admin.
- **Uji beban 30 pengguna.** Cache alert backend masih menyimpan satu bentuk permintaan; perluas bila perlu.
- **Perilaku tanpa internet:** GeoIP dan peta dasar.
- **Panduan guru dan admin:** cara memulai latihan, antrean dan waktu tunggu sampai sekitar 13 menit (ADR-25), membuka
  kunci jawaban, dan menghentikan sesi.
- **Selesai bila:** pemasangan bersih di server uji sekali pakai lolos; uji beban lolos; panduan tersedia.

**Prasyarat (butuh keputusan atau persetujuan pemilik sebelum dikerjakan)**
1. Instruksi untuk memulai Tahap 4.
2. Lokasi Academy:
   - Mini PC lab, berdampingan dengan produksi: tambahan RAM sekitar 370 MiB; saat audit tersedia sekitar 7 GiB.
   - Atau host terpisah.
3. Port HTTPS Academy dan aturan firewall-nya, termasuk siapa yang boleh mengakses: jaringan sekolah saja, Tailscale,
   atau keduanya.
4. Cara admin pertama dan guru menerima kredensial awal.
5. Kebijakan backup dan retensi: database Academy, ledger replay, dan arsip alert Wazuh Academy.
6. Untuk agent lab sungguhan (FIM, aktivitas langsung): image agent, enrolment, port agent kedua (1514/1515 dipakai
   produksi), dan segmentasi lab yang terbukti. Ini di luar MVP.
7. Masukan guru untuk skenario kedua dan ketiga, berikut ground truth-nya.

## 4. Status dan hasil uji

| Tahap | Status | Hasil uji |
|---|---|---|
| 1. Fondasi multi-user dan workspace | **Selesai**, commit lokal `cf67ea2` (12 Nov 2026) | Backend 45/45 (+2 tes lama yang butuh berkas lab dilewati), frontend 24/24, build lolos, E2E Academy 32/32, E2E Protect 11/11 |
| 2. Investigasi SOC | **Selesai**, commit lokal `ce73a47` (12 Nov 2026) | Backend 58/58 (+2 dilewati), frontend 32/32, build lolos, E2E Academy 53/53, E2E rotasi 8/8, E2E Protect 15/15 |
| 3. Wazuh Academy dan Attack Replay | **Selesai**, commit lokal di branch `academy` (12 Nov 2026, disetujui pemilik): `feat(academy): implement controlled Wazuh replay and teacher review` | Engine 14/14 (Python host dan Python Wazuh), backend 71/71 (+2 dilewati), frontend 39/39, build lolos, E2E Tahap 3 36/36, dua kelas bersamaan 11/11 dan 11/11, E2E Academy 53/53, rotasi 8/8, Protect 15/15 |
| 4. Deployment dan operasi | **Dibangun + diuji di loopback** (12 Nov 2026); deploy permanen menunggu cut-over pemilik | Pemasang bersih di loopback lolos (stack 5/5 healthy, alur paksa-ganti kata sandi, endpoint Status), watchdog pulih ~10 s, backup `academy.db` valid; uji beban 30 pengguna 0 error (p95 200 ms); backend 74/74 (+2 dilewati), Jest 39/39, build lolos, E2E Academy 54/54, rotasi 8/8, Protect 15/15, academy-replay 36/36 |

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
- Status triase per alert, umpan balik guru, dan laporan insiden siswa: selesai di Tahap 2.
- Belum ada Wazuh Academy; stack uji membaca fixture sintetis: Tahap 3.
- Belum diuji dengan 30 pengguna bersamaan. Cache alert backend menyimpan satu bentuk permintaan: Tahap 4.
- Backup database Academy belum otomatis: Tahap 4.

### Hasil Tahap 2

**Yang dibangun**
- Backend: migrasi skema v2 (data v1 tetap utuh). Tabel `alert_triage` dengan snapshot ringkas, tabel `case_feedback`,
  dan isian laporan di `cases` (kategori, keyakinan, dampak). Endpoint triase (peta, daftar, tandai massal maksimal
  200), bukti massal (maksimal 50 per permintaan), dan umpan balik guru. Kasus yang sudah ditinjau tidak bisa dihapus.
  Ringkasan kelas memuat angka triase dan tinjauan.
- Frontend (hanya di Academy; Protect tidak berubah):
  - Kolom dan panel triase di Security alerts; bar Triase saya dengan filter per status dan tandai massal.
  - Cari di baris log mentah.
  - "Tambah ke kasus" di Penyerang (semua alert satu IP), MITRE ATT&CK (per teknik), dan Agents (per agent).
  - Isian laporan, daftar periksa kelengkapan, tinjauan guru, dan referensi alert tahan rotasi di halaman kasus.
  - Laporan insiden yang bisa dicetak.
  - Tabel triase di Riwayat dan di Tinjau siswa.
- Alat uji: fixture "setelah rotasi" (`make-fixture.js fixture rotated`) dan E2E `academy-rotated`.

**Bukti pengujian (12 November 2026)**

| Uji | Lingkungan | Hasil |
|---|---|---|
| Tes backend: store (termasuk migrasi v1→v2), integrasi tahap 1 dan 2, regresi Protect, tes lama | Image backend `2e59b5f-13`, tanpa jaringan | 60 tes: 58 lolos, 0 gagal, 2 dilewati |
| Isolasi: triase siswa lain kosong; guru lain 404 untuk umpan balik; siswa 403 untuk menulis umpan balik; data demo dan id rekaan tidak bisa ditriase atau dijadikan bukti | Termasuk di atas | Lolos |
| Rotasi `alerts.json` di tes integrasi: bukti, triase, dan tinjauan tetap utuh; alert lama tidak bisa ditambahkan lagi (404) | Termasuk di atas | Lolos |
| Tes unit frontend (Jest): penyusunan laporan, daftar periksa, petunjuk arsip, triase, pencarian log | Host | 32/32 |
| Build produksi frontend | Host | Lolos; hanya 2 peringatan lama di `Map2D.js` |
| E2E Academy: tahap 1, triase (panel, massal, filter), pencarian log, Penyerang, MITRE, Agents, laporan, isolasi, umpan balik guru | Stack uji, database baru | 53/53 |
| E2E setelah rotasi (`alerts.json` diganti isi hari berikutnya) | Stack uji yang sama | 8/8 |
| E2E Protect: tanpa kolom triase, tanpa tombol kasus, tanpa pencarian log; Demo dan Wazuh dashboard tetap ada | Stack uji, `SENTINEL_MODE` kosong | 15/15 |
| Produksi tidak tersentuh | `project-sentinel` dan `wazuh` | Image -13 dan uptime sama, bundle tetap `main.f5338be8.js`, checkout produksi bersih |
| Uji ulang sebelum commit (setelah persetujuan pemilik) | Sama seperti di atas | Backend 58/58 (+2 dilewati), Jest 32/32, build lolos, E2E Academy 53/53 (dua kali), rotasi 8/8, Protect 15/15. Percobaan E2E Academy pertama gagal di langkah login admin (batas 30 detik) karena `stack.sh` menganggap jawaban 502 sebagai tanda siap; dua percobaan berikutnya, termasuk urutan start dingin yang sama, lolos |

**Keterbatasan yang diketahui**
- Tandai massal maksimal 200 alert dan bukti massal maksimal 50 alert per permintaan (yang terbaru), sesuai batas
  server.
- Indikator akun dan berkas di laporan dibaca dengan pola log umum (sshd, sudo, FIM). Format log lain belum dikenali.
- Pencarian log hanya di alert yang sedang dimuat (jendela waktu dan batas jumlah di Pengaturan), sama seperti filter
  lain.
- Cache alert backend masih menyimpan satu bentuk permintaan; pengaruhnya pada 30 pengguna diukur di Tahap 4.

### Hasil Tahap 3

**Yang dibangun** (di atas PoC; detailnya di [TAHAP3-RANCANGAN.md](TAHAP3-RANCANGAN.md))
- **Replay Engine** (`academy/replay/engine.py serve`):
  - permintaan lewat folder spool;
  - satu penulis, satu sesi pada satu waktu, dengan jeda isolasi;
  - status, ledger, verifikasi otomatis, detak, dan pustaka ditulis ke folder sesi;
  - henti per sesi dan henti semua;
  - pemulihan setelah restart;
  - 14 tes unit.
- **Backend** (mode Academy saja):
  - skema v3 (`replay_sessions`);
  - `academy/replay.js` dan route `/api/academy/replay` untuk guru dan admin, dengan audit;
  - label `replay` pada alert lewat indeks ledger; label ikut tersimpan di snapshot bukti;
  - `server.js` hanya bertambah 2 baris di titik pemasangan mode.
- **Frontend:**
  - halaman Latihan di grup Kelas;
  - catatan "Latihan" di panel detail alert dan tanda "latihan" di bukti kasus;
  - panel "Sesi latihan terkait" dengan kunci jawaban di Tinjau siswa;
  - mode Protect tidak berubah.
- **Stack uji:**
  - Engine mode `serve` dengan kecepatan Uji.
  - Backend memakai folder spool (tulis) dan folder sesi (baca saja).
  - `stack.sh replay` kini juga lewat spool, jadi tetap satu penulis.
  - E2E `academy-replay` lewat GUI.
  - Navigasi E2E mengulang otomatis saat terjadi `ERR_NETWORK_CHANGED`.

**Bukti pengujian (12 November 2026)**

| Uji | Lingkungan | Hasil |
|---|---|---|
| Tes unit engine: rencana deterministik, allowlist, sesi sekali pakai, serve end-to-end, alert hilang dilaporkan, henti, henti semua, antrean dan jeda isolasi, Wazuh tidak terjangkau, cek relay hanya dengan status baru, restart | Python 3.12 host dan Python 3.10 di image Wazuh (uid 999) | 14/14 di keduanya |
| Tes backend, termasuk 11 tes replay (matriks otorisasi, job spool, validasi, engine mati, batas sesi, antrean, kunci jawaban diaudit, label alert dan bukti, henti, henti semua) dan migrasi v2 ke v3 | Image backend `2e59b5f-13`, tanpa jaringan | 73 tes: 71 lolos, 0 gagal, 2 dilewati |
| Tes unit frontend (Jest) | Host | 39/39 |
| Build produksi frontend | Host | Lolos; hanya 2 peringatan lama di `Map2D.js` |
| E2E Tahap 3 (36 cek): guru memulai sesi di halaman Latihan, verifikasi 11/11, kunci jawaban; siswa tanpa akses Latihan, label Latihan netral, triase, kasus, laporan, siswa tidak pernah melihat kunci jawaban; guru meninjau kasus di samping kunci jawaban | Stack uji dengan Wazuh Academy, database dan volume baru | 36/36 di lima putaran berturut-turut setelah perbaikan bug relay; tiga putaran terakhir dengan engine serial (kode akhir). Putaran pertama gagal karena bug itu (lihat temuan) |
| Dua kelas meminta sesi pada detik yang sama | Sama | Diputar berurutan dengan jeda 300 detik; keduanya 59 alert dan 11/11, relay 62/62 per sesi, 0 segfault |
| Regresi E2E tahap 1 dan 2 dengan kode Tahap 3 | Stack uji dengan fixture | Academy 53/53, rotasi 8/8, Protect 15/15 |
| Sumber daya | `docker stats` | wazuh-academy sekitar 316 MiB, engine sekitar 10 MiB, backend 29 MiB, frontend 12 MiB; seluruh stack sekitar 370 MiB |

**Temuan dan perbaikan selama implementasi**
- **Dua sesi yang tumpang tindih saling menghilangkan alert korelasi.** Penyebabnya `ignore` dan jendela korelasi rule
  Wazuh yang berlaku global. Diputuskan satu sesi pada satu waktu dengan jeda isolasi (ADR-25), lalu dibuktikan dengan
  uji dua kelas.
- **Bug engine: sesi ditandai gagal walau semua event sampai.** Penyebabnya, pemeriksaan relay memakai `status.json`
  relay yang ditulis sebelum event terakhir (61/62). Sekarang engine menunggu status relay yang lebih baru dari akhir
  sesi, dan ada tes unitnya.
- **E2E gagal di navigasi pertama dengan `net::ERR_NETWORK_CHANGED`** setelah jaringan Docker berubah. Ini juga
  penjelasan paling mungkin untuk kegagalan start dingin E2E sebelum commit Tahap 2. Navigasi E2E sekarang mengulang
  otomatis.
- **Salah jalan saat regresi:** satu putaran regresi tahap 1 dan 2 tidak benar-benar berjalan karena dijalankan di bawah
  `sudo` bersarang (Playwright tidak ditemukan). Angka di atas berasal dari putaran ulang yang benar.

**Keterbatasan yang diketahui**
- **Satu sesi replay aktif pada satu waktu, dengan jeda 300 detik** (ADR-25, keputusan pemilik).
  - Bila dua kelas meminta bersamaan, kelas kedua menunggu sampai sekitar 13 menit: kecepatan normal 8 menit, lalu
    jeda 5 menit.
  - Antrean dan waktu mulai paling cepat terlihat oleh guru di halaman Latihan.
  - Replay paralel tidak dipaksakan selama pembatasan korelasi global Wazuh belum terselesaikan.
- Label latihan pilihan (a) diputuskan pemilik: catatan netral di panel detail alert dan tanda di bukti kasus (ADR-20).
- Satu skenario. Skenario berikutnya butuh masukan guru; FIM sungguhan butuh agent lab nyata.
- Alert dari sesi CLI (`stack.sh replay`) berlabel latihan tanpa nomor sesi, karena tidak punya baris di database.
- Semua ini baru berjalan di stack uji loopback. Menjalankannya permanen di Mini PC masuk Tahap 4 dan butuh persetujuan.

### Hasil audit dan PoC Tahap 3

**Yang dibangun (PoC, stack uji loopback saja)**
- `academy/wazuh/`: konfigurasi Wazuh Academy (`ossec.conf` ringan), Filebeat dimatikan, dan relay event latihan
  (layanan s6).
- `academy/replay/`: Replay Engine (`engine.py`: `list`, `plan`, `run`, `verify`), allowlist host lab
  (`lab-hosts.json`), dan skenario `ssh-bruteforce-lab-server`.
- `academy/test-stack/compose.wazuh.yml`: overlay yang menambahkan Wazuh Academy, Replay Engine, dan agents-sync, lalu
  mengarahkan backend ke `alerts.json` Wazuh Academy.
- `stack.sh up academy-wazuh | replay | verify`, E2E `academy-replay` (`e2e_replay.py`), dan mockup GUI guru.
- Kode SENTINEL (backend dan frontend) tidak diubah.

**Bukti pengujian (12 November 2026)**

| Uji | Lingkungan | Hasil |
|---|---|---|
| Perbandingan mekanisme replay (berkas logcollector, Wazuh API, antrean analisis) | Manager sandbox 4.14.8 tanpa jaringan, satu per uji | Ketiganya menghasilkan alert. Atribusinya: agent 000 (berkas), agent 000 dengan lokasi `API-Webhook` (API), agent 001 `lab-srv-01` dengan `/var/log/auth.log` (antrean, dipilih) |
| Stabilitas analysisd | 32 percobaan dengan manager baru | 2 segfault, keduanya di 4 uji gabungan pertama; 0 di 28 percobaan berikutnya (lihat temuan di bawah) |
| Skenario SSH brute force, kecepatan uji (25 detik) | Stack uji dengan Wazuh Academy, volume baru | 62/62 event diteruskan relay, 59 alert dari sesi, 11/11 rule yang diharapkan, termasuk 40112 (level 12) dan 40501 (level 15). 3 baris tanpa alert: 2 baris `usermod` grup sudo dan 1 baris disconnect |
| Relay menolak pesan di luar allowlist | Sama | 3/3 ditolak: host lain, lokasi `alerts.json`, berkas `/etc/shadow` |
| Hak container replay | Sama | Uid 999, tanpa jaringan, root FS read-only; tidak melihat soket kendali Wazuh, hanya soket relay |
| E2E `academy-replay`: admin, guru, kelas, siswa; triase 40112 sebagai True positive dan login admin sebagai Aktivitas sah; pencarian log; korelasi 40501; Penyerang, Agents, MITRE; laporan insiden; tinjauan guru | Stack uji, database Academy baru | 25/25 |
| Regresi setelah `stack.sh` dan `run-e2e.sh` diubah | Stack uji dengan fixture | Academy 53/53, rotasi 8/8, Protect 15/15 |
| Sumber daya | `docker stats` | wazuh-academy 313 MiB idle dan 315 MiB setelah sesi (batas 1 GiB); seluruh stack Academy sekitar 355 MiB |
| Produksi tidak tersentuh | `project-sentinel` dan `wazuh` | Container, image, waktu start, dan hash rule/decoder/`ossec.conf` manager sama seperti sebelum uji; bundle tetap `main.f5338be8.js` |

**Temuan**
- **Segfault `wazuh-analysisd` di sandbox.** Dua kali (06:36:54 dan 06:41:34 UTC), keduanya pada uji gabungan berkas,
  antrean, dan Wazuh API yang berdekatan. Pemicunya belum diketahui. Kernel log tidak mencatat segfault analysisd
  produksi sejak 1 Oktober, dan healthcheck manager produksi serta `stack-watchdog` sudah memulihkan analysisd yang
  mati. Untuk Academy, ADR-21 mengatur healthcheck, satu penulis, dan verifikasi sesi.
- **Folder soket Wazuh terlalu luas untuk dibagi.** Folder itu berisi 12 soket kendali. Karena itu PoC memakai relay
  (ADR-19).
- **Wazuh tidak mendeteksi penambahan akun ke grup sudo** (`usermod`) dengan ruleset bawaan. Celah ini dicatat di
  ground truth sebagai "tidak terdeteksi", sebagai bahan belajar.
- `PUT /events` ditolak (405) di Wazuh 4.14; endpoint yang benar adalah `POST /events`.
- `stack.sh up` dulu menganggap jawaban 502 sebagai tanda siap. Sekarang memakai `curl -f`.

**Keterbatasan yang diketahui**
- PoC menjalankan skenario lewat CLI (`stack.sh replay`). Halaman Latihan untuk guru baru berupa rancangan dan mockup.
- Saat PoC belum ada label latihan di sisi siswa. Kini sudah diterapkan (lihat Hasil Tahap 3, ADR-20).
- s6 mencatat peringatan `s6-chown ... Read-only file system` untuk skrip layanan yang di-mount read-only. Tidak
  berdampak; layanan tetap berjalan.
- Satu skenario. FIM sungguhan butuh agent lab nyata (mekanisme D).

### Status hambatan menuju Tahap 3

1. **Manager Wazuh kedua:** terjawab untuk uji. Wazuh Academy berjalan tanpa port dan tanpa jaringan di stack uji.
   Menjalankannya permanen tetap butuh persetujuan pemilik. Replay sintetis tidak butuh port agent; agent lab sungguhan
   kelak butuh port agent kedua dan keputusan firewall.
2. **Mekanisme replay:** terjawab. Pilihannya antrean analisis lewat relay (ADR-18, ADR-19).
3. **Penanda sesi replay:** terjawab dengan ledger per sesi (ADR-20). Koreksi: catatan sebelumnya bahwa "dua kelas bisa
   memutar sesi bersamaan" keliru. Uji Tahap 3 membuktikan sesi yang tumpang tindih saling menghilangkan alert
   korelasi, jadi sesi diputar satu per satu dengan jeda isolasi (ADR-25).
4. **Isi pustaka skenario:** skenario pertama sudah ada. Skenario berikutnya dan ground truth-nya tetap perlu masukan
   guru.
5. **Aktivitas langsung ke target lab:** tetap di luar Tahap 3. PoC hanya memakai replay sintetis tanpa lalu lintas
   jaringan.

### Hasil Tahap 4

**Yang dibangun** (kit di [`academy/deploy/`](../../academy/deploy/))
- **Pemasang** `install-academy.sh` (check/plan/install/status/backup-now/uninstall): image tipis di atas base `-13`,
  secret + TLS (SAN LAN + Tailscale) otomatis, folder data ber-uid benar, bawa-up berurutan, systemd (boot, watchdog,
  backup harian), snippet firewall. ADR-26, ADR-30.
- **Operasi:** `academy-up.sh` (boot; Wazuh Academy selalu force-recreate), `watchdog-academy.sh` (membuat ulang yang
  unhealthy tiap 2 menit). ADR-27.
- **Backup:** `backup-academy.sh` (SQLite online backup + ledger + client.keys + arsip alert + konfigurasi, retensi
  14 hari). ADR-28.
- **Status sistem:** endpoint admin `GET /api/academy/health` + halaman **Sistem → Status sistem**. ADR-29.
- **Tanpa internet:** Leaflet dibundel lokal; petak dasar dan GeoIP jujur saat offline. ADR-32.
- **Panduan:** [PANDUAN-GURU.md](PANDUAN-GURU.md), [PANDUAN-ADMIN.md](PANDUAN-ADMIN.md).

**Bukti pengujian (12 November 2026, stack loopback `127.0.0.1:9448`, `--no-systemd`)**

| Uji | Hasil |
|---|---|
| Pemasang bersih: build image, secret, TLS, bawa-up | Stack 5/5 healthy, dashboard menjawab |
| Alur kata sandi admin sekali pakai | login → wajib ganti → endpoint terkunci saat pending (403) → ganti → masuk |
| Status sistem (`/api/academy/health`) | admin 200 (engine alive, wazuh_ok, sumber alert terbaca, backup); guru/siswa 403; tanpa sesi 401 |
| Watchdog | Wazuh Academy dihentikan paksa → dibuat ulang → healthy ~10 s, dashboard pulih |
| Backup | arsip 0600 berisi `academy.db` valid (14 tabel), ledger, client.keys, konfigurasi |
| Uji beban 30 pengguna, 45 s, 4 bentuk permintaan | 21.936 permintaan, **0 error**, p50 22 ms, p95 200 ms, p99 293 ms |
| Tes backend (image `-13`) | 74/74 lolos (+2 dilewati) |
| Jest + build frontend | 39/39; build lolos (2 peringatan lama `Map2D`) |
| E2E Academy / rotasi / Protect / academy-replay | 54/54, 8/8, 15/15, 36/36 |
| Produksi tidak tersentuh | container & image produksi sama; project Academy terpisah, dibersihkan setelah uji |

**Keputusan diambil:** cache alert **tidak** diperbesar (ADR-31, terbukti cukup untuk 30 pengguna).

**Menunggu pemilik:** konfirmasi **cut-over** deploy permanen di Mini PC, dan **commit** Tahap 4 di branch `academy`.

## 5. Butuh persetujuan pemilik

- Memulai Tahap 4. Sesi berikutnya tidak boleh memulainya tanpa instruksi pemilik.
- Prasyarat Tahap 4 di bagian 3: lokasi Academy, port HTTPS dan firewall, backup, distribusi kredensial.
- Menjalankan Academy (termasuk Wazuh Academy dan Replay Engine) secara permanen. Sampai disetujui, Academy hanya
  berjalan sebagai stack uji di loopback.
- Agent lab sungguhan untuk FIM dan aktivitas langsung: image agent, enrolment, port agent kedua, dan aturan firewall.
- Push atau merge branch `academy`. Tahap 1–3 hanya di-commit di branch lokal.
- Setiap commit berikutnya di branch `academy`.
- Segala perubahan pada deployment produksi `project-sentinel` atau `wazuh`. Tidak ada yang direncanakan di tahap 1–3.

## 6. Melanjutkan pekerjaan (untuk sesi berikutnya)

**Lokasi**
- Kode: worktree `~/sentinel-academy`, branch lokal `academy`, folder `tools/project-sentinel/`.
- Checkout produksi `~/sentinel-migration/src` (branch `detection-scenarios`, build `2e59b5f-13`) tidak boleh diubah.
- Dokumen:
  - `docs/academy/ROADMAP.md`: status dan hasil uji;
  - `DECISIONS.md`: ADR-01 sampai ADR-25;
  - `TAHAP3-RANCANGAN.md`: rancangan Tahap 3;
  - `mockups/latihan-guru.html`;
  - `academy/README.md`: cara menjalankan tes dan stack uji.

**Pemeriksaan utama** (semua dari `tools/project-sentinel/`)

| Pemeriksaan | Perintah | Hasil terakhir |
|---|---|---|
| Tes backend (image produksi -13) | `sudo bash academy/scripts/backend-tests.sh` | 71/71, 2 dilewati |
| Tes engine | `python3 -m unittest discover -s academy/replay` | 14/14 (juga di Python image Wazuh) |
| Tes frontend dan build | `cd frontend && CI=true npx react-scripts test --watchAll=false`, lalu `REACT_APP_API_BASE= npx react-scripts build` (tanpa `CI`) | 39/39; build lolos dengan 2 peringatan lama `Map2D.js` |
| E2E tahap 1 dan 2 | `make-env.sh`, `stack.sh up academy`, `run-e2e.sh academy`, rotasi, `stack.sh up protect`, `run-e2e.sh protect` (lihat README) | 53/53, 8/8, 15/15 |
| E2E Tahap 3 | `make-env.sh`, `stack.sh up academy-wazuh`, `run-e2e.sh academy-replay` | 36/36 |

**Hal yang perlu diingat**
- Jalankan skrip E2E sebagai pengguna biasa dengan `sudo` di depan tiap perintah. Jangan bungkus satu skrip pemanggil
  dengan `sudo`, karena `SUDO_USER` menjadi root dan paket Playwright tidak ditemukan.
- `make-env.sh` mengosongkan database uji. Jalankan sebelum E2E `academy` maupun `academy-replay`.
- `stack.sh down` juga menghapus volume Wazuh Academy dan data replay stack uji.
- Wazuh Academy selalu dibuat ulang, tidak pernah di-restart.
- E2E Tahap 3 menunggu sesi berjalan dan diverifikasi, jadi butuh sekitar 3 menit. Jeda isolasi 300 detik juga
  berlaku antarsesi di stack uji.
- Larangan tanpa persetujuan pemilik: push, merge, deploy, mengubah firewall, atau mengubah Wazuh atau SENTINEL
  produksi.
