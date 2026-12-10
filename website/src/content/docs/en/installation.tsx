import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, GuideSummary, H2, H3, Status, Step, Steps } from "@/components/docs/primitives";
import { documentedBuild } from "@/content/docs/nav";

const composeExcerpt = `services:
  sentinel-backend:
    image: project-sentinel-backend:\${SENTINEL_VERSION}
    hostname: <manager-hostname>        # shown as agent 000 in the source list
    read_only: true
    cap_drop: [ALL]
    security_opt: [no-new-privileges:true]
    environment:
      PORT: "3001"
      TRUST_PROXY: "loopback, <proxy-subnet>"
      CORS_ORIGINS: \${CORS_ORIGINS}
      JWT_SECRET: \${JWT_SECRET}
      ADMIN_USERNAME: \${ADMIN_USERNAME}
      ADMIN_PASSWORD_HASH: \${ADMIN_PASSWORD_HASH}
      ALERTS_JSON_PATH: /var/ossec/logs/alerts/alerts.json
      CLIENT_KEYS_PATH: /agents/agents.list
      SERVER_LAT: \${SERVER_LAT}
      SERVER_LON: \${SERVER_LON}
      SERVER_CITY: \${SERVER_CITY}
      SERVER_COUNTRY: \${SERVER_COUNTRY}
    group_add: ["999"]                  # the wazuh group inside the manager image
    volumes:
      - type: volume
        source: wazuh_logs              # the Wazuh manager's logs volume
        target: /var/ossec/logs/alerts
        read_only: true
        volume: { subpath: alerts, nocopy: true }
      - geoip-cache:/app/.cache
      - ./config:/config:ro              # optional known-locations.json
      - /var/lib/project-sentinel/agents:/agents:ro

  sentinel-frontend:
    image: project-sentinel-frontend:\${SENTINEL_VERSION}
    read_only: true
    cap_drop: [ALL]
    ports: ["8443:8443"]               # HTTPS; /api is proxied to the backend
    volumes:
      - ./certs/sentinel.pem:/etc/nginx/certs/sentinel.pem:ro
      - ./certs/sentinel-key.pem:/etc/nginx/certs/sentinel-key.pem:ro`;

export default function Installation() {
  return (
    <>
      <p>
        Three deployment methods exist. For a permanent installation, start with the{" "}
        <DocLink to="setup-script">setup.sh installer</DocLink>: it performs the container deployment described
        below and checks the host first.
      </p>

      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Method</th>
              <th scope="col">Use it for</th>
              <th scope="col">Interface you get</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><a href="#from-source">Run from source</a></td>
              <td>Evaluation and development</td>
              <td>The newest code on <code>main</code> (lab build 2e59b5f-13 and the SENTINEL for School edition)</td>
              <td><Status status="available" /></td>
            </tr>
            <tr>
              <td><a href="#container-deployment">Container deployment</a></td>
              <td>A permanent installation next to Wazuh</td>
              <td>The build documented on these pages</td>
              <td><Status status="labTested" /></td>
            </tr>
            <tr>
              <td><DocLink to="setup-script"><code>setup.sh</code> installer</DocLink></td>
              <td>A guided container deployment, with Docker and Wazuh installed if missing</td>
              <td>The build documented on these pages</td>
              <td><Status status="labTested" /></td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="from-source">Run from source</H2>
      <GuideSummary
        purpose="Start the backend and the dashboard development server directly from the public repository."
        prerequisites={[
          <>Node.js 18 or later, npm, and Git on the Wazuh manager host.</>,
          <>An account that can read <code>alerts.json</code>, or a copy of an alerts file to test with.</>,
        ]}
        result={
          <>
            The dashboard on <code>http://&lt;host&gt;:3000</code>, talking to the backend on port 3001. Both are
            development servers over plain HTTP.
          </>
        }
      />
      <Callout tone="status" title="This gives the newest code">
        The <code>main</code> branch carries the code the laboratory runs now (build <code>2e59b5f-13</code>) and
        the SENTINEL for School edition. It can differ in places from these pages, which describe build{" "}
        <code>2e59b5f-11</code>, the build the installer produces.
      </Callout>

      <Steps>
        <Step title="Get the code and install dependencies">
          <CodeBlock
            code={`git clone https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
cd sentinel-wazuh-dashboard
npm install --prefix backend
npm install --prefix frontend`}
          />
        </Step>
        <Step title="Create the backend configuration">
          <CodeBlock code="cp backend/.env.example backend/.env" />
          <p>Generate the password hash. The script asks for a password of at least 12 characters and prints a bcrypt hash:</p>
          <CodeBlock code="npm run hash --prefix backend" />
          <p>Generate a token-signing secret:</p>
          <CodeBlock code="openssl rand -base64 48" />
          <p>
            Edit <code>backend/.env</code> and set at least <code>ADMIN_USERNAME</code>,{" "}
            <code>ADMIN_PASSWORD_HASH</code>, <code>JWT_SECRET</code>, <code>ALERTS_JSON_PATH</code>, and the four{" "}
            <code>SERVER_*</code> values. Every variable is described in the{" "}
            <DocLink to="configuration">Configuration reference</DocLink>.
          </p>
        </Step>
        <Step title="Allow the backend to read alerts">
          <p>
            On a package-based Wazuh install, add the account that will run the backend to the{" "}
            <code>wazuh</code> group, then sign out and in again so the new group applies:
          </p>
          <CodeBlock code={`sudo usermod -aG wazuh "$USER"`} />
          <p>
            To evaluate without a Wazuh manager, point <code>ALERTS_JSON_PATH</code> at a copy of an alerts file
            instead, or use the built-in demo data.
          </p>
        </Step>
        <Step title="Start the backend">
          <CodeBlock code="npm start --prefix backend" />
          <CodeBlock
            kind="output"
            code={`Server IP: <host address>
CORS allowlist: (CORS_ORIGINS unset) loopback + private LAN ranges only
Backend running on http://0.0.0.0:3001`}
          />
          <p>
            The process stops at once with <code>FATAL: JWT_SECRET dan ADMIN_PASSWORD_HASH harus di-set di .env</code>{" "}
            if either value is missing.
          </p>
        </Step>
        <Step title="Start the dashboard in a second terminal">
          <CodeBlock code="npm start --prefix frontend" />
          <p>
            The development server listens on port 3000. The dashboard calls the backend at{" "}
            <code>http://&lt;same host&gt;:3001</code>, so port 3001 must be reachable from your browser too.
          </p>
        </Step>
      </Steps>

      <H3 id="from-source-verify">Verify</H3>
      <CodeBlock code="curl http://localhost:3001/api/health" />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":12,"ts":1793688008547}`} />
      <p>
        Then open <code>http://&lt;host&gt;:3000</code> and continue with{" "}
        <DocLink to="first-sign-in">First sign-in</DocLink>.
      </p>
      <Callout tone="warning">
        Development servers are not meant to stay running. They use plain HTTP, and the sign-in token travels
        unencrypted. For a permanent setup, put both behind a reverse proxy with TLS, or use the container
        deployment.
      </Callout>

      <H2 id="container-deployment">Container deployment (lab reference)</H2>
      <p>
        This is how SENTINEL runs in the IoT Shield laboratory, next to Wazuh 4.14.8 in Docker. It is documented
        so you can understand and reproduce the design. The build files are in the public repository under{" "}
        <code>installer/payload</code>, and the <DocLink to="setup-script">setup.sh installer</DocLink> performs
        this deployment for you.
      </p>

      <H3 id="container-layout">Layout</H3>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Service</th>
              <th scope="col">Image</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>sentinel-frontend</code></td>
              <td>nginx (unprivileged) with the built dashboard</td>
              <td>HTTPS on 8443, serves the app, proxies <code>/api</code> to the backend</td>
            </tr>
            <tr>
              <td><code>sentinel-backend</code></td>
              <td>Node.js with the backend</td>
              <td>Reads alerts from the Wazuh logs volume, read-only; not published on the host</td>
            </tr>
            <tr>
              <td><code>sentinel-agents-sync</code></td>
              <td>BusyBox, no network</td>
              <td>
                Every 60 seconds writes <code>id name ip</code> from <code>client.keys</code> to a file the
                backend reads. Keys are not copied.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        All three run with a read-only root filesystem, every Linux capability dropped, and{" "}
        <code>no-new-privileges</code>. None of them mounts the Docker socket.
      </p>

      <H3 id="container-changes">Differences from the source commit</H3>
      <p>
        The lab build applies four patches to commit <code>{documentedBuild.upstreamCommit}</code>, the source the
        installer builds from. The first two are small and backward-compatible; the last two add the interface and the
        alert fields that these docs describe.
      </p>
      <ul>
        <li>
          <code>REACT_APP_API_BASE</code>: built empty, so the dashboard calls <code>/api</code> on its own origin
          through nginx instead of <code>http://&lt;host&gt;:3001</code>. Without it, a dashboard served over HTTPS
          cannot reach the API.
        </li>
        <li>
          <code>TRUST_PROXY</code>: lets the backend trust <code>X-Forwarded-For</code> from the proxy&apos;s
          network, so sign-in rate limits apply per client instead of to the proxy.
        </li>
        <li>
          Interface: a sidebar with separate pages for the overview, alerts, attackers, MITRE ATT&amp;CK, agents,
          reports, and settings. See <DocLink to="interface">Navigating the dashboard</DocLink>.
        </li>
        <li>
          Alert data: ATT&amp;CK technique IDs and tactics on each alert, a <code>has_source_ip</code> flag for host
          events that carry no source address, private IPv6 ranges and 100.64.0.0/10 counted as internal, and a
          fix so a 7-day report is never answered with the 24-hour map&apos;s data. See{" "}
          <DocLink to="api">API reference</DocLink>.
        </li>
      </ul>

      <H3 id="container-compose">Runtime configuration</H3>
      <p>The relevant part of the lab&apos;s Compose file, with site-specific values replaced by placeholders:</p>
      <CodeBlock kind="file" title="docker-compose.yml (excerpt)" code={composeExcerpt} />
      <p>
        Secrets come from a <code>.env</code> file next to it, readable by root only. In that file, quote the
        bcrypt hash in single quotes; it contains <code>$</code> characters that Compose would otherwise try to
        expand.
      </p>

      <H3 id="container-verify">Verify</H3>
      <CodeBlock code="sudo docker compose ps" />
      <p>
        All three services should report <code>(healthy)</code>. The backend&apos;s health check passes only when
        it can sign a token, read <code>alerts.json</code>, and answer <code>/api/alerts</code>. Then check the
        path through the proxy:
      </p>
      <CodeBlock code="curl -k https://localhost:8443/api/health" />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":4180,"ts":1793688008547}`} />
      <p>
        <code>-k</code> skips certificate verification for this local test. Browsers should trust the certificate
        properly; see <DocLink to="first-sign-in" hash="certificate">First sign-in</DocLink>.
      </p>

      <H2 id="installer">Installer script</H2>
      <p>
        <code>setup.sh</code> produces exactly this container layout: it builds the same images, writes a Compose
        file like the excerpt above for your Wazuh setup, and generates the secrets and certificate. See{" "}
        <DocLink to="setup-script">Install with setup.sh</DocLink>.
      </p>
    </>
  );
}
