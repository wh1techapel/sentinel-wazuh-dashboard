# ALIGNMENT REPORT — VO ElevenLabs "Roger" (CP-00)

Dibuat oleh `tools/v90/build_alignment.py`. Timing utama: **forced alignment CTC** dengan
`indonesian-nlp/wav2vec2-large-xlsr-indonesian (Apache-2.0) + torchaudio 2.5.1+cpu forced_align, frame 20.0 ms` terhadap naskah referensi. Verifikasi transkrip dan timing kedua: **faster-whisper large-v3**
(MIT; int8, `language=id`, `word_timestamps=True`). Cek independen berbasis sinyal: `ffmpeg silencedetect` (-40 dB, 0,12 s).
Data mentah: `w2v-forced-alignment.json`, `whisper-large-v3.json`, `silences.json`.

> Catatan lisensi: alignment pertama memakai torchaudio MMS_FA, yang bobotnya berlisensi CC-BY-NC 4.0 (non-komersial).
> Karena ini iklan, timing produksi diganti dengan model Apache-2.0 di atas; hasil MMS disimpan hanya sebagai riwayat
> pembanding di `superseded/` (selisih awal kata vs model baru: median +0.020 s, rata-rata |Δ| 0.015 s).

Semua waktu di laporan ini = **waktu VO** (detik dalam berkas MP3). Waktu film = waktu VO + 0,80 s (`src/v90/time.ts`).

- Kata naskah: 183; kata yang cocok dengan Whisper: 169
- Selisih awal kata alignment − Whisper: median +0.188 s, rata-rata |Δ| 0.234 s, |Δ| ≤ 0,10 s: 12/169, |Δ| ≤ 0,20 s: 87/169

## Cek sinyal: awal kalimat vs akhir jeda (silencedetect)

| ID | Awal (alignment) | Akhir jeda | Δ |
|---|---:|---:|---:|
| L02 | 8.121 | 8.058 | +0.063 |
| L03 | 15.162 | 15.165 | -0.003 |
| L04 | 17.722 | 17.700 | +0.022 |
| L05 | 21.382 | 21.387 | -0.005 |
| L06 | 25.343 | 25.328 | +0.015 |
| L07 | 34.523 | 34.537 | -0.014 |
| L08 | 36.624 | 36.568 | +0.056 |
| L09 | 43.104 | 43.031 | +0.073 |
| L10 | 48.545 | 48.507 | +0.038 |
| L11 | 53.365 | 53.266 | +0.099 |
| L12 | 62.686 | 62.660 | +0.026 |
| L13 | 71.907 | 71.790 | +0.117 |
| L14 | 81.248 | 81.239 | +0.010 |
| L15 | 86.709 | 86.572 | +0.137 |
| L16 | 87.689 | 87.602 | +0.087 |

## Per kalimat

| ID | Mulai (s) | Selesai (s) | Skor CTC min | Teks |
|---|---:|---:|---:|---|
| L01 | 0.10 | 7.48 | 0.80 | Di Indonesia, BSSN mencatat ratusan juta anomali trafik pada dua ribu dua puluh tiga dan dua ribu dua puluh empat. |
| L02 | 8.12 | 14.34 | 0.83 | Sepanjang dua ribu dua puluh lima, jumlah yang terpantau mencapai sekitar lima koma enam belas miliar anomali. |
| L03 | 15.16 | 17.18 | 0.89 | Tidak semuanya merupakan serangan siber. |
| L04 | 17.72 | 20.80 | 0.89 | Namun, dampak kejahatan siber bisa sangat nyata. |
| L05 | 21.38 | 24.62 | 0.79 | Kasus pembobolan Bank Jambi menjadi salah satu pengingatnya. |
| L06 | 25.34 | 33.76 | 0.81 | Ketika aktivitas jaringan terus berjalan, bagaimana kita bisa menemukan hal yang mencurigakan dengan lebih cepat, tanpa memeriksa catatan satu per satu? |
| L07 | 34.52 | 36.10 | 0.73 | Perkenalkan, SENTINEL. |
| L08 | 36.62 | 42.32 | 0.69 | Dashboard pemantauan keamanan yang membantu menyajikan informasi dalam satu tampilan yang lebih jelas. |
| L09 | 43.10 | 47.98 | 0.49 | Setelah masuk, halaman Overview menampilkan ringkasan aktivitas dan kondisi sistem. |
| L10 | 48.55 | 52.73 | 0.93 | Dari sini, Anda dapat menentukan bagian mana yang perlu diperiksa lebih lanjut. |
| L11 | 53.37 | 62.11 | 0.50 | Saat ada aktivitas tidak biasa, SENTINEL membantu menelusuri catatan yang tersedia, memeriksa detailnya, dan memahami konteks yang perlu ditinjau. |
| L12 | 62.69 | 71.25 | 0.20 | Melalui Security Alerts, peringatan dan informasi pendukung ditampilkan lebih terstruktur, sehingga pemeriksaan bisa dilakukan secara lebih terarah. |
| L13 | 71.91 | 80.65 | 0.55 | JAGAD AI melengkapi pemantauan dengan gambaran kondisi berdasarkan pemeriksaan terprogram, untuk membantu Anda menentukan langkah analisis berikutnya. |
| L14 | 81.25 | 85.89 | 0.95 | Karena keamanan seharusnya lebih mudah dipahami, bukan membuat Anda kewalahan. |
| L15 | 86.71 | 87.13 | 0.75 | SENTINEL. |
| L16 | 87.69 | 89.49 | 0.01 | Security, Without the Noise. |

## Perbedaan transkrip Whisper vs naskah

Tidak ada perbedaan kata setelah normalisasi angka dan varian ejaan di bawah.

Varian ejaan Whisper yang dinormalisasi (bukan perbedaan isi): `Jagat`→`jagad`, `cyber`→`siber`, `cyber.`→`siber`

## Semua kata

| Baris | Kata | Mulai | Selesai | Skor CTC | Whisper mulai | Δ mulai |
|---|---|---:|---:|---:|---:|---:|
| L01 | Di | 0.10 | 0.18 | 0.85 | 0.00 | +0.10 |
| L01 | Indonesia, | 0.26 | 0.86 | 1.00 | 0.14 | +0.12 |
| L01 | BSSN | 1.40 | 2.08 | 0.94 | 0.92 | +0.48 |
| L01 | mencatat | 2.16 | 2.64 | 0.97 | 1.98 | +0.18 |
| L01 | ratusan | 2.72 | 3.26 | 0.93 | 2.54 | +0.18 |
| L01 | juta | 3.36 | 3.58 | 1.00 | 3.10 | +0.26 |
| L01 | anomali | 3.64 | 3.96 | 0.89 | 3.46 | +0.18 |
| L01 | trafik | 4.04 | 4.40 | 1.00 | 3.92 | +0.12 |
| L01 | pada | 4.50 | 4.66 | 1.00 | 4.30 | +0.20 |
| L01 | dua | 4.82 | 4.98 | 1.00 | 4.56 | +0.26 |
| L01 | ribu | 5.04 | 5.20 | 1.00 | — | — |
| L01 | dua | 5.26 | 5.38 | 0.95 | — | — |
| L01 | puluh | 5.46 | 5.60 | 1.00 | — | — |
| L01 | tiga | 5.66 | 5.92 | 0.96 | — | — |
| L01 | dan | 6.10 | 6.22 | 0.98 | 5.20 | +0.90 |
| L01 | dua | 6.36 | 6.54 | 0.99 | 6.12 | +0.24 |
| L01 | ribu | 6.58 | 6.76 | 0.96 | — | — |
| L01 | dua | 6.84 | 6.96 | 1.00 | — | — |
| L01 | puluh | 7.04 | 7.18 | 0.80 | — | — |
| L01 | empat. | 7.20 | 7.48 | 1.00 | — | — |
| L02 | Sepanjang | 8.12 | 8.56 | 0.96 | 8.00 | +0.12 |
| L02 | dua | 8.62 | 8.76 | 0.99 | 8.46 | +0.16 |
| L02 | ribu | 8.80 | 8.96 | 1.00 | — | — |
| L02 | dua | 9.02 | 9.16 | 1.00 | — | — |
| L02 | puluh | 9.22 | 9.38 | 1.00 | — | — |
| L02 | lima, | 9.42 | 9.62 | 0.99 | — | — |
| L02 | jumlah | 10.14 | 10.44 | 1.00 | 9.68 | +0.46 |
| L02 | yang | 10.50 | 10.60 | 1.00 | 10.32 | +0.18 |
| L02 | terpantau | 10.64 | 11.16 | 0.94 | 10.54 | +0.10 |
| L02 | mencapai | 11.24 | 11.62 | 0.98 | 11.10 | +0.14 |
| L02 | sekitar | 11.68 | 12.04 | 0.99 | 11.58 | +0.10 |
| L02 | lima | 12.20 | 12.44 | 1.00 | 11.98 | +0.22 |
| L02 | koma | 12.58 | 12.76 | 1.00 | 12.38 | +0.20 |
| L02 | enam | 12.84 | 13.06 | 0.92 | — | — |
| L02 | belas | 13.10 | 13.28 | 0.99 | — | — |
| L02 | miliar | 13.46 | 13.88 | 0.83 | 13.14 | +0.32 |
| L02 | anomali. | 13.96 | 14.34 | 0.99 | 13.80 | +0.16 |
| L03 | Tidak | 15.16 | 15.34 | 1.00 | 14.84 | +0.32 |
| L03 | semuanya | 15.40 | 15.86 | 0.99 | 15.30 | +0.10 |
| L03 | merupakan | 15.92 | 16.36 | 1.00 | 15.72 | +0.20 |
| L03 | serangan | 16.44 | 16.72 | 0.97 | 16.20 | +0.24 |
| L03 | siber. | 16.82 | 17.18 | 0.89 | 16.64 | +0.18 |
| L04 | Namun, | 17.72 | 18.08 | 0.97 | 17.60 | +0.12 |
| L04 | dampak | 18.42 | 18.72 | 0.89 | 18.08 | +0.34 |
| L04 | kejahatan | 18.78 | 19.22 | 0.97 | 18.68 | +0.10 |
| L04 | siber | 19.32 | 19.66 | 0.99 | 19.12 | +0.20 |
| L04 | bisa | 19.88 | 20.18 | 1.00 | 19.48 | +0.40 |
| L04 | sangat | 20.30 | 20.52 | 0.99 | 19.96 | +0.34 |
| L04 | nyata. | 20.56 | 20.80 | 0.98 | 20.40 | +0.16 |
| L05 | Kasus | 21.38 | 21.68 | 0.94 | 20.94 | +0.44 |
| L05 | pembobolan | 21.76 | 22.22 | 0.95 | 21.66 | +0.10 |
| L05 | Bank | 22.30 | 22.42 | 0.79 | 22.12 | +0.18 |
| L05 | Jambi | 22.54 | 22.80 | 0.99 | 22.36 | +0.18 |
| L05 | menjadi | 23.08 | 23.36 | 1.00 | 22.80 | +0.28 |
| L05 | salah | 23.50 | 23.70 | 1.00 | 23.16 | +0.34 |
| L05 | satu | 23.80 | 24.02 | 0.92 | 23.58 | +0.22 |
| L05 | pengingatnya. | 24.10 | 24.62 | 0.94 | 23.92 | +0.18 |
| L06 | Ketika | 25.34 | 25.62 | 0.96 | 25.12 | +0.22 |
| L06 | aktivitas | 25.70 | 26.18 | 0.97 | 25.58 | +0.12 |
| L06 | jaringan | 26.28 | 26.60 | 0.95 | 26.10 | +0.18 |
| L06 | terus | 26.70 | 26.94 | 0.99 | 26.56 | +0.14 |
| L06 | berjalan, | 27.02 | 27.48 | 1.00 | 26.82 | +0.20 |
| L06 | bagaimana | 27.94 | 28.34 | 0.99 | 27.42 | +0.52 |
| L06 | kita | 28.42 | 28.58 | 0.99 | 28.24 | +0.18 |
| L06 | bisa | 28.64 | 28.82 | 0.99 | 28.48 | +0.16 |
| L06 | menemukan | 28.88 | 29.30 | 1.00 | 28.74 | +0.14 |
| L06 | hal | 29.44 | 29.58 | 0.97 | 29.14 | +0.30 |
| L06 | yang | 29.62 | 29.72 | 0.81 | 29.46 | +0.16 |
| L06 | mencurigakan | 29.74 | 30.40 | 0.99 | 29.64 | +0.10 |
| L06 | dengan | 30.48 | 30.66 | 0.97 | 30.24 | +0.24 |
| L06 | lebih | 30.74 | 30.96 | 0.93 | 30.56 | +0.18 |
| L06 | cepat, | 31.04 | 31.32 | 1.00 | 30.82 | +0.22 |
| L06 | tanpa | 31.68 | 31.98 | 0.96 | 31.30 | +0.38 |
| L06 | memeriksa | 32.06 | 32.44 | 1.00 | 31.96 | +0.10 |
| L06 | catatan | 32.54 | 32.90 | 1.00 | 32.38 | +0.16 |
| L06 | satu | 33.06 | 33.30 | 0.98 | 32.78 | +0.28 |
| L06 | per | 33.38 | 33.46 | 1.00 | 33.20 | +0.18 |
| L06 | satu? | 33.52 | 33.76 | 0.94 | 33.40 | +0.12 |
| L07 | Perkenalkan, | 34.52 | 35.10 | 0.99 | 34.32 | +0.20 |
| L07 | SENTINEL. | 35.66 | 36.10 | 0.73 | 35.12 | +0.54 |
| L08 | Dashboard | 36.62 | 37.00 | 0.69 | 36.16 | +0.46 |
| L08 | pemantauan | 37.08 | 37.58 | 0.91 | 36.80 | +0.28 |
| L08 | keamanan | 37.64 | 38.14 | 0.88 | 37.56 | +0.08 |
| L08 | yang | 38.26 | 38.38 | 0.94 | 38.06 | +0.20 |
| L08 | membantu | 38.42 | 38.90 | 0.97 | 38.28 | +0.14 |
| L08 | menyajikan | 38.98 | 39.42 | 0.99 | 38.90 | +0.08 |
| L08 | informasi | 39.48 | 40.04 | 1.00 | 39.30 | +0.18 |
| L08 | dalam | 40.20 | 40.42 | 0.94 | 39.98 | +0.22 |
| L08 | satu | 40.60 | 40.80 | 1.00 | 40.30 | +0.30 |
| L08 | tampilan | 40.90 | 41.32 | 1.00 | 40.66 | +0.24 |
| L08 | yang | 41.48 | 41.60 | 0.90 | 41.22 | +0.26 |
| L08 | lebih | 41.74 | 41.98 | 1.00 | 41.50 | +0.24 |
| L08 | jelas. | 42.06 | 42.32 | 1.00 | 41.80 | +0.26 |
| L09 | Setelah | 43.10 | 43.38 | 1.00 | 42.94 | +0.16 |
| L09 | masuk, | 43.44 | 43.76 | 1.00 | 43.34 | +0.10 |
| L09 | halaman | 44.10 | 44.42 | 0.97 | 43.78 | +0.32 |
| L09 | Overview | 44.52 | 45.06 | 0.49 | 44.36 | +0.16 |
| L09 | menampilkan | 45.15 | 45.66 | 1.00 | 44.90 | +0.25 |
| L09 | ringkasan | 45.74 | 46.19 | 0.96 | 45.52 | +0.22 |
| L09 | aktivitas | 46.24 | 46.83 | 0.97 | 46.16 | +0.09 |
| L09 | dan | 47.01 | 47.12 | 1.00 | 46.74 | +0.27 |
| L09 | kondisi | 47.23 | 47.55 | 0.95 | 47.02 | +0.20 |
| L09 | sistem. | 47.62 | 47.98 | 0.93 | 47.52 | +0.10 |
| L10 | Dari | 48.55 | 48.69 | 0.99 | 48.06 | +0.48 |
| L10 | sini, | 48.77 | 48.97 | 1.00 | 48.68 | +0.09 |
| L10 | Anda | 49.38 | 49.55 | 1.00 | 49.06 | +0.32 |
| L10 | dapat | 49.60 | 49.80 | 1.00 | 49.46 | +0.14 |
| L10 | menentukan | 49.87 | 50.34 | 0.98 | 49.68 | +0.19 |
| L10 | bagian | 50.45 | 50.77 | 0.97 | 50.20 | +0.24 |
| L10 | mana | 50.88 | 51.15 | 0.96 | 50.74 | +0.14 |
| L10 | yang | 51.20 | 51.33 | 0.93 | 51.00 | +0.20 |
| L10 | perlu | 51.38 | 51.55 | 1.00 | 51.24 | +0.14 |
| L10 | diperiksa | 51.60 | 52.01 | 1.00 | 51.44 | +0.16 |
| L10 | lebih | 52.10 | 52.34 | 0.99 | 51.96 | +0.14 |
| L10 | lanjut. | 52.42 | 52.73 | 0.99 | 52.18 | +0.24 |
| L11 | Saat | 53.37 | 53.59 | 0.91 | 52.66 | +0.71 |
| L11 | ada | 53.65 | 53.77 | 0.95 | 53.58 | +0.07 |
| L11 | aktivitas | 53.83 | 54.30 | 0.92 | 53.68 | +0.15 |
| L11 | tidak | 54.38 | 54.60 | 0.99 | 54.24 | +0.14 |
| L11 | biasa, | 54.66 | 55.01 | 1.00 | 54.48 | +0.19 |
| L11 | SENTINEL | 55.55 | 55.95 | 0.50 | 55.14 | +0.41 |
| L11 | membantu | 56.01 | 56.47 | 0.99 | 55.72 | +0.29 |
| L11 | menelusuri | 56.55 | 57.05 | 0.96 | 56.44 | +0.11 |
| L11 | catatan | 57.15 | 57.53 | 0.96 | 57.00 | +0.15 |
| L11 | yang | 57.59 | 57.69 | 1.00 | 57.42 | +0.17 |
| L11 | tersedia, | 57.73 | 58.19 | 0.98 | 57.62 | +0.11 |
| L11 | memeriksa | 58.61 | 59.05 | 0.92 | 58.26 | +0.35 |
| L11 | detailnya, | 59.13 | 59.57 | 0.81 | 59.00 | +0.13 |
| L11 | dan | 59.97 | 60.07 | 1.00 | 59.60 | +0.37 |
| L11 | memahami | 60.13 | 60.51 | 1.00 | 59.96 | +0.17 |
| L11 | konteks | 60.61 | 61.03 | 0.86 | 60.46 | +0.15 |
| L11 | yang | 61.13 | 61.23 | 1.00 | 60.94 | +0.19 |
| L11 | perlu | 61.35 | 61.57 | 0.98 | 61.14 | +0.21 |
| L11 | ditinjau. | 61.65 | 62.11 | 0.93 | 61.46 | +0.19 |
| L12 | Melalui | 62.69 | 63.03 | 0.94 | 62.22 | +0.47 |
| L12 | Security | 63.13 | 63.55 | 0.70 | 63.00 | +0.13 |
| L12 | Alerts, | 63.61 | 63.97 | 0.20 | 63.26 | +0.35 |
| L12 | peringatan | 64.33 | 64.81 | 0.96 | 64.04 | +0.29 |
| L12 | dan | 64.87 | 64.99 | 0.99 | 64.60 | +0.27 |
| L12 | informasi | 65.05 | 65.53 | 0.96 | 64.90 | +0.15 |
| L12 | pendukung | 65.61 | 66.07 | 0.81 | 65.50 | +0.11 |
| L12 | ditampilkan | 66.13 | 66.69 | 0.98 | 65.96 | +0.17 |
| L12 | lebih | 66.79 | 67.11 | 0.94 | 66.62 | +0.17 |
| L12 | terstruktur, | 67.17 | 67.75 | 0.97 | 66.90 | +0.27 |
| L12 | sehingga | 68.15 | 68.47 | 0.99 | 67.76 | +0.39 |
| L12 | pemeriksaan | 68.57 | 69.15 | 0.99 | 68.44 | +0.13 |
| L12 | bisa | 69.21 | 69.37 | 0.92 | 69.12 | +0.09 |
| L12 | dilakukan | 69.43 | 69.93 | 0.97 | 69.26 | +0.17 |
| L12 | secara | 70.03 | 70.35 | 0.95 | 69.74 | +0.29 |
| L12 | lebih | 70.47 | 70.77 | 0.99 | 70.24 | +0.23 |
| L12 | terarah. | 70.85 | 71.25 | 0.95 | 70.54 | +0.31 |
| L13 | JAGAD | 71.91 | 72.21 | 0.99 | 71.40 | +0.51 |
| L13 | AI | 72.23 | 72.49 | 0.55 | 72.14 | +0.09 |
| L13 | melengkapi | 72.73 | 73.19 | 0.79 | 72.34 | +0.39 |
| L13 | pemantauan | 73.27 | 73.87 | 0.91 | 73.20 | +0.07 |
| L13 | dengan | 73.93 | 74.13 | 1.00 | 73.84 | +0.09 |
| L13 | gambaran | 74.23 | 74.61 | 1.00 | 74.00 | +0.23 |
| L13 | kondisi | 74.69 | 75.09 | 0.98 | 74.52 | +0.17 |
| L13 | berdasarkan | 75.27 | 75.87 | 0.99 | 75.04 | +0.23 |
| L13 | pemeriksaan | 75.95 | 76.47 | 0.96 | 75.68 | +0.27 |
| L13 | terprogram, | 76.51 | 77.07 | 0.98 | 76.44 | +0.07 |
| L13 | untuk | 77.47 | 77.71 | 1.00 | 76.80 | +0.67 |
| L13 | membantu | 77.79 | 78.13 | 1.00 | 77.40 | +0.39 |
| L13 | Anda | 78.25 | 78.49 | 0.99 | 78.12 | +0.13 |
| L13 | menentukan | 78.63 | 79.13 | 0.98 | 78.34 | +0.29 |
| L13 | langkah | 79.25 | 79.59 | 0.86 | 78.98 | +0.27 |
| L13 | analisis | 79.67 | 80.11 | 0.96 | 79.50 | +0.17 |
| L13 | berikutnya. | 80.19 | 80.65 | 0.99 | 80.00 | +0.19 |
| L14 | Karena | 81.25 | 81.47 | 0.95 | 80.60 | +0.65 |
| L14 | keamanan | 81.53 | 82.09 | 0.99 | 81.34 | +0.19 |
| L14 | seharusnya | 82.21 | 82.65 | 0.97 | 82.06 | +0.15 |
| L14 | lebih | 82.73 | 82.95 | 1.00 | 82.62 | +0.11 |
| L14 | mudah | 83.07 | 83.37 | 1.00 | 82.80 | +0.27 |
| L14 | dipahami, | 83.43 | 83.87 | 0.98 | 83.34 | +0.09 |
| L14 | bukan | 84.37 | 84.69 | 0.96 | 83.88 | +0.49 |
| L14 | membuat | 84.75 | 85.05 | 1.00 | 84.54 | +0.21 |
| L14 | Anda | 85.13 | 85.27 | 0.99 | 85.00 | +0.13 |
| L14 | kewalahan. | 85.35 | 85.89 | 0.95 | 85.16 | +0.19 |
| L15 | SENTINEL. | 86.71 | 87.13 | 0.75 | 86.32 | +0.39 |
| L16 | Security, | 87.69 | 88.19 | 0.72 | 87.16 | +0.53 |
| L16 | Without | 88.69 | 88.99 | 0.39 | 87.82 | +0.87 |
| L16 | the | 89.05 | 89.09 | 0.01 | 88.76 | +0.29 |
| L16 | Noise. | 89.17 | 89.49 | 0.71 | 89.06 | +0.11 |
