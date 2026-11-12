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

## Mode backend

| Variabel | Bawaan | Keterangan |
|---|---|---|
| `SENTINEL_MODE` | `protect` | `academy` mengaktifkan akun majemuk dan workspace. Nilai lain ditolak saat start. |
| `ACADEMY_DB_PATH` | `/data/academy.db` | Berkas SQLite. Foldernya harus bisa ditulis oleh pengguna container (uid 1000). |
| `ACADEMY_SESSION_HOURS` | `10` | Masa sesi login (1–24 jam). |
| `ACADEMY_BCRYPT_COST` | `12` | Biaya bcrypt (4–14). Nilai rendah hanya untuk tes. |
| `JWT_SECRET` | – | Wajib, minimal 32 karakter di mode academy. |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` | – | Hanya dipakai sekali, untuk membuat admin pertama saat database masih kosong. |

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
