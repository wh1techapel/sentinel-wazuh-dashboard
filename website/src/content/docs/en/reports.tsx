import controls from "@/assets/screenshots/report-controls.webp";
import reports from "@/assets/screenshots/reports.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, GuideSummary, H2, Step, Steps, Ui } from "@/components/docs/primitives";

const csvColumns =
  "timestamp,level,severity,rule_id,rule_description,source_ip,source_country,source_city,service,port,mitre_id,mitre_technique,mitre_tactic,agent_id,agent_name,destination_ip";

export default function Reports() {
  return (
    <>
      <p>
        <Ui en="Reports">Laporan</Ui> builds a one-page security summary for a fixed period. It is designed to be
        printed or saved as PDF for periodic reviews, and its underlying alerts can be exported as CSV.
      </p>

      <Screenshot
        src={reports}
        priority
        alt="Laporan page: period buttons 24 jam, 3 hari, 7 hari, buttons Buat ulang, Unduh CSV and Cetak / PDF, and a report titled Ringkasan ancaman 24 jam with period, source, author, an executive summary, severity tiles, and an hourly trend chart."
      />

      <H2 id="generate">Generate a report</H2>
      <GuideSummary
        purpose="Produce a dated summary of alerts for a period and keep it as PDF or CSV."
        prerequisites={[
          <>Real alerts selected, with the scope you want to report on (all sources or one agent).</>,
        ]}
        result="A report on screen, a PDF saved through the browser, and optionally a CSV file of the alerts."
      />
      <Screenshot
        src={controls}
        alt="Report controls: period selector with 24 jam selected, and buttons Buat ulang, Unduh CSV, and Cetak / PDF."
      />
      <Steps>
        <Step title="Choose the period">
          <p>
            <Ui en="24 hours">24 jam</Ui>, <Ui en="3 days">3 hari</Ui>, or <Ui en="7 days">7 hari</Ui>. The report is
            rebuilt immediately. It uses the source scope from the sidebar, not the time range from Settings.
          </p>
        </Step>
        <Step title="Check the notices">
          <p>
            A yellow notice appears when the report hit the read limit of 5,000 alerts, meaning the beginning of
            the period is missing. Another appears in demo mode.
          </p>
        </Step>
        <Step title="Save it">
          <p>
            <Ui en="Print / PDF">Cetak / PDF</Ui> opens the browser&apos;s print dialog. Choose{" "}
            <q>Save as PDF</q> as the printer. The print layout uses A4 with 12&nbsp;mm margins and hides the
            dashboard around the report.
          </p>
        </Step>
        <Step title="Export the alerts (optional)">
          <p>
            <Ui en="Download CSV">Unduh CSV</Ui> downloads every alert in the report, newest first.{" "}
            <Ui en="Rebuild">Buat ulang</Ui> reloads the data, for example before printing.
          </p>
        </Step>
      </Steps>
      <Callout tone="warning" title="3-day and 7-day periods">
        Reports read the same <code>alerts.json</code> as the rest of the dashboard. Because Wazuh rotates that file
        daily, a 3-day or 7-day report contains only alerts since the last rotation unless your manager is
        configured otherwise. Check the period line and the trend chart before relying on a longer report. See{" "}
        <DocLink to="how-it-works" hash="read">The alert pipeline</DocLink>.
      </Callout>

      <H2 id="contents">Report contents</H2>
      <ol>
        <li><strong>Header:</strong> period with time zone, source (<q>Real alerts · scope</q>), creation time, and the user who created it.</li>
        <li><strong><Ui en="Executive summary">Ringkasan eksekutif</Ui>:</strong> a generated paragraph with totals per tier, the most active source, the most targeted service, and the most frequent technique, plus the six tiles.</li>
        <li><strong>Trend:</strong> alerts per hour (24 hours), per 3 hours (3 days), or per 6 hours (7 days), stacked by severity.</li>
        <li><strong>Severity distribution</strong> and <strong>attacked services</strong>.</li>
        <li><strong>Top 10 source IPs</strong> with location, alert count, highest level, services, and last seen.</li>
        <li><strong>Source countries</strong> and <strong>ATT&amp;CK techniques</strong> (top 8 each).</li>
        <li><strong>Most frequent Wazuh rules</strong> (top 10) with rule ID, description, level, and count.</li>
        <li><strong>Per source (agent)</strong>: alerts, critical, high, and last event per agent.</li>
        <li><strong>Footer:</strong> the severity scale and the number of alerts analyzed.</li>
      </ol>

      <H2 id="csv">CSV export</H2>
      <p>
        The file is named <code>sentinel-alerts-&lt;period&gt;-&lt;date-time&gt;.csv</code>, for example{" "}
        <code>sentinel-alerts-24h-2026-11-03-06-42.csv</code>. It has one row per alert and these columns:
      </p>
      <CodeBlock kind="file" title="CSV header" code={csvColumns} />
      <p>
        <code>timestamp</code> is the value Wazuh wrote, with its UTC offset, and the date in the file name is in
        UTC. Fields with several values, such as <code>mitre_id</code>, are joined with <code>; </code> in one cell.
        Cells that start with <code>=</code>, <code>+</code>, <code>-</code>, or <code>@</code> get a leading{" "}
        <code>&apos;</code> so spreadsheet programs do not run attacker-controlled text as a formula. The file
        contains source addresses and log descriptions; handle it as security data.
      </p>

      <H2 id="report-interpretation">Reading a report</H2>
      <ul>
        <li>The report describes alerts Wazuh raised, not confirmed incidents. A high count can be harmless scanning.</li>
        <li>Compare the trend chart with the period line: an empty first part of the chart usually means the data starts later than the period, not that it was quiet.</li>
        <li>Countries come from GeoIP and describe networks, not attackers.</li>
        <li>For a regular review, generate the report at the same time of day with the same scope so periods are comparable.</li>
      </ul>
      <p>
        In Demo data mode the period buttons are disabled and the report is labeled <q>(demo)</q>.
      </p>
    </>
  );
}
