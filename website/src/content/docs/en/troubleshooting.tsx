import offline from "@/assets/screenshots/backend-offline-banner.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, Problem, Ui } from "@/components/docs/primitives";

const logLine = `Alerts: 262 in 48ms | read 262 lines (165KB, stop=start-of-file) | geo 10 unique, 9 cached, 1 batch(es)`;

export default function Troubleshooting() {
  return (
    <>
      <p>
        Each entry lists what you see, why it happens, how to confirm the cause, how to fix it, and how to check
        the fix. Commands are given for both deployment methods where they differ. Run container commands from
        the directory that holds SENTINEL&apos;s Compose file.
      </p>

      <H2 id="first-checks">First checks</H2>
      <p>Three places answer most questions:</p>
      <ul>
        <li>
          <strong>The top bar and sidebar status:</strong> <Ui>LIVE</Ui> or <Ui>OFFLINE</Ui>, the time since the
          last refresh, and the time of the newest alert.
        </li>
        <li>
          <strong><DocLink to="settings" hash="system-status">Settings → Status sistem</DocLink>:</strong> backend
          uptime, lines read from <code>alerts.json</code>, and GeoIP cache counters.
        </li>
        <li>
          <strong>The backend log.</strong> Every alerts request writes one line:
        </li>
      </ul>
      <CodeBlock kind="output" title="Backend log line" code={logLine} />
      <p>
        <code>stop=</code> says why reading ended (see{" "}
        <DocLink to="how-it-works" hash="read">the alert pipeline</DocLink>) and the <code>geo</code> part shows
        how many addresses needed a lookup. To read the log:
      </p>
      <CodeBlock title="Container deployment" code="sudo docker compose logs --tail 100 sentinel-backend" />
      <p>When running from source, the log is the output of <code>npm start --prefix backend</code>.</p>

      <H2 id="connection">Connection and sign-in</H2>

      <Problem
        id="backend-offline"
        title="The dashboard shows OFFLINE"
        symptoms={
          <>
            <Screenshot
              src={offline}
              alt="Top bar with a red OFFLINE indicator and a banner: Koneksi ke backend terputus. Status OFFLINE. Data yang tampil mungkin tidak terbaru."
              caption="The banner reads: connection to the backend lost; the data shown may be out of date."
            />
            <p>The sidebar reads <Ui>Backend offline</Ui>. Numbers stop changing.</p>
          </>
        }
        causes={
          <ul>
            <li>The backend is stopped, or exited at start-up because of a configuration error.</li>
            <li>The reverse proxy cannot reach the backend.</li>
            <li>Your device lost its connection to the server, for example a dropped VPN.</li>
          </ul>
        }
        diagnose={
          <>
            <CodeBlock title="Container deployment" code="sudo docker compose ps" />
            <CodeBlock title="Either deployment, on the server" code="curl http://localhost:3001/api/health" />
            <p>
              In the container deployment port 3001 is not published; use{" "}
              <code>curl -k https://localhost:8443/api/health</code> instead. Then read the backend log for a{" "}
              <code>FATAL</code> line or a stack trace.
            </p>
          </>
        }
        resolve={
          <>
            <p>
              Fix what the log reports. A missing <code>JWT_SECRET</code> or <code>ADMIN_PASSWORD_HASH</code> stops the
              backend immediately. Then start it again:
            </p>
            <CodeBlock title="Container deployment" code="sudo docker compose up -d sentinel-backend" />
            <p>When running from source, start <code>npm start --prefix backend</code> again.</p>
          </>
        }
        verify={
          <p>
            The health check returns <code>{`{"status":"ok",…}`}</code> and, within 10 seconds, the top bar shows{" "}
            <Ui>LIVE</Ui> and the banner disappears.
          </p>
        }
      />

      <Problem
        id="sign-in-fails"
        title="Sign-in fails"
        symptoms={
          <p>
            <code>Invalid credentials</code>, <code>Terlalu banyak percobaan login…</code> (too many attempts), or{" "}
            <code>Account terkunci…</code> (locked).
          </p>
        }
        causes={
          <ul>
            <li>Wrong user name or password.</li>
            <li>
              The hash in the configuration is damaged. In a Compose <code>.env</code> file an unquoted bcrypt hash
              loses its <code>$…</code> parts.
            </li>
            <li>Five failures in 15 minutes or ten in total from your address triggered the rate limit or lockout.</li>
            <li>
              Behind a proxy without <code>TRUST_PROXY</code>, every user shares the proxy&apos;s address, so one
              person&apos;s failures lock everyone out.
            </li>
          </ul>
        }
        diagnose={
          <p>
            The backend logs <code>[AUTH] Failed login from &lt;address&gt;</code> for each failure. If the address
            is the proxy&apos;s rather than the user&apos;s, <code>TRUST_PROXY</code> is missing.
          </p>
        }
        resolve={
          <ul>
            <li>Generate a new hash with <code>npm run hash --prefix backend</code> and, in a Compose <code>.env</code>, wrap it in single quotes.</li>
            <li>Wait for the limit to expire, or restart the backend: the counters are kept in memory only.</li>
            <li>Set <code>TRUST_PROXY</code> to the proxy&apos;s network (see <DocLink to="configuration">Configuration</DocLink>).</li>
          </ul>
        }
        verify={<p>The log shows <code>[AUTH] Login successful from &lt;your address&gt;</code> and the Overview opens.</p>}
      />

      <Problem
        id="signed-out"
        title="The dashboard returns to the sign-in screen"
        symptoms={<p>You are sent back to the sign-in screen while working.</p>}
        causes={
          <ul>
            <li>The session reached its one-hour lifetime. This is expected.</li>
            <li><code>JWT_SECRET</code> was changed or the backend was redeployed with a new secret.</li>
          </ul>
        }
        diagnose={<p>Note when you last signed in. A sign-out exactly one hour later is the session limit.</p>}
        resolve={<p>Sign in again. Your data mode and preferences are kept in the browser.</p>}
        verify={<p>The previous page and scope are restored after signing in.</p>}
      />

      <Problem
        id="cors-blocked"
        title="Requests are blocked when the dashboard is opened by another address"
        symptoms={
          <p>
            Sign-in or data loading fails from one address (for example a VPN address or host name) but works from
            another. The browser console reports that a request was blocked by CORS policy.
          </p>
        }
        causes={
          <ul>
            <li><code>CORS_ORIGINS</code> is set and does not list the exact origin, including scheme and port.</li>
            <li><code>CORS_ORIGINS</code> is empty and the address is not loopback or a private range, for example a public host name.</li>
          </ul>
        }
        diagnose={<p>Compare the address bar origin, for example <code>https://soc.example.lan:8443</code>, with <code>CORS_ORIGINS</code>.</p>}
        resolve={<p>Add the origin to <code>CORS_ORIGINS</code>, comma-separated, and restart the backend.</p>}
        verify={<p>Sign in from that address succeeds and the browser console shows no CORS error.</p>}
      />

      <H2 id="data">Data</H2>

      <Problem
        id="demo-data"
        title="The dashboard shows the same few alerts every time"
        symptoms={
          <p>
            Twelve alerts from Beijing, Moscow, Amsterdam and other cities, a <Ui>Demo</Ui> badge in the top bar, and{" "}
            <Ui en="Demo mode · sample data">Mode demo · data contoh</Ui> in the sidebar.
          </p>
        }
        causes={<p>The browser is in Demo data mode, which is the default for a browser that has not used SENTINEL before.</p>}
        diagnose={<p>Look at <Ui>Sumber data</Ui> in the sidebar.</p>}
        resolve={<p>Open <Ui>Sumber data</Ui> and select <Ui>Real alerts</Ui>.</p>}
        verify={<p>The Demo badge disappears and the sidebar shows the time of the newest real alert.</p>}
      />

      <Problem
        id="empty-dashboard"
        title="Real alerts mode shows no alerts"
        symptoms={
          <p>
            All tiles show 0, the sidebar reads <Ui en="No events in N hours">Tidak ada event dalam N jam</Ui>, and
            the map reads <Ui>NO THREATS DETECTED</Ui>.
          </p>
        }
        causes={
          <ul>
            <li>The backend cannot open <code>alerts.json</code>: wrong <code>ALERTS_JSON_PATH</code>, missing permission, or a missing volume.</li>
            <li>Wazuh is not writing alerts: the manager is stopped or JSON output is disabled.</li>
            <li>No alert at level 3 or higher happened in the time range, for example just after the daily rotation.</li>
            <li>The dashboard is scoped to an agent that had no alerts.</li>
          </ul>
        }
        diagnose={
          <>
            <p>
              Read the backend log line. <code>stop=open-failed: EACCES</code> means permission denied,{" "}
              <code>stop=open-failed: ENOENT</code> a wrong path or missing mount. If the file opens, check that
              Wazuh writes to it:
            </p>
            <CodeBlock title="Wazuh installed from packages" code="sudo tail -n 1 /var/ossec/logs/alerts/alerts.json" />
            <CodeBlock
              title="Wazuh in Docker (single-node), from its Compose directory"
              code="sudo docker compose exec wazuh.manager tail -n 1 /var/ossec/logs/alerts/alerts.json"
            />
            <p>The <code>timestamp</code> in the last line should be recent.</p>
          </>
        }
        resolve={
          <ul>
            <li>Correct the path or give the backend read access (group <code>wazuh</code>); in containers, check the volume mount and <code>group_add</code>.</li>
            <li>Start the Wazuh manager or enable <code>jsonout_output</code> in its configuration.</li>
            <li>Choose <Ui>Semua sumber</Ui> as scope, or a longer range in Settings.</li>
          </ul>
        }
        verify={
          <p>
            <DocLink to="settings" hash="system-status">Status sistem</DocLink> shows a non-zero line count for{" "}
            <Ui>Pembacaan alerts.json</Ui> and the tiles show alerts.
          </p>
        }
      />

      <Problem
        id="not-updating"
        title="Numbers do not update"
        symptoms={<p>The time next to the refresh button keeps growing; new Wazuh alerts do not appear.</p>}
        causes={
          <ul>
            <li>The refresh interval is set to Manual.</li>
            <li>Demo mode is on; demo data never changes.</li>
            <li>The backend is offline. Failed background refreshes keep the previous data on screen.</li>
          </ul>
        }
        diagnose={<p>Check the mode in the sidebar, the interval in Settings, and the LIVE indicator.</p>}
        resolve={<p>Select an interval, switch to Real alerts, or fix the backend (see <a href="#backend-offline">OFFLINE</a>).</p>}
        verify={<p>The refresh time stays below the selected interval.</p>}
      />

      <Problem
        id="capped"
        title={'Totals show "batas" or look too low'}
        symptoms={<p><Ui en="limit">batas</Ui> next to the total, or a report notice about the read limit.</p>}
        causes={<p>More alerts exist in the range than the alert limit allows, so the oldest were not loaded.</p>}
        diagnose={<p>The backend log shows <code>stop=max-alerts</code>.</p>}
        resolve={<p>Raise <Ui>Batas jumlah alert</Ui> or shorten <Ui>Rentang waktu data</Ui> in Settings.</p>}
        verify={<p><code>batas</code> disappears; the log shows <code>stop=time-cutoff</code> or <code>stop=start-of-file</code>.</p>}
      />

      <H2 id="map">Map</H2>

      <Problem
        id="map-no-sources"
        title="Alerts exist but the map shows few or no sources"
        symptoms={<p>The tiles count alerts but the map has no source markers, or fewer than the source count.</p>}
        causes={
          <ul>
            <li>The alerts are host events or come from internal addresses; both are drawn on the server marker.</li>
            <li>GeoIP lookups fail: the backend has no outbound access to <code>ip-api.com</code> on port 80, or the service rate-limited it. Those sources show <code>Unknown</code> and are not drawn.</li>
            <li>More than 40 sources: only the 40 with the highest severity are drawn.</li>
          </ul>
        }
        diagnose={
          <>
            <p>
              In Security alerts, look for <code>Unknown</code> in the Country column. The backend log shows failed
              lookups:
            </p>
            <CodeBlock
              kind="output"
              title="Backend log"
              code={`[geoip] batch failed: getaddrinfo EAI_AGAIN ip-api.com
[geoip] rate limited by ip-api, deferring remaining lookups`}
            />
          </>
        }
        resolve={
          <ul>
            <li>Allow outbound HTTP from the backend to <code>ip-api.com</code>, or</li>
            <li>pin the addresses you care about in <DocLink to="configuration" hash="location-overrides">known-locations.json</DocLink>.</li>
          </ul>
        }
        verify={<p>Failed lookups are retried after 30 minutes; overrides apply on the next refresh. Countries replace <code>Unknown</code> and markers appear.</p>}
      />

      <Problem
        id="map-tiles"
        title="The map background is empty"
        symptoms={<p>Markers and paths are drawn on a plain dark background without countries.</p>}
        causes={<p>Your browser cannot load tiles from <code>server.arcgisonline.com</code>: no internet access from the admin network, a proxy, or a content blocker.</p>}
        diagnose={<p>Open the browser&apos;s developer tools, Network tab, and look for failed requests to <code>server.arcgisonline.com</code>.</p>}
        resolve={<p>Allow HTTPS from administrators&apos; devices to that host, or add an exception in the blocker.</p>}
        verify={<p>After a reload the world map appears behind the markers.</p>}
      />

      <H2 id="agents-and-tools">Agents and tools</H2>

      <Problem
        id="agent-missing"
        title="An agent is missing or shows no alerts"
        symptoms={<p>The Agents page or the source menu lists only the manager, or an agent card reads <Ui en="No alerts in N hours">Tidak ada alert dalam N jam</Ui>.</p>}
        causes={
          <ul>
            <li>The backend cannot read the agent list (<code>CLIENT_KEYS_PATH</code>); only the manager is shown.</li>
            <li>The agent is not enrolled yet, was removed, or is disconnected.</li>
            <li>The agent is connected but none of its events produced an alert at level 3 or higher in the range.</li>
          </ul>
        }
        diagnose={
          <>
            <p>Check the agent&apos;s state in Wazuh. On the manager:</p>
            <CodeBlock title="Wazuh installed from packages" code="sudo /var/ossec/bin/agent_control -l" />
            <CodeBlock title="Wazuh in Docker (single-node)" code="sudo docker compose exec wazuh.manager /var/ossec/bin/agent_control -l" />
          </>
        }
        resolve={
          <ul>
            <li>Fix the agent list path or permissions (see <DocLink to="configuration" hash="agent-list">Agent list</DocLink>).</li>
            <li>Reconnect or re-enroll the agent in Wazuh.</li>
            <li>Generate a test event on the agent, such as a failed SSH login, to confirm alerts flow.</li>
          </ul>
        }
        verify={<p><code>agent_control</code> lists the agent as Active and its card shows a recent event.</p>}
      />

      <Problem
        id="container-unhealthy"
        title="A container is unhealthy or restarting"
        symptoms={<p><code>docker compose ps</code> shows <code>(unhealthy)</code> or <code>Restarting</code>.</p>}
        causes={
          <ul>
            <li>Backend: it cannot read <code>alerts.json</code>, for example because the Wazuh stack and its volume are down.</li>
            <li>Frontend: the certificate files are not readable, or the backend is unreachable.</li>
            <li>Agent list sidecar: it cannot read <code>client.keys</code>, so the list is older than three minutes.</li>
          </ul>
        }
        diagnose={
          <>
            <CodeBlock code={`sudo docker inspect --format '{{json .State.Health}}' <container-name>`} />
            <p>The last entries show the failing check&apos;s output. Read that container&apos;s log as well.</p>
          </>
        }
        resolve={<p>Fix the cause, then <code>sudo docker compose up -d</code>. Never add <code>-v</code> to <code>down</code>: it deletes volumes.</p>}
        verify={<p>All services show <code>(healthy)</code> after their start period.</p>}
      />

      <Problem
        id="copy-ip"
        title="Salin IP does nothing"
        symptoms={<p>Selecting <Ui en="Copy IP">Salin IP</Ui> does not change the button to <Ui en="Copied">Tersalin</Ui>.</p>}
        causes={<p>Browsers allow clipboard access only on HTTPS or <code>localhost</code>.</p>}
        diagnose={<p>Check whether the address bar starts with <code>http://</code>.</p>}
        resolve={<p>Open the dashboard over HTTPS, or select and copy the address manually.</p>}
        verify={<p>The button shows <Ui>Tersalin</Ui> for a moment.</p>}
      />

      <Callout tone="note" title="Still stuck?">
        Collect the backend log lines around the problem and a screenshot of Settings → Status sistem, remove
        any addresses you cannot share, and write to the team. See <DocLink to="faq">FAQ</DocLink> for questions
        about accuracy and scope.
      </Callout>
    </>
  );
}
