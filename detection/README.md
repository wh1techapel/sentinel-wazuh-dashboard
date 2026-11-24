# IoT Shield detection kit (S1, S3, S4, S6)

Deteksi Wazuh untuk empat skenario lab dan alat uji pendukungnya. SENTINEL hanya menampilkan hasil; kodenya ada di
`../backend` dan `../frontend` (build `2e59b5f-13`).

| Folder | Isi |
|---|---|
| `wazuh/` | Rules 100250–100281, decoder MikroTik dan Mosquitto, `agent.conf` |
| `host/` | Penerima rsyslog MikroTik (10.10.10.5:5514/udp) dan logrotate |
| `mikrotik/` | Skrip RouterOS v6 (hanya log) dan rollback |
| `deploy/` | `install_production.sh` (backup/host/wazuh/verify/rollback), `collect_evidence.sh` (baca saja) |
| `tests/` | Manager Wazuh sekali pakai, suite rule, uji rsyslog, tes backend SENTINEL |
| `sentinel-test/` | Stack SENTINEL sekali pakai (127.0.0.1:9446) dan uji browser |
| `docs/` | `AUDIT.md`, `RUNBOOK_E2E.md`, `LAPORAN_DETEKSI.md` |
| `evidence/` | Keluaran uji. Fixture sandbox bukan bukti serangan nyata |

Uji ulang setelah mengubah rule:

```bash
sudo tests/sandbox.sh up
sudo python3 tests/validate.py --out evidence/sandbox-alerts.jsonl
sudo tests/rsyslog_test.sh
sudo tests/sentinel_backend_test.sh
sudo tests/sandbox.sh down
```

Ambang di `wazuh/iotshield_rules.xml` harus sama dengan `RULES` di `../backend/lib/scenarios.js`;
`tests/sentinel_backend_test.sh` gagal bila keduanya berbeda.
