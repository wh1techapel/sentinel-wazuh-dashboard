# SENTINEL Academy: Catatan Keputusan Arsitektur

Setiap keputusan dicatat dengan konteks, pilihan, dan alasannya. Keputusan berstatus **Diterima** berlaku sampai diganti
oleh keputusan baru. Keputusan berstatus **Arah** sudah disepakati arahnya, detailnya diputuskan di tahap terkait.

Dasar: [visi produk](../SENTINEL-FOR-SCHOOL-VISION.md), audit kode build `2e59b5f-13` (12 November 2026).

---

## ADR-01. Satu basis kode, dua mode runtime

- **Status:** Diterima (tahap 1)
- **Konteks:** Academy harus tetap SENTINEL (desain, identitas, fitur), tetapi Protect (produksi) tidak boleh berubah
  perilakunya.
- **Keputusan:** variabel lingkungan `SENTINEL_MODE` menentukan mode backend.
  - `protect` (bawaan bila tidak diisi): perilaku build `2e59b5f-13` persis. Satu akun admin dari `.env`, tanpa
    database, tanpa route Academy.
  - `academy`: akun majemuk, peran, Personal SOC Workspace, manajemen kelas.
  Route Academy hanya didaftarkan di mode `academy`. Di mode `protect` route itu tidak ada (404), bukan disembunyikan.
- **Frontend:** satu build untuk kedua mode. Mode dibaca saat runtime dari `/api/health` (field `mode` hanya muncul di
  Academy). Halaman Academy dimuat terpisah (code splitting), jadi pengguna Protect tidak mengunduhnya.
- **Alasan:** tidak ada fork yang harus disinkronkan; perbaikan pipeline alert langsung dinikmati kedua mode; keamanan
  ditegakkan di backend, bukan di tampilan.

## ADR-02. Academy adalah deployment terpisah

- **Status:** Diterima (tahap 1), dirinci di tahap 4
- **Keputusan:** Academy berjalan sebagai compose project sendiri dengan jaringan, volume data, secret, sertifikat, dan
  port sendiri. Academy tidak pernah me-mount volume Wazuh produksi dan tidak memakai secret produksi.
- **Tahap 1:** hanya stack uji di loopback (`127.0.0.1:9447`) dengan fixture alert. Deployment produksi
  (`project-sentinel`, `wazuh`) tidak disentuh.
- **Alasan:** pemisahan Protect dan Academy harus di tingkat infrastruktur, bukan sakelar di tampilan (visi §4.3).

## ADR-03. Isolasi kode: worktree dan branch terpisah

- **Status:** Diterima
- **Keputusan:** pengembangan Academy di git worktree `~/sentinel-academy`, branch `academy` (dari
  `detection-scenarios` @ `4b9d7c1`). Checkout `~/sentinel-migration/src` tetap pada build produksi.
- **Alasan:** checkout produksi dipakai stack uji deteksi, pengambilan tangkapan layar dokumentasi, dan pembuatan patch
  rilis. Perubahan Academy yang belum selesai tidak boleh ikut ke sana.

## ADR-04. Penyimpanan: SQLite bawaan Node (`node:sqlite`)

- **Status:** Diterima (tahap 1)
- **Keputusan:** data workspace disimpan di satu berkas SQLite melalui modul bawaan `node:sqlite`. Mode WAL, foreign
  key aktif, migrasi skema berurutan yang dicatat di tabel `meta`.
- **Bukti:** `node:sqlite` berjalan di image backend produksi (Node 24.21.0, SQLite 3.53.4) dan Node 22 di host.
- **Alasan:** nol dependensi npm baru (lockfile produksi tidak berubah, tidak ada modul native baru); transaksi dan
  constraint; backup satu berkas; cukup untuk puluhan pengguna per sekolah. Server database terpisah dinilai berlebihan
  untuk MVP.
- **Risiko:** API `node:sqlite` masih berlabel *active development*. Image di-pin ke versi Node tertentu, dan akses DB
  dibungkus satu modul (`academy/store.js`) agar mudah diganti.

## ADR-05. Autentikasi Academy: akun di database, sesi yang bisa dicabut

- **Status:** Diterima (tahap 1)
- **Keputusan:**
  - Kata sandi di-hash bcrypt (dependensi yang sudah ada, cost 12).
  - Token JWT membawa id sesi. Setiap request memeriksa sesi di database: belum dicabut, belum kedaluwarsa, akun aktif.
  - Logout, penonaktifan akun, reset kata sandi, dan ganti kata sandi mencabut sesi terkait.
  - Masa sesi bawaan 10 jam (satu hari sekolah), diatur lewat `ACADEMY_SESSION_HOURS`.
  - Kata sandi awal siswa dibuat acak dan wajib diganti saat login pertama. Selama belum diganti, hanya endpoint akun
    yang bisa dipakai.
  - Pembatas percobaan login per (IP, username) dan per IP, agar satu kelas di balik NAT yang sama tidak saling mengunci.
  - Admin pertama dibuat dari `ADMIN_USERNAME` dan `ADMIN_PASSWORD_HASH` bila database masih kosong (pola `.env` yang
    sama dengan Protect). Setelah itu database menjadi sumber kebenaran.
- **Alasan:** komputer lab dipakai bergantian. Logout harus benar-benar mengakhiri sesi; di Protect saat ini logout
  hanya menghapus token di browser.

## ADR-06. Peran dan otorisasi ditegakkan di backend

- **Status:** Diterima (tahap 1)
- **Keputusan:** tiga peran: `admin`, `teacher`, `student`.

  | Aksi | admin | teacher | student |
  |---|---|---|---|
  | Alert dan telemetri Academy | Ya | Ya | Ya |
  | Workspace sendiri | Ya | Ya | Ya |
  | Membuat akun guru atau admin | Ya | Tidak | Tidak |
  | Membuat kelas | Ya (untuk guru mana pun) | Ya (untuk dirinya) | Tidak |
  | Membuat, reset, menonaktifkan siswa | Ya | Hanya siswa di kelasnya | Tidak |
  | Membaca workspace siswa | Ya, tercatat di audit | Hanya kelasnya, tercatat di audit | Tidak |
  | Mengubah workspace orang lain | Tidak | Tidak | Tidak |
  | Data contoh (Mode Demo) | Ya | Ya | Tidak |

- Akun tidak dihapus, hanya dinonaktifkan, agar hasil kerja siswa tidak hilang.
- Akses ke data milik orang lain dijawab 404 (bukan 403) bila pemohon tidak berhak tahu data itu ada.

## ADR-07. Telemetri bersama tetap read-only

- **Status:** Diterima (tahap 1)
- **Keputusan:** pipeline alert (`alertsReader`, `alertsService`) tidak diubah dan dibagi semua pengguna. Semua state
  pribadi (preferensi, filter tersimpan, kasus, catatan, bukti, riwayat) disimpan per `user_id`. Status triase alert
  akan disimpan per workspace (tahap 2), bukan global.

## ADR-08. Bukti adalah snapshot alert yang diambil server

- **Status:** Diterima (tahap 1)
- **Keputusan:** saat siswa menambahkan alert ke kasus, browser hanya mengirim `alert_id` beserta rentang data yang
  sedang dipakainya. Server mencari alert itu di data Wazuh dan menyimpan salinan ternormalisasi (field yang
  di-whitelist, log dipotong) di workspace.
- **Alasan:** bukti tetap bisa dibuka setelah `alerts.json` dirotasi (visi Q12), dan siswa tidak bisa memasukkan bukti
  rekaan. Bukti selalu berasal dari Wazuh.

## ADR-09. Mode Demo di Academy hanya untuk admin dan guru

- **Status:** Diterima (tahap 1)
- **Keputusan:** endpoint data contoh menolak siswa (403), dan pilihan Demo data tidak ditawarkan kepada siswa. Link
  Wazuh dashboard tidak ditampilkan di Academy karena Wazuh Academy tidak memakai dashboard.
- **Alasan:** prinsip visi "alert lahir dari Wazuh"; bukti kasus tidak boleh berasal dari data statis.

## ADR-10. Wazuh Academy: manager saja

- **Status:** Arah (tahap 3)
- **Keputusan arah:** Wazuh Academy cukup berupa `wazuh-manager` tanpa indexer dan dashboard, karena SENTINEL hanya
  membaca `alerts.json`. Perkiraan RAM sekitar 0,5–1 GB, jauh lebih ringan dari stack Wazuh lengkap.
- **Belum diputuskan:** mekanisme replay. Kandidat utama adalah berkas log yang dibaca logcollector Wazuh Academy, karena
  hasilnya paling mirip log asli; alternatifnya Wazuh API. Keduanya diuji di tahap 3 dengan manager sandbox yang sudah
  dipakai kit deteksi.

## ADR-11. Uji di runtime produksi

- **Status:** Diterima (tahap 1)
- **Keputusan:** tes backend dijalankan di dalam image backend produksi (Node 24.21 beserta `node_modules`-nya) dengan
  kode worktree di-mount read-only. Stack uji Academy memakai image produksi yang sama, ditambah kode dan build frontend
  dari worktree.
- **Alasan:** tidak perlu memasang dependensi di host, dan hasil uji mewakili runtime yang akan dipakai.

## ADR-12. Komputer lab dipakai bergantian

- **Status:** Diterima (tahap 1)
- **Keputusan:**
  - Preferensi tampilan tersimpan di akun, bukan di browser. Saat keluar di mode Academy, preferensi pribadi dihapus
    dari localStorage, supaya pengguna berikutnya tidak mewarisi tampilan atau sumber data pengguna sebelumnya.
  - Di Academy, frontend hanya mengakhiri sesi pada HTTP 401. HTTP 403 berarti "tidak diizinkan untuk peran ini",
    jadi sesi tetap berjalan. Di Protect, perilaku lama dipertahankan (401 dan 403 sama-sama mengakhiri sesi).
- **Alasan:** satu PC lab bisa dipakai beberapa siswa dalam sehari, dan siswa yang membuka halaman terlarang tidak
  boleh terlempar keluar.

## ADR-13. Triase alert per workspace

- **Status:** Diterima (tahap 2)
- **Keputusan:**
  - Setiap siswa memberi status triasenya sendiri pada alert Wazuh yang sama: Baru (tanpa tanda), Diselidiki,
    True positive, False positive, Aktivitas sah, atau Dieskalasi, ditambah alasan singkat.
  - Tanda disimpan per `(user_id, alert_id)` beserta snapshot ringkas alert. Server mengambil alert itu sendiri dari
    data Wazuh dengan rentang data yang sama seperti browser, jadi id rekaan atau data contoh tidak bisa ditandai.
  - Tandai massal dibatasi 200 alert yang sedang tampil per permintaan.
  - Alert yang dijadikan bukti otomatis berstatus Diselidiki, kecuali siswa sudah memberinya status lain.
- **Alasan:** di SOC, triase adalah langkah pertama. Status triase tidak dibagi antarsiswa, supaya setiap siswa
  menilai sendiri (visi §6.4). Snapshot ringkas (tanpa log panjang) membuat daftar triase tetap terbaca setelah rotasi
  dengan biaya penyimpanan kecil.

## ADR-14. Laporan insiden disusun di browser dari salinan bukti

- **Status:** Diterima (tahap 2)
- **Keputusan:**
  - Kasus mendapat tiga isian laporan baru: kategori insiden, tingkat keyakinan, serta dampak dan cakupan.
  - Laporan insiden (ringkasan, cakupan dan indikator, linimasa, dampak, rekomendasi, lampiran bukti, tinjauan guru)
    disusun di browser dari kasus beserta salinan alertnya. Tidak ada endpoint atau pembacaan Wazuh baru.
  - Indikator (IP, aset, akun, berkas, teknik ATT&CK, rule) dibaca otomatis dari bukti.
  - Laporan memakai gaya dan cara cetak halaman Laporan yang sudah ada (cetak atau PDF lewat browser).
  - Daftar periksa "Kelengkapan laporan" menunjukkan bagian yang belum terisi. Ini daftar periksa seperti QA laporan
    di SOC, bukan skor.
- **Alasan:** struktur laporan mengikuti alur kerja analis SOC (deteksi, analisis, dampak, respons) tanpa menambah
  komponen server. Karena hanya memakai salinan, laporan tetap valid setelah rotasi.

## ADR-15. Umpan balik guru terpisah dari tulisan siswa

- **Status:** Diterima (tahap 2)
- **Keputusan:**
  - Guru kelas (atau admin) memberi umpan balik pada kasus siswa: Komentar, Perlu perbaikan, atau Disetujui.
  - Umpan balik disimpan di tabel sendiri dan tidak pernah mengubah tulisan siswa.
  - Status tinjauan kasus adalah umpan balik Disetujui atau Perlu perbaikan yang terakhir.
  - Siswa membacanya di kasusnya, tetapi tidak bisa menulis umpan balik.
  - Kasus yang sudah diberi umpan balik tidak bisa dihapus siswa.
  - Penulis umpan balik (atau admin) bisa menghapusnya. Setiap tindakan tercatat di audit.
- **Alasan:** meniru tinjauan QA oleh analis senior, tanpa nilai atau poin (bukan kuis atau CTF).

## ADR-16. Referensi alert tahan rotasi

- **Status:** Diterima (tahap 2)
- **Keputusan:**
  - Setiap bukti menampilkan id alert Wazuh dan waktunya.
  - Bila alert tidak ada di data yang sedang dimuat, bukti diberi keterangan jujur: di luar rentang waktu atau sudah
    dirotasi, salinan tetap tersimpan. Keterangan itu disertai perkiraan lokasi arsip harian Wazuh
    (`logs/alerts/<tahun>/<Bln>/ossec-alerts-<tgl>.json.gz`, menurut tanggal UTC).
  - Bukti dan triase tidak pernah dihapus karena rotasi.
- **Alasan:** prioritas 5 Tahap 2. SENTINEL membaca berkas alert yang aktif saja, jadi rujukan ke arsip asli memberi
  jalan bagi guru atau admin untuk memverifikasi bukti di Wazuh.

## ADR-17. Kesiapan untuk Attack Replay Engine

- **Status:** Arah (tahap 3)
- **Keputusan:** semua fitur workspace (triase, bukti, laporan, tinjauan) bekerja di atas `alert_id` dan snapshot alert
  yang diambil server dari `alerts.json`. Alert hasil replay di Wazuh Academy otomatis bisa ditriase, dijadikan bukti,
  dilaporkan, dan ditinjau tanpa perubahan. Tahap 3 menambahkan:
  - label sesi replay pada alert dan snapshot, mengikuti pola `synthetic` yang ada;
  - perbandingan kesimpulan siswa dengan ground truth skenario di halaman tinjauan guru.
  Untuk itu cukup migrasi skema tambahan (v3); skema v2 tidak perlu diubah.
- **Alasan:** prinsip ini mencegah data latihan diperlakukan berbeda dari data Wazuh sungguhan; siswa tetap memakai
  alur investigasi yang sama.
