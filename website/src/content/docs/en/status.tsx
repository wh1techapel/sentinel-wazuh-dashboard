import type { ReactNode } from "react";

import { Callout, DocLink, H2, Status } from "@/components/docs/primitives";
import type { Status as StatusKind } from "@/content";
import { documentedBuild } from "@/content/docs/nav";

type Row = [item: string, status: StatusKind, note: ReactNode];

const rows: Row[] = [
  ["Overview, Security alerts, Penyerang, MITRE ATT&CK, Agents, Reports, Settings", "available", <>In build {documentedBuild.version}, running in the lab. Built by the installer from the public repository.</>],
  ["Single-page dashboard (map, alert table, JAGAD, demo mode)", "available", <>Public repository, commit {documentedBuild.upstreamCommit}.</>],
  ["JAGAD rule-based analysis panel", "available", <>Rule-based; see <DocLink to="jagad">limitations</DocLink>.</>],
  ["CSV export and print / PDF reports", "available", <>Reports page.</>],
  ["Running from source", "available", <>Development servers; see <DocLink to="installation" hash="from-source">Installation</DocLink>.</>],
  ["Container deployment with HTTPS", "labTested", <>Running next to Wazuh {documentedBuild.wazuh} in Docker. Build files in the public repository (<code>installer/payload</code>).</>],
  ["Response to threats", "planned", <>Would be provided by Wazuh active response, not by SENTINEL. Not enabled on the current lab stack.</>],
  [
    "setup.sh installer",
    "labTested",
    <>
      Validated in disposable test servers (fresh, partial, installed and conflicting hosts). In the public
      repository under <code>installer/</code>; not yet run on a production server. See <DocLink to="setup-script">Install with setup.sh</DocLink>.
    </>,
  ],
];

const gaps: [string, string][] = [
  ["Agent connection status", "The Agents page shows alert activity only, not whether an agent is connected."],
  ["Alert history", "Only the current alerts.json is read; Wazuh's rotated archives are not."],
  ["User accounts", "One shared administrator account; no roles, no per-user audit."],
  ["Interface language", "Indonesian labels only; no language switch."],
  ["Service detection", "Guessed from the rule description; many web rules show OTHER."],
];

export default function ReleaseStatus() {
  return (
    <>
      <p>
        SENTINEL is in early development and has been validated in a laboratory environment, not in production.
        This page separates what is available from what is lab-tested only and what is planned.
      </p>

      <H2 id="component-status">Components</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Status</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([item, status, note]) => (
              <tr key={item}>
                <td>{item}</td>
                <td><Status status={status} /></td>
                <td>{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2 id="known-limitations">Known limitations</H2>
      <p>These are properties of the current build, documented on the relevant pages:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">Limitation</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map(([area, text]) => (
              <tr key={area}>
                <td>{area}</td>
                <td>{text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Callout tone="status" title="No dates">
        We do not publish dates for items in development. They are released when they have been tested outside our
        laboratory.
      </Callout>
    </>
  );
}
