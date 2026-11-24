import settings from "@/assets/screenshots/settings.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

export default function Settings() {
  return (
    <>
      <p>
        <Ui en="Settings">Pengaturan</Ui> holds display preferences. They are stored in the current browser only.
        They do not change the server, Wazuh, or what other users see. Server configuration is done with
        environment variables; see the <DocLink to="configuration">Configuration reference</DocLink>.
      </p>

      <Screenshot
        src={settings}
        priority
        alt="Pengaturan page with sections Data & pembaruan (refresh interval, time range, alert limit), Tampilan (time zone), Integrasi (Wazuh dashboard URL), and the start of Status sistem and Shortcut keyboard."
      />

      <H2 id="options">Options</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Setting</th>
              <th scope="col">Choices</th>
              <th scope="col">Default</th>
              <th scope="col">Effect</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><Ui en="Automatic refresh interval">Interval pembaruan otomatis</Ui></td>
              <td>5, 10, 30, 60 seconds, or Manual</td>
              <td>5 seconds</td>
              <td>How often new alerts are fetched in Real alerts mode. Manual fetches only when you select the refresh button in the top bar.</td>
            </tr>
            <tr>
              <td><Ui en="Data time range">Rentang waktu data</Ui></td>
              <td>1 hour, 6 hours, 1, 3, or 7 days</td>
              <td>1 day</td>
              <td>The window loaded for Overview, Security alerts, Penyerang, MITRE, and Agents. Reports have their own period.</td>
            </tr>
            <tr>
              <td><Ui en="Alert limit">Batas jumlah alert</Ui></td>
              <td>500, 1,000, 2,000</td>
              <td>1,000</td>
              <td>Newest alerts loaded per request. Higher values cover more of the range but make the map and table heavier.</td>
            </tr>
            <tr>
              <td><Ui en="Time zone">Zona waktu</Ui></td>
              <td>WIB (UTC+7), WITA (UTC+8), WIT (UTC+9)</td>
              <td>WIB</td>
              <td>Used by the clock and every timestamp shown on screen, including reports. CSV exports keep Wazuh&apos;s original timestamps.</td>
            </tr>
            <tr>
              <td><Ui en="Wazuh dashboard URL">URL Wazuh dashboard</Ui></td>
              <td>An <code>http://</code> or <code>https://</code> address</td>
              <td><code>https://&lt;same host&gt;/</code></td>
              <td>Target of the Wazuh dashboard link in the sidebar and on the Agents page. Select <Ui en="Save">Simpan</Ui> to apply.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <Ui en="Restore defaults">Kembalikan default</Ui> resets all five. Changes apply immediately.
      </p>
      <Callout tone="note" title="Choosing range and limit together">
        If the Overview shows <Ui en="limit">batas</Ui> next to the total, the limit ran out before the start of
        the range. Either raise the limit or shorten the range so that the numbers cover the whole period. The
        range also cannot reach past Wazuh&apos;s daily rotation of <code>alerts.json</code>.
      </Callout>

      <H2 id="system-status">System status</H2>
      <p><Ui en="System status">Status sistem</Ui> shows diagnostic values useful for troubleshooting:</p>
      <ul>
        <li><strong>Backend</strong> and <strong>Uptime backend</strong>: health check result and time since the backend started.</li>
        <li><strong><Ui en="Data last loaded">Data terakhir dimuat</Ui></strong>: time of the last successful fetch.</li>
        <li><strong><Ui en="alerts.json reading">Pembacaan alerts.json</Ui></strong>: lines and kilobytes read for the last request.</li>
        <li><strong><Ui en="Processing time">Waktu proses</Ui></strong>: backend time for that request, marked <code>(cache)</code> when answered from the cache.</li>
        <li><strong>Cache GeoIP</strong>: addresses in the cache, cache hits, and addresses resolved since the backend started.</li>
      </ul>

      <H3 id="settings-shortcuts">Keyboard shortcuts</H3>
      <p>
        The page lists the shortcuts: <Kbd>[</Kbd> sidebar, <Kbd>J</Kbd> JAGAD, <Kbd>/</Kbd> search, <Kbd>Esc</Kbd>{" "}
        close. See <DocLink to="interface" hash="shortcuts">Navigating the dashboard</DocLink>.
      </p>

      <H2 id="where-stored">Where preferences are stored</H2>
      <p>
        In the browser&apos;s <code>localStorage</code> for the dashboard&apos;s address. A private window, a different
        browser, or clearing site data starts again from the defaults, in Demo data mode. If storage is
        blocked, the dashboard still works with the defaults.
      </p>
    </>
  );
}
