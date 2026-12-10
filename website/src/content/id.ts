import { site } from "./site";
import type { Dictionary } from "./types";

/*
 * Gaya bahasa, mengikuti pola matoaka.tech (dipelajari 11 Nov 2026) dengan nada SENTINEL:
 * - Judul pendek (3–7 kata). Sub-judul hero dua kalimat (±20 kata). Tombol 1–2 kata.
 * - Tiap bagian: satu kalimat pernyataan, lalu satu paragraf ±60 kata. Kartu: klaim pendek + satu kalimat detail.
 * - Halaman fitur: klaim, gambar, tiga paragraf (±30, ±25, ±10 kata), lalu fitur lainnya.
 * - Sapaan "Anda", istilah teknis dijelaskan saat pertama muncul, tanpa klaim berlebihan.
 * Fakta produk harus sama dengan en.ts dan dokumentasi: SENTINEL tidak mendeteksi atau memblokir sendiri,
 * JAGAD berbasis aturan, status masih diuji di laboratorium.
 */
export const id: Dictionary = {
  notFound: {
    title: "Halaman tidak ditemukan",
    body: "Alamat ini tidak cocok dengan halaman mana pun di situs ini. Mungkin halamannya sudah dipindah, atau tautannya tidak lengkap.",
    home: "Kembali ke beranda",
    docs: "Buka dokumentasi",
  },

  meta: {
    title: "SENTINEL: pemantauan keamanan yang mudah dipahami untuk pengguna Wazuh",
    description:
      "SENTINEL merapikan peringatan keamanan dari Wazuh menjadi satu tampilan yang jelas: seberapa serius, dari mana asalnya, dan apa yang perlu diperiksa lebih dulu. Berjalan di server Anda sendiri.",
    ogTitle: "SENTINEL: Security, without the noise.",
  },

  statusLabels: {
    available: "Tersedia",
    labTested: "Diuji di lab",
    inDevelopment: "Dalam pengembangan",
    planned: "Direncanakan",
  },

  a11y: {
    skipToContent: "Lewati ke konten utama",
    openMenu: "Buka menu",
    closeMenu: "Tutup menu",
    primaryNav: "Navigasi utama",
    home: "Beranda SENTINEL",
    footerNav: "Navigasi kaki halaman",
    backToTop: "Kembali ke atas",
  },

  language: {
    label: "Bahasa",
    names: { id: "Bahasa Indonesia", en: "English" },
  },

  nav: {
    items: [
      { kind: "section", label: "Video", id: "video" },
      { kind: "section", label: "Cara kerja", id: "how-it-works" },
      { kind: "section", label: "Fitur", id: "features" },
      { kind: "section", label: "Untuk siapa", id: "who-its-for" },
      { kind: "section", label: "Untuk Sekolah", id: "for-school" },
      { kind: "section", label: "Tanya jawab", id: "faq" },
      { kind: "route", label: "Dokumentasi", href: "/id/docs" },
    ],
    cta: "Minta demo",
  },

  hero: {
    eyebrow: "SENTINEL — Dashboard keamanan untuk Wazuh",
    titleLines: ["Security,", "without the noise."],
    lead: "Ribuan peringatan keamanan dari Wazuh, dirapikan dalam satu tampilan yang mudah dibaca. Anda langsung tahu mana yang penting, tanpa membaca catatan satu per satu.",
    points: [
      "Tingkat bahaya, asal serangan, dan kejadian terbaru dalam satu layar.",
      "Berjalan di server Anda sendiri, tanpa layanan cloud.",
      "Untuk sekolah, laboratorium, dan tim kecil tanpa tim keamanan khusus.",
    ],
    primaryCta: "Tonton video",
    secondaryCta: "Cara kerjanya",
    partnership: {
      label: "SENTINEL dan Wazuh",
      sentinelAlt: "SENTINEL",
      wazuhAlt: "Wazuh",
      note: "Dibangun di atas Wazuh, perangkat lunak keamanan open source. SENTINEL adalah proyek independen dan tidak berafiliasi dengan Wazuh, Inc.",
    },
    school: { label: "Proyek siswa dari", logoAlt: "SMK Telkom Purwokerto" },
  },

  film: {
    eyebrow: "Video",
    title: "Kenali SENTINEL dalam 90 detik.",
    body: "Masalah yang ingin kami bantu selesaikan, lalu SENTINEL yang sesungguhnya dengan data demonstrasi. Narasi berbahasa Indonesia, dengan subtitle Indonesia dan Inggris.",
    playLabel: "Putar video perkenalan SENTINEL",
    videoLabel: "Video perkenalan SENTINEL, 90 detik, dengan narasi berbahasa Indonesia",
    duration: "1 menit 32 detik",
    captionsNote: "Subtitle bisa diaktifkan lewat tombol CC di pemutar.",
    sourcesNote:
      "Angka BSSN dan kasus Bank Jambi dikutip dari sumber publik; SENTINEL tidak terkait dengan kasus tersebut. Dasbor memakai data demonstrasi.",
    transcript: {
      summary: "Baca transkrip",
      lines: [
        "Di Indonesia, BSSN mencatat ratusan juta anomali trafik pada 2023 dan 2024. Sepanjang 2025, jumlah yang terpantau mencapai sekitar 5,16 miliar anomali. Tidak semuanya merupakan serangan siber.",
        "Namun, dampak kejahatan siber bisa sangat nyata. Kasus pembobolan Bank Jambi menjadi salah satu pengingatnya.",
        "Ketika aktivitas jaringan terus berjalan, bagaimana kita bisa menemukan hal yang mencurigakan dengan lebih cepat, tanpa memeriksa catatan satu per satu?",
        "Perkenalkan, SENTINEL. Dashboard pemantauan keamanan yang membantu menyajikan informasi dalam satu tampilan yang lebih jelas.",
        "Setelah masuk, halaman Overview menampilkan ringkasan aktivitas dan kondisi sistem. Dari sini, Anda dapat menentukan bagian mana yang perlu diperiksa lebih lanjut.",
        "Saat ada aktivitas tidak biasa, SENTINEL membantu menelusuri catatan yang tersedia, memeriksa detailnya, dan memahami konteks yang perlu ditinjau. Melalui Security Alerts, peringatan dan informasi pendukung ditampilkan lebih terstruktur, sehingga pemeriksaan bisa dilakukan secara lebih terarah.",
        "JAGAD AI melengkapi pemantauan dengan gambaran kondisi berdasarkan pemeriksaan terprogram, untuk membantu Anda menentukan langkah analisis berikutnya.",
        "Karena keamanan seharusnya lebih mudah dipahami, bukan membuat Anda kewalahan. SENTINEL. Security, Without the Noise.",
      ],
    },
  },

  why: {
    eyebrow: "Mengapa SENTINEL",
    title: "Banyak data keamanan, sedikit kejelasan.",
    statement: "Peringatan yang penting mudah tenggelam di antara ribuan catatan rutin.",
    body: "Server dan perangkat jaringan mencatat aktivitasnya sepanjang hari. Wazuh membaca catatan itu dan memberi peringatan saat ada yang mencurigakan, misalnya percobaan masuk berulang dengan kata sandi yang salah. Namun peringatan datang terus-menerus, sementara sekolah, laboratorium, dan kantor kecil jarang punya tim keamanan khusus. Mereka butuh tampilan yang langsung menjawab: seberapa serius, dari mana asalnya, dan apa yang perlu diperiksa dulu.",
  },

  how: {
    eyebrow: "Cara kerja",
    title: "Wazuh mendeteksi, SENTINEL memperjelas.",
    lead: "Keduanya bekerja berpasangan di server Anda sendiri.",
    steps: [
      {
        title: "Wazuh mencatat",
        body: "Agen Wazuh di server dan perangkat Anda mengirim catatan aktivitas ke satu server pusat. Di sana, Wazuh menandai kejadian yang perlu diwaspadai.",
      },
      {
        title: "SENTINEL merapikan",
        body: "Peringatan dari Wazuh disusun dalam satu layar: tingkat bahaya, asal aktivitas di peta, dan kejadian terbaru. Tampilannya diperbarui sendiri setiap beberapa detik.",
      },
      {
        title: "Anda memutuskan",
        body: "Telusuri satu peringatan sampai ke detailnya, lalu tentukan langkah berikutnya. SENTINEL tidak bertindak sendiri; tindakan otomatis tetap diatur di Wazuh.",
      },
    ],
    video: {
      title: "Halaman Overview SENTINEL",
      meta: "Data demonstrasi",
      label:
        "Rekaman dasbor SENTINEL dengan data demonstrasi: peringatan baru masuk ke halaman Overview, penghitung dan peta ancaman diperbarui, lalu daftar Security alerts, detail sebuah peringatan kritis, dan halaman Penyerang.",
      play: "Putar rekaman dasbor",
      pause: "Jeda rekaman dasbor",
      caption: "Rekaman dari versi lab. Label tampilannya berbahasa Indonesia.",
      credits:
        "Rekaman demo dengan data demonstrasi, bukan insiden nyata · Format peringatan: Wazuh · Peta: Esri, HERE, Garmin, © kontributor OpenStreetMap · ID teknik: MITRE ATT&CK® · Lokasi: nilai demo tetap (instalasi nyata: ip-api.com)",
    },
  },

  features: {
    eyebrow: "Fitur",
    title: "Semua yang perlu dilihat, di satu tempat.",
    lead: "Lihat gambaran besarnya dulu, lalu masuk ke detail.",
    more: "Selengkapnya",
    items: [
      {
        slug: "overview",
        group: "Pantau",
        title: "Overview",
        body: "Satu layar, gambaran lengkap. Jumlah peringatan per tingkat bahaya, peta asal aktivitas, dan kejadian terbaru, diperbarui sendiri setiap beberapa detik.",
      },
      {
        slug: "security-alerts",
        group: "Pantau",
        title: "Security Alerts",
        body: "Semua peringatan, bisa dicari. Setiap kejadian tampil dengan waktu, asal, tingkat bahaya, dan penjelasannya, lengkap dengan catatan aslinya saat dibuka.",
      },
      {
        slug: "attackers",
        group: "Selidiki",
        title: "Penyerang",
        body: "Siapa yang terus mencoba. Aktivitas dikelompokkan menurut alamat asalnya dan dikaitkan dengan teknik serangan MITRE ATT&CK, istilah umum para praktisi keamanan.",
      },
      {
        slug: "jagad-ai",
        group: "Analisis",
        title: "JAGAD AI",
        body: "Ringkasan berbasis aturan. JAGAD menghitung skor risiko dan memberi saran pengamanan umum langsung di browser, tanpa model AI generatif.",
      },
      {
        slug: "reports",
        group: "Analisis",
        title: "Laporan",
        body: "Siap dicetak dan dibagikan. Ringkasan 24 jam, 3 hari, atau 7 hari bisa disimpan sebagai PDF, dan datanya diunduh sebagai CSV.",
      },
    ],
    docsCard: {
      title: "Dokumentasi teknis",
      body: "Panduan pemasangan, pengaturan, dan cara kerja setiap halaman untuk tim teknis. Tersedia dalam bahasa Indonesia dan Inggris.",
      label: "Buka dokumentasi",
    },
  },

  featurePages: {
    back: "Kembali",
    label: "Fitur",
    others: "Fitur lainnya",
    demo: "Minta demo",
    docs: "Dokumentasi teknis",
    pages: {
      overview: {
        title: "Overview",
        claim: "Satu layar, gambaran lengkap.",
        description:
          "Overview SENTINEL: jumlah peringatan per tingkat bahaya, peta asal aktivitas, dan kejadian terbaru dalam satu layar.",
        paragraphs: [
          "Overview adalah halaman pertama setelah masuk. Enam angka di bagian atas menunjukkan jumlah peringatan, berapa yang kritis, tinggi, dan sedang, serta berapa alamat dan negara asalnya.",
          "Di bawahnya, peta menampilkan asal setiap aktivitas yang menuju server Anda, disusul negara dan alamat paling aktif serta kejadian terbaru. Semuanya diperbarui sendiri setiap beberapa detik.",
          "Setiap angka dan daftar bisa diklik untuk langsung membuka detailnya.",
        ],
        imageAlt:
          "Halaman Overview SENTINEL dengan enam angka ringkasan, catatan peringatan berulang, peta ancaman dengan jalur dari berbagai negara menuju server di Purwokerto, dan menu samping.",
        imageCaption: "Overview dari versi lab, dengan data demonstrasi.",
      },
      "security-alerts": {
        title: "Security Alerts",
        claim: "Semua peringatan, bisa dicari.",
        description:
          "Security Alerts SENTINEL: daftar semua peringatan Wazuh yang bisa dicari, lengkap dengan detail dan catatan aslinya.",
        paragraphs: [
          "Security Alerts memuat semua peringatan yang sedang dimuat, dari yang terbaru. Tiap baris menunjukkan waktu, alamat dan negara asal, layanan yang disasar, penjelasan aturan Wazuh, tingkat bahaya, dan teknik serangannya.",
          "Ketik kata seperti “brute” atau “ssh” di kotak pencarian, atau pakai tombol cepat di bawahnya. Buka satu baris untuk membaca detail lengkap dan catatan aslinya.",
          "Peringatan rutin yang berulang diringkas, supaya yang penting tidak tertutup.",
        ],
        imageAlt:
          "Halaman Security Alerts dengan hasil pencarian “brute” untuk alamat 203.0.113.24, dan panel Log Detail yang menampilkan skenario, waktu, alamat, lokasi, layanan, agen, ID aturan, dan teknik MITRE.",
        imageCaption: "Security Alerts dari versi lab, dengan data demonstrasi.",
      },
      attackers: {
        title: "Penyerang",
        claim: "Siapa yang terus mencoba.",
        description:
          "Halaman Penyerang SENTINEL: peringatan dikelompokkan menurut alamat asal, lengkap dengan jejak aktivitas dan teknik serangannya.",
        paragraphs: [
          "Halaman Penyerang mengelompokkan peringatan menurut alamat asalnya. Daftarnya menunjukkan lokasi, jumlah serangan, tingkat tertinggi, layanan yang disasar, dan kapan terakhir terlihat.",
          "Pilih satu alamat untuk melihat jejaknya: kapan pertama dan terakhir muncul, grafik aktivitas, layanan dan perangkat yang disasar, serta teknik serangannya menurut MITRE ATT&CK.",
          "Kejadian lokal tanpa alamat asal, seperti penggunaan sudo, tidak dihitung di sini.",
        ],
        imageAlt:
          "Halaman Penyerang dengan daftar alamat sumber dan negaranya, serta panel detail untuk 203.0.113.24 di Frankfurt berisi jumlah serangan, grafik aktivitas, layanan yang disasar, dan teknik serangan.",
        imageCaption: "Penyerang dari versi lab, dengan data demonstrasi.",
      },
      "jagad-ai": {
        title: "JAGAD AI",
        claim: "Ringkasan berbasis aturan.",
        description:
          "JAGAD AI di SENTINEL: panel tanya-jawab berbasis aturan yang merangkum peringatan, menghitung skor risiko, dan memberi saran pengamanan.",
        paragraphs: [
          "JAGAD (Jaringan Analisis Garda Ancaman Digital) adalah panel tanya-jawab yang merangkum peringatan yang sedang dimuat: skor risiko, sebaran serangan, negara asal, teknik MITRE, kejadian terbaru, dan saran pengamanan.",
          "JAGAD bekerja dengan aturan terprogram langsung di browser Anda. JAGAD tidak memakai model bahasa atau layanan AI luar, tidak membaca data di luar dasbor, dan tidak mengambil tindakan apa pun.",
          "Anggap JAGAD sebagai pembuat ringkasan, bukan analis.",
        ],
        imageAlt:
          "Dasbor SENTINEL dengan panel JAGAD terbuka di samping Security Alerts. JAGAD menjawab skor risiko 73 dari 100, level kritis, dan menjelaskan bahwa skor dihitung dengan aturan terprogram, bukan model AI.",
        imageCaption: "JAGAD dari versi lab, dengan data demonstrasi.",
      },
      reports: {
        title: "Laporan",
        claim: "Siap dicetak dan dibagikan.",
        description:
          "Laporan SENTINEL: ringkasan keamanan satu halaman untuk 24 jam, 3 hari, atau 7 hari, bisa disimpan sebagai PDF atau CSV.",
        paragraphs: [
          "Laporan menyusun ringkasan keamanan satu halaman untuk 24 jam, 3 hari, atau 7 hari terakhir: ringkasan eksekutif, angka per tingkat bahaya, tren per jam, alamat dan negara paling aktif, serta teknik serangan terbanyak.",
          "Simpan sebagai PDF lewat tombol Cetak, atau unduh semua peringatannya sebagai CSV untuk diolah di spreadsheet.",
          "Wazuh mengganti berkas peringatannya setiap hari, jadi laporan 3 atau 7 hari bisa hanya berisi data sejak pergantian terakhir, kecuali pengaturan Wazuh Anda diubah.",
        ],
        imageAlt:
          "Halaman Laporan dengan pilihan 24 jam, 3 hari, dan 7 hari, tombol Buat ulang, Unduh CSV, dan Cetak/PDF, serta laporan Ringkasan ancaman 24 jam berisi ringkasan eksekutif, angka ringkasan, dan grafik tren per jam.",
        imageCaption: "Laporan dari dokumentasi (versi lab sebelumnya), dengan data demonstrasi.",
      },
    },
  },

  audience: {
    eyebrow: "Untuk siapa",
    title: "Dibuat untuk sekolah, lab, dan tim kecil.",
    paragraphs: [
      "Di laboratorium sekolah, siswa bisa melihat latihan serangan muncul di layar lengkap dengan asal dan jenisnya. Di kantor kecil, satu halaman cukup untuk tahu apa yang gagal, siapa yang mencoba masuk, dan apakah keadaannya memburuk. SENTINEL berjalan di server Anda sendiri, di samping Wazuh, tanpa layanan cloud; hanya lokasi alamat IP publik yang dicari ke luar untuk peta.",
      "Untuk tim teknis: SENTINEL membaca berkas peringatan Wazuh tanpa mengubahnya, dan dibangun dengan React, Node.js, Express, Leaflet, nginx, serta Docker di Ubuntu Server. Kode sumber dan skrip pemasang otomatis ada di repositori publik.",
    ],
    status: {
      title: "Jujur soal status",
      body: "SENTINEL masih tahap pengembangan awal. Sudah diuji di laboratorium dengan peringatan Wazuh sungguhan, tetapi belum di lingkungan produksi.",
    },
    links: [
      { label: "Panduan pemasangan", href: "/id/docs/installation" },
      { label: "Status pengembangan", href: "/id/docs/status" },
    ],
  },

  forSchool: {
    eyebrow: "Untuk Sekolah",
    title: "Lab aman untuk belajar jadi analis keamanan.",
    lead: "SENTINEL untuk Sekolah adalah edisi pendidikan: ruang aman untuk belajar kerja SOC (pusat operasi keamanan) langsung di SENTINEL yang sungguhan, bukan kuis atau materi teori.",
    points: [
      {
        title: "Akun guru dan siswa",
        body: "Guru membuat kelas, lalu tiap siswa mendapat ruang kerja SOC sendiri. Mereka berlatih di dasbor SENTINEL yang sama seperti yang dipakai di dunia nyata.",
      },
      {
        title: "Latihan serangan sintetis",
        body: "Guru menjalankan latihan “Attack Replay” yang terkendali — rekaman serangan buatan, bukan serangan jaringan sungguhan. Wazuh mengubahnya menjadi peringatan yang ditelusuri siswa: triase, kasus, dan laporan insiden.",
      },
      {
        title: "Tinjauan guru",
        body: "Setiap hasil kerja siswa ditinjau guru dengan kunci jawaban: apa yang terlewat, apa yang sudah benar, dan apa langkah berikutnya.",
      },
    ],
    note: "Latihannya memakai rekaman sintetis, bukan serangan nyata. Seperti SENTINEL biasa, edisi ini hanya menata peringatan dari Wazuh — tidak mendeteksi atau memblokir sendiri.",
    cta: "Minta demo",
  },

  faq: {
    eyebrow: "Tanya jawab",
    title: "Pertanyaan yang sering muncul.",
    lead: "Ada yang belum terjawab? Tulis saja ke kami.",
    items: [
      {
        q: "Apa bedanya SENTINEL dengan Wazuh?",
        a: "Wazuh mengumpulkan catatan dan mendeteksi aktivitas mencurigakan. SENTINEL membaca hasilnya dan menampilkannya agar mudah dipahami, tanpa menggantikan Wazuh dan tanpa mendeteksi sendiri. SENTINEL tidak berafiliasi dengan Wazuh, Inc.",
      },
      {
        q: "Apakah SENTINEL bisa memblokir serangan otomatis?",
        a: "Tidak. Tindakan otomatis seperti memblokir alamat diatur di Wazuh lewat fitur active response. Di lab kami fitur itu saat ini tidak aktif, dan belum divalidasi untuk produksi.",
      },
      {
        q: "Apakah data saya dikirim ke luar?",
        a: "Tidak ada layanan cloud SENTINEL; aplikasi dan riwayat peringatan tetap di server Anda. Hanya alamat IP publik yang dicari lokasinya lewat layanan GeoIP agar tampil di peta.",
      },
      {
        q: "Apa yang dibutuhkan untuk memakainya?",
        a: "Server Ubuntu yang sudah menjalankan Wazuh (lab kami memakai Wazuh 4.14 di Docker) dan agen Wazuh di perangkat yang ingin dipantau. Dasbornya cukup dibuka lewat browser di jaringan yang sama atau VPN.",
      },
      {
        q: "Apakah SENTINEL sudah bisa dipakai umum?",
        a: "Belum sebagai produk jadi. SENTINEL masih tahap awal dan baru divalidasi di laboratorium. Kami membagikannya lewat demonstrasi, dan kode sumber serta skrip pemasangnya ada di repositori publik.",
      },
      {
        q: "Bagaimana cara meminta demo?",
        a: `Kirim email ke ${site.contactEmail} berisi nama organisasi dan apa yang ingin dipantau. Kami akan mengatur demonstrasi daring atau tatap muka.`,
      },
    ],
  },

  contact: {
    eyebrow: "Kontak",
    title: "Ingin melihatnya langsung?",
    body: "Kami bisa menunjukkan SENTINEL yang terhubung ke lab Wazuh sungguhan, lalu berdiskusi apakah cocok untuk Anda. Demonstrasi bisa daring atau tatap muka.",
    primary: "Minta demo",
    secondary: "Hubungi tim",
    emailPrefix: "Atau kirim email ke",
  },

  footer: {
    description: "Pemantauan keamanan yang mudah dipahami, untuk pengguna Wazuh.",
    statusLabel: "Status",
    status: "Tahap pengembangan awal, diuji di laboratorium",
    columns: [
      {
        title: "SENTINEL",
        links: [
          { label: "Video", href: "#video" },
          { label: "Cara kerja", href: "#how-it-works" },
          { label: "Fitur", href: "#features" },
          { label: "Untuk siapa", href: "#who-its-for" },
          { label: "Untuk Sekolah", href: "#for-school" },
        ],
      },
      {
        title: "Dokumentasi",
        links: [
          { label: "Pengantar", href: "/id/docs" },
          { label: "Pemasangan", href: "/id/docs/installation" },
          { label: "Pemecahan masalah", href: "/id/docs/troubleshooting" },
          { label: "Status pengembangan", href: "/id/docs/status" },
        ],
      },
      {
        title: "Bantuan",
        links: [
          { label: "Tanya jawab", href: "#faq" },
          { label: "Kontak", href: "#contact" },
        ],
      },
    ],
    contactTitle: "Kontak",
    attribution: "Inisiatif independen yang dipimpin siswa SMK Telkom Purwokerto.",
    attributionNote: "Bukan produk resmi sekolah.",
    schoolLogoAlt: "SMK Telkom Purwokerto",
    legal:
      "Wazuh adalah merek dagang Wazuh, Inc. MITRE ATT&CK adalah merek dagang terdaftar The MITRE Corporation. SENTINEL tidak berafiliasi dengan keduanya.",
  },

  mail: {
    demo: {
      subject: "Permintaan demo SENTINEL",
      body: "Halo tim SENTINEL,\n\nKami ingin melihat demonstrasi SENTINEL.\n\nNama organisasi:\nYang ingin dipantau:\nSudah memakai Wazuh? (ya/tidak):\nWaktu dan format yang diinginkan (daring/tatap muka):\n\nTerima kasih.",
    },
    contact: {
      subject: "Pertanyaan tentang SENTINEL",
      body: "Halo tim SENTINEL,\n\n",
    },
  },
};
