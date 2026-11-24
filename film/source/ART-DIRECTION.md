# ART DIRECTION — SENTINEL 90 detik: FROM NOISE TO CLARITY (CP-02)

Revisi 11 November 2026 (arsip 75 detik: `docs/archive-75s/ART-DIRECTION.md`). Premium 2D motion graphics untuk iklan
SaaS keamanan enterprise: tipografi kinetik sinematik, penceritaan berbasis data, animasi UI asli, transisi mulus.

## 1. Prinsip

1. **Dari kebisingan ke kejernihan.** Paruh pertama padat (angka, kasus, ribuan catatan) → paruh kedua makin lapang (UI asli
   yang tertata) → penutup hampir kosong (logo + tagline).
2. **Tanpa manusia.** Tanpa karakter, siluet, tangan, wajah, maskot, avatar, foto stok, model 3D, ruang kerja. Kursor dan
   cincin klik adalah satu-satunya jejak pengguna.
3. **Produk asli.** UI = rekaman aplikasi SENTINEL build `2e59b5f-13` dengan data demonstrasi berlabel. Grafis non-UI tidak
   pernah menyerupai dashboard: S01–S02 grafis editorial/data, S03 teks log mentah berlabel ilustrasi.
4. **Presisi, bukan efek.** Keindahan dari komposisi, ruang kosong, tipografi, cahaya, dan kehalusan gerak 60 fps. Tanpa
   hologram, glitch, partikel dekoratif, atau glow yang menutupi teks.

## 2. Palet (identitas SENTINEL)

| Peran | Warna | Dipakai untuk |
|---|---|---|
| Panggung terdalam | `#02050d` → `#0a1733` (radial) | S03 akhir, S04, penutup |
| Navy editorial | `#050d20` → `#0d1f42` (radial), grid titik `#BDE8F5` 7% | S01–S02 |
| Navy SENTINEL | `#0B1F42` `#0F2854` `#0C2148` | Sama dengan aplikasi |
| Aksen | `#1C4D8D`, `#4988C4` | Garis, label proses log |
| Es | `#BDE8F5`, `#EEF3FA` | Kicker, angka, garis ukur |
| Cahaya | `#5FD8F5` → `#B9F1FF` | **Hanya** cahaya: garis cahaya, kilau ilustrasi, kepala garis ukur |
| Ancaman | `#FF5E62`, `#FF8A80` | **Hanya** data ancaman/kerugian: Rp144,82 miliar, grid nasabah, baris log mencurigakan |
| Teks netral | `#F1F5F9`, `#CBD5E1`, `#94A3B8` | Badan, label, kredit sumber (sama dengan aplikasi) |

Tanpa gradien dekoratif; gradien hanya sebagai jatuhan cahaya (vignette, panggung).

## 3. Tipografi

| Keluarga | Peran |
|---|---|
| Archivo 700, lebar 80% | Angka hero (150–200 px), judul editorial (600, lebar 85%, 64 px) |
| Inter 500–600 | Label (27 px), callout (36 px), subtitle, deskriptor logo |
| JetBrains Mono 400–500 | Kicker (21–24 px, *tracking* 0,22–0,3 em), kredit sumber (15 px), log, label ilustrasi |

Angka memakai `tabular-nums` agar hitungan naik tidak bergetar. Format Indonesia: `403.990.813`, `5,16 miliar`, `Rp144,82`.
Margin 140 px. Zona aman subtitle: y ≥ 900 px dikosongkan dari teks penting.

## 4. Bahasa visual per adegan

| Adegan | Wujud | Aturan |
|---|---|---|
| S01 | Buku besar data: kicker, angka hero, label, kredit. Siluet Indonesia matriks titik | Tiap angka berdiri sendiri dengan sumbernya; tanpa grafik tren. Kilau titik = ILUSTRASI |
| S02 | Kartu editorial + grid satuan 6.609 kotak | Coral hanya pada kerugian dan nasabah terdampak. Tanpa logo bank/media, tanpa tersangka |
| S03 | Aliran log mentah tiga kolom | Tanpa bingkai aplikasi atau logo. Label "Ilustrasi aktivitas jaringan" |
| S04 | Panggung navy terdalam, satu garis cahaya, wordmark resmi | Logo tidak diubah bentuk/warna/proporsi |
| S05–S08 | Rekaman UI asli layar penuh, kamera virtual | Satu sorot fokus tipis per fitur bila perlu; label "Tampilan SENTINEL — Data Demonstrasi" |
| S09 | Empat jendela UI hidup → panggung kosong → logo + tagline | Sudut 14 px, bingkai `#1C4D8D`, bayangan lembut |

## 5. Mikrointeraksi dan label

| Elemen | Spesifikasi |
|---|---|
| Kursor | Panah putih bergaris navy 26 px; posisi dari jejak mouse nyata take 9 |
| Cincin klik | `#BDE8F5`, 0,23 s, 10 → 36 px sambil memudar |
| Label data demo | "Tampilan SENTINEL — Data Demonstrasi", kanan bawah, JetBrains Mono, selama UI tampil |
| Label ilustrasi | "ILUSTRASI" (kilau peta S01), "Ilustrasi aktivitas jaringan" (S03) |
| Disclaimer S02 | "Ilustrasi editorial dari sumber publik · SENTINEL tidak terkait dengan kasus ini" |

## 6. Cahaya dan atmosfer

Satu motif cahaya: **garis cyan tipis** — lahir dari catatan terpilih (S03), membuka logo (S04), menyapu ke login (T5),
kembali di penutup. Grain 4–5% dan vignette hanya di panggung non-UI. UI yang diperbesar tanpa grain.

## 7. Dilarang (dicek setiap render)

Lihat `STORYBOARD.md` "Yang sengaja tidak ada" dan `QA-REPORT.md`.
