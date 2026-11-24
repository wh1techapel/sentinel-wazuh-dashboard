# FEATURE AUDIT — SENTINEL build 2e59b5f-13

CP-02B, 11 November 2026. Sumber: `~/sentinel-migration/src/tools/project-sentinel`, branch `detection-scenarios`,
commit `4b9d7c1`, yang sama dengan image produksi `2e59b5f-13`. Path di bawah relatif ke folder itu.

| Status | Arti |
|---|---|
| **VERIFIED** | Ada di kode dan bisa diperagakan dengan klik nyata. Dikonfirmasi ulang saat rekaman CP-07 |
| **PARTIAL** | Ada sebagian. Hanya bagian yang ada yang boleh tampil dan disebut |
| **UNAVAILABLE** | Tidak ada. Tidak boleh tampil, disiratkan, atau disebut |

Prinsip dasar: **deteksi dilakukan Wazuh.** SENTINEL membaca alert Wazuh (`alerts.json`, mount baca-saja), lalu
meringkas, mengelompokkan, dan menyajikannya.

## 1. Ringkasan

| Kemampuan | Status | Dipakai di iklan |
|---|---|---|
| Login | VERIFIED | Ya, adegan 04 |
| Overview | VERIFIED | Ya, adegan 05 |
| Agents | PARTIAL | Tidak (lihat §2.3) |
| Pencarian aktivitas | VERIFIED | Ya, adegan 06 (sekilas) |
| Filter | VERIFIED | Ya, adegan 06–07 (filter IP ikut dari klik) |
| Waktu kejadian | VERIFIED | Ya, adegan 06–07 |
| Informasi perangkat / sumber | VERIFIED | Ya, adegan 06–07 |
| IP address | VERIFIED | Ya, adegan 06–07 |
| Detail event | VERIFIED | Ya, adegan 07 |
| Hubungan antarevent | PARTIAL | Hanya "bukti korelasi" Wazuh dan pengelompokan per IP |
| Security alerts | VERIFIED | Ya, adegan 07 |
| JAGAD AI | VERIFIED sebagai analisis **berbasis aturan** | Ya, adegan 08, tanpa klaim AI generatif |

## 2. Rincian

### 2.1 Login — VERIFIED
- Formulir username dan password yang diperiksa backend dengan bcrypt, lalu sesi JWT (`backend/auth.js:58`).
- Koreografi intro: perisai tersusun, wordmark "ditulis", tagline *Secure Operations Center*, wordmark terbang ke
  kartu login (FLIP), field muncul bergantian (`frontend/src/components/Login.js:16-33, 70-86, 154`).
- Setelah berhasil: "Akses diberikan · Membuka dashboard…" (`Login.js:212`), lalu dashboard.
- Di iklan: kata sandi tampil sebagai titik. Akun rekam bernama `demo` dan hanya ada di stack sekali pakai.

### 2.2 Overview — VERIFIED
`frontend/src/pages/Overview.js`
- KPI: total alert, critical, high, medium, IP sumber, negara.
- Peta *Threat Monitor* dengan garis dari lokasi IP sumber ke server.
- Negara asal teratas, IP penyerang teratas, aktivitas terbaru. Setiap item bisa diklik menuju halaman terkait.
- Catatan kejujuran data (`DataNotice.js`): cakupan data, alert berulang yang diringkas, event uji.
- **Masalah: panel "Skenario deteksi IoT Shield"** (`ScenarioPanel.js:22`, dipasang di `Overview.js:29`) selalu tampil
  di antara KPI dan peta. Lihat §4.

### 2.3 Agents — PARTIAL
`frontend/src/pages/Agents.js`
- Ada: daftar agent dari Wazuh, jumlah alert per agent, grafik aktivitas per agent, "event terakhir".
- Tidak ada: status koneksi. Halaman itu sendiri menulis *"SENTINEL membaca daftar agent dari Wazuh, tetapi tidak
  menerima status koneksinya"* (`Agents.js:89`).
- Di mode Demo bawaan, halaman ini kosong (`Agents.js:61`).
- **Keputusan:** tidak masuk alur utama. Alur pelacakan memakai halaman Penyerang dan Security alerts, yang memang
  menampilkan perangkat tujuan (agent) per event.

### 2.4 Pelacakan aktivitas

| Kemampuan | Status | Bukti | Yang terlihat di layar |
|---|---|---|---|
| Pencarian | VERIFIED | `AlertsTable.js:292` (kotak cari + saran dari data), `Attackers.js` (cari IP/kota/negara) | Kotak "Cari serangan, IP, negara, service…", saran berkategori, sorotan kata |
| Filter | VERIFIED | `AlertsPage.js:14` (skenario, severity, IP, negara, service, teknik, taktik) | Pil filter di URL, mis. "IP: 203.0.113.24" setelah klik dari halaman lain |
| Waktu kejadian | VERIFIED | Kolom *Time*, field *Waktu* (`AlertsTable.js:507`), *Pertama/Terakhir* dan grafik *Aktivitas* per IP (`Attackers.js:62`) | Stempel waktu WIB, grafik batang per rentang waktu |
| Perangkat / sumber | VERIFIED | Field *Agent* (`AlertsTable.js:517`), *Sumber log*, *Target (agent)* (`Attackers.js:92`) | Nama agent pelapor, lokasi log |
| IP address | VERIFIED | Kolom *Source IP*, field *Source IP:port*, tag "lokal"/"Internal" | IP sumber. Data demo memakai alamat dokumentasi RFC 5737 |
| Detail event | VERIFIED | Panel *Log Detail* (`AlertsTable.js:469-560`) | Rule ID, level, MITRE, taktik, deskripsi, *Full log* |
| Hubungan antarevent | **PARTIAL** | `backend/lib/alertsService.js:105-116`, `AlertsTable.js:552` | Lihat di bawah |

**Hubungan antarevent, apa adanya:**
- SENTINEL **tidak** mengorelasikan event sendiri, tidak membuat rantai serangan, dan tidak merekonstruksi sesi.
- Untuk aturan korelasi Wazuh (mis. 5712/5763 brute force), SENTINEL menampilkan **bukti korelasi** yang ditulis
  Wazuh (`previous_output`): "Bukti korelasi: N baris log (ambang 8 kejadian)", plus "Alasan deteksi" untuk aturan
  yang dikenal.
- Halaman **Penyerang** mengelompokkan semua event per IP sumber: jumlah, level tertinggi, pertama/terakhir,
  grafik aktivitas, service, teknik MITRE, agent tujuan, dan event terbaru. Ini pengelompokan, bukan analisis sebab-akibat.
- Kalimat yang aman: "menelusuri catatan yang tersedia, termasuk waktu kejadian dan detail terkait". Kalimat yang
  **tidak boleh**: "melacak pelaku", "merekonstruksi serangan", "menghubungkan semua kejadian secara otomatis".

### 2.5 Security alerts — VERIFIED
`frontend/src/pages/AlertsPage.js`, `frontend/src/components/AlertsTable.js`
- Tabel: waktu, IP, kota, negara, service, deskripsi aturan, level (warna severity), MITRE. Bisa diurutkan.
- Klik baris membuka *Log Detail*. Tombol *Selidiki IP* (ke Penyerang) dan *Analisis JAGAD* (`AlertsTable.js:475-478`).
- Ringkasan KPI di atas tabel menghitung event nyata saja (event uji diberi label "uji sistem").

### 2.6 JAGAD AI — VERIFIED sebagai analisis berbasis aturan
`frontend/src/components/JAGAD.js`, `frontend/src/utils/risk.js`
- Ada: layar intro "Mulai Analisis", panel percakapan, chip topik (Risk Score, Distribusi Serangan, Top Negara,
  MITRE, Threat Brief, Rekomendasi, Timeline, Severity), dan input teks yang dicocokkan dengan kata kunci.
- Semua jawaban adalah **teks templat yang diisi angka dari alert yang dimuat**. Risk Score memakai rumus tetap:
  critical/high/medium dalam 60 menit, jumlah IP sumber, dan critical lama. Aplikasi sendiri menulis *"Skor dihitung
  dengan aturan terprogram, bukan model AI"* (`risk.js:1, 55`) dan *"analisis berbasis aturan"* (`JAGAD.js:675`).
- Animasi "sedang berpikir" adalah jeda tetap 0,6–1 detik (`JAGAD.js:634`). Ini efek tampilan, bukan proses analisis.
- **UNAVAILABLE:** AI generatif, model bahasa, prediksi, respons/blokir otomatis, intelijen ancaman dari internet
  (`JAGAD.js:393`: "Aku tidak terhubung ke internet").
- **Hati-hati dengan teks UI sendiri:** deskripsi chip "Ringkasan analisis ancaman AI" (`JAGAD.js:574`) dan perkenalan
  JAGAD ("memproses security event secara real-time", "rekomendasi … dipersonalisasi"). Iklan tidak mengulang klaim
  itu. Yang ditampilkan: Risk Score beserta dasar perhitungannya.
- Bug lama skor 100/100 sudah diperbaiki di build -12 (commit `3010722`). Iklan hanya memakai build -13.

### 2.7 Fitur lain (tidak di alur utama)
Penyerang (dipakai untuk pelacakan), MITRE ATT&CK, Laporan (CSV dan cetak), Pengaturan, pemilih sumber data
(Real/Demo), tautan ke Wazuh dashboard, tautan eksternal AbuseIPDB.

## 3. Yang tidak dilakukan SENTINEL (UNAVAILABLE)

| Klaim | Kenyataan |
|---|---|
| SENTINEL mendeteksi serangan | Wazuh yang mendeteksi; SENTINEL menyajikan |
| Memblokir / respons otomatis | Tidak ada. Active Response Wazuh juga tidak aktif |
| Status online/offline perangkat | Tidak ada (`Agents.js:89`) |
| AI generatif / prediksi | Tidak ada; JAGAD berbasis aturan |
| Pemetaan serangan nyata di Indonesia | Tidak ada. Peta pembuka iklan adalah ilustrasi |
| Terlibat dalam kasus BSI atau Bank Jambi | Tidak ada hubungan apa pun |

## 4. Hal yang perlu arahan pemilik

1. **[DIPUTUSKAN 11 Nov 2026: disembunyikan saat rekaman]** Pemilik memilih menyembunyikan panel ini. Take 8 merekam
   Overview dengan satu aturan CSS `.scn-panel{display:none}` di stack rekam (`capture/record.py`); tidak ada elemen lain
   yang diubah atau ditambahkan. **Panel "Skenario deteksi IoT Shield" di Overview.** Panel ini bagian dari UI asli build -13 dan tidak bisa
   disembunyikan tanpa mengubah aplikasi. Usulan: rekaman Overview dibingkai pada KPI dan peta. Panel hanya
   lewat saat halaman digulir, tidak pernah difokuskan, dan tidak disebut narasi. Alternatifnya, panel itu dihapus
   dari build demo, tetapi itu berarti mengubah aplikasi, yang dilarang brief kecuali pemilik memutuskan.
2. **Teks "Alasan deteksi" pada alert brute force** menyebut sumber log lab ("journald Raspberry Pi atau auth.log Mini
   PC"), karena aturan bawaan 5712/5763 dipetakan ke skenario S1. Usulan: kamera fokus pada field utama Log Detail
   (Waktu, Source IP, Agent, Rule, MITRE) dan bukti korelasi. Kalimat itu tidak disorot.

Kedua hal ini tidak menghentikan produksi. Fitur penting yang diminta brief semuanya ada, dengan catatan PARTIAL
pada hubungan antarevent.

## 5. Data rekaman

- Stack sekali pakai dengan image produksi `2e59b5f-13`, backend di jaringan internal tanpa jalur keluar, dan
  `alerts.json` **data demonstrasi**.
- Data demo memakai format Wazuh asli dan ID aturan yang benar-benar dihasilkan lab (sshd 5710/5760/5712/5763/5715,
  sudo 5402, FIM 550, dpkg 2902, systemd 40704). IP sumber memakai alamat dokumentasi RFC 5737 dengan lokasi tetap,
  tanpa data pribadi.
- Satu rangkaian brute force SSH dari satu IP dibuat dalam satu jam terakhir agar alur pelacakan punya cerita. Bentuknya
  sama dengan yang ditulis Wazuh pada serangan sungguhan, termasuk `previous_output`.
- Label **"Tampilan SENTINEL — Data Demonstrasi"** tampil selama UI terlihat di layar.
- Angka di layar dihitung oleh aplikasi dari data itu, tidak diketik atau diubah.
