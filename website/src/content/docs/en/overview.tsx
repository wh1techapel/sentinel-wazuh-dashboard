import overview from "@/assets/screenshots/overview-dashboard.webp";
import panels from "@/assets/screenshots/overview-panels.webp";
import statistics from "@/assets/screenshots/overview-statistics.webp";
import threatMap from "@/assets/screenshots/threat-map.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Overview() {
  return (
    <>
      <p>
        The Overview is the start page. It answers three questions at a glance: how serious is current activity,
        where does it come from, and what happened most recently. Every element links to a page with more detail.
      </p>

      <Screenshot
        src={overview}
        priority
        alt="SENTINEL Overview with severity tiles (262 total, 17 critical, 13 high, 227 medium, 12 source IPs, 10 countries), the threat map, and the start of three summary panels."
        caption="The Overview in Real alerts mode, all sources, last 24 hours."
      />

      <H2 id="statistics">Severity tiles</H2>
      <Screenshot
        src={statistics}
        alt="Six tiles: 262 Total alert, 17 Critical, 13 High, 227 Medium, 12 IP sumber, 10 Negara."
      />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tile</th>
              <th scope="col">Counts</th>
              <th scope="col">Opens</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><Ui en="Total alerts">Total alert</Ui></td>
              <td>All loaded alerts in the time range, after the noise filter</td>
              <td>Security alerts</td>
            </tr>
            <tr>
              <td><Ui>Critical</Ui>, <Ui>High</Ui>, <Ui>Medium</Ui></td>
              <td>Alerts per tier: level 9+, 7–8, and 5–6. Low (3–4) is included in the total only.</td>
              <td>Security alerts filtered to that tier</td>
            </tr>
            <tr>
              <td><Ui en="Source IPs">IP sumber</Ui></td>
              <td>Distinct source addresses. Host events without a source IP are excluded.</td>
              <td>Penyerang</td>
            </tr>
            <tr>
              <td><Ui en="Countries">Negara</Ui></td>
              <td>Distinct source countries that GeoIP could resolve. Internal sources count as your server&apos;s country.</td>
              <td>Penyerang</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="important" title={'When "batas" appears next to the total'}>
        <Ui en="limit">batas</Ui> means the alert limit was reached before the start of the time range, so older
        alerts in the range were not loaded and every number on the page is a lower bound. Raise the limit or
        shorten the range in <DocLink to="settings">Settings</DocLink>.
      </Callout>

      <H2 id="threat-map">Threat map</H2>
      <Screenshot
        src={threatMap}
        alt="World map titled Threat Monitor, with source markers in Ashburn, Amsterdam, Frankfurt, Sao Paulo, Mumbai, Hanoi, Seoul and Tokyo, and colored paths converging on the server marker in Purwokerto."
        caption="Each marker is one source address. The number on the marker's tag is how many alerts it caused."
      />
      <ul>
        <li>
          <strong>Source markers.</strong> One marker per source IP, colored by the highest severity that source
          reached, at the location GeoIP returned. At most 40 sources are drawn, highest severity first.
        </li>
        <li>
          <strong>Paths</strong> run from each source to the <strong>server marker</strong>, which sits at the
          position set by <code>SERVER_LAT</code> and <code>SERVER_LON</code> and is labeled with{" "}
          <code>SERVER_CITY</code> and the server&apos;s address.
        </li>
        <li>
          <strong>Internal sources and host events</strong> have no outside location and are placed on the server
          marker. Sources GeoIP could not resolve are not drawn.
        </li>
        <li>
          <strong>Select a marker</strong> to see the source&apos;s IP, location, targeted agent, service, rule
          description, and ATT&amp;CK technique. From there, <Ui en="Investigate this IP">Selidiki IP ini</Ui>{" "}
          opens the source on the <DocLink to="attackers">Penyerang</DocLink> page.
        </li>
        <li>
          <strong>Controls:</strong> <code>+</code> and <code>−</code> zoom; <Ui>Global</Ui> shows the whole world;{" "}
          <Ui>Fit attacks</Ui> frames every drawn source; <Ui>Zoom target</Ui> centers on the server.
        </li>
      </ul>
      <p>
        In Real alerts mode, new alerts appear on the map as they arrive, with a short animation along their
        path. With <q>reduce motion</q> enabled in your operating system, paths and markers are drawn without
        moving pulses.
      </p>
      <Callout tone="warning" title="A marker is not the attacker's location">
        GeoIP places an address where its network is registered or routed. VPNs, proxies, cloud hosting, and
        mobile networks often put it in another city or country than the person using it. Treat the map as a
        picture of network origins, not of people.
      </Callout>
      <p>
        Map tiles are loaded by your browser from Esri. If the background stays empty, see{" "}
        <DocLink to="troubleshooting" hash="map-tiles">Troubleshooting</DocLink>.
      </p>

      <H2 id="panels">Summary panels</H2>
      <Screenshot
        src={panels}
        alt="Three panels: Negara asal teratas listing Germany, Singapore, Netherlands, Vietnam, India; IP penyerang teratas listing five source addresses with alert counts; Aktivitas terbaru listing the six newest alerts."
      />
      <H3 id="top-countries">Top source countries</H3>
      <p>
        <Ui en="Top source countries">Negara asal teratas</Ui> lists the five countries with the most alerts, with
        the number of distinct addresses under each. The bar color is the highest severity from that country.
        Select a country to see its sources on the Penyerang page.
      </p>
      <H3 id="top-ips">Top attacker IPs</H3>
      <p>
        <Ui en="Top attacker IPs">IP penyerang teratas</Ui> lists the five most active source addresses with their
        location. Select one to open its history.
      </p>
      <H3 id="recent-activity">Recent activity</H3>
      <p>
        <Ui en="Recent activity">Aktivitas terbaru</Ui> shows the six newest alerts with source, service, and age.
        Select one to open it in Security alerts.
      </p>
    </>
  );
}
