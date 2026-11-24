import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, H2, H3 } from "@/components/docs/primitives";

const alertExample = `{
  "id": "1793667602.100241",
  "timestamp": "2026-11-03T02:59:02.831+0000",
  "rule_id": "31106",
  "rule_description": "A web attack returned code 200 (success).",
  "rule_level": 12,
  "source_ip": "192.0.2.201",
  "has_source_ip": true,
  "has_external_ip": true,
  "source_country": "United States",
  "source_city": "Ashburn",
  "source_lat": 39.0438,
  "source_lon": -77.4874,
  "geo_resolved": true,
  "destination_ip": "192.168.50.11",
  "destination_country": "Indonesia",
  "destination_city": "Purwokerto",
  "destination_lat": -7.4333,
  "destination_lon": 109.2333,
  "service": "OTHER",
  "port": 0,
  "mitre_technique": ["Exploit Public-Facing Application"],
  "mitre_id": ["T1190"],
  "mitre_tactic": ["Initial Access"],
  "agent_id": "001",
  "agent_name": "web-01",
  "agent_ip": "192.168.50.11",
  "full_log": "192.0.2.201 - - [...] \\"GET /search.php?q=... HTTP/1.1\\" 200 153 ..."
}`;

const metaExample = `"meta": {
  "window_hours": 24,
  "limit": 500,
  "agent": "all",
  "read": { "bytesScanned": 168891, "linesScanned": 262, "stoppedBecause": "start-of-file", "readMs": 1.7 },
  "geo": { "requested": 1, "unique": 1, "cacheHits": 0, "lookedUp": 1, "batchesSent": 0 },
  "coverage": { "complete": true, "from": "2026-11-04T12:00:00.000Z" },
  "rolled_up": 0,
  "rollups": [],
  "total_ms": 47.9,
  "cached": false
}`;

export default function Api() {
  return (
    <>
      <p>
        The dashboard talks to the backend through a small JSON API under <code>/api</code>. It is documented here
        for troubleshooting and scripting. It is an internal interface and may change between builds.
      </p>
      <Callout tone="note">
        In the container deployment the API is reached through the dashboard&apos;s address, for example{" "}
        <code>https://&lt;host&gt;:8443/api/…</code>. When running from source it is{" "}
        <code>http://&lt;host&gt;:3001/api/…</code>. Examples below use <code>$SENTINEL</code> for that base URL.
      </Callout>

      <H2 id="endpoints">Endpoints</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Method and path</th>
              <th scope="col">Token</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>GET /api/health</code></td><td>No</td><td>Liveness: <code>status</code>, <code>uptime_s</code>, <code>ts</code></td></tr>
            <tr><td><code>POST /api/auth/login</code></td><td>No</td><td>Sign in; returns a token valid for one hour</td></tr>
            <tr><td><code>GET /api/auth/verify</code></td><td>Yes</td><td>Check a token; returns the user</td></tr>
            <tr><td><code>POST /api/auth/logout</code></td><td>Yes</td><td>Logs the sign-out; the token stays valid until it expires</td></tr>
            <tr><td><code>GET /api/alerts</code></td><td>Yes</td><td>Normalized alerts from <code>alerts.json</code></td></tr>
            <tr><td><code>GET /api/alerts/demo</code></td><td>Yes</td><td>The 12 fixed demo alerts</td></tr>
            <tr><td><code>GET /api/agents</code></td><td>Yes</td><td>Manager and enrolled agents</td></tr>
            <tr><td><code>GET /api/test</code></td><td>Yes</td><td>Backend check with GeoIP cache counters</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="authentication">Authentication</H2>
      <p>Request a token, then send it as a bearer token:</p>
      <CodeBlock
        code={`curl -s -X POST "$SENTINEL/api/auth/login" \\
  -H 'Content-Type: application/json' \\
  -d '{"username":"admin","password":"<password>"}'`}
      />
      <CodeBlock
        kind="output"
        code={`{"token":"<token>","expiresIn":3600,"user":{"username":"admin","role":"admin"}}`}
      />
      <p>
        Avoid putting a real password in your shell history; read it from a file or a prompt instead. Errors:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Body</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>400</td><td><code>Invalid credentials</code></td><td>Missing or non-string fields</td></tr>
            <tr><td>401</td><td><code>Invalid credentials</code></td><td>Wrong user name or password</td></tr>
            <tr><td>401</td><td><code>Authentication required</code></td><td>No token on a protected endpoint</td></tr>
            <tr><td>403</td><td><code>Invalid or expired token</code></td><td>Token expired or signed with another secret</td></tr>
            <tr><td>429</td><td>Indonesian message</td><td>Rate limit (5 failures in 15 minutes) or lockout (10 failures, 1 hour)</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="alerts">GET /api/alerts</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Default</th>
              <th scope="col">Range</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>hours</code></td><td>24</td><td>1–168</td><td>Time window</td></tr>
            <tr><td><code>limit</code></td><td>500</td><td>1–5000</td><td>Maximum alerts after filtering</td></tr>
            <tr><td><code>agent</code></td><td><code>all</code></td><td><code>all</code> or 1–5 digits</td><td>Agent ID, for example <code>001</code>; anything else is treated as <code>all</code></td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock code={`curl -s "$SENTINEL/api/alerts?hours=6&limit=1000&agent=001" -H "Authorization: Bearer $TOKEN"`} />
      <p>
        The response has <code>success</code>, <code>count</code>, <code>alerts</code> (newest first), and{" "}
        <code>meta</code>. One alert:
      </p>
      <CodeBlock kind="output" title="Alert object" code={alertExample} />
      <H3 id="alert-fields">Fields that need explanation</H3>
      <ul>
        <li><code>has_source_ip</code>: <code>false</code> for host events; <code>source_ip</code> then holds the agent or server address.</li>
        <li><code>has_external_ip</code>: <code>true</code> for public addresses and for addresses with a location override.</li>
        <li><code>geo_resolved</code>: <code>false</code> when no location could be found; <code>source_lat</code> and <code>source_lon</code> are then <code>null</code>.</li>
        <li><code>service</code> and <code>port</code>: guessed from the rule description, see <DocLink to="how-it-works" hash="normalize">Normalize</DocLink>.</li>
        <li><code>mitre_id</code> and <code>mitre_technique</code>: parallel lists, copied from the Wazuh rule.</li>
      </ul>
      <H3 id="alerts-meta">The meta block</H3>
      <CodeBlock kind="output" code={metaExample} />
      <p>
        <code>read.stoppedBecause</code> explains why reading ended. <code>cached: true</code> means the response was
        replayed from memory; the timings then describe the original build.
      </p>

      <H2 id="agents">GET /api/agents</H2>
      <CodeBlock kind="output" code={`{"agents":[{"id":"000","name":"demo-manager","ip":"127.0.0.1","local":true},{"id":"001","name":"web-01","ip":"192.168.50.11","local":false}]}`} />
      <p>Agent <code>000</code> is the manager, named after the backend&apos;s host. An <code>ip</code> of <code>any</code> means the agent registered without a fixed address.</p>

      <H2 id="health">GET /api/health</H2>
      <p>Public and never cached, for monitoring and load balancers.</p>
      <CodeBlock code={`curl -s "$SENTINEL/api/health"`} />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":4180,"ts":1793688008547}`} />
    </>
  );
}
