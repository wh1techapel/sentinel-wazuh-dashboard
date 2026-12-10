import { installerBuild, type InstallerFacts } from "../installer";

/** English wording of the setup.sh facts; the numbers come from ../installer.ts. */
export const installerFacts: InstallerFacts = {
  ...installerBuild,
  statusLabel: "Lab-tested",
  statusNote:
    "Validated end to end in disposable test servers (Ubuntu 24.04) for a fresh host, a partly prepared host, a rerun on an installed host, and conflicting configurations. It has not been run on a production server yet.",

  options: [
    ["-y, --yes", "", "Answer yes to the confirmation, for unattended use."],
    ["--port N", "8443", "HTTPS port of the dashboard."],
    ["--install-dir DIR", "/opt/project-sentinel", "Where SENTINEL's files live."],
    ["--location LAT,LON,CITY,COUNTRY", "", "Server position for the threat map. Empty keeps the application default."],
    ["--hostnames LIST", "", "Extra names or IPs for the certificate and allowed origins, comma-separated. The host name and IPv4 addresses are added automatically."],
    ["--cert FILE --key FILE", "", "Use your own PEM certificate and key instead of a local CA."],
    ["--admin-user NAME", "admin", "Dashboard user name."],
    ["--subnet CIDR", "first free 172.30.x.0/24", "Private /24 network for the SENTINEL containers."],
    ["--source DIR", "", "Read the pinned source commit from a full local clone of the SENTINEL repository instead of fetching it."],
    ["--wazuh auto|deploy|none", "auto", "auto and deploy: use the running manager, or deploy one if none exists. none: never deploy."],
    ["--wazuh-container NAME", "", "The manager container to use when several run."],
    ["--wazuh-dir DIR", "/opt/wazuh-docker", "Where a new Wazuh stack is deployed."],
    ["--wazuh-version V", "4.14.8", "Version of a new Wazuh stack. 4.14.8 is the tested one."],
    ["--no-vulnerability-detection", "", "New Wazuh stack only: turn off vulnerability detection and its ~10 GB feed."],
    ["--no-color", "", "Plain output."],
    ["--log-file FILE", "/var/log/sentinel-setup/setup-<time>.log", "Install log."],
  ] as const,

  inventory: [
    ["Operating system", "Required", "/etc/os-release: Ubuntu 24.04 tested; 22.04 and Debian 12 accepted as untested", "Stops"],
    ["CPU architecture", "Required", "amd64 tested; arm64 accepted as untested", "Stops"],
    ["systemd, root", "Required", "systemd is init; the script runs as root", "Stops"],
    ["Memory and disk", "Required", "2 GB RAM and 5 GB for Docker data; with a new Wazuh stack 4 CPU, 8 GB RAM, 20 GB (50 GB recommended)", "Stops below the minimum, warns below the recommendation"],
    ["Base tools", "Required", "curl, git, openssl, ss, perl, CA certificates", "Installs with apt"],
    ["Docker Engine", "Required", "Daemon answers docker info; API 1.45 (Engine 26) or newer; not a snap", "Installs Docker CE; starts a stopped service; never upgrades"],
    ["Docker Compose v2, Buildx", "Required", "docker compose version 2.24 or newer; docker buildx version", "Installs the plugin package that matches your Docker"],
    ["Wazuh manager", "Required", "A running wazuh-manager container (health, volumes) or an active native service; version", "Deploys the official single-node stack, or stops with --wazuh none"],
    ["vm.max_map_count", "Required for a new Wazuh stack", "262144 or more", "Sets it, persistently"],
    ["Ports", "Required", "Dashboard port free or used by SENTINEL; 443, 1514, 1515, 514/udp, 9200, 55000 free for a new Wazuh stack; owner named", "Stops"],
    ["Docker network", "Required", "No foreign network named sentinel-net; a free /24", "Creates it with the containers"],
    ["TLS certificate", "Required", "Existing pair matches and is unexpired", "Creates a local CA and certificate"],
    ["SENTINEL services", "Required", "Compose project project-sentinel: three containers healthy", "Builds and starts; starts stopped ones; reports unhealthy ones"],
    ["Host nginx or other reverse proxy", "Not required", "Detected, nginx -t run, reported", "Nothing: SENTINEL serves HTTPS from its own nginx container"],
    ["Firewall", "Optional", "ufw status", "Nothing: a note on restricting the port"],
    ["ThingsBoard and other IoT Shield services", "Not required", "Not inspected", "Nothing"],
  ] as const,

  files: [
    ["/opt/project-sentinel/.env", "root:root 0600", "Build version, port, network, admin user and bcrypt hash, JWT secret, allowed origins, map location"],
    ["/opt/project-sentinel/secrets/admin-password", "root:root 0600", "The generated dashboard password"],
    ["/opt/project-sentinel/secrets/ca/", "root:root 0700", "Private key of the local CA"],
    ["/opt/project-sentinel/certs/", "root:sentinel-cfg, files 0440", "Server certificate and key; sentinel-ca.pem (public, 0444) to import in browsers"],
    ["/opt/project-sentinel/docker-compose.yml", "root:root 0640", "The three services, generated for your Wazuh setup"],
    ["/opt/project-sentinel/{docker,lockfiles,patches,src,build}", "root:root", "Build recipe, pinned source, generated build context"],
    ["/var/lib/project-sentinel/agents/", "nobody 0755", "Agent list without keys, written every 60 s"],
    ["/opt/wazuh-docker/", "root:root 0750", "Only for a new Wazuh stack: the official checkout; .credentials and docker-compose.yml are 0600"],
    ["/var/log/sentinel-setup/", "root:root 0700", "One log per --install run (0600)"],
  ] as const,

  conflicts: [
    "the dashboard port is used by another program (named in the message); use --port or free it",
    "ports needed by a new Wazuh stack are in use",
    "a Docker network called sentinel-net that SENTINEL does not manage",
    "Docker installed as a snap, older than Engine 26, or present but not answering",
    "packages that conflict with Docker Engine (docker.io, podman-docker, containerd, runc) when Docker is not usable",
    "a Wazuh manager that is stopped, unhealthy, duplicated, or older than 4.8",
    "an existing SENTINEL certificate that does not match its key or has expired",
  ],

  testIntro:
    "Each scenario ran in a disposable Ubuntu 24.04 test server: a privileged container with systemd and its own Docker daemon, no published ports, and memory limits. Everything was downloaded for real (Docker packages, Wazuh images, SENTINEL source and npm packages). The test scripts ship with the installer (tests/scenarios.sh, tests/e2e.sh).",
  tests: [
    [
      "A · Fresh server",
      "Ubuntu 24.04 with systemd only: no Docker, Wazuh, git, curl or openssl",
      "--check and --plan change nothing; --install without --yes and without a terminal refuses (exit 3); --install --yes installs the base packages, Docker CE 29.9 with Compose 5.7, Wazuh 4.14.8 and SENTINEL in under 4 minutes; the documented Wazuh passwords and a demo account are rejected, the generated ones work; 9200 and 55000 listen on 127.0.0.1 only; a test event reaches SENTINEL's API in about 6 s; secret files are root-only and absent from the log",
      "Passed",
    ],
    [
      "B · Partly prepared server",
      "Docker from Ubuntu's archive (docker.io 29.1, Compose 2.40) and a native wazuh-manager 4.14.8",
      "The plan reuses both; installing changes no package and does not restart Wazuh; docker-ce is not installed over docker.io; the native alert flow works; a second run changes nothing",
      "Passed",
    ],
    [
      "C · Existing SENTINEL",
      "Scenario A's server, SENTINEL running",
      "--plan reports nothing to install; --install --yes, also with --port 9443, leaves container ids, start times, restart counts, configuration files and volumes unchanged; the alert flow still works",
      "Passed",
    ],
    [
      "D · Conflicts",
      "Scenario B's server before installation",
      "Another program on port 8443, a foreign Docker network named sentinel-net, and a stopped wazuh-manager each stop the run with exit 2, a resolution and no changes; --port 9443 clears the port conflict; a stopped docker.service is started, not reinstalled",
      "Passed",
    ],
  ] as (readonly [string, string, string, string])[],
  testSummary: "54 automated checks, 0 failures, run on 5 November 2026 with setup.sh 1.0.0.",
  limits:
    "Every result above comes from disposable test servers. The installer has not been run against the laboratory's production server, and has not been tested on Ubuntu 22.04, Debian or arm64.",
};
