# SESSION HANDOFF — SENTINEL 90 detik (audio-first)

Untuk sesi Claude berikutnya. Baca ini, lalu `PRODUCTION-STATUS.md`. Proyek **bukan repo Git**; jangan `git init`/reset.

## Konteks satu paragraf

Pemilik membuat VO final di ElevenLabs (suara "Roger", 89,809 s). Produksi baru = iklan ±92 s yang **mengikuti VO itu**
(tidak boleh diregenerasi, dipercepat, atau diubah pitch-nya). Dibangun di proyek yang sama dengan film 75 detik
(`~/SENTINEL-Solo-Commercial`, Remotion 4.0.538) tetapi di folder kode terpisah `src/v90/` dan komposisi baru `V90`
(60 fps) / `V90-Animatic` (30 fps). Film 75 detik (`Film`, `src/scenes/*`, `out/final/`) tidak boleh diubah.

## Di mana semuanya

| Hal | Lokasi |
|---|---|
| VO asli (baca-saja) + salinan kerja | `public/assets/audio/vo-roger/` |
| Alignment (sumber kebenaran timing) | `src/v90/vo-alignment.json`; laporan `docs/v90/audio/ALIGNMENT-REPORT.md`; bangun ulang: `python3 tools/v90/build_alignment.py` |
| Kode adegan | `src/v90/` — `time.ts` (offset 0,8 s, akses waktu kata), `common.tsx`, `S1Data`, `S2Case`, `S3Noise`, `S4Reveal`, `AnimaticUI` (placeholder take 8), `Captions90`, `Film90` |
| Dokumen | `STORYBOARD.md`, `CAMERA-CHOREOGRAPHY.md`, `ART-DIRECTION.md`, `FACT-CHECK-LEDGER.md`, `ASSET-MANIFEST.md`, `QA-REPORT.md`, `PRODUCTION-STATUS.md` |
| Arsip dokumen 75 detik | `docs/archive-75s/` |
| Sumber fakta + checksum | `docs/v90/sources/` |
| Preview/animatic | `out/v90/previews/`, still QA `out/v90/stills/` |

## Perintah

```bash
cd ~/SENTINEL-Solo-Commercial
sudo tools/run.sh npx tsc --noEmit
# still QA (frame pada 60 fps = detik × 60)
sudo env FILM_MEM=6g tools/run.sh node tools/stills.mjs V90 "90,900,1500" out/v90/stills/<nama> 0.5
# preview pembuka 0–38,85 s (1080p60, ±2 menit)
sudo tools/v90/render.sh V90 out/v90/previews/<nama>.mp4 0-2330 1
# animatic penuh (30 fps, 960×540, take 8 placeholder; butuh RAM lebih)
sudo env FILM_MEM=8g CONC=3 tools/v90/render.sh V90-Animatic out/v90/previews/<nama>.mp4 "" 0.5
# transkripsi / alignment ulang (toolbox; model di .home/hf)
sudo docker run --rm --user 1000:1000 -e HOME=/work/.home -e HF_HOME=/work/.home/hf -e HF_HUB_OFFLINE=1 -v "$PWD:/work" -w /work \
  iotshield-film:tools /work/.home/venv-align/bin/python tools/v90/force_align_w2v.py public/assets/audio/vo-roger/vo-roger-work-44k1.wav docs/v90/audio/w2v-forced-alignment.json
python3 tools/v90/build_alignment.py
```

## Audio (CP-08)

```bash
# skor + SFX + mix (±15 s) → public/assets/audio/v90/*.wav, docs/v90/audio/{mix-report,cue-log}.json
sudo docker run --rm --user 1000:1000 --cpus=8 --memory=8g -e HOME=/work/.home -v "$PWD:/work" -w /work iotshield-film:tools \
  /opt/py/bin/python tools/v90/audio/score.py            # opsional: --target -16
python3 tools/v90/audio/make_cue_sheet.py                # MUSIC-CUE-SHEET.md dari cue-log
# QA: level per peristiwa, Whisper per kalimat, spektrogram
sudo docker run ... /opt/py/bin/python tools/v90/audio/event_levels.py
sudo docker run ... -e HF_HOME=/work/.home/hf -e HF_HUB_OFFLINE=1 ... tools/v90/audio/whisper_lines.py docs/v90/audio/whisper-lines-check.json public/assets/audio/v90/sentinel-mix.wav
# preview bersoundtrack: render lalu fade audio 0,4 s di ujung potongan
sudo tools/v90/render.sh V90 out/v90/previews/.raw.mp4 0-2330 1
sudo tools/run.sh ffmpeg -i out/v90/previews/.raw.mp4 -c:v copy -af "afade=t=out:st=38.45:d=0.42" -c:a aac -b:a 256k <out>.mp4
```

- Waktu isyarat: `tools/v90/audio/cues.py` meniru rumus adegan TSX. **Jika rumus waktu di `src/v90/*.tsx` berubah, ubah juga di sini.**
- `V90`/`V90-Animatic` memakai `audio: "mix"` (berkas `sentinel-mix.wav`, mulai frame 0). `audio: "vo"` = VO asli saja.
- Setelah take 9: ganti `ui_events_take8()` dengan pembaca penanda take 9 (klik, ketikan, jawaban JAGAD), bangkitkan ulang.
- Saya (Claude) tidak bisa mendengar: setiap perubahan mix harus diukur ulang dan didengar pemilik.

## Keputusan yang sudah diambil (jangan diulang tanpa alasan)

1. **Offset VO 0,80 s**, durasi film **92,00 s** (ekor 1,65 s setelah "Noise.").
2. **60 fps** untuk master; animatic 30 fps hanya karena memakai komponen 75 detik (bergantung 30 fps).
3. **Timing utama = forced alignment model Apache-2.0** (MMS_FA diganti karena bobotnya CC-BY-NC 4.0).
4. Angka 2023/2024/2025 **tidak** pernah tampil sebagai tren; 2023/2024 keluar layar sebelum 2025.
5. Label 2024 netral "anomali tercatat" (sumber menulis "anomali serangan siber").
6. Keputusan pemilik dari film 75 detik tetap berlaku: tanpa manusia/wajah/avatar; UI asli build -13 + data demo berlabel;
   JAGAD = berbasis aturan; panel IoT Shield disembunyikan di stack rekam; tanpa logo SMK/IoT Shield.

## Final (CP-09/CP-10, 11 Nov 2026)

```bash
# render master bersih (±16 menit; 3 bagian; frame PNG; audio = mix master) dan versi subtitle
sudo tools/v90/render_final.sh out/v90/final/SENTINEL-90s-2K60-master.mp4
sudo tools/v90/render_final.sh out/v90/final/SENTINEL-90s-2K60-subtitle.mp4 '{"mode":"final","captions":true,"audio":"mix"}'
python3 tools/v90/make_srt90.py out/v90/final/SENTINEL-90s.id.srt
# paket unduhan pemilik (tidak menimpa paket lama; host tanpa `zip` → zipfile Python)
tools/v90/make_share_final.sh 2026-11-11   # → out/share/SENTINEL-v90-FINAL-2K60-<tgl>.zip + …-stems-mix-v2-<tgl>.zip
# QA otomatis (format, loudness, hitam, diam, duplikat/lompatan, sinkron audio, Whisper per kalimat)
sudo tools/v90/qa_final.sh out/v90/final/SENTINEL-90s-2K60-master.mp4 out/v90/final/qa-master
# interval gerak-rendah: ukur ulang beda antar-frame di resolusi penuh
sudo docker run --rm --user 1000:1000 -v "$PWD:/work" -w /work iotshield-film:tools /opt/py/bin/python tools/v90/qa_holds.py out/v90/final/SENTINEL-90s-2K60-master.mp4 out/v90/final/qa-master/freeze.txt out/v90/final/qa-master/holds.json
# musik relatif VO per kalimat + angka master → laporan audio
sudo docker run --rm --user 1000:1000 -v "$PWD:/work" -w /work iotshield-film:tools /opt/py/bin/python tools/v90/audio/line_loudness.py out/v90/final/qa-master docs/v90/audio/master-measure.json
python3 tools/v90/audio/make_audio_qa.py docs/v90/audio/master-measure.json
# take baru (bila perlu): plan → rekam (±25 menit nyata; jangan saat render) → encode → take9.json
python3 tools/v90/make_capture_plan.py
cd capture && sudo ./make-fixture.sh && sudo env TAKE=take9c ./run-py.sh record_v90.py > out/take9c.log 2>&1 && cd ..
sudo tools/run.sh python capture/encode90.py capture/out/take9c public/assets/recordings/sentinel-session-take9.mp4
python3 tools/v90/make_take90.py take9 && sudo rm -rf capture/out/take9c/frames
```

**Pelajaran teknis take 9 / render 2K:**
- Chip JAGAD untuk rekomendasi berlabel **"◆ Saran"** (bukan "Rekomendasi"). Locator yang salah menahan perekam 30 s nyata.
- `box()` perekam memakai timeout 2,5 s agar kotak yang tidak ada tidak menggeser jadwal.
- Penanda di dalam potongan edit (mis. `dashboard_mount`, `dashboard_data`) tidak punya waktu film → jangan dipakai untuk kamera;
  pakai waktu titik potong (`CUT_FILM`).
- Properti penanda yang bukan kotak (mis. teks `row`) pernah terbaca sebagai kotak → keyframe NaN → kamera rusak 4 s.
  `mb()` kini memvalidasi kotak dan `buildCam` menolak keyframe tak-hingga. Selalu dump keyframe (esbuild) setelah mengubah kamera.
- Zoom yang berbalik arah menghasilkan kecepatan nol; letakkan titik balik di dalam larut/transisi atau beri pan yang terus jalan.
- `--scale` harus `1.3333333333333333` (presisi penuh) agar 1080×scale = 1440 bulat.
- `Config.setVideoImageFormat("jpeg")` di remotion.config.ts → master memakai `--image-format=png`.
- Perekam: ±5,8 frame/detik nyata di halaman login (WebGL) pada 4096×2304; K 0,035 memberi ±400 frame/detik virtual di dashboard.
- Subtitle (`Captions90`) memakai `text-wrap: balance`, jadi kotak cue dua baris selalu selebar maksimum. Lebar 1000 px
  menyentuh label "Data Demonstrasi" (x ≥ 1447); kini 920 px. Setelah mengubah subtitle/label, cek crop bawah frame cue dua baris.
- Angka 2024 S01 menghitung naik sampai 8,53 s (tilt keluar 8,80 s): frame sebelum itu sengaja menampilkan angka antara.

## Pembersihan 11 Nov 2026 (disetujui pemilik)

Dihapus: render uji tersembunyi, `out/v90/previews`, `out/v90/stills`, `out/checkpoints`, `out/rejected`, zip CP08, rekaman take 3–7,
`.home/hf` dan `.home/venv-align` (model Whisper/alignment ±5 GB), cache pip/npm. Stack rekam `sentinel-solo-capture` dimatikan.
Akibatnya: perintah alignment/Whisper di atas perlu membuat ulang venv dan mengunduh ulang model; rekam ulang perlu
`sudo docker compose -f capture/compose.yml up -d` dulu. Render final tetap bisa (node_modules dan take 9 masih ada).

## Video di website (11 Nov 2026)

Film tampil di `~/sentinel-website` (bagian "Video" di bawah hero, `/id` dan `/en`). Berkas web dibuat dari master:
1080p60 MP4 (x264 slow CRF 21, audio `sentinel-mix.wav` AAC 192k), WebM VP9/Opus (CRF 33) sebagai cadangan untuk
browser tanpa H.264, poster frame 47,2 s, dan subtitle `python3 tools/v90/make_web_vtt.py <dir>` (ID dari SRT final, EN
terjemahan per cue dengan timing yang sama). Versi baru harus diberi nama baru (`-v2`), karena `/media/*` di-cache immutable.

## Langkah berikutnya

Tidak ada yang wajib. Revisi kecil: ubah kode adegan → render ulang versi yang perlu (±16 menit) → `qa_final.sh` → perbarui `QA-REPORT.md` dan `out/v90/final/SHA256SUMS`.
