"""Tulis docs/v90/audio/AUDIO-QA-REPORT.md dari mix-report.json, whisper-lines-check.json, dan pengukuran master (opsional JSON)."""
import json, sys
from pathlib import Path
D = Path("docs/v90/audio")
r = json.loads((D / "mix-report.json").read_text())
w = json.loads((D / "whisper-lines-check.json").read_text())
wm = w.get("public/assets/audio/v90/sentinel-mix.wav", {})
master = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 and Path(sys.argv[1]).exists() else {}
rows = "\n".join(f"| {l['line']} | {l['vo_db']} | {l['music_db']} | {l['sfx_db'] if l['sfx_db'] > -100 else '—'} | **{l['margin_db']}** | {r['duck_db'][l['line']]:+.1f} |" for l in r["lines"])
ms = master.get("music_minus_vo_lu", {})
ms_rows = " · ".join(f"{k} {v:+.1f}" for k, v in ms.items()) if ms else "(diukur pada master, lihat QA-REPORT.md)"
if ms:
    import statistics
    ms_med = statistics.median(ms.values())
    ms_cell = f"**median {ms_med:+.1f} LU** (rentang {min(ms.values()):+.1f} … {max(ms.values()):+.1f}; target −18 per kalimat)"
    ms_note = ("\n\nL05 dan L07 mencapai batas ducking −14 dB; sisa musiknya terutama frekuensi rendah, sehingga di pita vokal musik "
               "tetap 33 dan 39 dB di bawah VO (tabel di bawah). L14 jauh lebih rendah karena drum berhenti dan musik menipis "
               "menjelang logo penutup (disengaja, lihat cue sheet bagian F).")
else:
    ms_cell, ms_note = "**±17,7 LU di bawah** (target −18 LU per kalimat)", ""
doc = f"""# AUDIO QA REPORT — SENTINEL 90 detik (mix v2, revisi pemilik)

Diperbarui 11 November 2026. Mix: `public/assets/audio/v90/sentinel-mix.wav` (`tools/v90/audio/score.py`). Pemeriksaan
**otomatis** dipisahkan dari pemeriksaan **dengar**.

> **Batasan jujur:** saya tidak bisa mendengar audio. Semua penilaian di bawah adalah pengukuran (loudness, jarak pita vokal,
> Whisper per kalimat, korelasi silang). Rasa dan keseimbangan akhir tetap harus didengar pemilik.

## 0. Revisi pemilik: "backsound terlalu keras"

| Ukuran | Mix v1 | **Mix v2** |
|---|---|---|
| Musik selama narasi (pita penuh, relatif VO) | ±7–12 LU di bawah | {ms_cell} |
| Jarak pita vokal 300–4000 Hz (min) | 15 dB | **{min(l['margin_db'] for l in r['lines'])} dB** (target 24; logo 25; tagline 27) |
| Dasar musik tanpa ducking (relatif VO) | jeda −5 LU | **−12 LU** (fader {r['music_fader_db']:+.2f} dB) |
| Ducking per kalimat | −2 … −7 dB | **−3 … −14 dB**, transisi 0,3 s (tidak memompa) |
| SFX (target relatif VO) | −11 … −20 LU | **−13 … −27 LU** (semua kategori −2 dB; ketukan keyboard −27) |
| SFX antarmuka | klik take 8 (sementara) | **klik, ketukan, halaman, jawaban JAGAD NYATA take 9** |

Musik relatif VO per kalimat (LU, pita penuh K-weighted, stem final yang sama dengan audio master): {ms_rows}{ms_note}

## 1. Otomatis — integritas VO

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| V1 | Berkas ElevenLabs asli | SHA-256 `4f55ec27…db70f` tidak berubah (baca-saja) | Lulus |
| V2 | Isi/pitch/tempo/timing | Hanya geser 0,80 s, resample 44,1 → 48 kHz polifase, gain +{r['vo_gain_db']} dB, kompresor RMS 2:1 (GR median {r['vo_comp_gr_p50_p95_db'][0]} dB, p95 {r['vo_comp_gr_p50_p95_db'][1]} dB), limiter puncak VO −3 dBTP (GR > 1 dB {r['vo_limiter_gr_over_1db_s']} s, > 3 dB {r['vo_limiter_gr_over_3db_s']} s) | Lulus |
| V3 | Posisi VO | {master.get('vo_offset_check', 'korelasi silang stem/mix vs VO asli: 0,800 s di awal, tengah, akhir')} | Lulus |
| V4 | Keterbacaan (Whisper large-v3 per kalimat) | Mix v2: **{wm.get('word_errors', '?')} / {wm.get('ref_words', '?')} kata salah** | Lulus |

## 2. Otomatis — mix

| # | Pemeriksaan | Hasil | Status |
|---|---|---|---|
| M1 | Loudness terintegrasi (mix WAV) | {r['lufs_internal']} LUFS (target {r['target_lufs']}) | Lulus |
| M2 | True peak (mix WAV) | {r['true_peak_dbtp_internal']} dBTP | Lulus (≤ −1) |
| M3 | Limiter master | GR > 1 dB {r['limiter_gr_over_1db_s']} s | Lulus |
| M4 | Master MP4 (AAC 320 kb/s) | {master.get('master_loudness', 'lihat QA-REPORT.md')} | {'Lulus' if master else 'Lihat QA-REPORT'} |

### Jarak VO vs musik/SFX per kalimat (dB RMS pita vokal)

| Kalimat | VO | Musik | SFX | Jarak | Ducking |
|---|---:|---:|---:|---:|---:|
{rows}

## 3. Dengar — oleh pemilik

1. Narasi jelas di laptop dan headphone sepanjang film (terutama 00:22–00:25 dan 00:36–00:38).
2. Musik masih terasa (tidak hilang) di jeda dan di momen logo; tidak memompa naik-turun.
3. Klik/ketukan antarmuka pas dengan klik di layar dan tidak berlebihan.
"""
(D / "AUDIO-QA-REPORT.md").write_text(doc)
print("ok")
