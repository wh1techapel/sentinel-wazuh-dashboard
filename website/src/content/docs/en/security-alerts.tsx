import detail from "@/assets/screenshots/alert-detail.webp";
import search from "@/assets/screenshots/alerts-search.webp";
import alerts from "@/assets/screenshots/security-alerts.webp";
import filtered from "@/assets/screenshots/security-alerts-filtered.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Step, Steps, Ui } from "@/components/docs/primitives";

export default function SecurityAlerts() {
  return (
    <>
      <p>
        Security alerts is the full list of loaded alerts, newest first. Use it to search, narrow down by
        severity or source, and read the original log line behind an alert.
      </p>

      <Screenshot
        src={alerts}
        priority
        alt="Security alerts page: severity tiles, a search box with quick chips, and a table with time, source IP, city, country, service, rule description, level, and MITRE ATT&CK columns."
      />

      <H2 id="columns">The alert table</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Column</th>
              <th scope="col">Content</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Time</td><td>Alert time in the selected time zone</td></tr>
            <tr><td>Source IP</td><td>Source address. Host events show the agent&apos;s address with a <Ui en="local">lokal</Ui> tag.</td></tr>
            <tr><td>City, Country</td><td>GeoIP result, or your server&apos;s location for internal sources</td></tr>
            <tr><td>Service</td><td>Service guessed from the rule description, with its usual port, for example <code>SSH:22</code></td></tr>
            <tr><td>Rule Description</td><td>The Wazuh rule description</td></tr>
            <tr><td>Level</td><td>Wazuh rule level, colored by tier</td></tr>
            <tr><td>MITRE ATT&amp;CK</td><td>Technique names attached by the Wazuh rule, or <code>-</code></td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Select <strong>Time</strong>, <strong>Source IP</strong>, <strong>Country</strong>,{" "}
        <strong>Service</strong>, or <strong>Level</strong> in the header to sort; select again to reverse.
      </p>
      <Callout tone="note">
        The table holds the alerts loaded for the current time range, up to the alert limit (1,000 by default). Repeated non-critical alerts are summarized in a notice above the table.
        Searching and filtering work on those alerts only. To reach further back, change the range or the limit
        in <DocLink to="settings">Settings</DocLink>.
      </Callout>

      <H2 id="search">Search</H2>
      <Screenshot
        src={search}
        alt="Search box containing ssh, a result line reading Menampilkan 185 hasil untuk ssh, and a suggestion list with SSH as a service and several sshd rule descriptions."
        caption="Typing shows suggestions for services, attack types, levels, and rule descriptions found in the data."
      />
      <p>
        Press <Kbd>/</Kbd> anywhere to jump to the search box. The search matches, without regard to case, the rule
        description, service, source IP, country, city, destination IP, agent name, rule level, rule ID, and
        ATT&amp;CK technique names and IDs. The quick chips under the box (SSH, Brute Force, SQL Injection, FTP,
        RDP, Web Scanning) fill in common searches. The result count appears above the table as{" "}
        <Ui en="Showing N results for …">Menampilkan N hasil untuk …</Ui>.
      </p>

      <H2 id="filters">Filters from other pages</H2>
      <p>
        Selecting a severity tile, a country, a source, a technique, or a tactic elsewhere opens this page with a
        filter. Active filters appear as pills above the table; remove one with its <code>×</code>, or all with{" "}
        <Ui en="Clear all filters">Hapus semua filter</Ui>. The tiles at the top then count only the filtered
        alerts, and the first tile reads <Ui en="Filter result">Hasil filter</Ui> with the unfiltered total next
        to it.
      </p>
      <Screenshot
        src={filtered}
        alt="Security alerts filtered to critical severity: a filter pill Severity: Critical, the first tile reading 17 Hasil filter dari 262, and a table of brute-force and web-attack alerts."
        caption="Filtered to Critical by selecting the Critical tile."
      />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Pill</th>
              <th scope="col">Matches</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>level</code></td><td>Severity</td><td><code>critical</code>, <code>high</code>, <code>medium</code>, or <code>low</code></td></tr>
            <tr><td><code>ip</code></td><td>IP</td><td>Exact source address</td></tr>
            <tr><td><code>country</code></td><td>Negara</td><td>Exact country name</td></tr>
            <tr><td><code>service</code></td><td>Service</td><td>Exact service, for example <code>SSH</code></td></tr>
            <tr><td><code>mitre</code></td><td>Teknik</td><td>Technique name or ID</td></tr>
            <tr><td><code>tactic</code></td><td>Taktik</td><td>Tactic name</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="alert-detail">Alert detail</H2>
      <p>Select a row to open <Ui>Log Detail</Ui> below the table.</p>
      <Screenshot
        src={detail}
        alt="Log Detail panel for a critical alert at rule level 12: time, source IP 192.0.2.201, location Ashburn, United States, service OTHER, destination, agent web-01, rule ID 31106, technique T1190 Exploit Public-Facing Application, tactic Initial Access, rule description, and the full access-log line."
        caption="Detail of a critical web attack. The service shows OTHER because the rule description does not name a protocol."
      />
      <ul>
        <li>
          <strong>Fields:</strong> time, source IP, location, service, destination (the server&apos;s address),
          agent with its ID, rule ID, ATT&amp;CK techniques with IDs, tactics, and the rule description.
        </li>
        <li>
          <strong>Full log:</strong> the original event line as Wazuh received it. This is the most reliable
          field when you need to know exactly what happened.
        </li>
        <li>
          <strong><Ui en="Investigate IP">Selidiki IP</Ui></strong> opens the source on the Penyerang page. It is
          hidden for host events, which have no source address.
        </li>
        <li>
          <strong><Ui en="JAGAD analysis">Analisis JAGAD</Ui></strong> opens JAGAD limited to this source&apos;s
          alerts.
        </li>
      </ul>
      <p>
        The open alert is part of the URL (<code>?id=…</code>), so a link to it opens the same alert, as long as
        it is still within the recipient&apos;s loaded range.
      </p>

      <H2 id="example">Example: follow up a brute-force alert</H2>
      <Steps>
        <Step title="Narrow to critical alerts">
          <p>On the Overview, select the <Ui>Critical</Ui> tile. Security alerts opens with the Severity: Critical filter.</p>
        </Step>
        <Step title="Read the alert">
          <p>
            Select an alert such as <q>sshd: brute force trying to get access to the system</q>. Check the agent,
            then read the full log to see the user names being tried.
          </p>
        </Step>
        <Step title="Look at the source">
          <p>
            Select <Ui>Selidiki IP</Ui> to see when the source started, which services and agents it targeted, and
            how its activity developed. See <DocLink to="attackers">Threat investigation</DocLink>.
          </p>
        </Step>
        <Step title="Act in Wazuh">
          <p>
            SENTINEL does not block anything. Respond with Wazuh active response, a firewall rule, or changes on
            the targeted host, then watch the source&apos;s activity stop on the same page.
          </p>
        </Step>
      </Steps>

      <H3 id="severity-reference">Severity reference</H3>
      <p>
        Tiers follow the Wazuh rule level: Critical 9+, High 7–8, Medium 5–6, Low 3–4. See{" "}
        <DocLink to="how-it-works" hash="severity">Severity levels</DocLink> for examples.
      </p>
    </>
  );
}
