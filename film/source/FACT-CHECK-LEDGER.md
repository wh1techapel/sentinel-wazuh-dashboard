# FACT-CHECK LEDGER — SENTINEL 90 detik (CP-01)

Diperiksa 11 November 2026. Setiap klaim di narasi dan di layar tercatat di sini bersama nilai, sumber, bukti, status, dan
tempat pemakaiannya. Waktu = detik film (VO + 0,8 s; lihat `docs/v90/audio/ALIGNMENT-REPORT.md`). Checksum SHA-256 salinan sumber yang
dibuka ada di `docs/v90/sources/SHA256SUMS`; salinannya tidak disimpan di repo. Riset film 75 detik tetap berlaku sebagai latar: `docs/research/fact-check-notes.md`.

| Status | Arti |
|---|---|
| **TERVERIFIKASI** | Nilai dan kata kunci dibaca langsung di sumber primer/resmi pada tanggal di atas |
| **TERVERIFIKASI + CATATAN** | Benar sebagai kutipan sumber, tetapi ada batasan yang harus dijaga di layar |
| **PEMBINGKAIAN** | Kalimat opini/naratif, tidak memuat angka; diperiksa agar tidak menyesatkan |

## 1. Sumber yang dibuka

| ID | Dokumen | URL | Akses 11 Nov 2026 | Bukti di dokumen |
|---|---|---|---|---|
| SRC-1 | *Lanskap Keamanan Siber Indonesia 2023*, BSSN (Direktorat Operasi Keamanan Siber, Deputi II) | <https://iasii.id/wp-content/uploads/Lanskap-Keamanan-Siber-Indonesia-2023.pdf> | **URL di brief kini mengembalikan halaman HTML situs IASII, bukan PDF.** Dibaca dari salinan Wayback Machine URL yang sama, 12 Des 2025: <http://web.archive.org/web/20251212224811/https://iasii.id/wp-content/uploads/Lanskap-Keamanan-Siber-Indonesia-2023.pdf> (PDF 107 hlm.) | Hlm. PDF 9 (Ringkasan) dan 15: "Total trafik anomali di Indonesia selama tahun 2023 adalah 403.990.813 anomali" |
| SRC-2 | Peraturan BSSN Nomor 5 Tahun 2025 tentang Peta Jalan Pelindungan IIV Sektor Administrasi Pemerintahan 2025–2029 (ditetapkan 17 Feb 2025) | <https://peraturan.bpk.go.id/Download/376071/Peraturan%20BSSN%20Nomor%205%20Tahun%202025.pdf> | Terbuka (PDF 30 hlm.) | Lampiran, hlm. PDF 9: "Merujuk pada laporan tahunan Hasil Monitoring Keamanan Siber Badan Siber dan Sandi Negara tahun 2024, bahwa terdapat 330.527.636 (…) anomali serangan siber di Indonesia selama kurun waktu tahun 2024" |
| SRC-3 | ANTARA, "BSSN catat 182 potensi serangan siber tiap detik lewat internet", Kamis 6 Agustus 2026 18.54 WIB | <https://www.antaranews.com/berita/5682957/bssn-catat-182-potensi-serangan-siber-tiap-detik-lewat-internet> | Terbuka | Kutipan Deputi Bidang Keamanan Siber dan Sandi Perekonomian BSSN Slamet Aji Pamungkas: "Data 2025, tercatat sekitar 5,16 miliar anomali trafik data internet"; "didasarkan atas analisis terhadap anomali trafik internet dalam sepanjang 2025"; anomali "belum tentu serangan siber, namun berpotensi menjadi serangan siber" |
| SRC-4 | Tribratanews Polda Jambi, "Ditreskrimsus Polda Jambi Ungkap Pembobolan Bank Jambi Rp144,82 Miliar, Tiga Tersangka Diamankan", 15 Juli 2026 | <https://tribratanews.jambi.polri.go.id/berita/ditreskrimsus-polda-jambi-ungkap-pembobolan-bank-jambi-rp14482-miliar-tiga-tersangka-diamankan> | Terbuka | "…digunakan pada 22 Februari 2026 untuk menampung dana hasil pembobolan rekening 6.609 nasabah Bank Jambi. Dana senilai Rp144,82 miliar…"; Dirreskrimsus: "Kasus ini merupakan kejahatan siber…" |
| SRC-5 | Kode SENTINEL build `2e59b5f-13` (`~/sentinel-migration/src`, branch `detection-scenarios`, commit `4b9d7c1`) | lokal | Produksi dan stack rekam sama-sama menjalankan image `2e59b5f-13` (diperiksa `docker inspect`) | `FEATURE-AUDIT.md` (masih berlaku) + §4 di bawah |

## 2. Klaim statistik dan kasus (S01–S02)

| # | Klaim | Nilai | Sumber | Status | Dipakai |
|---|---|---|---|---|---|
| F01 | BSSN mencatat **ratusan juta** anomali trafik pada 2023 dan 2024 (narasi L01) | 403.990.813 dan 330.527.636 = keduanya ratusan juta | SRC-1, SRC-2 | TERVERIFIKASI + CATATAN (istilah, lihat F03) | VO 0,90–8,30 s |
| F02 | Anomali 2023 | **403.990.813** | SRC-1 hlm. 9 & 15 | TERVERIFIKASI | S01, angka muncul 5,60 s saat "dua ribu dua puluh tiga"; kredit "Sumber: BSSN — Lanskap Keamanan Siber Indonesia 2023" |
| F03 | Anomali 2024 | **330.527.636** | SRC-2 Lampiran hlm. 9 | TERVERIFIKASI + CATATAN: sumber menyebut "anomali **serangan siber**", narasi menyebut "anomali trafik". Di layar dipakai label netral "anomali tercatat" untuk 2023 dan 2024; kredit menyebut asal angka | S01, 7,14 s saat "dua ribu dua puluh empat"; kredit "Sumber: Peraturan BSSN No. 5/2025 — laporan Hasil Monitoring Keamanan Siber 2024" |
| F04 | Sepanjang 2025, terpantau **sekitar 5,16 miliar** anomali | ±5,16 miliar | SRC-3 | TERVERIFIKASI + CATATAN: angka adalah kutipan pejabat, bukan laporan tertulis. Sumber lain (riset 75 detik) menyebut Jan–Nov 2025 atau 5,5 miliar setahun. Narasi dan layar memakai "sekitar", sesuai SRC-3 | S01, hitungan naik 0,00 → 5,16 selama "jumlah yang terpantau mencapai sekitar", mendarat 13,86 s saat "enam belas"; "miliar" 14,24 s; kredit "Sumber: BSSN, dikutip ANTARA · 6 Agustus 2026" |
| F05 | Tidak semuanya serangan siber | "belum tentu serangan siber, namun berpotensi" | SRC-3 | TERVERIFIKASI | S01 callout 15,94–18,5 s: "Anomali trafik belum tentu serangan siber. — BSSN, dikutip ANTARA" |
| F06 | Angka antarperiode **tidak** disajikan sebagai tren | — | Metode SRC-1/2/3 tidak dijelaskan setara; lonjakan >12× kemungkinan mencerminkan perbedaan cakupan/metode, tidak bisa diverifikasi | Aturan desain | S01: tanpa grafik/panah/batang; 2023–2024 keluar layar sebelum 2025 tampil; catatan kaki "Angka tiap tahun berasal dari publikasi berbeda; metode pencatatannya dapat berbeda, sehingga tidak dimaksudkan sebagai tren." |
| F07 | "dampak kejahatan siber bisa sangat nyata" (L04) | — | SRC-4 memakai istilah "kejahatan siber" | PEMBINGKAIAN, didukung SRC-4 | S02 kicker "KEJAHATAN SIBER" 19,56 s |
| F08 | Kejadian Bank Jambi | **22 Februari 2026** | SRC-4 | TERVERIFIKASI | S02 kicker "22 FEBRUARI 2026 · JAMBI" 22,18 s |
| F09 | Jumlah nasabah | **6.609** nasabah (rekening dibobol) | SRC-4 | TERVERIFIKASI | S02 judul "Pembobolan rekening 6.609 nasabah Bank Jambi"; grid tepat 6.609 kotak ("1 kotak = 1 nasabah") |
| F10 | Nilai pembobolan | **Rp144,82 miliar** | SRC-4 | TERVERIFIKASI | S02 angka hero 18,72 s; label "kerugian, menurut Polda Jambi"; kredit "Sumber: Ditreskrimsus Polda Jambi · Tribratanews Polda Jambi, 15 Juli 2026" |
| F11 | Kasus sebagai "pengingat" (L05) | — | — | PEMBINGKAIAN | S02, dengan disclaimer "Ilustrasi editorial dari sumber publik · SENTINEL tidak terkait dengan kasus ini" |

**Sengaja tidak dipakai:** 182 potensi serangan/detik (tidak cocok dengan 5,16 miliar/tahun), tersangka dan WNA Bulgaria,
cara peretasan, aset kripto, nama pejabat di layar, logo bank/media, tangkapan layar berita, footage TV.

## 3. Aturan fakta dari brief → penerapan

| Aturan | Penerapan |
|---|---|
| 1. Anomali ≠ serangan terkonfirmasi | Label layar selalu "anomali …"; callout F05 tepat saat narasi L03 |
| 2. 5,16 miliar bukan serangan berhasil | Tidak ada kata "serangan berhasil/sukses" di mana pun |
| 3. Tidak menyatakan semua menargetkan perbankan | S01 tidak menyebut sektor; S02 diberi kicker "KEJAHATAN SIBER", bukan "serangan ke perbankan" |
| 4. Tidak menyajikan tren antarperiode | F06 |
| 5. SENTINEL tidak mencegah kasus Bank Jambi | Disclaimer S02; transisi S02→S03 adalah dorong-tembus ke ilustrasi aktivitas umum, bukan "solusi kasus" |
| 6. Tanpa headline palsu / logo media | Judul S02 ditulis ulang dengan kata sendiri dari fakta SRC-4, tanpa nama/logo media; kredit menyebut sumber |
| 7. Data demonstrasi diberi keterangan | UI: "Tampilan SENTINEL — Data Demonstrasi"; S03: "Ilustrasi aktivitas jaringan"; kilau peta S01: "ILUSTRASI" |

## 4. Klaim produk (narasi L08–L14) → bukti di build 2e59b5f-13

| # | Narasi | Bukti di kode/UI | Status | Adegan |
|---|---|---|---|---|
| P01 | "Dashboard pemantauan keamanan yang membantu menyajikan informasi dalam satu tampilan yang lebih jelas" | SENTINEL membaca alert Wazuh dan menyajikannya (FEATURE-AUDIT §0) | VERIFIED (klaim penyajian) | S04 |
| P02 | "Setelah masuk, halaman Overview menampilkan ringkasan aktivitas…" | Login bcrypt + JWT; Overview KPI (total/critical/high/medium/IP/negara), peta Threat Monitor, IP/negara teratas, aktivitas terbaru | VERIFIED | S05 |
| P03 | "…dan kondisi sistem" | Topbar: pil `LIVE`/`OFFLINE` "Status koneksi ke backend" + "diperbarui …" (`Topbar.js:60–73`); Sidebar `SystemStatus`: "Backend online", "Event terakhir …" (`Sidebar.js:134–168`) | VERIFIED | S05 (kamera ke pil LIVE/status) |
| P04 | "Dari sini, Anda dapat menentukan bagian mana yang perlu diperiksa lebih lanjut" | Item Overview dapat diklik menuju halaman terkait | VERIFIED | S05→S06 (klik IP) |
| P05 | "SENTINEL membantu menelusuri catatan yang tersedia, memeriksa detailnya, dan memahami konteks" | Halaman Penyerang: pengelompokan per IP, grafik aktivitas, event terbaru (waktu, service, MITRE, agent tujuan); Log Detail | VERIFIED. **Batas:** tidak ada korelasi/rekonstruksi serangan otomatis | S06 |
| P06 | "Melalui Security Alerts, peringatan dan informasi pendukung ditampilkan lebih terstruktur … lebih terarah" | Tabel alert, filter (IP, severity, dll.), pencarian dengan saran, Log Detail (rule, MITRE, bukti korelasi Wazuh) | VERIFIED | S07 |
| P07 | "JAGAD AI melengkapi pemantauan dengan gambaran kondisi berdasarkan pemeriksaan terprogram" | `risk.js`: "Skor dihitung dengan aturan terprogram, bukan model AI"; **tampil di take 9** sebagai jawaban Risk Score: "Risk Score 73/100, level CRITICAL. Dalam 60 menit terakhir tercatat 4 critical, 0 high, dan 33 medium dari 1 IP sumber. Skor dihitung dengan aturan terprogram, bukan model AI: …" (dari data demonstrasi) | VERIFIED sebagai **berbasis aturan**; tidak boleh disebut AI generatif | S08 (74,9–78,2 s) |
| P08 | "…untuk membantu Anda menentukan langkah analisis berikutnya" | Chip "◆ Saran" (perintah `rekomendasi`) → kartu REKOMENDASI (templat bersyarat dari pola alert) | VERIFIED. **Catatan:** kalimat pengantar aplikasi "…bukan template generik" berada di atas kartu; kamera membingkai mulai dari kartu sehingga kalimat itu tidak tampil terpotong di tepi | S08 (79,0–81,8 s) |
| P09 | "Karena keamanan seharusnya lebih mudah dipahami…" / tagline | — | PEMBINGKAIAN | S09 |

**Catatan UI take 9:** Log Detail build -13 menampilkan label skenario lab "S1 SSH Brute Force" (tanpa nama IoT Shield). Label itu
bagian UI asli; kamera membingkai field Waktu/Source IP/Agent/Rule/MITRE, tidak menyorot label tersebut. Pencarian "brute" di
Security alerts menghasilkan 4 dari 132 alert (4 critical) — angka dihitung aplikasi dari data demonstrasi.

**Tidak diklaim:** SENTINEL mendeteksi (Wazuh yang mendeteksi), memblokir/merespons otomatis, status online perangkat,
AI generatif/prediksi, pelacakan geografis pelaku, keterlibatan dalam kasus BSSN/Bank Jambi.

## 5. Perbedaan audio vs naskah

Whisper large-v3 dan forced alignment MMS: **tidak ada perbedaan kata** (`ALIGNMENT-REPORT.md`). Varian ejaan transkripsi
"cyber"→"siber" dan "Jagat"→"JAGAD" adalah cara Whisper mengeja ucapan aksen narator, bukan perbedaan isi; subtitle memakai
ejaan naskah. Bilangan diucapkan dalam bahasa Indonesia dengan aksen penutur (skor CTC rendah di bagian angka; batas waktunya
konsisten di semua hipotesis yang diuji, lihat laporan).
