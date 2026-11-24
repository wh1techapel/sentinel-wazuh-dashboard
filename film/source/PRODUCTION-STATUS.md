# PRODUCTION STATUS — SENTINEL Premium Motion Graphics Commercial (±92 s, audio-first) + teaser SENTINEL for School

Dokumen status utama. **Baca ini dulu**, lalu `SESSION-HANDOFF.md`. Terakhir diperbarui 11 November 2026.

## 0. Proyek di folder ini

| Produksi | Kode / komposisi | Hasil | Status |
|---|---|---|---|
| **90 detik, VO ElevenLabs "Roger"** (aktif) | `src/v90/*`, komposisi `V90` (60 fps) dan `V90-Animatic` (30 fps) | `out/v90/final/` | **CP-09/CP-10 selesai: master 2K60 + versi subtitle + SRT** |
| **SENTINEL for School — teaser "Coming Soon"** (12 Nov 2026, VO ElevenLabs "Roger" 34,8 s) | `src/school/*`, komposisi `School` (60 fps), `V90-LoopIn` | `out/school/final/` | **Selesai: teaser 39 s + loop 131 s, QA lulus** (lihat `docs/school/`) |
| 75 detik, narator guide (selesai) | `src/Film.tsx`, `src/scenes/*`, komposisi `Film`/`Animatic` | `out/final/` (tidak disentuh) | Arsip. Dokumen lamanya di `docs/archive-75s/` |

Folder lama `~/SENTINEL-Commercial` dan `~/SENTINEL-Commercial-V2` **dihapus 11 Nov 2026** (pembersihan Mini PC, disetujui pemilik); video final V1 ada di `~/arsip-video/`. Proyek ini **bukan repo Git**.

## 1. Checkpoint 90 detik

| CP | Isi | Status | Bukti |
|---|---|---|---|
| CP-00 | Audit proyek + audio | **Selesai** | VO 89,809 s, 44,1 kHz mono MP3 128 kb/s, −23,6 LUFS, TP −1,6 dBFS, LRA 1,7 LU, 32 jeda; `QA-REPORT.md` §1 |
| CP-00 | Alignment kata/kalimat | **Selesai** | `src/v90/vo-alignment.json`, `docs/v90/audio/ALIGNMENT-REPORT.md` (Whisper large-v3 + forced alignment Apache-2.0; 0 perbedaan kata) |
| CP-01 | Riset + cek fakta | **Selesai** | `FACT-CHECK-LEDGER.md`, `docs/v90/sources/` (+SHA256SUMS) |
| CP-02 | Arah visual | **Selesai (draf untuk persetujuan)** | `ART-DIRECTION.md` |
| CP-03 | Storyboard audio-first | **Selesai** | `STORYBOARD.md` (timestamp nyata) |
| CP-04 | Transisi + kamera | **Selesai (rencana); S01–S04 terimplementasi** | `CAMERA-CHOREOGRAPHY.md` |
| CP-05 | Audit produk + rekaman | **Selesai: take 9** (4096×2304, 60 fps, 0 slot kosong, jarak frame maks 21,4 ms; klik ≤ 4 ms dari rencana VO, kecuali klik kolom cari +85 ms) | `capture/record_v90.py`, `capture/encode90.py`, `public/assets/recordings/sentinel-session-take9.*` |
| CP-06 | Aset | **Selesai** | `ASSET-MANIFEST.md` |
| CP-07 | Animatic + preview | **Selesai**: preview pembuka v3 1080p60 disetujui pemilik ("cukup baik"), animatic penuh 92 s, contact sheet. Bagian UI (S05–S09) langsung dirender final atas instruksi pemilik ("lanjut rekam take 9") | `out/v90/previews/`, `QA-REPORT.md` §2–§3 |
| CP-08 | Audio + sound design | **Selesai; arah disetujui pemilik. Mix v2** (revisi "backsound terlalu keras"): musik ±17,7 LU di bawah narasi, SFX UI dari take 9 | `docs/v90/audio/MUSIC-CUE-SHEET.md`, `docs/v90/audio/AUDIO-QA-REPORT.md`, `public/assets/audio/v90/` |
| CP-09 | Render final | **Selesai**: 2560×1440, 60 fps, H.264 High CRF 14 (preset slow, frame PNG), AAC 320 kb/s; versi bersih + versi subtitle + SRT | `out/v90/final/` |
| CP-10 | QA final | **Selesai** (otomatis + visual) | `QA-REPORT.md`, `out/v90/final/qa-*` |

## 2. Hasil final (`out/v90/final/`)

| Berkas | Isi |
|---|---|
| `SENTINEL-90s-2K60-master.mp4` | **Master bersih**: 2560×1440, 60 fps, 92,0 s, H.264 High (CRF 14, preset slow, frame PNG), AAC 320 kb/s dari mix master |
| `SENTINEL-90s-2K60-subtitle.mp4` | Sama, dengan subtitle Bahasa Indonesia tertanam (22 cue dari waktu kata nyata; kotak maks 920 px agar tidak menyentuh label demo) |
| `SENTINEL-90s.id.srt` | Subtitle terpisah (aturan sama dengan versi tertanam) |
| `qa-master/`, `qa-subtitle/` | Hasil QA otomatis (`tools/v90/qa_final.sh`) |
| `SHA256SUMS`, `contact-sheet-master.jpg` | Checksum ketiga berkas final; satu frame tiap 2 detik dari master |
| `out/share/SENTINEL-v90-FINAL-2K60-2026-11-11.zip` (+ `…-stems-mix-v2-…zip`) | Paket unduhan untuk pemilik (`tools/v90/make_share_final.sh`) |

Preview, still QA, dan render uji dihapus saat pembersihan 11 Nov 2026 (disetujui pemilik). Film 75 detik tetap di `out/final/`.

## 3. Keputusan sesi ini

| # | Keputusan | Alasan |
|---|---|---|
| 1 | VO digeser **0,80 s**, film **92,00 s** | Jeda pembuka untuk visual pertama; ekor 1,65 s untuk tagline tanpa memotong "Noise." |
| 2 | Master **60 fps** | Pipeline mendukung: grafis berbasis detik; perekam 60 fps nyata (time dilation K 0,035, slot 1/60 s, encode `fps=60`) |
| 3 | Timing dari **forced alignment Apache-2.0** | MMS_FA (CC-BY-NC 4.0) dipakai pertama lalu diganti; selisih ≤ 40 ms |
| 4 | Angka BSSN tanpa tren | Aturan fakta #4; tiga sumber berbeda dan metode tak setara |
| 5 | Kicker S02 "KEJAHATAN SIBER" | Istilah resmi Polda Jambi; tidak menyiratkan "semua menyerang bank" |
| 6 | Subtitle opsional per komposisi | Preview pembuka tanpa subtitle (menilai visual); animatic dengan subtitle (menilai teks/sinkronisasi). Final: dua versi + `.srt` |
| 7 | Soundtrack **orisinal hasil sintesis** (tanpa sampel/loop/pustaka) | Lisensi bersih; motif C–G–F; D minor → F mayor di logo |
| 8 | Mix v2 −15,0 LUFS, TP −1,8 dBTP (MP4); musik median 17,7 LU di bawah narasi, jarak pita vokal ≥ 23,6 dB | Revisi pemilik: "backsound terlalu keras" |
| 9 | Master **2K 60 fps** (2560×1440), rekaman UI 4096×2304 | Revisi pemilik: "kualitas burik"; UI 1:1 piksel pada zoom 1,6× |
| 10 | Frame PNG (bukan JPEG 80) + x264 preset slow CRF 14 | Menghilangkan artefak kompresi ganda di gradien navy gelap |

## 4. Masalah terbuka / perlu pemilik

| # | Hal | Tindakan |
|---|---|---|
| 1 | Tonton/dengar master final | Konfirmasi kelancaran, keseimbangan audio, dan teks; revisi kecil bisa dirender ulang ±15 menit per versi |
| 2 | Lisensi komersial VO ElevenLabs | Pastikan paket akun ElevenLabs mengizinkan pemakaian komersial |
| 3 | URL PDF Lanskap 2023 di brief kini mengembalikan HTML | Fakta diverifikasi dari salinan Wayback URL yang sama (`FACT-CHECK-LEDGER.md` SRC-1) |
| 4 | Narasi 2024 "anomali trafik" vs sumber "anomali serangan siber" | Label layar netral "anomali tercatat"; VO tidak diubah |
| 5 | Stack rekam `sentinel-solo-capture` (127.0.0.1:9447) dan `sentinel-commercial-v2-capture` masih hidup | Sekali pakai; hentikan bila pemilik setuju |

## 5. Langkah berikutnya

Tidak ada pekerjaan wajib tersisa. Bila ada revisi: lihat `SESSION-HANDOFF.md` (perintah render/QA dan pelajaran teknis).


## 6. SENTINEL for School — teaser "Coming Soon" (12 November 2026)

- Hasil: `out/school/final/SENTINEL-for-School-Teaser.mp4` (39,0 s) dan `SENTINEL-Complete-Loop.mp4` (iklan 92 s + teaser =
  131,0 s, untuk diputar berulang). 1920×1080, 60 fps, H.264 + AAC, −16 LUFS, TP ≤ −2,8 dBTP. README di folder itu.
- Dokumen: `docs/school/STORYBOARD.md` (audit + timing + adegan), `docs/school/QA-REPORT.md`, `docs/school/README.md` (rebuild).
- UI = tangkapan baru build academy-4249779 (stack rekam sekali pakai, data demonstrasi, sudah dihentikan); musik/SFX sintesis
  orisinal dengan mesin yang sama dengan iklan 92 detik. Master iklan 92 detik tidak diubah.
- Perlu pemilik: dengar di headphone + speaker pameran; konfirmasi lisensi komersial ElevenLabs.
