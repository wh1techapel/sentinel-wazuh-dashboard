# SENTINEL Academy: pengembangan dan pengujian

Alat untuk mengembangkan dan menguji mode Academy. Kode produknya sendiri ada di `../backend` dan `../frontend`;
dokumen keputusan dan roadmap ada di [`../docs/academy/`](../docs/academy/).

| Lokasi | Isi |
|---|---|
| `../backend/academy/` | Mode Academy di backend: database SQLite, akun, sesi, workspace, kelas, tinjauan guru |
| `../backend/test/academy.*.test.js` | Tes unit store dan tes integrasi HTTP Academy |
| `../backend/test/protect.api.test.js` | Regresi: mode Protect tetap sama seperti build `2e59b5f-13` |
| `../frontend/src/academy/` | Halaman dan komponen Academy (dimuat terpisah dari dashboard Protect) |
| `scripts/backend-tests.sh` | Menjalankan semua tes backend di image backend produksi |
| `test-stack/` | Stack uji di `127.0.0.1:9447` beserta E2E Playwright |
| `wazuh/` | Tahap 3: konfigurasi Wazuh Academy (manager saja) dan relay event latihan |
| `replay/` | Tahap 3: Attack Replay Engine, tes unitnya, allowlist host lab, dan pustaka skenario |
| `deploy/` | Tahap 4: pemasang permanen, compose produksi, watchdog, backup, systemd (lihat `deploy/README.md`) |
| `test-stack/loadtest.py` | Tahap 4: uji beban 30 pengguna (stdlib Python) |

## Mode backend

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `SENTINEL_MODE` | `protect` | `academy` mengaktifkan akun majemuk dan workspace. Nilai lain ditolak saat start. |
| `ACADEMY_DB_PATH` | `/data/academy.db` | Berkas SQLite. Foldernya harus bisa ditulis oleh pengguna container (uid 1000). |
| `ACADEMY_SESSION_HOURS` | `10` | Masa sesi login (1–24 jam). |
| `ACADEMY_BCRYPT_COST` | `12` | Biaya bcrypt (4–14). Nilai rendah hanya untuk tes. |
| `JWT_SECRET` | – | Wajib, minimal 32 karakter di mode academy. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | – | Hanya dipakai sekali, untuk membuat admin pertama saat database masih kosong. |
| `ACADEMY_REPLAY_JOBS` | – | Tahap 3: folder spool permintaan sesi Attack Replay (backend menulis). Kosong = fitur Latihan nonaktif. |
| `ACADEMY_REPLAY_SESSIONS` | – | Tahap 3: folder sesi Replay Engine (backend hanya membaca). |
| `ACADEMY_REPLAY_MAX_ACTIVE` | `2` | Sesi latihan aktif (berjalan atau antre) di seluruh Academy (1–10). |

## Menjalankan tes

Semua perintah dari `tools/project-sentinel/`.

```bash
sudo bash academy/scripts/backend-tests.sh
```

```bash
cd frontend && CI=true npx react-scripts test --watchAll=false
```

```bash
cd frontend && REACT_APP_API_BASE= npx react-scripts build
```

## Stack uji dan E2E

Stack uji memakai image produksi `2e59b5f-13` dengan kode backend dan build frontend dari worktree ini (read-only),
fixture alert sintetis, jaringan internal sendiri, dan hanya terbuka di `127.0.0.1:9447`. Volume dan secret produksi
tidak dipakai.

```bash
cd academy/test-stack && sudo bash make-env.sh
```

```bash
sudo bash academy/test-stack/stack.sh up academy
```

```bash
sudo bash academy/test-stack/run-e2e.sh academy
```

Uji rotasi `alerts.json` (setelah E2E `academy`, dengan stack yang sama): ganti isinya dengan "hari berikutnya", tunggu
beberapa detik, lalu jalankan E2E `academy-rotated`.

```bash
cd academy/test-stack && node make-fixture.js fixture rotated
```

```bash
sudo bash academy/test-stack/run-e2e.sh academy-rotated
```

```bash
cd academy/test-stack && node make-fixture.js fixture
```

```bash
sudo bash academy/test-stack/stack.sh up protect
```

```bash
sudo bash academy/test-stack/run-e2e.sh protect
```

```bash
sudo bash academy/test-stack/stack.sh down
```

- `make-env.sh` mengosongkan database uji. Jalankan sebelum E2E `academy`, karena E2E membuat akun dengan nama tetap.
- Kata sandi admin uji ada di `test-stack/secrets/pw`. Tangkapan layar E2E disimpan di `test-stack/out/`.
- Untuk membuka stack uji dari laptop, gunakan tunnel SSH ke Mini PC (`-L 9447:127.0.0.1:9447`), lalu buka
  `https://127.0.0.1:9447` (sertifikatnya self-signed).

## Tahap 3: Wazuh Academy dan Attack Replay Engine

Rancangan, keputusan, dan hasil uji: [`../docs/academy/TAHAP3-RANCANGAN.md`](../docs/academy/TAHAP3-RANCANGAN.md).
Overlay `test-stack/compose.wazuh.yml` menambahkan tiga container:
- Wazuh Academy: image `wazuh/wazuh-manager:4.14.8`, tanpa jaringan dan tanpa port, dengan relay event latihan;
- Replay Engine: `engine.py serve`, tanpa jaringan;
- agents-sync.

Backend membaca `alerts.json` Wazuh Academy dan bertukar data dengan engine lewat `test-stack/replay-spool/jobs` dan
`test-stack/replay-data/sessions`. Volume Wazuh produksi tidak dirujuk.

```bash
cd academy/test-stack && sudo bash make-env.sh
```

```bash
sudo bash academy/test-stack/stack.sh up academy-wazuh
```

```bash
sudo bash academy/test-stack/run-e2e.sh academy-replay
```

E2E `academy-replay` berjalan begini:
1. Guru memulai sesi di halaman Latihan dengan kecepatan Uji.
2. Guru menunggu sampai verifikasi menunjukkan semua alert yang diharapkan muncul, lalu membuka kunci jawaban.
3. Siswa menyelidiki alert hasilnya.
4. Guru meninjau kasus siswa di samping kunci jawaban.

Tanpa GUI, sesi juga bisa diminta lewat spool yang sama (tetap satu penulis):

```bash
sudo bash academy/test-stack/stack.sh replay ssh-bruteforce-lab-server uji-001 uji
```

```bash
sudo bash academy/test-stack/stack.sh verify uji-001 120
```

Tes unit engine (analysisd dan relay palsu, tanpa Wazuh):

```bash
python3 -m unittest discover -s academy/replay -v
```

| Variabel engine | Bawaan | Keterangan |
|---|---|---|
| `REPLAY_SPEEDS` | `normal,cepat` | Kecepatan yang ditawarkan ke guru. `uji` (sekitar 25 detik) hanya untuk stack uji. |
| `REPLAY_MAX_ACTIVE` | `1` | Sesi yang diputar bersamaan; sisanya antre. Jangan dinaikkan (ADR-25). |
| `REPLAY_ISOLATION_S` | `300` | Jeda setelah sesi berakhir sebelum sesi berikutnya mulai, supaya korelasi Wazuh tidak tercampur. |
| `REPLAY_JOBS`, `REPLAY_DATA` | `/jobs`, `/data` | Folder spool (baca saja) dan folder data engine (`sessions/`). |
| `WAZUH_QUEUE`, `RELAY_STATUS` | – | Soket relay Wazuh Academy dan berkas statusnya. |
| `REPLAY_ALERTS` | `/wazuh-alerts/alerts.json` | Untuk verifikasi alert yang diharapkan setelah setiap sesi. |

Catatan:
- Rencana skenario tanpa mengirim apa pun: `python3 academy/replay/engine.py plan ssh-bruteforce-lab-server`.
- `stack.sh down` menghapus volume Wazuh Academy dan data replay stack uji ini, jadi uji berikutnya mulai dari kosong.
- Wazuh Academy selalu dibuat ulang (`up --force-recreate`), tidak pernah `restart`, karena `0-wazuh-init` di image ini
  gagal saat restart.
