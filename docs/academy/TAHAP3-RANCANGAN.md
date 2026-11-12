# Tahap 3: Wazuh Academy dan Attack Replay Engine — Rancangan Teknis

Status: **dibangun, diuji di stack uji loopback, dan di-commit di branch lokal `academy` (12 November 2026)**, setelah
audit dan proof of concept di sandbox. Menjalankannya permanen di Mini PC (Tahap 4) dan segala perubahan infrastruktur
menunggu persetujuan pemilik.
Dokumen terkait: [roadmap](ROADMAP.md) (hasil uji), [keputusan arsitektur](DECISIONS.md) (ADR-18 sampai ADR-25),
[visi](../SENTINEL-FOR-SCHOOL-VISION.md) §7–9.

## 1. Ringkasan

PoC membuktikan jalur lengkap tanpa mengubah kode SENTINEL Academy tahap 1–2:

1. Replay Engine memutar skenario **SSH brute force terhadap server lab** menjadi baris log sintetis dari host lab
   virtual `lab-srv-01`.
2. Wazuh Academy (manager Wazuh 4.14.8 saja, sandbox tanpa jaringan) men-decode, mencocokkan rule, dan mengorelasikan
   baris itu menjadi alert sungguhan di `alerts.json`.
3. SENTINEL Academy membaca `alerts.json` itu. Siswa melakukan triase, membuat kasus, mengumpulkan bukti dari Security
   alerts, Penyerang, dan Agents, lalu mencetak laporan insiden. Guru meninjaunya.

Hasil uji dan angka sumber daya ada di [ROADMAP §4](ROADMAP.md#hasil-audit-dan-poc-tahap-3).

## 2. Arsitektur

```mermaid
flowchart LR
  subgraph Browser
    G[Guru] --- S[Siswa]
  end
  subgraph Academy["Compose project SENTINEL Academy (satu host)"]
    FE[sentinel-frontend<br/>HTTPS] --> BE[sentinel-backend<br/>SENTINEL_MODE=academy]
    BE -- "baca saja" --> AL[(alerts.json<br/>Wazuh Academy)]
    BE -- "baca saja" --> AG[(agents.list<br/>tanpa kunci)]
    BE -- "tulis job: skenario + sesi" --> SP[(spool job)]
    RE[academy-replay<br/>tanpa jaringan, bukan root] -- "baca job" --> SP
    RE -- "ledger sesi" --> LD[(ledger)]
    BE -- "baca saja" --> LD
    RE -- "event latihan<br/>soket relay, mount read-only" --> RL[relay di wazuh-academy<br/>allowlist + batas laju]
    RL --> WZ[analysisd<br/>wazuh-academy: manager saja, tanpa port]
    WZ --> AL
    SY[agents-sync] --> AG
  end
  G & S --> FE
```

- Tidak ada port baru selain HTTPS SENTINEL Academy. Wazuh Academy dan Replay Engine tidak punya jaringan sama sekali;
  semua pertukaran lewat volume dengan hak minimum.
- Tidak ada image baru: Replay Engine memakai image `wazuh/wazuh-manager:4.14.8` yang sama (Python bawaan Wazuh), dan
  agents-sync memakai busybox seperti produksi.
- Volume dan secret Wazuh produksi tidak pernah dirujuk (ADR-02).

## 3. Mekanisme replay: perbandingan di sandbox

Semua kandidat diuji dengan rangkaian SSH brute force yang sama (30 baris) pada manager sandbox baru.

| Mekanisme | Hasil | Atribusi alert yang dilihat siswa | Hak yang dibutuhkan | Keputusan |
|---|---|---|---|---|
| A. Berkas log dibaca logcollector manager | 30/30 alert bila sendiri | Agent 000 (manager Wazuh Academy), lokasi = path berkas replay | Tulis satu berkas | Cadangan |
| B. Wazuh API `POST /events` (`PUT` ditolak 405 di 4.14) | 30/30 alert | Agent 000, lokasi `API-Webhook` | Kredensial API (secret), `wazuh-apid` wajib jalan | Ditolak |
| C. Antrean analisis (`queue/sockets/queue`) dengan lokasi berformat agent | 30/30 per host; dua host virtual bersamaan 60/60; skenario penuh 62 event → 59 alert | Agent `001 lab-srv-01 10.20.0.10`, lokasi `/var/log/auth.log`: sama dengan agent sungguhan | Satu soket relay yang memeriksa allowlist (mount read-only) | **Dipilih** (ADR-18, ADR-19) |
| D. Agent Wazuh sungguhan per host lab, membaca berkas yang ditulis replay | Tidak diuji: image agent belum ada di Mini PC | Agent asli, termasuk FIM sungguhan | Tulis berkas di container agent; image dan enrolment baru | Opsi tahap berikut (FIM) |

**Temuan stabilitas:** `wazuh-analysisd` 4.14.8 di sandbox dua kali segfault (kernel log 06:36:54 dan 06:41:34 UTC),
keduanya pada 4 uji gabungan pertama (A, lalu C, lalu panggilan Wazuh API, host bernama sama). Pola itu tidak terulang
di 28 percobaan berikutnya: replay lewat antrean (satu host, dua host bersamaan, berkas dan antrean bersamaan, satu
penulis berselang-seling), API saja, berkas lalu antrean, antrean lalu API. Penyebab pastinya belum diketahui. Produksi tidak terdampak: tidak ada segfault analysisd
produksi sejak 1 Oktober, dan healthcheck manager produksi serta `stack-watchdog` sudah memulihkan analysisd yang mati.
Untuk Academy (ADR-21): satu penulis berlaju terbatas, healthcheck yang benar-benar menguji analysisd, dan verifikasi
setiap sesi terhadap ledger sehingga event yang hilang dilaporkan, bukan disembunyikan.

## 4. Komponen

### 4.1 Wazuh Academy

- `academy/wazuh/ossec.conf`: manager saja. Mati: indexer dan vulnerability detection (butuh indexer dan unduhan feed
  besar), syscollector, SCA, rootcheck, syscheck manager, perintah `df`/`netstat`/`last`, cek pembaruan, authd, cluster.
  Hidup: analysisd dengan ruleset bawaan, logtest, remoted (untuk agent lab kelak, tanpa port ke host).
- Filebeat tidak dijalankan (`academy/wazuh/filebeat-disabled.run`), karena tidak ada indexer.
- Healthcheck: `connect()` ke soket antrean analisis dan ke soket relay. Soket yang tertinggal setelah analysisd mati
  gagal di sini; cek keberadaan berkas soket saja tidak cukup.
- Pitfall image yang sama dengan produksi: `0-wazuh-init` gagal pada `restart` biasa (folder `data_tmp` sudah dihapus).
  Untuk Academy: selalu `up --force-recreate`, tidak pernah `restart`.
- `wazuh-apid` tetap berjalan (tidak bisa dimatikan lewat konfigurasi). Ia memakai porsi RAM terbesar; mematikannya lewat
  hook `/entrypoint-scripts` dicatat sebagai opsi tahap 4, setelah diukur.

### 4.2 Attack Replay Engine

`academy/replay/engine.py`, hanya pustaka standar Python 3:

| Perintah | Fungsi |
|---|---|
| `list` | Daftar skenario di pustaka |
| `plan <skenario>` | Rencana konkret (parameter sesi, ground truth, setiap baris dan offset waktunya) tanpa mengirim apa pun |
| `run <skenario> --session ID --speed normal\|cepat\|uji` | Kirim event ke Wazuh Academy, tulis ledger sesi |
| `verify --session ID --alerts …` | Cocokkan alert Wazuh ke ledger, bandingkan dengan alert yang diharapkan skenario |

Batas yang ditegakkan engine (visi §7.4–7.5):

- Hanya skenario di `scenarios/` dan host di `lab-hosts.json` (allowlist). Tidak ada target, IP, atau perintah bebas;
  nilai per sesi (IP penyerang, akun) dipilih dari pool dan daftar yang ditulis di skenario.
- Satu penulis, minimal 50 ms antar-event (maksimal 20 event per detik), maksimal 2000 event per sesi.
- Id sesi dibatasi `[A-Za-z0-9_-]`, satu id hanya bisa dipakai sekali.
- Container: bukan root (uid `wazuh` 999), root FS read-only, `cap_drop: ALL`, `no-new-privileges`, tanpa jaringan,
  RAM 128 MB. Satu-satunya jalur tulis ke Wazuh adalah soket relay, di-mount read-only (`connect()` ke soket Unix
  tetap bisa di mount read-only; membuat atau menghapus berkas di sana tidak bisa).
- **Relay** (`academy/wazuh/replay-relay.py`, layanan s6 di container `wazuh-academy`): folder soket Wazuh berisi 12
  soket, termasuk `control`, `com`, dan `wdb-http.sock`, jadi folder itu tidak dibagi ke engine. Relay hanya meneruskan
  pesan dari host di allowlist, dengan berkas log yang diizinkan, panjang maksimal 2 KB, dan laju maksimal 20 event per
  detik. Relay menulis `status.json`; engine menandai sesi gagal bila ada event yang ditolak, dibatasi, atau tidak
  sampai ke analysisd.

**Mode `serve`** (dipakai SENTINEL Academy, ADR-24): engine membaca permintaan dari folder spool. Backend menulis
`jobs/<sesi>.json` (skenario, kecepatan, kelas) dan `jobs/<sesi>.stop`, atau `jobs/STOP-ALL` untuk tombol henti semua
sesi. Engine menulis ledger, status, verifikasi, detak (`engine.json`), dan pustaka (`catalog.json`) ke `sessions/`.
Tanpa HTTP, port, atau token, dan backend tetap tidak bisa mengirim baris log bebas.

- Satu penulis, satu sesi pada satu waktu (`REPLAY_MAX_ACTIVE=1`), dengan jeda isolasi 300 detik setelah sesi
  sebelumnya berakhir (`REPLAY_ISOLATION_S`, ADR-25). Atribut `ignore` dan jendela korelasi rule Wazuh berlaku global,
  jadi dua sesi yang tumpang tindih saling menghilangkan alert korelasi. Permintaan lain antre; `engine.json` memuat
  urutan antrean dan waktu mulai paling cepat.
- Setelah sesi berakhir, engine menunggu Wazuh selesai memproses (paling lama 90 detik), lalu menulis verifikasi.
  Penghitung relay hanya dibaca dari status relay yang ditulis setelah sesi berakhir; status yang lebih lama belum
  memuat event terakhir.
- Engine yang mulai ulang menandai sesi yang terputus sebagai gagal.
- Tes unit: `python3 -m unittest discover -s academy/replay` (13 tes, analysisd dan relay palsu), lolos di Python host dan
  Python bawaan image Wazuh.

### 4.3 Pustaka skenario

Satu berkas JSON per skenario (`academy/replay/scenarios/`):

| Field | Isi |
|---|---|
| `id`, `version`, `title`, `summary`, `difficulty`, `duration_min` | Identitas dan informasi untuk kartu skenario di GUI guru |
| `learning_goals`, `mitre` | Tujuan pembelajaran dan teknik ATT&CK |
| `hosts`, `params`, `lists` | Host dari allowlist dan nilai per sesi (pool, pilihan, rentang) |
| `steps` | Baris log per langkah: offset waktu, pengulangan, tahap (`phase`), host, berkas log |
| `expected_alerts` | Rule Wazuh yang harus muncul (min/maks), diverifikasi otomatis di sandbox |
| `ground_truth` | Apa yang sebenarnya terjadi, aktivitas sah, yang tidak terdeteksi, respons yang diharapkan. Hanya untuk guru |
| `reset` | Arti reset untuk skenario ini |

Skenario pertama: **SSH brute force terhadap server lab** (62 event, sekitar 8 menit pada kecepatan normal):
login admin yang sah dengan kunci publik, enumerasi 12 nama akun, tebak kata sandi 10 kali, login berhasil, sudo
membaca `/etc/shadow`, membuat akun cadangan dan memasukkannya ke grup sudo, lalu keluar. Rangkaian ini memakai jendela
korelasi rule bawaan Wazuh (5712 dan 5763: 8 kejadian dalam 120 detik; 40112: login berhasil dalam 240 detik setelah
rangkaian kegagalan). Skenario berikutnya (login mencurigakan di luar jam kerja, FIM) ditentukan bersama guru.

Reset untuk replay sintetis berarti menutup sesi. Tidak ada yang berubah di host lab, dan alert yang sudah ditulis Wazuh
tetap menjadi riwayat yang bisa diselidiki (prinsip kejujuran data).

### 4.4 Integrasi SENTINEL Academy

- **Alur siswa tidak berubah**: alert replay ditriase, dijadikan bukti, dilaporkan, dan ditinjau dengan alur tahap 2
  (ADR-17 terbukti, PoC dan E2E).
- **Backend** (`backend/academy/replay.js`, `replayRoutes.js`), migrasi skema v3:
  - `replay_sessions`: kelas, skenario dan versinya, kecepatan, status, guru yang memulai, waktu, jumlah event, salinan
    parameter, ground truth, dan ringkasan verifikasi.
  - Alert milik sesi dikenali dari ledger di folder sesi engine (indeks agent + `full_log`, dibaca bertahap). Tidak
    perlu tabel baris log terpisah.
  - Route `/api/academy/replay` untuk guru dan admin (ADR-24). Siswa 403, sesi kelas guru lain 404, dan setiap mulai,
    henti, buka kunci jawaban, serta henti semua tercatat di audit log.
  - `server.js` hanya berubah di satu titik pemasangan mode (dua baris), seperti ADR-01.
- **Label latihan** (ADR-20): catatan netral "Latihan" di panel detail alert dan tanda "latihan" di bukti kasus
  (pilihan a, diputuskan pemilik). Tidak ada kolom tabel, nama skenario, atau ground truth di sisi siswa.
- **Tinjau siswa**: kasus yang buktinya berasal dari sesi latihan menampilkan panel "Sesi latihan terkait". Guru bisa
  membuka kunci jawaban sesi itu di samping kasus siswa, sebagai bahan diskusi, bukan skor.

### 4.5 GUI guru: halaman Latihan

Satu halaman baru di grup sidebar **Kelas**: Kelola kelas, **Latihan**, Tinjau siswa. Mockup statis:
[`mockups/latihan-guru.html`](mockups/latihan-guru.html) (`#selesai` untuk keadaan setelah sesi selesai).

1. **Pilih kelas.**
2. **Pustaka skenario**: kartu berisi judul, tingkat, durasi, teknik ATT&CK, dan tujuan pembelajaran; pilihan kecepatan
   Normal atau Cepat; tombol **Mulai latihan**. Tidak ada isian teks.
3. **Sesi berjalan**: progres event, tahap saat ini, jumlah alert Wazuh dari sesi ini, status Wazuh Academy, tombol
   **Hentikan sesi**, dan **Kunci jawaban (hanya guru)** yang tertutup sampai dibuka.
4. **Riwayat sesi**: waktu, kelas, skenario, status (berjalan, selesai, dihentikan, gagal), event terkirim, alert yang
   diharapkan yang muncul.

Admin juga melihat tombol **Hentikan semua sesi**.

## 5. Keamanan dan isolasi

| Lapisan | Rancangan |
|---|---|
| Infrastruktur | Wazuh Academy adalah manager terpisah di compose project Academy. Event latihan tidak pernah masuk Wazuh produksi. |
| Jaringan | Wazuh Academy dan Replay Engine `network_mode: none`. Tidak ada port Wazuh yang dibuka ke host. |
| Hak tulis | Hanya Replay Engine yang bisa menulis ke Wazuh Academy, hanya lewat relay yang menolak host di luar allowlist. Backend SENTINEL hanya bisa meminta skenario dari pustaka. |
| Otorisasi | Hanya guru kelas dan admin yang bisa memulai atau menghentikan sesi; ditegakkan di backend dan tercatat di audit. |
| Kejujuran data | Banner lingkungan, ledger per sesi, verifikasi alert yang diharapkan, dan event yang tidak menghasilkan alert tetap tercatat. |

## 6. Status implementasi Tahap 3

1. Engine mode `serve` (spool job, status, henti semua) dan uji unit Python: **selesai**.
2. Backend: migrasi v3, route guru/admin, pengenalan alert sesi dari ledger, audit, tes matriks otorisasi: **selesai**.
3. Frontend: halaman Latihan, label latihan di panel detail dan bukti, kunci jawaban di Tinjau siswa: **selesai**.
4. Verifikasi otomatis skenario terhadap Wazuh Academy (engine menulis `verify.json` setiap sesi), E2E guru memulai sesi
   lalu siswa menyelidikinya, E2E Protect tetap sama: **selesai**.
5. Skenario kedua dan ketiga: **menunggu masukan guru**.

**Kriteria selesai** (setiap skenario menghasilkan alert yang diharapkan di Wazuh Academy secara otomatis, E2E guru →
replay → siswa → tinjauan lolos, mode Protect tidak berubah) terpenuhi untuk skenario pertama. Angkanya ada di ROADMAP.

## 7. Keputusan pemilik dan langkah berikutnya

**Diputuskan pada 12 November 2026**
1. Hasil Tahap 3 disetujui dan di-commit di branch lokal `academy`.
2. Label latihan pilihan (a) dipertahankan (ADR-20).
3. Satu sesi replay aktif pada satu waktu dengan jeda 300 detik (ADR-25). Antrean terlihat oleh guru, dan waktu tunggu
   sampai sekitar 13 menit dicatat sebagai keterbatasan yang diketahui.
4. Replay paralel tidak dipaksakan selama pembatasan korelasi global Wazuh belum terselesaikan.
5. Isolasi Replay Engine dan semua pembatasan akses Academy dipertahankan.

**Masih menunggu**
1. Instruksi untuk memulai Tahap 4: menjalankan Academy dan Wazuh Academy secara permanen. RAM tambahan sekitar 370 MiB;
   tanpa port Wazuh baru selama replay sintetis saja. Prasyaratnya ada di ROADMAP bagian 3.
2. Agent lab sungguhan (mekanisme D, FIM): butuh image agent, enrolment, dan port agent kedua (1514/1515 sudah dipakai
   produksi), jadi juga butuh keputusan firewall.
3. Masukan guru untuk skenario kedua dan ketiga.
