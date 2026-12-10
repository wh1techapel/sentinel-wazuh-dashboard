import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, GuideSummary, H2, H3, Status, Step, Steps } from "@/components/docs/primitives";
import { installerFacts } from "./installer";

const checkOutput = `SENTINEL setup 1.0.1  (build 2e59b5f-11, Wazuh tested: 4.14.8)

Host inspection (read-only)

  Component                      Need          Status        Details
  Operating system               required      available     Ubuntu 24.04.5 LTS (tested)
  CPU architecture               required      available     amd64 (tested)
  systemd                        required      available     running as init
  Administrative privileges      required      available     running as root
  System resources               required      available     12 CPU, 14.7 GiB RAM, 34.9 GiB free for Docker data
  Base tools                     required      missing       missing: curl git openssl ca-certificates (apt: ...)
  Docker Engine                  required      missing       not installed
  Docker Compose v2              required      missing       not installed
  Docker Buildx                  required      missing       not installed
  Wazuh manager                  required      missing       not found; will deploy official wazuh-docker single-node v4.14.8
  vm.max_map_count               required      available     1048576
  SENTINEL services              required      missing       not installed
  Dashboard port 8443/tcp        required      available     free
  Wazuh ports                    required      available     443, 1514, 1515, 514/udp free; 9200 and 55000 will bind to 127.0.0.1
  Docker network sentinel-net    required      missing       will create on 172.30.10.0/24
  TLS certificate                required      missing       will create a local CA and a server certificate
  Host reverse proxy             not-required  -             none; SENTINEL ships its own nginx (TLS) container
  Firewall                       optional      -             no host firewall changes are made
  ThingsBoard / IoT Shield       not-required  -             not used by SENTINEL; not inspected or changed`;

const conflictOutput = `Blocking problems (nothing will be changed until they are resolved)
  [error] Port 8443/tcp is already used by perl.
         Resolution: Stop that service, or choose another dashboard port with --port (e.g. --port 9443).
         The installer does not stop other services.`;

export default function SetupScript() {
  const f = installerFacts;
  return (
    <>
      <p>
        <code>setup.sh</code> installs SENTINEL next to a Wazuh manager. It looks at the host first, keeps every
        component that is already installed and healthy, installs only what is missing, and stops with an
        explanation when something is in the way. Nothing changes until you confirm the plan it shows.
      </p>

      <GuideSummary
        purpose="Install SENTINEL, and Docker or Wazuh if they are missing, with one guided command."
        prerequisites={[
          <>Ubuntu Server 24.04 (tested), 22.04 or Debian 12, with systemd and root access.</>,
          <>Internet access to github.com, Docker Hub and the npm registry during installation.</>,
          <>A running Wazuh manager, or the resources for a new one (4 CPU, 8 GB RAM, 50 GB disk).</>,
        ]}
        result={
          <>
            The dashboard on <code>https://&lt;host&gt;:8443</code>, three healthy containers, and a status report.
          </>
        }
      />

      <Callout tone="status" title={`Status: ${f.statusLabel}`}>
        {f.statusNote} The installer is in the <code>installer/</code> folder of the public repository.
      </Callout>

      <H2 id="setup-quick-start">Quick start</H2>
      <Steps>
        <Step title="Get the installer on the Wazuh manager host">
          <CodeBlock
            code={`git clone --depth 1 --filter=blob:none --sparse https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
cd sentinel-wazuh-dashboard
git sparse-checkout set installer
cd installer`}
          />
          <p>
            This downloads only the <code>installer/</code> folder; the installer fetches the SENTINEL source itself.
            Install <code>git</code> first if the host lacks it (<code>sudo apt install git</code>).
          </p>
        </Step>
        <Step title="Inspect the host (changes nothing)">
          <CodeBlock code="sudo ./setup.sh --check" />
          <p>
            Every component is listed as required, optional or not required, with its status: available,
            missing, incompatible, conflict, stopped, or not verified.
          </p>
        </Step>
        <Step title="Review the plan (changes nothing)">
          <CodeBlock code="sudo ./setup.sh --plan" />
        </Step>
        <Step title="Install">
          <p>Run it without arguments for a guided installation that asks a few questions, or apply the plan directly:</p>
          <CodeBlock code="sudo ./setup.sh" />
          <CodeBlock code={`sudo ./setup.sh --install --location "-7.4333,109.2333,Purwokerto,Indonesia"`} />
          <p>
            <code>--install</code> still asks for confirmation. Add <code>--yes</code> for unattended use; without a
            terminal and without <code>--yes</code>, it stops with exit code 3 and changes nothing.
          </p>
        </Step>
        <Step title="Check the result">
          <CodeBlock code="sudo ./setup.sh --status" />
          <p>
            Sign in as <code>admin</code>. The generated password is stored in a root-only file and never printed:
          </p>
          <CodeBlock code="sudo cat /opt/project-sentinel/secrets/admin-password" />
          <p>
            Then continue with <DocLink to="first-sign-in">First sign-in</DocLink>, including trusting the
            certificate.
          </p>
        </Step>
      </Steps>

      <H2 id="setup-commands">Commands</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Command</th>
              <th scope="col">What it does</th>
              <th scope="col">Changes the host</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>./setup.sh</code></td><td>Guided: asks for the port, offers to deploy Wazuh if none is found, shows the plan, asks to apply it, and asks for the map location.</td><td>After confirmation</td></tr>
            <tr><td><code>--check</code></td><td>Inspects the host and lists every component with its status.</td><td>No</td></tr>
            <tr><td><code>--plan</code></td><td>Inspects and lists the actions <code>--install</code> would take, or the blocking problems.</td><td>No</td></tr>
            <tr><td><code>--install</code></td><td>Runs the plan. Asks for confirmation unless <code>--yes</code> is given.</td><td>After confirmation</td></tr>
            <tr><td><code>--status</code></td><td>Health checks of an installed SENTINEL: containers, HTTPS, API, agent list, certificate, Wazuh source.</td><td>No</td></tr>
            <tr><td><code>--help</code></td><td>All commands and options.</td><td>No</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        All commands need root, including the read-only ones: reading Docker and Wazuh state requires it.
      </p>

      <H3 id="setup-options">Options</H3>
      <div className="docs-table-wrap docs-table-vars">
        <table>
          <thead>
            <tr>
              <th scope="col">Option</th>
              <th scope="col">Default</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            {f.options.map(([opt, def, meaning]) => (
              <tr key={opt}>
                <td><code>{opt}</code></td>
                <td>{def ? <code>{def}</code> : "—"}</td>
                <td>{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H3 id="setup-exit-codes">Exit codes</H3>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Code</th><th scope="col">Meaning</th></tr>
          </thead>
          <tbody>
            <tr><td><code>0</code></td><td>Success, or nothing to do.</td></tr>
            <tr><td><code>1</code></td><td>An installation step or a health check failed. The log names the step.</td></tr>
            <tr><td><code>2</code></td><td>Blocked by a conflict. Nothing was changed.</td></tr>
            <tr><td><code>3</code></td><td>Cancelled, or no terminal to confirm on and no <code>--yes</code>.</td></tr>
            <tr><td><code>64</code></td><td>Invalid command-line usage.</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="setup-inspection">What it inspects</H2>
      <p>
        A component counts as available only when it works, not when its program exists. Docker must answer{" "}
        <code>docker info</code>, a Wazuh container must not be unhealthy, and an existing certificate must match its
        key and be unexpired.
      </p>
      <CodeBlock kind="output" title="sudo ./setup.sh --check on a fresh Ubuntu 24.04 server" code={checkOutput} />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Need</th>
              <th scope="col">How it is checked</th>
              <th scope="col">If missing</th>
            </tr>
          </thead>
          <tbody>
            {f.inventory.map(([name, need, check, missing]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{need}</td>
                <td>{check}</td>
                <td>{missing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2 id="setup-order">Installation order</H2>
      <p>The plan always runs in this order, and every step skips itself when its result already exists:</p>
      <ol>
        <li>Base packages from apt, as needed: <code>curl</code>, <code>git</code>, <code>openssl</code>, <code>ca-certificates</code>, <code>iproute2</code>, <code>perl-base</code>.</li>
        <li>
          Docker Engine, Compose and Buildx from Docker&apos;s apt repository, following Docker&apos;s Ubuntu and
          Debian guide. An installed Docker is never replaced; a stopped <code>docker.service</code> is started.
        </li>
        <li>The host is inspected again, now with every tool in place. New problems stop the run here.</li>
        <li>Wazuh, only when no manager exists (see below).</li>
        <li>
          SENTINEL: the <code>sentinel-cfg</code> group, <code>/opt/project-sentinel</code>, source at commit{" "}
          <code>{f.commit}</code> plus {f.patches} patches, the two images, <code>.env</code>, TLS certificate,{" "}
          <code>docker-compose.yml</code>, then <code>docker compose up -d</code>.
        </li>
        <li>Health checks and the final status report.</li>
      </ol>

      <H2 id="setup-wazuh">Wazuh</H2>
      <H3 id="setup-wazuh-existing">An existing manager is reused, never changed</H3>
      <p>
        With a Wazuh manager in Docker, SENTINEL mounts the manager&apos;s logs and configuration volumes read-only
        and sees only <code>alerts/</code> and <code>client.keys</code>. With a native (package) manager, it
        bind-mounts <code>/var/ossec/logs/alerts</code> and <code>/var/ossec/etc</code> read-only. The installer does
        not restart, reconfigure or upgrade Wazuh. Versions other than {f.wazuhTested} produce a warning, not an
        upgrade.
      </p>
      <p>The installer stops instead of guessing when:</p>
      <ul>
        <li>several manager containers run (choose one with <code>--wazuh-container</code>),</li>
        <li>a manager exists but is stopped or unhealthy (start or repair it first),</li>
        <li>the manager keeps its logs inside the container instead of a volume.</li>
      </ul>

      <H3 id="setup-wazuh-deploy">When no manager exists</H3>
      <p>
        With <code>--wazuh auto</code> (default) or <code>deploy</code>, it deploys the official single-node stack
        from <code>wazuh/wazuh-docker</code> at tag <code>v{f.wazuhTested}</code>, the version SENTINEL is tested
        with, following the{" "}
        <a href="https://documentation.wazuh.com/current/deployment-options/docker/wazuh-container.html">
          Wazuh Docker documentation
        </a>
        . It differs from the upstream files in four deliberate ways:
      </p>
      <ul>
        <li>
          The documented default passwords of <code>admin</code>, <code>kibanaserver</code> and{" "}
          <code>wazuh-wui</code> are replaced with random ones before the first start, hashed with the
          indexer&apos;s own <code>hash.sh</code>.
        </li>
        <li>The demo accounts with published passwords (<code>kibanaro</code>, <code>logstash</code>, <code>readall</code>, <code>snapshotrestore</code>) are removed.</li>
        <li>The indexer (9200) and Wazuh API (55000) ports listen on 127.0.0.1 only.</li>
        <li><code>vm.max_map_count=262144</code> is set, persistently, if it is lower.</li>
      </ul>
      <p>
        The new passwords are written to <code>/opt/wazuh-docker/single-node/.credentials</code> (root, 0600). The
        Wazuh dashboard is then on <code>https://&lt;host&gt;/</code>. Vulnerability detection stays on, as upstream,
        unless you pass <code>--no-vulnerability-detection</code>; its feed needs about 10 GB of disk.
      </p>
      <Callout tone="note">
        Use <code>--wazuh none</code> if Wazuh must be installed by other means. The installer then stops when no
        manager is running, and installs nothing.
      </Callout>

      <H2 id="setup-files">Files it creates</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Path</th><th scope="col">Owner and mode</th><th scope="col">Content</th></tr>
          </thead>
          <tbody>
            {f.files.map(([path, mode, content]) => (
              <tr key={path}>
                <td><code>{path}</code></td>
                <td><code>{mode}</code></td>
                <td>{content}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Existing files are kept. When the installer must replace one (for example a certificate given with{" "}
        <code>--cert</code>), it first copies it to <code>&lt;file&gt;.bak-&lt;time&gt;</code>. It never deletes
        volumes, never runs <code>docker compose down</code>, and never prints a password or key; secrets go to
        commands on standard input or in the environment, so they do not appear in the log.
      </p>

      <H2 id="setup-tls">TLS certificate</H2>
      <p>
        Without <code>--cert</code> and <code>--key</code>, the installer creates a local certificate authority and
        a server certificate (ECDSA P-256, valid 825 days) for the host name, its IPv4 addresses,{" "}
        <code>localhost</code>, and any <code>--hostnames</code>. The same names become the allowed browser origins
        (<code>CORS_ORIGINS</code>). Import <code>/opt/project-sentinel/certs/sentinel-ca.pem</code> into your
        browser or operating system once to trust it.
      </p>

      <H2 id="setup-conflicts">Conflicts and how they are reported</H2>
      <p>
        When something stands in the way, <code>--plan</code> and <code>--install</code> stop with exit code 2,
        change nothing, and print the problem with a proposed resolution:
      </p>
      <CodeBlock kind="output" title="sudo ./setup.sh --plan with another program on port 8443" code={conflictOutput} />
      <p>Conflicts it detects include:</p>
      <ul>
        {f.conflicts.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <H2 id="setup-rerun">Running it again</H2>
      <p>
        Rerunning is safe. On a host where SENTINEL already runs and is healthy, the plan says{" "}
        <q>Nothing to install</q>, and <code>--install</code> leaves containers, configuration and volumes as they
        are. Options such as <code>--port</code> do not alter an existing installation: edit{" "}
        <code>/opt/project-sentinel/.env</code> or <code>docker-compose.yml</code> by hand, then run{" "}
        <code>sudo docker compose up -d</code> in that directory. Stopped SENTINEL containers are started again;
        unhealthy ones are reported, not restarted.
      </p>
      <p>
        If a run stops halfway, fix the cause and run the same command again: completed steps are skipped.
      </p>

      <H2 id="setup-troubleshooting">Troubleshooting</H2>
      <ul>
        <li>
          Every <code>--install</code> run that changes something writes a log to{" "}
          <code>/var/log/sentinel-setup/</code> (root, 0600). On failure the last lines are shown with the log path.{" "}
          <code>--check</code>, <code>--plan</code> and <code>--status</code> write nothing.
        </li>
        <li>
          <q>Docker Engine … is too old</q>: SENTINEL mounts a sub-directory of a Docker volume, which needs Docker
          Engine 26 or newer. Upgrade Docker yourself; the installer does not upgrade a working Docker.
        </li>
        <li>
          <q>Docker is installed as a snap</q>: install Docker Engine from Docker&apos;s apt repository instead.
        </li>
        <li>
          Sign-in fails from a new address: add it with <code>--hostnames</code> on a new install, or append{" "}
          <code>https://&lt;address&gt;:&lt;port&gt;</code> to <code>CORS_ORIGINS</code> in <code>.env</code> and
          recreate the containers.
        </li>
        <li>
          More symptoms and fixes are in <DocLink to="troubleshooting">Troubleshooting</DocLink>.
        </li>
      </ul>

      <H2 id="setup-tests">How it was tested</H2>
      <p>{f.testIntro}</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Scenario</th><th scope="col">Starting point</th><th scope="col">Verified</th><th scope="col">Result</th></tr>
          </thead>
          <tbody>
            {f.tests.map(([name, start, verified, result]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{start}</td>
                <td>{verified}</td>
                <td>{result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">{f.testSummary}</p>
      <Callout tone="warning" title="Not yet run on a production server">
        {f.limits}
      </Callout>
      <p className="text-sm">
        Release status: <Status status={f.status} />
      </p>
    </>
  );
}
