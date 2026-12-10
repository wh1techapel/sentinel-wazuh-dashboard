# ASSET MANIFEST — SENTINEL 90 detik (CP-06)

Diperbarui 11 November 2026. Setiap aset yang tampil atau terdengar di film 90 detik, dengan asal, lisensi, checksum, dan
tempat pemakaiannya. Aset film 75 detik tetap tercatat di `docs/archive-75s/PROJECT-BRIEF.md` §3–§6.

## 1. Audio

| Aset | Path | Asal / lisensi | SHA-256 | Dipakai |
|---|---|---|---|---|
| VO asli ElevenLabs "Roger – Laid-Back, Casual, Resonant" | `public/assets/audio/vo-roger/ElevenLabs_2026-11-11T09_58_37_Roger - Laid-Back, Casual, Resonant_pre_s50_sim75_v4.mp3` (baca-saja) | Dibuat pemilik di ElevenLabs, diunggah ke sesi 11 Nov 2026. Lisensi komersial mengikuti paket akun ElevenLabs pemilik (**perlu dikonfirmasi pemilik**) | `4f55ec27…db70f` | Sumber utama |
| Salinan kerja (nama sederhana, byte identik) | `public/assets/audio/vo-roger/vo-roger.mp3` | = di atas | `4f55ec27…db70f` | Remotion, mulai 0,80 s, tanpa perubahan tempo/pitch |
| Salinan analisis PCM | `public/assets/audio/vo-roger/vo-roger-work-44k1.wav` | Dekode ffmpeg 44,1 kHz/24-bit, tanpa resampling | `1a6182ae…e41cb` | Alignment, ukur loudness |
| Skor musik (stem pasca-ducking) | `public/assets/audio/v90/sentinel-music.wav` | **Orisinal**, disintesis `tools/v90/audio/score.py` (numpy/scipy): tanpa sampel, loop, MIDI pihak ketiga, atau soundfont | `58dbc4e3…4eb3` | Mix 92 s |
| Skor musik tanpa ducking (fader sama) | `public/assets/audio/v90/sentinel-music-dry.wav` | Orisinal, idem | `435d9c1d…3040` | Untuk remix |
| SFX (stem) | `public/assets/audio/v90/sentinel-sfx.wav` | **Orisinal**, disintesis di skrip yang sama; SFX UI S05–S08 dari klik/ketukan/jawaban nyata take 9 | `13d321a7…765e` | Mix 92 s |
| VO dalam mix (stem) | `public/assets/audio/v90/sentinel-voice-mix.wav` | VO asli: geser 0,8 s, resample 48 kHz, gain, kompresi ringan, limiter puncak (isi/pitch/tempo tetap) | `12a14bac…3dd4` | Mix 92 s |
| **Mix final** | `public/assets/audio/v90/sentinel-mix.wav` | Jumlah tiga stem → limiter true-peak master; mix v2 (revisi "backsound terlalu keras"): −15,0 LUFS, −1,6 dBTP (WAV) / −1,8 dBTP (AAC di MP4) | `4c1c5991…fbb5` | Komposisi `V90`/`V90-Animatic` (`audio: "mix"`) |

## 2. Merek dan tipografi

| Aset | Path | Asal / lisensi | SHA-256 | Dipakai |
|---|---|---|---|---|
| Wordmark SENTINEL 1438×191 (dari SVG resmi pemilik) | `public/assets/brand/sentinel-wordmark.png` | Aset resmi pemilik, identik dengan `frontend/public/sentinel-wordmark.svg` aplikasi | `e0d7b502…564a8` | S04, S09. Rasio dikunci di kode (`LOGO_H = LOGO_W·191/1438`) |
| Archivo (variable, wdth) | `public/assets/originals/fonts/archivo-latin-wdth-normal.woff2` | SIL OFL 1.1 | `e3a28ead…8f5e` | Angka hero, judul |
| Inter 400–900 | `public/assets/originals/fonts/inter-latin-*-normal.woff2` | SIL OFL 1.1 (font UI SENTINEL) | lihat `public/assets/originals/SHA256SUMS` | Label, callout, subtitle |
| JetBrains Mono 400–700 | `public/assets/originals/fonts/jetbrains-mono-latin-*-normal.woff2` | SIL OFL 1.1 (font UI SENTINEL) | idem | Kicker, kredit, log |

## 3. Grafis buatan sendiri (kode)

| Aset | Sumber | Data dasar | Dipakai |
|---|---|---|---|
| Siluet Indonesia matriks titik (2.040 titik) | `tools/v90/make_dotmap.py` → `src/v90/generated/indonesia-dots.json` (`6bfee28b…`) | Natural Earth 1:10m (domain publik) via world-atlas 2.0.2 (ISC), `src/generated/map-indonesia.json` (`c7663dc0…`) | S01 |
| Buku besar data (angka, kredit, catatan kaki, callout) | `src/v90/S1Data.tsx` | `FACT-CHECK-LEDGER.md` F01–F06 | S01 |
| Kartu editorial + grid satuan 6.609 kotak | `src/v90/S2Case.tsx` | F07–F11 | S02 |
| Aliran log mentah (syslog/Wazuh, IP RFC 5737) | `src/scenes/ActivityStream.tsx` (`rowAt`) + `src/v90/S3Noise.tsx` | Rekaan berlabel "Ilustrasi aktivitas jaringan" | S03 |
| Garis cahaya, panggung, grain, vignette | `src/v90/common.tsx`, `src/components/Grade.tsx` | — | S01–S04, S09 |
| Subtitle | `src/v90/Captions90.tsx` | Teks naskah + waktu kata nyata | Versi bersubtitle |

## 4. Rekaman produk

| Aset | Path | Asal | SHA-256 | Status |
|---|---|---|---|---|
| Take 8 (3200×1800, 30 fps, 52 s) | `public/assets/recordings/sentinel-session-take8.mp4` | Rekaman nyata build `2e59b5f-13`, data demonstrasi | `2212b83c…71dd` | Hanya animatic lama (tidak dipakai di final) |
| **Take 9 (final)** — 4096×2304, 60 fps, 52 s | `public/assets/recordings/sentinel-session-take9.mp4` + `.marks.json` | Rekaman nyata build `2e59b5f-13` (stack rekam sekali pakai, data demonstrasi baru), DPR 2,56, K 0,035 (±400 frame/s virtual), 0 slot kosong (jarak frame maks 21,4 ms), klik ±1–4 ms dari rencana VO | `270aa95b…dfa9` | **S05–S09 final** (`src/v90/UIStage90.tsx`, `S9Closing.tsx`) |

Rekaman: tanpa elemen yang disuntikkan; avatar wajah JAGAD tidak dimuat (fallback "AI" bawaan aplikasi); panel "Skenario
deteksi IoT Shield" disembunyikan dengan satu aturan CSS (keputusan pemilik, 11 Nov 2026). Akun `demo` hanya ada di stack rekam.

## 5. Alat analisis (tidak tampil di film)

| Alat | Lisensi | Dipakai untuk |
|---|---|---|
| faster-whisper large-v3 (`Systran/faster-whisper-large-v3`) | MIT | Transkripsi + timing pembanding |
| `indonesian-nlp/wav2vec2-large-xlsr-indonesian` + torchaudio `forced_align` | Apache-2.0 / BSD | **Timing utama** (forced alignment) |
| torchaudio MMS_FA | Bobot CC-BY-NC 4.0 | Alignment pertama, **diganti** karena lisensi non-komersial; hasil hanya riwayat (`docs/v90/audio/superseded/`) |
| ffmpeg 5.1 (`silencedetect`, `ebur128`, `astats`) | LGPL/GPL | Jeda, loudness, puncak |

## 6. Sumber fakta (referensi, tidak tampil)

`docs/v90/sources/SHA256SUMS` mencatat checksum salinan yang diperiksa: Lanskap Keamanan Siber Indonesia 2023 (salinan Wayback), Peraturan BSSN No. 5/2025,
halaman ANTARA 6 Agustus 2026, halaman Tribratanews Polda Jambi 15 Juli 2026. Logo/foto/tangkapan layar media **tidak** dipakai.
Salinan halaman dan PDF tidak disimpan di repo; tautannya ada di `FACT-CHECK-LEDGER.md` dan `docs/v90/sources/README.md`.
