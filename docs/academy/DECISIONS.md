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
- **Pembaruan (PoC tahap 3):** mekanisme yang dipilih adalah antrean analisis dengan pesan berformat agent (ADR-18), bukan
  berkas log manager maupun Wazuh API. Ukuran dan kesehatan Wazuh Academy: ADR-21.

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
- **Pembaruan (PoC tahap 3):** terbukti. Alert Wazuh Academy hasil replay ditriase, dijadikan bukti dari Security alerts,
  Penyerang, dan Agents, dilaporkan, dan ditinjau guru dengan kode tahap 2 tanpa perubahan (E2E `academy-replay` 25/25).
  Label sesi tidak lagi dirancang sebagai penanda di alert atau snapshot, melainkan lewat ledger sesi (ADR-20).

## ADR-18. Mekanisme replay: antrean analisis Wazuh Academy dengan pesan berformat agent

- **Status:** Diterima untuk PoC (tahap 3); dipastikan saat implementasi penuh
- **Konteks:** ADR-10 menunda pilihan mekanisme replay. Empat kandidat dibandingkan di manager sandbox
  ([rancangan Tahap 3 §3](TAHAP3-RANCANGAN.md#3-mekanisme-replay-perbandingan-di-sandbox)).
- **Keputusan:**
  - Replay Engine mengirim baris log sintetis ke antrean analisis Wazuh Academy dengan format pesan agent:
    `1:[id] (nama) ip->berkas:baris`.
  - Host lab virtual (`academy/replay/lab-hosts.json`) didaftarkan sebagai agent dengan `manage_agents` supaya tampil di
    halaman Agents. Agent itu tidak pernah terhubung.
- **Bukti:**
  - 62 event menghasilkan 59 alert dari rule bawaan Wazuh, termasuk korelasi 5712, 5763, 5551, 40112, dan 40501
    (level 15).
  - Atribusi: agent `001 lab-srv-01 10.20.0.10`, lokasi `/var/log/auth.log`.
  - Siswa menyelidikinya dengan kode tahap 2 tanpa perubahan (E2E 25/25).
- **Alasan:**
  - Hasilnya paling mirip event dari agent sungguhan.
  - Tidak butuh kredensial API, image atau agent tambahan, maupun jaringan.
  - Berkas log manager (alert dari agent 000) dan Wazuh API (lokasi `API-Webhook`) memberi atribusi yang tidak
    realistis.
- **Konsekuensi:**
  - Format pesan agent adalah antarmuka internal Wazuh (remoted ke analysisd), bukan API publik. Image tetap di-pin
    `4.14.8`, dan `stack.sh verify` wajib lolos sebelum versi Wazuh dinaikkan.
  - FIM sungguhan butuh agent nyata (mekanisme D), yang direncanakan terpisah.

## ADR-19. Replay Engine terpisah dengan hak sempit, lewat relay di Wazuh Academy

- **Status:** Diterima (tahap 3). Mode `serve` dengan spool job dibangun dan diuji (ADR-24).
- **Konteks:**
  - Visi §7.2 dan §7.5 menuntut jalur tulis ke Wazuh Academy yang sempit dan terkendali.
  - Audit PoC: folder `queue/sockets` Wazuh berisi 12 soket, termasuk `control`, `com`, dan `wdb-http.sock`. Me-mount
    folder itu ke engine memberi hak jauh lebih luas daripada sekadar menulis event latihan.
- **Keputusan:**
  - **Relay** (`academy/wazuh/replay-relay.py`) berjalan sebagai layanan s6 di container `wazuh-academy` dengan pengguna
    `wazuh`. Relay mendengarkan di satu soket pada volume `academy-relay`.
  - Relay hanya meneruskan pesan yang lolos pemeriksaan:
    - host ada di allowlist;
    - berkas log termasuk yang diizinkan;
    - panjang baris paling banyak 2 KB;
    - laju paling banyak 20 event per detik.
  - Relay menulis `status.json`: jumlah event yang diteruskan, ditolak, dibatasi, dan gagal masuk ke analysisd.
  - **Engine** berjalan di container terpisah dari image yang sama. Engine bukan root, tanpa jaringan, root FS-nya
    read-only, dan hanya melihat soket relay (mount read-only).
  - Engine hanya menjalankan skenario dari pustaka, dengan satu penulis dan satu ledger per sesi. Sesi gagal bila
    relay melaporkan ada event yang tidak sampai ke analysisd.
  - Backend SENTINEL hanya bisa meminta skenario lewat spool job (ADR-24). Backend tidak pernah mengirim baris log.
- **Bukti:**
  - Tiga pesan uji ditolak relay: host di luar allowlist, lokasi `alerts.json`, dan berkas `/etc/shadow`.
  - Satu sesi penuh: 62 dari 62 event diteruskan, 0 ditolak.

## ADR-20. Sesi replay dikenali lewat ledger; label latihan untuk siswa menunggu keputusan

- **Status:** Diterima (tahap 3). Label untuk siswa: pilihan (a), diputuskan pemilik pada 12 November 2026.
- **Keputusan:**
  - Engine mencatat setiap baris yang dikirim (agent dan `full_log`) per sesi.
  - Alert milik sesi adalah alert dengan agent dan `full_log` yang sama persis dengan baris di ledger. PID dan port
    sshd dibuat unik per sesi.
  - Baris log tidak diberi penanda apa pun, jadi yang dibaca siswa sama dengan log asli.
  - `engine.py verify` mencocokkan alert ke ledger, memeriksa `expected_alerts` skenario, dan melaporkan baris yang
    tidak menghasilkan alert.
    - Contoh: `usermod` yang menambahkan akun ke grup sudo tidak memicu rule bawaan Wazuh.
    - Celah seperti ini sengaja dicatat di ground truth sebagai "tidak terdeteksi".
- **Pilihan label untuk siswa** (visi §7.3):
  - (a) Catatan netral "Latihan: event sintetis dari Attack Replay" di panel detail alert, seperti catatan "Uji
    sistem" yang sudah ada. Ini rekomendasi kami.
  - (b) Hanya tercatat di metadata yang dilihat guru.
  - (c) Badge di setiap baris tabel.
  - Dengan pilihan mana pun, nama skenario dan ground truth tidak pernah ditampilkan ke siswa.
- **Penerapan (tahap 3):** backend membaca ledger dari folder sesi engine dan memberi alert yang cocok field
  `replay: { session_id }` di satu titik (`alertsService.getAlerts`). Frontend menampilkan catatan "Latihan" di panel
  detail alert dan tanda "latihan" di bukti kasus. Label ikut tersimpan di snapshot bukti, jadi tetap ada setelah
  rotasi.

## ADR-21. Wazuh Academy ringan, dipantau, dan jujur saat gagal

- **Status:** Diterima (PoC)
- **Keputusan:**
  - Konfigurasi `academy/wazuh/ossec.conf`: manager saja, modul yang tidak perlu dimatikan, Filebeat tidak dijalankan.
  - Healthcheck `connect()` ke antrean analisis dan ke soket relay. Soket yang tertinggal setelah analysisd mati tidak
    lolos cek ini.
  - Container selalu di-recreate, tidak pernah di-restart. Ini menghindari pitfall `0-wazuh-init`, sama seperti di
    produksi.
  - Setiap sesi diverifikasi terhadap ledger.
- **Bukti sumber daya** (`docker stats`, stack uji PoC):

  | Container | RAM |
  |---|---|
  | wazuh-academy | 313 MiB saat idle, 315 MiB setelah satu sesi (batas 1 GiB) |
  | sentinel-backend | 29 MiB |
  | sentinel-frontend | 11 MiB |
  | academy-replay | di bawah 1 MiB saat menunggu |
  | academy-agents-sync | di bawah 1 MiB |
  | **Total** | sekitar 355 MiB |

- **Temuan stabilitas:**
  - `wazuh-analysisd` 4.14.8 dua kali segfault pada 32 percobaan sandbox. Keduanya terjadi di 4 uji gabungan pertama
    (berkas, antrean, dan API berdekatan); 28 percobaan berikutnya tanpa crash.
  - Produksi tidak terdampak. Healthcheck manager produksi dan `stack-watchdog` sudah menangani analysisd yang mati.
- **Belum diputuskan:** `wazuh-apid` memakai porsi RAM terbesar dan tidak bisa dimatikan lewat konfigurasi.
  Mematikannya lewat hook adalah opsi tahap 4, setelah diukur.

## ADR-22. Pustaka skenario berupa berkas JSON, ground truth hanya untuk guru

- **Status:** Diterima (PoC)
- **Keputusan:**
  - Satu berkas JSON per skenario; field-nya di [rancangan Tahap 3 §4.3](TAHAP3-RANCANGAN.md#43-pustaka-skenario).
  - Nilai per sesi (IP penyerang, akun yang dikuasai, akun cadangan, PID, port) diambil dari pool dan daftar di
    skenario. Seed-nya berasal dari id sesi, dan setiap id sesi hanya bisa dipakai sekali.
  - `expected_alerts` diverifikasi otomatis terhadap Wazuh Academy sandbox.
  - Ground truth diresolusi per sesi dan hanya diberikan kepada guru dan admin.
- **Alasan:**
  - Setiap kelas mendapat IP dan akun yang berbeda, jadi jawaban kelas lain tidak bisa disalin.
  - Ground truth adalah bahan diskusi dan tinjauan, bukan kunci skor (bukan kuis atau CTF).

## ADR-23. GUI guru: satu halaman Latihan

- **Status:** Diterima (tahap 3), dibangun di `frontend/src/academy/pages/Latihan.js`. Mockup awal:
  [`mockups/latihan-guru.html`](mockups/latihan-guru.html).
- **Keputusan:** halaman Latihan ada di grup sidebar Kelas dan terdiri atas empat blok:
  1. pilih kelas;
  2. pustaka skenario, dengan pilihan kecepatan dan tombol Mulai latihan;
  3. sesi berjalan: progres, tahap, jumlah alert dari sesi, status Wazuh Academy, tombol Hentikan sesi, dan Kunci
     jawaban yang tertutup sampai dibuka;
  4. riwayat sesi.
- **Batas:**
  - Tidak ada isian teks bebas.
  - Satu sesi berjalan per kelas, dan paling banyak dua sesi bersamaan di seluruh Academy.
  - Admin punya tombol Hentikan semua sesi.
- **Alasan:** guru mengajar tanpa terminal (visi §9.2). Batas keamanan mengikuti visi §7.4 dan §7.5.

## ADR-24. Kontrak backend dan Replay Engine: folder spool, tanpa jaringan

- **Status:** Diterima (tahap 3)
- **Keputusan:**
  - Backend dan engine bertukar data lewat dua folder:
    - `jobs/`: backend menulis, engine membaca. `<sesi>.json` (skenario, kecepatan, kelas, peminta), `<sesi>.stop`, dan
      `STOP-ALL`.
    - `sessions/`: engine menulis, backend membaca. Ledger, status, verifikasi, `engine.json` (detak dan status Wazuh
      Academy dari relay), dan `catalog.json` (pustaka tanpa kunci jawaban).
  - Tidak ada HTTP, port, atau token di antara keduanya; engine tetap `network_mode: none`.
  - Database Academy (skema v3, tabel `replay_sessions`) mencatat kelas, skenario, kecepatan, peminta, status, serta
    salinan parameter, kunci jawaban, dan ringkasan verifikasi. Riwayat tetap ada walau volume replay dibersihkan.
  - Route `/api/academy/replay` (guru dan admin; siswa 403; sesi kelas guru lain 404):
    - pustaka dan status engine;
    - daftar dan detail sesi;
    - mulai (satu sesi aktif per kelas, paling banyak dua sesi aktif di seluruh Academy: satu berjalan dan satu antre;
      503 bila engine atau Wazuh Academy tidak siap);
    - hentikan; kunci jawaban (tercatat di audit); hentikan semua sesi (admin).
  - Bila engine mati, menghentikan sesi langsung menutupnya di database supaya kelas tidak terkunci. Engine yang
    hidup lagi menandai sesi yang terputus sebagai gagal.
  - Kecepatan yang ditawarkan berasal dari engine (`REPLAY_SPEEDS`). Instalasi sekolah memakai `normal` dan `cepat`;
    `uji` hanya untuk stack uji.
- **Alasan:** batas hak paling sempit dengan komponen paling sedikit. Backend yang disusupi hanya bisa meminta skenario
  dari pustaka. Engine tidak bisa dihubungi dari jaringan.

## ADR-25. Satu sesi latihan pada satu waktu, dengan jeda isolasi

- **Status:** Diterima (tahap 3), dikonfirmasi pemilik pada 12 November 2026
- **Konteks:** uji dua sesi bersamaan pada Wazuh Academy sungguhan (12 November 2026), lewat satu penulis.
  - Kedua sesi terkirim utuh: 124 event diteruskan relay, analysisd tetap hidup.
  - Sesi kedua tetap kehilangan 5712, 5763, dan 40501.
  - Penyebab pertama: atribut `ignore="60"` pada 5712 dan 5763 berlaku global per rule, bukan per IP.
  - Penyebab kedua: 40501 memakai `timeframe="300"` dan `same_location`, jadi korelasinya terbagi antarsesi pada host lab
    yang sama.
  - IP penyerang yang berbeda per sesi tidak cukup untuk memisahkan sesi. Host virtual yang berbeda pun tidak
    menolong untuk `ignore`.
- **Keputusan:**
  - Engine memutar satu sesi pada satu waktu (`REPLAY_MAX_ACTIVE=1`).
  - Sesi berikutnya baru mulai setelah jeda isolasi `REPLAY_ISOLATION_S=300` detik sejak sesi sebelumnya berakhir. Jeda
    ini setara jendela korelasi terpanjang di skenario (40501). Skenario boleh menetapkan `isolation_s` sendiri.
  - Jeda tetap berlaku setelah engine mulai ulang; engine menghitungnya dari `ended_at` sesi terakhir.
  - Permintaan lain antre. `engine.json` memuat urutan antrean dan waktu mulai paling cepat, dan halaman Latihan
    menampilkannya.
  - Backend menerima paling banyak dua sesi aktif di seluruh Academy (satu berjalan, satu antre) dan satu sesi aktif
    per kelas.
- **Bukti:**
  - Dua kelas meminta sesi pada detik yang sama.
  - Kelas A diputar pukul 08:10:15–08:10:34 UTC, setelah jeda dari sesi sebelumnya.
  - Kelas B diputar pukul 08:15:34–08:15:53 UTC, tepat 300 detik setelah A berakhir.
  - Keduanya mendapat 59 alert dan 11/11 alert yang diharapkan. Relay meneruskan 62/62 event per sesi tanpa error, dan
    tidak ada segfault.
- **Konsekuensi:**
  - Bila dua kelas meminta bersamaan, kelas kedua menunggu sampai sekitar 13 menit (kecepatan normal 8 menit, lalu
    jeda 5 menit). Untuk sekolah dengan satu lab, ini cukup.
  - Paralel sungguhan butuh manager Wazuh Academy terpisah per kelas, sekitar 315 MiB per manager. Itu di luar MVP.
  - Keputusan pemilik: replay paralel tidak dipaksakan selama pembatasan korelasi global Wazuh belum terselesaikan.
    Antrean tetap terlihat oleh guru, dan waktu tunggu sekitar 13 menit dicatat sebagai keterbatasan yang diketahui.

## ADR-26. Pemasang Academy: image tipis di atas base -13, compose project sendiri

- **Status:** Diterima (tahap 4). Dibangun dan diuji di stack loopback (`academy/deploy/install-academy.sh`).
- **Konteks:** Academy harus bisa dipasang permanen di server sekolah dengan satu perintah, tanpa mengganggu produksi.
- **Keputusan:**
  - Image Academy dibangun **tipis di atas base produksi `2e59b5f-13`**: backend menyalin kode Academy di atas base
    (tanpa dependensi npm baru — Academy memakai `node:sqlite` bawaan), frontend menyalin build React di atas image
    nginx base. Tidak ada unduhan besar dan tidak perlu internet saat build.
  - Compose project terpisah `sentinel-academy`; tidak pernah merujuk volume `wazuh_*` atau stack `project-sentinel`
    produksi. Wazuh Academy, Replay Engine, agents-sync, backend, dan frontend dalam satu stack.
  - Pemasang membuat secret otomatis (JWT, hash admin, sertifikat TLS untuk nama LAN + Tailscale), menata folder data
    dengan pemilik yang benar (db 1000:1000, replay-data 999:999, spool 1000:999, agents 65534:999), dan memakai
    `REPLAY_SPEEDS=normal,cepat` (tanpa `uji`).
  - **Keputusan pemilik (12 Nov 2026):** lokasi **Mini PC berdampingan produksi**; akses **LAN + Tailscale**;
    kata sandi awal **dicetak sekali pakai** (lihat ADR-30). Port HTTPS bawaan **8444**.
- **Konsekuensi:** TLS key dimiliki grup `sentinel-academy-cfg` (0440) dan frontend bergabung lewat `group_add`, sebab
  nginx berjalan sebagai uid 101. Aturan firewall ditulis ke `firewall-academy.sh` dan hanya diterapkan dengan
  `--apply-firewall` (server produksi tidak diubah jaringannya tanpa diminta).

## ADR-27. Wazuh Academy selalu dibuat ulang; watchdog memulihkan yang unhealthy

- **Status:** Diterima (tahap 4).
- **Konteks:** Image Wazuh gagal di `0-wazuh-init` saat `docker restart`, dan Docker **tidak** memulihkan container
  yang berstatus `unhealthy` (hanya yang keluar).
- **Keputusan:**
  - Wazuh Academy memakai `restart: "no"` dan **selalu dibuat ulang** (`up --force-recreate`), tidak pernah di-restart.
    `academy-up.sh` (dipakai saat boot lewat `sentinel-academy.service`) menyalakan stack berurutan.
  - `watchdog-academy.sh` (timer systemd tiap 2 menit) membuat ulang service mana pun yang unhealthy, mati, atau hilang.
- **Bukti:** Wazuh Academy dihentikan paksa lalu dipulihkan watchdog menjadi healthy dalam ~10 detik; dashboard pulih.

## ADR-28. Backup: SQLite online backup, ledger, registrasi agent, arsip alert

- **Status:** Diterima (tahap 4). `backup-academy.sh`, timer harian 01:30, retensi 14 hari.
- **Keputusan:** Satu arsip berisi `academy.db` (snapshot konsisten lewat SQLite online backup — **tanpa menghentikan
  layanan**, aman untuk mode WAL), folder sesi Replay Engine, `client.keys` Wazuh Academy, arsip alert Wazuh Academy,
  dan konfigurasi. Ditulis 0600 ke `/var/backups/sentinel-academy`. Penanda backup terakhir ditulis untuk halaman
  Status sistem (ADR-29).
- **Bukti:** Arsip berisi `academy.db` valid (14 tabel) dan dibuka ulang dengan benar.

## ADR-29. Status sistem admin diturunkan dari sinyal yang bisa dibaca backend

- **Status:** Diterima (tahap 4). Endpoint `GET /api/academy/health` (hanya admin) + halaman **Sistem → Status sistem**.
- **Konteks:** Backend sengaja **tidak** punya akses soket Docker (prinsip hardening), jadi tidak bisa membaca status
  container langsung.
- **Keputusan:** Status diturunkan dari: detak Replay Engine (`engine.json`, termasuk `wazuh_ok` dari relay),
  keterbacaan dan cakupan `alerts.json`, dan penanda backup. Jujur saat salah satu tidak diketahui.

## ADR-30. Kata sandi admin pertama sekali pakai, wajib ganti

- **Status:** Diterima (tahap 4, keputusan pemilik).
- **Keputusan:** Pemasang mencetak kata sandi admin acak sekali pakai dan menyetel `ADMIN_MUST_CHANGE=1`, sehingga admin
  **wajib menggantinya saat login pertama** (alur paksa-ganti yang sama dengan guru/siswa). Tanpa flag ini (stack uji,
  dev) admin masuk langsung, jadi E2E lama tidak berubah.

## ADR-31. Cache alert tidak diperbesar untuk 30 pengguna

- **Status:** Diterima (tahap 4). Diputuskan berdasarkan pengukuran, bukan asumsi.
- **Konteks:** Cache alert backend menyimpan satu bentuk permintaan; roadmap meminta "perbesar bila perlu".
- **Keputusan:** **Tidak diperbesar.** Uji beban 30 pengguna bersamaan (4 bentuk permintaan berbeda, 45 detik,
  21.936 permintaan ≈ 486 req/s — jauh di atas laju polling nyata) menghasilkan **0 error**, p50 22 ms, p95 200 ms,
  p99 293 ms. Satu-slot + penggabungan in-flight sudah cukup; menambah kompleksitas pada kode yang dipakai bersama
  mode Protect tidak sepadan.

## ADR-32. Perilaku tanpa internet: Leaflet dibundel lokal; petak dasar dan GeoIP jujur saat offline

- **Status:** Diterima (tahap 4).
- **Keputusan:** Komponen peta **Leaflet 1.9.4 dibundel lokal** (`frontend/public/vendor/leaflet/`) dan dimuat
  same-origin (CDN hanya cadangan), jadi peta tetap termuat tanpa internet. **Petak dasar** (raster Esri) tetap butuh
  internet; saat gagal muncul catatan jujur dan penanda serta jalur serangan tetap tergambar. **GeoIP** memakai cache
  lokal dan override; IP lab privat dipetakan sebagai segmen internal tanpa internet, dan pencarian IP publik ditunda
  (tidak error) saat offline.
