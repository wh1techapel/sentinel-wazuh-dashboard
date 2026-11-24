import type { ReactNode } from "react";

import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

type Row = [name: string, def: ReactNode, description: ReactNode];

const backendVars: Row[] = [
  ["JWT_SECRET", "— (required)", <>Secret used to sign sign-in tokens. Use a long random value. The backend refuses to start without it.</>],
  ["ADMIN_USERNAME", "—", <>User name of the single account.</>],
  ["ADMIN_PASSWORD_HASH", "— (required)", <>bcrypt hash of the account password, from <code>npm run hash</code> (cost 12). The backend refuses to start without it.</>],
  ["ALERTS_JSON_PATH", <code key="a">/var/ossec/logs/alerts/alerts.json</code>, <>Alerts file to read. Any file in the same format works, which is useful for testing.</>],
  ["CLIENT_KEYS_PATH", <code key="c">/var/ossec/etc/client.keys</code>, <>File listing agents as <code>id name ip [key]</code>. Only the first three fields are used. See <a href="#agent-list">Agent list</a>.</>],
  ["SERVER_LAT, SERVER_LON", "-7.4333, 109.2333", <>Map position of the monitored server, the destination of every attack path. Internal sources are drawn here too.</>],
  ["SERVER_CITY, SERVER_COUNTRY", "Server, Indonesia", <>Labels for the server marker and for internal sources.</>],
  ["PORT", "3001", <>Port the backend listens on.</>],
  ["BIND_HOST", "0.0.0.0", <>Address the backend listens on. Set <code>127.0.0.1</code> when a reverse proxy on the same host is the only client.</>],
  ["CORS_ORIGINS", "empty", <>Comma-separated list of exact origins allowed to call the API from a browser. See <a href="#cors">Browser origins</a>.</>],
  ["TRUST_PROXY", "loopback", <>Which proxies may set <code>X-Forwarded-For</code>, in Express syntax, for example <code>loopback, 172.30.10.0/24</code>. Lab build only.</>],
  ["NODE_ENV", "—", <>Set to <code>production</code> outside development.</>],
];

export default function Configuration() {
  return (
    <>
      <p>
        Server-side behavior is configured with environment variables, read once when the backend starts.
        Per-user display preferences are set in the dashboard instead; see{" "}
        <DocLink to="settings">Settings</DocLink>.
      </p>

      <H2 id="backend-variables">Backend environment variables</H2>
      <p>
        When running from source these go in <code>backend/.env</code>. In the container deployment they come
        from the Compose file and its <code>.env</code>.
      </p>
      <div className="docs-table-wrap">
        <table className="docs-table-vars">
          <thead>
            <tr>
              <th scope="col">Variable</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            {backendVars.map(([name, def, description]) => (
              <tr key={name}>
                <td><code>{name}</code></td>
                <td>{def}</td>
                <td>{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Callout tone="note" title="Unused variables">
        <code>WAZUH_API_URL</code>, <code>WAZUH_USERNAME</code>, and <code>WAZUH_PASSWORD</code> appear in{" "}
        <code>.env.example</code> as placeholders for a future feature. The backend does not read them; leave
        them empty.
      </Callout>

      <H3 id="dashboard-build-variables">Dashboard build variables</H3>
      <p>These are fixed when the dashboard is built or started with <code>npm start</code>:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Variable</th>
              <th scope="col">Default</th>
              <th scope="col">Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>REACT_APP_API_PORT</code></td>
              <td>3001</td>
              <td>Backend port the dashboard calls on its own host name.</td>
            </tr>
            <tr>
              <td><code>REACT_APP_API_BASE</code></td>
              <td>unset</td>
              <td>
                Lab build only. When set (the lab sets it to an empty string), the dashboard calls{" "}
                <code>&lt;base&gt;/api</code> instead of <code>http://&lt;host&gt;:&lt;port&gt;/api</code>.
              </td>
            </tr>
            <tr>
              <td><code>PORT</code></td>
              <td>3000</td>
              <td>Port of the development server, in <code>frontend/.env</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="secrets">Generating secrets</H2>
      <p>Password hash, prompted interactively:</p>
      <CodeBlock code="npm run hash --prefix backend" />
      <p>Token-signing secret:</p>
      <CodeBlock code="openssl rand -base64 48" />
      <Callout tone="warning">
        Keep <code>.env</code> readable by its owner only (<code>chmod 600</code>), never commit it, and do not
        reuse the Wazuh passwords. Changing <code>JWT_SECRET</code> signs everyone out.
      </Callout>

      <H2 id="sign-in-rules">Sign-in rules</H2>
      <ul>
        <li>There is one account, defined by <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD_HASH</code>. It has the role <Ui>Administrator</Ui>; there are no other roles.</li>
        <li>A successful sign-in returns a token valid for <strong>1 hour</strong>. It is not renewed; after an hour the dashboard returns to the sign-in screen.</li>
        <li>Failed attempts are limited per client address: after 5 failures in 15 minutes further attempts get <code>429</code>, and after 10 failures the address is locked out for 1 hour.</li>
        <li>Both counters live in the backend&apos;s memory and reset when it restarts.</li>
        <li>Signing out removes the token from the browser. The token itself stays valid until it expires.</li>
      </ul>

      <H2 id="location-overrides">Location overrides</H2>
      <p>
        GeoIP results are approximate and are sometimes wrong, for example for mobile or satellite networks.
        You can pin the location of specific addresses in <code>known-locations.json</code>, located next to the
        backend code (in the lab container it is mounted from <code>config/</code>):
      </p>
      <CodeBlock
        kind="file"
        title="known-locations.json"
        code={`{
  "203.0.113.10": { "city": "Purwokerto", "country": "Indonesia", "lat": -7.4256, "lon": 109.2297 },
  "192.168.50.99": { "city": "Lab attacker", "country": "Indonesia", "lat": -7.43, "lon": 109.25 }
}`}
      />
      <ul>
        <li>Entries need numeric <code>lat</code> and <code>lon</code>; others are ignored.</li>
        <li>The file is reloaded automatically when it changes; no restart is needed.</li>
        <li>An override wins over GeoIP, and overridden addresses are never sent to <code>ip-api.com</code>.</li>
        <li>An override on a private address makes it appear as an external source at that position. Labs use this to show an attacking machine on the map instead of on top of the server.</li>
      </ul>

      <H2 id="agent-list">Agent list</H2>
      <p>
        The <DocLink to="agents">Agents</DocLink> page and the source switcher list the manager itself as agent{" "}
        <code>000</code>, named after the backend&apos;s host name, plus every line of{" "}
        <code>CLIENT_KEYS_PATH</code>. Lines starting with <code>#</code> or <code>!</code> (removed agents) are
        skipped. If the file cannot be read, only the manager is listed.
      </p>
      <p>
        Because <code>client.keys</code> holds each agent&apos;s secret key, give the backend a copy without the
        fourth field. The lab sidecar does it like this, every 60 seconds:
      </p>
      <CodeBlock
        kind="file"
        title="Sidecar command"
        code={`awk 'NF>=3 && $1 !~ /^[!#]/ {print $1, $2, $3}' /wazuh-etc/client.keys > /out/.agents.tmp \\
  && chmod 0644 /out/.agents.tmp && mv -f /out/.agents.tmp /out/agents.list`}
      />

      <H2 id="cors">Browser origins (CORS)</H2>
      <p>
        The API accepts browser requests only from allowed origins. Requests without an <code>Origin</code>{" "}
        header, such as <code>curl</code>, are not affected but still need a token.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col"><code>CORS_ORIGINS</code></th>
              <th scope="col">Allowed browser origins</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>empty</td>
              <td>Any port on <code>localhost</code>, 127.x, 10.x, 172.16–31.x, and 192.168.x</td>
            </tr>
            <tr>
              <td><code>https://10.0.0.5:8443</code></td>
              <td>Exactly that origin</td>
            </tr>
            <tr>
              <td><code>https://10.0.0.5:8443,https://soc.example.lan:8443</code></td>
              <td>Either of the two</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        List every address people use to open the dashboard, including VPN addresses and host names. A
        disallowed origin gets no CORS headers, and the browser blocks the response; see{" "}
        <DocLink to="troubleshooting" hash="cors-blocked">Troubleshooting</DocLink>.
      </p>

      <H2 id="tls">HTTPS</H2>
      <p>
        The backend speaks plain HTTP. Serve the dashboard through a reverse proxy that terminates TLS, as the
        lab&apos;s nginx container does on port 8443. The lab uses certificates from an internal certificate
        authority whose root is installed once on each administrator&apos;s device.
      </p>
    </>
  );
}
