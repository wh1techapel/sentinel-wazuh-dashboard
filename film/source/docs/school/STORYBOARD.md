# STORYBOARD — SENTINEL for School · Coming Soon (teaser, audio-first)

Dibuat 12 November 2026. Semua waktu = **detik film teaser** (VO asli digeser **1,00 s**; lihat `src/school/time.ts`).
Sumber timing: `src/school/vo-alignment.json` (faster-whisper small, 0 beda kata dengan naskah, batas kata dikunci ke 16 jeda
nyata VO; `tools/school/build_alignment.py`). Teaser = **39,0 s**, 1920×1080, **60 fps** (sama dengan iklan pertama).

## 1. Hasil audit aset

| Aset | Temuan | Dipakai |
|---|---|---|
| Iklan SENTINEL sebelumnya | `out/v90/final/SENTINEL-90s-2K60-master.mp4`: 2560×1440, 60 fps, 92,00 s, H.264 High, AAC 48 kHz; mix −15 LUFS, TP −1,8 dBTP. **Frame 0 = hitam murni** (bidang navy memudar masuk 0–0,55 s); **frame terakhir** = wordmark + "Security, Without the Noise." di panggung navy dalam (skala logo 1,012, masih bergerak 0,008/s) | Titik sambung kedua arah |
| Source Remotion | `src/v90/*` (Remotion 4.0.538, waktu berbasis detik, kurva `EASE`, `OpeningLogo`, `LightLine`, `DeepStage`, `Field`, `MaskWord`) | Diimpor apa adanya (tidak diubah) |
| Audio iklan pertama | Skor orisinal hasil sintesis (`tools/v90/audio/score.py`, numpy/scipy, tanpa sampel). D minor → F mayor di logo, motif C–G–F, drone D masuk 2 s di awal, fade ke 0 di 92,0 s. Stem tersedia | Mesin & instrumen yang sama untuk teaser |
| VO teaser | `ElevenLabs_2026-11-12T15_35_08_Roger…_v4.mp3` (hanya ada di folder upload; disalin read-only ke `public/assets/audio/vo-school/`, SHA-256 `3052e6ba…`). 34,769 s, MP3 44,1 kHz mono 128 kb/s, −22,9 LUFS, TP −3,3 dBTP, LRA 1,4 LU, 16 jeda | Tanpa diubah tempo/pitch/isi |
| Logo | Wordmark resmi `public/assets/brand/sentinel-wordmark.png` (1438×191, sama dengan iklan pertama). Kunci "for School" yang disepakati = wordmark + "for School" Inter SemiBold *italic* (layar login, kartu login, sidebar build academy-4249779). Tidak ada berkas logo "for School" terpisah | Wordmark asli + deskriptor Inter 600 italic, rasio sama dengan kartu login (tinggi huruf 6,7 % lebar wordmark) |
| UI SENTINEL for School | Screenshot E2E lama 1500×950 + banner oranye "LINGKUNGAN UJI" → tidak layak 1080p. **Ditangkap ulang**: image ter-deploy `sentinel-academy-*:academy-4249779` tanpa ubah kode, stack sekali pakai 127.0.0.1:9449, data demonstrasi lab, 3840×2160 (DPR 2,4) | 19 screenshot di `public/assets/school/ui/` |
| Font | Archivo (OFL), Inter 400–800, JetBrains Mono 400/500/700 (lokal, sama dengan iklan pertama) | Ya |
| Musik/SFX berlisensi | Tidak ada pustaka/sampel di proyek; iklan pertama sepenuhnya sintesis orisinal | Sintesis orisinal (lisensi bersih) |

**Aturan fakta yang tetap berlaku** (keputusan pemilik di iklan pertama): tanpa manusia/wajah/avatar; UI asli + label data
demonstrasi; SENTINEL **tidak** diklaim mendeteksi/memblokir (alert lahir dari Wazuh, SENTINEL mengolah & menyajikan);
tanpa logo SMK/IoT Shield; tanpa statistik palsu. Fitur yang ditampilkan semuanya ada di build academy-4249779.

## 2. Timing VO (detik film)

| Baris | Mulai–selesai | Teks | Kata kunci (awal) |
|---|---|---|---|
| L01 | 1,06–3,17 | Setiap serangan meninggalkan jejak. | jejak 2,66 |
| L02 | 3,64–6,55 | Namun, tidak semua orang tahu cara membacanya. | Namun 3,64 · membacanya 5,75 |
| L03 | 7,08–15,10 | Di balik setiap peringatan, ada pola…, bukti…, dan keputusan… | peringatan 7,86 · pola 9,00 · bukti 10,99 · keputusan 13,28 · diambil 14,48 |
| L04 | 15,58–18,83 | Bagaimana jika pengalaman itu bisa dimulai sejak bangku sekolah? | pengalaman 16,30 · sekolah 18,25 |
| L05 | 19,39–21,37 | Satu lingkungan SOC. | SOC 20,40 |
| L06 | 21,71–24,86 | Setiap siswa, dengan ruang investigasinya sendiri. | siswa 22,15 · sendiri 24,19 |
| L07 | 25,29–29,97 | Belajar mendeteksi. Menganalisis. Dan memahami setiap ancaman. | mendeteksi 25,81 · Menganalisis 26,99 · memahami 28,24 |
| L08 | 30,41–32,74 | Inilah langkah berikutnya dari SENTINEL. | SENTINEL 32,02 |
| L09 | 33,07–34,41 | SENTINEL for School. | for 33,48 · School 33,77 |
| L10 | 34,80–35,57 | Coming Soon. | Coming 34,80 |

## 3. Adegan

| # | Waktu | Narasi | Visual (gerak beralasan, tanpa teks berlebihan) | Audio |
|---|---|---|---|---|
| S1 The Digital Trace | 0,00–7,05 | L01–L02 | Frame pertama = frame terakhir iklan pertama (logo + tagline, drift berlanjut). Tagline turun ke mask, logo menutup vertikal menjadi **garis cahaya** (kebalikan reveal iklan pertama). Garis menjadi kepala tulis: 8 baris log autentikasi lab (`sshd: Invalid user … from 10.99.0.50`) ditulis satu per satu. "jejak": IP 10.99.0.50 di 8 baris menyala + garis vertikal penghubung = jejak. "Namun": baris log lain dari host yang sama mengisi layar (24 baris nyata dari fixture), jejak tenggelam, kamera mundur. "membacanya": garis cahaya memindai, 8 baris + korelasi menyala lagi dan memadat menjadi satu baris alert | Pad F (lanjutan F mayor iklan pertama) → Dm(add9) di "Setiap"; tik ketik sangat halus; nada temuan A5 di "jejak"; Eb/D (frigia) di "Namun" (gema iklan pertama); sapuan pindai; whoosh masuk UI |
| S2 Understanding the Threat | 7,05–15,30 | L03 | UI asli (Andi, siswa): tabel Security alerts disaring IP. Kamera di baris CRITICAL 5712 ("peringatan") → turun menyusuri 8 baris "Attempt to login…" dengan IP yang sama ("pola") → Log Detail terbuka, **Bukti korelasi: 8 baris log** ("bukti") → naik ke Triase saya: klik **True positive**, catatan diketik "8 username berbeda dalam 2 menit dari satu IP" ("keputusan… diambil") | Groove investigasi ±96 BPM (Dm7–Bbmaj7–F/A–C), klik UI, ketikan halus, konfirmasi |
| S3 A New Learning Environment | 15,30–19,20 | L04 | Kamera mundur dari panel triase ke layar penuh: sidebar **SENTINEL *for School*** dan pengguna **Andi Pratama · Siswa · XI TJKT 1** terbaca ("sekolah") — analis itu ternyata siswa | Groove berhenti di "Bagaimana", pad terbuka, swell lembut ke "sekolah" |
| S4 Personal SOC Workspace | 19,20–25,10 | L05–L06 | Layar Andi mengecil menjadi satu dari **empat workspace siswa** (2×2, screenshot asli tiap akun). "SOC": satu garis cahaya melintasi baris alert yang sama di keempat workspace = satu lingkungan SOC bersama. "Setiap siswa": tiap jendela memperbesar panel triasenya menjadi strip terbaca — alert sama, keputusan berbeda: True positive · Diselidiki · Dieskalasi · False positive (+ nama). "sendiri": teks UI asli "Status ini milik Anda saja; siswa lain menilai alert yang sama secara mandiri." | Groove kembali lebih terang (F–C/E–Dm7–Bbmaj7), motif C–G–F tipis; satu notifikasi lembut di "SOC" |
| S5 Learning Through Investigation | 25,10–30,25 | L07 | **DETECT → ANALYZE → UNDERSTAND** dengan satu benang visual: alamat **10.99.0.50** tetap di posisi layar yang sama (match cut) saat UI berganti: baris alert (Security alerts) → profil IP (Penyerang: 10 serangan, MITRE T1110, target lab-target) → laporan insiden siswa ("Brute force SSH dari 10.99.0.50", disetujui guru). Label kecil 01/02/03 | Akor berganti tepat di tiga kata kerja; tiga whoosh pendek yang sama keluarganya |
| S6 Brand Reveal | 30,25–34,60 | L08–L09 | Laporan mundur & meredup; wordmark SENTINEL di kepala laporan menjadi jembatan: meluncur ke tengah dan menjadi **wordmark resmi** tepat di "SENTINEL." (garis cahaya + kilau, motif iklan pertama). "for": deskriptor ***for School*** naik dari mask di bawah wordmark (kunci sub-brand yang sama dengan UI) | Drum berhenti; swell terbalik → impact tonal merek F(add9) ringan; kilau lembut di "for School" |
| S7 Coming Soon & Loop | 34,60–39,00 | L10 | "COMING SOON" (mono, renggang) + garis tipis di "Coming"; tagline **A Real SOC Experience. Built for Learning.** setelah "Soon."; tahan tenang (drift); 37,9–39,0 larut ke bidang navy pembuka iklan pertama (tanpa hitam) | Motif C6–G6–F6 setelah "Soon.", bel F6 + sub F1, pad Fmaj9 → Dm(add9) melemah = menyambung drone D pembuka iklan pertama |

Label "Tampilan SENTINEL for School — Data Demonstrasi" tampil di semua bidikan UI (gaya label iklan pertama).

## 4. Sambungan dan loop (`SENTINEL-Complete-Loop.mp4`)

1. **Iklan pertama → teaser:** frame 0 teaser direplikasi dari frame terakhir iklan pertama (komponen `OpeningLogo`/tagline yang sama,
   skala 1,012 + kecepatan drift yang sama) → potongan tidak terlihat. Audio: pad F teaser mulai 1,2 s sebelum sambungan (dicampur
   di atas fade-out iklan pertama, kunci yang sama), jadi tidak ada lubang.
2. **Teaser → awal iklan pertama (loop):** teaser berakhir pada bidang navy `Field` iklan pertama. Karena frame 0 iklan pertama
   hitam, 1 detik pertama iklan pertama **di file loop** dirender ulang dari source dengan bidang navy sudah penuh (blend lighten,
   isi lain identik), lalu disambung ke master asli (diskala ke 1080p) — tanpa frame hitam. Ekor reverb teaser dilipat ke awal
   loop di atas drone D yang memudar masuk.
3. File asli iklan pertama tidak ditimpa/diubah.

## 5. Spesifikasi

1920×1080, 60 fps, H.264 High (yuv420p, BT.709, frame PNG), AAC 48 kHz 320 kb/s. Target −16 LUFS integrated, TP ≤ −1 dBTP
(limiter −1,5 dBTP sebelum AAC). Loop: bagian iklan pertama diturunkan agar VO kedua bagian sama keras (−16 LUFS keseluruhan).
