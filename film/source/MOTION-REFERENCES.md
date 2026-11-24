# MOTION REFERENCES — SENTINEL Solo Commercial

> Diperbarui untuk revisi product-first (CP-R03): keputusan 7–9 disesuaikan; addendum referensi peluncuran produk SaaS ada di bagian akhir setelah riset selesai.

CP-01, 11 November 2026. Bagian "Keputusan" di bawah merangkum apa yang dipakai di film dan di mana. Catatan riset
lengkap mengikutinya: 42 referensi dengan URL, status (dibuka atau hanya dari hasil pencarian), teknik, timecode
(hanya jika terverifikasi), alasan, penerapan, risiko, dan batasan lisensi. Salinan mentahnya ada di
`docs/research/motion-references-notes.md`.

**Batasan riset:** video tidak ditonton dan audio tidak didengar. Timecode hanya diambil dari chapter atau deskripsi
YouTube; posisi adegan dari thumbnail seek-bar ditandai "≈ (storyboard)" dan bukan timecode terverifikasi. Tidak
ditemukan TV commercial khusus IBM X-Force Cyber Range; yang ada halaman promosi resmi dan satu spot IBM Security.
Semua karya adalah **referensi saja**: tidak ada potongan, frame, musik, atau desain yang disalin.

## Keputusan untuk SENTINEL

| # | Keputusan | Dasar (ID catatan) | Diterapkan di |
|---|---|---|---|
| 1 | Zoom dianimasikan di ruang **logaritma** (`ln s`) | Google Earth Studio "Logarithmic Altitude" (B8), Powers of Ten (B10) | Semua kamera, `src/lib/motion.ts` |
| 2 | Laju zoom rata-rata ≤ 2×/detik, puncak ≤ 3×/detik. Zoom-through lebih cepat hanya ≤ 10 frame dengan motion blur 180° | B10, B16, B29 | Transisi A dan B diperpanjang dan dilunakkan |
| 3 | Pan yang harus terbaca ≤ 9 px/frame; lebih cepat hanya dengan blur | RED panning speed (B17) | UI (E, F, G), peta |
| 4 | Satu gerak besar per ±8–10 detik; perpindahan lain lewat cahaya, warna, atau opasitas | Val Head / A List Apart (B29), Apple HIG (B30) | Ritme A→B→C→D…→I |
| 5 | "One take" = tahan, lalu satu gerak yang termotivasi; sambungan disembunyikan di benda, kegelapan, atau cahaya | Volvo *Epic Split*, Honda *Cog* (A4), *1917* (B14) | B (bokeh), C (runtuh ke garis), H (layar = monitor) |
| 6 | Match cut berdasarkan bentuk dan posisi (graphic match) | StudioBinder match cut (B11) | B: titik cahaya → bokeh monitor; D: wordmark → wordmark login |
| 7 | Dorong-tembus dua bidang dengan parallax lensa fisik (kartu `D=1`, aliran aktivitas `D=4`); maksimal 4 lapisan | Multiplane (B21), dolly (B12), transisi lewat objek (B13), B29 | Transisi B (berita → aliran aktivitas) |
| 8 | ~~Karakter on twos~~ — **dibatalkan** (revisi product-first: tanpa karakter). Satu-satunya jejak pengguna adalah kursor dan cincin klik dari jejak mouse nyata | CrowdStrike demo (A2), Material (B20) | S04–S08 |
| 9 | Satu "lensa" per adegan dan cahaya sebagai motif penghubung (garis cyan); pengaruh anime hanya di grading dan pencahayaan, tanpa ilustrasi tokoh | Shinkai (B22, B23), Oshii (B24) | S02→S03, S10 |
| 10 | Kedatangan pada UI memakai deselerasi panjang (Material emphasized decelerate 0.05, 0.7, 0.1, 1); durasi bertambah sesuai jarak | Material motion (B20) | Push-in ke kartu login, KPI, Log Detail |
| 11 | Satu fitur disorot satu kali, lalu tahan ≥ 45–60 frame tanpa gerak berarti saat teks dibaca | CrowdStrike demo (A2) | S05–S08 |
| 12 | `interpolate` selalu di-clamp; `CameraMotionBlur` hanya di segmen ilustrasi cepat (5–10 sampel); `zoomBlur` dan `HtmlInCanvasMotionBlur` tidak dipakai karena butuh flag Chrome eksperimental | Remotion docs (B1, B3, B4) | Kode |
| 13 | Transisi kamera dibuat sendiri dengan satu kamera kontinu, bukan `TransitionSeries` (yang memendekkan timeline dan cocok untuk crossfade antar-adegan terpisah) | B2 | Seluruh film; total frame tetap 2.250 |

## Remotion Agent Skills

13 skill resmi dipasang dengan `npx skills add remotion-dev/skills` (panduan: <https://www.remotion.dev/docs/ai/skills>).
Dua belas sudah tersedia di sesi ini sebagai plugin `remotion:*`; `remotion-license` tidak tersedia dan tidak
dibutuhkan. Tidak ada yang dipasang ulang. Skill yang dipakai: `remotion-best-practices` (aturan markup, interpolate,
media), `remotion-maps` (dibaca; peta dibuat sendiri dari Natural Earth karena Mapbox/MapLibre butuh token dan gayanya
tidak cocok), `remotion-captions` (CP-09), `remotion-render` (CP-10).

---

## Cara membaca catatan ini

- **Status URL**: "dibuka" berarti halaman benar-benar dimuat. Untuk YouTube, artinya halaman tontonan publik dimuat untuk metadata (judul, kanal, durasi, deskripsi, chapter). Videonya sendiri **tidak ditonton** dan audionya tidak didengar. Untuk beberapa video saya juga melihat **storyboard pratinjau seek-bar YouTube** (thumbnail setiap 1–2 dtk, 80–160 px) untuk membaca urutan visual secara kasar. Status "hanya dari hasil pencarian" berarti halamannya tidak dibuka.
- **Timecode**: hanya diberikan jika tercantum di chapter, deskripsi, atau halaman sumber. Posisi yang saya baca dari storyboard ditandai "≈ (storyboard)" dan **bukan** timecode terverifikasi.
- **Musik**: tidak ada satu iklan pun yang didengar, jadi aspek (e) hanya diisi dari teks sumber. Selain itu ditulis "tidak terverifikasi".
- **Lisensi**: semua iklan dan footage di sini hak cipta pemiliknya dan hanya boleh dipelajari. Jangan menyalin shot, komposisi persis, musik, karakter, logo, atau rupa talent. Re-upload pihak ketiga tidak boleh diunduh atau dipakai.
- Rumus yang sering dipakai di bawah: **zoom log-scale** `scale = exp(interpolate(p,[0,1],[ln s0, ln s1]))`. `p` adalah satu progres ber-easing yang menggerakkan x, y, dan scale sekaligus.

---

## A. Referensi iklan

### A1. IBM — X-Force Cyber Range

Saya **tidak menemukan TV commercial khusus Cyber Range**. iSpot dan YouTube hanya memuat materi promosi resmi serta spot IBM Security umum. Entri A1-1 sampai A1-3 adalah materi Cyber Range, dan A1-4 adalah spot TV IBM Security yang paling dekat.

#### A1-1 · IBM X-Force Cyber Range (halaman layanan + MediaCenter)
- **URL**:
  - https://www.ibm.com/services/xforce-cyber-range
  - https://mediacenter.ibm.com/media/The+IBM+X-Force+Cyber+Range+Experience/1_fg38h0o5
- **Judul**: "X-Force Cyber Range" / "The IBM X-Force Cyber Range Experience"
- **Status**: dibuka. Kedua halaman dimuat. Video MediaCenter tidak ditonton dan durasinya tidak tercantum.
- **Teknik yang dipelajari**:
  - (a) Masalah dibingkai sebagai simulasi insiden realistis dalam SOC skala penuh, digamifikasi, dan menguji tim teknis, pimpinan, serta komunikasi.
  - (b), (d), (e): tidak terverifikasi.
  - (c) Produk = pengalaman/fasilitas, bukan UI.
  - (f) Gaya bahasa korporat IBM, misalnya "Cyber training at the new speed of attack".
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**: membenarkan latar "analis di ruang gelap yang diterangi monitor" sebagai citra SOC yang sudah lazim.
- **Penerapan di SENTINEL**: workspace anime = SOC kecil. Cukup satu meja dan 2–3 monitor sebagai sumber cahaya utama, tanpa video wall raksasa, supaya tetap "without the noise".
- **Risiko teknis**: tidak ada (referensi suasana).
- **Lisensi**: referensi saja.

#### A1-2 · "X-Force Command Center: 360 Cyber Range Experience" (re-upload)
- **URL**: https://www.youtube.com/watch?v=BuuyBpIxcSk
- **Status**: dibuka (metadata + storyboard). Kanal "Cloud Intellect" (bukan IBM), 2:45, 2024-10-18.
- **Teknik yang dipelajari**:
  - Menurut deskripsi, penonton diposisikan sebagai CISO dalam video 360°.
  - Storyboard memperlihatkan frame equirectangular: kamera diam di tengah ruangan gelap yang dikelilingi layar.
  - (a) Imersi POV.
  - (b) Tidak ada gerak kamera; penonton yang "menoleh".
  - (c)–(f) tidak terverifikasi.
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**: menunjukkan bahwa sudut pandang orang pertama di tengah layar adalah cara IBM menjual "rasanya diserang".
- **Penerapan di SENTINEL**: jangan pakai 360. Ambil idenya saja: satu shot over-the-shoulder analis sebelum push-in ke monitor.
- **Risiko teknis**: tidak ada.
- **Lisensi**: re-upload pihak ketiga, jadi jangan diunduh.

#### A1-3 · "IBM Tech Now: IBM X-Force Cyber Range and the quest to combat deepfakes"
- **URL**: https://www.youtube.com/watch?v=pj_0Z-Mzbng
- **Status**: dibuka (metadata). Kanal IBM Technology, 4:15, 2024-03-25.
- **Teknik yang dipelajari**: format buletin berita. Ini bukan iklan, tetapi menunjukkan cara IBM sendiri memberitakan Cyber Range (D.C.).
- **Timecode** (dari deskripsi/chapter):
  - 0:15 "IBM X-Force Cyber Range in Washington, DC"
  - 1:51 "Combating deepfakes"
- **Mengapa cocok**: contoh bahasa visual "news" resmi tentang keamanan siber.
- **Penerapan di SENTINEL**: tidak langsung. Cukup sebagai pembanding nada montase berita (faktual, tenang).
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi saja.

#### A1-4 · IBM Security — spot "Major company not hacked" (spot TV paling relevan)
- **URL**:
  - https://www.youtube.com/watch?v=HiHVCCwPbZM ("IBM Security on Cyber Threats", kanal IBM, 0:30, unggah 2017-04-03)
  - https://www.ispot.tv/ad/AVq3/ibm-security-threat-intelligence-and-behavioral-analytics (iSpot, terbit 2015-08-31, Ogilvy)
- **Status**:
  - YouTube dibuka (metadata + storyboard).
  - iSpot dibuka.
  - Bahwa keduanya spot/varian yang sama adalah **inferensi saya** (konsepnya identik).
- **Teknik yang dipelajari**:
  - (a) Masalah dibalik: dunia memberitakan perusahaan yang *tidak* diretas. Dari storyboard terlihat urutan:
    1. headline koran "MAJOR COMPANY NOT HACKED!!"
    2. anchor TV "BREAKING NEWS"
    3. berita di ponsel
    4. kerumunan pers
    5. pengunjung diner menonton TV
  - (b) Perpindahan antar-media pembawa berita, masing-masing frame-di-dalam-frame, dalam framing letterbox. Dari storyboard tampaknya potongan biasa, bukan kamera kontinu.
  - (c) Produk hanya muncul di akhir lewat satu super di atas wide shot pinggiran kota saat senja, lalu logo IBM.
  - (d) Tidak ada fitur. Deskripsi YouTube hanya memuat 1–2 angka ("400,000 security events a second").
  - (e) Tidak terverifikasi. iSpot: mood "Active", lagu tidak teridentifikasi.
  - (f) End card logo IBM.
- **Timecode**: tidak terverifikasi. ≈ (storyboard): koran sekitar detik ke-3–4, anchor ~5–7, ponsel ~8–10, pers ~11–14, diner ~15–23, super ~24–28, logo IBM ~29–31.
- **Mengapa cocok**: paling dekat dengan pembuka SENTINEL (montase berita). Ini membuktikan rantai "media pembawa berita" bisa membawa masalah tanpa narasi panjang.
- **Penerapan di SENTINEL**:
  - Montase = rantai frame-dalam-frame: koran → layar TV → ponsel → layar terakhir yang berisi peta Indonesia.
  - Framing awal tiap layar media ≥60% lebar frame, sehingga cukup push-in log-scale 1.0→1.6 dalam 15–18 frame.
  - Potong ketika bezel menutupi frame (bezel berfungsi sebagai occluder). Ritme 20–30 frame per item.
- **Risiko teknis**:
  - Push-in beruntun bisa melelahkan mata; batasi 3–4 hop.
  - Insiden Indonesia harus nyata dan ter-fact-check.
- **Lisensi**: referensi saja. **Jangan** menampilkan logo atau desain outlet berita asli; buat kop generik.

### A2. CrowdStrike — demo threat hunting Falcon OverWatch

#### A2-1 · "How Falcon Overwatch Proactively Hunts for Threats in Your Environment"
- **URL**: https://www.youtube.com/watch?v=sZkBBhN23Tk
- **Status**: dibuka (metadata + storyboard). Kanal resmi CrowdStrike, 4:22, 2016-07-27.
- **Teknik yang dipelajari**:
  - (a) Deskripsi: tim pemburu manusia menyisir Threat Graph karena teknik serangan mutakhir butuh investigasi manusia.
  - (b) Storyboard: logo pembuka, lalu hampir seluruhnya slide infografis statis berlatar merah gelap dengan gerak minimal.
  - (c) Produk dijelaskan, bukan dipertontonkan.
  - (d) Banyak penjelasan, gaya presentasi.
  - (e) Tidak terverifikasi.
  - (f) Merah/hitam + logo.
- **Timecode** (chapter di halaman):
  - 0:00 Intro
  - 1:10 Human Overwatch
  - 1:33 Tactical Overwatch
  - 2:07 Hunting
  - 3:27 Automatic Detection
- **Mengapa cocok**: urutan naratifnya bagus (masalah → manusia → taktik → hunting → deteksi), tetapi eksekusinya contoh yang **harus dihindari** untuk iklan 75 dtk.
- **Penerapan di SENTINEL**: pakai urutan logikanya (masalah → analis → alat → bukti fitur), bukan gaya slide-nya.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi saja.

#### A2-2 · "Falcon Adversary OverWatch Identity Credential Monitoring: Demo Drill Down"
- **URL**: https://www.youtube.com/watch?v=9nMae0skWJ0
- **Status**: dibuka (metadata + storyboard). Resmi CrowdStrike, 1:46, 2024-04-23.
- **Teknik yang dipelajari**:
  - (a) Kredensial bocor di dark web.
  - (b) Storyboard: pembuka brand (bentuk "sayap" merah + grafis garis konsentris + kartu statistik), lalu rekaman konsol gelap dengan **kotak sorot merah** di baris penting dan panel yang di-crop atau diperbesar, lalu UI putih (notifikasi/reset password), lalu outro merah.
  - (c) Produk masuk sesudah intro brand.
  - (d) Fitur dibuktikan dengan sorotan, bukan teks panjang.
  - (e) Tidak terverifikasi.
  - (f) Merah konsisten di grafis dan sorotan UI.
- **Timecode** (chapter):
  - 0:00 Intro
  - 0:38 Credential Monitoring
  - 0:48 Notifications
  - 1:00 Force Password Reset
- **Mengapa cocok**: pola "satu fitur = satu sorotan" cocok untuk segmen screen recording SENTINEL.
- **Penerapan di SENTINEL**:
  - Tiap fitur (overview, activity/log, alerts, JAGAD AI) mendapat satu sorotan berwarna brand (#4988C4) dan satu baris teks.
  - Zoom ke area sorot 1.0→1.5 dalam 18–24 frame, lalu tahan ≥45 frame tanpa gerak.
- **Risiko teknis**: kotak sorot harus mengikuti piksel UI saat di-scale. Gunakan transform pada satu kontainer yang sama.
- **Lisensi**: referensi saja.

#### A2-3 · "Falcon Adversary OverWatch with Next-Gen SIEM"
- **URL**: https://www.youtube.com/watch?v=7uwoUj1-JLc
- **Status**: dibuka (metadata + storyboard). Resmi, 1:44, 2025-05-30, tanpa chapter.
- **Teknik yang dipelajari**:
  - (a) Deskripsi: korelasi sinyal halus dan "reduce alert fatigue".
  - (b) Storyboard: diagram orbit (OverWatch di tengah, node mengorbit), lalu **wipe berbentuk irisan diagonal merah (bentuk brand)** masuk ke rekaman konsol (tabel → graf proses → panel detail), lalu wipe irisan merah keluar, lalu kartu tipografi merah dan logo.
  - (c) Produk dibingkai oleh wipe brand di kedua sisi.
  - (d) Rekaman UI dibiarkan bicara.
  - (e) Tidak terverifikasi.
  - (f) Bentuk brand berfungsi sebagai alat transisi.
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**:
  - Bukti nyata **transisi berbasis objek/bentuk brand** antara "dunia brand" dan "dunia UI".
  - Tema "alert fatigue" sejalan dengan "Security, Without the Noise".
- **Penerapan di SENTINEL**:
  - Logo → UI: matte berbentuk perisai SENTINEL membesar dari logo. Gunakan custom presentation dengan clipPath, 20–24 frame, `Easing.bezier(0.2,0,0,1)`.
  - UI → kembali ke anime: kebalikannya.
- **Risiko teknis**: clipPath SVG besar perlu diuji performa render.
- **Lisensi**: referensi saja. Jangan meniru bentuk irisan merah CrowdStrike; pakai bentuk perisai sendiri.

### A3. Iklan keamanan siber sinematik lain

#### A3-1 · Palo Alto Networks — "This Is Precision AI" (2024, Keanu Reeves, sutradara David Leitch)
- **URL**:
  - https://www.paloaltonetworks.com/blog/?p=323713 (blog kampanye, 2024-06-27)
  - https://www.youtube.com/watch?v=KN_IA6VbxkY (re-upload pihak ketiga, 1:00)
  - https://www.youtube.com/watch?v=u3nOzMtAz6I (spot #2, re-upload, 1:00)
- **Status**:
  - Blog dibuka.
  - Re-upload dibuka (metadata + storyboard #1).
  - Upload resmi PANW yang muncul di pencarian kini **privat**.
- **Teknik yang dipelajari**:
  - (a) Blog: CISO "J" dengan >32 point products, ancaman berbasis AI. Kalimat pembuka "It was just a regular cybersecurity Monday…". Storyboard: lanskap gurun, drone/ancaman, close-up talent.
  - (b) Transisi **berbasis cahaya**: kilat atau flare putih membawa ke dunia "ring" oranye berpendar, lalu reveal bahwa itu bola latihan di gurun. Ada shot top-down ke close-up.
  - (c) Produk diperkenalkan dengan **satu super**: "ACTIVATING PRECISION AI".
  - (d) Fitur hanya berupa HUD/super pendek (terbaca samar "PRECISION AI LAB / TRAINING MODEL …").
  - (e) Blog mengkredit musik ke Daniel Pemberton; isinya tidak didengar.
  - (f) Logo di layar hitam, lalu lockup "THIS IS PRECISION AI™". Line kampanye: "Fight AI with AI".
- **Timecode**: tidak terverifikasi. ≈ (storyboard #1): super "ACTIVATING…" sekitar detik ke-35, super HUD sekitar detik ke-54–57, logo/lockup di ~3 dtk terakhir.
- **Mengapa cocok**: contoh "produk diumumkan lewat satu kalimat + ledakan cahaya", bukan daftar fitur. Polanya cocok untuk reveal logo SENTINEL.
- **Penerapan di SENTINEL**:
  - Analis → logo: glow monitor membesar (bloom) menjadi flash biru 6–10 frame, lalu logo.
  - Satu super per fitur, maksimal 4–5 kata.
- **Risiko teknis**: flash besar = perubahan luminansi cepat. Jaga agar tidak berkedip berulang (lihat B28–B30).
- **Lisensi**: referensi saja. Jangan meniru rupa talent atau kostum; re-upload tidak boleh dipakai.

#### A3-2 · Microsoft — "Highlights from the Microsoft Security Copilot announcement"
- **URL**:
  - https://www.youtube.com/watch?v=ERAzYr9x0Ec (kanal Microsoft Security, 1:25, 2023-03-28)
  - Pendamping: https://blogs.microsoft.com/blog/2023/03/28/introducing-microsoft-security-copilot-empowering-defenders-at-the-speed-of-ai/
- **Status**: video dibuka (metadata + storyboard); blog dibuka.
- **Teknik yang dipelajari**:
  - Ini **kompilasi keynote**, bukan iklan sinematik murni.
  - (a) Blog: ancaman tersembunyi di antara "noise", kekurangan ±3,4 juta tenaga keamanan.
  - (b) Storyboard: bentuk gradien abstrak → kartu judul "Microsoft Secure" → **pita/ribbon gradien menyapu layar sebagai wipe** antar-pembicara (talking head eksekutif, panggung biru) → kembali ke bentuk gradien → logo.
  - (c) Produk lewat pembicara dan judul "Microsoft Security Copilot".
  - (d) Tidak ada UI di storyboard.
  - (e) Tidak terverifikasi.
  - (f) Palet gradien biru-ungu-toska dipakai konsisten sebagai alat transisi.
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**: bukti bahwa **elemen identitas visual dapat sekaligus menjadi wipe** (seperti A2-3). Framing masalah "noise" juga mirip tagline SENTINEL.
- **Penerapan di SENTINEL**: karena memori proyek melarang gradien di UI, gunakan pita solid navy #1C4D8D → #4988C4 bertingkat (2–3 lapis, tanpa gradien) sebagai wipe 16–20 frame.
- **Risiko teknis**: wipe layar penuh = gerak area besar (B29). Pakai sekali atau dua kali saja.
- **Lisensi**: referensi saja.

#### A3-3 · Darktrace — kampanye "Defend Beyond" bersama Clark Gregg (2025)
- **URL**:
  - https://www.darktrace.com/news/darktrace-celebrates-unsung-cybersecurity-heroes-with-support-of-actor-writer-and-director-clark-gregg
  - https://brandhub.darktrace.com/defenders-campaign
  - https://mylesjmadden.substack.com/p/darktraces-defenders
- **Status**:
  - Ketiganya dibuka.
  - **Video iklan tidak ditemukan publik**: salinan YouTube Darktrace kini privat, tombol "Watch the video" di darktrace.com/defenders mengarah ke "#", dan aset brand hub ada di balik SSO.
- **Teknik yang dipelajari**:
  - Press release: spot 60 dtk di kanal digital, 22 Okt 2025, merayakan "defender" garis depan.
  - Brand hub: persona talent tenang dan berwibawa, bukan superhero.
  - Line: "The world needs defenders. Defenders need Darktrace."
  - Pembuka kampanye: "IT'S TIME."
  - Menurut komentar Substack, brand film tidak menjual produk; video produk 30/15 dtk yang mengerjakan konversi.
  - (b), (e): tidak terverifikasi.
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**: strategi **anti-fear, menghormati analis** paling selaras dengan "Security, Without the Noise".
- **Penerapan di SENTINEL**: analis anime digambarkan tenang dan kompeten, bukan panik. Montase berita membawa ketegangan; kemunculan analis menurunkan tempo (kamera melambat, ease-out panjang).
- **Risiko teknis**: tidak ada.
- **Lisensi**: brand hub secara eksplisit melarang reproduksi rupa Clark Gregg dan struktur kampanye. Referensi strategi saja.

### A4. Iklan teknologi "one-take"

#### A4-1 · Volvo Trucks — "The Epic Split feat. Van Damme" (2013)
- **URL**:
  - https://www.youtube.com/watch?v=M7FIvfx5J10 (kanal resmi Volvo Trucks, 1:17)
  - https://en.wikipedia.org/wiki/The_Epic_Split
- **Status**: dibuka (metadata + storyboard; Wikipedia dibuka).
- **Teknik yang dipelajari**:
  - Deskripsi resmi: satu take, saat matahari terbit, di landasan tertutup di Spanyol. Sutradara Andreas Nilsson, musik Enya "Only Time".
  - Wikipedia: 75 dtk, Forsman & Bodenfors, demo Volvo Dynamic Steering, Live Test ke-6.
  - (a) Dibuka close-up wajah dengan VO. Masalah/tantangan tidak dijelaskan; penonton dibuat penasaran.
  - (b) **Satu gerak kamera yang termotivasi**: storyboard memperlihatkan close-up ditahan lama, lalu **pull-back** yang mengungkap talent berdiri di spion dua truk mundur. Menurut Wikipedia, gerak menyamping kamera membuat matahari hilang-muncul di antara truk.
  - (c) Produk adalah *bagian dari reveal* (truk), bukan sisipan.
  - (d) Klaim teknis cukup satu super di atas wide shot.
  - (e) Enya "Only Time" (dari deskripsi/Wikipedia; tidak didengar).
  - (f) End card hitam berteks.
- **Timecode**: tidak terverifikasi. ≈ (storyboard): close-up ditahan sampai sekitar detik ke-19, pull-back sekitar detik ke-19–40, gerak menyamping kira-kira di detik ke-50–70, kartu hitam berteks di ~5 dtk terakhir.
- **Mengapa cocok**:
  - Durasinya sama dengan SENTINEL (75 dtk).
  - Contoh terbaik **"tahan, lalu satu pull-back yang mengungkap konteks"**, cocok untuk peta → monitor analis dan untuk penutup.
- **Penerapan di SENTINEL**: penutup dengan tahan medium-close analis 60–90 frame, lalu pull-back log-scale 1.0→0.55 dalam 120 frame dengan `Easing.inOut(Easing.cubic)` dan drift lateral ≤4 px/frame. Saat kamera bergeser, glow monitor "lewat" di belakang siluet analis, analog matahari di antara truk.
- **Risiko teknis**: pull-back panjang pada ilustrasi SVG butuh aset lebih lebar dari frame (overscan ≥1.6×).
- **Lisensi**: referensi saja; jangan memakai lagu Enya atau yang mirip.

#### A4-2 · Honda — "Cog" (2003)
- **URL**:
  - https://www.youtube.com/watch?v=ZRxQz5OFMmI (kanal resmi Partizan, rumah produksinya; 2:01)
  - https://en.wikipedia.org/wiki/Cog_(advertisement)
- **Status**: dibuka (metadata + storyboard; Wikipedia dibuka).
- **Teknik yang dipelajari**:
  - Wikipedia: 120 dtk, Wieden+Kennedy, sutradara Antoine Bardou-Jacquet.
  - **Bukan satu take**: dua dolly shot kontinu ±60 dtk dijahit di post. Sambungannya ada saat knalpot menggelinding di lantai, sekitar 100 take.
  - (a) Tidak ada "masalah"; rasa ingin tahu dibangun lewat reaksi berantai.
  - (b) Tracking lambat kiri→kanan yang konsisten (storyboard mengonfirmasi arah tetap).
  - (c) Mobil utuh muncul di akhir.
  - (d) Fitur = komponen yang "beraksi" sendiri.
  - (e) Hampir tanpa musik, hanya bunyi benturan, lalu pemutar CD mobil memainkan "Rapper's Delight". Narator: "Isn't it nice when things just work?"
  - (f) End card putih "HONDA / The Power of Dreams" (storyboard).
- **Timecode**: tidak terverifikasi.
- **Mengapa cocok**: membuktikan "one-take" boleh disambung diam-diam asal **objek bergerak menutupi sambungan** dan arah gerak kamera tidak berubah.
- **Penerapan di SENTINEL**: sambungan antar-scene disembunyikan di balik objek yang melintas searah gerak kamera (kursi, tangan, cangkir, kabel). Potong di frame ketika occluder menutupi ≥90% frame. Pertahankan arah pan yang sama di kedua sisi sambungan.
- **Risiko teknis**: arah gerak dan kecepatan harus identik di kedua sisi sambungan. Pakai satu fungsi kecepatan bersama.
- **Lisensi**: referensi saja.

---

## B. Referensi teknik

### B1 · Remotion — interpolate(), Easing, spring()
- **URL**:
  - https://www.remotion.dev/docs/interpolate
  - https://www.remotion.dev/docs/easing
  - https://www.remotion.dev/docs/spring
- **Status**: dibuka (ketiganya).
- **Teknik**:
  - `interpolate` mendukung easing per segmen (array sepanjang `inputRange.length-1`).
  - Ekstrapolasi **default `extend`**, jadi nilai melewati target tanpa clamp.
  - `Easing.bezier(x1,y1,x2,y2)` setara CSS cubic-bezier. Ada juga `in/out/inOut`, `cubic`, `sin`, `exp`, `poly(n)`, dan `Easing.spring` (sejak v4.0.476).
  - Default `spring`: mass 1, damping 10, stiffness 100, overshootClamping false. `durationInFrames` meregangkan kurva.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: fondasi semua gerak kamera.
- **Penerapan di SENTINEL**:
  - Selalu `extrapolateLeft/Right: 'clamp'`.
  - Satu `progress` ber-easing menggerakkan x, y, dan scale.
  - Preset:
    - "datang/settle" `Easing.bezier(0.05,0.7,0.1,1)`
    - "pergi" `Easing.bezier(0.3,0,0.8,0.15)`
    - gerak kontinu `Easing.inOut(Easing.cubic)`
- **Risiko teknis**:
  - Lupa clamp menyebabkan kamera "meluncur" melewati target.
  - Spring default memantul. Naikkan damping atau `overshootClamping: true` untuk kamera.
- **Lisensi**: dokumentasi; API bebas dipakai sesuai lisensi Remotion (cek `/remotion-license`).

### B2 · Remotion — @remotion/transitions (TransitionSeries, timings, presentations, Overlay)
- **URL**:
  - https://www.remotion.dev/docs/transitions/transitionseries
  - https://www.remotion.dev/docs/transitioning
  - https://www.remotion.dev/docs/transitions/timings/springtiming
  - https://www.remotion.dev/docs/transitions/timings/lineartiming
  - https://www.remotion.dev/docs/transitions/presentations/custom
- **Status**: dibuka (semua).
- **Teknik**:
  - Transition meng-overlap dua scene, sehingga **total = Σ durasi sequence − Σ durasi transition**. Contoh resmi: 40 + 60 − 30 = 70; tiga scene 40/60/90 dengan transisi 30 dan 45 = 115.
  - `<TransitionSeries.Overlay>` **tidak** mengubah durasi; default berpusat di titik potong.
  - Aturan:
    - transisi tidak boleh lebih panjang dari sequence tetangga
    - dua transisi atau dua overlay tidak boleh bersebelahan
    - transisi tidak boleh bersebelahan dengan overlay
  - `springTiming({config:{damping:200}})` = 23 frame @30 fps. `durationRestThreshold` default 0.005; disarankan 0.001 agar tidak ada potongan mendadak.
  - `linearTiming({durationInFrames, easing})`.
  - Custom presentation menerima `presentationProgress` (0–1), `presentationDirection` ('entering'/'exiting'), dan `passedProps`. Contoh resmi memakai clipPath bintang.
  - Presentation bawaan menurut pencarian: fade, slide, wipe, flip, clockWipe, iris, cube (berbayar), none, zoomBlur, pushCut.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: kerangka untuk transisi mulus antar-scene sambil mengontrol durasi total 2250 frame.
- **Penerapan di SENTINEL**:
  - Anggarkan durasi: misalnya 6 transisi × 20 frame berarti Σ sequence = 2250 + 120 = 2370.
  - Pakai Overlay untuk efek cahaya di titik potong.
  - Custom presentation "zoom-through sumbu-Z":
    - exiting: scale 1→1.25 + opacity 1→0
    - entering: scale 0.9→1 + opacity 0→1
    - 20–24 frame
  - Custom presentation "matte perisai" (clipPath) untuk logo → UI.
- **Risiko teknis**: menambah atau menghapus transition menggeser timing VO dan musik. Kunci timing audio sesudah struktur transisi final.
- **Lisensi**: paket resmi; `cube` berbayar, jadi hindari.

### B3 · Remotion — pushCut() dan zoomBlur() (transisi zoom bawaan)
- **URL**:
  - https://remotion.dev/docs/transitions/presentations/push-cut
  - https://www.remotion.dev/docs/transitions/presentations/zoom-blur
- **Status**: dibuka.
- **Teknik**:
  - `pushCut` (≥v4.0.500): hard cut dengan punch-in kedua scene dan flash singkat.
    - Default: `cutProgress 5/11`, `outgoingScale 1.04`, `incomingStartScale 1.04`, `incomingEndScale 1.07`, `flashColor '#f5f2ed'`, `flashOpacity 0.2`, `flashFrames 2`.
    - Wajib timing monoton (linearTiming).
  - `zoomBlur` (≥v4.0.456): zoom + rotasi + radial blur. `rotation` default π/6 (30°). Memakai HTML-in-canvas, **wajib flag Chrome** (`chrome://flags/#canvas-draw-element`), tidak jalan di Firefox/Safari.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: pushCut pas untuk ritme montase berita (punch kecil, tidak memusingkan).
- **Penerapan di SENTINEL**: pushCut di antara item berita, 11 frame, `flashColor '#BDE8F5'`, `flashOpacity` 0.15. **Hindari zoomBlur** untuk render final; kalaupun dipakai, `rotation` ≤0.05 rad.
- **Risiko teknis**:
  - zoomBlur bergantung flag eksperimental.
  - Proyek iklan sebelumnya (~/SENTINEL-Commercial) memakai Remotion 4.0.538; versi itu sudah cukup untuk kedua presentation, tetapi `@remotion/transitions` belum terpasang di sana.
- **Lisensi**: paket resmi.

### B4 · Remotion — @remotion/motion-blur (CameraMotionBlur, HtmlInCanvasMotionBlur, Trail)
- **URL**:
  - https://www.remotion.dev/docs/motion-blur
  - https://www.remotion.dev/docs/motion-blur/camera-motion-blur
  - https://www.remotion.dev/docs/motion-blur/html-in-canvas-motion-blur
  - https://www.remotion.dev/docs/motion-blur/trail
  - https://www.remotion.dev/docs/motion-blur/common-mistake
- **Status**: dibuka (semua).
- **Teknik**:
  - `CameraMotionBlur`:
    - merender beberapa sampel per frame lalu dirata-rata
    - default `shutterAngle 180`, `samples 10`; disarankan samples 5–10
    - **merusak warna/opasitas**, jadi samples serendah mungkin
    - children harus absolut (`AbsoluteFill`)
  - `HtmlInCanvasMotionBlur` (≥v4.0.529):
    - "state-of-the-art"; default `samples 8` (1–64), `shutterAngle 180`
    - API browser **eksperimental**, Chrome saja, preview perlu flag
  - `Trail`: gaya "jejak", bukan simulasi kamera.
  - Kesalahan umum: `useCurrentFrame()` harus dipanggil di **komponen anak** di dalam wrapper blur.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: motion blur menutupi strobing pada gerak cepat (B16–B17).
- **Penerapan di SENTINEL**:
  - Bungkus **hanya** segmen kamera cepat (whip/zoom-through, 8–20 frame) dengan `CameraMotionBlur shutterAngle={180} samples={6}`.
  - Matikan saat UI ditahan agar teks tajam.
- **Risiko teknis**:
  - Waktu render kira-kira berlipat sesuai samples. Ini inferensi; halaman tidak menyebut angka.
  - Pergeseran warna navy; cek visual terhadap palet.
- **Lisensi**: paket resmi.

### B5 · Remotion — lightLeak() (@remotion/effects) sebagai Overlay
- **URL**: https://www.remotion.dev/docs/light-leaks
- **Status**: dibuka.
- **Teknik**:
  - Overlay light leak berbasis WebGL2 (≥v4.0.500).
  - `progress` 0–1: muncul di paruh pertama, surut di paruh kedua.
  - `hueShift` default 0 (kuning-oranye); 240 = biru.
  - Contoh resmi: overlay 20 frame di antara dua sequence 60 frame, menutupi titik potong tanpa memendekkan timeline.
  - Catatan: halaman /docs/transitioning menyebut `LightLeak` dari `@remotion/light-leaks`. Penamaannya berbeda, jadi cek versi yang terpasang.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: transisi "cahaya" khas anime/Shinkai (flare) yang menyembunyikan potongan.
- **Penerapan di SENTINEL**: analis → logo, Overlay 20 frame dengan `hueShift` ±210–230 agar mendekati #4988C4/#BDE8F5.
- **Risiko teknis**: WebGL2 saat render headless perlu diuji di mesin render.
- **Lisensi**: paket resmi.

### B6 · Remotion — Transforms (scale, translate, transform-origin)
- **URL**: https://www.remotion.dev/docs/transforms
- **Status**: dibuka.
- **Teknik**:
  - `scale`/`translate` tidak mengubah layout elemen lain.
  - Urutan string transform berpengaruh.
  - Untuk SVG, origin default kiri-atas; pakai `transformBox:'fill-box', transformOrigin:'center center'`.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: kamera 2D = transform pada satu kontainer "world".
- **Penerapan di SENTINEL**: rig `<Camera>`: `translate(center − target × scale)` lalu `scale`, dihitung dari satu progress. Semua scene digambar dalam satu sistem koordinat world bila memungkinkan, sehingga transisi menjadi gerak kamera, bukan potongan.
- **Risiko teknis**:
  - Raster (rekaman UI) yang di-scale >1 menjadi blur. Rekam UI di resolusi ≥1.5× area tampil atau batasi zoom UI ≤1.5×.
  - SVG tetap tajam.
- **Lisensi**: dokumentasi.

### B7 · Google Earth Studio — Easing & keyframe
- **URL**: https://earth.google.com/studio/docs/making-animations/easing/
- **Status**: dibuka.
- **Teknik**:
  - Gerak linear antar-keyframe "tidak terasa natural".
  - Preset Ease In/Out/Auto Ease, curve editor bezier, speed curve.
  - Praktik baik:
    - kurva mulus = gerak mulus
    - **handle horizontal saat masuk/keluar dari diam**
    - easing konsisten antar-atribut; jika tidak, kamera berhenti sementara rotasi masih jalan
    - lat/long di-ease dengan laju sama
- **Timecode**: tidak relevan.
- **Mengapa cocok**: aturan paling jelas untuk gerak kamera peta yang "mahal".
- **Penerapan di SENTINEL**: satu progress untuk semua atribut kamera. Antar-gerak beri jeda diam (velocity 0) 6–12 frame, atau gunakan satu kurva untuk seluruh gerak. Hindari 3+ keyframe dengan easing berbeda.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi; tidak memakai footage.

### B8 · Google Earth Studio — "Animating from Space" (Logarithmic Altitude)
- **URL**: https://earth.google.com/studio/docs/advanced-features/logarithmic-adaptation/
- **Status**: dibuka.
- **Teknik**:
  - Kamera dengan kecepatan konstan menuju bumi *terasa* makin cepat di dekat permukaan.
  - Fitur Logarithmic Altitude menginterpolasi ketinggian secara hampir logaritmik, sehingga laju terasa stabil. Lat/long ikut disesuaikan.
  - Pada 3+ keyframe bisa muncul "bump" (fitur eksperimental).
- **Timecode**: tidak relevan.
- **Mengapa cocok**: justifikasi langsung untuk **zoom log-scale** pada transisi berita → peta dan peta → monitor.
- **Penerapan di SENTINEL**: zoom-out ke Nusantara 8×→1× dalam 90–105 frame pada ruang `ln(scale)` dengan `Easing.inOut(Easing.cubic)`. Rata-rata ≈2×/dtk.
- **Risiko teknis**: translate juga harus dikoreksi terhadap scale (B6). Kalau tidak, titik target melayang.
- **Lisensi**: referensi.

### B9 · Google Earth Studio — Camera Target, Quick Starts, Atribusi
- **URL**:
  - https://earth.google.com/studio/docs/advanced-features/camera-target/
  - https://earth.google.com/studio/docs/the-basics/quick-starts/
  - https://earth.google.com/studio/docs/attribution/
- **Status**: dibuka (ketiganya).
- **Teknik**:
  - Camera Target mengunci arah pandang ke titik. `Influence` 0→100% memadukan rotasi manual ke tracking penuh. Hindari kamera lewat tepat di atas target (flip 180°).
  - Quick Starts: Zoom-To, Point-to-Point, Orbit, Spiral, Fly-To and Orbit.
  - Footage Earth Studio **wajib** atribusi "Google Earth" + penyedia data.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: model mental "target lock" untuk zoom ke kota insiden.
- **Penerapan di SENTINEL**: blend target dari pusat peta ke koordinat insiden (influence 0→1) pada 30 frame terakhir zoom.
- **Risiko teknis**: tidak ada.
- **Lisensi**: **jangan** memakai footage Earth Studio (wajib atribusi dan lisensi komersial terbatas). Peta SENTINEL tetap SVG buatan sendiri.

### B10 · "Powers of Ten" (Eames, 1977)
- **URL**: https://en.wikipedia.org/wiki/Powers_of_Ten_(film)
- **Status**: dibuka.
- **Teknik**:
  - 9 menit, mulai dari picnic (bidang ±1 m) di Chicago.
  - **Keluar 1 pangkat sepuluh tiap 10 dtk (≈1,26×/dtk)**, **masuk 1 pangkat tiap 2 dtk (≈3,16×/dtk)**.
  - Zoom eksponensial berkecepatan tetap.
- **Timecode**: tidak relevan (bukan iklan).
- **Mengapa cocok**: kalibrasi laju zoom yang sudah teruji.
- **Penerapan di SENTINEL**:
  - Zoom kontemplatif ±1,3–2×/dtk (zoom-out ke peta, pull-back penutup).
  - Zoom "mendesak" puncak ≤±3×/dtk dan singkat (masuk monitor).
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi konsep.

### B11 · StudioBinder — Match cut
- **URL**: https://www.studiobinder.com/blog/match-cuts-creative-transitions-examples/
- **Status**: dibuka.
- **Teknik**:
  - Graphic match (bentuk, warna, komposisi), match on action, sound bridge, J/L-cut.
  - Contoh: tulang→satelit *2001*, api→matahari *Lawrence of Arabia*.
  - Tips: elemen di posisi layar yang sama, bentuk diselaraskan, **potong di tengah gerak**.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: rantai berita → peta → monitor butuh benang visual.
- **Penerapan di SENTINEL**:
  - Titik insiden berdenyut di peta (lingkaran #4988C4) dipotong ke LED/indikator pada monitor analis di posisi layar yang sama.
  - Sound bridge: suara notifikasi alert menyeberang dari peta ke ruang analis (J-cut 6–10 frame).
- **Risiko teknis**: posisi harus pas sampai ±4 px; hitung dari koordinat world yang sama.
- **Lisensi**: referensi.

### B12 · StudioBinder — Dolly shot (push-in / pull-out)
- **URL**: https://www.studiobinder.com/camera-shots/camera-movements/dolly-shot/
- **Status**: dibuka.
- **Teknik**:
  - Dolly = gerak stabil maju/mundur/menyamping.
  - Bergerak mendekat menarik penonton ke kondisi batin tokoh. Menarik mundur memberi "kesimpulan yang kuat".
  - Dolly berbeda dari zoom: dolly mengubah perspektif. Dolly zoom memberi rasa ganjil.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: membenarkan push-in ke analis (empati) dan pull-out di penutup.
- **Penerapan di SENTINEL**: dolly 2D = scale + parallax multiplane (B21). Push-in ke analis 1.0→1.15 dalam 60 frame `Easing.bezier(0.05,0.7,0.1,1)`.
- **Risiko teknis**: tanpa parallax, "dolly" terasa seperti zoom datar.
- **Lisensi**: referensi.

### B13 · StudioBinder — Jenis transisi (invisible cut, whip pan, defocus)
- **URL**:
  - https://www.studiobinder.com/blog/types-of-editing-transitions-in-film/
  - Hanya dari hasil pencarian: https://www.studiobinder.com/blog/swish-pan-whip-pan-definition-film/
- **Status**: halaman pertama dibuka; halaman kedua hanya dari hasil pencarian.
- **Teknik**:
  - Invisible cut: framing sangat dekat ke objek sampai satu warna memenuhi frame, lalu potong; atau sembunyikan potongan di blur whip pan.
  - Defocus sebagai transisi.
  - Iris dapat memecah imersi. Fade dapat memberi kesan cerita selesai.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: cara menyembunyikan potongan antar-scene.
- **Penerapan di SENTINEL**:
  - Push ke area gelap layar monitor (frame terisi navy #0F2854) lalu potong ke logo.
  - Bila perlu ganti lokasi cepat, pakai whip pan 8–10 frame dengan blur (B4).
- **Risiko teknis**: whip pan = gerak area besar; maksimal satu kali.
- **Lisensi**: referensi.

### B14 · StudioBinder — Bagaimana "1917" menyembunyikan potongan
- **URL**: https://www.studiobinder.com/blog/1917-one-shot-cinematography/
- **Status**: dibuka.
- **Teknik**:
  - Potongan disembunyikan saat tokoh melintasi frame, kamera melewati objek foreground, atau frame menjadi gelap.
  - Latihan 4 bulan sebelum set dibangun.
  - Set dirancang mengikuti jalur kamera (bukaan jendela untuk dilewati kamera; tiang dan pohon sebagai titik sambung).
- **Timecode**: tidak relevan.
- **Mengapa cocok**: prinsip "one-take" yang bisa dipindahkan ke 2D.
- **Penerapan di SENTINEL**: rancang **jalur kamera dulu (animatik)**, baru gambar ilustrasi. Sisipkan occluder di jalur: bingkai monitor, punggung kursi, tangan analis.
- **Risiko teknis**: menggambar dulu lalu memaksakan transisi biasanya gagal. Buat blocking dulu.
- **Lisensi**: referensi.

### B15 · Boris FX — Zoom transition (Premiere)
- **URL**: https://borisfx.com/blog/how-to-do-a-zoom-transition-in-premiere-pro-4-steps/
- **Status**: dibuka.
- **Teknik**:
  - Keyframe Scale dari awal zoom sampai akhir klip, potongan jatuh di akhir zoom.
  - Keyframe pertama "Ease Out", keyframe kedua "Ease In".
  - Blur di adjustment layer di atas kedua klip.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: resep dasar zoom transition yang lazim di industri.
- **Penerapan di SENTINEL**: versi Remotion. Klip keluar: scale log 1→1.6 dalam 12 frame (ease-in). Klip masuk: scale 0.85→1 dalam 12 frame (ease-out). Blur ringan 4–8 px di 4 frame sekitar potongan.
- **Risiko teknis**: blur CSS pada layer besar bisa berat saat render.
- **Lisensi**: referensi.

### B16 · StudioBinder — Aturan shutter 180°
- **URL**: https://www.studiobinder.com/blog/what-is-the-180-degree-shutter-rule/
- **Status**: dibuka.
- **Teknik**:
  - shutter angle = fps × 360 / shutter speed. Pada 24 fps → 1/48.
  - Sudut besar = blur lebih banyak dan lebih mulus. Sudut kecil = gerak tersendat dan tajam (Omaha Beach, *Saving Private Ryan*).
- **Timecode**: tidak relevan.
- **Mengapa cocok**: justifikasi `shutterAngle={180}` di CameraMotionBlur (30 fps → setara 1/60 dtk).
- **Penerapan di SENTINEL**: 180° untuk semua gerak kamera; 270° hanya untuk whip pan; 0° (tanpa blur) saat UI ditahan.
- **Risiko teknis**: lihat B4 (biaya render, warna).
- **Lisensi**: referensi.

### B17 · RED — Panning Speed Best Practices
- **URL**: https://www.reddigitalcinema.com/red-101/camera-panning-speed
- **Status**: dibuka (redirect dari red.com).
- **Teknik**:
  - "Pan no faster than a full image width every seven seconds", berbasis 24 fps / 180°.
  - Ini titik awal, bukan batas keras.
  - Swish pan dikecualikan karena sengaja blur. Mengikuti subjek mengurangi judder yang terasa.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: batas kecepatan konkret untuk menghindari judder pada line art dan UI tajam.
- **Penerapan di SENTINEL**: pan konstan ≤1920 px / (7 dtk × 30 fps) ≈ **≤9 px/frame** untuk latar detail. Lebih cepat hanya sebagai whip dengan motion blur.
- **Risiko teknis**: garis tipis 1 px pada SVG paling rawan strobing. Tebalkan stroke ≥1.5 px di layer yang bergerak.
- **Lisensi**: referensi.

### B18 · Prinsip Disney "Slow in and slow out" (12 prinsip animasi)
- **URL**: https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation
- **Status**: dibuka.
- **Teknik**:
  - Lebih banyak gambar di awal dan akhir aksi, sedikit di tengah, sehingga ada percepatan dan perlambatan.
  - Gerak natural mengikuti arc.
  - Timing menentukan bobot.
  - Sumber primer: Thomas & Johnston, *The Illusion of Life* (1981).
- **Timecode**: tidak relevan.
- **Mengapa cocok**: dasar teoretis semua ease-in/ease-out kamera.
- **Penerapan di SENTINEL**: tidak ada gerak kamera linear kecuali drift sangat pelan. Jalur pan diagonal diberi lengkung ringan (arc) agar tidak terasa mekanis.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

### B19 · School of Motion — Intro to the Graph Editor (Joey Korenman)
- **URL**: https://schoolofmotion.com/blog/intro-to-the-graph-editor-in-after-effects
- **Status**: dibuka.
- **Teknik**:
  - Value graph (kemiringan = kecepatan) berbeda dari speed graph.
  - Easy Ease menghasilkan kurva S.
  - Kedatangan = ease-out panjang dan lembut.
  - Pakai keyframe sesedikit mungkin; dua sering cukup.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: cara memeriksa kurva kamera (tidak ada lonjakan kecepatan).
- **Penerapan di SENTINEL**: buat util debug di Remotion Studio yang menggambar kecepatan kamera per frame (|Δscale| dan |Δxy|). Kurva harus tanpa paku di sambungan transisi.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

### B20 · Material Design — token easing/durasi & pola transisi (untuk screen-to-screen dan map-to-screen)
- **URL**: https://raw.githubusercontent.com/material-components/material-components-android/master/docs/theming/Motion.md
- **Status**: dibuka. Halaman m3.material.io dan m2.material.io hanya render JS, jadi kosong.
- **Teknik**:
  - Easing:
    - standard (0.2,0,0,1)
    - standard decelerate (0,0,0,1)
    - standard accelerate (0.3,0,1,1)
    - emphasized decelerate (0.05,0.7,0.1,1)
    - emphasized accelerate (0.3,0,0.8,0.15)
    - emphasized = path dua segmen
  - Durasi 50–1000 ms. "Duration should increase as the area/traversal of an animation increases."
  - Pola transisi:
    - **container transform**: elemen menjelma menjadi layar baru
    - **shared axis X/Y/Z**: Z = maju ke dalam layar untuk hierarki
    - fade through, fade
- **Timecode**: tidak relevan.
- **Mengapa cocok**: tata bahasa UI-ke-UI yang sudah baku.
- **Penerapan di SENTINEL**:
  - Pindah antar-halaman sejajar (overview → activity → alerts): shared axis X, geser 80–120 px + fade, 20–24 frame.
  - Drill-down ke detail alert atau JAGAD AI: shared axis Z, 24–30 frame.
  - Map → UI: container transform. Pin insiden membesar menjadi kartu alert.
- **Risiko teknis**: durasi Material ditujukan untuk UI interaktif. Untuk iklan, pakai rentang atas (600–1000 ms ≈ 18–30 frame).
- **Lisensi**: nilai numerik boleh dipakai sebagai acuan.

### B21 · Multiplane camera
- **URL**: https://en.wikipedia.org/wiki/Multiplane_camera
- **Status**: dibuka.
- **Teknik**:
  - Lapisan artwork pada jarak berbeda bergerak dengan kecepatan berbeda: lapisan jauh lebih lambat, sehingga muncul parallax dan kedalaman.
  - Disney menguji alat ini di *The Old Mill* (1937).
  - Gerak latar dan foreground berlawanan arah dapat mensugesti rotasi.
  - Sudah digantikan "digital multiplane".
- **Timecode**: tidak relevan.
- **Mengapa cocok**: inti "dolly 2D" tanpa 3D.
- **Penerapan di SENTINEL**: 3–4 layer:
  - foreground (kabel, cangkir) ×1.3
  - analis/meja ×1.0
  - dinding/monitor belakang ×0.6
  - jendela kota ×0.3

  Faktor dikalikan translate kamera; scale per layer `1 + (s−1) × faktor`.
- **Risiko teknis**: parallax berlebihan memicu mual (B29). Batasi selisih kecepatan dan jumlah layer.
- **Lisensi**: referensi.

### B22 · Makoto Shinkai — wawancara *The Garden of Words* (Tokyo Otaku Mode, 30 Mei 2013)
- **URL**: https://otakumode.com/news/51a7128876d9348e3600755b
- **Status**: dibuka.
- **Teknik**:
  - Tim membayangkan **kamera dan lensa fisik untuk setiap shot** agar visual menyatu.
  - Selain dua tone (terang/bayangan), ditambah **tone ketiga untuk pantulan cahaya hijau di kulit**.
  - Hujan membuat lampu mobil dan jalan "lebih bersinar".
  - Latar yang diam terasa salah, jadi lingkungan dibuat bergerak.
  - Sudut tak biasa dipakai hemat.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: sumber primer untuk "wajah analis disinari monitor".
- **Penerapan di SENTINEL**:
  - Tone ketiga "pantulan monitor" (biru muda #BDE8F5 sekitar 30–45% di sisi wajah dan tangan yang menghadap layar), ditambah rim tipis.
  - Micro-motion lingkungan: debu, kedip kursor, uap kopi.
  - Satu "lensa" (FOV) konsisten per scene.
  - Catatan: tidak ditemukan sumber primer khusus "monitor glow"; ini adaptasi.
- **Risiko teknis**: glow memakai blend `screen` dan blur SVG, yang mahal. Pre-render sebagai layer statis bila memungkinkan.
- **Lisensi**: referensi; jangan meniru frame Shinkai tertentu.

### B23 · VFX Voice — "Suzume Is Hardly Disastrous for Makoto Shinkai" (Trevor Hogg, 23 Mei 2023)
- **URL**: https://vfxvoice.com/?p=13137829
- **Status**: dibuka.
- **Teknik**:
  - Shinkai sendiri mengawasi warna dan cahaya >2.000 shot.
  - Palet per shot disesuaikan dengan latar, arah matahari, dan framing, sehingga warna karakter berubah antar-shot seperti live action.
  - Lens flare adalah ciri khas sejak film pendek awalnya; dulu dibuat dengan After Effects.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: membenarkan pewarnaan karakter yang berubah mengikuti sumber cahaya (monitor dan lampu ruangan).
- **Penerapan di SENTINEL**:
  - Palet analis punya varian per shot: wide = netral; close-up dekat monitor = lebih dingin.
  - Flare kecil saat logo muncul (B5).
- **Risiko teknis**: varian palet harus dikelola sebagai token, bukan warna hard-coded.
- **Lisensi**: referensi.

### B24 · Mamoru Oshii — lensa & imersi (situs resmi Ghost in the Shell, 14 Feb 2024)
- **URL**: https://theghostintheshell.jp/en/feature/interview02_2
- **Status**: dibuka.
- **Teknik**:
  - Menurut Oshii, gambar harus "melewati lensa" agar imersif; gambar perspektif presisi tetap terasa gambar.
  - Animator diminta menggambar sesuai perspektif lensa.
  - Layout memakai foto nyata Hong Kong.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: sejalan dengan B22; prinsip lensa virtual untuk anime 2D.
- **Penerapan di SENTINEL**: tentukan "lensa" per scene (wide untuk ruang analis, lebih sempit untuk close-up), dan jangan ubah FOV di tengah shot kecuali sengaja. Untuk sudut rendah dan wide, perluas ruang (meja terasa luas).
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

### B25 · Sakuga Blog — "The Layout Crisis" (5 Agu 2022)
- **URL**: https://blog.sakugabooru.com/2022/08/05/the-layout-crisis-the-collapse-of-animes-traditional-immersion-and-the-attemps-to-build-it-anew/
- **Status**: dibuka.
- **Teknik**:
  - Layout = kerangka shot (komposisi, framing, bahasa tubuh).
  - Compositing masih disebut 撮影 *satsuei* ("photography") dan kian meniru lensa nyata.
  - Cahaya dan atmosfer sering dikorbankan saat jadwal ketat.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: menegaskan bahwa "rasa kamera" anime terbentuk di layout dan compositing, bukan di gerak saja.
- **Penerapan di SENTINEL**: kerjakan layout (posisi kamera dan lensa) sebelum detail. Sisakan anggaran waktu untuk pass compositing (glow, grain halus, vignette).
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

### B26 · "The visual design of Demon Slayer's combats" (jb siraudin, 1 Jan 2023)
- **URL**: https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar
- **Status**: dibuka.
- **Teknik**:
  - **Camera shake dianimasikan 24 fps di atas animasi karakter 12 fps (twos)**, sehingga gerak terasa lebih licin.
  - Saat benturan, kamera menyentak searah pukulan + motion blur artifisial.
  - Glint dan bentuk cahaya mengumumkan aksi; warna mengode pelaku; ada impact frame kontras tinggi.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: bukti praktik anime "kamera on ones, karakter on twos" dan aturan shake yang terukur.
- **Penerapan di SENTINEL**:
  - Karakter boleh on twos (15 fps); **kamera dan compositing selalu on ones (30 fps)**.
  - Shake hanya sekali (momen breach di montase): amplitudo ≤6–8 px, meluruh dalam 8–10 frame.
  - Selebihnya track mulus.
- **Risiko teknis**: shake + zoom bersamaan = pemicu mual. Jangan digabung.
- **Lisensi**: referensi.

### B27 · Sliding cel / "hikiseru" (引きセル): belum terverifikasi
- **URL**:
  - https://cartoonresearch.com/index.php/walt-disney-classified-the-layout-manual-part-5-sliding-cels/ (**gagal dimuat**)
  - https://en.wikipedia.org/wiki/Multiplane_camera (B21)
- **Status**:
  - cartoonresearch: gagal dimuat (DNS lalu connection refused); isinya hanya diketahui dari cuplikan hasil pencarian.
  - Istilah 引きセル tidak ditemukan di sumber yang bisa dibuka.
- **Teknik** (cuplikan hasil pencarian):
  - Sliding cel = artwork digeser lateral, vertikal, atau rotasi per frame di bawah kamera.
  - Disney memakainya untuk efek dan pan.
  - Menjadi teknik hemat biaya di era TV.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: padanan 2D untuk follow pan (latar digeser sementara karakter tetap di frame).
- **Penerapan di SENTINEL**: follow pan hanya bila ada tokoh berjalan. Latar panjang digeser konstan ≤9 px/frame (B17), layer depan lebih cepat (B21).
- **Risiko teknis**: kaki "meluncur" jika kecepatan latar tidak sinkron dengan langkah.
- **Lisensi**: referensi.

### B28 · WCAG 2.3.3 Animation from Interactions (AAA)
- **URL**: https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html
- **Status**: dibuka.
- **Teknik**:
  - Animasi gerak yang dipicu interaksi harus bisa dimatikan kecuali esensial.
  - Alasannya: distraksi, pusing, sakit kepala, mual. Parallax disebut sebagai contoh umum.
  - Kriteria ini untuk interaksi web, bukan video linear; konten autoplay masuk ranah 2.2.2.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: dasar etis untuk membatasi gerak yang tidak esensial, walau iklan TV/expo tidak wajib WCAG.
- **Penerapan di SENTINEL**:
  - Klasifikasikan tiap gerak sebagai esensial (membawa cerita) atau dekoratif. Buang yang dekoratif dan besar.
  - Untuk versi web/sosmed, siapkan cut "reduced motion" (crossfade menggantikan zoom-through).
- **Risiko teknis**: tidak ada.
- **Lisensi**: dokumen W3C, referensi.

### B29 · A List Apart — "Designing Safer Web Animation for Motion Sensitivity" (Val Head, 2015; diperbarui 2020)
- **URL**: https://alistapart.com/article/designing-safer-web-animation-for-motion-sensitivity/
- **Status**: dibuka.
- **Teknik**:
  - Pemicu utama:
    - gerak yang menutupi area layar besar (wipe layar penuh)
    - zoom atau scale yang menempuh jarak virtual besar dengan cepat
    - parallax multi-kecepatan
    - arah gerak yang bertentangan
  - Risiko rendah: opacity, warna, blur.
  - Nilai ukuran gerak relatif terhadap layar; batasi jarak yang dipersepsikan.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: justifikasi langsung untuk batas kecepatan zoom.
- **Penerapan di SENTINEL**:
  - Maksimal satu gerak "besar" per ~8–10 dtk.
  - Transisi lain memakai opacity, warna, atau blur (fade through, light leak).
  - Laju zoom puncak ≤±3×/dtk (B10), pan konstan ≤9 px/frame (B17).
  - Arah gerak konsisten dalam satu urutan.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

### B30 · Apple Human Interface Guidelines — Motion
- **URL**: https://developer.apple.com/design/human-interface-guidelines/motion
- **Status**:
  - Halaman HTML hanya render JS.
  - **Isinya dibaca dari data JSON resmi**: https://developer.apple.com/tutorials/data/design/human-interface-guidelines/motion.json (dibuka).
- **Teknik**:
  - "Add motion purposefully"; animasi berlebihan bisa membuat orang tidak nyaman secara fisik.
  - Untuk kenyamanan visionOS:
    - hindari osilasi berkelanjutan terutama ±0,2 Hz
    - jaga kerangka acuan yang diam
    - hindari memutar "dunia"
    - relokasi dengan fade-out → pindah → fade-in
    - objek yang memenuhi pandangan diberi kontras lebih rendah
  - Game: target 30–60 fps.
- **Timecode**: tidak relevan.
- **Mengapa cocok**: aturan kenyamanan yang bisa diadaptasi ke layar besar expo, yang mengisi pandangan seperti headset.
- **Penerapan di SENTINEL**:
  - Jangan pakai "breathing camera" periodik ±5 dtk (0,2 Hz). Jika ada drift idle, buat non-periodik dan ≤0,5% scale.
  - Pertahankan acuan diam (bingkai monitor, letterbox, panel UI) saat gerak besar.
  - Tanpa rotasi kamera >2°.
- **Risiko teknis**: tidak ada.
- **Lisensi**: referensi.

---

## C. Remotion Agent Skills (resmi)

- **URL**:
  - https://www.remotion.dev/docs/ai/skills (dibuka)
  - Repo: https://github.com/remotion-dev/remotion/tree/main/packages/skills (dibuka; README memuat daftar yang sama)
- **Apa itu**: kumpulan Agent Skills berisi best practice Remotion untuk agen AI (Claude Code, Codex, Kimi Code, Cursor).
- **Instalasi** (tidak dijalankan):
  - `npx skills add remotion-dev/skills`
  - `gh skill install remotion-dev/skills`
  - pilih skill saat `bun create video`
- **13 skill resmi**:
  - `/remotion-best-practices`: router yang mencakup semua skill lain; dipakai bila ragu.
  - `/remotion-create`: membuat proyek atau komposisi.
  - `/remotion-markup`: komposisi, animasi, layout, tipografi, media, efek, audio, font, timing.
  - `/remotion-studio`: membuka Studio.
  - `/remotion-render`: render video atau still.
  - `/remotion-maps`: peta statis, rute dan marker beranimasi, explainer geografis, flyover 3D CesiumJS; Mapbox, MapLibre, MapTiler, GeoJSON.
  - `/remotion-captions`: caption dan subtitle.
  - `/remotion-saas`: arsitektur aplikasi berbasis Remotion.
  - `/remotion-interactivity`: membuat elemen bisa diedit di Studio.
  - `/remotion-docs`: mencari dokumentasi dan mengambil halaman sebagai Markdown.
  - `/remotion-license`: info lisensi; ada sejak v4.0.540.
  - `/remotion-upgrade`: upgrade Remotion, paket terkait, dan skill yang terpasang.
  - `/remotion-multimedia`: metadata media via Mediabunny.
- **Catatan untuk proyek ini**:
  - Di sesi Claude Code ini skill `remotion:*` **sudah tersedia sebagai plugin**: best-practices, captions, create, docs, interactivity, maps, markup, multimedia, render, saas, studio, upgrade.
  - `remotion-license` tidak tampak di daftar lokal. Tidak ada yang saya instal.
  - Untuk peta Indonesia 2D, pakai sisi GeoJSON→SVG dari `remotion-maps`; hindari flyover 3D Cesium karena brief melarang efek 3D generik.
  - Halaman motion-blur juga menyebut skill bisa menambahkan motion blur ke komponen.

---

## D. Sintesis: aturan kamera & peta transisi SENTINEL (usulan, 30 fps)

**Aturan global**:
1. **Satu kamera virtual** (B6) dan satu "lensa" per scene (B22, B24).
2. Zoom di ruang **log** (B8, B10).
3. Satu progress ber-easing untuk semua atribut (B7).
4. Selalu clamp (B1).
5. Batas kecepatan:
   - pan konstan ≤9 px/frame (B17)
   - laju zoom rata-rata ≤2×/dtk, puncak ≤3×/dtk (B10, B29)
   - whip/zoom-through hanya ≤10 frame dan dengan motion blur 180° (B4, B16)
   - tanpa osilasi periodik ±0,2 Hz (B30)
   - parallax maksimal 4 layer (B21, B29)
   - maksimal satu gerak besar per ~8–10 dtk; transisi lain via opacity, warna, atau cahaya (B29)
6. Karakter on twos, kamera on ones (B26).
7. UI: tahan ≥45–60 frame tanpa gerak saat teks harus dibaca. Sorotan satu fitur sekali (A2-2).

**Peta transisi** (frame = durasi gerak, bukan durasi scene):
- **Berita → berita**:
  - pushCut 11 f, `flashColor #BDE8F5` (B3); atau push-in log 1.0→1.6 dalam 15–18 f
  - bezel media sebagai occluder (A1-4, B14)
- **Berita → peta**: layar terakhir menampilkan inset peta; push masuk (graphic match, B11), lalu zoom-out log 8×→1× dalam 90–105 f dengan `Easing.inOut(Easing.cubic)` (B8, B10); target-lock ke titik insiden (B9).
- **Peta → monitor analis**: **pull-back reveal** 1.0→0.3 dalam ±75 f `Easing.bezier(0.05,0.7,0.1,1)` (A4-1); parallax multiplane (B21); glow tone ketiga menyala di wajah (B22).
- **Analis → logo**:
  - push ke area gelap layar (frame terisi #0F2854), invisible cut (B13); atau
  - Overlay lightLeak 20 f biru (B5, A3-1)
- **Logo → UI (login)**: matte perisai membesar 20–24 f `Easing.bezier(0.2,0,0,1)` (A2-3, B2 custom presentation).
- **UI ↔ UI**:
  - shared axis X (geser 80–120 px + fade, 20–24 f) untuk overview → activity → alerts
  - shared axis Z (24–30 f) untuk drill ke alert dan JAGAD AI
  - zoom sorot 1.0→1.5 dalam 18–24 f lalu tahan (B20, A2-2)
- **UI → workspace anime**: container transform terbalik (UI menyusut ke dalam monitor) ±60 f, lalu pull-back penutup 1.0→0.55 dalam ±120 f (A4-1).
- **Workspace → logo + tagline**: fade through atau light leak, tahan logo ≥60–75 f.
- **Anggaran**: total = Σ sequence − Σ transition (B2). Kunci struktur transisi sebelum timing VO dan musik.

**Risiko lintas-proyek**:
- zoomBlur dan HtmlInCanvasMotionBlur bergantung flag Chrome eksperimental, jadi hindari di render final.
- CameraMotionBlur menggeser warna dan melipatgandakan waktu render, jadi pakai selektif.
- Raster UI tidak boleh di-zoom >1.5× kecuali direkam lebih besar.
- ~/SENTINEL-Commercial memakai Remotion 4.0.538 tanpa `@remotion/transitions`, `@remotion/motion-blur`, atau `@remotion/effects`. Tambahkan dengan `npx remotion add …` agar versinya sama.

---

## E. URL gagal / tidak tersedia

- https://www.youtube.com/watch?v=U_4fZ6wYQFw (video C-TOC IBM): "This video is unavailable".
- https://www.youtube.com/watch?v=HPUadPdKOqw ("IBM Security Summit – Key Lessons from the IBM Cyber Range"): unavailable.
- Upload resmi Palo Alto "This is Precision AI™" — UKvfm-ngmB8, lTeeMPIGmCw, ozPtVPzVM6U: **privat**.
- Darktrace — ICS64wOKaK0 ("The World Needs Defenders…"), r0tSm_Sh-rA, mD4VEHLlbZ0: **privat**. Tombol video di darktrace.com/defenders = "#". Aset brand hub di balik SSO.
- https://mediacenter.ibm.com/media/360+ExperienceA+Inside+the+IBM+X-Force+Command+Cyber+Tactical+Operations+Center/1_1xf5wtri: redirect ke login IBM.
- https://cartoonresearch.com/index.php/walt-disney-classified-the-layout-manual-part-5-sliding-cels/: DNS gagal, lalu connection refused.
- https://www.mediapost.com/publications/article/397412/keanu-reeves-palo-alto-networks-confront-ai-cha.html: HTTP 403.
- m3.material.io / m2.material.io (halaman motion) dan HTML Apple HIG: hanya render JS. Diganti Motion.md GitHub dan JSON Apple.
- https://screen.studio/help dan https://www.screen.studio/help: 404. Referensi auto-zoom Screen Studio tidak terverifikasi.
- Tebakan URL StudioBinder awal (…/what-is-a-match-cut-examples/, …/shutter-angle-explained/): 404. Diganti URL yang benar di atas.
- Transkrip/caption YouTube: tidak bisa diambil (respons kosong/400), sehingga tidak ada timecode dari transkrip.
- Vimeo Kaspersky (vimeo.com/1212868288): oEmbed gagal. Tidak dipakai.
- Istilah "hikiseru / 引きセル": tidak ditemukan definisi di sumber yang bisa dibuka.
