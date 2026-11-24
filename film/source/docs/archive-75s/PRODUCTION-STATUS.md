# PRODUCTION STATUS — SENTINEL Solo Commercial (75 detik, product-first)

Dokumen status utama dan serah terima antarsesi. **Baca ini dulu.** Terakhir diperbarui 11 November 2026.

## 0. Lokasi dan proyek lain

| Folder | Isi | Status |
|---|---|---|
| `~/SENTINEL-Solo-Commercial` | **Proyek aktif.** Iklan 75 detik SENTINEL saja, product-first, tanpa manusia | **CP-R08 selesai.** Final dengan narator guide |
| `~/SENTINEL-Commercial` | V1: iklan 55 detik SENTINEL × IoT Shield, selesai CP-00–CP-10 | Arsip, jangan diubah |
| `~/SENTINEL-Commercial-V2` | Salinan V1 + draf 75 detik yang tidak dilanjutkan | Arsip, jangan diubah |

Prompt pemilik sering menyebut `~/SENTINEL-Commercial`; yang dimaksud adalah proyek aktif di atas. Proyek aktif **bukan
repo Git**. Jangan `git init` atau commit tanpa instruksi pemilik. Rekaman take 2–8 tetap di `public/assets/recordings/`.

## 1. Checkpoint

| CP | Isi | Status | Bukti |
|---|---|---|---|
| CP-00 – CP-07 | Brief, referensi gerak, cek fakta, audit fitur, naskah, rekaman UI | Selesai | `PROJECT-BRIEF.md`, `MOTION-REFERENCES.md`, `FACT-CHECK.md`, `FEATURE-AUDIT.md`, `VOICEOVER-SCRIPT.md` |
| CP-R01 | Audit karakter dan aset lama | Selesai | `REVISION-AUDIT.md` |
| CP-R02 | Art direction + storyboard | Selesai | `ART-DIRECTION.md`, `STORYBOARD.md`, `SHOT-LIST.md`, `TIMELINE.json` (v1.2) |
| CP-R03 | Koreografi kamera + riset transisi | Selesai | `CAMERA-CHOREOGRAPHY.md`, `MOTION-REFERENCES.md` |
| CP-R04 | Produksi scene pengganti | Selesai | `src/scenes/*`, rekaman **take 8** |
| CP-R05 | Preview untuk persetujuan | **Disetujui pemilik** (11 Nov 2026, dengan keputusan menyembunyikan panel IoT Shield) | `out/checkpoints/CPR05/CPR05-full-preview-v3.mp4` |
| CP-R06 | Integrasi audio + subtitle | Selesai (narator tetap guide) | `tools/temp_score.py` (ducking adaptif), N11a/N11b, `tools/qa_mix.py` |
| CP-R07 | Render final | Selesai | `out/final/SENTINEL-Commercial-75s-FINAL-guideVO.mp4` |
| CP-R08 | QA menyeluruh | **Lulus dengan dua catatan sementara** | `QA-REPORT.md`, `out/final/qa/` |

## 2. Deliverable (`out/final/`)

`SENTINEL-Commercial-75s-FINAL-guideVO.mp4` (subtitle tertanam), `SENTINEL-Commercial-75s.id.srt`,
`SENTINEL-Commercial-thumbnail.png`, `SHA256SUMS`, `QA-REPORT.md`. Akhiran `guideVO` sengaja dipakai: suara narator
belum berlisensi untuk publikasi luas.

## 3. Yang dikerjakan sesi 11 Nov 2026 (lanjutan)

| # | Perubahan | Berkas |
|---|---|---|
| 1 | Audit: preview CP-R05 yang dilaporkan sesi sebelumnya ternyata belum ada; laporan dikoreksi | `REVISION-REPORT.md` |
| 2 | **Avatar wajah JAGAD** diganti fallback "AI" bawaan aplikasi (`/jagad-face.png` tidak dimuat di stack rekam) | `capture/record.py` |
| 3 | **Panel "Skenario deteksi IoT Shield" disembunyikan** (keputusan pemilik) dengan satu aturan CSS di stack rekam; Overview langsung KPI → peta. Kamera S05 tidak perlu disetel ulang | `capture/record.py`, `FEATURE-AUDIT.md` §4, `ART-DIRECTION.md` |
| 4 | Take 7 lalu **take 8** (build `2e59b5f-13`, data demo baru). Klik nyata: Masuk f900, IP f1200, Lihat semua alert f1488, Analisis JAGAD f1710 | `public/assets/recordings/sentinel-session-take8.*`, `src/generated/session-take.marks.json` |
| 5 | Kamera sesudah potongan JAGAD: mundur ke s 1,24 (f1745) membingkai panel utuh, lalu dorong ke jawaban Risk Score | `src/scenes/UIStage.tsx` |
| 6 | Grid S09 600 px + jarak 40 px (label tidak menimpa jendela) | `src/scenes/Highlights.tsx` |
| 7 | Label "Ilustrasi aktivitas jaringan" di S02 | `src/scenes/ActivityStream.tsx` |
| 8 | Easing `drift`: tahan logo S03 dan penutup tetap bergerak (tidak beku) | `src/lib/motion.ts`, `src/scenes/LogoScenes.tsx` |
| 9 | **Bug audio: "Without the Noise" tidak terdengar** di preview v1–v3 (Sequence N11 dipotong f2232, ucapan berakhir f2263). N11 dipecah jadi `N11a.wav`/`N11b.wav`, Sequence audio sampai akhir film, transisi I dan penutup dimajukan 12 frame | `src/Film.tsx`, `TIMELINE.json`, `src/generated/vo-guide.json`, `public/assets/generated/vo-guide/N11a.wav`, `N11b.wav` |
| 10 | **Ducking adaptif**: musik ≥ 12 dB di bawah narasi per baris (sebelumnya N01/N02 ±6 dB, N11a 3,6 dB) | `tools/temp_score.py` |
| 11 | Alat QA baru | `tools/qa_full.sh`, `tools/qa_luma.py`, `tools/qa_mix.py`, `tools/make_srt.py`, `tools/verify_captions.py` |
| 12 | Dokumen disinkronkan | semua dokumen di root proyek |

## 4. Masalah terbuka

| # | Masalah | Tindakan |
|---|---|---|
| 1 | Narator = guide edge-tts `id-ID-ArdiNeural` −4%, **tidak berlisensi untuk publikasi luas** | Rekam narator manusia/TTS berlisensi (persetujuan pemilik untuk layanan berbayar). Panduan: `VOICEOVER-SCRIPT.md` §5b–§6 |
| 2 | Musik = skor sintesis sementara (orisinal, bebas lisensi pihak ketiga, lolos uji level) | Pemilik menilai; komposisi final bila perlu |
| 3 | f748–766: subtitle N04 menutupi ujung perisai intro login ±0,6 s | Minor, diterima |
| 4 | Penutup mulai 01:10,6, bukan 01:11 | Disengaja agar tagline lisan utuh |

## 5. Perintah

```bash
cd ~/SENTINEL-Solo-Commercial
sudo tools/run.sh npx remotion studio                       # preview interaktif
sudo tools/run.sh npx tsc --noEmit                          # typecheck
# Render film utuh (±10 menit). FILM_MEM=8g + cache 700 MB: dengan 6g render bisa OOM di S09 (4 jendela video).
sudo env FILM_MEM=8g tools/run.sh npx remotion render Film out/final/<nama>.mp4 \
  --props='{"animatic":false,"guideAudio":true,"captions":true,"tempScore":true}' \
  --concurrency=3 --offthreadvideo-cache-size-in-bytes=700000000 --offthreadvideo-video-threads=2 \
  --codec=h264 --pixel-format=yuv420p --color-space=bt709 --crf=16 --audio-codec=aac --audio-bitrate=256k
# QA
sudo tools/run.sh tools/qa_full.sh out/final/<nama>.mp4 out/final/qa
sudo tools/run.sh python tools/qa_luma.py out/final/<nama>.mp4 8
sudo tools/run.sh python tools/qa_mix.py
python3 tools/cam_qa.py
python3 tools/make_srt.py out/final/<nama>.id.srt
sudo docker run --rm --network none --user 1000:1000 -e HOME=/work/.home -e HF_HOME=/hf -e HF_HUB_OFFLINE=1 \
  -v "$PWD:/work" -v /home/kelompokiot2/iotshield-film-v2/.home/hf:/hf:ro -w /work iotshield-film:tools \
  python tools/verify_captions.py out/final/<nama>.mp4 out/checkpoints/CPR05/subtitles-qa-with-N11.srt /work/out/final/qa/captions-verify.json
# Rekam take baru (stack rekam sentinel-solo-capture di 127.0.0.1:9447 harus hidup; jangan saat render)
cd capture && sudo ./make-fixture.sh && sudo env TAKE=take9 ./run-py.sh record.py > out/take9.log 2>&1 && cd ..
sudo tools/run.sh python capture/encode.py capture/out/take9 public/assets/recordings/sentinel-session-take9.mp4
sudo tools/run.sh ffmpeg -v error -y -sseof -0.3 -i public/assets/recordings/sentinel-session-take9.mp4 -update 1 -q:v 2 public/assets/recordings/take9-last.jpg
python3 tools/make_take.py take9 && rm -rf capture/out/take9/frames && sudo tools/run.sh python tools/temp_score.py
```

**Pelajaran teknis:**
- Data demo memakai waktu "sekarang"; buat ulang tepat sebelum merekam (Risk Score JAGAD menghitung jendela 60 menit).
- Waktu jawaban JAGAD bervariasi ±0,4 s antar-take; kunci kamera S08 sudah relatif terhadap penanda (`F_RISK`, `F_ANS`).
- `freezedetect` frame penuh selalu menandai tahan logo S03; uji yang benar adalah crop area logo `crop=900:420:510:320`.
- Narasi tanpa subtitle (N11) tidak tertangkap uji Whisper biasa; pakai `subtitles-qa-with-N11.srt` dan `tools/qa_mix.py`.
- Stack rekam V2 (`sentinel-commercial-v2-capture`) dan stack rekam proyek ini (`sentinel-solo-capture`) masih hidup.
  Keduanya sekali pakai dan terisolasi; hentikan hanya bila pemilik setuju.

## 6. Langkah berikutnya

1. Pemilik menonton `out/final/SENTINEL-Commercial-75s-FINAL-guideVO.mp4`.
2. Narator final (manusia/berlisensi): rekam N01–N11b sesuai `VOICEOVER-SCRIPT.md`, ganti berkas di
   `public/assets/generated/vo-guide/` (atau folder baru + ubah `Film.tsx`), sesuaikan `vo-guide.json` (waktu kata),
   jalankan `tools/temp_score.py`, render, dan seluruh QA di §5. Lalu ganti nama keluaran tanpa `guideVO`.
3. Opsional: versi tanpa subtitle tertanam (`captions:false`) untuk layar presentasi yang memakai `.srt`.
