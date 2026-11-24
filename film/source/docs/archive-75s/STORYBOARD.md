# STORYBOARD — SENTINEL: Security, Without the Noise. (product-first)

Revisi CP-R02, 11 November 2026. 75 detik, 2.250 frame pada 30 fps. Menggantikan storyboard berkarakter (dibatalkan).
Nomor frame di `TIMELINE.json` adalah sumber kebenaran; dokumen ini menjelaskannya.

## Gagasan

**Kebisingan → satu sinyal → produk → kejernihan.** Film dibuka dengan fakta insiden siber, lalu masuk ke "dunia di
balik berita": aliran aktivitas jaringan yang padat. Kamera menemukan satu pola mencurigakan. Pola itu menjadi garis
cahaya, dan garis itu membuka logo SENTINEL. Setelah itu penonton memakai aplikasi yang sebenarnya, mengikuti **satu
benang merah**: alamat `203.0.113.24` (alamat dokumentasi RFC 5737, data demonstrasi) dari ringkasan, ke jejaknya, ke
catatannya, lalu ke analisisnya. Film ditutup dengan seluruh pengalaman produk, lalu logo dan tagline.

Tidak ada manusia di frame mana pun. Kursor adalah satu-satunya tanda kehadiran pengguna.

## Peta adegan

| # | Waktu | Frame | Adegan | Narasi | Transisi keluar |
|---|---|---|---|---|---|
| S01 | 00:00–00:12 | 0–359 | Cyber Threat | N01 | A1, A2 (match cut), B |
| S02 | 00:12–00:19 | 360–569 | The Problem | N02 | C |
| S03 | 00:19–00:25 | 570–749 | SENTINEL Reveal | N03, N04 | D |
| S04 | 00:25–00:32 | 750–959 | Login Experience | N04 (ekor), N05 | L |
| S05 | 00:32–00:40 | 960–1199 | Overview | N06 | E |
| S06 | 00:40–00:50 | 1200–1499 | Activity Tracking | N07 | F |
| S07 | 00:50–00:57 | 1500–1709 | Security Alerts | N08 | G |
| S08 | 00:57–01:05 | 1710–1949 | JAGAD AI | N09 | H |
| S09 | 01:05–01:10,6 | 1950–2117 | Product Highlights | N10 | I |
| S10 | 01:10,6–01:15 | 2118–2249 | Closing | N11a, N11b | — |

---

## S01 — Cyber Threat (00:00–00:12)

| Frame | Visual |
|---|---|
| 0–112 | Kartu 1. Kicker `8 MEI 2023` mengetik, judul *Insiden siber mengganggu layanan BSI* tersusun per baris. Tiga ikon garis (ATM, kantor, ponsel) berganti status NORMAL → TERGANGGU |
| 108–120 | **Match cut A1 (tanggal):** kicker tetap di tempat; digitnya berputar seperti papan split-flap dari `8 MEI 2023` ke `22 FEBRUARI 2026`. Elemen kartu 1 lain keluar ke kiri, elemen kartu 2 masuk dari kanan |
| 112–205 | Kartu 2. Judul *Rekening 6.609 nasabah Bank Jambi dibobol*. Angka bergulir ke `Rp144,82 miliar`. Bidang 6.609 kotak (1 kotak = 1 nasabah) berubah coral |
| 198–214 | **Match cut A2 ("miliar"):** kata *miliar* tetap di tempat; angka di depannya berganti dari `Rp144,82` ke `> 5`. Kotak-kotak memudar dan peta kecil Indonesia muncul di posisinya |
| 205–300 | Kartu 3. Judul *Lebih dari 5 miliar anomali trafik internet*, catatan *Anomali belum tentu serangan…*, peta infografis dengan titik anomali (berlabel ilustrasi) |
| 300–380 | **Transisi B (dorong-tembus):** kamera maju ke judul kartu 3. Judul membesar melewati kamera dan memudar. Di bidang yang lebih dalam, aliran aktivitas yang tadinya buram dan redup menjadi tajam |

- **Narasi N01** "Ancaman siber semakin nyata, dari gangguan layanan perbankan hingga pembobolan rekening ribuan
  nasabah." Kartu 3 tanpa narasi agar bisa dibaca.
- **Akurasi:** teks sesuai `FACT-CHECK.md` §4. Tanpa logo bank/media, tanpa tersangka, tanpa "182/detik". Disclaimer
  ilustrasi tampil di kartu 3.

## S02 — The Problem (00:12–00:19)

| Frame | Visual |
|---|---|
| 340–420 | Aliran aktivitas memenuhi layar: tiga kolom baris log mentah (waktu, host, proses, pesan) yang bergerak naik dengan kecepatan berbeda. Rapi dan terstruktur, tetapi terlalu banyak untuk dibaca satu per satu |
| 420–480 | Kamera mendekati kolom tengah. Baris-baris dengan pola yang sama mulai ditandai coral tipis: kegagalan login SSH berulang dari `203.0.113.24` |
| 480–520 | Informasi lain memudar halus (opasitas turun dan kehilangan fokus). Delapan baris mencurigakan tersisa dan merapat |
| 520–560 | Kamera mendekat ke satu catatan. Kolomnya terpisah jelas: waktu · host · `sshd` · `Failed password for root from 203.0.113.24` |
| 560–590 | **Transisi C:** garis seleksi di bawah catatan menjadi garis cahaya cyan. Teks memudar, latar menjadi navy terdalam, hening |

- **Narasi N02** "Di tengah padatnya aktivitas jaringan, bagaimana menemukan yang benar-benar mencurigakan?"
  Selesai sebelum kamera tiba di catatan, sehingga pemilihan berlangsung dalam musik.
- **Akurasi:** baris log ilustratif berformat syslog/Wazuh asli dengan IP dokumentasi, berlabel "Ilustrasi aktivitas
  jaringan" di pojok kanan bawah. Tanpa nama aplikasi, tanpa
  bingkai jendela, dan tidak diklaim sebagai fitur SENTINEL. Pola dan IP sama dengan data demonstrasi yang tampil di UI
  nanti.

## S03 — SENTINEL Reveal (00:19–00:25)

| Frame | Visual |
|---|---|
| 573–592 | Garis cahaya memendek dari selebar layar ke selebar logo, bergerak perlahan |
| 594–624 | Wordmark SENTINEL resmi membuka secara vertikal dari garis |
| 624–735 | Wordmark ditahan, kilau tipis hanya di piksel logo, push-in sangat lambat |

- **Narasi** N03 "Inilah SENTINEL." (f618), N04 "Dashboard pemantauan keamanan untuk memahami aktivitas sistem dengan
  lebih jelas."

## S04 — Login Experience (00:25–00:32)

| Frame | Visual |
|---|---|
| 735–760 | **Transisi D:** cahaya cyan menyapu dari kiri ke kanan dan membuka halaman login asli di belakangnya. Wordmark film tepat menumpuk di atas wordmark intro login, sehingga logo tidak bergeser |
| 760–890 | Animasi asli: wordmark terbang ke kartu login. Kamera mendekati kartu. Kursor mengetik `demo`, kata sandi tampil sebagai titik |
| 880–905 | **Transisi L:** tombol **Masuk** menjadi titik fokus (kamera mendekat), lalu klik |
| 905–960 | "Akses diberikan", kamera mundur, dan Overview terbuka penuh |

- **Narasi N05** "Semua dimulai dari satu pintu masuk." Kata "masuk" bertepatan dengan klik.

## S05 — Overview (00:32–00:40)

Dashboard asli terlihat utuh. Kamera mendekat ke baris KPI, mengikuti gulir nyata ke peta Threat Monitor (garis serangan
beranimasi nyata), lalu ke kartu "IP penyerang teratas". Narasi N06.

## S06 — Activity Tracking (00:40–00:50)

**Transisi E:** klik nyata pada `203.0.113.24`. Halaman Penyerang terbuka dengan IP itu terpilih. Kamera ke panel detail:
jumlah kejadian, critical, pertama/terakhir, grafik *Aktivitas*, lalu *Event terbaru* dengan waktu kejadian. Panel
digulir, tombol *Lihat semua alert*. Narasi N07.

## S07 — Security Alerts (00:50–00:57)

**Transisi F:** kamera mundur untuk konteks, klik *Lihat semua alert*. Security alerts terbuka dengan filter IP. Klik
baris brute force berlevel critical. *Log Detail* terbuka: waktu, source IP, agent, rule, MITRE, dan bukti korelasi yang
ditulis Wazuh. Narasi N08.

## S08 — JAGAD AI (00:57–01:05)

**Transisi G (lewat tombol):** kamera mendorong ke tombol **Analisis JAGAD**. Di puncak dorongan, potongan tersembunyi
melompati layar intro dan masuk ke panel JAGAD yang sudah selesai dimuat; kamera mundur sampai panel terbingkai utuh. Avatar JAGAD tampil sebagai badge "AI" bawaan aplikasi (take 7, tanpa wajah). Klik **Risk Score**: skor,
ringkasan 60 menit, dan kalimat aplikasi *dihitung dengan aturan terprogram, bukan model AI*. Lalu klik **Timeline**:
event terbaru secara kronologis. Narasi N09.

## S09 — Product Highlights (01:05–01:11)

**Transisi H:** kamera mundur dari panel JAGAD ke layar penuh. Layar itu menyusut menjadi satu dari empat **jendela UI
hidup** di panggung navy: Overview (peta beranimasi), Penyerang (jejak IP), Security alerts (Log Detail), dan JAGAD AI.
Setiap jendela memutar potongan rekaman aslinya sendiri. Kamera terus mundur perlahan, lalu jendela-jendela bergeser
menjadi satu komposisi. Narasi N10.

## S10 — Closing (01:11–01:15)

**Transisi I:** jendela meredup dan mundur ke kedalaman. Satu garis cahaya terbentuk di tengah, wordmark SENTINEL
membuka darinya, dan tagline **Security, Without the Noise.** masuk. Komposisi akhir ditahan dengan push-in sangat
lambat, tanpa frame beku. Narasi N11a, N11b.

---

## Yang sengaja tidak ada

Karakter atau manusia dalam bentuk apa pun; ruang kerja; dashboard tiruan; hologram; logo SMK Telkom Purwokerto;
IoT Shield sebagai produk; klaim bahwa SENTINEL mendeteksi, memblokir, atau terlibat dalam kasus berita; klaim AI
generatif.
