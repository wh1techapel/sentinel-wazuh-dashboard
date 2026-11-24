import { Callout, DocLink, H2 } from "@/components/docs/primitives";

export default function Requirements() {
  return (
    <>
      <p>
        SENTINEL is small, but it has one hard constraint: it must be able to read Wazuh&apos;s{" "}
        <code>alerts.json</code> as a local file. Plan the host around the Wazuh manager first.
      </p>

      <H2 id="software">Software</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Component</th>
              <th scope="col">Requirement</th>
              <th scope="col">Tested in the lab</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Wazuh manager</td>
              <td>
                Wazuh 4.x with JSON alert output enabled (<code>jsonout_output</code>, on by default), writing{" "}
                <code>logs/alerts/alerts.json</code>
              </td>
              <td>4.14.8, official Docker images, single node</td>
            </tr>
            <tr>
              <td>Operating system</td>
              <td>Linux. These pages use Ubuntu Server.</td>
              <td>Ubuntu Server 24.04</td>
            </tr>
            <tr>
              <td>Container runtime (container deployment)</td>
              <td>Docker Engine with the Compose plugin</td>
              <td>Docker Engine 29 with Compose</td>
            </tr>
            <tr>
              <td>Node.js (running from source)</td>
              <td>Node.js 18 or later and npm, as stated in the repository README</td>
              <td>The backend image runs Node.js 24</td>
            </tr>
            <tr>
              <td>Browser</td>
              <td>A current version of Chrome, Edge, Firefox, or Safari with JavaScript enabled</td>
              <td>Chromium; layouts checked at desktop, tablet, and phone widths</td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="placement">Where SENTINEL runs</H2>
      <p>
        The backend reads <code>alerts.json</code> directly; there is no network protocol for fetching alerts
        from another machine. Run it on the Wazuh manager host, or anywhere the manager&apos;s alert directory is
        mounted. In the lab, the backend container mounts the manager&apos;s log volume read-only and sees only the{" "}
        <code>alerts/</code> sub-directory.
      </p>

      <H2 id="permissions">Permissions</H2>
      <ul>
        <li>
          <strong>Alerts:</strong> read access to <code>alerts.json</code>. On a standard install the alert
          directory and file belong to the <code>wazuh</code> group (<code>750</code> and <code>640</code>), so
          the account or container that runs the backend needs that group.
        </li>
        <li>
          <strong>Agent list (optional):</strong> read access to a file in <code>client.keys</code> format. The
          real <code>client.keys</code> contains each agent&apos;s secret key. SENTINEL only uses the ID, name, and IP,
          so give it a copy with the keys removed. See{" "}
          <DocLink to="configuration" hash="agent-list">Agent list</DocLink>.
        </li>
        <li>
          <strong>GeoIP cache:</strong> write access to the backend&apos;s <code>.cache/</code> directory.
        </li>
      </ul>
      <p>SENTINEL never needs write access to anything in Wazuh.</p>

      <H2 id="resources">Resources</H2>
      <p>
        The lab caps the containers at 512&nbsp;MB and one CPU for the backend, 128&nbsp;MB for the web server, and
        32&nbsp;MB for the agent-list sidecar. A spot check on 3 November 2026 showed about 96&nbsp;MB, 25&nbsp;MB,
        and 4&nbsp;MB in use. Size the machine for Wazuh, which needs far more; see the{" "}
        <a href="https://documentation.wazuh.com/current/quickstart.html" rel="noopener noreferrer">
          Wazuh quickstart requirements
        </a>
        .
      </p>

      <H2 id="network">Network</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Port or host</th>
              <th scope="col">Direction</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>8443/tcp</td>
              <td>Inbound, from administrators</td>
              <td>Dashboard over HTTPS in the container deployment</td>
            </tr>
            <tr>
              <td>3001/tcp</td>
              <td>Local only</td>
              <td>
                Backend API. Not published in the container deployment; when running from source it listens on
                all interfaces unless <code>BIND_HOST</code> is set
              </td>
            </tr>
            <tr>
              <td>3000/tcp</td>
              <td>Inbound, development only</td>
              <td>Dashboard development server when running from source</td>
            </tr>
            <tr>
              <td><code>ip-api.com</code>:80</td>
              <td>Outbound from the backend</td>
              <td>GeoIP lookups (optional)</td>
            </tr>
            <tr>
              <td><code>server.arcgisonline.com</code>, <code>fonts.googleapis.com</code>, <code>fonts.gstatic.com</code>:443</td>
              <td>Outbound from browsers</td>
              <td>Map tiles and fonts</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="warning" title="Keep SENTINEL off the public internet">
        There is a single administrator account and a signed token is the only protection on the API. Make the
        dashboard reachable from your local network or a VPN only, and restrict the port with a firewall.
      </Callout>

      <H2 id="checklist">Checklist</H2>
      <ul className="docs-checklist">
        <li>The Wazuh manager is running and <code>alerts.json</code> grows when you trigger a test event.</li>
        <li>You know which account or container will read <code>alerts.json</code>, and it can.</li>
        <li>You have the latitude, longitude, city, and country to show for the monitored server.</li>
        <li>Administrators can reach the host on the dashboard port from the LAN or VPN.</li>
        <li>You have decided whether the backend may contact <code>ip-api.com</code>.</li>
      </ul>
      <p>
        Next: <DocLink to="installation">Installation</DocLink>.
      </p>
    </>
  );
}
