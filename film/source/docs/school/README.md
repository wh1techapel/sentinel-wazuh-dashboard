# SENTINEL for School — teaser "Coming Soon": source & cara membangun ulang

Produksi ketiga di proyek ini (Remotion 4.0.538), terpisah dari film 75 detik dan iklan 92 detik (keduanya tidak diubah;
teaser hanya MENGIMPOR komponen `src/v90/*`). Storyboard + timing: `STORYBOARD.md`. QA: `QA-REPORT.md`.

| Hal | Lokasi |
|---|---|
| VO asli (baca-saja, SHA-256 `3052e6ba…`) + salinan kerja WAV | `public/assets/audio/vo-school/` |
| Timing kata (sumber kebenaran) | `src/school/vo-alignment.json` ← `tools/school/transcribe_school.py` + `tools/school/build_alignment.py` |
| Kode adegan | `src/school/`: `time.ts`, `ui.tsx`, `S1Trace`, `S2Investigate` (S2+S3), `S4Workspaces`, `S5Learn`, `S67Brand` (S6+S7), `FilmSchool`, `V90LoopIn` (tambalan pembuka loop), `_qa/SeamTest` (QA sambungan) |
| Komposisi | `School` (60 fps, final), `School-Preview` (30 fps), `V90-LoopIn` (60 frame), `QA-Seam` |
| UI asli (3840×2160) + kotak elemen | `public/assets/school/ui/*.png`, `src/school/generated/shots.json`, `fixture-lines.json` |
| Stack rekam UI (sekali pakai, image academy-4249779, 127.0.0.1:9449) | `capture-school/` (`make-env.sh`, `make-fixture.js`, `compose.yml`, `capture.py`, `run-py.sh`) |
| Musik + SFX + mix (sintesis orisinal) | `tools/school/audio/score_school.py` → `public/assets/audio/school/` + `out/school/audio/ext-*.wav` |
| Audio loop | `tools/school/audio/assemble_loop.py` → `out/school/loop/loop-mix.wav` |
| Hasil | `out/school/final/` |

## Perintah

```bash
cd ~/SENTINEL-Solo-Commercial
sudo tools/run.sh npx tsc --noEmit
# still QA (frame = detik × 60)
sudo env FILM_MEM=6g tools/run.sh node tools/stills.mjs School "600,1200,2000" out/school/stills/x 0.5 '{"audio":"none"}'
# audio: skor + SFX + mix teaser (±15 s), lalu audio loop
sudo docker run --rm --user 1000:1000 --cpus=8 --memory=8g -e HOME=/work/.home -v "$PWD:/work" -w /work iotshield-film:tools /opt/py/bin/python tools/school/audio/score_school.py
sudo docker run --rm --user 1000:1000 --cpus=8 --memory=8g -e HOME=/work/.home -v "$PWD:/work" -w /work iotshield-film:tools /opt/py/bin/python tools/school/audio/assemble_loop.py
# preview cepat 540p30 bersuara
sudo env CONC=6 tools/v90/render.sh School-Preview out/school/previews/preview.mp4 "" 0.5 '{"audio":"mix"}'
# final teaser (±70 s) lalu loop (±2 menit)
sudo tools/school/render_teaser.sh out/school/final/SENTINEL-for-School-Teaser.mp4
sudo tools/school/build_loop.sh
# QA file final
sudo tools/school/qa_school.sh out/school/final/SENTINEL-for-School-Teaser.mp4 out/school/final/qa-teaser
sudo tools/school/qa_school.sh out/school/final/SENTINEL-Complete-Loop.mp4 out/school/final/qa-loop out/school/loop/loop-mix.wav "5,12;40,50;95,105;120,128"
```

## Aturan & pelajaran

- Waktu isyarat audio (`score_school.py`) meniru rumus waktu di `src/school/*.tsx` (S1/S2/S4/S5/S6). **Ubah keduanya bersamaan.**
- Frame 0 teaser harus sama dengan `S9Closing` pada t = 92,0 s: jangan menambah lapisan bertransform di S1 sebelum logo menutup
  (rasterisasi teks berubah). Cek dengan komposisi `QA-Seam` (`which: s1` vs `v90at92` harus identik).
- Frame 0 iklan pertama hitam → file loop memakai `V90-LoopIn`; gabungkan di YUV (`build_loop.sh`), jangan lewat PNG/RGB
  (master punya geser warna ±1 level akibat encode; tambalan yang dienkode sama persis cocok 51–54 dB).
- Kamera: hindari titik balik semua sumbu sekaligus (kecepatan nol → frame kembar); beri satu sumbu yang terus bergerak.
- Tahan statis > 0,5 s terbaca beku: beri drift pelan (S3 1 → 1,03, S4 panggung +3 %, kunci merek +5,5 %).
- Italic sintetis Inter melewati kotak huruf: `MaskWord` untuk "for School" diberi padding + margin negatif.
- UI rekam: `capture.py` membekukan jam browser setelah semua peristiwa seed (jam topbar sama di semua shot), menyembunyikan
  panel skenario, memblokir gambar wajah JAGAD. Stack dihentikan setelah rekam (`docker compose -f capture-school/compose.yml down -v`).
