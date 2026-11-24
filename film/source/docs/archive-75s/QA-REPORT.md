# QA REPORT — SENTINEL Commercial 75 detik (CP-R08)

11 November 2026. Berkas diperiksa: `out/final/SENTINEL-Commercial-75s-FINAL-guideVO.mp4`
(SHA-256 `d7b6e051…9c1f`, lengkap di `out/final/SHA256SUMS`). Bukti mentah ada di `out/final/qa/`.

**Status: LULUS dengan dua catatan sementara.** Narator masih guide TTS dan musik masih skor sintesis sementara (lihat §4).
Akhiran `guideVO` di nama berkas sengaja dipakai agar video tidak terpublikasi luas sebelum narator berlisensi.

## 1. Deliverable (`out/final/`)

| Berkas | Isi |
|---|---|
| `SENTINEL-Commercial-75s-FINAL-guideVO.mp4` | 1920×1080, 30 fps, 2.250 frame (75,008 s), H.264 yuv420p BT.709 CRF 16, AAC 48 kHz stereo 256 kb/s, subtitle tertanam |
| `SENTINEL-Commercial-75s.id.srt` | Subtitle Bahasa Indonesia (10 cue, sama dengan yang tertanam) |
| `SENTINEL-Commercial-thumbnail.png` | 1920×1080, frame penutup f2215 (logo + tagline) |
| `SHA256SUMS` | Checksum ketiga berkas di atas |

## 2. Hasil uji

| # | Persyaratan (brief §9) | Metode | Hasil |
|---|---|---|---|
| 1 | Storyboard = implementasi | Lembar kontak tiap 30 frame (`qa/*-overview-*.jpg`) + 10 lembar transisi vs `STORYBOARD.md`/`TIMELINE.json` | **Lulus.** Struktur 00:00–00:12 berita, 00:12–00:19 masalah, 00:19–00:25 reveal, 00:25–00:32 login, 00:32–00:40 Overview, 00:40–00:50 pelacakan, 00:50–00:57 alerts, 00:57–01:05 JAGAD, 01:05–01:10,6 highlights, 01:10,6–01:15 penutup. Penutup mulai 0,4 s lebih awal dari brief agar tagline lisan utuh |
| 2 | Sinkron narasi, subtitle, visual | faster-whisper small (offline) pada audio final vs SRT (+ N11a/N11b khusus QA) | **Lulus.** 10/10 cue subtitle cocok (kemiripan 0,91–1,00); suara mulai −0,3…+0,7 s dari subtitle. "SENTINEL" f2127–2150 = logo membuka f2128–2156; "Security, Without the Noise" f2169–2231 (energi suara terukur) = tagline masuk f2162–2186 |
| 3 | Branding benar | Lembar kontak + checksum logo | **Lulus.** Wordmark resmi `e0d7b502…` (= `public/assets/originals/SHA256SUMS`), 1438×191, rasio terkunci, tanpa recolor. Tanpa logo SMK. Panel "Skenario deteksi IoT Shield" disembunyikan (keputusan pemilik, take 8) |
| 4 | Tanpa manusia | Lembar kontak seluruh film + transisi; audit source (`REVISION-AUDIT.md`) | **Lulus.** Tanpa karakter, siluet, tangan, wajah, maskot. Avatar JAGAD tampil sebagai badge "AI" bawaan aplikasi; intro JAGAD dilewati |
| 5 | Tanpa info fiktif yang tampak nyata | Lembar kontak | **Lulus.** "Tampilan SENTINEL — Data Demonstrasi" f772–2092; "Ilustrasi aktivitas jaringan" f352–562; "ILUSTRASI" di peta S01; kartu berita sesuai `FACT-CHECK.md` (angka BSSN "> 5 miliar", tanpa 182/detik); IP dokumentasi RFC 5737 |
| 6 | Tanpa frame hitam tak disengaja | `blackdetect` (≥0,1 s, pix_th 0,04) + luma per frame | **Lulus.** Tidak ada segmen hitam; tidak ada frame nyaris hitam di luar hening yang disengaja (f565–600, f2130–2150) |
| 7 | Tanpa tampilan pecah / teks terpotong | Lembar kontak, still 1080p | **Lulus dengan catatan.** Label S09 sudah dipisah dari jendela. Catatan minor: f748–766 kotak subtitle N04 menutupi ujung bawah perisai intro login selama ±0,6 s |
| 8 | Tanpa transisi patah / frame beku | `freezedetect` (n 0,0006, ≥1 s), crop logo, luma, `tools/cam_qa.py` | **Lulus.** Frame penuh hanya menandai f673–728 (tahan logo S03, logo ±3% frame); crop area logo: tidak beku. Lompatan luma >8%: 0. Pan ≤9 px/frame di luar transisi; puncak 22,6 px/frame hanya di potongan tersembunyi G |
| 9 | Logo tidak terdistorsi | Kode (`LogoScenes.tsx`: lebar 640, tinggi = 640×191/1438) + still | **Lulus** |
| 10 | Fitur yang tampil benar-benar ada | `FEATURE-AUDIT.md` vs source `4b9d7c1` (= build produksi `2e59b5f-13`, diverifikasi `docker inspect` dan `git log` hari ini) | **Lulus.** Login, Overview, Penyerang, Security alerts + Log Detail, JAGAD (Risk Score, Timeline) — semuanya klik nyata. Narasi: JAGAD "berbasis aturan"; tidak ada klaim deteksi/blokir/AI generatif |

## 3. Audio

| Uji | Hasil |
|---|---|
| Loudness terintegrasi | −14,8 LUFS, LRA 7,1 LU, puncak −1,9 dBFS |
| Narasi vs musik (`tools/qa_mix.py`) | Musik+SFX ≥ 12 dB di bawah narasi di setiap baris (N01–N11b). Sebelum ducking adaptif: N01/N02 ±6 dB, N11a 3,6 dB |
| Ucapan terpotong | Tidak ada. Bug lama (preview v1–v3): Sequence N11 dipotong di f2232 sehingga "Without the Noise" tidak terdengar — diperbaiki (N11 dipecah, penutup −12 frame) |
| Lisensi | Musik/SFX: sintesis numpy orisinal, tanpa sampel pihak ketiga. Narator: edge-tts `id-ID-ArdiNeural` (guide, **tidak untuk publikasi luas**) |

## 4. Yang masih sementara

1. **Narator.** Ganti dengan narator manusia atau TTS berlisensi publikasi (layanan berbayar perlu persetujuan pemilik).
   Panduan rekam: `VOICEOVER-SCRIPT.md` §5b–§6 (N11a dan N11b dua berkas, N11b selesai sebelum f2240). Setelah diganti:
   jalankan ulang `tools/temp_score.py` (ducking membaca berkas narasi), sesuaikan waktu subtitle, render, QA ulang.
2. **Musik.** Skor sintesis sementara mengikuti struktur film dan lolos uji level, tetapi belum dinilai pemilik secara
   artistik.

## 5. Batas pemeriksaan

Pemeriksaan visual dilakukan lewat lembar kontak (tiap 30 frame + frame padat di setiap transisi) dan still 1080p,
bukan dengan menonton pada kecepatan normal sambil mendengar. Sinkron audio diperiksa secara terukur (Whisper,
energi suara, level). Pemilik perlu menonton sekali untuk menilai ritme, musik, dan karakter suara.
