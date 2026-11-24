# CAMERA CHOREOGRAPHY — product-first (CP-R03)

Revisi 11 November 2026. Menggantikan koreografi ruang kerja berkarakter. Frame pada 30 fps, koordinat layar 1920×1080
(0,0 kiri atas). Rujukan teknik (B-xx, A-xx) ada di `MOTION-REFERENCES.md`; rujukan product-launch (P-xx) di
addendum yang sama.

## 1. Model kamera

1. **Satu kamera virtual** dengan titik fokus `(x, y)` dan zoom `s`. Zoom dianimasikan sebagai `ln s` (B8, B10).
2. **Kecepatan kontinu (C1):** spline Hermite monoton atas keyframe; berhenti hanya di keyframe `stop`
   (`src/lib/motion.ts`).
3. **Dua bidang untuk dorong-tembus (Transisi B):** kartu berita di jarak `D = 1,0`, aliran aktivitas di `D = 3,0`.
   Kamera maju sejauh `T`, dan perbesaran tiap bidang adalah `D / (D − T)`. Kartu membesar jauh lebih cepat dan melewati
   kamera, sedangkan aliran di belakangnya mendekat pelan. Ini parallax lensa sungguhan, bukan efek zoom datar.
4. **UI adalah bidang datar:** hanya pan dan zoom, maksimal **1,6×** (sumber 3200×1800 = 1 piksel sumber per piksel
   output). Pusat dijepit agar tepi rekaman tidak pernah terlihat. Tanpa kemiringan 3D.
5. **Kamera menunggu mata:** pada UI, kamera mengikuti kursor dengan jeda 4–6 frame, tidak mendahuluinya.

## 2. Aturan gerak

| Aturan | Batas |
|---|---|
| Laju zoom di luar transisi | ≤ 0,35 ln/detik (≈1,4×/detik) |
| Laju zoom di dalam transisi | Rata-rata ≤ 0,69 ln/detik (2×/detik), puncak ≤ 1,1 (3×/detik). Lebih cepat hanya ≤ 10 frame dan hanya di bidang tanpa teks yang harus dibaca |
| Pan pada teks yang harus terbaca | ≤ 9 px/frame (B17) |
| Tahan sebelum kata narasi yang merujuk | ≥ 45 frame, drift ≤ 2 px/frame |
| Gerak besar | Satu per ±8–10 detik. Perpindahan lain lewat cahaya, opasitas, atau fokus (B29) |
| Roll, guncangan | Tidak ada |
| Motion blur | Tidak pada UI, subtitle, label, logo. Hanya pada kartu berita yang sedang lewat dan bidang data saat dorong-tembus |
| Potong keras | Tidak ada potong keras yang terlihat. Satu potongan tersembunyi di Transisi G (di puncak dorongan ke tombol) |

Kurva (cubic-bezier): `standard` 0.45,0,0.55,1 · `glide` 0.33,0,0.15,1 · `depart` 0.55,0,0.85,0.35 ·
`arrive` 0.10,0.45,0.20,1 · `breath` 0.25,0,0.35,1 · `drift` 60% linear + 40% `breath` (tahan logo yang tetap bergerak) · `decel` (Material emphasized) 0.05,0.7,0.1,1.

## 3. Transisi

### A1 — Kartu 1 → Kartu 2: match cut tanggal (f108–120)
| Item | Nilai |
|---|---|
| Titik fokus | Kicker tanggal di (140, 238). Posisi, ukuran, dan font **sama** di kedua kartu |
| Gerak | Kamera tidak berpindah. Digit berputar seperti papan split-flap (tiap karakter 2–4 frame, berurutan kiri→kanan). Elemen kartu 1 lain bergeser 40 px ke kiri dan memudar (8 frame, `standard`), elemen kartu 2 masuk dari kanan 40 px |
| Skala | Push-in kartu 1 berakhir 1,035; kartu 2 mulai 1,000. Dikompensasi agar kicker tidak melompat: kicker di lapisan tetap tanpa skala |
| Objek penghubung | Kicker tanggal |
| Referensi | Match cut grafis (B11), tipografi kinetik (addendum P) |
| Risiko | Putaran digit terasa "gimmick". **Mitigasi:** cepat (12 frame), tanpa blur, tanpa suara berlebihan |

### A2 — Kartu 2 → Kartu 3: match cut "miliar" (f198–214)
| Item | Nilai |
|---|---|
| Titik fokus | Kata *miliar* pada angka besar. Ditempatkan di posisi yang sama di kedua kartu |
| Gerak | `Rp144,82` turun keluar (mask), `> 5` naik masuk di tempatnya. Bidang 6.609 kotak memudar dan peta kecil Indonesia muncul di bingkai yang sama |
| Objek penghubung | Kata *miliar* |
| Risiko | Kesan menyamakan dua angka berbeda. **Mitigasi:** judul dan kredit tiap kartu berganti jelas, angka keduanya tetap terbaca dengan konteksnya |

### B — Judul → aliran aktivitas: dorong-tembus (f300–380)
| Item | Nilai |
|---|---|
| Frame awal/akhir | 300 / 380 |
| Titik fokus | Kata *anomali trafik* pada judul kartu 3, sekitar (520, 450) |
| Posisi kamera | Maju `T` 0 → 0,95 (kartu `D=1`), sedikit bergeser ke titik fokus |
| Skala | Kartu: 1 → 20 (melewati kamera, memudar mulai `M>4`). Aliran (`D=3`): 1,00 → 1,46 |
| Fokus | Awalnya fokus di kartu (aliran blur 10 px, redup 35%). Mulai f330 fokus ditarik ke aliran: blur 10 → 0 px, terang 35% → 100% |
| Easing | `T` dengan `depart` lalu `arrive`. Laju pembesaran aliran ≤ 0,35 ln/detik |
| Objek penghubung | Judul berita (bidang depan) dan aliran aktivitas (bidang dalam) dalam satu ruang kamera |
| Referensi | Object-based / dolly-through (B12, B13), *1917* (B14), pull/push reveal (A4) |
| Risiko | Glyph raksasa melintasi layar. **Mitigasi:** kartu memudar sebelum skala 4×, motion blur hanya pada kartu |

### C — Detail aktivitas → SENTINEL (f555–600)
| Item | Nilai |
|---|---|
| Titik fokus | Catatan terpilih di tengah layar (960, 540) |
| Gerak | Garis seleksi cyan di bawah catatan memanjang ke selebar layar (f555–565, `glide`). Teks catatan memudar (f560–573). Latar ke navy terdalam. Garis tersisa; hening f573–590 |
| Skala | Kamera S02 berakhir 2,6× pada aliran, tanpa gerak tambahan |
| Objek penghubung | Garis seleksi = garis cahaya logo S03 (posisi y = 540) |
| Risiko | Terlalu mirip efek "TV mati". **Mitigasi:** tanpa memipihkan gambar dan tanpa scanline; garis tumbuh dari elemen nyata di frame |

### D — Logo → Login (f735–785)
Sapuan cahaya vertikal kiri→kanan (f735–757, `standard`) membuka halaman login asli di belakangnya. Rekaman ditempatkan
pada zoom 1,54 dan pusat (960, 391,2) sehingga wordmark intro login tepat di bawah wordmark film (lebar ±639 px). Logo
film dilepas dengan crossfade 4 frame di f760 saat FLIP asli mulai. Kamera lalu mengikuti wordmark ke kartu login. Pan
≤ 9 px/frame. **Kalibrasi:** bbox wordmark di frame handoff rekaman diukur ulang untuk setiap take; selisih ≤ 1 px.

### L — Tombol Masuk → Overview (f880–960)
| Item | Nilai |
|---|---|
| Titik fokus | Tombol **Masuk** (kursor tiba ±f890) |
| Gerak | Push 1,58 → 1,6 ke tombol, tahan saat klik nyata (f900) dan cincin klik. "Akses diberikan" (f904) di tengah. Pull-back 1,6 → 1,0 dengan `decel` f912–952, dan Overview terbuka penuh (f946) |
| Kecepatan | 0,47 ln dalam 40 frame = 0,35 ln/detik |
| Objek penghubung | Tombol Masuk → layar sukses → dashboard |

### E — Overview → Activity Tracking (f1170–1230)
Kamera tiba di baris `203.0.113.24` (1,45 → 1,5) bersama kursor. Klik nyata f1200. Kamera melanjutkan arah gerak ke
panel detail Penyerang di kanan (pusat x 1030 → 1280) selama 45 frame, ≤ 9 px/frame. Daftar IP dengan baris terpilih
tetap terlihat di kiri sebagai konteks.

### F — Tracking → Security Alerts (f1440–1530)
Mundur untuk konteks 1,5 → 1,0 (f1440–1486, `standard`). Klik nyata *Lihat semua alert* f1488. Sidebar *Security alerts*
menyala, pil filter IP terlihat. Maju 1,0 → 1,3 ke baris pertama (f1500–1546, `glide`).

### G — Alerts → JAGAD AI, lewat tombol (f1690–1760)
| Item | Nilai |
|---|---|
| Titik fokus | Tombol **Analisis JAGAD** di header Log Detail |
| Gerak | Kamera bergerak ke kanan-atas searah kursor, push 1,36 → 1,6 ke tombol (f1690–1712). Klik nyata f1710 |
| Potongan tersembunyi | f1716: rekaman melompat dari klik ke panel JAGAD yang **sudah selesai dimuat**. Layar intro (berisi avatar berwajah) dan animasi spread tidak ditampilkan. Potongan jatuh di puncak dorongan dengan tombol memenuhi area fokus, lalu kamera mundur 1,6 → 1,24 (f1713→f1745) sampai panel JAGAD terbingkai utuh (sambutan di atas, chip di bawah, klik Risk Score terlihat), kemudian dorong pelan ke jawaban Risk Score (s 1,6 di f1780) yang muncul di tengah gerak. Ini potongan edit biasa; tidak ada UI yang diubah |
| Arah | Tetap ke kanan: panel JAGAD ada di sisi kanan layar |
| Risiko | Lompatan konten terlihat. **Mitigasi:** potongan di frame dengan gerak tercepat, crossfade 3 frame |

### H — JAGAD → Product Highlights (f1935–2010)
Kamera mundur dari panel JAGAD (1,6) ke layar penuh (1,0) di f1962. Laju di f1962 sama dengan awal fase berikut.
Setelah itu seluruh layar menyusut menjadi **jendela 1** (skala 1,0 → 0,44, ke posisi kiri atas komposisi) dengan
sudut membulat dan bingkai tipis yang muncul bertahap. Jendela 2–4 masuk berurutan (selang 8 frame, geser 24 px +
opasitas, `decel`). Kamera terus mundur sangat pelan (0,35 ln/detik → 0) sampai f2100.

### I — Highlights → Closing (f2084–2140; dimajukan 12 frame di CP-R06)
Jendela meredup (opasitas 1 → 0,12) dan mundur ke kedalaman (skala 1 → 0,95) f2084–2122. Satu garis cahaya tumbuh di
tengah (y = 500) dari f2106. Wordmark membuka dari garis f2128–2156, bersamaan dengan suara "SENTINEL". Tagline f2162–2186, bersamaan dengan suara tagline. Push-in 0,962 → 1,012 (`drift`, logo dan tagline sebagai satu kesatuan) sampai
f2250, tanpa frame beku.

## 4. Gerak di dalam adegan

| Adegan | Gerak | Nilai |
|---|---|---|
| S01 kartu | Push-in pelan | +0,035 ln per kartu, `standard` |
| S02 | Dolly-in ke kolom tengah, lalu ke satu catatan | 1,0 → 1,9 (f380–520), 1,9 → 2,6 (f520–560), `glide`. Aliran melambat dari 2,2 ke 0,15 baris/frame |
| S03 | Napas logo | 0,95 → 1,0, `drift` (tepat 1,0 di f735 untuk handoff ke wordmark login) |
| S04–S08 | UI mengikuti kursor | Lihat `src/scenes/UIStage.tsx` (`UI_CAM`) |
| S09 | Pull-back komposisi | 1,0 → 0,92, `breath` |
| S10 | Napas penutup | 0,965 → 1,012, `drift` |

## 5. Uji wajib sebelum persetujuan (CP-R05)

1. Kecepatan normal, 50%, dan frame demi frame di setiap transisi (±20 frame).
2. Grafik `ln s`, `x`, `y` per frame: tanpa patahan kecepatan di keyframe tengah.
3. Pan teks ≤ 9 px/frame di luar transisi.
4. Luminans rata-rata per frame tanpa lompatan > 8%, kecuali hening yang disengaja di f565–590.
5. Selisih piksel logo film vs logo rekaman di f760 ≤ 1 px.
6. Tidak ada manusia, wajah, atau avatar berwajah di frame mana pun (intro JAGAD dilewati; avatar panel = badge "AI" bawaan, take 7).
