import mitre from "@/assets/screenshots/mitre-attack.webp";
import mitreTactic from "@/assets/screenshots/mitre-attack-tactic.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function MitreAttack() {
  return (
    <>
      <p>
        The MITRE ATT&amp;CK page groups loaded alerts by the ATT&amp;CK tactics and techniques that Wazuh
        attached to them. It gives activity a shared vocabulary: <q>password guessing over SSH</q> instead of a
        list of rule IDs.
      </p>

      <H2 id="where-mappings-come-from">Where the mapping comes from</H2>
      <p>
        SENTINEL does not classify alerts itself. Many Wazuh rules carry an ATT&amp;CK mapping, and Wazuh writes
        it into each alert. SENTINEL reads those three lists and displays them:
      </p>
      <CodeBlock
        kind="file"
        title="Part of a Wazuh alert in alerts.json"
        code={`"rule": {
  "id": "5710",
  "level": 5,
  "description": "sshd: Attempt to login using a non-existent user",
  "mitre": {
    "id": ["T1110.001", "T1021.004"],
    "technique": ["Password Guessing", "SSH"],
    "tactic": ["Credential Access", "Lateral Movement"]
  }
}`}
      />
      <p>
        Consequences: an alert from a rule without a mapping appears here only in the{" "}
        <q>alerts without MITRE mapping</q> count, and custom rules show techniques only if you add a{" "}
        <code>&lt;mitre&gt;</code> block to them in Wazuh. Coverage is whatever your rule set provides; SENTINEL
        does not claim coverage of the ATT&amp;CK matrix.
      </p>

      <Screenshot
        src={mitre}
        priority
        alt="MITRE ATT&CK page: a summary of 9 techniques from 9 tactics and 51 unmapped alerts, a tactic strip with counts per tactic, and technique cards such as T1110.001 Password Guessing, T1190 Exploit Public-Facing Application, and T1110 Brute Force."
      />

      <H2 id="tactic-strip">Tactic strip</H2>
      <p>
        <Ui en="Attack tactic flow">Alur taktik serangan</Ui> shows the 14 Enterprise ATT&amp;CK tactics in their
        usual order, from Reconnaissance to Impact, with the number of alerts in each. Darker cells hold more
        alerts; tactics with none are dimmed and cannot be selected. Any tactic name outside the 14 is appended at
        the end.
      </p>
      <p>
        An alert is counted once under every tactic it lists, so the tactic counts add up to more than the number
        of alerts. Select a tactic to limit the technique cards to it; the selection is kept in the URL (
        <code>?tactic=…</code>).
      </p>
      <Screenshot
        src={mitreTactic}
        alt="The MITRE page with Credential Access selected: the tactic cell is highlighted and the cards show techniques under Credential Access, with links Lihat alert taktik ini and Semua taktik."
        caption="Credential Access selected. Lihat alert taktik ini (see this tactic's alerts) opens Security alerts filtered to the tactic."
      />

      <H2 id="technique-cards">Technique cards</H2>
      <p>Techniques are sorted by alert count. Each card shows:</p>
      <ul>
        <li>the technique ID and the highest severity tier among its alerts;</li>
        <li>the technique name;</li>
        <li>the number of alerts, distinct source addresses, and time of the latest alert;</li>
        <li>up to two of the most frequent addresses;</li>
        <li>the tactics the technique appeared under.</li>
      </ul>
      <p>
        Select a card to open Security alerts filtered to that technique. The arrow icon opens the technique on
        attack.mitre.org in a new tab.
      </p>

      <H2 id="mitre-interpretation">Interpreting the page</H2>
      <ul>
        <li>
          <strong>A technique means a rule matched, not that the technique succeeded.</strong> Hundreds of{" "}
          <q>Password Guessing</q> alerts usually mean failed attempts. Read the alerts and the full log before
          concluding anything.
        </li>
        <li>
          <strong>One alert can name several techniques.</strong> Wazuh&apos;s SSH rules map to both Password
          Guessing (T1110.001) and SSH (T1021.004), so those two cards often have identical counts.
        </li>
        <li>
          <strong>Addresses on a card can include host events.</strong> For alerts without a source address, such
          as sudo or file integrity changes, the address shown is the agent&apos;s own.
        </li>
        <li>
          <strong>Watch the later tactics.</strong> Activity under Persistence, Privilege Escalation, or Impact on
          your own hosts usually deserves attention before high-volume Credential Access noise from outside.
        </li>
      </ul>

      <H3 id="empty-states">Empty states</H3>
      <p>
        <Ui en="No MITRE ATT&CK mapping yet">Belum ada pemetaan MITRE ATT&amp;CK</Ui> means alerts exist in the range
        but none of their rules carries a mapping. See <DocLink to="how-it-works" hash="read">the alert pipeline</DocLink>{" "}
        for what the range includes.
      </p>
      <Callout tone="note">
        ATT&amp;CK and MITRE ATT&amp;CK are registered trademarks of The MITRE Corporation. SENTINEL is not affiliated
        with MITRE.
      </Callout>
    </>
  );
}
