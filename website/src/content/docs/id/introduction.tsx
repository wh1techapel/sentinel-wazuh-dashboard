import overview from "@/assets/screenshots/overview-dashboard.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, Status, Ui } from "@/components/docs/primitives";
import { documentedBuild, type DocSlug } from "@/content/docs/nav";

const startHere: { slug: DocSlug; title: string; body: string }[] = [
  { slug: "requirements", title: "Periksa kebutuhan sistem", body: "Host, versi Wazuh, port, dan browser." },
  { slug: "installation", title: "Pasang SENTINEL", body: "Dari kode sumber, atau susunan container yang dipakai di lab." },
  { slug: "first-sign-in", title: "Masuk untuk pertama kali", body: "Beralih dari data contoh ke alert Anda sendiri." },
  { slug: "overview", title: "Pahami halaman Overview", body: "Arti setiap angka, penanda, dan panel." },
  { slug: "troubleshooting", title: "Atasi masalah", body: "Backend offline, peta kosong, agent tidak muncul." },
  { slug: "status", title: "Lihat yang belum selesai", body: "Pemasang, kode sumber yang dipublikasikan, dan batasan yang diketahui." },
];

export default function Introduction() {
  return (
    <>
      <p>
        SENTINEL adalah dashboard web untuk{" "}
        <a href="https://wazuh.com/" rel="noopener noreferrer">
          Wazuh
        </a>{" "}
        yang berjalan di server Anda sendiri (<i>self-hosted</i>). SENTINEL membaca alert yang sudah dihasilkan
        Wazuh manager, lalu menyusunnya di seputar pertanyaan pertama dalam sebuah investigasi: seberapa serius,
        dari mana asalnya, mirip teknik serangan apa, dan sistem mana yang terdampak.
      </p>

      <Screenshot
        src={overview}
        priority
        alt="Halaman Overview SENTINEL dengan enam kotak angka ringkasan, peta dunia berisi jalur serangan menuju server yang dipantau di Purwokerto, serta panel negara teratas, IP penyerang teratas, dan aktivitas terbaru."
        caption={
          <>
            Halaman Overview. Semua tangkapan layar di dokumentasi ini diambil dari build dashboard{" "}
            {documentedBuild.version} yang membaca <code>alerts.json</code> demonstrasi. Alamat publik di dalamnya
            berasal dari rentang alamat dokumentasi RFC 5737 dan bukan milik host sungguhan.
          </>
        }
      />

      <H2 id="capabilities">Apa yang dilakukan SENTINEL</H2>
      <ul>
        <li>
          <strong>Merangkum severity.</strong> Jumlah alert untuk tingkat Critical, High, dan Medium, jumlah IP
          sumber yang berbeda, dan negara asal, diperbarui setiap beberapa detik. Lihat{" "}
          <DocLink to="overview">Overview</DocLink>.
        </li>
        <li>
          <strong>Memetakan asal aktivitas.</strong> Lokasi alamat sumber publik dicari lewat layanan GeoIP, lalu
          digambar sebagai jalur menuju server Anda.
        </li>
        <li>
          <strong>Membuat alert bisa dicari.</strong> Daftar alert yang bisa disaring, lengkap dengan rule, level,
          layanan, lokasi, teknik ATT&amp;CK, dan baris log aslinya. Lihat{" "}
          <DocLink to="security-alerts">Security alerts</DocLink>.
        </li>
        <li>
          <strong>Mengelompokkan alert untuk investigasi</strong> menurut IP sumber (
          <DocLink to="attackers">Investigasi ancaman</DocLink>), menurut taktik dan teknik ATT&amp;CK (
          <DocLink to="mitre-attack">MITRE ATT&amp;CK</DocLink>), dan menurut agent Wazuh (
          <DocLink to="agents">Agents</DocLink>).
        </li>
        <li>
          <strong>Menjelaskan gambaran saat ini</strong> lewat JAGAD, panel berbasis aturan yang mengolah alert
          yang sedang dimuat menjadi skor risiko, ringkasan, dan saran pengamanan (<i>hardening</i>) yang umum.
          Lihat <DocLink to="jagad">Asisten JAGAD</DocLink>.
        </li>
        <li>
          <strong>Membuat laporan</strong> untuk 24 jam, 3 hari, atau 7 hari, dalam bentuk halaman siap cetak, PDF
          lewat browser, atau berkas CSV. Lihat <DocLink to="reports">Laporan</DocLink>.
        </li>
      </ul>

      <H2 id="relationship-with-wazuh">Hubungan dengan Wazuh</H2>
      <p>
        SENTINEL adalah lapisan tampilan (<i>presentation layer</i>). Semua yang menghasilkan alert adalah tugas
        Wazuh, dan SENTINEL tidak pernah menulis apa pun ke Wazuh.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tugas</th>
              <th scope="col">Ditangani oleh</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Mengumpulkan log dan event dari server, endpoint, dan perangkat jaringan</td>
              <td>Agent Wazuh dan input syslog</td>
            </tr>
            <tr>
              <td>Mengurai (<i>decode</i>) event, mencocokkan rule, menentukan level alert, menandai teknik ATT&amp;CK</td>
              <td>Wazuh manager</td>
            </tr>
            <tr>
              <td>Pengindeksan, pencarian jangka panjang, tampilan kepatuhan (<i>compliance</i>) dan kerentanan</td>
              <td>Wazuh indexer dan Wazuh dashboard</td>
            </tr>
            <tr>
              <td>Memblokir alamat atau mengisolasi host</td>
              <td>Active response Wazuh</td>
            </tr>
            <tr>
              <td>Membaca alert terbaru dan menampilkannya menurut severity, sumber, teknik, dan agent</td>
              <td>SENTINEL</td>
            </tr>
            <tr>
              <td>Menempatkan alamat sumber publik di peta</td>
              <td>SENTINEL, memakai layanan GeoIP ip-api.com</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="important" title="SENTINEL tidak mendeteksi apa pun">
        Jika sebuah event tidak menghasilkan alert Wazuh, SENTINEL tidak bisa menampilkannya. Kualitas deteksi
        sepenuhnya bergantung pada agent, decoder, dan rule Wazuh Anda. SENTINEL juga bukan pengganti Wazuh
        dashboard: pakai SENTINEL untuk melihat aktivitas terbaru secara cepat dan terfokus, dan Wazuh dashboard
        untuk pencarian riwayat, kepatuhan, dan konfigurasi.
      </Callout>

      <H2 id="who-it-is-for">Untuk siapa</H2>
      <ul>
        <li>
          <strong>Laboratorium pendidikan</strong> yang menjalankan latihan serangan dan ingin siswa melihat sisi
          pemantauannya: alert yang muncul, sumbernya, tekniknya, dan host yang terdampak.
        </li>
        <li>
          <strong>Organisasi kecil dan administrator server</strong> dengan satu Wazuh manager yang menginginkan
          ringkasan yang mudah dibaca tanpa harus mempelajari setiap layar SIEM yang lengkap.
        </li>
      </ul>
      <p>
        SENTINEL tidak dibuat untuk pekerjaan SOC multi-tenant: hanya ada satu akun administrator, tanpa peran
        (<i>role</i>), tanpa manajemen kasus, dan tanpa penyimpanan data sendiri. Rinciannya ada di{" "}
        <DocLink to="faq">Tanya jawab</DocLink>.
      </p>

      <H2 id="about-this-documentation">Tentang dokumentasi ini</H2>
      <ul>
        <li>
          <strong>Build.</strong> Halaman-halaman ini menjelaskan build dashboard <code>{documentedBuild.version}</code>,
          yaitu commit upstream <code>{documentedBuild.upstreamCommit}</code> ditambah patch yang dipakai di
          laboratorium IoT Shield, berjalan berdampingan dengan Wazuh {documentedBuild.wazuh}. Perilakunya sudah
          dicocokkan dengan kode sumber tersebut.
        </li>
        <li>
          <strong>Bahasa antarmuka.</strong> Dashboard memakai label berbahasa Indonesia, ditambah beberapa istilah
          bahasa Inggris. Dokumentasi ini menulis setiap label persis seperti yang tampil di layar, misalnya{" "}
          <Ui>Penyerang</Ui>. Arti semua label tercantum di <DocLink to="glossary">Label antarmuka</DocLink>.
        </li>
        <li>
          <strong>Label status.</strong> <Status status="available" /> berarti sudah ada di build yang
          didokumentasikan. <Status status="labTested" /> berarti baru dicoba di laboratorium kami.{" "}
          <Status status="inDevelopment" /> berarti belum tersedia.
        </li>
      </ul>
      <Callout tone="status" title="Ketersediaan kode sumber">
        Antarmuka yang dijelaskan di sini ada di repositori publik: pemasang membangunnya dari commit{" "}
        <code>{documentedBuild.upstreamCommit}</code> ditambah patch-nya, dan branch <code>main</code> berisi kode
        yang lebih baru. Lihat <DocLink to="status">Status pengembangan</DocLink>.
      </Callout>

      <H2 id="start-here">Mulai dari mana</H2>
      <ul className="docs-cards not-prose">
        {startHere.map((item) => (
          <li key={item.slug}>
            <DocLink to={item.slug}>
              <span className="docs-card-title">{item.title}</span>
              <span className="docs-card-body">{item.body}</span>
            </DocLink>
          </li>
        ))}
      </ul>
    </>
  );
}
