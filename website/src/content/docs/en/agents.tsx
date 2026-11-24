import agents from "@/assets/screenshots/agent-monitoring.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Agents() {
  return (
    <>
      <p>
        The Agents page shows how much alert activity each Wazuh source produced in the current time range: the
        manager itself and every enrolled agent. Use it to see which machine is being targeted and to scope the
        whole dashboard to one machine.
      </p>

      <Callout tone="important" title="This page does not show connection status">
        SENTINEL reads the list of enrolled agents, not their live state. <Ui en="Last event">Event terakhir</Ui>{" "}
        is the time of the agent&apos;s newest alert, not a heartbeat. An agent can be disconnected and still show a
        recent event, or be healthy and show none. Check connection status in the Wazuh dashboard; the{" "}
        <Ui en="Connection status in Wazuh">Status koneksi di Wazuh</Ui> button opens it.
      </Callout>

      <Screenshot
        src={agents}
        priority
        alt="Agents page: 5 registered sources, 4 of which sent alerts in 24 hours; cards for demo-manager, web-01, db-01, lab-gateway and iot-node-01 with alert, critical and high counts, last event time, most frequent rule, and buttons Pantau di peta and Lihat alert."
        caption="Five sources. iot-node-01 is enrolled but produced no alert in the last 24 hours."
      />

      <H2 id="availability">Availability</H2>
      <p>
        The page needs <Ui>Real alerts</Ui>. In Demo data mode it shows a button to switch, because the sample
        alerts have no agents.
      </p>

      <H2 id="list-source">Where the list comes from</H2>
      <ul>
        <li>
          <strong>#000</strong> is the Wazuh manager, labeled <Ui>manager (local)</Ui> and named after the host the
          backend runs on. Alerts about the manager host itself are counted here.
        </li>
        <li>
          Every other card is a line of Wazuh&apos;s agent registry (<code>client.keys</code>): ID, name, and
          registered IP. An agent registered with <code>any</code> as its address shows{" "}
          <Ui en="dynamic IP">IP dinamis</Ui>.
        </li>
        <li>
          Agents removed in Wazuh disappear from the list. In the lab deployment the list is refreshed every 60
          seconds; reload the page to see a new agent.
        </li>
      </ul>
      <p>
        Agents are enrolled and managed in Wazuh, not in SENTINEL. Follow the{" "}
        <a href="https://documentation.wazuh.com/current/installation-guide/wazuh-agent/index.html" rel="noopener noreferrer">
          Wazuh agent installation guide
        </a>
        ; the new agent appears here once it is in the registry, and its alerts once it sends events that trigger
        rules.
      </p>

      <H2 id="cards">Agent cards</H2>
      <ul>
        <li><strong>Name and ID</strong>, with the registered address.</li>
        <li><strong>Alert, Critical, High</strong>: counts in the current time range.</li>
        <li>
          <strong>Status line:</strong> <Ui en="Last event N ago">Event terakhir … lalu</Ui> with a green dot, or{" "}
          <Ui en="No alerts in N hours">Tidak ada alert dalam N jam</Ui> with a grey dot.
        </li>
        <li><strong><Ui en="Most frequent">Paling sering</Ui>:</strong> the agent&apos;s most frequent rule description.</li>
        <li>
          <strong><Ui en="Watch on map">Pantau di peta</Ui></strong> scopes the dashboard to this agent and opens the
          Overview. <strong><Ui en="See alerts">Lihat alert</Ui></strong> does the same and opens Security alerts. The
          card of the scoped agent is marked <Ui en="Active source">Sumber aktif</Ui>.
        </li>
      </ul>
      <p>
        Return to all agents from <Ui en="Data source">Sumber data</Ui> in the sidebar by choosing{" "}
        <Ui en="All sources">Semua sumber</Ui>.
      </p>

      <H3 id="activity">Activity per source</H3>
      <p>
        Below the cards, <Ui en="Activity per source">Aktivitas per sumber</Ui> draws one row per agent with 48 bars
        across the time range, stacked by severity. It makes it easy to see whether two machines were hit at the
        same time.
      </p>

      <H2 id="troubleshooting">Troubleshooting</H2>
      <ul>
        <li>
          <strong>Only the manager is listed:</strong> the backend cannot read the agent list. Check{" "}
          <code>CLIENT_KEYS_PATH</code> and its permissions; see{" "}
          <DocLink to="configuration" hash="agent-list">Agent list</DocLink>.
        </li>
        <li>
          <strong>An agent shows no alerts:</strong> it may be idle, disconnected, or producing only events below
          level 3. Confirm in the Wazuh dashboard that the agent is active and that its events reach the manager.
        </li>
        <li>
          More cases in <DocLink to="troubleshooting" hash="agent-missing">Troubleshooting</DocLink>.
        </li>
      </ul>
    </>
  );
}
