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
| 1. Fondasi multi-user dan workspace | **Selesai**, commit lokal `cf67ea2` (12 Nov 2026) | Backend 45/45 (+2 tes lama yang butuh berkas lab dilewati), frontend 24/24, build lolos, E2E Academy 32/32, E2E Protect 11/11 |
| 2. Investigasi SOC | **Selesai**, commit lokal di branch `academy` (12 Nov 2026, disetujui pemilik) | Backend 58/58 (+2 dilewati), frontend 32/32, build lolos, E2E Academy 53/53, E2E rotasi 8/8, E2E Protect 15/15 |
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

### Hambatan dan keputusan menuju Tahap 3

1. **Wazuh Academy perlu manager Wazuh kedua.** Image `wazuh/wazuh-manager:4.14.8` sudah ada di Mini PC. Untuk uji, cukup
   stack loopback tanpa port publik. Menjalankannya permanen, atau membuka port agent lain (1514/1515 sudah dipakai
   produksi), butuh persetujuan pemilik.
2. **Mekanisme replay belum diuji.** Dua kandidat dibandingkan dengan manager sandbox kit deteksi:
   - berkas log yang dibaca logcollector: atribusinya paling mirip log asli;
   - Wazuh API: alert tercatat dengan lokasi `API-Webhook`, dan butuh kredensial API.
3. **Penanda sesi replay.** Perlu cara menandai alert milik satu sesi atau kelas, misalnya lokasi log atau field decoder
   khusus. Ini juga menjawab pertanyaan visi Q15: dua kelas yang memakai Academy bersamaan.
4. **Isi pustaka skenario butuh masukan guru.** Skenario awal (SSH brute force, login mencurigakan, FIM) bisa dimulai
   dari rule kit deteksi S1–S6 dan fixture yang ada; urutan dan ground truth sebaiknya disepakati dengan guru.
5. **Aktivitas langsung ke target lab tetap di luar Tahap 3.** Audit sebelumnya mencatat segmentasi jaringan lab belum
   memisahkan segmen penyerang dari server SOC. Tahap 3 hanya memakai replay sintetis.

## 5. Butuh persetujuan pemilik

- Menjalankan Academy secara permanen di Mini PC lab: port baru, aturan firewall, watchdog, dan backup. Sampai
  disetujui, Academy hanya berjalan sebagai stack uji di loopback.
- Push atau merge branch `academy`. Tahap 1 (`cf67ea2`) dan Tahap 2 sudah di-commit, hanya di branch lokal.
- Segala perubahan pada deployment produksi `project-sentinel` atau `wazuh`. Tidak ada yang direncanakan di tahap 1–3.
