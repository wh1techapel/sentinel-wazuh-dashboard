import intro from "@/assets/screenshots/jagad-intro.webp";
import jagad from "@/assets/screenshots/jagad-ai.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

const topics: [chip: string, shows: string, words: string][] = [
  ["Risk Score", "The 0–100 score with a gauge and a short explanation", "risk, skor"],
  ["Serangan", "Alerts per service, as a chart", "serang, distribusi, attack, vektor"],
  ["Negara", "Alerts per source country", "negara, geo, country, asal, dari mana"],
  ["MITRE", "The most frequent ATT&CK techniques", "mitre, teknik, taktik, att&ck"],
  ["Brief", "A written summary of totals, top service, country, and technique", "brief, ringkas, analisis, summary"],
  ["Saran", "A list of hardening suggestions", "saran, rekomendasi, langkah, tips, mitigasi, hardening"],
  ["Timeline", "The newest alerts in time order", "timeline, terbaru, recent, terakhir"],
  ["Severity", "Alerts per severity tier with what each tier usually means", "severity, keparahan, tingkat, level"],
];

export default function Jagad() {
  return (
    <>
      <p>
        JAGAD (<i>Jaringan Analisis Garda Ancaman Digital</i>) is a chat-style panel that describes the alerts
        currently loaded in the dashboard: a risk score, distributions, the latest events, and suggested
        next steps.
      </p>

      <Callout tone="important" title="What JAGAD is, and is not">
        JAGAD is <strong>rule-based</strong>. It runs entirely in your browser, counts the loaded alerts, and fills
        fixed Indonesian text templates with the results. It does not use a language model or any external AI
        service, it does not read data beyond what the dashboard already loaded, and it takes no action on your
        systems. Despite the <Ui>JAGAD AI</Ui> label, treat it as a summary generator, not as an analyst.
      </Callout>

      <H2 id="open">Opening JAGAD</H2>
      <ul>
        <li>
          From anywhere: <Ui>JAGAD AI</Ui> in the sidebar or top bar, or the <Kbd>J</Kbd> key. JAGAD then describes
          everything in the current data source and scope.
        </li>
        <li>
          From a source: <Ui en="JAGAD analysis">Analisis JAGAD</Ui> in an alert&apos;s detail or on the Penyerang
          page. JAGAD then describes only that address&apos;s alerts; the context is shown in the panel header.
        </li>
      </ul>
      <p>
        Each time JAGAD opens, an introduction screen comes first. Select{" "}
        <Ui en="Start analysis">Mulai Analisis</Ui> or <Ui>SKIP</Ui> to continue to the panel.
      </p>
      <Screenshot
        src={intro}
        alt="JAGAD introduction screen with the JAGAD name, the line Jaringan Analisis Garda Ancaman Digital, a Mulai Analisis button, the number of detected events, and a SKIP button."
        caption="The introduction screen. The number under the button is the count of alerts JAGAD will describe."
      />

      <H2 id="panel">The panel</H2>
      <Screenshot
        src={jagad}
        alt="JAGAD panel open beside the Overview: a status line with 262 events analyzed and the scope, a Risk Score answer reading 100 out of 100, Critical, with an explanation and a gauge, topic chips, and a question field."
        caption="JAGAD after selecting the Risk Score chip, on the demonstration data."
      />
      <p>
        Select a topic chip or type a question in the field at the bottom. Questions are answered by matching
        keywords, mostly Indonesian, so short questions work best.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Chip</th>
              <th scope="col">Shows</th>
              <th scope="col">Also triggered by</th>
            </tr>
          </thead>
          <tbody>
            {topics.map(([chip, shows, words]) => (
              <tr key={chip}>
                <td><Ui>{chip}</Ui></td>
                <td>{shows}</td>
                <td><code>{words}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Other recognized questions include the system status (<code>aman</code>, <code>status</code>), critical
        events (<code>critical</code>, <code>kritis</code>), SSH activity (<code>ssh</code>), and a specific address
        that appears in the data. Anything else gets a list of example questions.
      </p>

      <H2 id="risk-score">How the risk score is calculated</H2>
      <p>
        The score looks at attack signals in the last 60 minutes and is capped at 100. Host events without a source IP
        are ignored unless they are critical, so a noisy service does not read as an attack:
      </p>
      <CodeBlock
        kind="file"
        title="Risk score"
        code={`score = (35 + 7 × critical, up to 5, when any critical exists)
      + 4 × high (up to 5)
      + 0.5 × medium (up to 20)
      + 2.5 × each extra source IP (up to 4)
      + 5 × older critical in the loaded data (up to 3)

LOW < 20 ≤ MEDIUM < 45 ≤ HIGH < 70 ≤ CRITICAL`}
      />
      <p>
        The weights are fixed rules, not a model. A brute force in progress from one address scores about 46 (HIGH).
        With no recent attack signals the score stays low, whatever the total alert count.
      </p>

      <H2 id="limitations">Limitations</H2>
      <ul>
        <li>
          <strong>Fixed wording.</strong> Answers come from templates. Some say <q>24 jam terakhir</q> (last 24
          hours) whatever range is selected in Settings.
        </li>
        <li>
          <strong>Generic suggestions.</strong> <Ui en="Suggestions">Saran</Ui> picks from a fixed list based on the top
          service, the presence of RDP, MySQL, or critical alerts, and the number of countries. Suggestions such as
          geo-blocking or disabling SSH passwords are starting points to evaluate, not instructions to apply.
        </li>
        <li>
          <strong>No investigation of its own.</strong> JAGAD cannot see logs, configurations, or Wazuh state beyond
          the loaded alerts, and cannot confirm whether an attack succeeded.
        </li>
        <li>
          <strong>Indonesian only.</strong> Answers are in Indonesian.
        </li>
      </ul>
      <p>
        For the facts behind any answer, open the alerts themselves in{" "}
        <DocLink to="security-alerts">Security alerts</DocLink> or the source on the{" "}
        <DocLink to="attackers">Penyerang</DocLink> page.
      </p>

      <H3 id="close">Closing</H3>
      <p>
        Close JAGAD with its <code>×</code> button, the top bar button (<Ui>CLOSE</Ui> while open), or{" "}
        <Kbd>J</Kbd>. The conversation is not kept after closing.
      </p>
    </>
  );
}
