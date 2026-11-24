import mobileNavigation from "@/assets/screenshots/mobile-navigation.webp";
import mobileOverview from "@/assets/screenshots/mobile-overview.webp";
import sidebar from "@/assets/screenshots/sidebar-full.webp";
import topbar from "@/assets/screenshots/overview-topbar.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

export default function Interface() {
  return (
    <>
      <p>
        Setiap halaman memakai kerangka yang sama: sidebar untuk navigasi dan sumber data, bilah atas untuk status
        dan aksi global, serta isi halaman. Semua halaman membaca kumpulan alert yang sama, sehingga angka di setiap
        halaman saling cocok.
      </p>

      <H2 id="sidebar">Sidebar</H2>
      <div className="docs-split">
        <Screenshot
          src={sidebar}
          alt="Sidebar SENTINEL secara lengkap: logo teks, pemilih sumber data, grup navigasi Pantau, Selidiki, dan Analisis, lalu Wazuh dashboard, Pengaturan, blok status, dan pengguna yang sedang masuk."
          caption="Sidebar pada lebar layar desktop."
        />
        <div>
          <p>Dari atas ke bawah:</p>
          <ul>
            <li>
              <Ui>Sumber data</Ui>: mode (Real alerts atau Demo data) dan cakupan (semua sumber atau satu agent).
              Lihat <a href="#data-source">Sumber data dan cakupan</a>.
            </li>
            <li>
              <Ui>Pantau</Ui>: <DocLink to="overview">Overview</DocLink> dan{" "}
              <DocLink to="security-alerts">Security alerts</DocLink>. Lencana merah menunjukkan jumlah alert
              critical.
            </li>
            <li>
              <Ui>Selidiki</Ui>: <DocLink to="attackers">Penyerang</DocLink>,{" "}
              <DocLink to="mitre-attack">MITRE ATT&amp;CK</DocLink>, <DocLink to="agents">Agents</DocLink>.
            </li>
            <li>
              <Ui>Analisis</Ui>: <DocLink to="jagad">JAGAD AI</DocLink>, yang membuka sebuah panel, dan{" "}
              <DocLink to="reports">Laporan</DocLink>.
            </li>
            <li>
              <Ui>Wazuh dashboard</Ui>: membuka Wazuh dashboard di tab baru. Alamatnya diatur di{" "}
              <DocLink to="settings">Pengaturan</DocLink>.
            </li>
            <li>
              <Ui>Pengaturan</Ui>.
            </li>
            <li>
              Blok status: apakah backend merespons, dan sudah berapa lama sejak alert terbaru yang dimuat terjadi.
            </li>
            <li>Pengguna yang sedang masuk dan tombol keluar.</li>
          </ul>
        </div>
      </div>
      <p>
        Tekan <Kbd>[</Kbd> atau tombol di samping logo teks untuk menciutkan sidebar menjadi bilah ikon; arahkan
        kursor ke sebuah ikon untuk melihat labelnya. Pilihan ini diingat.
      </p>

      <H2 id="top-bar">Bilah atas</H2>
      <Screenshot
        src={topbar}
        alt="Bilah atas dengan jejak navigasi Pantau > Overview, indikator LIVE, tombol pembaruan, jam yang menunjukkan WIB, dan tombol JAGAD AI."
      />
      <ul>
        <li>
          <strong>Jejak navigasi</strong> (<i>breadcrumb</i>): grup dan halaman. Lencana <Ui>Demo</Ui> muncul di
          sini selama data demo ditampilkan.
        </li>
        <li>
          <strong>Status</strong>: hasil pemeriksaan kesehatan (<i>health check</i>) backend yang terakhir, yang
          dikirim setiap 10 detik. <Ui>LIVE</Ui> berarti backend menjawab, <Ui>OFFLINE</Ui> berarti backend tidak
          menjawab dalam 5 detik, dan <Ui>CHECKING</Ui> berarti pemeriksaan pertama masih berjalan. Status ini
          mencerminkan backend SENTINEL, bukan Wazuh.
        </li>
        <li>
          <strong>Pembaruan</strong>: waktu sejak data terakhir dimuat (<code>dtk</code> = detik,{" "}
          <code>mnt</code> = menit). Pilih untuk memuat ulang sekarang.
        </li>
        <li>
          <strong>Jam</strong>: waktu saat ini dalam zona waktu Indonesia yang dipilih. Pilih jam untuk beralih
          antara WIB (UTC+7), WITA (UTC+8), dan WIT (UTC+9). Semua stempel waktu di dashboard mengikuti pengaturan
          ini.
        </li>
        <li>
          <strong>JAGAD AI</strong>: membuka atau menutup <DocLink to="jagad">panel JAGAD</DocLink>.
        </li>
      </ul>

      <H2 id="data-source">Sumber data dan cakupan</H2>
      <p>
        Sumber data berlaku untuk semua halaman. Dalam mode <Ui>Real alerts</Ui>, Anda bisa mempersempit semuanya
        ke satu agent, misalnya untuk melihat server web saja. Cakupan yang sedang aktif tertulis di bawah mode di
        sidebar, misalnya <Ui>Semua sumber</Ui> atau <code>Local · demo-manager</code>.
      </p>
      <p>
        Daftar agent di menu ini hanya tersedia dalam mode Real alerts. Demo data tidak memiliki agent. Lihat{" "}
        <DocLink to="how-it-works" hash="data-modes">Mode Real alerts dan Demo data</DocLink>.
      </p>

      <H2 id="links">Tautan yang bisa dibagikan</H2>
      <p>
        Setiap halaman dan filter menjadi bagian dari URL, sehingga tombol Kembali (<i>Back</i>) di browser tetap
        berfungsi dan sebuah tampilan bisa disimpan sebagai bookmark atau dikirim ke rekan kerja:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">URL</th>
              <th scope="col">Menampilkan</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>/alerts?level=critical</code></td><td>Hanya alert critical</td></tr>
            <tr><td><code>/alerts?ip=203.0.113.24&amp;service=SSH</code></td><td>Alert SSH dari satu alamat</td></tr>
            <tr><td><code>/alerts?q=sshd</code></td><td>Pencarian teks bebas</td></tr>
            <tr><td><code>/attackers?ip=203.0.113.24</code></td><td>Riwayat satu sumber</td></tr>
            <tr><td><code>/attackers?country=Germany</code></td><td>Sumber dari satu negara</td></tr>
            <tr><td><code>/mitre?tactic=Credential%20Access</code></td><td>Teknik di bawah satu taktik</td></tr>
          </tbody>
        </table>
      </div>
      <Callout tone="note">
        Tautan membawa tampilan, bukan data. Penerima melihatnya dengan sumber data, cakupan, dan rentang waktunya
        sendiri, setelah masuk.
      </Callout>

      <H2 id="shortcuts">Pintasan keyboard</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tombol</th>
              <th scope="col">Fungsi</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><Kbd>[</Kbd></td><td>Menciutkan atau melebarkan sidebar</td></tr>
            <tr><td><Kbd>J</Kbd></td><td>Membuka atau menutup JAGAD</td></tr>
            <tr><td><Kbd>/</Kbd></td><td>Membuka Security alerts dan menempatkan kursor di kotak pencarian</td></tr>
            <tr><td><Kbd>Esc</Kbd></td><td>Menutup menu dan sidebar yang terbuka di atas halaman</td></tr>
          </tbody>
        </table>
      </div>
      <p>Pintasan diabaikan selama kursor berada di kolom teks.</p>

      <H2 id="small-screens">Tablet dan ponsel</H2>
      <p>
        Pada lebar di bawah 1100&nbsp;px, sidebar tampil sebagai bilah ikon dan terbuka di atas halaman. Di bawah
        768&nbsp;px, sidebar disembunyikan di balik tombol menu di bilah atas, dan bilah atas hanya menyisakan judul
        halaman, jam, dan tombol JAGAD.
      </p>
      <div className="docs-pair">
        <Screenshot
          src={mobileOverview}
          maxWidth={300}
          alt="Overview SENTINEL di ponsel: tombol menu, judul halaman, jam, enam kotak ringkasan severity dalam dua kolom, dan peta ancaman."
          caption="Overview di ponsel selebar 390 px."
        />
        <Screenshot
          src={mobileNavigation}
          maxWidth={300}
          alt="Navigasi SENTINEL terbuka di atas halaman Overview pada ponsel."
          caption="Menu yang terbuka di ponsel."
        />
      </div>

      <H3 id="offline-banner">Saat backend tidak bisa dihubungi</H3>
      <p>
        Jika pemeriksaan kesehatan gagal, indikator berubah menjadi <Ui>OFFLINE</Ui> dan muncul banner bertuliskan{" "}
        <Ui>Koneksi ke backend terputus</Ui>. Data di layar tetap ada, tetapi tidak diperbarui lagi. Lihat{" "}
        <DocLink to="troubleshooting" hash="backend-offline">Pemecahan masalah</DocLink>.
      </p>
    </>
  );
}
