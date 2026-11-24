import type { ReactNode } from "react";

import { DocLink, H2, H3 } from "@/components/docs/primitives";

type QA = { id: string; q: string; a: ReactNode };

const groups: { id: string; title: string; items: QA[] }[] = [
  {
    id: "scope",
    title: "Scope",
    items: [
      {
        id: "need-indexer",
        q: "Does SENTINEL need the Wazuh indexer, dashboard, or API?",
        a: (
          <p>
            No. It needs only the manager&apos;s <code>alerts.json</code> and, optionally, the agent registry. The lab
            runs the full Wazuh stack anyway, because the Wazuh dashboard is still the tool for history, compliance,
            and configuration.
          </p>
        ),
      },
      {
        id: "remote-manager",
        q: "Can SENTINEL run on a different machine from the Wazuh manager?",
        a: (
          <p>
            Only if that machine can read the alert file as a local path, for example through a shared volume. There
            is no network protocol for fetching alerts from a remote manager.
          </p>
        ),
      },
      {
        id: "changes-wazuh",
        q: "Does SENTINEL change anything in Wazuh?",
        a: <p>No. It opens the alert file and agent list read-only and has no Wazuh credentials.</p>,
      },
      {
        id: "response",
        q: "Can SENTINEL block an attacker?",
        a: (
          <p>
            No. Blocking and isolation are done by Wazuh active response, configured on the manager. SENTINEL shows
            the resulting alerts like any others.
          </p>
        ),
      },
      {
        id: "multiple-users",
        q: "Can several people have their own accounts?",
        a: (
          <p>
            Not in this build. There is one account from the backend configuration, without roles. Everyone who
            signs in shares it, and the sign-in history shows only addresses.
          </p>
        ),
      },
    ],
  },
  {
    id: "faq-data",
    title: "Data and accuracy",
    items: [
      {
        id: "counts-differ",
        q: "Why are the counts lower than in the Wazuh dashboard?",
        a: (
          <ul>
            <li>SENTINEL drops alerts below level 3 and a few noisy rule descriptions.</li>
            <li>It loads at most the alert limit (1,000 by default) per request, and summarizes repeated non-critical alerts instead of loading them all. Those still count in Total alert.</li>
            <li>It reads only the current <code>alerts.json</code>, which Wazuh rotates daily.</li>
            <li>The Wazuh dashboard may use another time zone or time range.</li>
          </ul>
        ),
      },
      {
        id: "missing-on-penyerang",
        q: "Why does an alert not appear on the Penyerang page?",
        a: (
          <p>
            Penyerang lists only alerts with a source address in the event. Sudo use, PAM messages, file integrity
            changes, and similar host events have none. They still appear in Security alerts, tagged{" "}
            <code>lokal</code>.
          </p>
        ),
      },
      {
        id: "wrong-country",
        q: "Why is an attacker shown in an unexpected country?",
        a: (
          <p>
            GeoIP reports where an address&apos;s network is registered or routed. VPNs, proxies, cloud providers, and
            mobile carriers often place an address far from the person using it. Pin known addresses with{" "}
            <DocLink to="configuration" hash="location-overrides">location overrides</DocLink> and do not attribute
            attacks from the map alone.
          </p>
        ),
      },
      {
        id: "service-other",
        q: "Why do web attacks show the service OTHER?",
        a: (
          <p>
            The service is guessed from words in the rule description. Descriptions such as{" "}
            <q>SQL injection attempt.</q> name no protocol, so they fall into OTHER. The rule ID and full log still
            tell you exactly what happened.
          </p>
        ),
      },
      {
        id: "history",
        q: "How far back can I look?",
        a: (
          <p>
            Up to 7 days can be requested, but only alerts still in the current <code>alerts.json</code> are read.
            With Wazuh&apos;s default daily rotation that is usually the current day. Use the Wazuh dashboard for older
            alerts.
          </p>
        ),
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and security",
    items: [
      {
        id: "what-leaves",
        q: "What leaves my network?",
        a: (
          <p>
            Public source addresses are sent to ip-api.com for GeoIP, over HTTP, unless cached or overridden.
            Browsers load map tiles from Esri and fonts from Google Fonts. AbuseIPDB and attack.mitre.org are
            contacted only when someone follows those links. Alert contents are never sent anywhere. See{" "}
            <DocLink to="how-it-works" hash="outbound">Outbound connections</DocLink>.
          </p>
        ),
      },
      {
        id: "internet",
        q: "Can I expose SENTINEL to the internet?",
        a: (
          <p>
            It is not designed for that. Keep it on the local network or behind a VPN, with HTTPS and a firewall
            rule limiting the port to administrators.
          </p>
        ),
      },
      {
        id: "stored",
        q: "Does SENTINEL keep a copy of my alerts?",
        a: (
          <p>
            No. The server keeps only the GeoIP cache. The browser keeps the session token and preferences; alerts
            exist in memory while the page is open, and in any CSV or PDF you save.
          </p>
        ),
      },
    ],
  },
  {
    id: "using",
    title: "Using SENTINEL",
    items: [
      {
        id: "jagad-ai",
        q: "Is JAGAD an AI model?",
        a: (
          <p>
            No. It is a rule-based panel in the browser that fills fixed text templates with counts from the loaded
            alerts. See <DocLink to="jagad">JAGAD assistant</DocLink>.
          </p>
        ),
      },
      {
        id: "without-wazuh",
        q: "Can I try SENTINEL without Wazuh?",
        a: (
          <p>
            Yes. Demo data mode works with no alert file. To try the real pipeline, point{" "}
            <code>ALERTS_JSON_PATH</code> at a file of alerts in Wazuh&apos;s JSON format; the screenshots in this
            documentation were made that way.
          </p>
        ),
      },
      {
        id: "language",
        q: "Is the dashboard available in English?",
        a: (
          <p>
            The interface uses Indonesian labels with standard English security terms. There is no language switch.{" "}
            <DocLink to="glossary">Interface labels</DocLink> translates every label.
          </p>
        ),
      },
      {
        id: "phone",
        q: "Does it work on a phone?",
        a: (
          <p>
            Yes. Below 768&nbsp;px the navigation moves behind a menu button and the tiles reflow into two columns.
            Wide tables scroll sideways.
          </p>
        ),
      },
    ],
  },
];

export default function Faq() {
  return (
    <>
      <p>Answers reflect dashboard build 2e59b5f-11. For step-by-step fixes see <DocLink to="troubleshooting">Troubleshooting</DocLink>.</p>
      {groups.map((group) => (
        <div key={group.id}>
          <H2 id={group.id}>{group.title}</H2>
          {group.items.map((item) => (
            <div key={item.id} className="docs-qa">
              <H3 id={item.id}>{item.q}</H3>
              {item.a}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
