# SENTINEL installer (`setup.sh`)

Installs SENTINEL next to a Wazuh manager. It inspects the host first, reuses
every component that is already installed and healthy, installs only what is
missing, and stops with an explanation when something is in the way. Nothing
changes until you confirm the plan.

```bash
sudo ./setup.sh --check      # inspect, change nothing
sudo ./setup.sh --plan       # show what --install would do, change nothing
sudo ./setup.sh              # guided installation
sudo ./setup.sh --install    # apply the plan (asks; add --yes for unattended use)
sudo ./setup.sh --status     # health of an installed SENTINEL
sudo ./setup.sh --help       # all options
```

Full documentation: `/docs/setup-script` on the SENTINEL website.

> The installer fetches SENTINEL from `SENTINEL_REPO` at `SENTINEL_COMMIT` (see `setup.sh`): commit `c56adad` of
> this repository. Its tree is identical to `tools/project-sentinel` at commit `2e59b5f` of the original portfolio
> repository, which gave build `2e59b5f-11` its name. The tag `installer-source-2e59b5f` keeps that commit
> reachable; do not delete it. `--source DIR` reads the same commit from a full local clone instead of fetching it.
> `--check`, `--plan` and `--help` fetch nothing.

## What it manages

| Component | Requirement | When missing | When present |
|---|---|---|---|
| Base tools | curl, git, openssl, ss, perl, CA certificates | apt install | reused |
| Docker Engine | daemon answers, API 1.45+ (Engine 26+), not a snap | Docker CE from download.docker.com | reused; stopped service is started; never upgraded |
| Compose v2 / Buildx | Compose 2.24+ | matching plugin package | reused |
| Wazuh manager | running container or active native service, 4.8+ (4.14.8 tested) | official wazuh-docker single-node v4.14.8, random passwords, demo users removed, 9200/55000 on 127.0.0.1 | reused read-only; never restarted, changed or upgraded |
| vm.max_map_count | 262144 (new Wazuh stack only) | set and persisted | reused |
| SENTINEL | 3 healthy containers (compose project `project-sentinel`) | built from commit c56adad + `payload/patches`, configured, started | reused; stopped containers started; unhealthy ones reported |
| TLS | matching, unexpired pair | local CA + ECDSA certificate | reused |
| Host nginx / reverse proxy | not required | nothing | detected, `nginx -t` checked, untouched |
| ThingsBoard / IoT Shield | not required | nothing | not inspected |

## Layout

```
setup.sh                 entry point: options, commands, order of steps
lib/common.sh            output, logging, prompts, helpers
lib/detect.sh            read-only inspection and the component inventory
lib/plan.sh              turns the inspection into an ordered plan
lib/docker.sh            base packages, Docker Engine and plugins
lib/wazuh.sh             vm.max_map_count, new Wazuh single-node deployment
lib/sentinel.sh          source, images, .env, TLS, compose file, start
lib/status.sh            health report
payload/                 build recipe: Dockerfiles, nginx.conf, health check,
                         backend lockfile, patches 0001-0004, compose template
tests/sandbox.sh         disposable Ubuntu 24.04 test servers (privileged, systemd, nested Docker)
tests/scenarios.sh       acceptance scenarios A (fresh), B (partial), C (installed), D (conflicts)
tests/e2e.sh             sign-in + injected Wazuh event -> visible in SENTINEL's API
```

## Safety rules the code follows

- `--check`, `--plan` and `--status` change nothing and write no files.
- Existing files are kept; a file that must be replaced is copied to
  `<file>.bak-<time>` first. Volumes are never deleted; there is no
  `compose down`.
- Secrets are generated with `/dev/urandom`, written 0600, and passed to
  programs on stdin or in the environment, never as arguments, so they stay
  out of the log (`/var/log/sentinel-setup/`, 0600).
- Under `pipefail`, never pipe into `grep -q` (SIGPIPE makes the pipeline
  fail); capture output first.

## Tests

```bash
sudo tests/scenarios.sh a c          # fresh server, then rerun on it
sudo tests/sandbox.sh destroy sbx-a
sudo tests/scenarios.sh b d b-install
sudo tests/sandbox.sh destroy sbx-b
```

Each sandbox is capped at 6 GB RAM and 4 CPUs, has no published ports, and
reports AppArmor as disabled so the nested Docker never loads profiles into the
shared kernel. Last run: 5 November 2026, 54 checks, 0 failures. The installer
has not been run on a production server yet.
