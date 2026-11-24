import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

const flow = [
  { tag: "Wazuh", title: "Agents and syslog", body: "Events from monitored systems reach the manager." },
  { tag: "Wazuh", title: "Manager", body: "Decoders and rules produce alerts, one JSON line each, in alerts.json." },
  { tag: "SENTINEL", title: "Backend", body: "Reads the newest lines, filters, locates IPs, caches, serves /api." },
  { tag: "SENTINEL", title: "Dashboard", body: "Polls the API, aggregates in the browser, renders every page." },
];

export default function HowItWorks() {
  return (
    <>
      <p>
        SENTINEL has no database and no agent of its own. Every number on the dashboard is computed from the
        Wazuh <code>alerts.json</code> file at the moment the browser asks for it. This page follows an alert
        through that path and lists the rules that decide what you see.
      </p>

      <H2 id="data-flow">Data flow</H2>
      <ol className="docs-flow not-prose" aria-label="Data flow from Wazuh to the SENTINEL dashboard">
        {flow.map((step, i) => (
          <li key={step.title} data-owner={step.tag === "Wazuh" ? "wazuh" : "sentinel"}>
            <span className="docs-flow-tag">
              {i + 1}. {step.tag}
            </span>
            <span className="docs-flow-title">{step.title}</span>
            <span className="docs-flow-body">{step.body}</span>
          </li>
        ))}
      </ol>
      <p>
        SENTINEL does not query the Wazuh indexer or the Wazuh API, and it does not need Filebeat. The{" "}
        <code>WAZUH_API_*</code> variables in the backend&apos;s example configuration are placeholders and are
        not read.
      </p>

      <H2 id="components">Components</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Role</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Backend (Node.js, Express)</td>
              <td>
                Reads <code>alerts.json</code>, applies the noise filter, resolves locations, signs users in, and
                serves the JSON API on port 3001.
              </td>
            </tr>
            <tr>
              <td>Dashboard (React single-page app)</td>
              <td>
                Everything you see. Counting, top lists, ATT&amp;CK grouping, reports, and JAGAD run in the
                browser on the alerts the backend returned.
              </td>
            </tr>
            <tr>
              <td>Reverse proxy</td>
              <td>
                In the lab deployment, nginx serves the dashboard over HTTPS on port 8443 and forwards{" "}
                <code>/api</code> to the backend, which is not published.
              </td>
            </tr>
            <tr>
              <td>Agent list</td>
              <td>
                The backend reads agent IDs, names, and IPs from Wazuh&apos;s <code>client.keys</code>. In the lab a
                small sidecar copies those three fields every 60 seconds so the backend never sees agent keys.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="pipeline">The alert pipeline</H2>
      <H3 id="read">1. Read</H3>
      <p>
        For each request the backend opens <code>alerts.json</code> and walks it backwards from the end in
        256&nbsp;KB chunks. It stops at the first of these conditions, which it reports as{" "}
        <code>stoppedBecause</code> in the response and in its log:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Reason</th>
              <th scope="col">Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>max-alerts</code></td>
              <td>The alert limit was reached. Older alerts in the window were not loaded.</td>
            </tr>
            <tr>
              <td><code>time-cutoff</code></td>
              <td>64 consecutive lines were older than the time window.</td>
            </tr>
            <tr>
              <td><code>start-of-file</code></td>
              <td>The whole file was read.</td>
            </tr>
            <tr>
              <td><code>byte-budget</code></td>
              <td>64&nbsp;MB were scanned without finishing.</td>
            </tr>
            <tr>
              <td><code>open-failed: CODE</code></td>
              <td>The file could not be opened, for example <code>EACCES</code> or <code>ENOENT</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        The window is 1 to 168 hours (default 24) and the limit is 1 to 5,000 alerts (default 500 for the API,
        1,000 in the dashboard). The dashboard offers 500, 1,000, or 2,000 in <DocLink to="settings">Settings</DocLink>; reports ask for up
        to 5,000.
      </p>
      <Callout tone="warning" title="Only the current alerts.json is read">
        Wazuh rotates <code>alerts.json</code> daily and moves older alerts to{" "}
        <code>logs/alerts/&lt;year&gt;/&lt;month&gt;/</code>. SENTINEL does not read those archives, so a 3-day
        or 7-day window only contains alerts written since the last rotation. Use the Wazuh dashboard for
        older history.
      </Callout>

      <H3 id="filter">2. Filter</H3>
      <p>Alerts are dropped while reading, before they count toward the limit, when:</p>
      <ul>
        <li>the rule level is below 3, or missing;</li>
        <li>the description contains <code>pam: login session closed</code> or <code>netstat listening ports</code>;</li>
        <li>the level is 3 and the description contains <code>pam: login session opened</code>.</li>
      </ul>
      <p>
        When the dashboard is scoped to one agent, the agent filter is applied here too, so a quiet agent still
        gets a full page of its own alerts.
      </p>

      <H3 id="normalize">3. Normalize</H3>
      <p>Each alert is reduced to the fields the dashboard uses. Two of them need explanation.</p>
      <ul>
        <li>
          <strong>Source IP</strong> is taken from <code>data.srcip</code>, <code>data.src_ip</code>, or{" "}
          <code>data.win.eventdata.ipAddress</code>. When none exists, for example for sudo, PAM, or file
          integrity events, the alert is a <em>host event</em>: it shows the agent&apos;s IP with a{" "}
          <Ui en="local">lokal</Ui> tag and is not counted as an attacker anywhere.
        </li>
        <li>
          <strong>Service</strong> is guessed from keywords in the rule description: <code>sshd</code> or{" "}
          <code>ssh</code> → SSH, <code>ftp</code> → FTP, <code>https</code> or <code>ssl</code> → HTTPS,{" "}
          <code>http</code>, <code>apache</code>, <code>nginx</code> → HTTP, <code>mysql</code> → MySQL,{" "}
          <code>rdp</code> → RDP, <code>smtp</code> → SMTP, <code>dns</code> → DNS, <code>integrity</code> →
          FIM, <code>pam</code> or <code>sudo</code> → AUTH, anything else → OTHER. The port shown is the
          service&apos;s usual port, not the port in the event.
        </li>
      </ul>
      <Callout tone="note">
        Many Wazuh web rules, such as <q>SQL injection attempt.</q>, do not mention HTTP in their description
        and therefore appear as <code>OTHER</code>.
      </Callout>

      <H3 id="locate">4. Locate</H3>
      <p>
        A source counts as <strong>internal</strong> and is placed at your server&apos;s configured location when
        it is in 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 100.64.0.0/10 (carrier-grade NAT,
        used by Tailscale), the server&apos;s own /24, or an IPv6 loopback, link-local, or unique-local range.
        Internal sources carry an <Ui>Internal</Ui> tag.
      </p>
      <p>Public addresses are resolved in this order:</p>
      <ol>
        <li>
          a manual entry in <code>known-locations.json</code> (see{" "}
          <DocLink to="configuration" hash="location-overrides">Location overrides</DocLink>);
        </li>
        <li>the GeoIP cache: results are kept for 12 hours, failures for 30 minutes;</li>
        <li>
          a batch request to <code>http://ip-api.com/batch</code>, up to 100 addresses per request and at most
          13 requests per minute.
        </li>
      </ol>
      <p>
        An address that cannot be resolved is shown as <code>Unknown</code> and is left off the map rather than
        drawn at a guessed position.
      </p>

      <H3 id="cache">5. Cache</H3>
      <p>
        The finished response is cached against the file&apos;s modification time and size. An unchanged file is
        answered from memory; a growing file is re-read at most every 3 seconds per query shape. Simultaneous
        requests share one read.
      </p>

      <H2 id="severity">Severity levels</H2>
      <p>SENTINEL maps the Wazuh rule level (0–15) to four tiers, used in every view:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tier</th>
              <th scope="col">Rule level</th>
              <th scope="col">Typical examples</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span className="docs-sev" data-sev="critical">Critical</span></td>
              <td>9 and above</td>
              <td>SSH brute force (5712, 5763), a web attack that returned 200 (31106)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="high">High</span></td>
              <td>7–8</td>
              <td>File integrity change (550), SQL injection attempt (31103)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="medium">Medium</span></td>
              <td>5–6</td>
              <td>Failed SSH login (5760), non-existent user (5710)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="low">Low</span></td>
              <td>3–4</td>
              <td>Successful login (5715), sudo to root (5402)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>Levels 0–2 never reach the dashboard because of the filter above.</p>

      <H2 id="data-modes">Real alerts and demo data</H2>
      <p>
        The <Ui en="Data source">Sumber data</Ui> switcher at the top of the sidebar chooses where every page
        gets its alerts:
      </p>
      <ul>
        <li>
          <strong>Real alerts</strong> reads <code>alerts.json</code> through the pipeline above, for all
          sources or one agent.
        </li>
        <li>
          <strong>Demo data</strong> returns 12 fixed example alerts that are built into the backend. They are
          the same on every installation, are not real attacks, and do not change. The top bar shows a{" "}
          <Ui>Demo</Ui> badge while this mode is on.
        </li>
      </ul>
      <Callout tone="important">
        A browser that has never used SENTINEL starts in <strong>Demo data</strong>. Switch to Real alerts once
        after your first sign-in; the choice is remembered in that browser.
      </Callout>

      <H2 id="storage">What is stored, and where</H2>
      <ul>
        <li>
          <strong>On the server:</strong> nothing except the GeoIP cache (<code>.cache/geoip.json</code> next to
          the backend). Alerts stay in Wazuh&apos;s files.
        </li>
        <li>
          <strong>In the browser</strong> (<code>localStorage</code>): the sign-in token, the user name, the data
          mode and agent scope, the sidebar width, and the preferences from Settings.
        </li>
      </ul>

      <H2 id="outbound">Outbound connections</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Destination</th>
              <th scope="col">From</th>
              <th scope="col">What is sent</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>ip-api.com</code> (HTTP, port 80)</td>
              <td>Backend</td>
              <td>Public source IP addresses, in batches, when they are not cached or overridden</td>
            </tr>
            <tr>
              <td><code>server.arcgisonline.com</code></td>
              <td>Browser</td>
              <td>Requests for map tiles</td>
            </tr>
            <tr>
              <td><code>fonts.googleapis.com</code>, <code>fonts.gstatic.com</code></td>
              <td>Browser</td>
              <td>Requests for the interface fonts</td>
            </tr>
            <tr>
              <td><code>www.abuseipdb.com</code>, <code>attack.mitre.org</code></td>
              <td>Browser</td>
              <td>Only when a user clicks an external reference link</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="warning" title="Privacy">
        GeoIP lookups send attacker addresses to a third-party service over unencrypted HTTP. If that is not
        acceptable, block the backend&apos;s outbound access to <code>ip-api.com</code> and pin the locations you
        care about in <code>known-locations.json</code>. Everything else keeps working; unresolved sources are
        simply not drawn on the map.
      </Callout>
    </>
  );
}
