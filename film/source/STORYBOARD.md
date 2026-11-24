# STORYBOARD — SENTINEL 90 detik, audio-first (CP-03)

Revisi 11 November 2026. Menggantikan storyboard 75 detik (arsip: `docs/archive-75s/STORYBOARD.md`).
**Sumber kebenaran timing = VO ElevenLabs asli** ("Roger", 89,809 s, tidak diubah) yang di-*forced-align*
(`src/v90/vo-alignment.json`, laporan `docs/v90/audio/ALIGNMENT-REPORT.md`). Waktu di bawah = **detik film** =
waktu VO + 0,80 s (jeda pembuka). Frame = detik × 60 (master 60 fps). Kode membaca waktu kata langsung dari alignment,
jadi setiap isyarat visual menempel pada kata yang diucapkan, bukan pada angka yang diketik tangan.

**Konsep: FROM NOISE TO CLARITY.** Banyaknya aktivitas siber → dampaknya nyata → sulit memeriksa catatan satu per satu →
SENTINEL → pemantauan lebih jelas lewat UI asli → tagline. Tanpa manusia, karakter, siluet, maskot, atau ruang kerja
di frame mana pun; kursor adalah satu-satunya jejak pengguna.

## Peta adegan

| # | Film (s) | Frame 60 fps | Adegan | Narasi | Masuk | Keluar | Status |
|---|---|---|---|---|---|---|---|
| S01 | 0,00–18,72 | 0–1123 | Data keamanan siber Indonesia | L01–L03 | fade dari hitam | match cut "miliar" | **Draft final (preview)** |
| S02 | 18,45–26,62 | 1107–1597 | Dampak nyata: Bank Jambi | L04–L05 | match cut "miliar" | dorong-tembus | **Draft final (preview)** |
| S03 | 24,77–35,21 | 1486–2113 | Masalahnya: aktivitas tanpa henti | L06 | dorong-tembus | garis seleksi → garis cahaya | **Draft final (preview)** |
| S04 | 35,21–39,60 | 2113–2376 | SENTINEL reveal | L07, L08 (awal) | garis cahaya | sapuan cahaya → login | **Draft final (preview)** |
| S05 | 38,92–53,86 | 2335–3232 | Login + Overview | L08 (ekor), L09, L10 | sapuan cahaya | klik IP | **Final (take 9, 60 fps)** |
| S06 | 53,86–63,44 | 3232–3806 | Penelusuran aktivitas | L11 | klik IP | klik *Lihat semua alert* | **Final (take 9)** |
| S07 | 63,44–72,66 | 3806–4359 | Security Alerts | L12 | klik *Lihat semua alert* | dorong ke tombol *Analisis JAGAD* | **Final (take 9)** |
| S08 | 72,66–81,85 | 4359–4911 | JAGAD AI | L13 | potongan tersembunyi di puncak dorongan | mundur ke jendela highlight | **Final (take 9)** |
| S09 | 81,85–92,00 | 4911–5520 | Penutup merek | L14–L16 | jendela UI hidup | — | **Final (`S9Closing.tsx`)** |

Durasi total **92,00 s** (5.520 frame): VO 89,809 s + jeda pembuka 0,80 s + ekor 1,39 s setelah kata terakhir ("Noise."
selesai 90,35 s). Tidak ada kata yang terpotong.

---

## S01 — Data keamanan siber Indonesia (0,00–18,72)

| Film (s) | Narasi (waktu kata nyata) | Visual | Kamera | Suara (rencana CP-08) |
|---|---|---|---|---|
| 0,00–0,90 | — | Fade dari hitam ke bidang navy bergrid titik. Titik-titik mulai berkumpul | Dorongan editorial sangat pelan mulai (berlangsung sampai 26,7 s, total 4,5%) | Pad atmosferik masuk, satu nada bass rendah |
| 0,90–2,18 | "Di Indonesia," (0,90) | Siluet Indonesia **matriks titik** (Natural Earth) terakit barat → timur; kicker `INDONESIA` diketik saat "Indonesia" (1,06) | — | Kilau tipis tiap kelompok pulau |
| 2,18–3,52 | "BSSN mencatat" (2,18) | Kicker bertambah `· DATA BSSN`; satu garis pindai vertikal menyapu peta barat → timur | — | Sapuan halus (whoosh sangat pelan) |
| 3,52–5,60 | "ratusan juta anomali trafik pada" | Judul `Anomali trafik yang tercatat` (4,39). Titik peta berkilau jarang (cyan) — **berlabel ILUSTRASI**. Peta mundur ke kanan dan meredup | — | Tekstur granular naik |
| 5,60–7,14 | "dua ribu dua puluh tiga" (5,60) | Tahun `2023` diketik, angka menghitung naik ke **403.990.813** (mendarat ±7,0 s), label `anomali tercatat`, kredit `Sumber: BSSN — Lanskap Keamanan Siber Indonesia 2023` | — | Ketikan halus + detak penghitung |
| 7,14–8,90 | "dan dua ribu dua puluh empat" (7,14) | `2024` di bawahnya: **330.527.636**, kredit `Peraturan BSSN No. 5/2025 — laporan Hasil Monitoring Keamanan Siber 2024`. Tanpa panah/garis yang menghubungkan kedua angka | — | Sama |
| 8,90–9,85 | "Sepanjang dua ribu dua puluh lima," (8,90; 9,40) | **Tilt** buku besar ke bawah: 2023/2024 keluar ke atas (memudar di bawah kepala halaman), peta hilang. `2025` diketik saat "dua ribu dua puluh lima" | Tilt 940 px, 1,07 s, *smoothstep* | Whoosh terkendali |
| 9,85–13,86 | "jumlah yang terpantau mencapai sekitar lima koma enam belas" | Garis ukur memanjang ke kiri; angka **menghitung naik 0,00 → 5,16** (redup), `sekitar` muncul tepat saat "sekitar" (12,48), angka **mendarat 5,16 dan terang** saat "enam belas" (13,86) | — | Riser tipis yang berhenti tepat di pendaratan |
| 14,24–15,94 | "miliar anomali." (14,24; 14,76) | `miliar` naik dari mask; `anomali terpantau`; kredit `Sumber: BSSN, dikutip ANTARA · 6 Agustus 2026`; catatan kaki "tidak dimaksudkan sebagai tren" | — | Impact sangat ringan di "miliar" |
| 15,94–18,38 | "Tidak semuanya merupakan serangan siber." | Callout editorial kanan: **"Anomali trafik / belum tentu / serangan siber."** per frasa (15,94 · 16,72 · 17,22) + `— BSSN, dikutip ANTARA`. Angka meredup 38% | — | Musik turun sesaat (ruang untuk kalimat penting) |

Akurasi: `FACT-CHECK-LEDGER.md` F01–F06. Tidak ada grafik tren; setiap angka membawa sumbernya sendiri.

## S02 — Dampak nyata: Bank Jambi (18,45–26,62)

| Film (s) | Narasi | Visual | Kamera / transisi | Suara |
|---|---|---|---|---|
| 18,38–18,72 | "Namun," (18,50) | **Match cut "miliar"**: konteks 2025 keluar ke kiri; `5,16` bergulir ke atas keluar; `miliar` tetap di tempat | Kamera editorial kontinu (sama untuk kedua adegan) | Satu *tick* mekanis |
| 18,72–19,56 | "dampak" (19,20) | `Rp144,82` (coral = data kerugian) naik masuk; label `kerugian, menurut Polda Jambi`. Grid satuan muncul baris demi baris | — | Bass turun |
| 19,56–21,62 | "kejahatan siber bisa sangat nyata." | Kicker `KEJAHATAN SIBER` diketik (19,56). **Grid tepat 6.609 kotak** berubah coral acak (1 kotak = 1 nasabah) | — | Butiran digital mengikuti pengisian |
| 22,18–24,88 | "Kasus pembobolan Bank Jambi" (22,18; 23,08) | Kicker berputar split-flap → `22 FEBRUARI 2026 · JAMBI`; judul `Pembobolan rekening 6.609 nasabah` lalu `Bank Jambi` + garis bawah tepat di "Bank Jambi" | — | Ketikan |
| 24,58–25,42 | "menjadi salah satu pengingatnya." | Kredit `Sumber: Ditreskrimsus Polda Jambi · Tribratanews Polda Jambi, 15 Juli 2026`; disclaimer `Ilustrasi editorial dari sumber publik · SENTINEL tidak terkait dengan kasus ini` | — | — |
| 25,37–26,62 | (jeda) | **Dorong-tembus**: kamera maju menembus grid (bidang kartu D=1 melewati kamera), latar memudar, bidang aliran aktivitas (D=3) di belakangnya menjadi tajam | Parallax lensa: kartu 1 → 14×, aliran 1 → 1,45× | Whoosh dalam + transisi musik |

## S03 — Masalahnya (24,77–35,21)

| Film (s) | Narasi | Visual | Kamera | Suara |
|---|---|---|---|---|
| 26,12–28,72 | "Ketika aktivitas jaringan terus berjalan," | Tiga kolom catatan mentah (syslog/Wazuh, IP dokumentasi RFC 5737) bergulir padat, kecepatan berbeda per kolom. Label `Ilustrasi aktivitas jaringan` | Hanyut ke kolom tengah, s 1,45 → 1,52 | Ritme elektronik masuk |
| 28,72–31,41 | "bagaimana kita bisa menemukan hal yang mencurigakan dengan lebih cepat," | Kolom tengah melambat dan berhenti; 8 baris *Failed password for root from 203.0.113.24* ditandai coral satu per satu tepat saat "mencurigakan" (30,54) | Dorong ke kolom tengah, s → 1,98 | Ping lembut per penanda |
| 32,46–34,24 | "tanpa memeriksa catatan satu per satu?" | Informasi lain **menjauh dengan tenang** (pudar, blur, kolom tepi bergeser keluar); 8 catatan merapat; satu catatan menjadi fokus | Dorong ke catatan, s → 2,72 | Musik menipis |
| 34,24–35,21 | (akhir kalimat) | Garis seleksi tumbuh di bawah catatan → menjadi **garis cahaya selebar layar**; teks memudar, panggung menjadi navy terdalam | Kamera berhenti | Hening singkat |

## S04 — SENTINEL reveal (35,21–39,60)

| Film (s) | Narasi | Visual | Kamera | Suara |
|---|---|---|---|---|
| 35,21–36,00 | "Perkenalkan," (35,30) | Garis cahaya bernapas dan menyempit pelan (1920 → 1590 px) | Statis | Swell lembut |
| 36,00–36,92 | "SENTINEL." (36,42) | Garis menyempit ke lebar logo; **wordmark resmi** membuka vertikal dari garis tepat saat "SENTINEL" | — | Impact merek terkendali |
| 36,92–38,90 | "Dashboard pemantauan keamanan" (37,40) | Wordmark ditahan dengan napas 0,95 → 1,00; kilau tipis hanya di piksel logo; deskriptor `DASHBOARD PEMANTAUAN KEAMANAN` | *Drift* pelan (tidak pernah beku) | Pad |
| 38,90–39,60 | "yang membantu…" (39,04) | **Sapuan cahaya** kiri → kanan membuka halaman login asli; wordmark film menumpuk tepat di atas wordmark intro login lalu dilepas | Lihat CAMERA-CHOREOGRAPHY T5 | Whoosh tipis |

## S05 — Login + Overview (38,92–53,86) · UI asli, take 9 (klik nyata: Masuk 43,940 · IP 53,864)

| Film (s) | Narasi | Aksi nyata di aplikasi (rencana take 9) | Kamera |
|---|---|---|---|
| 39,0–43,9 | "…menyajikan informasi dalam satu tampilan yang lebih jelas." | Wordmark login terbang ke kartu (animasi asli), kursor mengetik `demo`, kata sandi sebagai titik | Ikuti wordmark ke kartu, dekati field |
| 43,90 | "Setelah masuk," (43,86) | **Klik Masuk** → "Akses diberikan" | Dorong ke tombol, tahan saat klik |
| 44,3–46,5 | "halaman Overview" (44,88; 45,34) | Overview terbuka penuh (blackout peta bawaan dipotong) | Mundur ke layar penuh |
| 46,5–47,8 | "menampilkan ringkasan aktivitas" | Kursor ke baris KPI | Dorong ke KPI |
| 47,8–48,8 | "dan kondisi sistem." (48,00) | Kamera ke pil **LIVE** + "diperbarui …" (topbar) dan status sidebar "Backend online" | Pan kanan-atas |
| 49,3–53,8 | "Dari sini, Anda dapat menentukan bagian mana yang perlu diperiksa lebih lanjut." | Gulir ke peta Threat Monitor + *IP penyerang teratas*; kursor ke `203.0.113.24`; **klik** ±53,8 | Ikuti gulir, tiba di baris IP bersama kursor |

## S06 — Penelusuran aktivitas (53,86–63,44) · klik nyata Lihat semua alert 63,435

| Film (s) | Narasi | Aksi nyata | Kamera |
|---|---|---|---|
| 53,8–56,3 | "Saat ada aktivitas tidak biasa," | Halaman Penyerang terbuka dengan IP terpilih (navigasi + pemilihan data) | Lanjut searah klik ke panel detail |
| 56,3–59,4 | "SENTINEL membantu menelusuri catatan yang tersedia," | Jumlah kejadian, level, pertama/terakhir, grafik *Aktivitas*, *Event terbaru* | Pan pelan ≤ batas baca |
| 59,4–60,8 | "memeriksa detailnya," | Kursor menyusuri satu event (waktu, rule, service, MITRE, agent) | Dorong ke baris event |
| 60,8–63,4 | "dan memahami konteks yang perlu ditinjau." | Gulir ke teknik MITRE/agent tujuan; kursor ke *Lihat semua alert*; **klik** ±63,4 | Mundur untuk konteks |

## S07 — Security Alerts (63,44–72,66) · ketik "brute" 65,26–66,02 → 4 dari 132 alert (4 critical) · klik baris 68,997 · Analisis JAGAD 72,656

| Film (s) | Narasi | Aksi nyata | Kamera |
|---|---|---|---|
| 63,5–64,9 | "Melalui Security Alerts," | Halaman Security alerts terbuka dengan pil filter `IP: 203.0.113.24`; item sidebar menyala | Dari klik ke judul + pil filter |
| 65,1–68,5 | "peringatan dan informasi pendukung ditampilkan lebih terstruktur," | **Pencarian**: ketik `brute` di kotak cari (saran muncul, tabel tersaring, kata disorot) | Sapu kolom tabel (waktu, IP, service, level, MITRE) |
| 68,9–72,1 | "sehingga pemeriksaan bisa dilakukan secara lebih terarah." | Klik baris brute force critical → *Log Detail*: waktu, source IP, agent, rule, MITRE, **bukti korelasi Wazuh** | Dorong ke field detail; tidak menyorot teks lab "Alasan deteksi" |
| 72,1–72,6 | (ekor) | Kursor ke **Analisis JAGAD**, klik ±72,6 | Dorong ke tombol |

## S08 — JAGAD AI (72,66–81,85) · Risk Score 74,016 → jawaban 74,92 (73/100, "aturan terprogram, bukan model AI") · chip "◆ Saran" 78,247 → REKOMENDASI 78,96

| Film (s) | Narasi | Aksi nyata | Kamera |
|---|---|---|---|
| 72,6–74,0 | "JAGAD AI melengkapi pemantauan" (72,67) | Potongan tersembunyi di puncak dorongan → panel JAGAD yang sudah termuat (intro + avatar wajah tidak ditampilkan; badge "AI" bawaan) | Mundur hingga panel utuh |
| 74,0–78,2 | "dengan gambaran kondisi berdasarkan pemeriksaan terprogram," | Klik chip **Risk Score** → skor + ringkasan 60 menit + kalimat aplikasi *"dihitung dengan aturan terprogram, bukan model AI"* (tepat saat "terprogram" 77,31) | Dorong ke jawaban |
| 78,2–81,5 | "untuk membantu Anda menentukan langkah analisis berikutnya." | Klik chip **◆ Saran** (perintah rekomendasi) → kartu REKOMENDASI berbasis aturan | Bingkai daftar rekomendasi (bukan kalimat "bukan template generik") |

## S09 — Penutup merek (81,83–92,00)

| Film (s) | Narasi | Visual | Kamera | Suara |
|---|---|---|---|---|
| 81,8–84,4 | "Karena keamanan seharusnya lebih mudah dipahami," | Layar JAGAD menyusut menjadi 1 dari 4 **jendela UI hidup** (Overview, Penyerang, Security alerts, JAGAD), masing-masing memutar klipnya sendiri | Mundur kontinu | Musik mengembang |
| 84,4–86,7 | "bukan membuat Anda kewalahan." | Komposisi makin bersih: jendela tepi mundur dan memudar, tersisa satu, lalu panggung kosong | Mundur → diam | Elemen musik dikurangi satu per satu |
| 86,9–87,9 | "SENTINEL." (87,49) | Garis cahaya → wordmark membuka tepat di "SENTINEL" | Napas logo | Impact merek |
| 88,5–92,0 | "Security, Without the Noise." (88,47–90,35) | Tagline masuk per kata sesuai ucapan; tahan tenang sampai akhir, tanpa frame beku | *Drift* 0,96 → 1,01 | Resolusi musik, ekor reverb |

## Yang sengaja tidak ada

Karakter/manusia/siluet/maskot/ruang kerja; dashboard tiruan (S01–S03 adalah grafis editorial dan teks data mentah
berlabel, bukan UI); grafik tren antartahun; logo bank/media; klaim SENTINEL mendeteksi, memblokir, atau terkait kasus;
klaim AI generatif; logo SMK Telkom Purwokerto; IoT Shield.
