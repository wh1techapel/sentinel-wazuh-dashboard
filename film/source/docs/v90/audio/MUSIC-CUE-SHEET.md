# MUSIC CUE SHEET — SENTINEL 90 detik (AUDIO-02)

Dibuat 11 November 2026. Semua waktu = **detik film** (VO asli mulai 0,80 s; kata terakhir "Noise." selesai 90,29 s;
film 92,00 s). Setiap isyarat dihitung dari waktu kata nyata (`src/v90/vo-alignment.json`) lewat `tools/v90/audio/cues.py`,
yang memakai rumus yang sama dengan kode adegan, sehingga bunyi jatuh di frame yang sama dengan gerak visual.
Tabel di bawah dibangkitkan dari `cue-log.json` (keluaran `tools/v90/audio/score.py`), jadi selalu sama dengan audio yang ada.

## Identitas musik

| Unsur | Isi |
|---|---|
| Gaya | Cinematic electronic / premium technology commercial: drone, pad supersaw lembut, pluck FM, bas sub, perkusi minimal, bel aditif, kilau udara, reverb hall sintetis |
| Nada dasar | **D minor** (ancaman, masalah) → **F mayor** (relatif mayor) tepat saat logo SENTINEL: tegang → percaya diri |
| Motif SENTINEL | Tiga nada **C–G–F** (naik kwint, turun satu langkah ke tonika F). Muncul: menjawab kata "SENTINEL" (36,9 s), intro login (39,9 s), melodi tandingan bagian produk (bel), menjawab "SENTINEL." penutup (87,9 s), dan bel F6 terakhir setelah tagline |
| Tempo | S01–S02 non-metrik dengan denyut 72 BPM; S03 112 BPM; bagian produk memakai **peta tempo**: setiap frasa 4 birama tepat di antara klik halaman (96,8 → 100,3 → 104,1 → 104,5 BPM, akselerasi halus); penutup rubato |
| Yang dihindari | EDM festival, dubstep, trailer perang, horor, kartun, sirene, glitch berlebihan, beat berulang tanpa perkembangan, suara robot |
| Lisensi | Seluruh musik dan SFX disintesis di `tools/v90/audio/` (numpy/scipy). Tanpa sampel, loop, MIDI pihak ketiga, soundfont, atau musik dari platform lain |

## Busur emosi per fase

| Fase | Film | Adegan | Mood | Musik | SFX utama |
|---|---|---|---|---|---|
| A — Ancaman siber | 00:00–00:25,4 | S01–S02 | Tegang, misterius, serius | Drone D gelap dengan filter membuka; denyut sub 72 BPM; tik pemantauan; **akor berganti tepat pada "2023", "2024", "2025"**; A7sus4 menegang menuju "5,16", resolusi Dm di "miliar"; ruang untuk "Tidak semuanya…"; Eb/D (frigia) dan denyut ganda mulai "Namun"; **satu impact tertahan** di headline Bank Jambi (22,49) | Kilau rakit peta, pindai, tik penghitung + nada pendaratan per angka, low impact "miliar", odometer + thud match cut, hujan digital grid 6.609, split-flap tanggal |
| B — Masalah | 00:25,4–00:35,3 | S03 | Ketegangan dan rasa ingin tahu naik | Riser ke dorong-tembus; pad Dm–Bb–Gm–A 112 BPM; arpeggio terfilter 8-an → 16-an saat "bagaimana"; riser terkendali; **elemen dikurangi** saat satu catatan menjadi fokus; nada temuan A5 | Gerak data halus, 8 penanda coral (pentatonik naik), whoosh menjauh, nada garis seleksi → swell garis cahaya |
| C — Reveal | 00:35,3–00:39,6 | S04 | Percaya diri, premium | Swell terbalik "Perkenalkan,"; **impact tonal F(add9) + sub F1** tepat pada "SENTINEL" (36,43); motif C–G–F menjawab nama; pad Fmaj9 + kilau udara | Whoosh premium yang berujung tepat di logo; swoosh sapuan cahaya kiri → kanan ke login |
| D — Pengalaman produk | 00:39,6–01:12,7 | S05–S07 | Inovatif, bersih, cerdas | Intro login tanpa drum (motif lembut); groove ambient elektronik: pad, sub, pluck 8-an, kick lembut; berkembang per halaman (hat mulai Penelusuran, shaker 16-an di Security Alerts, melodi tandingan motif) | Klik antarmuka, nada konfirmasi masuk, swoosh halaman, **satu aksen notifikasi** di Security Alerts (sementara: take 8) |
| E — JAGAD AI | 01:12,7–01:21,8 | S08 | Cerdas, modern, menenangkan | Kick setengah-waktu, pluck dua oktaf lebih tinggi, kilau frekuensi tinggi, harmoni Fmaj9–Gm9–Bbmaj9–Csus4 | Kilau digital ringan saat hasil pemeriksaan tampil (sementara: take 8) |
| F — Penutup | 01:21,8–01:32,0 | S09 | Tenang, premium, mudah diingat | Drum berhenti, kompleksitas turun bertahap (Bbmaj9 → Gm9 → Csus); swell + impact merek ringan di "SENTINEL." (87,47); motif C–G–F di jeda sebelum tagline; hanya pad Fmaj9 + kilau selama tagline (ducking −7 dB); bel F6 + sub F1 setelah "Noise.", ekor reverb, fade mulus sampai 92,0 | Whoosh mundur ke jendela highlight, whoosh premium ke logo penutup |

> **Catatan S05–S08:** waktu SFX antarmuka saat ini diambil dari klik nyata **take 8** yang dipetakan ke animatic. Setelah
> take 9 direkam, `tools/v90/audio/cues.py` membaca penanda take 9 (klik, ketikan, jawaban JAGAD) dan SFX dibangkitkan ulang.
> Frasa musik produk sudah diikat ke titik klik yang sama dengan jadwal rekaman take 9.

## Level SFX (dinormalisasi per kategori, relatif loudness VO)

| Kategori | Target | Contoh |
|---|---|---|
| texture | −20 LU (ketik kicker −26) | kilau peta, pindai, tik penghitung, hujan grid, gerak data |
| tick | −17 LU | odometer, split-flap |
| click | −18 LU | klik antarmuka |
| blip | −15 LU | nada pendaratan angka, penanda coral, konfirmasi, notifikasi, kilau JAGAD |
| whoosh_s | −14 LU | tilt, callout, menjauh, swoosh halaman |
| whoosh_l | −11 LU | dorong-tembus, whoosh logo, sapuan login, whoosh logo penutup |
| impact | −12 LU | low impact "miliar", thud Rp144,82 |

## Daftar isyarat lengkap

| # | Bus | Mulai | Selesai | Adegan | Isyarat | Kategori/catatan |
|---:|---|---|---|---|---|---|
| 1 | Musik | 00:00.00 | 00:26.27 | S01 | A1 drone gelap D (D1/D2/A2, filter membuka) | fade-in 2 s |
| 2 | SFX | 00:00.22 | 00:02.52 | S01 | kilau rakit peta (barat → timur, pan kiri → kanan) | texture |
| 3 | Musik | 00:01.06 | 00:25.37 | S01 | denyut sub 72 BPM (detak); 8-an mulai 'Namun' |  |
| 4 | SFX | 00:01.06 | 00:02.67 | S01 | ketik kicker sangat halus | texture, −6 dB dari kategori |
| 5 | Musik | 00:01.20 | 00:05.62 | S01 | pad Dm |  |
| 6 | Musik | 00:02.20 | 00:25.37 | S01 | tik pemantauan 16-an (halus) |  |
| 7 | SFX | 00:02.25 | 00:03.55 | S01 | tekstur pindai (garis pindai barat → timur) | texture |
| 8 | SFX | 00:03.42 | 00:05.92 | S01 | kilau anomali ilustrasi (jarang) | texture |
| 9 | Musik | 00:05.62 | 00:07.16 | S01 | pad Dm(add9) — '2023' |  |
| 10 | SFX | 00:05.66 | 00:06.11 | S01 | tik penghitung 2023 (rapat → jarang) | texture |
| 11 | SFX | 00:06.11 | — | S01 | nada pendaratan angka 2023 | blip |
| 12 | Musik | 00:07.16 | 00:09.42 | S01 | pad Bbmaj7/D — '2024' |  |
| 13 | SFX | 00:07.20 | 00:07.64 | S01 | tik penghitung 2024 (rapat → jarang) | texture |
| 14 | SFX | 00:07.64 | — | S01 | nada pendaratan angka 2024 | blip |
| 15 | SFX | 00:08.70 | 00:09.97 | S01 | whoosh lembut tilt ke 2025 | whoosh_s |
| 16 | Musik | 00:09.42 | 00:12.48 | S01 | pad Gm9/D — '2025' |  |
| 17 | SFX | 00:09.84 | 00:13.69 | S01 | tik penghitung 2025 (rapat → jarang) | texture |
| 18 | Musik | 00:12.48 | 00:14.26 | S01 | pad A7sus4 — tegang menuju '5,16' |  |
| 19 | SFX | 00:13.86 | — | S01 | pendaratan 5,16 (dua nada lembut) | blip |
| 20 | SFX | 00:14.24 | — | S01 | low impact terkendali — 'miliar' | impact |
| 21 | Musik | 00:14.26 | 00:15.96 | S01 | pad Dm — 'miliar' |  |
| 22 | SFX | 00:15.91 | 00:16.41 | S01 | sapuan halus callout | whoosh_s |
| 23 | Musik | 00:15.96 | 00:18.52 | S01 | pad kwint terbuka, ruang untuk 'Tidak semuanya…' |  |
| 24 | Musik | 00:18.52 | 00:22.18 | S02 | pad Eb/D (frigia) — 'Namun' |  |
| 25 | SFX | 00:18.52 | 00:18.78 | S02 | putaran odometer (match cut 'miliar') | tick |
| 26 | SFX | 00:18.74 | — | S02 | thud saat Rp144,82 mendarat | impact |
| 27 | SFX | 00:19.53 | 00:21.50 | S02 | hujan digital halus saat grid 6.609 terisi (pan kanan) | texture |
| 28 | SFX | 00:19.58 | 00:20.08 | S02 | ketik kicker 'KEJAHATAN SIBER' | texture |
| 29 | Musik | 00:22.18 | 00:24.90 | S02 | pad Dm(add9) cluster — Bank Jambi |  |
| 30 | SFX | 00:22.18 | 00:22.62 | S02 | split-flap mekanis kicker tanggal | tick |
| 31 | Musik | 00:22.49 | — | S02 | IMPACT tertahan — headline Bank Jambi (Dm add9) | sub 38 Hz + tonal + noise, ekor hall |
| 32 | Musik | 00:23.97 | 00:25.92 | S02 | riser transisi ke dorong-tembus |  |
| 33 | Musik | 00:24.90 | 00:25.67 | S02 | pad Bb(add9) — menuju dolly |  |
| 34 | SFX | 00:25.27 | 00:26.77 | S02 | whoosh dalam dorong-tembus | whoosh_l |
| 35 | SFX | 00:25.94 | 00:31.69 | S03 | gerak data halus (aliran), melambat bersama aliran | texture |
| 36 | Musik | 00:26.09 | 00:33.08 | S03 | B pad + sub: Dm – Bb – Gm – A (112 BPM) |  |
| 37 | Musik | 00:26.09 | 00:31.79 | S03 | arpeggio pentatonik D minor terfilter, 8-an → 16-an saat 'bagaimana', berhenti bersama aliran |  |
| 38 | Musik | 00:28.74 | 00:31.39 | S03 | riser ketegangan terkendali |  |
| 39 | SFX | 00:30.24 | 00:30.73 | S03 | 8 penanda coral (pentatonik naik) | blip |
| 40 | SFX | 00:32.43 | 00:33.59 | S03 | whoosh menjauh: informasi lain bergeser keluar | whoosh_s |
| 41 | Musik | 00:33.29 | — | S03 | nada temuan A5 (fokus satu catatan) |  |
| 42 | SFX | 00:34.24 | 00:35.16 | S03 | nada tipis garis seleksi → swell garis cahaya | whoosh_s |
| 43 | Musik | 00:35.32 | 00:36.42 | S04 | swell terbalik 'Perkenalkan,' → SENTINEL |  |
| 44 | SFX | 00:35.61 | 00:36.51 | S04 | whoosh premium berujung tepat di logo | whoosh_l |
| 45 | Musik | 00:36.43 | — | S04 | IMPACT TONAL MEREK — F(add9), sub F1 (D minor → F mayor) |  |
| 46 | Musik | 00:36.46 | 00:43.94 | S04 | pad Fmaj9 + kilau udara (optimis, premium) |  |
| 47 | Musik | 00:36.93 | 00:37.23 | S04 | MOTIF SENTINEL C6–G6–F6 (bel aditif) menjawab nama di jeda |  |
| 48 | SFX | 00:38.92 | 00:39.72 | S05 | swoosh sapuan cahaya kiri → kanan ke login | whoosh_l |
| 49 | Musik | 00:39.64 | 00:43.94 | S05 | intro login: motif lembut + pad, tanpa drum |  |
| 50 | SFX | 00:40.75 | — | S05 | UI (take 9): click | click |
| 51 | SFX | 00:40.93 | 01:06.53 | S05 | ketukan keyboard nyata (take 9) | key |
| 52 | SFX | 00:41.71 | — | S05 | UI (take 9): click | click |
| 53 | SFX | 00:43.94 | — | S05 | UI (take 9): click | click |
| 54 | Musik | 00:43.94 | 00:53.87 | S05 | D1 groove Overview: F – C/E – Dm7 – Bbmaj7 (~96.8 BPM) |  |
| 55 | SFX | 00:44.04 | — | S05 | UI (take 9): confirm | blip |
| 56 | SFX | 00:53.86 | — | S05 | UI (take 9): click | click |
| 57 | Musik | 00:53.87 | 01:03.44 | S05 | D2 groove Penelusuran: Dm7 – Bbmaj7 – F/A – C (~100.3 BPM) |  |
| 58 | SFX | 00:53.95 | — | S06 | UI (take 9): page | whoosh_s |
| 59 | SFX | 01:03.44 | — | S06 | UI (take 9): click | click |
| 60 | Musik | 01:03.44 | 01:12.66 | S06 | D3 groove Security Alerts: Bbmaj7 – C – Dm7 – Am7 (~104.1 BPM) |  |
| 61 | SFX | 01:03.52 | — | S07 | UI (take 9): alerts | blip |
| 62 | SFX | 01:05.17 | — | S07 | UI (take 9): click | click |
| 63 | SFX | 01:09.00 | — | S07 | UI (take 9): click | click |
| 64 | SFX | 01:09.08 | — | S07 | UI (take 9): detail | whoosh_s |
| 65 | SFX | 01:12.66 | — | S07 | UI (take 9): click | click |
| 66 | Musik | 01:12.66 | 01:21.85 | S07 | D4 groove JAGAD AI: Fmaj9 – Gm9 – Bbmaj9 – Csus4 (~104.5 BPM) |  |
| 67 | SFX | 01:14.02 | — | S08 | UI (take 9): click | click |
| 68 | SFX | 01:14.92 | — | S08 | UI (take 9): jagad_answer | blip |
| 69 | SFX | 01:18.25 | — | S08 | UI (take 9): click | click |
| 70 | SFX | 01:18.96 | — | S08 | UI (take 9): jagad_answer | blip |
| 71 | SFX | 01:21.75 | 01:22.45 | S08 | whoosh mundur ke jendela highlight | whoosh_s |
| 72 | Musik | 01:21.85 | 01:27.49 | S09 | F1 penutup: Bbmaj9 → Gm9 → Csus (kompleksitas turun, drum berhenti) |  |
| 73 | Musik | 01:26.59 | 01:32.00 | S09 | F2 logo: swell + impact merek ringan + MOTIF C6–G6–F6 (di jeda sebelum tagline), resolusi Fmaj9 |  |
| 74 | SFX | 01:26.69 | 01:27.54 | S09 | whoosh premium ke logo penutup | whoosh_l |
| 75 | Musik | 01:30.39 | 01:32.00 | S09 | aksen sonik merek: bel F6 + sub F1, ekor reverb |  |

## Ducking hasil solver (dB, pita vokal; musik di jeda = 0 dB)

L01 -10.7 · L02 -9.8 · L03 -7.9 · L04 -12.4 · L05 -14.0 · L06 -11.1 · L07 -14.0 · L08 -4.6 · L09 -12.3 · L10 -9.2 · L11 -10.8 · L12 -12.4 · L13 -8.4 · L14 -3.0 · L15 -9.5 · L16 -5.5

Target jarak pita vokal (300–4000 Hz) musik+SFX di bawah VO: 15 dB; L07 18 dB; L15–L16 20 dB (ruang nama merek dan tagline).
