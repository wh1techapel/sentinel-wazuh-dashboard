<div align="center">

# Project SENTINEL

**A self-hosted dashboard for Wazuh, with an education edition for schools**

*Security, Without the Noise.*

[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Node.js](https://img.shields.io/badge/Node.js-Express_5-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Wazuh](https://img.shields.io/badge/Wazuh-4.14-00B4D8?style=flat-square)](https://wazuh.com)
[![Next.js](https://img.shields.io/badge/Website-Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](website/)
[![Remotion](https://img.shields.io/badge/Film-Remotion_4-0B84F3?style=flat-square)](film/)
[![License](https://img.shields.io/badge/License-MIT-brightgreen?style=flat-square)](LICENSE)

</div>

SENTINEL reads the alerts a Wazuh manager writes to `alerts.json` and turns them into a dashboard a small team or a
school class can actually work with: an attack map, a filtered alert list, attacker and MITRE ATT&CK views, agent
health, reports, and a rule-based analyst panel (JAGAD). It runs in the school's IoT Shield lab on a Mini PC next to
Wazuh, in Docker, over HTTPS.

This repository holds the whole project: the dashboard, the **SENTINEL for School** edition, the Wazuh detection kit for
the lab scenarios, the installer, the marketing and documentation website, and the promotional films.

> **What SENTINEL is not.** SENTINEL reads and presents Wazuh alerts. It does not detect or block anything by itself:
> detection is Wazuh's job (rules in [`detection/`](detection/)), and blocking is not configured. JAGAD is rule-based
> code, not a generative AI model. Notifications are planned, not implemented.

---

## Contents

| Folder | What it is | Status |
|---|---|---|
| [`frontend/`](frontend/), [`backend/`](backend/) | The dashboard (React 19 + Node/Express 5). One codebase serves both editions, chosen with `SENTINEL_MODE` | Build `2e59b5f-13` runs in the lab since 2026-11-06 |
| [`academy/`](academy/) | **SENTINEL for School**: test stack, Attack Replay Engine, Wazuh Academy config, deployment kit | Stage 1–4 done, deployed in the lab since 2026-11-12 |
| [`detection/`](detection/) | Wazuh rules, decoders, rsyslog receiver and MikroTik scripts for the IoT Shield scenarios S1, S3, S4, S6 | Installed on the lab manager; all four scenarios have fired there |
| [`installer/`](installer/) | `setup.sh` 1.0.1: inspects a host, reuses what is healthy, installs Docker, Wazuh and SENTINEL when missing | 54/54 checks in sandbox tests (1.0.0); pinned to build `2e59b5f-11` |
| [`website/`](website/) | Marketing site and documentation, Indonesian and English (Next.js 16, fully static) | Live in the lab on port 8081 |
| [`film/`](film/) | The 92 s commercial, the 39 s SENTINEL for School teaser, subtitles, and the Remotion source | Final |
| [`docs/`](docs/) | Vision, roadmap, decisions (ADR), teacher and admin guides, screenshots | |
| [`topology/`](topology/) | Architecture diagram ([PNG](topology/sentinel-architecture.png); [interactive HTML](topology/sentinel-architecture.html), open it in a browser) | |

---

## The dashboard (Protect)

![SENTINEL overview: attack map, severity counters, top countries and attacker IPs](website/src/assets/screenshots/overview-dashboard.webp)

*Overview page with demonstration data. More screenshots in [`website/src/assets/screenshots/`](website/src/assets/screenshots/).*

| Page | What it shows |
|---|---|
| Overview | Severity counters, attack map (Leaflet, Esri basemap), IoT Shield scenario panel (S1, S3, S4, S6), top countries, top attacker IPs, latest activity |
| Security alerts | Filterable alert list (also by scenario) with the full Wazuh log line, MITRE technique, correlation evidence, CSV export |
| Penyerang (attackers) | One row per source IP with timeline, services targeted and the alerts behind it |
| MITRE ATT&CK | Alerts grouped by tactic and technique |
| Agents | Wazuh agent status and last keepalive |
| JAGAD AI | Rule-based summary: risk level from recent attack signals, MITRE mapping, recommended actions. It states facts from the loaded alerts only |
| Laporan (reports) | Printable report and CSV |

How it works:

```
Wazuh manager ──> /var/ossec/logs/alerts/alerts.json
                        │  read backwards in chunks, stops at the time window
                        ▼
              SENTINEL backend (Node, Express 5)
                ├─ noise filter, rollup and dedupe of repeated events
                ├─ GeoIP (ip-api.com batch, 12 h disk cache; private and
                │  Tailscale addresses are never placed on the map)
                ├─ scenario labels (same thresholds as detection/wazuh rules)
                └─ JWT auth, helmet, rate limit, CORS allowlist
                        ▼
              SENTINEL frontend (React 19) behind nginx, HTTPS
```

There is no indexer, Filebeat or Manager API in the data path: the backend only needs read access to `alerts.json`.
A **Demo data** source is built in, so the dashboard can be shown without Wazuh. The design notes and performance
measurements of the first version are kept in [`docs/README-v1-dashboard.md`](docs/README-v1-dashboard.md).

### Run it

With the installer (Ubuntu 24.04). These commands download only the `installer/` folder; the full repository is
about 150 MiB, mostly film and website media.

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
cd sentinel-wazuh-dashboard && git sparse-checkout set installer && cd installer
sudo ./setup.sh --check     # inspect, change nothing
sudo ./setup.sh             # guided install
```

> The installer builds dashboard build `2e59b5f-11`: commit `c56adad` of this repository plus the four patches in
> `installer/payload/patches`. The code on `main` is newer (lab build `-13` and the Academy edition); the development
> steps below run that code.

For development:

```bash
npm install --prefix backend && npm install --prefix frontend
cp backend/.env.example backend/.env        # then: npm run hash --prefix backend
npm start --prefix backend                  # API on :3001
npm start --prefix frontend                 # UI on :3000
npm test --prefix backend
```

---

## SENTINEL for School

<table>
<tr>
<td><img src="docs/screenshots/school/student-case.png" alt="A student's case with evidence, completeness checklist and teacher approval"></td>
<td><img src="docs/screenshots/school/teacher-review.png" alt="Teacher reviewing a student's case"></td>
</tr>
<tr>
<td align="center"><sub>Student: a case with evidence and the report checklist</sub></td>
<td align="center"><sub>Teacher: reviewing a student's investigation</sub></td>
</tr>
</table>

*Demonstration data; the student and teacher names are fictional.*

The education edition (`SENTINEL_MODE=academy`) runs as a separate stack with its own Wazuh manager, accounts and
data, so classes never touch production monitoring. Students do the work an analyst does: triage real alerts,
investigate, collect evidence and write an incident report that the teacher reviews. It is deliberately not a quiz,
CTF or LMS platform. The full idea is in [`docs/SENTINEL-FOR-SCHOOL-VISION.md`](docs/SENTINEL-FOR-SCHOOL-VISION.md).

| Stage | What it added |
|---|---|
| 1. Accounts and Personal SOC Workspace | Admin, teacher and student accounts; classes; revocable sessions; forced first password change; per-student cases, notes, evidence snapshots and history |
| 2. SOC investigation | Per-student triage status, raw-log search, bulk add-to-case, incident report fields and printout, teacher feedback (comment, revision, approved) |
| 3. Controlled replay | Teachers start a training scenario from the GUI. The Attack Replay Engine feeds agent-format events into a dedicated Wazuh Academy manager through an allowlist relay; the resulting alerts are labelled as training. One session at a time with a 300 s isolation gap |
| 4. Deployment and operations | `install-academy.sh` (check, plan, install, status, backup, uninstall), systemd boot, watchdog, daily backup, admin-only system status page, offline Leaflet |
| After stage 4 | JAGAD hidden from students (teachers and admins only); "SENTINEL for School" branding |

Tests at the last release: backend 74/74, Jest 40/40, Playwright E2E Academy 56/56, replay 36/36, Protect
regression 15/15, replay engine 14/14, load test 30 users with 0 errors (p95 200 ms).

Start here: [`academy/README.md`](academy/README.md) (development and tests), [`academy/deploy/README.md`](academy/deploy/README.md)
(installation), [`docs/academy/PANDUAN-GURU.md`](docs/academy/PANDUAN-GURU.md) (teacher guide),
[`docs/academy/PANDUAN-ADMIN.md`](docs/academy/PANDUAN-ADMIN.md) (admin guide), [`docs/academy/ROADMAP.md`](docs/academy/ROADMAP.md),
[`docs/academy/DECISIONS.md`](docs/academy/DECISIONS.md) (ADR-01 to ADR-32).

---

## Detection kit (IoT Shield lab)

The lab network has four segments on separate ports of a MikroTik router: server (Wazuh manager, 10.10.10.5), trusted
(Raspberry Pi with Mosquitto, 10.10.20.10), IoT (ESP32 sensor, 10.10.30.10) and attacker (10.10.99.0/24).
[`detection/`](detection/) adds the Wazuh side:

| Scenario | Rules | Source of the events |
|---|---|---|
| S1 SSH brute force | 100250, 100251 (from the attacker segment) | Wazuh agents on the lab hosts |
| S3 Port scan | 100260, counted by 100261 | MikroTik firewall log over rsyslog (udp 5514) |
| S4 MQTT broker abuse | 100270 to 100273 | Mosquitto log on the Raspberry Pi |
| S6 ICMP flood | 100280, counted by 100281 | MikroTik firewall log over rsyslog |

The MikroTik scripts only add logging. Each rule set was validated in a disposable manager through the analysis queue
(33/33), then installed on the lab manager; S1, S4 and S6 were fired on purpose and S3 fired on a real scan from the
attacker segment during the school exhibition. [`detection/docs/RUNBOOK_E2E.md`](detection/docs/RUNBOOK_E2E.md) has the
steps.

The response side of the lab (Wazuh active response, MikroTik blocking, ESP32 firmware) is in the
[iot-shield](https://github.com/wh1techapel/iot-shield) repository.

---

## Website

[`website/`](website/) is the product site and the documentation, every page in Indonesian (`/id`) and English
(`/en`): landing page with the film, one page per feature, a "For School" section and 21 documentation pages per
language with local search. Next.js 16 (App Router), TypeScript, Tailwind CSS 4, no backend, no tracking.
`deploy/setup-web.sh` installs it behind nginx with release folders and rollback. The documentation describes
dashboard build `2e59b5f-11`; the lab runs `-13`.

---

## Films

| Film | Length | File |
|---|---|---|
| SENTINEL commercial | 92 s, 1080p60, Indonesian with ID/EN subtitles | [`film/SENTINEL-Commercial-92s-1080p60.mp4`](film/SENTINEL-Commercial-92s-1080p60.mp4) |
| SENTINEL for School "Coming Soon" teaser | 39 s, 1080p60 | [`film/SENTINEL-for-School-Teaser-39s-1080p60.mp4`](film/SENTINEL-for-School-Teaser-39s-1080p60.mp4) |

Both are made in Remotion from real captures of the dashboard (demonstration data, labelled on screen). See
[`film/README.md`](film/README.md) for credits, rules the films follow and how to rebuild them.

---

## Security notes

- Credentials come from environment files that are not committed (`.env`, `secrets/`, `*.pem` are ignored).
  Test fixtures in this folder use throwaway values.
- Keep the dashboard on the LAN or behind a VPN. JWT is the only gate on the API.
- Known gap: alerts from private (LAN) source addresses have no location, so they appear in the alert list and the
  scenario panel but not on the map.

---

## License

MIT. See [LICENSE](LICENSE).
