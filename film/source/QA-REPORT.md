# QA REPORT — SENTINEL 90 detik, render final 2K 60 fps (CP-10)

11 November 2026. Berkas yang diperiksa: `out/v90/final/SENTINEL-90s-2K60-master.mp4` (bersih) dan
`out/v90/final/SENTINEL-90s-2K60-subtitle.mp4` (subtitle tertanam). Pemeriksaan **otomatis** (alat, angka) dipisahkan dari
pemeriksaan **visual** (still 2K, crop 1:1, contact sheet). Data mentah: `out/v90/final/qa-master/` dan
`out/v90/final/qa-subtitle/` (`tools/v90/qa_final.sh`, `tools/v90/qa_holds.py`). QA tahap sebelumnya (CP-00 audio sumber,
CP-07 preview dan animatic) ada di **Lampiran A** di bawah. Audio rinci: `docs/v90/audio/AUDIO-QA-REPORT.md`.

> **Batasan jujur:** saya tidak bisa mendengar audio atau menonton video secara real-time. Keseimbangan suara dan rasa
> gerak diukur dengan alat; keputusan akhir tetap pada pemilik setelah menonton dan mendengar (§4).

## 1. Catatan pemilik → penyelesaian

| Catatan pemilik | Penyelesaian | Bukti |
|---|---|---|
| 1. Backsound terlalu keras, penjelasan kurang terdengar | Mix v2: musik **median 17,7 LU di bawah narasi** per kalimat (mix v1 ±7–12 LU); jarak pita vokal minimum **23,6 dB** (v1: 15 dB); ducking −3 … −14 dB dengan transisi 0,3 s | `docs/v90/audio/AUDIO-QA-REPORT.md` §0; Whisper pada audio master 0/183 kata salah |
| 2. Kualitas burik, minta 2K 60 fps | **2560×1440, 60 fps**. UI direkam 4096×2304 (cukup untuk zoom kamera sampai 1,6× tanpa pembesaran piksel); frame render **PNG** (sebelumnya JPEG kualitas 80 dari konfigurasi proyek); x264 preset slow CRF 14, ±14,9 Mb/s | A1; crop 1:1 `out/v90/final/.crop-jagad.png` |
| 3. Smooth dan fluid, tanpa patah-patah | Rekaman UI 60 fps nyata (0 slot kosong); **0 frame duplikat di tengah gerak, 0 lompatan** pada 5.520 frame; tahan kamera UI yang diam total dihilangkan; kamera UI = spline monoton dari posisi elemen nyata | A5–A7, §2c |
| 4. Tidak ada bug visual/typo | Semua teks grafis dan 22 cue subtitle diperiksa (tanpa typo); setiap bug visual yang ditemukan selama QA diperbaiki lalu dirender ulang (§3b) | §3, §3b |

## 2. Otomatis — master bersih

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| A1 | Format | 2560×1440, 60/1 fps, **5.520 frame**, 92,001 s; H.264 High L5.1, yuv420p, bt709 (range TV); AAC-LC 48 kHz stereo ±320 kb/s; total ±14,9 Mb/s, 171 MB | Lulus |
| A2 | SHA-256 | `64a81ef82446af2e9ab5cb9cac552b6decb9a040fbe5a3ad5d910073a405075c` | Info |
| A3 | Loudness / true peak (audio MP4) | **−15,0 LUFS**, LRA 1,5 LU, **−1,8 dBTP** | Lulus (target −16…−14 LUFS; ≤ −1 dBTP) |
| A4 | Frame hitam | Hanya 0,00–0,20 s (fade dari hitam yang disengaja) | Lulus |
| A5 | Frame duplikat di tengah gerak (`qa_motion.py`) | **0** | Lulus |
| A6 | Lompatan mendadak di luar potongan | **0** | Lulus |
| A7 | Interval gerak-rendah (`freezedetect` n 0,002, ≥ 0,6 s) | 21 interval tertandai, lalu diukur ulang di resolusi penuh (`qa_holds.py`): **setiap interval masih berubah antar-frame** (median 0,3–11 % piksel). Isinya: tahan baca S01–S03 dengan kamera editorial pelan, garis cahaya + logo S04 (35,3–39,0 s), layar "Akses diberikan" (44,35 s), garis cahaya, logo, dan tagline penutup (86,9–92,0 s, drift skala pelan). Tidak ada yang berada di tengah gerakan UI | Lulus (tahan disengaja) |
| A8 | Sinkron audio | Korelasi silang audio MP4 vs `sentinel-mix.wav` pada 5–15, 40–50, 80–89 s: **0,000 s** | Lulus |
| A9 | Narasi utuh | Kata terakhir "Noise." berakhir 90,29 s (alignment); film 92,0 s, ekor reverb memudar | Lulus |
| A10 | Keterbacaan narasi (Whisper large-v3 per kalimat, audio MP4) | **0 / 183 kata salah** | Lulus |

### 2b. Versi subtitle

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| S1 | Format | 2560×1440, 60/1 fps, **5.520 frame**, 92,001 s; H.264 High, bt709; AAC-LC 48 kHz stereo; ±15,1 Mb/s, 173 MB | Lulus |
| S2 | SHA-256 | `ab063691e82c30313b510efe6df1cd51ac1a8e9f0173ccb1049f7b62ce82b4f9` | Info |
| S3 | Loudness / true peak | −15,0 LUFS, LRA 1,5 LU, −1,8 dBTP (audio identik dengan master) | Lulus |
| S4 | Frame hitam | Hanya 0,00–0,20 s | Lulus |
| S5 | Duplikat di tengah gerak / lompatan | **0 / 0** | Lulus |
| S6 | Interval gerak-rendah | 14 interval (subtitle yang berganti memecah sebagian tahan); diukur ulang di resolusi penuh: semuanya masih berubah antar-frame (median 0,3–10,6 % piksel), lokasi sama dengan tahan disengaja di master | Lulus |
| S7 | Sinkron audio | 0,000 s pada tiga jendela | Lulus |
| S8 | Keterbacaan narasi (Whisper per kalimat) | 0 / 183 kata salah | Lulus |
| S9 | Subtitle | 22 cue = `SENTINEL-90s.id.srt` (SHA-256 `2bedc701…54da`); L15–L16 tanpa subtitle (tampil sebagai logo/tagline); crop bawah 46,5 · 56,7 · 84,5 s: kotak subtitle berhenti ±30 px sebelum label demo | Lulus |

### 2c. Rekaman take 9 (sumber S05–S09)

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| R1 | Build & akun | SENTINEL build 2e59b5f-13, stack rekam lokal, akun demo; password tampil tersamar dan log perekam mencatat ketukan tanpa karakter | Lulus |
| R2 | Resolusi / fps | 1600×900 CSS × DPR 2,56 = **4096×2304**, 60 fps, 52,0 s | Lulus |
| R3 | Kelancaran | 3.122 frame disimpan dari 20.926 frame screencast; **0 slot 1/60 s kosong**; jarak frame median 16,9 ms, p99 20,3 ms, maks 21,4 ms | Lulus |
| R4 | Sinkron klik vs narasi | Klik nyata ≤ 4 ms dari rencana VO (masuk, IP penyerang, semua alert, baris alert, JAGAD, Risk Score, Saran), kecuali klik kolom cari +85 ms | Lulus |

## 3. Visual (still 2K, crop 1:1, contact sheet `out/v90/final/contact-sheet-master.jpg`)

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| V1 | Tanpa manusia/karakter/siluet/maskot/wajah | Tipografi, peta titik, log mentah, logo, UI asli. Avatar JAGAD = lencana "AI" bawaan (gambar wajah JAGAD diblokir saat rekam) | Lulus |
| V2 | Logo tidak terdistorsi | Wordmark resmi 1438×191, rasio dikunci; serah-terima ke wordmark halaman login dikalibrasi dari kotak elemen nyata (pusat 960,2 / 391,2; zoom 1,543) | Lulus |
| V3 | Akurasi data | Angka S01–S02 sama dengan `FACT-CHECK-LEDGER.md` (403.990.813 · 330.527.636 · sekitar 5,16 miliar · 22 Februari 2026 · 6.609 nasabah · Rp144,82 miliar); kredit sumber tampil; tanpa grafik tren | Lulus |
| V4 | Ejaan teks grafis | Semua string layar di `src/v90/*`, label demo, template log S03, label jendela S09, dan 22 cue subtitle diperiksa: **tidak ada typo**. Teks UI produk tampil apa adanya (tidak diubah); label jendela S09 mengikuti label sidebar produk ("Security alerts") | Lulus |
| V5 | UI asli, bukan tiruan | Rekaman nyata; label "Tampilan SENTINEL — Data Demonstrasi" selama UI tampil; panel IoT Shield disembunyikan (keputusan pemilik) | Lulus |
| V6 | Halaman sesuai narasi | "halaman Overview" → Overview; "kondisi sistem" → pil LIVE; "menelusuri catatan" → halaman Penyerang + jejak aktivitas; "Melalui Security Alerts" → Security Alerts, cari "brute", Log Detail; "pemeriksaan terprogram" → Risk Score ("aturan terprogram, bukan model AI"); "langkah analisis berikutnya" → ◆ Saran | Lulus |
| V7 | Klaim fitur | Tidak ada klaim mendeteksi/memblokir, AI generatif, atau kaitan dengan kasus BSSN/Bank Jambi; JAGAD tampil sebagai pemeriksaan berbasis aturan | Lulus |
| V8 | Teks terpotong / tumpang tindih | Bidikan kartu Saran memuat kalimat pengantar utuh. Subtitle: maks 83 karakter per cue, tampil maks 2 baris seimbang dalam kotak selebar maks 920 px; tidak menyentuh label demo, kredit sumber, atau disclaimer. Di bagian UI, kotak subtitle semi-transparan menutupi tepi bawah layar UI (wajar untuk versi subtitle; master bersih tanpa subtitle) | Lulus |
| V9 | Ketajaman 2K | Crop 1:1 jawaban JAGAD dari master: huruf UI tajam, tanpa blok kompresi | Lulus |

### 3b. Bug yang ditemukan dan diperbaiki sebelum render final

| Bug (render uji) | Penyebab | Perbaikan |
|---|---|---|
| Kilat peta hitam 2 frame saat dashboard muncul (45,42 s) | Placeholder "Initializing threat map…" aplikasi terlihat sebelum potongan blackout | Potongan dimulai 0,05 s sebelum dashboard terpasang (panjang tetap 1,267 s → klik tetap sinkron) + larut 0,25 s |
| Kamera UI rusak ±4 s (67,9–71,9 s) | Penanda `click_row` membawa teks baris yang terbaca sebagai kotak → keyframe NaN | Validasi kotak (`isBox`) + keyframe tak-hingga ditolak; keyframe di-dump setiap perubahan |
| Kamera diam total saat dashboard tampil (45,8–47,4 s) | Penanda dashboard berada di dalam potongan edit → keyframe hilang | Keyframe dari titik potong (`CUT_FILM`) + dorongan pelan ke KPI |
| Tahan kamera diam total pada pil LIVE, tabel alert, panel JAGAD | Keyframe berbeda tetapi sama setelah dijepit ke batas layar | Dorongan pelan 2–6 % sepanjang tahan |
| Satu frame duplikat di awal penutup (81,85 s) | Kamera UI dibekukan di awal S09 + kurva tarikan mulai tajam | Kamera tetap hidup sampai jendela menyusut + kurva ease-in-out simetris 0,95 s |
| Kalimat "…template generik." terpotong di tepi atas | Bingkai kartu Saran terlalu tinggi | Bingkai diturunkan 56–62 px |
| Rekaman take 9 pertama gagal | Chip JAGAD berlabel "◆ Saran", bukan "Rekomendasi" | Locator diperbaiki, rekam ulang (take 9b); log gagal disimpan `capture/out/take9-failed-chip.log` |
| Versi subtitle: pojok kotak subtitle dua baris menyentuh label "Tampilan SENTINEL — Data Demonstrasi" (±13×8 px, 39,5–84,9 s) | Kotak subtitle selebar 1000 px (x 460–1460) masuk ke area label (x ≥ 1447) | Lebar maksimum subtitle 920 px (celah 27 px); versi subtitle dirender ulang. Master bersih tidak terpengaruh |

Render uji yang memuat bug di atas disimpan tersembunyi (`out/v90/final/.master-r1…r3.mp4`, `.subtitle-r1…r3.mp4`), tidak dipakai.

## 4. Tonton/dengar oleh pemilik

1. Tonton master di layar besar dan di laptop: kelancaran gerak (terutama 39–46 s login → dashboard dan 81,8–87 s penutup),
   ketajaman UI, dan teks.
2. Dengar keseimbangan narasi vs musik di speaker laptop dan headphone, terutama 00:22–00:26 (L05) dan 00:35–00:37 (L07),
   dua kalimat yang ducking-nya sudah maksimum.
3. Bila ada typo atau angka yang menurut pemilik keliru, sebutkan detiknya; revisi kecil dirender ulang ±16 menit per versi.

---

## Lampiran A — QA tahap sebelumnya (CP-00 dan CP-07)

### A.1 Otomatis — audio sumber (CP-00)

| # | Pemeriksaan | Alat | Hasil | Status |
|---|---|---|---|---|
| A1 | Berkas = unggahan pemilik | `sha256sum` | `4f55ec27…db70f` di upload, salinan proyek, dan `vo-roger.mp3` | Lulus |
| A2 | Durasi | `ffprobe` + dekode penuh | 89,809 s (3.960.576 sampel @ 44,1 kHz); diukur sebelumnya 89,81 s → cocok | Lulus |
| A3 | Format | `ffprobe` | MP3 128 kb/s, mono, 44,1 kHz | Info |
| A4 | Loudness / puncak | `ebur128`, `astats` | I −23,6 LUFS, LRA 1,7 LU, true peak −1,6 dBFS, sample peak −1,65 dBFS, DC −0,0003, noise floor −78 dB, flat factor 0 | Lulus (tanpa clipping) |
| A5 | Awal / akhir / jeda | `silencedetect` −40 dB 0,12 s | Ucapan mulai 0,10 s, berakhir 89,59 s; 32 jeda; terpanjang 0,70 s (14,46–15,16 VO) | Info (dipakai storyboard) |
| A6 | Kesesuaian dengan naskah | faster-whisper large-v3 | **0 perbedaan kata** setelah normalisasi bilangan; varian ejaan transkripsi "cyber"/"Jagat" | Lulus |
| A7 | Timing kata | forced alignment Apache-2.0 (`docs/v90/audio/ALIGNMENT-REPORT.md`) | vs MMS: median +0,020 s, maks 0,040 s; vs akhir jeda: −0,014…+0,137 s; Whisper rata-rata 0,19 s lebih awal (bias DTW) | Lulus |

### A.2 Otomatis — preview pembuka v3 (`out/v90/previews/CP07-opening-preview-v3.mp4`)

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| B1 | Format | 1920×1080, 60 fps, 2.331 frame, 38,869 s, H.264 High yuv420p bt709, AAC-LC 48 kHz stereo | Lulus |
| B2 | Typecheck | `tsc --noEmit` tanpa galat | Lulus |
| B3 | Posisi VO | Akhir hening pertama 0,866 s (rencana kata pertama 0,90 s; ambang −40 dB menangkap awal napas) | Lulus |
| B4 | Loudness (VO saja, belum mix) | I −20,3 LUFS (mono → stereo +3 dB), sample peak −2,4 dBFS | Info |
| B5 | Frame hitam | Hanya 0,00–0,20 s (fade dari hitam yang disengaja) | Lulus |
| B6 | Freeze (`freezedetect` n=0,002, d=0,6, frame penuh) | 8 interval gerak-rendah: 0,55 · 11,83 · 14,45 · 15,23 · 17,58 · 35,30 · 36,73 · 37,65 s; semuanya tahan yang disengaja | Info |
| B7 | Freeze pada **crop elemen** (n=0,002, d=0,5) | Rakit peta 0,4–1,6 s · hitung naik 11,7–12,6 · label 2025 14,4–15,4 · callout 17,4–18,3 · garis cahaya 35,25–36,45 · logo 36,7–38,3: **0 interval beku** | Lulus |

### A.3 Otomatis — animatic penuh (`out/v90/previews/CP07-animatic-full-v1-540p.mp4`)

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| C1 | Format | 960×540, 30 fps, 2.760 frame (92,0 s), H.264 + AAC; dua bagian lalu digabung `-c copy` | Lulus |
| C2 | Akhir narasi di dalam film | Hening terakhir mulai 90,44 s, film berakhir 92,0 s → "Noise." tidak terpotong | Lulus |
| C3 | Subtitle | 22 cue dari waktu kata nyata, terpanjang 83 karakter, tampil minimal 1,64 s, bilangan sebagai angka; L15–L16 tanpa subtitle (tampil sebagai logo/tagline) | Lulus |
| C4 | Penanda placeholder | Pita "ANIMATIC … PLACEHOLDER take 8 → rekam ulang take 9" tampil di S05–S09 | Lulus |

### A.4 Visual — preview pembuka (CP-07)

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| V1 | Tanpa manusia/karakter/siluet/maskot/ruang kerja | S01–S04 hanya tipografi, titik peta, teks log, garis cahaya, logo | Lulus |
| V2 | Logo tidak terdistorsi | Berkas resmi 1438×191, rasio dikunci di kode (640 × 85,0); hanya *clip* vertikal saat membuka | Lulus |
| V3 | Akurasi statistik | 403.990.813 · 330.527.636 · sekitar 5,16 miliar sama dengan `FACT-CHECK-LEDGER.md`; kredit tampil; tanpa grafik tren; catatan kaki non-tren | Lulus |
| V4 | Kasus Bank Jambi | 22 Februari 2026 · 6.609 nasabah · Rp144,82 miliar · kredit Polda Jambi · disclaimer; tanpa logo/foto/tersangka | Lulus |
| V5 | Label ilustrasi | "ILUSTRASI" (kilau peta), "Ilustrasi aktivitas jaringan" (S03) | Lulus |
| V6 | Sinkron visual–narasi | Tahun muncul saat diucapkan; 5,16 mendarat saat "enam belas"; callout per frasa L03; "Bank Jambi" + garis bawah saat diucapkan; penanda coral saat "mencurigakan"; logo saat "SENTINEL" | Lulus |
| V7 | Kontinuitas transisi | T1 "miliar" 0 px (komponen sama); T2 dorong-tembus; T3 garis seleksi → garis cahaya; T4 garis → logo | Lulus |
| V8 | Teks terpotong | Tidak ada, kecuali pembesaran yang disengaja saat dorong-tembus | Lulus |

Masalah CP-07 yang sudah diperbaiki: entri 2023 menimpa kepala halaman saat tilt (mask gradasi); label 2025 masih tampil
saat Rp144,82 masuk (konteks keluar lebih awal); angka lama/baru bersilangan di match cut (gulir odometer); grid terlalu dekat
"miliar" dan catatan kaki dua baris (geser grid, lebar 1640 px); slot 2025 kosong ±3 s (hitung naik); tahan tanpa gerak
(kamera editorial 4,5 % kontinu); subtitle 100+ karakter dan bilangan dieja (maks 84 karakter, angka sebagai digit); bobot
MMS_FA CC-BY-NC (diganti model Apache-2.0, selisih ≤ 40 ms).
