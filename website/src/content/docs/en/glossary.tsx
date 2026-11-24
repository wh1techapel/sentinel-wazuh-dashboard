import { DocLink, H2 } from "@/components/docs/primitives";

type Entry = [label: string, meaning: string, where: string];

const sections: { id: string; title: string; entries: Entry[] }[] = [
  {
    id: "navigation",
    title: "Navigation and layout",
    entries: [
      ["Pantau", "Monitor (navigation group)", "Sidebar"],
      ["Selidiki", "Investigate (navigation group)", "Sidebar"],
      ["Analisis", "Analyze (navigation group)", "Sidebar"],
      ["Penyerang", "Attackers", "Sidebar, page title"],
      ["Laporan", "Reports", "Sidebar, page title"],
      ["Pengaturan", "Settings", "Sidebar, page title"],
      ["Sistem", "System (breadcrumb group of Settings)", "Top bar"],
      ["Sumber data", "Data source", "Sidebar"],
      ["Semua sumber", "All sources", "Sidebar, source menu"],
      ["Data contoh", "Sample data (demo mode scope)", "Sidebar"],
      ["Mode data", "Data mode", "Source menu"],
      ["Sumber", "Source", "Source menu"],
      ["Keluar", "Sign out", "Sidebar"],
      ["Ciutkan / Lebarkan sidebar", "Collapse / expand sidebar", "Sidebar button"],
      ["Buka menu", "Open menu", "Top bar on phones"],
    ],
  },
  {
    id: "status",
    title: "Status and time",
    entries: [
      ["Backend online / offline", "The SENTINEL backend answers / does not answer", "Sidebar"],
      ["Event terakhir … lalu", "Newest alert … ago", "Sidebar, Agents"],
      ["Tidak ada event dalam N jam", "No alerts in the last N hours", "Sidebar"],
      ["Mode demo · data contoh", "Demo mode, sample data", "Sidebar"],
      ["dtk / mnt / jam / hari lalu", "seconds / minutes / hours / days ago", "Everywhere"],
      ["memuat…", "loading…", "Top bar"],
      ["Koneksi ke backend terputus", "Connection to the backend lost", "Banner"],
      ["Zona waktu", "Time zone", "Clock, Settings"],
      ["WIB / WITA / WIT", "Western / Central / Eastern Indonesia Time (UTC+7 / +8 / +9)", "Clock, Settings"],
    ],
  },
  {
    id: "data-labels",
    title: "Data labels",
    entries: [
      ["Total alert", "Total alerts", "Tiles"],
      ["IP sumber", "Source IPs", "Tiles"],
      ["Negara", "Country / countries", "Tiles, filters"],
      ["batas", "limit reached", "Tiles"],
      ["Hasil filter dari N", "Filter result, out of N", "Tiles"],
      ["Negara asal teratas", "Top source countries", "Overview"],
      ["IP penyerang teratas", "Top attacker IPs", "Overview"],
      ["Aktivitas terbaru", "Recent activity", "Overview"],
      ["lokal", "local: host event without a source address", "Alert table"],
      ["Internal", "Address in a private or VPN range", "Penyerang"],
      ["Waktu", "Time", "Alert detail"],
      ["Lokasi", "Location", "Alert detail, Penyerang"],
      ["Taktik / Teknik", "Tactic / Technique", "Alert detail, filters"],
      ["Serangan", "Attacks (alert count)", "Penyerang"],
      ["Pertama / Terakhir", "First seen / Last seen", "Penyerang"],
      ["Aktivitas", "Activity over time", "Penyerang"],
      ["Service yang diserang", "Attacked services", "Penyerang"],
      ["Target (agent)", "Targeted agents", "Penyerang"],
      ["Event terbaru", "Latest events", "Penyerang"],
      ["Ringkasan sumber", "Source summary", "Penyerang"],
      ["Alur taktik serangan", "Attack tactic flow", "MITRE ATT&CK"],
      ["Teknik terdeteksi", "Detected techniques", "MITRE ATT&CK"],
      ["Sumber terdaftar", "Registered sources", "Agents"],
      ["IP dinamis", "Dynamic IP (registered as any)", "Agents"],
      ["Sumber aktif", "Active source (current scope)", "Agents"],
      ["Paling sering", "Most frequent", "Agents"],
      ["Aktivitas per sumber", "Activity per source", "Agents"],
      ["Ringkasan eksekutif", "Executive summary", "Reports"],
      ["Distribusi severity", "Severity distribution", "Reports"],
      ["Layanan yang diserang", "Attacked services", "Reports"],
      ["Rule Wazuh paling sering", "Most frequent Wazuh rules", "Reports"],
    ],
  },
  {
    id: "action-labels",
    title: "Actions",
    entries: [
      ["Masuk", "Sign in", "Sign-in screen"],
      ["Tampilkan / Sembunyikan", "Show / hide (password)", "Sign-in screen"],
      ["Hapus filter / Hapus semua filter", "Clear filter / clear all filters", "Security alerts"],
      ["Selidiki IP", "Investigate IP", "Alert detail, map"],
      ["Analisis JAGAD", "Analyze with JAGAD", "Alert detail, Penyerang"],
      ["Lihat semua alert", "See all alerts", "Penyerang"],
      ["Salin IP / Tersalin", "Copy IP / Copied", "Penyerang"],
      ["Pantau di peta", "Watch on the map (scope to this agent)", "Agents"],
      ["Lihat alert", "See alerts", "Agents"],
      ["Status koneksi di Wazuh", "Connection status in Wazuh", "Agents"],
      ["Beralih ke Real alerts", "Switch to Real alerts", "Agents (demo mode)"],
      ["Buat ulang", "Rebuild", "Reports"],
      ["Unduh CSV", "Download CSV", "Reports"],
      ["Cetak / PDF", "Print / PDF", "Reports"],
      ["Simpan / Tersimpan", "Save / Saved", "Settings"],
      ["Kembalikan default", "Restore defaults", "Settings"],
      ["Mulai Analisis", "Start analysis", "JAGAD"],
      ["Saran", "Suggestions", "JAGAD"],
    ],
  },
  {
    id: "settings-labels",
    title: "Settings",
    entries: [
      ["Data & pembaruan", "Data and refresh", "Settings"],
      ["Interval pembaruan otomatis", "Automatic refresh interval", "Settings"],
      ["Rentang waktu data", "Data time range", "Settings"],
      ["Batas jumlah alert", "Alert limit", "Settings"],
      ["Tampilan", "Display", "Settings"],
      ["Integrasi", "Integration", "Settings"],
      ["Status sistem", "System status", "Settings"],
      ["Pembacaan alerts.json", "alerts.json reading", "Settings"],
      ["Waktu proses", "Processing time", "Settings"],
      ["detik / jam / hari", "seconds / hours / days", "Settings"],
    ],
  },
];

export default function Glossary() {
  return (
    <>
      <p>
        The dashboard is labeled in Indonesian. This list gives the meaning of each label and where it appears.
        Standard security terms such as <i>alert</i>, <i>severity</i>, and <i>agent</i> are used as they are. For
        concepts such as host events and severity tiers, see <DocLink to="how-it-works">How SENTINEL works</DocLink>.
      </p>
      {sections.map((section) => (
        <div key={section.id}>
          <H2 id={section.id}>{section.title}</H2>
          <div className="docs-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Label</th>
                  <th scope="col">Meaning</th>
                  <th scope="col">Where</th>
                </tr>
              </thead>
              <tbody>
                {section.entries.map(([label, meaning, where]) => (
                  <tr key={label}>
                    <td lang="id"><span className="docs-ui">{label}</span></td>
                    <td>{meaning}</td>
                    <td>{where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}
