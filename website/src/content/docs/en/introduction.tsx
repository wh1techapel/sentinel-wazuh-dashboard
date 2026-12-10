import overview from "@/assets/screenshots/overview-dashboard.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, Status, Ui } from "@/components/docs/primitives";
import { documentedBuild, type DocSlug } from "@/content/docs/nav";

const startHere: { slug: DocSlug; title: string; body: string }[] = [
  { slug: "requirements", title: "Check the requirements", body: "Host, Wazuh version, ports, and browser." },
  { slug: "installation", title: "Install SENTINEL", body: "From source, or the container setup used in the lab." },
  { slug: "first-sign-in", title: "Sign in for the first time", body: "Switch from sample data to your own alerts." },
  { slug: "overview", title: "Read the Overview page", body: "What each number, marker, and panel means." },
  { slug: "troubleshooting", title: "Fix a problem", body: "Offline backend, empty map, missing agents." },
  { slug: "status", title: "See what is not finished", body: "Installer, published source, and known limits." },
];

export default function Introduction() {
  return (
    <>
      <p>
        SENTINEL is a self-hosted web dashboard for{" "}
        <a href="https://wazuh.com/" rel="noopener noreferrer">
          Wazuh
        </a>
        . It reads the alerts that a Wazuh manager has already produced and arranges them around the first
        questions in an investigation: how serious is it, where does it come from, which technique does it
        look like, and which system is affected.
      </p>

      <Screenshot
        src={overview}
        priority
        alt="SENTINEL Overview page with six severity tiles, a world map with attack paths to the monitored server in Purwokerto, and panels for top countries, top attacker IPs, and recent activity."
        caption={
          <>
            The Overview page. All screenshots in this documentation were captured from dashboard build{" "}
            {documentedBuild.version} reading a demonstration <code>alerts.json</code>. Public addresses in
            them come from the RFC 5737 documentation ranges and do not belong to real hosts.
          </>
        }
      />

      <H2 id="capabilities">What SENTINEL does</H2>
      <ul>
        <li>
          <strong>Summarizes severity.</strong> Totals for critical, high, and medium alerts, distinct source
          IPs, and source countries, refreshed every few seconds. See <DocLink to="overview">Overview</DocLink>.
        </li>
        <li>
          <strong>Maps where activity comes from.</strong> Public source addresses are located with a GeoIP
          service and drawn as paths to your server.
        </li>
        <li>
          <strong>Makes alerts searchable.</strong> A filterable alert list with the rule, level, service,
          location, ATT&amp;CK technique, and the original log line. See{" "}
          <DocLink to="security-alerts">Security alerts</DocLink>.
        </li>
        <li>
          <strong>Groups alerts for investigation</strong> by source IP (<DocLink to="attackers">Threat investigation</DocLink>),
          by ATT&amp;CK tactic and technique (<DocLink to="mitre-attack">MITRE ATT&amp;CK</DocLink>), and by Wazuh
          agent (<DocLink to="agents">Agents</DocLink>).
        </li>
        <li>
          <strong>Explains the current picture</strong> with JAGAD, a rule-based panel that turns the loaded
          alerts into a risk score, summaries, and generic hardening suggestions. See{" "}
          <DocLink to="jagad">JAGAD assistant</DocLink>.
        </li>
        <li>
          <strong>Produces reports</strong> for 24 hours, 3 days, or 7 days, as a printable page, a PDF through
          the browser, or a CSV file. See <DocLink to="reports">Reports</DocLink>.
        </li>
      </ul>

      <H2 id="relationship-with-wazuh">Relationship with Wazuh</H2>
      <p>
        SENTINEL is a presentation layer. It depends on Wazuh for everything that produces an alert, and it
        never writes to Wazuh.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Task</th>
              <th scope="col">Handled by</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Collecting logs and events from servers, endpoints, and network devices</td>
              <td>Wazuh agents and syslog input</td>
            </tr>
            <tr>
              <td>Decoding events, matching rules, assigning the alert level, tagging ATT&amp;CK techniques</td>
              <td>Wazuh manager</td>
            </tr>
            <tr>
              <td>Indexing, long-term search, compliance and vulnerability views</td>
              <td>Wazuh indexer and Wazuh dashboard</td>
            </tr>
            <tr>
              <td>Blocking an address or isolating a host</td>
              <td>Wazuh active response</td>
            </tr>
            <tr>
              <td>Reading the newest alerts and presenting them by severity, source, technique, and agent</td>
              <td>SENTINEL</td>
            </tr>
            <tr>
              <td>Placing public source addresses on a map</td>
              <td>SENTINEL, using the ip-api.com GeoIP service</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="important" title="SENTINEL does not detect anything">
        If an event does not produce a Wazuh alert, SENTINEL cannot show it. Detection quality depends
        entirely on your Wazuh agents, decoders, and rules. SENTINEL is not a replacement for the Wazuh
        dashboard either: use it for a fast, focused view of recent activity, and the Wazuh dashboard for
        search across history, compliance, and configuration.
      </Callout>

      <H2 id="who-it-is-for">Who it is for</H2>
      <ul>
        <li>
          <strong>Educational laboratories</strong> that run attack exercises and want students to see the
          monitoring side: the alert, its source, the technique, and the affected host.
        </li>
        <li>
          <strong>Small organizations and server administrators</strong> with one Wazuh manager who want a
          readable summary without learning every screen of a full SIEM.
        </li>
      </ul>
      <p>
        It is not built for multi-tenant SOC work: there is one administrator account, no roles, no case
        management, and no storage of its own. See the <DocLink to="faq">FAQ</DocLink> for details.
      </p>

      <H2 id="about-this-documentation">About this documentation</H2>
      <ul>
        <li>
          <strong>Build.</strong> Pages describe dashboard build <code>{documentedBuild.version}</code>, which
          is upstream commit <code>{documentedBuild.upstreamCommit}</code> plus the patches used in the IoT
          Shield laboratory, running next to Wazuh {documentedBuild.wazuh}. Behavior was checked against that
          source code.
        </li>
        <li>
          <strong>Interface language.</strong> The dashboard uses Indonesian labels. This documentation shows
          each label as it appears, followed by its meaning, for example <Ui en="Attackers">Penyerang</Ui>.
          All labels are listed in <DocLink to="glossary">Interface labels</DocLink>.
        </li>
        <li>
          <strong>Status labels.</strong> <Status status="available" /> means present in the documented build.{" "}
          <Status status="labTested" /> means exercised in our laboratory only.{" "}
          <Status status="inDevelopment" /> means not available yet.
        </li>
      </ul>
      <Callout tone="status" title="Source availability">
        The interface documented here is in the public repository: the installer builds it from commit{" "}
        <code>{documentedBuild.upstreamCommit}</code> plus its patches, and the <code>main</code> branch carries
        newer code. See <DocLink to="status">Release status</DocLink>.
      </Callout>

      <H2 id="start-here">Where to start</H2>
      <ul className="docs-cards not-prose">
        {startHere.map((item) => (
          <li key={item.slug}>
            <DocLink to={item.slug}>
              <span className="docs-card-title">{item.title}</span>
              <span className="docs-card-body">{item.body}</span>
            </DocLink>
          </li>
        ))}
      </ul>
    </>
  );
}
