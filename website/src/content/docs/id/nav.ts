import type { DocGroup } from "../nav";

/**
 * Judul dan deskripsi satu kalimat setiap halaman dokumentasi, dikelompokkan seperti di sidebar.
 * Slug dan urutannya sama dengan en/nav.ts dan docSlugs di ../routes.ts (dicek oleh skrip indeks
 * pencarian). Isi tiap halaman ada di sebelah berkas ini, satu modul per slug.
 *
 * Gaya bahasa dokumentasi:
 * - Sapaan "Anda", kalimat utuh dan lugas. Isi dan fakta sama persis dengan versi Inggris.
 * - Label dashboard ditulis persis seperti di layar (Penyerang, Sumber data, Real alerts, Critical).
 * - Istilah teknis yang juga dipakai dashboard tetap dalam bentuk aslinya: alert, event, agent,
 *   rule, decoder, severity, Wazuh manager, host, container, port, log, endpoint, build.
 *   Nama halaman dashboard juga: Overview, Security alerts, MITRE ATT&CK, Agents.
 * - Padanan baku: pemasangan (installation), pengaturan (settings), konfigurasi, sertifikat,
 *   tangkapan layar, pemecahan masalah, kebutuhan sistem, peta ancaman, IP sumber, browser.
 */
export const docGroups: DocGroup[] = [
  {
    title: "Memulai",
    pages: [
      {
        slug: "",
        title: "Pengantar",
        description:
          "Apa itu SENTINEL, apa yang dilakukannya dengan alert Wazuh Anda, dan apa yang tetap menjadi tugas Wazuh.",
      },
      {
        slug: "how-it-works",
        title: "Cara kerja SENTINEL",
        description:
          "Perjalanan sebuah alert dari Wazuh manager sampai ke dashboard, dan aturan yang diterapkan di sepanjang jalan.",
      },
      {
        slug: "requirements",
        title: "Kebutuhan sistem",
        description: "Kebutuhan host, perangkat lunak, jaringan, dan browser untuk menjalankan SENTINEL.",
      },
      {
        slug: "setup-script",
        title: "Memasang dengan setup.sh",
        description:
          "Pemasang yang memeriksa host, memakai ulang yang sudah berfungsi, memasang yang belum ada, dan berhenti jika ada konflik.",
      },
    ],
  },
  {
    title: "Pemasangan dan pengaturan",
    pages: [
      {
        slug: "installation",
        title: "Pemasangan",
        description:
          "Cara pemasangan yang tersedia saat ini, apa saja yang dipasang oleh masing-masing, dan cara memeriksanya.",
      },
      {
        slug: "configuration",
        title: "Referensi konfigurasi",
        description:
          "Variabel lingkungan, penetapan lokasi manual, aturan masuk, dan pengaturan akses jaringan.",
      },
      {
        slug: "first-sign-in",
        title: "Masuk pertama kali",
        description: "Buka dashboard, masuk, lalu beralih dari data contoh ke alert Wazuh Anda.",
      },
    ],
  },
  {
    title: "Memakai dashboard",
    pages: [
      {
        slug: "interface",
        title: "Navigasi dashboard",
        description:
          "Sidebar, bilah atas, pemilih sumber data, tautan yang bisa dibagikan, dan pintasan keyboard.",
      },
      {
        slug: "overview",
        title: "Overview",
        description: "Jumlah alert per severity, peta ancaman, dan panel ringkasan di halaman awal.",
      },
      {
        slug: "security-alerts",
        title: "Security alerts",
        description: "Cari, saring, urutkan, dan buka setiap alert beserta baris log aslinya.",
      },
      {
        slug: "attackers",
        title: "Investigasi ancaman",
        description:
          "Halaman Penyerang: alert dikelompokkan menurut IP sumber dan negara, dengan riwayat setiap sumber.",
      },
      {
        slug: "mitre-attack",
        title: "MITRE ATT&CK",
        description:
          "Cara SENTINEL menampilkan taktik dan teknik ATT&CK yang dipasangkan oleh rule Wazuh pada alert.",
      },
      {
        slug: "agents",
        title: "Agents",
        description: "Aktivitas alert per agent Wazuh, serta apa yang bisa dan tidak bisa disimpulkan dari halaman ini.",
      },
      {
        slug: "jagad",
        title: "Asisten JAGAD",
        description:
          "Panel analisis bawaan yang berbasis aturan: topik, skor risiko, dan keterbatasannya.",
      },
      {
        slug: "reports",
        title: "Laporan",
        description: "Buat ringkasan siap cetak untuk satu periode, ekspor alert ke CSV, atau simpan sebagai PDF.",
      },
      {
        slug: "settings",
        title: "Pengaturan",
        description: "Preferensi per browser untuk pembaruan otomatis, rentang waktu, batas alert, dan zona waktu.",
      },
    ],
  },
  {
    title: "Operasional dan referensi",
    pages: [
      {
        slug: "troubleshooting",
        title: "Pemecahan masalah",
        description:
          "Gejala, penyebab, langkah diagnosis, dan perbaikan untuk masalah yang pernah ditemui di lapangan.",
      },
      {
        slug: "faq",
        title: "Tanya jawab",
        description: "Pertanyaan spesifik seputar data, akurasi, privasi, dan cakupan.",
      },
      {
        slug: "api",
        title: "Referensi API",
        description: "Endpoint HTTP yang dipakai dashboard, beserta format permintaan dan responsnya.",
      },
      {
        slug: "glossary",
        title: "Label antarmuka",
        description: "Arti setiap label berbahasa Indonesia di dashboard, dan di mana label itu muncul.",
      },
      {
        slug: "status",
        title: "Status pengembangan",
        description: "Apa yang sudah tersedia, apa yang baru diuji di lab, dan apa yang masih direncanakan.",
      },
    ],
  },
];
