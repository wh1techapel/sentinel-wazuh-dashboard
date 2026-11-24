# REVISION AUDIT — dari "cinematic anime" ke "product-first" (CP-R01)

11 November 2026. Pemicu: brief revisi pemilik *"SENTINEL Commercial — Major Visual Direction Revision"*. Semua
karakter manusia dihapus. Iklan menjadi peluncuran produk cybersecurity premium dengan UI asli SENTINEL sebagai pusat.

**Lokasi kerja.** Brief pertama meminta proyek baru `~/SENTINEL-Solo-Commercial` dan melarang menimpa proyek lama,
jadi revisi ini dikerjakan dan disimpan di sini. `~/SENTINEL-Commercial` (V1) dan `~/SENTINEL-Commercial-V2` hanya
diaudit dan tidak diubah.

## 1. Temuan

### 1.1 Proyek ini (`~/SENTINEL-Solo-Commercial`)

| Berkas / aset | Isi | Kategori | Tindakan |
|---|---|---|---|
| `src/art/Analyst.tsx` | Analis anime dari belakang-bahu: kepala, rambut, kacamata, telinga, leher, tangan di keyboard dan mouse | Karakter manusia | **Dihapus** dari source |
| `src/art/RoomLayers.tsx` | Ruang kerja malam: jendela kota, meja, lampu, mug, dua monitor | Adegan ruang kerja yang menjadi fokus | **Dihapus** |
| `src/scenes/Workspace.tsx` | Kamera multiplane ruang kerja + lapisan analis | Adegan berkarakter | **Dihapus** |
| `src/scenes/RoomScenes.tsx` | S02 (analis kewalahan) dan S09 (analis tenang), transisi B/C/H/I berbasis ruang | Adegan berkarakter | **Dihapus** |
| `src/styleframes/RoomFrames.tsx` | Styleframe ruang kerja | Adegan berkarakter | **Dihapus** |
| `src/art/MonitorNoise.tsx` | Log ilustratif + "toast" notifikasi bergaya aplikasi di monitor analis | Bukan manusia, tetapi toast-nya menyerupai UI aplikasi fiktif | Diganti `ActivityStream` tipografis (tanpa chrome aplikasi). Generator baris log dipakai ulang |
| `out/checkpoints/CP04/room-*.png`, `out/checkpoints/CP08/stills{A,B}` | Render styleframe dan frame uji berisi analis | Pratinjau arah yang ditolak | Dipindah ke `out/rejected/anime-direction/` sebagai arsip, tidak dipakai |
| `src/Film.tsx`, `src/Root.tsx` | Merakit S02/S09 berbasis ruang | Bergantung pada adegan berkarakter | Dirakit ulang |

**Dokumen yang bergantung pada karakter:** `STORYBOARD.md` (S02, S09), `SHOT-LIST.md` (SH06–SH08, SH22–SH24),
`CAMERA-CHOREOGRAPHY.md` (§1.3 multiplane, Transisi B, C, H, I), `TIMELINE.json` (aset dan visual S02/S09),
`VOICEOVER-SCRIPT.md` (titik sinkron "analis di depan layar"), `PROJECT-BRIEF.md` §8 (strategi karakter),
`MOTION-REFERENCES.md` keputusan 7–9 (multiplane ruang, karakter *on twos*, nada kulit ketiga). Semua direvisi di CP-R02
dan CP-R03.

**Narasi:** tidak ada kalimat yang menyebut atau membutuhkan tokoh. Kata "kita" tetap dipakai sebagai sapaan kepada
penonton.

**Transisi yang bergantung pada karakter atau ruang:** B (titik peta → bokeh monitor analis), C (dolly lewat bahu
analis), H (UI → monitor di ruang kerja), I (monitor ruang → garis cahaya). Semuanya dirancang ulang.

### 1.2 Proyek lama (hanya diaudit)

| Proyek | Temuan |
|---|---|
| `~/SENTINEL-Commercial` (V1) | Tidak ada karakter manusia. Isinya lab perangkat (rak, MikroTik, Mini PC, Pi, ESP32, laptop) dan UI build -12. Kata "tangan" hanya muncul sebagai istilah gaya gambar ("garis tangan") |
| `~/SENTINEL-Commercial-V2` | Salinan V1, sama |

## 2. Yang dipertahankan karena tidak bertentangan

| Bagian | Alasan |
|---|---|
| Cek fakta dan kartu berita S01 (`FACT-CHECK.md`, `S01News.tsx`) | Grafis editorial tanpa manusia. Diperhalus dengan match cut |
| Peta Indonesia (Natural Earth) | Hanya sebagai infografis di kartu BSSN, berlabel ilustrasi. Perjalanan "menukik" ke ruang analis dihapus |
| Rekaman UI nyata build 2e59b5f-13 (take 3) | Inti iklan product-first. Take 3 memakai cache hangat, sehingga peta Overview sudah termuat saat dashboard muncul |
| Logo reveal dari garis cahaya + sapuan ke login asli | Sesuai brief revisi (S03, S04) |
| Kamera UI, kursor dari jejak mouse asli, label data demonstrasi | Sesuai |
| Narasi dan audit fitur | Tetap berlaku; waktu disesuaikan bila perlu |

## 3. Aturan baru yang diperiksa di setiap render

1. Tidak ada karakter, manusia, siluet, tangan, wajah, maskot, atau avatar buatan.
2. Tidak ada ruang kerja atau meja komputer sebagai fokus.
3. Tidak ada UI fiktif yang menyerupai dashboard. Data di S02 tampil sebagai teks log mentah, tanpa chrome aplikasi.
4. Tidak ada hologram atau efek yang mengganggu keterbacaan UI.
5. UI asli SENTINEL adalah pusat perhatian di S04–S09.

Catatan: avatar bulat JAGAD (`jagad-face.png`) adalah bagian dari UI asli aplikasi. Itu bukan karakter buatan iklan
dan tidak diubah. Namun karena wujudnya wajah, ia hanya tampil sekilas di intro JAGAD, yang dipercepat 2×. Pemilik
bisa memutuskan bagian ini dipotong.
