import type { Locale } from "../types";

/**
 * Words of the documentation's own frame (sidebar, search, page header, callouts, code blocks…),
 * in both languages. Small and free of page copy, so client components may import it; the page
 * bodies live in en/ and id/.
 */
export type DocsUi = {
  meta: {
    /** Title template for docs pages, e.g. "%s · SENTINEL docs". */
    titleTemplate: string;
    /** Full title of the docs home. */
    homeTitle: string;
  };
  /** Breadcrumb and mobile bar label. */
  docs: string;
  backToSite: string;
  navLabel: string;
  sidebarLabel: string;
  breadcrumbLabel: string;
  /** "Applies to dashboard build {build} · Wazuh {wazuh}" */
  appliesTo: string;
  pagerLabel: string;
  previous: string;
  next: string;
  onThisPage: string;
  anchorLabel: string;
  /** Accessible name of a wide table that scrolls sideways: "Table: {heading}". */
  table: string;
  menu: { open: string; close: string };
  search: {
    button: string;
    dialogLabel: string;
    placeholder: string;
    close: string;
    results: string;
    resultsList: string;
    /** "Type to search {count} pages and their sections, for example" */
    hint: string;
    examples: [string, string, string];
    or: string;
    /** "No page or section matches" (followed by the query in quotes). */
    noMatch: string;
    keys: string;
  };
  callout: { note: string; important: string; warning: string; status: string };
  summary: { purpose: string; prerequisites: string; result: string };
  problem: { symptoms: string; causes: string; diagnose: string; resolve: string; verify: string };
  code: {
    command: string;
    output: string;
    file: string;
    copy: string;
    copied: string;
    copyCommand: string;
    copyFile: string;
  };
  screenshot: { enlarge: string; close: string };
};

export const docsUi: Record<Locale, DocsUi> = {
  en: {
    meta: { titleTemplate: "%s · SENTINEL docs", homeTitle: "Documentation · SENTINEL docs" },
    docs: "Docs",
    backToSite: "Back to the SENTINEL website",
    navLabel: "Documentation navigation",
    sidebarLabel: "Documentation",
    breadcrumbLabel: "Breadcrumb",
    appliesTo: "Applies to dashboard build {build} · Wazuh {wazuh}",
    pagerLabel: "Previous and next pages",
    previous: "Previous",
    next: "Next",
    onThisPage: "On this page",
    anchorLabel: "Link to this section",
    table: "Table",
    menu: { open: "Open documentation menu", close: "Close documentation menu" },
    search: {
      button: "Search docs",
      dialogLabel: "Search the documentation",
      placeholder: "Search pages and sections",
      close: "Close search",
      results: "Search results",
      resultsList: "Results",
      hint: "Type to search {count} pages and their sections, for example",
      examples: ["setup.sh", "certificate", "alerts.json"],
      or: "or",
      noMatch: "No page or section matches",
      keys: "↑ ↓ to choose · Enter to open · Esc to close",
    },
    callout: { note: "Note", important: "Important", warning: "Warning", status: "Development status" },
    summary: { purpose: "Purpose", prerequisites: "Prerequisites", result: "Result" },
    problem: {
      symptoms: "Symptoms",
      causes: "Possible causes",
      diagnose: "Diagnose",
      resolve: "Resolve",
      verify: "Verify",
    },
    code: {
      command: "Command",
      output: "Expected output",
      file: "File",
      copy: "Copy",
      copied: "Copied",
      copyCommand: "Copy command",
      copyFile: "Copy file content",
    },
    screenshot: { enlarge: "Enlarge screenshot", close: "Close enlarged screenshot" },
  },
  id: {
    meta: { titleTemplate: "%s · Dokumentasi SENTINEL", homeTitle: "Dokumentasi SENTINEL" },
    docs: "Dokumentasi",
    backToSite: "Kembali ke situs SENTINEL",
    navLabel: "Navigasi dokumentasi",
    sidebarLabel: "Dokumentasi",
    breadcrumbLabel: "Jejak navigasi",
    appliesTo: "Berlaku untuk build dashboard {build} · Wazuh {wazuh}",
    pagerLabel: "Halaman sebelumnya dan berikutnya",
    previous: "Sebelumnya",
    next: "Berikutnya",
    onThisPage: "Di halaman ini",
    anchorLabel: "Tautan ke bagian ini",
    table: "Tabel",
    menu: { open: "Buka menu dokumentasi", close: "Tutup menu dokumentasi" },
    search: {
      // Fits the sidebar button on one line beside the Ctrl K hint ("Cari dokumentasi" wraps).
      button: "Cari halaman",
      dialogLabel: "Cari di dokumentasi",
      placeholder: "Cari halaman dan bagian",
      close: "Tutup pencarian",
      results: "Hasil pencarian",
      resultsList: "Hasil",
      hint: "Ketik untuk mencari di {count} halaman beserta bagian-bagiannya, misalnya",
      examples: ["setup.sh", "sertifikat", "alerts.json"],
      or: "atau",
      noMatch: "Tidak ada halaman atau bagian yang cocok dengan",
      keys: "↑ ↓ untuk memilih · Enter untuk membuka · Esc untuk menutup",
    },
    callout: { note: "Catatan", important: "Penting", warning: "Peringatan", status: "Status pengembangan" },
    summary: { purpose: "Tujuan", prerequisites: "Prasyarat", result: "Hasil" },
    problem: {
      symptoms: "Gejala",
      causes: "Kemungkinan penyebab",
      diagnose: "Diagnosis",
      resolve: "Perbaikan",
      verify: "Pemeriksaan",
    },
    code: {
      command: "Perintah",
      output: "Keluaran yang diharapkan",
      file: "Berkas",
      copy: "Salin",
      copied: "Tersalin",
      copyCommand: "Salin perintah",
      copyFile: "Salin isi berkas",
    },
    screenshot: { enlarge: "Perbesar tangkapan layar", close: "Tutup tangkapan layar" },
  },
};
