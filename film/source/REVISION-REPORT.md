# REVISION REPORT — product-first (CP-R01 → CP-R05)

Laporan perubahan untuk brief *"SENTINEL Commercial — Major Visual Direction Revision"* (11 November 2026).
Produksi berhenti di **CP-R05** untuk persetujuan pemilik. Belum ada render final.

> **Pembaruan sesi 11 Nov 2026 (lanjutan):** preview CP-R05 yang disebut di bawah belum pernah dirender oleh sesi
> sebelumnya. Sesi ini merekam **take 7**, memperbaiki tiga temuan QA, dan merender preview penuh 75 detik.
> Status terkini ada di `PRODUCTION-STATUS.md`.

## Ringkasan

| CP | Status | Artefak |
|---|---|---|
| R01 Audit karakter | Selesai | `REVISION-AUDIT.md` |
| R02 Art direction + storyboard | Selesai | `ART-DIRECTION.md`, `STORYBOARD.md`, `SHOT-LIST.md`, `TIMELINE.json` v1.0 |
| R03 Koreografi kamera + referensi | Selesai | `CAMERA-CHOREOGRAPHY.md`, `MOTION-REFERENCES.md` (keputusan diperbarui + addendum) |
| R04 Produksi scene pengganti | Selesai untuk preview | `src/scenes/S01News.tsx`, `ActivityStream.tsx`, `UIStage.tsx`, `Highlights.tsx` |
| R05 Preview | Selesai (sesi lanjutan), menunggu pemilik | `out/checkpoints/CPR05/CPR05-full-preview-v3.mp4` + 3 klip tinjau; QA di `PRODUCTION-STATUS.md` §3 |
| R06–R08 | **Selesai** setelah persetujuan pemilik (panel IoT Shield disembunyikan, take 8) | `out/final/`, `QA-REPORT.md` |

## Yang berubah

1. **Semua karakter dan ruang kerja dihapus dari source**, bukan disembunyikan: analis, ruang, monitor ilustratif,
   dan styleframe-nya. Render lama diarsipkan di `out/rejected/anime-direction/`.
2. **S01** memakai satu kamera kontinu dan dua match cut tipografis: tanggal split-flap, dan kata "miliar" yang tetap
   di tempat. Peta Indonesia hanya infografis berlabel ilustrasi. Perjalanan menukik ke ruang analis dihapus.
3. **S02 baru:** aliran aktivitas sebagai teks log mentah tanpa chrome aplikasi. Kamera menemukan pola gagal login dari
   `203.0.113.24`, informasi lain memudar, dan satu catatan menjadi fokus. Garis seleksinya menjadi garis cahaya logo.
4. **S03–S08** tetap memakai rekaman nyata build 2e59b5f-13, kini **take 7**:
   - cache hangat, jadi peta Overview sudah termuat saat dashboard muncul;
   - klik nyata tetap tepat jadwal (Masuk f900, IP f1200, Lihat semua alert f1489, Analisis JAGAD f1710);
   - JAGAD menampilkan Risk Score lalu Timeline;
   - **avatar JAGAD tanpa wajah:** `/jagad-face.png` tidak dimuat di stack rekam, sehingga komponen `JAGADAvatar`
     memakai fallback bawaannya sendiri, badge teks "AI" (`JAGAD.js:8-20`). Kode aplikasi tidak diubah.
5. **Avatar berwajah JAGAD tidak tampil di layar intro.** Edit memotong dari klik "Analisis JAGAD" langsung ke panel yang
   sudah termuat penuh, di puncak dorongan kamera, dengan crossfade 3 frame. Aplikasi tidak diubah.
6. **S09 baru:** empat jendela UI hidup, masing-masing memutar potongan rekaman aslinya. Layar penuh terakhir menjadi
   jendela pertama.
7. **Narasi tidak berubah.** Hanya titik sinkron visual yang disesuaikan.

## Keputusan yang menunggu pemilik

1. ~~Avatar kecil JAGAD di panel~~ — **diselesaikan** (take 7): brief terbaru melarang avatar karakter dan wajah.
   Aplikasi punya fallback bawaan (badge "AI") saat gambar avatar gagal dimuat; take 7 memakai jalur itu. Avatar asli
   bisa direkam lagi dengan `CAP_JAGAD_FACE=1` bila pemilik menginginkannya.
2. ~~Panel "Skenario deteksi IoT Shield" di Overview~~ — **diputuskan pemilik: disembunyikan** (CSS di stack rekam, take 8).
3. **Lokasi penyimpanan.** Revisi disimpan di `~/SENTINEL-Solo-Commercial` sesuai brief pertama, bukan di
   `~/SENTINEL-Commercial` (V1).
