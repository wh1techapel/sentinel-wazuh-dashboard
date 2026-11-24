# PROJECT BRIEF — SENTINEL Solo Commercial

CP-00, disusun 11 November 2026. Dokumen ini mencatat apa yang ditemukan sebelum produksi dimulai. Proyek ini
dibuat dari awal di `~/SENTINEL-Solo-Commercial`. Proyek lama hanya dibaca dan tidak diubah.

## 1. Tujuan

| Item | Nilai |
|---|---|
| Produk | **SENTINEL**, satu-satunya produk yang diiklankan |
| Tagline | **Security, Without the Noise.** |
| Durasi | 75 detik = **2.250 frame** pada 30 fps (termasuk overlap transisi) |
| Format | 1920 × 1080, 16:9, MP4 H.264 |
| Bahasa | Narasi dan subtitle Bahasa Indonesia |
| Gaya | Cinematic 2D Anime × Professional Technology Commercial |
| Alur | Cyber Threats → Information Overload → SENTINEL → Product Experience → Clarity |
| Audiens | Orang tua dan awam, pelajar, guru, pengunjung pameran, profesional IT, praktisi keamanan, calon mitra |

**Tidak boleh tampil:** logo atau tanda kolaborasi SMK Telkom Purwokerto, IoT Shield sebagai produk kedua, identitas
proyek sekolah di adegan utama, dashboard yang digambar ulang atau dibuat AI, dan klaim fitur yang belum terbukti.

## 2. Proyek lama yang ditemukan

| Folder | Isi | Status | Dipakai di sini sebagai |
|---|---|---|---|
| `~/SENTINEL-Commercial` (V1) | Iklan 55 detik SENTINEL × IoT Shield. Remotion 4.0.538, CP-00–CP-10 selesai 11 Nov 2026. Lab dirender dengan proyeksi 3D ringan ke SVG. UI dari rekaman build -12 | Selesai, final di `out/final/` | Referensi: logo, font, alat QA, sintesis audio, pelajaran QA |
| `~/SENTINEL-Commercial-V2` | Salinan V1 ditambah draf 75 detik (11 Nov 04:19–04:50): naskah `docs/v2/vo-lines-v2.json` (masih memuat IoT Shield dan SMK), sampel suara, perekam UI build -13 | **Belum selesai**, tidak tercatat di status mana pun | Referensi teknis: perekam layar ber-*time dilation*, generator data demonstrasi |
| `~/iotshield-film`, `~/iotshield-film-v2` | Film dokumenter IoT Shield 300 detik | Proyek lain | Tidak dipakai |

Catatan:
- Stack rekam V2 (`sentinel-commercial-v2-capture`, 127.0.0.1:9446) **masih berjalan**. Stack ini sekali pakai dan
  terisolasi, dan tidak saya hentikan karena milik proyek lain. Proyek ini memakai stack rekamnya sendiri.
- Draf V2 tidak dilanjutkan karena brief baru melarang IoT Shield dan SMK. Hanya alatnya yang dipelajari.

## 3. Logo resmi SENTINEL

| Berkas | Ukuran | SHA-256 (awal) | Keterangan |
|---|---|---|---|
| `public/assets/originals/brand/sentinel-wordmark.svg` | 1438 × 191 | `d7c9fb1f…` | Wordmark pemilik (putih/es, goresan membulat), PNG tertanam. **Identik** dengan `frontend/public/sentinel-wordmark.svg` di source SENTINEL |
| `…/sentinel-wordmark-1438-from-svg.png` | 1438 × 191 RGBA | `e0d7b502…` | PNG dari SVG yang sama, dipakai untuk render |
| `…/sentinel-wordmark.png` | 840 × 107 RGBA | `c0ede522…` | Versi kecil |
| `…/sentinel-monogram.svg` | 64 × 64 | `c8a4d454…` | Monogram "S" (ikon rail dan favicon aplikasi) |

Checksum lengkap ada di `public/assets/originals/SHA256SUMS`. Semua cocok dengan berkas V1 yang sudah diverifikasi.
Aturan: rasio dan bentuk logo dikunci di kode; logo tidak diwarnai ulang, tidak dimiringkan, dan tidak dijadikan
elemen UI.

## 4. Versi aplikasi

- **Produksi menjalankan build `2e59b5f-13`.** Diverifikasi dengan `docker inspect`: kontainer
  `project-sentinel-sentinel-frontend-1` dan `-backend-1` memakai image `project-sentinel-{frontend,backend}:2e59b5f-13`.
- Source: `~/sentinel-migration/src`, branch `detection-scenarios`, commit `4b9d7c1`.
- Produksi **tidak disentuh**. Rekaman memakai stack sekali pakai dengan image yang sama dan data demonstrasi (CP-07).

## 5. Teknologi video sebelumnya

| Komponen | Versi / isi | Status |
|---|---|---|
| Remotion | 4.0.538, React 19.3.1, rspack | Tersedia (dipin, zod di-override ke 4.6.7) |
| Paket Remotion terpasang | `paths`, `captions`, `media`, `fonts`, `media-utils` | Tersedia |
| Paket yang perlu ditambah | `@remotion/motion-blur`, `@remotion/noise`, `@remotion/transitions` (4.0.538) | Dipasang di CP-06 bila dipakai |
| Toolbox Docker `iotshield-film:tools` | Node 24.21.0, FFmpeg 5.1.9, Python 3.11 (`/opt/py`: numpy, scipy, soundfile, edge-tts, faster-whisper) | Tersedia. Dipakai lewat `tools/run.sh` dengan batas CPU/RAM |
| Browser untuk render | chrome-headless-shell milik Remotion | Tersedia |
| Otomasi browser | `mcr.microsoft.com/playwright/python:v1.49.1-noble` | Tersedia |
| Data demonstrasi | `node:24.21.0-bookworm-slim` | Tersedia |
| Skill Remotion resmi | 12 skill terpasang sebagai plugin: best-practices, markup, maps, captions, render, multimedia, docs, studio, create, saas, interactivity, upgrade | Tersedia, tidak perlu instalasi |
| Host | 12 CPU, 14 GB RAM, disk sisa **21 GB** | Rekaman frame 3200×1800 harus dihapus setelah di-encode |

## 6. Audit aset

| Aset | Sumber | Keputusan |
|---|---|---|
| Wordmark dan monogram SENTINEL | Pemilik, sama dengan aplikasi | **Dipakai** tanpa diubah |
| Font Inter, JetBrains Mono (OFL), Archivo (OFL) | Dipakai aplikasi / V1 | **Dipakai** untuk teks film |
| Rekaman UI build -12 (V1) | V1 | **Tidak dipakai.** Produksi sekarang -13. Rekam ulang di CP-07 |
| Perekam V2 (`record_v2.py`) | V2 | **Diadaptasi.** Rekaman asli dengan jam halaman diperlambat (K = 0,2) agar hasilnya 30 fps mulus, tanpa mengubah logika aplikasi |
| Generator data demonstrasi (`make-fixture.mjs`) | V1/V2 | **Diadaptasi.** Alamat IP dokumentasi RFC 5737, lokasi tetap, tanpa data pribadi |
| Ilustrasi lab V1 | V1 | **Tidak dipakai.** Isinya lab IoT Shield, dan gayanya proyeksi 3D, bukan anime 2D |
| Logo SMK Telkom Purwokerto | V1 | **Dilarang** di proyek ini, tidak disalin |
| Musik dan SFX sintesis V1 | V1 | Tekniknya dipakai ulang (numpy, tanpa sampel pihak ketiga). Komposisinya baru |
| Sampel suara V2 | V2 | Referensi pemilihan suara di CP-09 |
| Alat QA V1 (`qa_video.sh`, `verify_captions.py`, `stills.mjs`) | V1 | Diadaptasi |

## 7. Temuan yang memengaruhi cerita

1. **JAGAD AI berbasis aturan, bukan model AI.** `frontend/src/utils/risk.js` menulis "Skor dihitung dengan aturan
   terprogram, bukan model AI". Tidak ada AI generatif, prediksi, atau respons otomatis. Narasi harus mengikuti ini.
2. **SENTINEL tidak mendeteksi.** Deteksi dilakukan Wazuh. SENTINEL membaca alert Wazuh dan menyajikannya.
3. **Pelacakan aktivitas nyata ada.** Halaman Penyerang menampilkan jejak per IP (grafik aktivitas, event terbaru
   dengan waktu, service, teknik MITRE, agent tujuan). Security alerts punya pencarian, filter, dan panel detail log.
   Detail di `FEATURE-AUDIT.md`.
4. **Panel "Skenario deteksi IoT Shield" ada di Overview build -13.** Panel ini bagian dari UI asli dan selalu
   tampil. Ini bertentangan dengan larangan menampilkan IoT Shield. Rencana sementara: kamera tidak berhenti di
   panel itu. Keputusan akhir ada di pemilik (lihat `FEATURE-AUDIT.md` §4).
5. **Agents tidak menampilkan status koneksi.** Halaman Agents sendiri menulis bahwa SENTINEL tidak menerima status
   koneksi agent. Agents tidak masuk alur utama.

## 8. Batasan produksi

- **Arah visual (revisi 11 Nov 2026): product-first.** Tidak ada karakter, manusia, siluet, tangan, wajah, maskot,
  atau ruang kerja. UI asli SENTINEL adalah pusat perhatian. Arah "cinematic 2D anime" berkarakter dibatalkan pemilik;
  lihat `REVISION-AUDIT.md` dan `ART-DIRECTION.md`. Grafis non-UI (berita, aliran aktivitas) dibuat dengan kode
  sebagai grafis editorial atau teks data mentah.
- **Narasi:** edge-tts tidak berlisensi untuk publikasi luas. Jika dipakai, statusnya guide voice dan ditandai
  sementara.
- **Musik:** komposisi orisinal hasil sintesis, tanpa sampel pihak ketiga.
- **Berita:** cuplikan TV tidak dipakai karena tidak ada lisensi. Grafis editorial dibuat orisinal dari sumber yang
  diverifikasi, tanpa logo atau branding media.
- **Produksi tidak diakses.** Tidak ada perubahan pada aplikasi demi video.

## 9. Rencana checkpoint

| CP | Isi | Gerbang |
|---|---|---|
| 00 | Brief ini | — |
| 01 | `MOTION-REFERENCES.md` | — |
| 02 | `FACT-CHECK.md`, `FEATURE-AUDIT.md` | Lapor bila fitur penting tidak ada |
| 03 | `STORYBOARD.md`, `VOICEOVER-SCRIPT.md`, `SHOT-LIST.md`, `TIMELINE.json` | — |
| 04–05 | `ART-DIRECTION.md`, styleframe, `CAMERA-CHOREOGRAPHY.md` | — |
| 06–07 | Aset dan rekaman dashboard asli | — |
| 08 | Animatic 75 detik + 4 preview transisi | Digantikan revisi CP-R01–R08 |
| R05 | Preview 00:12–00:25 + satu transisi antarhalaman dashboard | **Persetujuan pemilik sebelum integrasi dan render final** |
| 09–11 | Audio, render final, QA, serah terima | Setelah persetujuan |

Progres dicatat di `PRODUCTION-STATUS.md` (root proyek).
