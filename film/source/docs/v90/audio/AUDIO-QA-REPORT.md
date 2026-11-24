# AUDIO QA REPORT — SENTINEL 90 detik (mix v2, revisi pemilik)

Diperbarui 11 November 2026. Mix: `public/assets/audio/v90/sentinel-mix.wav` (`tools/v90/audio/score.py`). Pemeriksaan
**otomatis** dipisahkan dari pemeriksaan **dengar**.

> **Batasan jujur:** saya tidak bisa mendengar audio. Semua penilaian di bawah adalah pengukuran (loudness, jarak pita vokal,
> Whisper per kalimat, korelasi silang). Rasa dan keseimbangan akhir tetap harus didengar pemilik.

## 0. Revisi pemilik: "backsound terlalu keras"

| Ukuran | Mix v1 | **Mix v2** |
|---|---|---|
| Musik selama narasi (pita penuh, relatif VO) | ±7–12 LU di bawah | **median -17.7 LU** (rentang -31.7 … -15.2; target −18 per kalimat) |
| Jarak pita vokal 300–4000 Hz (min) | 15 dB | **23.6 dB** (target 24; logo 25; tagline 27) |
| Dasar musik tanpa ducking (relatif VO) | jeda −5 LU | **−12 LU** (fader -5.84 dB) |
| Ducking per kalimat | −2 … −7 dB | **−3 … −14 dB**, transisi 0,3 s (tidak memompa) |
| SFX (target relatif VO) | −11 … −20 LU | **−13 … −27 LU** (semua kategori −2 dB; ketukan keyboard −27) |
| SFX antarmuka | klik take 8 (sementara) | **klik, ketukan, halaman, jawaban JAGAD NYATA take 9** |

Musik relatif VO per kalimat (LU, pita penuh K-weighted, stem final yang sama dengan audio master): L01 -17.7 · L02 -17.7 · L03 -17.7 · L04 -17.7 · L05 -15.2 · L06 -21.2 · L07 -15.8 · L08 -19.1 · L09 -17.6 · L10 -17.6 · L11 -17.7 · L12 -17.6 · L13 -17.8 · L14 -31.7 · L15 -17.6 · L16 -18.3

L05 dan L07 mencapai batas ducking −14 dB; sisa musiknya terutama frekuensi rendah, sehingga di pita vokal musik tetap 33 dan 39 dB di bawah VO (tabel di bawah). L14 jauh lebih rendah karena drum berhenti dan musik menipis menjelang logo penutup (disengaja, lihat cue sheet bagian F).

## 1. Otomatis — integritas VO

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| V1 | Berkas ElevenLabs asli | SHA-256 `4f55ec27…db70f` tidak berubah (baca-saja) | Lulus |
| V2 | Isi/pitch/tempo/timing | Hanya geser 0,80 s, resample 44,1 → 48 kHz polifase, gain +9.0 dB, kompresor RMS 2:1 (GR median 2.2 dB, p95 4.24 dB), limiter puncak VO −3 dBTP (GR > 1 dB 5.06 s, > 3 dB 0.7 s) | Lulus |
| V3 | Posisi VO | korelasi silang audio MP4 master vs mix WAV di 5–15, 40–50, 80–89 s: 0.000, 0.000, 0.000 s; mix vs VO asli: 0,800 s | Lulus |
| V4 | Keterbacaan (Whisper large-v3 per kalimat) | Mix v2: **0 / 183 kata salah** | Lulus |

## 2. Otomatis — mix

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| M1 | Loudness terintegrasi (mix WAV) | -14.97 LUFS (target -15.0) | Lulus |
| M2 | True peak (mix WAV) | -1.64 dBTP | Lulus (≤ −1) |
| M3 | Limiter master | GR > 1 dB 0.0 s | Lulus |
| M4 | Master MP4 (AAC 320 kb/s) | -15,0 LUFS, LRA 1,5 LU, true peak -1,8 dBTP (ebur128 pada audio MP4) | Lulus |

### Jarak VO vs musik/SFX per kalimat (dB RMS pita vokal)

| Kalimat | VO | Musik | SFX | Jarak | Ducking |
|---|---:|---:|---:|---:|---:|
| L01 | -20.9 | -58.7 | -47.8 | **26.6** | -10.7 |
| L02 | -20.7 | -53.1 | -46.5 | **24.9** | -9.8 |
| L03 | -19.5 | -51.5 | -51.7 | **29.1** | -7.9 |
| L04 | -21.7 | -55.4 | -50.0 | **27.2** | -12.4 |
| L05 | -21.4 | -54.5 | -54.7 | **30.1** | -14.0 |
| L06 | -21.9 | -56.2 | -45.9 | **23.6** | -11.1 |
| L07 | -21.2 | -60.0 | -46.3 | **24.8** | -14.0 |
| L08 | -20.4 | -48.6 | -46.8 | **24.2** | -4.6 |
| L09 | -21.1 | -61.0 | -49.8 | **28.3** | -12.3 |
| L10 | -21.4 | -60.6 | — | **39.2** | -9.2 |
| L11 | -20.9 | -59.5 | -63.2 | **37.1** | -10.8 |
| L12 | -21.6 | -60.3 | -48.5 | **26.6** | -12.4 |
| L13 | -21.0 | -53.2 | -50.2 | **27.4** | -8.4 |
| L14 | -21.4 | -55.7 | -49.3 | **26.9** | -3.0 |
| L15 | -20.3 | -58.2 | -56.2 | **33.7** | -9.5 |
| L16 | -21.7 | -48.9 | — | **27.2** | -5.5 |

## 3. Dengar — oleh pemilik

1. Narasi jelas di laptop dan headphone sepanjang film (terutama 00:22–00:25 dan 00:36–00:38).
2. Musik masih terasa (tidak hilang) di jeda dan di momen logo; tidak memompa naik-turun.
3. Klik/ketukan antarmuka pas dengan klik di layar dan tidak berlebihan.
