# CAMERA CHOREOGRAPHY — SENTINEL 90 detik (CP-04)

Revisi 11 November 2026 (arsip 75 detik: `docs/archive-75s/CAMERA-CHOREOGRAPHY.md`). Waktu = detik film; master 60 fps.
Semua kurva dihitung per frame sebagai fungsi deterministik waktu (Remotion merender tiap frame terpisah), sehingga tidak
ada animasi runtime/CSS transition.

## 1. Prinsip (riset) → penerapan

| Prinsip | Rujukan | Penerapan di film ini |
|---|---|---|
| Transisi sebagai hubungan, bukan preset | Remotion `@remotion/transitions` (`<TransitionSeries>` + preset timing; MOTION-REFERENCES B2–B3) | Preset fade/slide/wipe **tidak** dipakai. Setiap transisi adalah gerak kamera kontinu atau elemen bersama di satu ruang kamera |
| *Shared element* / layout animation | Motion `layout`/`layoutId`: elemen baru dengan id yang sama "beranimasi keluar dari" elemen lama memakai transform (translate+scale), dengan koreksi skala anak; transisi milik elemen tujuan | Satu identitas diinterpolasi antara geometri lama dan baru oleh satu jam: kata **"miliar"** (T1), garis seleksi → garis cahaya (T3), wordmark film → wordmark login (T5), layar JAGAD → jendela highlight (T10) |
| Match cut grafis | StudioBinder (MOTION-REFERENCES B11) | T1: posisi, ukuran, font kata "miliar" identik di kedua adegan (komponen `HeroFigure` yang sama) |
| Dolly / dorong-tembus dengan parallax | B12–B14, "1917" | T2: dua bidang kedalaman (kartu D=1, aliran D=3); perbesaran tiap bidang = D/(D−T) |
| Zoom di ruang logaritma | Google Earth Studio "logarithmic altitude" (B8), Powers of Ten (B10) | Skala kamera diinterpolasi sebagai ln s (`camAt`) |
| Kecepatan kontinu | Graph editor (B19), slow-in/slow-out (B18) | Spline Hermite monoton (Fritsch–Carlson): tidak ada patahan kecepatan di keyframe tengah; berhenti hanya di keyframe `stop` |
| *Interface-driven camera* | Material motion (B20) | Pada UI, kamera mengikuti kursor nyata dengan jeda 8–12 frame (60 fps); kamera tidak mendahului klik |
| *Controlled focus* | Defocus transition (B13) | Fokus ditarik ke bidang yang dibaca (T2), informasi lain diredupkan + blur ringan (S03), teks yang harus dibaca tidak pernah diblur |
| Spring | Remotion `spring()` (B1) | Hanya untuk mikro-respons UI (cincin klik, tekan tombol). Kamera memakai bezier/Hermite agar tanpa overshoot |

## 2. Batas gerak

| Aturan | Batas |
|---|---|
| Zoom UI | ≤ 1,6× (rekaman 3200×1800 = 1 piksel sumber per piksel output pada 1,6×); tanpa kemiringan 3D |
| Laju zoom di luar transisi | ≤ 0,35 ln/s |
| Pan pada teks yang harus dibaca | ≤ 9 px/frame pada 30 fps = **≤ 4,5 px/frame pada 60 fps** (≤ 270 px/s) |
| Tahan sebelum kata yang dirujuk | ≥ 0,75 s, *drift* tetap ada |
| Tidak ada frame beku | Setiap tahan punya gerak sisa: dorongan editorial 4,5% (S01–S02), napas logo (S04/S09), hanyut kolom (S03) |
| Roll, guncangan, glitch | Tidak ada |
| Potongan keras | Satu potongan tersembunyi (T8, puncak dorongan ke tombol JAGAD) |

Kurva: `standard` 0.45,0,0.55,1 · `glide` 0.33,0,0.15,1 · `out` 0.16,1,0.3,1 · `inQuick` 0.7,0,0.84,0 · `breath`
0.25,0,0.35,1 · `drift` = 60% linear + 40% breath (`src/lib/motion.ts`).

## 3. Kamera per adegan

| Adegan | Kamera | Nilai |
|---|---|---|
| S01–S02 | Kamera editorial bersama (`EdCam`): dorongan sangat pelan di sekitar pusat layar | skala 1,000 → 1,045, 0–26,7 s, `drift`. Latar grid titik ikut 45% (parallax) |
| S01 | Tilt buku besar 2023/2024 → 2025 | 940 px dalam 1,07 s (8,78–9,85), *smoothstep*; peta Indonesia parallax 0,22 lalu memudar |
| S03 | Kamera aliran (titik fokus + ln s) | dolly 1,00 → 1,45 (25,37–26,62) → 1,52 (28,8) → 1,98 (31,41, blok tepat di tengah) → 2,04 (32,7) → 2,72 (34,31) → 2,80 (35,21) |
| S04 | Napas logo | 0,95 → 1,00 (36,30–38,90, `drift`), tepat 1,00 di awal sapuan |
| S05–S08 | Kamera UI dari kotak elemen nyata take 9 | Lihat §3b |
| S09 | Mundur kontinu lalu napas penutup | 1,0 → 0,92 (highlight), 0,96 → 1,01 (logo+tagline) |

## 3b. Kamera UI take 9 (S05–S08) — dihitung dari kotak elemen nyata

Perekam take 9 mencatat kotak elemen (KPI, pil LIVE, baris IP, panel detail Penyerang, kotak cari, baris alert, Log Detail,
panel/jawaban JAGAD) tepat pada penanda klik/hover. `src/v90/UIStage90.tsx` (`buildCam`) mengubahnya menjadi keyframe:
pusat = pusat kotak, zoom = sebesar mungkin hingga kotak + margin muat (maks 1,6×; sumber 4096 px = 1:1 di keluaran 2560 px
pada 1,6×), lalu dijepit agar tepi rekaman tidak terlihat. Kalibrasi T5 dari kotak wordmark intro login: pusat (960,2; 391,2),
zoom 1,543 (sama dengan film 75 detik yang disetel manual).

Pelajaran (QA): penanda `click_row` membawa teks baris dengan nama `row`, yang terbaca sebagai kotak dan menghasilkan satu
keyframe NaN → kamera rusak 67,9–71,9 s (frame jatuh ke tampilan tanpa transformasi). Kini `mb()` hanya menerima kotak numerik
dan `buildCam` menolak keyframe tak-hingga.

| Film (s) | x | y | zoom | |
|---:|---:|---:|---:|---|
| 38.724 | 960 | 391 | 1.543 |  |
| 39.644 | 960 | 391 | 1.543 |  |
| 40.394 | 960 | 540 | 1.500 |  |
| 40.841 | 960 | 552 | 1.600 |  |
| 42.402 | 960 | 638 | 1.600 |  |
| 43.690 | 960 | 675 | 1.600 |  |
| 43.990 | 960 | 675 | 1.600 | stop |
| 44.392 | 960 | 540 | 1.450 |  |
| 45.605 | 960 | 540 | 1.060 |  |
| 46.355 | 960 | 540 | 1.000 |  |
| 47.378 | 1129 | 161 | 1.126 |  |
| 48.356 | 1429 | 55 | 1.550 |  |
| 48.956 | 1421 | 61 | 1.550 |  |
| 49.714 | 980 | 560 | 1.080 |  |
| 51.555 | 845 | 800 | 1.300 |  |
| 52.788 | 1109 | 662 | 1.500 |  |
| 53.914 | 1139 | 662 | 1.500 |  |
| 54.501 | 1639 | 442 | 1.500 |  |
| 55.580 | 1639 | 467 | 1.550 |  |
| 56.580 | 1639 | 473 | 1.550 |  |
| 58.131 | 1639 | 1007 | 1.500 |  |
| 59.723 | 1639 | 930 | 1.580 |  |
| 60.965 | 1639 | 970 | 1.500 |  |
| 62.060 | 1639 | 467 | 1.450 |  |
| 62.485 | 1639 | 477 | 1.450 |  |
| 63.385 | 1010 | 560 | 1.060 |  |
| 64.024 | 960 | 540 | 1.000 |  |
| 64.811 | 1564 | 545 | 1.450 |  |
| 66.576 | 1564 | 555 | 1.450 |  |
| 67.928 | 1109 | 741 | 1.141 |  |
| 68.947 | 1109 | 634 | 1.141 |  |
| 70.500 | 1032 | 1066 | 1.275 |  |
| 71.902 | 1109 | 1164 | 1.186 |  |
| 72.736 | 1738 | 802 | 1.600 |  |
| 73.306 | 1680 | 540 | 1.000 |  |
| 74.116 | 1680 | 560 | 1.000 |  |
| 75.666 | 1681 | 480 | 1.600 |  |
| 77.358 | 1681 | 520 | 1.600 |  |
| 78.297 | 1681 | 645 | 1.291 |  |
| 79.756 | 1701 | 669 | 1.479 |  |
| 83.399 | 1701 | 675 | 1.479 |  |

## 4. Transisi (setiap transisi punya hubungan visual)

| ID | Dari → ke | Film (s) | Objek penghubung | Mekanisme | Risiko → mitigasi |
|---|---|---|---|---|---|
| T1 | Statistik → headline | 18,38–19,06 | Kata **"miliar"** | Konteks 2025 keluar ke kiri (selesai sebelum angka baru masuk); `5,16` bergulir ke atas keluar dari mask, `Rp144,82` naik dari bawah ke slot yang sama; "miliar" 0 px bergeser | Kesan menyamakan dua angka → label/kredit tiap angka berganti jelas; konteks lama sudah hilang saat angka baru terbaca |
| T2 | Headline → aktivitas keamanan | 25,37–26,62 | Ruang kamera yang sama | Dorong-tembus: grid kartu (D=1) melewati kamera ke 14×, latar memudar, aliran (D=3) 1 → 1,45× dan blur 7 → 0 px | Glyph raksasa → kartu pudar sebelum 4,2× |
| T3 | Aktivitas → logo | 34,24–35,21 | **Garis seleksi** di bawah catatan terpilih | Garis tumbuh di bawah catatan, lalu meluas menjadi garis cahaya selebar layar; teks memudar; panggung navy terdalam | Mirip "TV mati" → tanpa memipihkan gambar, garis lahir dari elemen nyata |
| T4 | Garis → wordmark | 35,21–36,92 | Garis cahaya | Garis bernapas dan menyempit ke lebar logo; wordmark membuka vertikal tepat saat "SENTINEL" | Logo terdistorsi → rasio 1438:191 dikunci, hanya *clip* vertikal |
| T5 | Logo → login | 38,90–39,60 | **Wordmark** | Sapuan cahaya kiri → kanan membuka halaman login asli; wordmark film menumpuk tepat pada wordmark intro login (kalibrasi bbox take 9, selisih ≤ 1 px), dilepas saat animasi FLIP asli aplikasi mulai | Take baru menggeser posisi → ukur ulang bbox di frame handoff |
| T6 | Login → Overview | 43,9–45,0 | Tombol **Masuk** | Dorong ke tombol, klik nyata, "Akses diberikan" di tengah, mundur (`decel`) saat dashboard terbuka | — |
| T7 | Overview → aktivitas | ±53,8 | Baris IP `203.0.113.24` | Kamera tiba di baris bersama kursor, klik nyata, kamera melanjutkan arah gerak ke panel detail Penyerang | Pan terlalu cepat → ≤ 4,5 px/frame |
| T8 | Aktivitas → Security Alerts | ±63,4 | Tombol *Lihat semua alert* + pil filter IP | Mundur untuk konteks, klik nyata, pil filter terlihat, maju ke tabel | — |
| T9 | Security Alerts → JAGAD AI | ±72,6 | Tombol **Analisis JAGAD** | Dorong ke tombol; potongan tersembunyi di puncak dorongan ke panel yang sudah termuat (intro berwajah dilewati); mundur sampai panel utuh | Lompatan konten → potongan di gerak tercepat + crossfade 3 frame |
| T10 | JAGAD AI → penutup | 81,8–86,9 | Layar JAGAD = jendela 1 | Layar menyusut menjadi salah satu dari empat jendela UI hidup; komposisi lalu disederhanakan sampai panggung kosong | Terlalu ramai → maks 4 jendela, label kecil, satu gerak kamera |
| T11 | Jendela → logo + tagline | 86,9–92,0 | Garis cahaya (motif yang sama dengan T3/T4) | Garis tumbuh di tengah, wordmark membuka saat "SENTINEL", tagline per kata sesuai ucapan | Frame beku di akhir → *drift* sampai frame terakhir |

## 5. Uji wajib sebelum persetujuan

1. Kecepatan normal, 50%, dan frame demi frame di setiap transisi (±0,4 s).
2. Grafik ln s, x, y per frame tanpa patahan kecepatan di keyframe tengah (`tools/cam_qa.py` diadaptasi untuk 60 fps).
3. Pan teks ≤ 4,5 px/frame (60 fps) di luar transisi.
4. Tidak ada tahan tanpa gerak > 0,6 s (freezedetect + inspeksi; hening logo S04 disengaja tetapi tetap ber-*drift*).
5. Selisih piksel logo film vs logo rekaman di frame handoff T5 ≤ 1 px.
6. Tidak ada manusia/wajah/avatar berwajah di frame mana pun.
