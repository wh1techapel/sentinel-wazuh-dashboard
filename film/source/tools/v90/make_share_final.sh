#!/usr/bin/env bash
# Paket unduhan hasil final 90 detik → out/share/ (zip tanpa kompresi untuk video; tidak menimpa paket lama).
# Pemakaian: tools/v90/make_share_final.sh [tanggal]
set -euo pipefail
cd "$(dirname "$0")/../.."
D="${1:-2026-11-11}"
F=out/v90/final
OUT=out/share
NAME="SENTINEL-v90-FINAL-2K60-$D"
STEMS="SENTINEL-v90-FINAL-stems-mix-v2-$D"
for z in "$OUT/$NAME.zip" "$OUT/$STEMS.zip"; do [ -e "$z" ] && { echo "sudah ada: $z (tidak ditimpa)"; exit 1; }; done
mkdir -p "$OUT"; T=$(mktemp -d "$OUT/.pkg-XXXXXX"); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/$NAME/video" "$T/$NAME/docs" "$T/$STEMS"
ln "$F/SENTINEL-90s-2K60-master.mp4" "$F/SENTINEL-90s-2K60-subtitle.mp4" "$F/SENTINEL-90s.id.srt" "$T/$NAME/video/" 2>/dev/null || \
  cp "$F/SENTINEL-90s-2K60-master.mp4" "$F/SENTINEL-90s-2K60-subtitle.mp4" "$F/SENTINEL-90s.id.srt" "$T/$NAME/video/"
cp QA-REPORT.md docs/v90/audio/AUDIO-QA-REPORT.md docs/v90/audio/MUSIC-CUE-SHEET.md "$F/contact-sheet-master.jpg" "$T/$NAME/docs/"
cp "$F/SHA256SUMS" "$T/$NAME/video/SHA256SUMS"
cat > "$T/$NAME/README.txt" <<'EOF'
SENTINEL — Iklan 90 detik, versi final 2K 60 fps (11 November 2026)

video/SENTINEL-90s-2K60-master.mp4    Versi bersih tanpa subtitle. 2560x1440, 60 fps, 92 detik,
                                       H.264 + AAC 320 kb/s, -15 LUFS / -1,8 dBTP.
video/SENTINEL-90s-2K60-subtitle.mp4  Sama, dengan subtitle Bahasa Indonesia tertanam.
video/SENTINEL-90s.id.srt             Subtitle terpisah (untuk platform yang mendukung SRT).
docs/QA-REPORT.md                     Hasil QA final (otomatis + visual) dan bug yang sudah diperbaiki.
docs/AUDIO-QA-REPORT.md               Keseimbangan narasi vs musik per kalimat (mix v2).
docs/MUSIC-CUE-SHEET.md               Daftar isyarat musik dan SFX.
docs/contact-sheet-master.jpg         Satu frame tiap 2 detik dari master.
video/SHA256SUMS                      Cek keutuhan: cd video && sha256sum -c SHA256SUMS

Catatan
- UI yang tampil adalah rekaman nyata SENTINEL (build 2e59b5f-13) dengan data demonstrasi berlabel.
- Musik dan SFX orisinal hasil sintesis (tanpa sampel/loop pihak ketiga). Narasi = berkas ElevenLabs asli;
  pastikan paket akun ElevenLabs mengizinkan pemakaian komersial.
- Putar dengan pemutar yang mendukung 60 fps (VLC, mpv, QuickTime, browser).
EOF
cp public/assets/audio/v90/sentinel-{mix,music,sfx,voice-mix,music-dry}.wav public/assets/audio/v90/SHA256SUMS "$T/$STEMS/"
# host tidak punya `zip`: arsip dibuat dengan zipfile Python (tanpa kompresi; MP4/WAV hampir tidak terkompresi)
python3 - "$T" "$OUT" "$NAME" "$STEMS" <<'PY'
import os, sys, zipfile
T, OUT, *names = sys.argv[1:]
for n in names:
    with zipfile.ZipFile(os.path.join(OUT, n + ".zip"), "w", compression=zipfile.ZIP_STORED, allowZip64=True) as zf:
        for root, _, files in os.walk(os.path.join(T, n)):
            for f in sorted(files):
                full = os.path.join(root, f)
                zf.write(full, os.path.relpath(full, T))
PY
(cd "$OUT" && sha256sum "$NAME.zip" > "$NAME.zip.sha256" && sha256sum "$STEMS.zip" > "$STEMS.zip.sha256")
ls -la "$OUT/$NAME.zip" "$OUT/$STEMS.zip"
unzip -l "$OUT/$NAME.zip"
