import { installerBuild, type InstallerFacts } from "../installer";

/** Rumusan fakta setup.sh dalam bahasa Indonesia; angka-angkanya berasal dari ../installer.ts. */
export const installerFacts: InstallerFacts = {
  ...installerBuild,
  statusLabel: "Diuji di lab",
  statusNote:
    "Sudah divalidasi dari awal sampai akhir di server uji sekali pakai (Ubuntu 24.04) untuk host yang masih baru, host yang sebagian sudah disiapkan, pemasang yang dijalankan ulang di host yang sudah terpasang SENTINEL, dan konfigurasi yang berkonflik. Belum pernah dijalankan di server produksi.",

  options: [
    ["-y, --yes", "", "Menjawab ya pada konfirmasi, untuk pemakaian tanpa interaksi."],
    ["--port N", "8443", "Port HTTPS dashboard."],
    ["--install-dir DIR", "/opt/project-sentinel", "Direktori tempat berkas-berkas SENTINEL disimpan."],
    ["--location LAT,LON,CITY,COUNTRY", "", "Posisi server untuk peta ancaman. Jika kosong, nilai bawaan aplikasi tetap dipakai."],
    ["--hostnames LIST", "", "Nama atau IP tambahan untuk sertifikat dan daftar origin yang diizinkan, dipisahkan koma. Nama host dan alamat IPv4 ditambahkan secara otomatis."],
    ["--cert FILE --key FILE", "", "Memakai sertifikat dan kunci PEM milik Anda sendiri, bukan CA lokal."],
    ["--admin-user NAME", "admin", "Nama pengguna dashboard."],
    ["--subnet CIDR", "172.30.x.0/24 pertama yang belum dipakai", "Jaringan privat /24 untuk container SENTINEL."],
    ["--source DIR", "", "Membaca commit sumber yang di-pin dari clone lokal penuh repositori SENTINEL, bukan mengunduhnya."],
    ["--wazuh auto|deploy|none", "auto", "auto dan deploy: memakai manager yang sedang berjalan, atau memasang manager baru jika belum ada. none: tidak pernah memasang manager."],
    ["--wazuh-container NAME", "", "Container manager yang dipakai jika ada beberapa yang berjalan."],
    ["--wazuh-dir DIR", "/opt/wazuh-docker", "Lokasi pemasangan stack Wazuh baru."],
    ["--wazuh-version V", "4.14.8", "Versi stack Wazuh baru. Versi yang sudah diuji adalah 4.14.8."],
    ["--no-vulnerability-detection", "", "Khusus stack Wazuh baru: mematikan deteksi kerentanan beserta feed-nya yang berukuran ~10 GB."],
    ["--no-color", "", "Keluaran tanpa warna."],
    ["--log-file FILE", "/var/log/sentinel-setup/setup-<time>.log", "Log pemasangan."],
  ] as const,

  inventory: [
    ["Sistem operasi", "Wajib", "/etc/os-release: Ubuntu 24.04 sudah diuji; 22.04 dan Debian 12 diterima tetapi belum diuji", "Berhenti"],
    ["Arsitektur CPU", "Wajib", "amd64 sudah diuji; arm64 diterima tetapi belum diuji", "Berhenti"],
    ["systemd, root", "Wajib", "systemd berjalan sebagai init; skrip dijalankan sebagai root", "Berhenti"],
    ["Memori dan disk", "Wajib", "RAM 2 GB dan 5 GB untuk data Docker; dengan stack Wazuh baru 4 CPU, RAM 8 GB, 20 GB (disarankan 50 GB)", "Berhenti jika di bawah batas minimum, memberi peringatan jika di bawah rekomendasi"],
    ["Perkakas dasar", "Wajib", "curl, git, openssl, ss, perl, sertifikat CA", "Memasang dengan apt"],
    ["Docker Engine", "Wajib", "Daemon menjawab docker info; API 1.45 (Engine 26) atau lebih baru; bukan snap", "Memasang Docker CE; menyalakan layanan yang berhenti; tidak pernah menaikkan versi"],
    ["Docker Compose v2, Buildx", "Wajib", "docker compose version 2.24 atau lebih baru; docker buildx version", "Memasang paket plugin yang cocok dengan Docker Anda"],
    ["Wazuh manager", "Wajib", "Container wazuh-manager yang berjalan (status kesehatan, volume) atau layanan native yang aktif; versi", "Memasang stack single-node resmi, atau berhenti jika memakai --wazuh none"],
    ["vm.max_map_count", "Wajib untuk stack Wazuh baru", "262144 atau lebih", "Mengaturnya secara permanen"],
    ["Port", "Wajib", "Port dashboard kosong atau dipakai SENTINEL; 443, 1514, 1515, 514/udp, 9200, 55000 kosong untuk stack Wazuh baru; nama program pemakainya disebutkan", "Berhenti"],
    ["Jaringan Docker", "Wajib", "Tidak ada jaringan asing bernama sentinel-net; tersedia /24 yang kosong", "Membuatnya bersama container"],
    ["Sertifikat TLS", "Wajib", "Pasangan yang sudah ada saling cocok dan belum kedaluwarsa", "Membuat CA lokal dan sertifikat"],
    ["Layanan SENTINEL", "Wajib", "Proyek Compose project-sentinel: tiga container dalam keadaan sehat", "Membangun lalu menjalankan; menyalakan yang berhenti; melaporkan yang tidak sehat"],
    ["nginx di host atau reverse proxy lain", "Tidak diperlukan", "Dideteksi, nginx -t dijalankan, dilaporkan", "Tidak melakukan apa pun: SENTINEL menyajikan HTTPS dari container nginx miliknya sendiri"],
    ["Firewall", "Opsional", "ufw status", "Tidak melakukan apa pun: hanya memberi catatan tentang pembatasan port"],
    ["ThingsBoard dan layanan IoT Shield lainnya", "Tidak diperlukan", "Tidak diperiksa", "Tidak melakukan apa pun"],
  ] as const,

  files: [
    ["/opt/project-sentinel/.env", "root:root 0600", "Versi build, port, jaringan, pengguna admin dan hash bcrypt-nya, kunci rahasia JWT, origin yang diizinkan, lokasi peta"],
    ["/opt/project-sentinel/secrets/admin-password", "root:root 0600", "Kata sandi dashboard yang dibuat otomatis"],
    ["/opt/project-sentinel/secrets/ca/", "root:root 0700", "Kunci privat CA lokal"],
    ["/opt/project-sentinel/certs/", "root:sentinel-cfg, berkas 0440", "Sertifikat dan kunci server; sentinel-ca.pem (publik, 0444) untuk diimpor ke browser"],
    ["/opt/project-sentinel/docker-compose.yml", "root:root 0640", "Ketiga layanan, dibuat sesuai pemasangan Wazuh Anda"],
    ["/opt/project-sentinel/{docker,lockfiles,patches,src,build}", "root:root", "Resep build, kode sumber dengan versi terkunci, konteks build yang dihasilkan"],
    ["/var/lib/project-sentinel/agents/", "nobody 0755", "Daftar agent tanpa kunci, ditulis setiap 60 detik"],
    ["/opt/wazuh-docker/", "root:root 0750", "Hanya untuk stack Wazuh baru: salinan repositori resmi; .credentials dan docker-compose.yml bermode 0600"],
    ["/var/log/sentinel-setup/", "root:root 0700", "Satu log untuk setiap kali --install dijalankan (0600)"],
  ] as const,

  conflicts: [
    "port dashboard dipakai program lain (namanya disebutkan dalam pesan); pakai --port atau kosongkan port itu",
    "port yang dibutuhkan stack Wazuh baru sedang dipakai",
    "jaringan Docker bernama sentinel-net yang tidak dikelola SENTINEL",
    "Docker yang terpasang sebagai snap, versinya lebih lama dari Engine 26, atau ada tetapi tidak merespons",
    "paket yang berkonflik dengan Docker Engine (docker.io, podman-docker, containerd, runc) jika Docker tidak bisa dipakai",
    "Wazuh manager yang berhenti, tidak sehat, berjumlah lebih dari satu, atau versinya lebih lama dari 4.8",
    "sertifikat SENTINEL yang sudah ada tetapi tidak cocok dengan kuncinya atau sudah kedaluwarsa",
  ],

  testIntro:
    "Setiap skenario dijalankan di server uji Ubuntu 24.04 sekali pakai: container dalam mode privileged dengan systemd dan daemon Docker sendiri, tanpa port yang dipublikasikan, dan dengan batas memori. Semua komponen benar-benar diunduh (paket Docker, image Wazuh, kode sumber SENTINEL, dan paket npm). Skrip pengujiannya disertakan bersama pemasang (tests/scenarios.sh, tests/e2e.sh).",
  tests: [
    [
      "A · Server baru",
      "Ubuntu 24.04 dengan systemd saja: tanpa Docker, Wazuh, git, curl, atau openssl",
      "--check dan --plan tidak mengubah apa pun; --install tanpa --yes dan tanpa terminal menolak berjalan (kode keluar 3); --install --yes memasang paket dasar, Docker CE 29.9 dengan Compose 5.7, Wazuh 4.14.8, dan SENTINEL dalam waktu kurang dari 4 menit; kata sandi Wazuh yang tercantum di dokumentasi dan sebuah akun demo ditolak, sedangkan kata sandi yang dibuat pemasang berfungsi; 9200 dan 55000 hanya terbuka di 127.0.0.1; sebuah event uji sampai ke API SENTINEL dalam sekitar 6 detik; berkas rahasia hanya bisa dibaca root dan tidak muncul di log",
      "Lulus",
    ],
    [
      "B · Server yang sebagian sudah disiapkan",
      "Docker dari repositori resmi Ubuntu (docker.io 29.1, Compose 2.40) dan wazuh-manager 4.14.8 native",
      "Rencana memakai ulang keduanya; pemasangan tidak mengubah paket apa pun dan tidak memulai ulang Wazuh; docker-ce tidak dipasang menimpa docker.io; alur alert dari manager native berfungsi; menjalankan pemasang untuk kedua kalinya tidak mengubah apa pun",
      "Lulus",
    ],
    [
      "C · SENTINEL sudah terpasang",
      "Server dari skenario A, dengan SENTINEL sedang berjalan",
      "--plan melaporkan tidak ada yang perlu dipasang; --install --yes, juga dengan --port 9443, tidak mengubah ID container, waktu mulai, jumlah restart, berkas konfigurasi, maupun volume; alur alert tetap berfungsi",
      "Lulus",
    ],
    [
      "D · Konflik",
      "Server dari skenario B sebelum pemasangan",
      "Program lain di port 8443, jaringan Docker asing bernama sentinel-net, dan wazuh-manager yang berhenti masing-masing menghentikan proses dengan kode keluar 2, disertai usulan penyelesaian dan tanpa perubahan apa pun; --port 9443 menyelesaikan konflik port; docker.service yang berhenti dinyalakan, bukan dipasang ulang",
      "Lulus",
    ],
  ] as (readonly [string, string, string, string])[],
  testSummary: "54 pemeriksaan otomatis, 0 kegagalan, dijalankan pada 5 November 2026 dengan setup.sh 1.0.0.",
  limits:
    "Semua hasil di atas berasal dari server uji sekali pakai. Pemasang ini belum pernah dijalankan di server produksi laboratorium, dan belum diuji di Ubuntu 22.04, Debian, maupun arm64.",
};
