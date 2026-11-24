import mobileNavigation from "@/assets/screenshots/mobile-navigation.webp";
import mobileOverview from "@/assets/screenshots/mobile-overview.webp";
import sidebar from "@/assets/screenshots/sidebar-full.webp";
import topbar from "@/assets/screenshots/overview-topbar.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

export default function Interface() {
  return (
    <>
      <p>
        Every page shares the same frame: a sidebar for navigation and data source, a top bar for status and
        global actions, and the page content. All pages read the same set of loaded alerts, so numbers agree
        across pages.
      </p>

      <H2 id="sidebar">Sidebar</H2>
      <div className="docs-split">
        <Screenshot
          src={sidebar}
          alt="The full SENTINEL sidebar: wordmark, data source switcher, navigation groups Pantau, Selidiki and Analisis, then Wazuh dashboard, Pengaturan, the status block, and the signed-in user."
          caption="The sidebar at desktop width."
        />
        <div>
          <p>From top to bottom:</p>
          <ul>
            <li>
              <Ui en="Data source">Sumber data</Ui>: the mode (Real alerts or Demo data) and the scope (all
              sources or one agent). See <a href="#data-source">Data source</a>.
            </li>
            <li>
              <Ui en="Monitor">Pantau</Ui>: <DocLink to="overview">Overview</DocLink> and{" "}
              <DocLink to="security-alerts">Security alerts</DocLink>. The red badge counts critical alerts.
            </li>
            <li>
              <Ui en="Investigate">Selidiki</Ui>: <DocLink to="attackers">Penyerang</DocLink>,{" "}
              <DocLink to="mitre-attack">MITRE ATT&amp;CK</DocLink>, <DocLink to="agents">Agents</DocLink>.
            </li>
            <li>
              <Ui en="Analyze">Analisis</Ui>: <DocLink to="jagad">JAGAD AI</DocLink>, which opens a panel, and{" "}
              <DocLink to="reports">Laporan</DocLink> (Reports).
            </li>
            <li>
              <Ui>Wazuh dashboard</Ui>: opens the Wazuh dashboard in a new tab. The address is set in{" "}
              <DocLink to="settings">Settings</DocLink>.
            </li>
            <li>
              <Ui en="Settings">Pengaturan</Ui>.
            </li>
            <li>
              The status block: whether the backend answers, and how long ago the newest loaded alert happened.
            </li>
            <li>The signed-in user and the sign-out button.</li>
          </ul>
        </div>
      </div>
      <p>
        Press <Kbd>[</Kbd> or the button beside the wordmark to collapse the sidebar to an icon rail; hovering an
        icon shows its label. The choice is remembered.
      </p>

      <H2 id="top-bar">Top bar</H2>
      <Screenshot
        src={topbar}
        alt="Top bar with the breadcrumb Pantau > Overview, the LIVE indicator, the refresh button, the clock showing WIB, and the JAGAD AI button."
      />
      <ul>
        <li>
          <strong>Breadcrumb</strong>: group and page. A <Ui>Demo</Ui> badge appears here while demo data is
          shown.
        </li>
        <li>
          <strong>Status</strong>: the result of the latest backend health check, sent every 10 seconds.{" "}
          <Ui>LIVE</Ui> means it answered, <Ui>OFFLINE</Ui> that it did not answer within 5 seconds,{" "}
          <Ui>CHECKING</Ui> that the first check is still running. It reflects the SENTINEL backend, not Wazuh.
        </li>
        <li>
          <strong>Refresh</strong>: time since data was last loaded (<code>dtk</code> = seconds,{" "}
          <code>mnt</code> = minutes). Select it to reload now.
        </li>
        <li>
          <strong>Clock</strong>: current time in the selected Indonesian time zone. Select it to switch between
          WIB (UTC+7), WITA (UTC+8), and WIT (UTC+9). All timestamps in the dashboard follow this setting.
        </li>
        <li>
          <strong>JAGAD AI</strong>: opens or closes the <DocLink to="jagad">JAGAD panel</DocLink>.
        </li>
      </ul>

      <H2 id="data-source">Data source and scope</H2>
      <p>
        The data source applies to every page. In <Ui>Real alerts</Ui> mode you can narrow everything to one
        agent, for example to look only at a web server. The current scope is printed under the mode in the
        sidebar, for example <Ui en="All sources">Semua sumber</Ui> or <code>Local · demo-manager</code>.
      </p>
      <p>
        The agent list in this menu is only available in Real alerts mode. Demo data has no agents. See{" "}
        <DocLink to="how-it-works" hash="data-modes">Real alerts and demo data</DocLink>.
      </p>

      <H2 id="links">Shareable links</H2>
      <p>
        Every page and filter is part of the URL, so the browser&apos;s Back button works and a view can be
        bookmarked or sent to a colleague:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">URL</th>
              <th scope="col">Shows</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>/alerts?level=critical</code></td><td>Critical alerts only</td></tr>
            <tr><td><code>/alerts?ip=203.0.113.24&amp;service=SSH</code></td><td>SSH alerts from one address</td></tr>
            <tr><td><code>/alerts?q=sshd</code></td><td>Free-text search</td></tr>
            <tr><td><code>/attackers?ip=203.0.113.24</code></td><td>One source&apos;s history</td></tr>
            <tr><td><code>/attackers?country=Germany</code></td><td>Sources in one country</td></tr>
            <tr><td><code>/mitre?tactic=Credential%20Access</code></td><td>Techniques under one tactic</td></tr>
          </tbody>
        </table>
      </div>
      <Callout tone="note">
        A link carries the view, not the data. The recipient sees it with their own data source, scope, and
        time range, after signing in.
      </Callout>

      <H2 id="shortcuts">Keyboard shortcuts</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Key</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><Kbd>[</Kbd></td><td>Collapse or expand the sidebar</td></tr>
            <tr><td><Kbd>J</Kbd></td><td>Open or close JAGAD</td></tr>
            <tr><td><Kbd>/</Kbd></td><td>Go to Security alerts and focus the search box</td></tr>
            <tr><td><Kbd>Esc</Kbd></td><td>Close menus and the sidebar overlay</td></tr>
          </tbody>
        </table>
      </div>
      <p>Shortcuts are ignored while the cursor is in a text field.</p>

      <H2 id="small-screens">Tablets and phones</H2>
      <p>
        Below 1100&nbsp;px the sidebar shows as an icon rail and opens over the page. Below 768&nbsp;px it is
        hidden behind the menu button in the top bar, and the top bar keeps only the page title, the clock, and
        the JAGAD button.
      </p>
      <div className="docs-pair">
        <Screenshot
          src={mobileOverview}
          maxWidth={300}
          alt="SENTINEL Overview on a phone: menu button, page title, clock, six severity tiles in two columns, and the threat map."
          caption="Overview on a 390 px wide phone."
        />
        <Screenshot
          src={mobileNavigation}
          maxWidth={300}
          alt="The SENTINEL navigation opened over the Overview page on a phone."
          caption="The menu opened on a phone."
        />
      </div>

      <H3 id="offline-banner">When the backend is unreachable</H3>
      <p>
        If the health check fails, the indicator turns <Ui>OFFLINE</Ui> and a banner reads{" "}
        <Ui en="Connection to the backend lost">Koneksi ke backend terputus</Ui>. The data on screen stays but is
        no longer updated. See <DocLink to="troubleshooting" hash="backend-offline">Troubleshooting</DocLink>.
      </p>
    </>
  );
}
