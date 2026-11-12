# SENTINEL for School: Visi Produk

| Item | Keterangan |
|---|---|
| Status | Draf visi, Fase 0 (penyamaan pemahaman produk) |
| Tanggal | 12 November 2026 |
| Sifat | Dokumen visi, bukan spesifikasi implementasi. Belum ada keputusan arsitektur yang final. |
| Dasar pengamatan | Kode SENTINEL di `tools/project-sentinel/` (branch `detection-scenarios`, commit `4b9d7c1`, yaitu build `2e59b5f-13` yang berjalan di lab), dokumentasi operasional lab, kit deteksi IoT Shield, dan dokumentasi publik SENTINEL. Rinciannya di Bagian 11. |
| Bahasa | Bahasa Indonesia. Istilah teknis yang sudah baku tetap dalam bahasa Inggris. |

### Cara membaca status

| Label | Arti |
|---|---|
| **Ada** | Terbukti di kode atau dokumen proyek dan berjalan di lab. |
| **Parsial** | Sebagian sudah ada, atau baru teruji di lingkungan uji. |
| **Direncanakan** | Sudah tercatat sebagai rencana pengembangan SENTINEL saat ini. |
| **Visi** | Arah SENTINEL for School. Belum ada implementasinya. |

Kecuali diberi label lain, semua kemampuan SENTINEL for School di dokumen ini berstatus **Visi**.

### Ringkasan

- SENTINEL for School membawa SENTINEL ke sekolah sebagai lingkungan belajar SOC bernama **SENTINEL Academy**.
- Satu server Academy per sekolah, satu pipeline Wazuh bersama, dan satu **Personal SOC Workspace** untuk setiap siswa.
- Siswa belajar dengan melakukan pekerjaan SOC di antarmuka SENTINEL yang sama: **Observe → Investigate → Analyze → Document → Understand**.
- Guru mengendalikan skenario insiden lewat GUI. **Attack Replay Engine** menghasilkan event latihan yang diproses Wazuh Academy menjadi alert sungguhan.
- **SENTINEL Protect** (pemantauan nyata) dan **SENTINEL Academy** (pendidikan) berbagi identitas, tetapi terpisah di infrastruktur, akun, kredensial, dan data.
- SENTINEL saat ini masih memakai satu akun administrator tanpa penyimpanan data sendiri. Semua kemampuan Academy masih berupa visi.

---

## 1. Gambaran Proyek

### 1.1 Apa itu SENTINEL for School

SENTINEL adalah platform pemantauan keamanan yang dibangun di atas Wazuh SIEM dan dikembangkan bersama laboratorium keamanan siber IoT Shield. SENTINEL membaca alert yang dihasilkan Wazuh, lalu menyusunnya menjadi alur kerja Security Operations Center (SOC): seberapa serius, dari mana asalnya, teknik apa yang dipakai, dan sistem mana yang terdampak.

**SENTINEL for School** adalah arah produk baru yang membawa SENTINEL ke dunia pendidikan, terutama SMK dan lingkungan pendidikan keamanan siber lainnya. Sekolah menjalankan satu lingkungan SOC terpusat, yaitu **SENTINEL Academy**. Setiap siswa masuk dengan akunnya sendiri dan bekerja di **Personal SOC Workspace** miliknya, memakai antarmuka SENTINEL yang sama dengan yang dipakai untuk pemantauan sungguhan.

SENTINEL for School bukan aplikasi baru. Ini SENTINEL yang lingkungan dan cara pakainya disesuaikan untuk belajar SOC.

### 1.2 Mengapa ada

- **Keterampilan SOC dipelajari dengan melakukan.** Membaca alert, menelusuri log, menghubungkan event, dan menulis laporan insiden paling efektif dilatih dengan alat dan alur kerja yang nyata, bukan dengan soal pilihan ganda.
- **Satu Wazuh per siswa tidak realistis.** Satu stack Wazuh lengkap sudah membutuhkan RAM berukuran gigabyte; di lab SENTINEL, indexer Wazuh saja diberi heap 2 GB. Tiga puluh instalasi terpisah berarti tiga puluh kali beban perangkat keras dan perawatan.
- **Sekolah butuh model yang ringan dikelola.** Satu server terpusat dan browser di sisi siswa lebih sesuai dengan kondisi laboratorium SMK dibanding instalasi di setiap laptop.
- **Arah yang berbeda dari platform latihan yang ada.** Platform seperti CTF dan ruang latihan bergamifikasi umumnya dikemas sebagai tantangan, soal, dan poin. SENTINEL for School mengambil arah lain: siswa memakai platform SOC yang sama dengan yang dipakai untuk pemantauan sungguhan, di server sekolahnya sendiri.
- **SENTINEL sudah dekat dengan dunia sekolah.** SENTINEL lahir sebagai inisiatif siswa SMK dan sudah memosisikan diri untuk "sekolah, laboratorium, dan tim kecil". Namun build saat ini hanya punya satu akun administrator bersama, sehingga belum bisa dipakai satu kelas secara individual.

### 1.3 Tujuan pendidikan

Setelah belajar dengan SENTINEL Academy, siswa diharapkan mampu:

1. **Mengamati** alert keamanan dan memahami severity, sumber, target, serta waktunya.
2. **Menyelidiki** bukti: baris log asli, rule Wazuh yang terpicu, teknik MITRE ATT&CK, dan linimasa (timeline) event.
3. **Menganalisis** pola: membedakan serangan, aktivitas sah, dan noise; menghubungkan beberapa alert menjadi satu insiden.
4. **Mendokumentasikan** temuan: catatan bukti, kesimpulan, dan laporan insiden yang bisa dipertanggungjawabkan.
5. **Memahami** mengapa sebuah deteksi muncul atau tidak muncul, dan respons apa yang masuk akal.

Alur ini menjadi poros seluruh produk:

**Observe → Investigate → Analyze → Document → Understand**
(Amati → Selidiki → Analisis → Dokumentasikan → Pahami)

---

## 2. Visi Produk

> **"One SENTINEL. One Shared SOC Environment. Multiple Personal Workspaces."**
>
> Satu SENTINEL. Satu lingkungan SOC bersama. Banyak workspace pribadi.

### 2.1 SOC terpusat

- Satu server SENTINEL Academy per sekolah, misalnya Mini PC atau server sekolah.
- Satu pipeline deteksi Wazuh khusus Academy. Semua event lab masuk ke sana, diproses rule yang sama, dan menghasilkan alert yang sama untuk semua pengguna.
- Guru dan siswa hanya membutuhkan browser. Tidak ada Wazuh Manager di laptop siswa.

### 2.2 Personal Student Workspace

- Setiap siswa merasa sedang mengoperasikan SENTINEL miliknya sendiri, walaupun infrastrukturnya dipakai bersama.
- Yang dibagi adalah telemetri lab. Yang dipisah adalah hasil kerja: preferensi, kueri tersimpan, kasus investigasi, catatan bukti, kesimpulan, dan riwayat.
- Rinciannya ada di Bagian 6.

### 2.3 Belajar dengan SIEM sungguhan

- Alert di Academy selalu lahir dari pemrosesan Wazuh yang sebenarnya: event di-decode, dicocokkan dengan rule, lalu dikorelasikan. Tidak ada alert yang "ditempel" langsung ke layar.
- Ini yang membedakan Academy dari **Mode Demo** SENTINEL yang sudah ada. Mode Demo menampilkan 12 alert contoh statis yang tidak pernah diproses Wazuh. Mode itu cocok untuk presentasi, tetapi bukan untuk belajar investigasi.
- Jika sebuah event tidak memicu rule, alert tidak muncul. Kondisi ini juga bahan belajar: siswa melihat batas kemampuan deteksi.

### 2.4 Gambaran konseptual

```mermaid
flowchart LR
    subgraph SEKOLAH ["Jaringan sekolah"]
        GURU["Browser guru"]
        SISWA["Browser siswa 1 sampai 30"]
    end

    subgraph ACADEMY ["SENTINEL Academy: server sekolah atau Mini PC"]
        UI["SENTINEL Academy<br/>SOC interface dan kontrol kelas"]
        WS[("Personal SOC Workspace<br/>terpisah per pengguna")]
        ARE["Attack Replay Engine"]
        WZA["Wazuh Academy<br/>decoder, rule, alert"]
        LAB["Target lab terisolasi<br/>opsional, masa depan"]
    end

    subgraph PROTECT ["SENTINEL Protect: lingkungan terpisah"]
        SRV["Server dan jaringan nyata"]
        WZP["Wazuh produksi"]
        UIP["SENTINEL Protect"]
    end

    GURU -->|kelola kelas, pilih dan jalankan skenario| UI
    SISWA -->|amati dan selidiki| UI
    UI --- WS
    UI -->|mulai, hentikan, reset| ARE
    ARE -->|event latihan terkontrol| WZA
    LAB -.->|telemetri agent| WZA
    WZA -->|alert| UI
    SRV --> WZP --> UIP
```

*Diagram konseptual. Batas komponen, lokasi fisik, dan cara komponen berkomunikasi belum diputuskan. SENTINEL Protect sengaja digambar tanpa jalur ke Academy: kedua lingkungan tidak berbagi data, akun, kredensial, maupun pipeline Wazuh.*

---

## 3. Hubungan dengan SENTINEL

### 3.1 Academy memperluas SENTINEL, bukan menggantinya

SENTINEL saat ini (build lab `2e59b5f-13`) sudah menyediakan fondasi SOC yang dibutuhkan Academy:

- Halaman **Overview**, **Security alerts**, **Penyerang**, **MITRE ATT&CK**, **Agents**, **Laporan**, dan **Pengaturan**, ditambah panel analisis **JAGAD**.
- Alur investigasi dasar: filter berlapis (skenario, severity, IP, negara, layanan, teknik, taktik), pencarian teks, detail alert dengan baris log asli dan bukti korelasi, serta tautan langsung (deep link) yang bisa dibagikan.
- Laporan 24 jam, 3 hari, dan 7 hari dalam bentuk cetak/PDF dan CSV.

SENTINEL Academy memakai fondasi ini, lalu menambahkan lapisan yang belum ada: identitas per pengguna, peran, Personal SOC Workspace, kontrol kelas, dan sumber event edukatif (Attack Replay Engine).

### 3.2 Yang harus tetap konsisten

| Aspek | Yang dipertahankan |
|---|---|
| Identitas merek | Nama SENTINEL, wordmark dan monogram "S", palet navy yang solid tanpa gradien atau efek glow |
| Bahasa desain | Sidebar dengan kelompok Pantau, Selidiki, dan Analisis; kartu, tabel, dan warna severity yang sama |
| Konsep SOC | Severity, IP sumber, target, teknik ATT&CK, agent, linimasa, laporan |
| Peran Wazuh | Wazuh tetap mesin deteksi. SENTINEL tetap lapisan tampilan dan investigasi. |
| Kejujuran data | Data contoh, data uji, dan event sintetis selalu berlabel; tidak ada status "aman" buatan; cakupan data diungkap apa adanya |
| Bahasa antarmuka | Label berbahasa Indonesia, istilah teknis tetap dalam bahasa Inggris |

Prinsip kejujuran data sudah tertanam di kode SENTINEL: banner **MODE DEMO**, banner **LINGKUNGAN UJI**, label "uji sistem" untuk event verifikasi, dan pemberitahuan saat data yang terbaca tidak mencakup seluruh rentang waktu. Academy mewarisi prinsip ini, termasuk untuk event hasil replay.

### 3.3 Yang berubah

| SENTINEL saat ini | SENTINEL Academy |
|---|---|
| Satu akun administrator yang dipakai bersama | Banyak akun individual dengan peran Administrator, Guru, dan Siswa |
| Preferensi tersimpan di browser | Preferensi dan hasil kerja tersimpan per akun |
| Tidak punya penyimpanan data sendiri | Menyimpan data workspace: kasus, catatan, kesimpulan, riwayat |
| Hanya membaca alert yang sudah ada | Guru bisa memicu skenario edukatif yang diproses Wazuh Academy |
| Satu lingkungan | Lingkungan Academy terpisah dari lingkungan Protect |

Halaman baru yang mungkin diperlukan (misalnya kasus investigasi atau manajemen kelas) mengikuti pola navigasi dan bahasa desain yang sama. Bentuk pastinya diputuskan pada fase desain.

### 3.4 Tidak membangun ulang tanpa alasan

Komponen yang sudah ada dipakai ulang lebih dulu. Daftar kandidatnya ada di Bagian 11.3. Membangun ulang hanya dilakukan bila komponen yang ada terbukti tidak cocok untuk kebutuhan multi-pengguna atau isolasi.

---

## 4. SENTINEL Protect vs SENTINEL Academy

SENTINEL akan memiliki dua lingkungan operasional dengan identitas yang sama dan tujuan yang berbeda.

### 4.1 Tujuan yang berbeda

| Aspek | SENTINEL Protect | SENTINEL Academy |
|---|---|---|
| Tujuan | Pemantauan keamanan operasional | Pendidikan SOC |
| Pengguna | Administrator dan analis keamanan berwenang | Administrator Academy, guru, siswa |
| Telemetri | Server, endpoint, dan jaringan nyata | Telemetri lab bersama dan event edukatif terkontrol |
| Insiden | Insiden nyata dengan prosedur respons nyata | Insiden simulasi atau terkontrol |
| Attack Replay Engine | Tidak pernah tersedia | Tersedia, dikendalikan guru |
| Dampak kesalahan | Bisa berdampak pada sistem nyata | Tidak boleh berdampak di luar lab |
| Data pengguna | Catatan kerja analis, bila nanti dibutuhkan | Personal SOC Workspace setiap siswa |
| Kontrol keamanan | Ketat dan operasional | Ketat pada batas isolasi; bebas bereksplorasi di dalamnya |

### 4.2 Identitas produk yang sama

- Kedua lingkungan memakai antarmuka, merek, dan alur investigasi SENTINEL yang sama. Siswa yang terbiasa dengan Academy akan langsung mengenali Protect.
- Setiap lingkungan diberi penanda visual yang jelas. SENTINEL sudah punya pola serupa: banner **LINGKUNGAN UJI** muncul di stack uji agar tangkapan layar data uji tidak tertukar dengan produksi.
- Penanda visual hanya untuk kejelasan. Penanda visual bukan mekanisme keamanan.

### 4.3 Pemisahan operasional yang wajib

Academy dan Protect pada akhirnya harus terpisah secara nyata. Sakelar di frontend tidak cukup. Sebagai perbandingan, pilihan **Mode data** (Real alerts / Demo data) di SENTINEL saat ini hanya menentukan endpoint mana yang dipanggil browser, dan keduanya bisa dibuka dengan token yang sama. Pola seperti itu tidak boleh menjadi pemisah Academy dan Protect.

| Lapisan | Kebutuhan pemisahan |
|---|---|
| Infrastruktur | Pipeline Wazuh Academy terpisah dari Wazuh produksi. Event latihan tidak pernah masuk ke Wazuh Protect. |
| Autentikasi dan otorisasi | Akun guru dan siswa tidak pernah berlaku di Protect. Penyimpanan akun terpisah. |
| Kredensial dan secret | Tidak ada secret yang dipakai bersama, misalnya kunci penandatangan token, kredensial API Wazuh, atau kunci pendaftaran agent. |
| Data | Alert Protect tidak terlihat di Academy. Data workspace Academy tidak mengalir ke Protect. |
| Jaringan | Attack Replay Engine dan target lab tidak punya jalur ke server Protect, perangkat siswa, atau jaringan produksi sekolah. |

Pemisahan ini adalah syarat, bukan tambahan. Tingkat pemisahannya (host fisik terpisah, mesin virtual, atau stack container terpisah di satu host) dan kapan setiap lapisan diterapkan masih menjadi keputusan arsitektur (Bagian 12).

---

## 5. Peran Pengguna

### 5.1 Administrator

Menjaga SENTINEL Academy tetap berjalan dan aman.

- Memasang, memperbarui, memantau kesehatan, dan mencadangkan server Academy.
- Mengelola akun guru dan pengaturan sekolah.
- Mengelola pustaka skenario dan target lab yang diizinkan.
- Administrator Protect adalah peran terpisah di lingkungan terpisah. Satu orang boleh memegang keduanya, tetapi dengan akun yang berbeda.

### 5.2 Guru

Memimpin kegiatan belajar di dalam SENTINEL, tanpa perlu terminal.

- Mengelola kelas dan siswa.
- Memilih skenario insiden dari pustaka yang disetujui.
- Memulai, menghentikan, dan me-reset sesi Attack Replay lewat GUI.
- Mengamati event dan alert yang dihasilkan, dengan antarmuka SOC yang sama dengan siswa.
- Memantau aktivitas investigasi siswa dan meninjau temuan mereka.
- Tidak perlu menjalankan perintah terminal, dan tidak perlu menyerang laptop siswa satu per satu.

### 5.3 Siswa

Bekerja sebagai analis SOC di workspace pribadi.

- Masuk dengan akun individual.
- Menjelajah alert, telemetri endpoint lab, linimasa event, dan informasi deteksi.
- Menyelidiki insiden secara mandiri dan menyimpan hasil kerjanya di workspace sendiri.
- Tidak bisa melihat atau mengubah workspace siswa lain, tidak bisa menjalankan simulasi, dan tidak punya akses ke konfigurasi Wazuh maupun ke SENTINEL Protect.

### 5.4 Ringkasan kewenangan awal

| Kemampuan | Administrator | Guru | Siswa |
|---|---|---|---|
| Melihat alert dan telemetri lab Academy | Ya | Ya | Ya |
| Mengelola workspace sendiri | Ya | Ya | Ya |
| Membaca workspace siswa | Sesuai kebijakan (belum diputuskan) | Ya, untuk kelasnya | Hanya miliknya |
| Mengubah isi workspace orang lain | Tidak | Tidak; umpan balik disimpan terpisah | Tidak |
| Mengelola kelas dan akun siswa | Ya | Ya, untuk kelasnya | Tidak |
| Memulai, menghentikan, me-reset simulasi | Ya | Ya | Tidak |
| Mengelola pustaka skenario dan target lab | Ya | Belum diputuskan | Tidak |
| Konfigurasi server, Wazuh, dan backup | Ya | Tidak | Tidak |
| Akses SENTINEL Protect | Hanya dengan akun Protect terpisah | Tidak | Tidak |

Tabel ini menggambarkan maksud produk, bukan model otorisasi final.

---

## 6. Personal SOC Workspace

Personal SOC Workspace adalah konsep inti SENTINEL Academy: semua siswa melihat dunia yang sama, tetapi setiap siswa punya meja kerjanya sendiri.

### 6.1 Komponen bersama

Semua pengguna Academy yang berwenang melihat data yang sama, dalam mode baca saja:

- Alert keamanan yang dihasilkan Wazuh Academy.
- Telemetri endpoint lab.
- Linimasa event keamanan.
- Data pemantauan SOC: ringkasan severity, sumber, teknik, dan agent.
- Hasil deteksi: rule yang terpicu, korelasi, dan teknik ATT&CK.
- Informasi infrastruktur lab yang memang disediakan untuk dipelajari.

### 6.2 Komponen individu

Setiap siswa mengelola sendiri:

| Komponen | Contoh | Kondisi di SENTINEL saat ini |
|---|---|---|
| Preferensi dashboard | Rentang waktu, interval refresh, zona waktu, tata letak | **Ada**, tetapi disimpan per browser (localStorage), bukan per akun |
| Kueri dan filter tersimpan | "Semua kegagalan SSH dari satu IP" | **Parsial**: filter hidup di URL dan bisa dibagikan, tetapi belum bisa disimpan |
| Kasus investigasi | Satu kasus untuk setiap insiden yang diselidiki | Belum ada |
| Catatan bukti | Catatan yang menunjuk ke alert atau baris log tertentu | Belum ada |
| Kesimpulan insiden | Apa yang terjadi, dampaknya, dan rekomendasinya | Belum ada; laporan otomatis (CSV/PDF) sudah ada |
| Riwayat investigasi | Alert yang dibuka, filter yang dipakai | Belum ada |
| Catatan aktivitas pribadi | Kapan bekerja, kasus apa yang disentuh | Belum ada |

### 6.3 Contoh: dua siswa, satu insiden

Guru menjalankan skenario SSH brute force yang diakhiri dengan satu login berhasil. Wazuh Academy menghasilkan rangkaian alert kegagalan login, satu alert korelasi brute force, dan satu alert login berhasil.

- **Siswa A** dan **Siswa B** melihat alert yang sama, dari IP sumber yang sama, pada waktu yang sama.
- Siswa A membuka kasus "Brute force SSH ke server lab", menandai alert korelasi sebagai bukti utama, dan menyimpulkan serangan gagal.
- Siswa B menelusuri lebih jauh, menemukan alert login berhasil beberapa menit kemudian, lalu menyimpulkan akun telah dibobol.
- Catatan, kasus, dan kesimpulan keduanya tersimpan terpisah. Siswa A tidak bisa membaca atau mengubah pekerjaan Siswa B, dan sebaliknya.
- Guru meninjau kedua kasus sesuai kewenangannya, membandingkannya dengan apa yang sebenarnya dijalankan skenario, lalu memberi umpan balik.

Perbedaan kesimpulan seperti ini justru menjadi bahan belajar. Workspace pribadi membuatnya terlihat.

### 6.4 Kemandirian siswa

- **Workspace mengikuti akun, bukan perangkat.** Siswa bisa melanjutkan pekerjaan dari komputer lab mana pun.
- **Kesimpulan adalah milik siswa.** Secara bawaan, siswa tidak melihat kesimpulan siswa lain, sehingga setiap siswa berpikir sendiri.
- **Status triase bersifat pribadi.** Di SOC sungguhan, status alert seperti "sedang ditangani" atau "false positive" dipakai bersama oleh satu tim. Di Academy, status itu harus tersimpan per workspace. Jika satu siswa menandai alert sebagai false positive, alert itu tidak berubah bagi siswa lain.
- **Telemetri tidak bisa diubah siswa.** Siswa tidak bisa menghapus, menyembunyikan, atau mengubah alert bersama.

### 6.5 Batas akses

- Batas akses ditegakkan di server (backend), bukan sekadar disembunyikan di tampilan.
- Siswa: baca-tulis workspace sendiri, baca telemetri bersama, tanpa akses ke workspace lain.
- Guru: membaca workspace siswa di kelasnya dan memberi umpan balik yang tersimpan terpisah dari tulisan siswa.
- Administrator: mengelola sistem. Akses ke isi workspace siswa hanya menurut kebijakan yang disepakati sekolah.
- Akses guru dan administrator ke workspace siswa tercatat (audit trail).
- Data siswa adalah data pribadi, sebagian besar milik anak di bawah umur. Data yang dikumpulkan dibatasi seperlunya dan disimpan di server sekolah.

### 6.6 Bukti yang tetap bisa ditelusuri

SENTINEL saat ini hanya membaca berkas alert Wazuh yang sedang aktif. Wazuh merotasi berkas itu setiap hari, dan arsip lamanya tidak dibaca SENTINEL. Akibatnya, catatan siswa yang menunjuk ke alert kemarin bisa kehilangan rujukannya. Workspace perlu cara agar bukti yang dirujuk tetap bisa dibuka selama siswa dan guru membutuhkannya. Caranya masih terbuka (Bagian 12).

---

## 7. Konsep Attack Replay Engine

### 7.1 Tujuan

- Attack Replay Engine adalah ekstensi pertama yang direncanakan untuk SENTINEL for School. Ini bukan produk utama; produk utamanya tetap SENTINEL.
- Tugasnya menghasilkan atau memutar ulang (replay) insiden keamanan edukatif yang terkontrol, supaya siswa punya kejadian nyata untuk diselidiki lewat SENTINEL.
- Contoh skenario awal: aktivitas autentikasi SSH brute force, perilaku login mencurigakan, event File Integrity Monitoring (FIM), dan insiden terkontrol lainnya.

### 7.2 Hubungan dengan Wazuh

- Attack Replay Engine tidak membuat alert sendiri. Mesin ini menghasilkan event, misalnya baris log, yang masuk ke pipeline deteksi Wazuh Academy.
- Wazuh Academy memproses event itu seperti event lain: decode, pencocokan rule, korelasi, lalu alert. SENTINEL menampilkan alert yang dihasilkan.
- Pengalaman SIEM tetap utuh: siswa melihat apa yang benar-benar dideteksi Wazuh, termasuk hal yang tidak terdeteksi.
- Prinsip SENTINEL saat ini, "SENTINEL tidak pernah menulis apa pun ke Wazuh", tetap berlaku penuh untuk Protect. Di Academy, jalur tulis ke Wazuh Academy harus sempit, terkendali, dan terpisah dari jalur baca. Apakah jalur itu milik komponen tersendiri atau bagian dari backend SENTINEL Academy masih terbuka.
- Proyek ini sudah punya preseden. Pemeriksaan stack lab (`stack-verify`) dan validasi migrasi Wazuh mengirim event uji lewat Wazuh API, lalu Wazuh memprosesnya menjadi alert sungguhan yang diberi label sintetis oleh SENTINEL. Kit deteksi IoT Shield juga menguji rule dengan memutar baris log contoh ke manager Wazuh sekali pakai. Preseden ini membuktikan konsepnya mungkin, belum membuktikan rancangan akhirnya.

### 7.3 Replay sintetis vs aktivitas langsung

| | Replay event sintetis | Aktivitas langsung di lab terisolasi |
|---|---|---|
| Apa yang terjadi | Event serangan (log) dikirim ke pipeline Wazuh Academy | Aktivitas nyata yang terkontrol terhadap target lab yang terdaftar dan punya agent Wazuh |
| Lalu lintas jaringan ke target | Tidak ada | Ada, terbatas di segmen lab terisolasi |
| Risiko | Rendah | Lebih tinggi; menuntut isolasi jaringan yang terbukti |
| Realisme | Realistis di tingkat log dan alert | Realistis penuh, dari jaringan sampai log |
| Tahap | Kemampuan awal | Jangka panjang, opsional |

Sistem harus selalu bisa membedakan event latihan, baik replay maupun aktivitas lab, dari serangan sungguhan. Apakah label itu terlihat oleh siswa di setiap alert, atau cukup tercatat di metadata sesi yang dilihat guru, masih perlu diputuskan. Label yang terlalu mencolok mengurangi realisme; label yang terlalu tersembunyi mengaburkan kejujuran data.

### 7.4 Skenario yang dikendalikan guru

- Guru hanya memilih skenario dari pustaka yang sudah disetujui. Tidak ada input target bebas, alamat IP bebas, atau perintah bebas.
- Setiap skenario kelak memuat informasi seperti: nama, tujuan pembelajaran, event yang dihasilkan, rule Wazuh yang diharapkan terpicu, teknik ATT&CK, durasi, tingkat kesulitan, cara reset, dan **ground truth** (apa yang sebenarnya terjadi) yang hanya terlihat oleh guru.
- Siklus sesi: pilih → mulai → amati → hentikan → reset.

### 7.5 Batas keamanan

Attack Replay Engine tidak boleh menjadi alat serang jarak jauh tanpa batas.

| Diizinkan | Tidak pernah diizinkan |
|---|---|
| Mengirim event latihan ke pipeline Wazuh Academy | Menyentuh server, Wazuh, atau data SENTINEL Protect |
| Aktivitas terhadap target lab terisolasi yang terdaftar (masa depan) | Menyasar laptop atau perangkat pribadi siswa |
| Menjalankan skenario dari pustaka yang disetujui | Menyasar jaringan produksi sekolah atau internet |
| Dijalankan oleh guru atau administrator | Dijalankan oleh siswa tanpa izin guru |

Kontrol yang diharapkan: daftar target yang diizinkan (allowlist), pembatasan laju, tombol berhenti untuk semua sesi, dan catatan audit (siapa menjalankan skenario apa, kapan, dan untuk kelas mana).

### 7.6 Alur investigasi edukatif

1. Guru membuka SENTINEL Academy.
2. Guru memilih skenario.
3. Guru memulai simulasi lewat GUI.
4. Attack Replay Engine menghasilkan event keamanan yang terkontrol.
5. Event masuk ke pipeline deteksi Wazuh Academy.
6. Wazuh memproses event dan membuat alert bila rule yang cocok terpicu.
7. SENTINEL menampilkan aktivitas yang terdeteksi.
8. Siswa menjelajah alert dan menyelidiki insiden secara mandiri di workspace masing-masing.

---

## 8. Pengalaman Belajar di Kelas

### 8.1 Contoh: 1 guru, 30 siswa

Satu kelas keamanan jaringan, dua jam pelajaran (sekitar 90 menit), dengan skenario **SSH brute force terhadap server lab**.

| Waktu | Guru | Siswa |
|---|---|---|
| Sebelum kelas | Memilih skenario dari pustaka dan memeriksa status SENTINEL Academy | – |
| Menit 0–10 | Menjelaskan konteks: "Hari ini kalian analis SOC yang sedang bertugas" | Masuk dengan akun masing-masing, membuka Overview, dan mengenali kondisi normal |
| Menit 10 | Memulai sesi skenario lewat GUI | – |
| Menit 10–20 | Mengamati alert yang muncul di antarmuka yang sama | Melihat lonjakan alert, mengurutkan menurut severity, dan membuka kasus baru |
| Menit 20–60 | Memantau aktivitas investigasi kelas | Menyelidiki IP sumber, target, rule, baris log asli, teknik ATT&CK, linimasa, dan apakah ada login berhasil |
| Menit 60–75 | Mulai meninjau kasus yang sudah selesai | Menulis kesimpulan dan rekomendasi respons di workspace |
| Menit 75–90 | Memimpin diskusi, membuka ground truth skenario, lalu menghentikan dan me-reset sesi | Membandingkan kesimpulan sendiri dengan ground truth |

### 8.2 Alur langkah demi langkah

```mermaid
sequenceDiagram
    autonumber
    actor Guru
    actor Siswa as 30 Siswa
    participant UI as SENTINEL Academy
    participant ARE as Attack Replay Engine
    participant WZ as Wazuh Academy

    Guru->>UI: Pilih skenario dan mulai sesi
    UI->>ARE: Jalankan skenario yang disetujui
    ARE->>WZ: Kirim event latihan terkontrol
    WZ->>WZ: Decode, cocokkan rule, korelasikan
    WZ-->>UI: Alert
    UI-->>Siswa: Alert tampil di antarmuka SOC
    Siswa->>UI: Selidiki dan simpan catatan di workspace pribadi
    Guru->>UI: Pantau aktivitas dan tinjau temuan
    Guru->>UI: Hentikan dan reset sesi
    UI->>ARE: Hentikan skenario
```

### 8.3 Apa yang benar-benar dilakukan siswa

Siswa memakai halaman SENTINEL yang sudah ada, seperti seorang analis SOC:

- **Triase** di Overview dan Security alerts: alert mana yang paling serius, kapan mulai, dan berapa banyak.
- **Pivot** dari satu alert ke IP sumber di halaman Penyerang, ke teknik di MITRE ATT&CK, dan ke host di Agents.
- **Membaca bukti mentah**: baris log asli dan baris-baris yang memicu korelasi rule.
- **Menyusun linimasa**: urutan percobaan, keberhasilan, dan dampaknya.
- **Memilah**: serangan, aktivitas sah, atau noise; true positive atau false positive.
- **Mendokumentasikan**: catatan bukti dan kesimpulan di kasus pribadi.
- **Merekomendasikan**: langkah respons dan hardening yang masuk akal.

### 8.4 Yang tidak dilakukan siswa

- Menjawab soal pilihan ganda atau mencari flag.
- Mengumpulkan poin, naik level, atau bersaing di leaderboard.
- Menyerang mesin apa pun.
- Memasang Wazuh atau alat lain di laptopnya.

### 8.5 Bantuan belajar

Bantuan seperti glosarium, pertanyaan pemandu, atau penjelasan rule bisa ditambahkan nanti. Bantuan itu harus melengkapi, bukan menggantikan, fungsi SOC yang sebenarnya. Panel JAGAD yang sudah ada (berbasis aturan, bukan model AI) bisa menjadi titik awal. Karena JAGAD merangkum risiko dan menyarankan langkah pengamanan, guru mungkin perlu bisa membatasinya selama latihan.

---

## 9. Visi Deployment

### 9.1 Server Academy terpusat

- Server sekolah atau Mini PC menjalankan ekosistem SENTINEL Academy: SENTINEL Academy (antarmuka web, API, penyimpanan workspace), Wazuh Academy, dan Attack Replay Engine.
- Wazuh dan Attack Replay Engine boleh berbagi perangkat keras bila layak. Isolasi keamanan dan batas perangkat keras dievaluasi pada fase arsitektur.
- Model awal: server hanya bisa diakses dari jaringan sekolah dan tidak dibuka ke internet. Akses dari luar sekolah adalah pertanyaan terbuka.
- Referensi yang ada: Mini PC lab SENTINEL (12 thread, RAM sekitar 14 GiB) saat ini menjalankan satu stack Wazuh single-node dan SENTINEL dalam container. Apakah perangkat sekelas ini cukup untuk Academy dengan 30 pengguna, atau untuk Academy dan Protect sekaligus, belum pernah diukur.
- Banyak sekolah punya koneksi internet terbatas. SENTINEL saat ini memakai layanan eksternal untuk GeoIP dan peta dasar (basemap), sehingga perilaku tanpa internet perlu dirancang.

### 9.2 Laptop guru

- Hanya browser untuk membuka SENTINEL Academy dan kontrol kelas.
- Tidak perlu terminal untuk kegiatan mengajar sehari-hari.

### 9.3 Laptop siswa

- Hanya browser untuk membuka Personal SOC Workspace.
- Tidak memasang Wazuh Manager.
- Laptop siswa bukan target serangan dan bukan sumber telemetri.

### 9.4 Masa depan (opsional): Replay Node lokal

- Kelak siswa bisa mengunduh dan memasang Attack Replay Node yang ringan untuk latihan mandiri.
- Ini kemampuan masa depan, bukan syarat model kelas awal.
- Batas keamanannya sama: hanya bekerja di lingkungan lokal milik siswa sendiri, tanpa menyasar perangkat atau jaringan lain.

### 9.5 Ringkasan komponen

| Komponen | Lokasi | Dipakai oleh | Status |
|---|---|---|---|
| SENTINEL Academy (web, API, workspace) | Server sekolah atau Mini PC | Administrator, guru, siswa | Visi |
| Wazuh Academy | Server sekolah atau Mini PC, atau host terpisah | Diakses lewat SENTINEL | Visi |
| Attack Replay Engine | Server sekolah atau Mini PC, dengan isolasi yang dievaluasi | Dikendalikan guru lewat SENTINEL | Visi |
| Target lab terisolasi | Segmen lab terpisah | Sumber telemetri latihan | Visi jangka panjang |
| Browser guru dan siswa | Laptop atau PC lab | Guru, siswa | Tidak perlu instalasi |
| Replay Node lokal | Laptop siswa | Siswa, untuk latihan mandiri | Visi jangka panjang |

---

## 10. Prinsip Produk dan Non-Goals

### 10.1 Produk ini harus menjadi

1. **SENTINEL, bukan aplikasi lain.** Identitas, antarmuka, dan alur investigasi SOC tetap milik SENTINEL.
2. **Satu lingkungan bersama, banyak workspace pribadi.** Telemetri dibagi, hasil kerja dipisah.
3. **Alert lahir dari Wazuh.** Semua alert di Academy melewati pipeline deteksi Wazuh yang sebenarnya.
4. **Belajar dengan bekerja.** Observe → Investigate → Analyze → Document → Understand.
5. **Terpisah di tingkat infrastruktur.** Academy dan Protect dipisah lewat infrastruktur, otorisasi, kredensial, dan data, bukan lewat tampilan.
6. **Aman sejak awal.** Replay hanya dari pustaka yang disetujui, ke target yang terdaftar dan terisolasi, dijalankan oleh peran berwenang, dan tercatat.
7. **Jujur terhadap data.** Data latihan, data uji, dan data contoh selalu bisa dibedakan dari serangan nyata.
8. **Ringan untuk sekolah.** Satu server, browser saja, dan guru tanpa terminal.
9. **Menghormati privasi siswa.** Data seperlunya, disimpan di server sekolah, dengan batas akses yang jelas.
10. **Tumbuh bertahap.** Dibangun di atas SENTINEL yang sudah ada.

### 10.2 Produk ini tidak boleh menjadi

- Tiruan TryHackMe atau Hack The Box, platform CTF, atau kumpulan ruang hacking bergamifikasi.
- Sistem poin, level, flag, atau leaderboard sebagai inti pengalaman.
- Platform kursus online konvensional atau rangkaian halaman tanya-jawab.
- Dashboard pembelajaran terpisah yang menggantikan antarmuka SENTINEL.
- Alat serang jarak jauh tanpa batas, atau alat untuk menyerang laptop siswa dan sistem produksi sekolah.
- Pengganti Wazuh. Deteksi tetap tugas Wazuh.
- Alat pengawasan siswa. Pemantauan oleh guru berfokus pada proses belajar, bukan merekam setiap gerak siswa.

Catatan: repositori ini juga memuat prototipe platform CTF (`labs/ctf-platform/`). Itu proyek terpisah, dan SENTINEL for School sengaja tidak mengambil arah tersebut.

---

## 11. Kondisi Proyek Saat Ini

Bagian ini memisahkan apa yang sudah ada dari apa yang masih visi. Semua fakta diperiksa pada 12 November 2026 dengan membaca kode dan dokumen, tanpa mengubah apa pun.

### 11.1 Sumber yang diperiksa

- Kode SENTINEL di `tools/project-sentinel/` repositori ini, branch `detection-scenarios` (commit `4b9d7c1`). Branch `main` di remote (`2e59b5f`) masih berisi dashboard satu halaman versi sebelumnya.
- Build lab yang sedang berjalan: `2e59b5f-13`. Bundle frontend yang dilayani lab cocok dengan build ini saat diperiksa.
- `tools/project-sentinel/README.md` dan `tools/project-sentinel/HANDOFF.md`.
- Dokumentasi operasional lab (deployment, operasi, backup, rollback) yang disimpan di luar repositori ini.
- Kit deteksi IoT Shield (repositori terpisah): laporan deteksi S1–S6, runbook end-to-end, dan audit.
- Dokumentasi publik di website SENTINEL, terutama halaman Pengantar dan Status pengembangan.
- Modul praktikum di `labs/` repositori ini.

### 11.2 Fakta terverifikasi

Path di kolom Bukti relatif terhadap `tools/project-sentinel/`, kecuali disebut lain.

**Produk dan antarmuka**

| Fakta | Status | Bukti |
|---|---|---|
| Frontend React 19 dan backend Node.js/Express 5 | Ada | `frontend/package.json`, `backend/package.json`, README |
| Halaman Overview, Security alerts, Penyerang, MITRE ATT&CK, Agents, Laporan, Pengaturan, dan panel JAGAD | Ada di lab; belum di repositori publik | `frontend/src/nav.js`; halaman Status di website |
| Filter berlapis, pencarian, detail alert dengan baris log asli dan bukti korelasi, deep link | Ada | `frontend/src/pages/AlertsPage.js`, `frontend/src/components/AlertsTable.js`, `frontend/src/utils/router.js` |
| Laporan 24 jam / 3 hari / 7 hari, cetak/PDF, CSV | Ada | `frontend/src/pages/Reports.js` |
| JAGAD berbasis aturan, bukan model AI | Ada | README (catatan status), `frontend/src/components/JAGAD.js` |
| Mode Demo: 12 alert contoh statis berlabel MODE DEMO, tidak diproses Wazuh | Ada | `backend/server.js` (`/api/alerts/demo`), `frontend/src/App.js` |
| Halaman Agents menampilkan aktivitas alert per agent, bukan status koneksi agent | Keterbatasan | Halaman Status di website |
| Notifikasi | Direncanakan | README |
| Respons ancaman lewat active response Wazuh | Direncanakan; tidak aktif di lab | Halaman Status di website |

**Data dan integrasi Wazuh**

| Fakta | Status | Bukti |
|---|---|---|
| Backend membaca berkas alert JSON Wazuh secara langsung, tanpa indexer dan tanpa Wazuh API | Ada | `backend/lib/alertsReader.js`, `backend/lib/alertsService.js` |
| SENTINEL tidak pernah menulis ke Wazuh; perannya lapisan tampilan | Ada (prinsip) | Halaman Pengantar di website |
| Yang ditampilkan hanya alert (level 3 ke atas, setelah filter noise), bukan seluruh log mentah | Ada | `makeRelevanceFilter` di `backend/lib/alertsService.js` |
| Hanya berkas alert yang aktif yang dibaca; arsip hasil rotasi harian tidak dibaca | Keterbatasan | `coverageOf` di `backend/lib/alertsService.js`; halaman Status di website |
| Event uji yang dikirim lewat Wazuh API diberi tanda `synthetic` dan label "uji sistem", serta tidak dihitung di ringkasan | Ada | `isSynthetic` di `backend/lib/alertsService.js`, `frontend/src/components/AlertsTable.js`, `frontend/src/App.js` |
| Banner LINGKUNGAN UJI lewat variabel lingkungan untuk stack uji | Ada | `environmentLabel` di `backend/lib/alertsService.js`, `frontend/src/App.js` |
| Label skenario lab IoT Shield (S1 SSH brute force, S3 port scan, S4 MQTT flood, S6 ICMP flood) dari rule ID, panel skenario, dan filter skenario | Ada (label) | `backend/lib/scenarios.js`, `frontend/src/components/ScenarioPanel.js` |
| Deteksi end-to-end keempat skenario | Parsial: rule terpasang dan lolos uji sandbox, belum ada bukti serangan nyata end-to-end | Laporan deteksi di kit IoT Shield |
| Filter alert per agent Wazuh | Ada | `/api/agents` di `backend/server.js`, `listAgents` di `backend/lib/alertsService.js` |

**Akun, sesi, dan penyimpanan**

| Fakta | Status | Bukti |
|---|---|---|
| Satu akun administrator dari variabel lingkungan; token JWT berlaku 1 jam; peran selalu `admin` | Ada (pengguna tunggal) | `backend/auth.js` |
| Logout hanya menghapus token di browser; token tetap sah sampai kedaluwarsa. README menyebut pencabutan di server, tetapi kode tidak melakukannya. | Fakta kode | `backend/auth.js`, `frontend/src/utils/auth.js` |
| Label peran "Analis SOC" untuk pengguna non-admin sudah ada di sidebar, tetapi backend tidak pernah menerbitkan peran itu | Parsial (hanya tampilan) | `frontend/src/components/Sidebar.js` |
| Preferensi (rentang waktu, refresh, zona waktu, mode data, cakupan agent) disimpan di localStorage browser | Ada (per browser) | `frontend/src/utils/settings.js`, `frontend/src/App.js` |
| Tidak ada database, akun majemuk, peran, manajemen kasus, catatan, atau audit per pengguna | Belum ada | Halaman Pengantar dan Status di website; tidak ada dependensi database di `backend/package.json` |

**Lingkungan lab dan deployment**

| Fakta | Status | Bukti |
|---|---|---|
| Lab berjalan di Mini PC on-premise: Wazuh 4.14.8 single-node (manager, indexer, dashboard) dan SENTINEL dalam Docker Compose, di balik reverse proxy HTTPS | Ada (lab) | Dokumentasi deployment lab |
| Backend SENTINEL membaca alert secara read-only; container diperketat (root filesystem read-only, tanpa capability tambahan) | Ada (lab) | Dokumentasi deployment lab |
| Watchdog, backup harian, dan firewall yang membatasi akses ke jaringan privat dan VPN | Ada (lab) | Dokumentasi operasi lab |
| Stack SENTINEL uji yang terpisah, dengan kredensial sendiri dan banner LINGKUNGAN UJI | Ada (pengujian) | `sentinel-test/` di kit deteksi |
| Pemasang `setup.sh` | Parsial: lolos uji di server sekali pakai, belum pernah dijalankan di produksi | Halaman Status di website |
| Audit kit deteksi (November 2026) mencatat bahwa segmentasi jaringan lab belum sepenuhnya memisahkan segmen penyerang dari server SOC | Temuan audit; perlu diverifikasi ulang | `docs/AUDIT.md` di kit deteksi |

**Konteks lain**

| Fakta | Status | Bukti |
|---|---|---|
| Website memosisikan SENTINEL untuk "sekolah, laboratorium, dan tim kecil", dan menyatakan SENTINEL tidak dibuat untuk pekerjaan SOC multi-tenant | Fakta | Konten website |
| Repositori memuat modul praktikum Wazuh (SSH brute force, FTP dan SMB anonymous, directory brute force) dan prototipe CTF yang terpisah dari SENTINEL | Fakta | `labs/blue-team/`, `labs/ctf-platform/` (relatif terhadap root repositori) |

### 11.3 Kemampuan yang berpotensi dipakai ulang

| Aset yang ada | Potensi untuk SENTINEL Academy |
|---|---|
| Antarmuka SOC (halaman, navigasi, design token, logo) | Dasar antarmuka Academy dan Protect |
| Pipeline alert (pembaca, filter noise, rollup, dedup, GeoIP, cache) | Lapisan telemetri bersama |
| Filter di URL dan deep link | Dasar kueri tersimpan dan rujukan bukti di catatan |
| Detail alert dengan baris log asli dan bukti korelasi | Sumber bukti yang bisa dilampirkan ke kasus |
| Label skenario dari rule ID | Mengenali alert milik skenario latihan |
| Penandaan event sintetis | Pola pelabelan event replay |
| Banner lingkungan | Penanda visual Academy dan Protect |
| Laporan dan ekspor CSV | Dasar laporan insiden siswa |
| JAGAD | Kandidat bantuan belajar yang bisa diatur guru |
| Pengiriman event lewat Wazuh API (terbukti di `stack-verify` dan validasi migrasi) | Kandidat mekanisme replay sintetis; perlu dievaluasi |
| Kit deteksi IoT Shield (rule, decoder, pengujian dengan manager Wazuh sekali pakai) | Pustaka rule skenario dan cara menguji skenario sebelum dipakai di kelas |
| Pola deployment container, pengerasan, watchdog, backup, dan pemasang | Dasar operasi server Academy |
| Modul praktikum di `labs/` | Sumber ide skenario |

### 11.4 Asumsi yang perlu diverifikasi

1. Mini PC sekelas lab saat ini cukup untuk Wazuh Academy, SENTINEL Academy, Attack Replay Engine, dan 30 pengguna bersamaan.
2. Backend SENTINEL sanggup melayani puluhan browser yang melakukan polling bersamaan. Polling bawaan saat ini setiap 5 detik, dan backend belum pernah diuji dengan puluhan pengguna bersamaan.
3. Event yang dikirim lewat Wazuh API cukup realistis untuk skenario. Event semacam itu tercatat dengan lokasi khusus (`API-Webhook`), bukan sebagai log dari endpoint lab, dan waktu kedatangannya memengaruhi rule korelasi berbasis frekuensi.
4. Kode antarmuka multi-halaman di branch lokal adalah basis yang tepat untuk dikembangkan. Kode itu belum digabung ke `main` dan belum dipublikasikan.
5. Isolasi jaringan lab bisa dibuktikan sebelum aktivitas langsung apa pun diizinkan.
6. Kondisi sekolah sasaran: koneksi internet, jaringan, jenis perangkat siswa, dan browser.
7. Kesiapan guru: pemahaman konsep SOC dan kebutuhan panduan guru.
8. Kebijakan sekolah dan ketentuan perlindungan data pribadi untuk akun siswa.
9. Keselarasan dengan kurikulum SMK yang relevan.

---

## 12. Pertanyaan Terbuka untuk Diskusi Arsitektur

Pertanyaan berikut sengaja belum dijawab. Jawabannya ditentukan bersama pada fase arsitektur.

**A. Produk dan cakupan**

1. Bagaimana hierarki nama: SENTINEL for School (penawaran), SENTINEL Academy (lingkungan), dan SENTINEL Protect (lingkungan)? Apakah Protect sebuah edisi, lisensi, atau mode deployment? Nama "Protect" juga bisa diartikan SENTINEL ikut memblokir serangan, padahal pemblokiran adalah tugas active response Wazuh.
2. Apakah satu sekolah bisa menjalankan Protect (untuk memantau server sekolah) dan Academy sekaligus?
3. Deployment lab IoT Shield saat ini mencampur pemantauan host SOC yang nyata dengan skenario serangan lab di satu Wazuh. Kelak bagian mana yang menjadi Protect, dan mana yang menjadi Academy?

**B. Pemisahan Protect dan Academy**

4. Tingkat isolasi minimum: host fisik terpisah, mesin virtual, atau stack container terpisah di satu host?
5. Satu basis kode dengan profil konfigurasi, atau build terpisah? Bagaimana menjamin fitur Academy (replay, akun siswa) benar-benar tidak ada di Protect, bukan sekadar disembunyikan?
6. Bolehkah data Protect dipakai di Academy, misalnya insiden lama yang dianonimkan? Siapa yang menyetujuinya?

**C. Identitas dan akses**

7. Dari mana akun berasal: akun lokal, impor daftar kelas, atau SSO sekolah (Google Workspace for Education, Microsoft 365)?
8. Seberapa rinci model otorisasi: kelas, angkatan, tahun ajaran, guru pendamping, dan akses administrator ke karya siswa?
9. Bagaimana sesi diamankan di komputer lab yang dipakai bergantian: pencabutan token, logout otomatis, dan reset kata sandi oleh guru?
10. Apakah siswa boleh membuka Wazuh dashboard (misalnya baca saja), atau hanya SENTINEL?

**D. Data workspace**

11. Teknologi penyimpanan workspace, backup, retensi per tahun ajaran, dan ekspor untuk portofolio siswa.
12. Bagaimana catatan tetap menunjuk ke alert setelah berkas alert dirotasi: salinan bukti di workspace, membaca arsip, atau membaca indexer?
13. Status triase mana yang pribadi, dan mana (bila ada) yang berlaku untuk satu kelas?
14. Data pribadi siswa minimum apa yang diperlukan, berapa lama disimpan, dan siapa yang berwenang mengaksesnya?

**E. Telemetri bersama dan kelas**

15. Bila dua kelas memakai Academy bersamaan, apakah siswa kelas A melihat skenario kelas B? Perlukah konsep sesi atau penandaan per kelas?
16. Dari mana aktivitas normal (noise) berasal agar insiden tidak terlalu mudah ditemukan: endpoint lab sungguhan, baseline yang diputar ulang, atau keduanya?
17. Seberapa jauh ke belakang siswa perlu menyelidiki: jam, hari, atau minggu?
18. Apakah siswa juga perlu menelusuri log mentah yang tidak menghasilkan alert? Jika ya, dari mana datanya?

**F. Attack Replay Engine**

19. Mekanisme injeksi: Wazuh API, input syslog, agent di target lab, atau pemutaran berkas log? Apa untung-ruginya terhadap realisme, atribusi agent, cap waktu, dan rule korelasi?
20. Format definisi skenario, siapa yang menulisnya (tim inti atau guru), dan bagaimana skenario diuji sebelum dipakai di kelas?
21. Label event replay: terlihat di setiap alert, atau hanya di metadata sesi untuk guru?
22. Apakah setiap sesi menghasilkan event yang identik, atau divariasikan (IP, waktu, akun) agar jawaban tidak bisa disalin antarsiswa atau antarkelas?
23. Apa arti "reset" bila alert Wazuh bersifat append-only: menyembunyikan per sesi, mengganti instans Wazuh Academy, atau mengosongkan workspace?
24. Kapan aktivitas langsung terhadap target lab terisolasi boleh diaktifkan, dan bukti isolasi apa yang disyaratkan?
25. Kontrol keselamatan apa yang wajib: allowlist, batas laju, tombol berhenti, audit, atau persetujuan berlapis?

**G. Pengalaman belajar dan penilaian**

26. Bagaimana guru menilai tanpa gamifikasi: rubrik, perbandingan dengan ground truth, atau ekspor nilai?
27. Apakah JAGAD aktif, dibatasi, atau diatur guru selama latihan?
28. Investigasi individual saja, atau ada juga kasus tim?
29. Bantuan belajar apa yang ditambahkan dan kapan, tanpa menggantikan investigasi?
30. Bagaimana keterkaitannya dengan capaian pembelajaran SMK, dan materi pelatihan guru apa yang dibutuhkan?

**H. Deployment dan operasi**

31. Spesifikasi perangkat keras minimum untuk 30 siswa, dan bagaimana skalanya untuk kelas yang lebih besar?
32. Bagaimana GeoIP dan peta bekerja tanpa internet? Bolehkah alamat IP dikirim ke layanan eksternal dari lingkungan sekolah?
33. Siapa yang mengoperasikan server Academy di sekolah, dan bagaimana pembaruan dipasang?
34. Apakah siswa perlu mengakses Academy dari luar sekolah, misalnya untuk tugas di rumah?
35. Untuk Replay Node lokal: apakah membawa Wazuh sendiri, apakah terhubung ke Academy pusat, dan bagaimana batas keamanannya ditegakkan?

---

## Lampiran: Istilah Penting

| Istilah | Arti singkat |
|---|---|
| SOC (Security Operations Center) | Fungsi atau tim yang memantau, menyelidiki, dan menangani insiden keamanan |
| SIEM | Sistem yang mengumpulkan log dan event, lalu memberi alert. Wazuh adalah SIEM open source. |
| Alert | Peringatan dari Wazuh ketika sebuah event cocok dengan rule |
| Decoder dan rule | Decoder mengurai baris log; rule menentukan kapan event menjadi alert |
| Agent | Program Wazuh di sebuah endpoint yang mengirim log ke Wazuh manager |
| Telemetri | Data aktivitas sistem (log dan event) yang dipantau |
| Personal SOC Workspace | Ruang kerja pribadi siswa di SENTINEL Academy |
| Replay | Memutar ulang event serangan yang sudah disiapkan ke pipeline Wazuh |
| Ground truth | Catatan tentang apa yang sebenarnya terjadi dalam skenario, sebagai pembanding hasil investigasi |
| Triase | Memilah alert mana yang perlu ditangani lebih dulu |
| False positive | Alert yang ternyata bukan serangan |

*Dokumen ini dipakai untuk menyamakan visi sebelum diskusi arsitektur. Perubahan visi dicatat dengan memperbarui dokumen ini.*
