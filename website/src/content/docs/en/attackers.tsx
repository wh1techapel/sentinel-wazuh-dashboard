import detail from "@/assets/screenshots/attacker-detail.webp";
import attackers from "@/assets/screenshots/threat-investigation.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Attackers() {
  return (
    <>
      <p>
        <Ui en="Attackers">Penyerang</Ui> groups the loaded alerts by source address. Use it to tell a persistent
        source from background noise and to read one source&apos;s history in a single place.
      </p>

      <Screenshot
        src={attackers}
        priority
        alt="Penyerang page: a summary sentence, country chips, a table of 12 source addresses with location, attack count, level, service and last seen, a source summary card, and the detail panel for 203.0.113.24 in Frankfurt."
        caption="Penyerang with 203.0.113.24 selected."
      />

      <H2 id="what-counts">What counts as a source</H2>
      <p>
        Only alerts with a source address in the event are grouped here. Host events, such as sudo use, PAM
        messages, or file integrity changes, have no source address and are left out; the sentence at the top
        says how many were excluded. A source with an address in a private, loopback, or carrier-grade NAT range
        is tagged <Ui>Internal</Ui>.
      </p>

      <H2 id="source-list">Source list</H2>
      <ul>
        <li>
          <strong>Country chips</strong> under the summary filter the list to one of the ten busiest countries.{" "}
          <Ui en="All countries">Semua negara</Ui> clears it. The number on each chip is the count of addresses.
        </li>
        <li>
          <strong>Search</strong> (<Ui en="Search IP, city, country">Cari IP, kota, negara</Ui>) matches part of an
          address, city, or country.
        </li>
        <li>
          <strong>Columns:</strong> IP, <Ui en="Location">Lokasi</Ui>, <Ui en="Attacks">Serangan</Ui> (alert count),{" "}
          Level (highest tier and level), Service (two most frequent), <Ui en="Last">Terakhir</Ui> (last seen).
          Sort by Serangan, Level, or Terakhir from the header.
        </li>
        <li>
          <strong><Ui en="Source summary">Ringkasan sumber</Ui></strong> below the list shows the top countries and
          the most attacked services. Selecting a country filters the list.
        </li>
      </ul>
      <p>
        Without a selection the busiest source is shown on the right. The selected address is part of the URL, for
        example <code>/attackers?ip=203.0.113.24</code>.
      </p>

      <H2 id="source-detail">Source detail</H2>
      <div className="docs-split">
        <Screenshot
          src={detail}
          maxWidth={360}
          alt="Detail of source 203.0.113.24: Frankfurt, Germany; Critical level 10; 103 attacks, 11 critical, first seen 2 Nov 17.47, last 1 hour ago; an activity bar chart; service SSH; techniques Password Guessing, SSH, Brute Force; target agent web-01; six recent events; and buttons Lihat semua alert, Analisis JAGAD, Salin IP, AbuseIPDB."
        />
        <div>
          <ul>
            <li><strong>Header:</strong> address, GeoIP location, and highest severity with its level.</li>
            <li>
              <strong>Counters:</strong> total alerts, critical alerts, <Ui en="first">Pertama</Ui> and{" "}
              <Ui en="last">Terakhir</Ui> seen.
            </li>
            <li>
              <strong><Ui en="Activity">Aktivitas</Ui>:</strong> alerts over time in about 24 bars, stacked by
              severity, from the first sighting (or one hour ago) to now. Bursts and pauses are easy to spot.
            </li>
            <li>
              <strong>Services, ATT&amp;CK techniques, and target agents</strong> with counts. Select a service or
              technique to list the matching alerts.
            </li>
            <li><strong><Ui en="Latest events">Event terbaru</Ui>:</strong> the six newest alerts from this source.</li>
          </ul>
          <H3 id="attacker-actions">Actions</H3>
          <ul>
            <li><Ui en="See all alerts">Lihat semua alert</Ui>: Security alerts filtered to this address.</li>
            <li><Ui en="JAGAD analysis">Analisis JAGAD</Ui>: JAGAD limited to this source&apos;s alerts.</li>
            <li>
              <Ui en="Copy IP">Salin IP</Ui>: copies the address. Browsers allow this only on HTTPS or{" "}
              <code>localhost</code>.
            </li>
            <li>
              <Ui>AbuseIPDB</Ui>: opens the address on abuseipdb.com in a new tab, for public addresses only. This
              sends the address to that site.
            </li>
          </ul>
        </div>
      </div>

      <H2 id="attacker-interpretation">Interpreting what you see</H2>
      <ul>
        <li>
          <strong>Many alerts in short bursts from one address</strong>, mostly on one service, is the typical
          pattern of automated password guessing. Compare the first and last seen times with your change log.
        </li>
        <li>
          <strong>Few alerts spread over many addresses</strong> in one country is often a scanning service or a
          botnet; one source on its own may matter less than the total.
        </li>
        <li>
          <strong>An Internal source</strong> is a device inside your network or VPN. In a lab this is often the
          attacking machine of an exercise; outside a lab it deserves attention.
        </li>
      </ul>
      <Callout tone="warning" title="Location is an estimate">
        GeoIP describes where an address is registered or routed, not where a person is. VPNs, proxies, cloud
        hosts, and mobile carriers routinely move an address to another city or country. Do not attribute an
        attack to a country or organization from the map alone.
      </Callout>
      <p>
        Counts depend on the loaded range and limit. A source missing from the list may simply be older than the
        time range; see <DocLink to="settings">Settings</DocLink>.
      </p>
    </>
  );
}
