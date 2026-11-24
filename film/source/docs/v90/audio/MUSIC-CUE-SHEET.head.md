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

