# SENTINEL Academy — deployment kit (Tahap 4)

Pemasangan permanen SENTINEL Academy di server sekolah (Mini PC lab, berdampingan dengan produksi). Stack berdiri
sendiri (Wazuh Academy + Replay Engine sendiri) dan tidak pernah menyentuh produksi `project-sentinel`/`wazuh`.

Panduan operasi lengkap: [`../../docs/academy/PANDUAN-ADMIN.md`](../../docs/academy/PANDUAN-ADMIN.md).
Keputusan: `../../docs/academy/DECISIONS.md` ADR-26..32.

| Berkas | Isi |
|---|---|
| `install-academy.sh` | Pemasang: `--check` / `--plan` / `--install` / `--status` / `--backup-now` / `--uninstall` |
| `compose.yml` | Stack produksi (compose project `sentinel-academy`) |
| `docker/backend.Dockerfile` | Image backend tipis di atas `project-sentinel-backend:2e59b5f-13` |
| `docker/frontend.Dockerfile` | Image frontend tipis di atas `project-sentinel-frontend:2e59b5f-13` |
| `academy-up.sh` | Bawa-up berurutan (Wazuh Academy selalu force-recreate), dipakai `sentinel-academy.service` |
| `watchdog-academy.sh` | Membuat ulang service unhealthy (timer tiap 2 menit) |
| `backup-academy.sh` | Backup harian (SQLite online backup + ledger + client.keys + arsip alert + konfigurasi) |
| `config/known-locations.json` | Override lokasi GeoIP (kosong secara bawaan) |

## Prasyarat

- Docker + Compose v2, dan image base sudah ada: `project-sentinel-backend:2e59b5f-13`,
  `project-sentinel-frontend:2e59b5f-13`, `wazuh/wazuh-manager:4.14.8`, `busybox:1.37.0` (sudah dipakai produksi).
- Frontend terbaru: bila kode frontend berubah, bangun dulu
  `cd ../../frontend && CI= REACT_APP_API_BASE= npx react-scripts build` (pemasang membakar `frontend/build` apa adanya).

## Pakai

```bash
sudo bash install-academy.sh --check
sudo bash install-academy.sh --plan --port 8444 --hostnames academy.sekolah.lan,sekolah.tailnet.ts.net --lan-cidr 10.10.20.0/24
sudo bash install-academy.sh --install --port 8444 --hostnames academy.sekolah.lan,sekolah.tailnet.ts.net --lan-cidr 10.10.20.0/24
```

Bawaan: dir `/opt/sentinel-academy`, port `8444`, bind `0.0.0.0` (LAN + Tailscale), admin `admin` (kata sandi sekali
pakai dicetak, wajib ganti). Firewall ditulis ke `firewall-academy.sh`; terapkan dengan `--apply-firewall` (ufw aktif)
atau jalankan manual setelah ditinjau.

Uji di loopback tanpa menyentuh host: tambahkan `--bind 127.0.0.1 --port 9448 --no-systemd` lalu `--uninstall --purge`.
