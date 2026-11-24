# ART DIRECTION — Premium Product-First Cybersecurity Commercial (CP-R02)

Revisi 11 November 2026. Menggantikan arah "cinematic 2D anime" (dibatalkan pemilik, lihat `REVISION-AUDIT.md`).

## 1. Prinsip

1. **SENTINEL adalah tokoh utamanya.** Dari detik 25 sampai 71, yang terlihat adalah aplikasi asli: rekaman nyata
   build 2e59b5f-13, interaksi nyata, data demonstrasi berlabel.
2. **Tidak ada manusia.** Tanpa karakter, siluet, tangan, wajah, maskot, avatar buatan, foto stok, atau model 3D.
   Satu-satunya "jejak pengguna" adalah kursor dan cincin klik, yang merupakan bagian dari antarmuka.
3. **Presisi, bukan efek.** Keindahan datang dari komposisi, ruang kosong, tipografi, cahaya, dan kehalusan gerak.
   Blur, glow, dan zoom dipakai seperlunya dan tidak pernah mengorbankan keterbacaan.
4. **Kredibel.** Grafis di luar aplikasi (berita, aliran aktivitas) tampil sebagai grafis editorial atau teks data
   mentah. Bentuknya tidak pernah menyerupai dashboard tiruan.

Pengaruh anime hanya tersisa di color grading, pencahayaan sinematik, atmosfer latar (grain halus, vignette, kedalaman
fokus), dan komposisi cahaya. Tidak ada lagi ilustrasi tokoh.

## 2. Palet

| Peran | Warna | Dipakai untuk |
|---|---|---|
| Panggung terdalam | `#040A17` → `#071226` | Latar logo dan penutup |
| Navy SENTINEL | `#0B1F42`, `#0F2854`, `#0C2148` | Latar editorial, kartu, bidang data (sama dengan aplikasi) |
| Aksen | `#1C4D8D`, `#4988C4` | Garis grid, bingkai, aksen tipografi |
| Es / putih kebiruan | `#BDE8F5`, `#EEF3FA` | Judul, angka, garis fokus |
| Cahaya | `#5FD8F5` → `#B9F1FF` | **Hanya** sebagai cahaya: garis cahaya, sorot fokus |
| Ancaman | `#FF5E62`, `#FF8A80` | **Hanya** pada data ancaman: kerugian, anomali, aktivitas mencurigakan |
| Teks netral | `#F1F5F9`, `#CBD5E1`, `#94A3B8` | Teks badan, kredit (sama dengan aplikasi) |

Tanpa gradien dekoratif. Gradien hanya muncul sebagai jatuhan cahaya (vignette, pendar garis cahaya).

## 3. Tipografi

| Keluarga | Peran | Catatan |
|---|---|---|
| Archivo (lebar 78–86%) | Judul berita, angka besar, tagline | Kondensasi memberi kesan editorial |
| Inter | Teks badan, label jendela, subtitle | Sama dengan UI SENTINEL, sehingga grafis dan produk menyatu |
| JetBrains Mono | Tanggal, kicker, IP, stempel waktu, aliran log, kredit sumber | Sama dengan UI SENTINEL |

Grid 12 kolom, margin 140 px, garis dasar 8 px. Judul rata kiri. Kredit sumber selalu di baris dasar yang sama.

## 4. Bahasa visual per babak

| Babak | Wujud | Aturan |
|---|---|---|
| S01 Berita | Kartu editorial di bidang navy dengan grid halus | Angka dan tanggal sebagai pahlawan. Match cut tipografis antar-kartu. Peta Indonesia hanya infografis berlabel ilustrasi |
| S02 Masalah | **Aliran aktivitas**: baris log mentah (monospace) dalam kolom rapi, bergerak terstruktur | Tanpa jendela aplikasi, logo, atau notifikasi bergaya produk. Satu pola mencurigakan disorot coral, sisanya memudar |
| S03 Reveal | Panggung navy terdalam, satu garis cahaya, wordmark resmi | Logo tidak diubah bentuk, warna, atau proporsinya |
| S04–S08 Produk | Rekaman UI asli, layar penuh, zoom maks 1,6× | Tanpa kemiringan 3D. Satu sorot fokus tipis per fitur bila perlu (anotasi, bukan elemen UI) |
| S09 Highlights | Empat **jendela UI hidup** (klip rekaman yang bergerak) di panggung navy | Sudut 14 px, bingkai `#1C4D8D`, bayangan lembut, label Inter kecil. Kamera kontinu |
| S10 Penutup | Panggung navy terdalam, wordmark + tagline | Tenang, ruang kosong lebar, tanpa partikel |

## 5. Mikrointeraksi dan anotasi

| Elemen | Spesifikasi |
|---|---|
| Kursor | Panah putih bergaris navy 26 px (skala dasar), bayangan lembut. Posisi dari jejak mouse nyata |
| Cincin klik | Lingkaran `#BDE8F5`, 14 frame, membesar 10→36 px sambil memudar |
| Sorot fokus | Opsional, maks satu per fitur: persegi sudut 10 px, garis `#BDE8F5` 2 px opasitas 60%, digambar dalam 10 frame. Di luar area fokus diredupkan maks 25% |
| Label data demonstrasi | "Tampilan SENTINEL — Data Demonstrasi", kanan bawah, JetBrains Mono 18 px, selama UI tampil |
| Label ilustrasi S02 | "Ilustrasi aktivitas jaringan", gaya dan posisi sama, f352–562 (baris log S02 rekaan, bukan data nyata) |
| Label jendela S09 | Inter 600 22 px `#CBD5E1` di bawah setiap jendela |

## 6. Cahaya dan atmosfer

- Satu motif cahaya yang konsisten: **garis cyan tipis**. Garis ini lahir dari aktivitas yang dipilih di S02, membuka
  logo di S03, menyapu ke login di S04, lalu kembali di penutup.
- Grain film 4–6% dan vignette lembut hanya di panggung non-UI. UI yang diperbesar tidak diberi grain.
- Fokus kamera (blur kedalaman) dipakai untuk memudarkan informasi yang tidak relevan di S02 dan untuk transisi
  dorong-tembus di S01. Teks yang harus dibaca tidak pernah diblur.

## 7. Yang dilarang (dicek di setiap render)

Karakter, manusia, siluet, tangan, wajah, maskot, avatar buatan, foto stok manusia, model 3D manusia; ruang kerja atau
meja sebagai fokus; dashboard tiruan; hologram; glitch berlebihan; guncangan kamera; glow yang menutupi teks; logo SMK
Telkom Purwokerto; IoT Shield sebagai produk.

**Catatan avatar JAGAD (diselesaikan 11 Nov 2026, take 7):** UI asli JAGAD memakai gambar kepala bergaris scanline
(`jagad-face.png`) sebagai avatar. Karena brief melarang wajah dan avatar karakter, stack rekam tidak memuat gambar itu,
sehingga komponen `JAGADAvatar` menampilkan fallback bawaannya sendiri: badge bulat bertuliskan "AI"
(`JAGAD.js:8-20`). Tidak ada kode aplikasi yang diubah. Layar intro JAGAD tetap dilewati lewat potongan transisi G.

**Panel "Skenario deteksi IoT Shield" (diputuskan pemilik 11 Nov 2026, take 8):** panel lab ini disembunyikan di stack
rekam dengan satu aturan CSS (`.scn-panel{display:none}`), sehingga Overview langsung menyambung dari KPI ke peta
Threat Monitor. Tidak ada elemen yang ditambahkan; angka, peta, dan interaksi tetap hasil aplikasi asli.

