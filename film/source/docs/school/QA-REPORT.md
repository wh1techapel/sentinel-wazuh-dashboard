# QA REPORT — SENTINEL for School · Coming Soon (12 November 2026)

Semua angka diukur pada **file final yang sudah dirender** (bukan source), dengan `tools/school/qa_school.sh`,
`tools/v90/qa_motion.py`, `tools/v90/qa_holds.py`, `tools/school/transition_sheet.sh`, `tools/school/audio/playback_check.py`.
Hasil mentah: `out/school/final/qa-teaser/`, `out/school/final/qa-loop/`, `docs/school/audio/*.json`.

## 1. Format

| | SENTINEL-for-School-Teaser.mp4 | SENTINEL-Complete-Loop.mp4 |
|---|---|---|
| Video | H.264 High, 1920×1080, yuv420p, BT.709 (tv), 60 fps | sama |
| Frame / durasi | 2340 / 39,000 s | 7860 / 131,000 s (92,0 + 39,0) |
| Audio | AAC-LC 48 kHz stereo 320 kb/s | sama |
| Ukuran | 44,8 MB | 170,7 MB |
| SHA-256 | `out/school/final/SHA256SUMS` | |

## 2. Audio

| Ukuran | Teaser | Loop | Target |
|---|---|---|---|
| Loudness integrated | **−16,0 LUFS** | **−16,0 LUFS** | ±−16 |
| True peak (ebur128) | **−3,3 dBFS** | **−2,8 dBFS** | ≤ −1 dBTP |
| Sampel maks / clipping | 0,656 (−3,33 dB) / tidak ada | 0,712 (−2,86 dB) / tidak ada | tanpa clipping |
| Senyap < −60 dB ≥ 0,4 s | tidak ada | tidak ada | tanpa jeda mendadak |
| Sinkron audio MP4 vs mix | 0,000 s (3 titik) | 0,000 s (4 titik) | 0 |
| Narasi kedua bagian loop | — | iklan pertama −16,04 / teaser −16,04 LUFS (stem suara) | sama keras |

- Ducking per kalimat (aturan mix v2 iklan pertama): jarak pita vokal (300–4000 Hz) narasi vs musik+SFX **≥ 24,3 dB** di
  semua 10 kalimat; musik **≥ 17,6 LU** di bawah narasi selama ucapan (`docs/school/audio/mix-report.json`).
- Simulasi speaker kecil/TV (HP 200 Hz + LP 7 kHz): jarak narasi **24,2–33,1 dB** per kalimat. Mono: −16,00 → −16,01 LUFS
  (tidak ada pembatalan fase); korelasi L/R musik 0,83 (nyaman di headphone). `docs/school/audio/playback-check.json`.
- Keterbacaan: faster-whisper small pada audio MP4 final mengenali seluruh naskah. Satu kata "bangku" kadang terbaca
  "bangkus" oleh model small (model yang sama hanya 62 % yakin pada kata itu di VO bersih tanpa musik) → bukan masking musik.
- Sambungan audio loop (loudness 0,5 s): akhir iklan pertama → teaser −36,8 / −39,9 / −39,6 / −40,5 / −35,4 LUFS (musik
  tidak pernah putus; level akhir iklan pertama sendiri −37…−40); teaser → awal loop −34,7 → −37,9 → narasi.
- Batasan: Claude tidak bisa mendengar. Semua penilaian audio di atas berbasis pengukuran; **perlu didengar pemilik** di
  headphone dan speaker monitor pameran.

## 3. Visual

| Cek | Teaser | Loop |
|---|---|---|
| Frame hitam (blackdetect d ≥ 0,03 s) | 0 | 0 (frame 0 hitam iklan pertama sudah ditambal) |
| Frame duplikat di tengah gerak | 0 | 0 |
| Lompatan mendadak | 0 | 1 di 65,38 s = perubahan UI asli di rekaman iklan pertama (master asli: MAD 5,96; loop 6,05; ambang 6) |
| Tahan/diam (freezedetect) | 0–0,57 s (lanjutan tahan logo iklan pertama) dan 31,95–37,95 s (kunci merek): drift lambat, median MAD 0,012–0,048 — setara tahan logo master iklan pertama (0,008–0,019) | sama + interval asli iklan pertama |

- **Sambungan 1 (iklan pertama → teaser):** frame 0 teaser identik piksel (PSNR ∞) dengan render frame berikutnya iklan
  pertama (`S9Closing` pada t = 92,0 s). Perbedaan 1 px tagline terhadap frame 5519 juga terjadi pada render iklan pertama
  sendiri (pembulatan piksel teks Chrome saat skala drift berubah) → sama dengan gerak frame-ke-frame normal.
- **Tambalan pembuka (loop):** 60 frame pertama iklan pertama dirender ulang dari source + bidang navy (blend lighten).
  Setelah 0,55 s identik dengan render iklan pertama (91–93 dB). Di ruang YUV terhadap master asli: 51–54 dB; potongan ke
  master (f59 → f60) 36,82 dB vs langkah frame master sendiri 36,91 dB.
- **Loop (131,0 → 0,0):** beda antarframe maks 0,26 (median 0,003, skala 0–255); luma 22,28 → 22,21; tanpa hitam.
- Transisi diperiksa sebelum/selama/sesudah dari video final (`qa-teaser/transitions-{1,2,3}.jpg`, `qa-loop/seams.jpg`).
- Area aman: semua teks overlay (label demo, penanda langkah, nama siswa, kunci merek) di dalam title-safe 90 %; strip
  workspace tetap ≥ 96 px dari tepi walau panggung didorong 3 %.
- Logo: wordmark resmi 1438×191 dengan rasio dikunci (tanpa distorsi; menutup = clip, bukan squash).
- Teks: overlay buatan sendiri dicek ejaannya; teks UI = tangkapan layar asli build academy-4249779.
- Font: Archivo/Inter/JetBrains Mono dimuat lokal (loadFont); UI menampilkan Inter/JetBrains Mono (Google Fonts saat rekam).
- Ketajaman: sumber UI 3840×2160 (2× dunia 1920); zoom > 2× hanya di dalam dorong-tembus yang diburamkan.

## 4. Kejujuran isi

- Semua bidikan UI berlabel "Tampilan SENTINEL for School — Data Demonstrasi". Data = fixture demonstrasi lab (rule bawaan
  Wazuh, IP privat/dokumentasi), akun siswa/guru fiktif di stack rekam sekali pakai (sudah dihentikan, volume dihapus).
- Tidak ada statistik buatan, tidak ada klaim SENTINEL mendeteksi/memblokir (alert lahir dari Wazuh; korelasi 5712 =
  rule Wazuh), tidak ada fitur yang belum ada di build academy-4249779, tanpa wajah/avatar/logo SMK/IoT Shield.
