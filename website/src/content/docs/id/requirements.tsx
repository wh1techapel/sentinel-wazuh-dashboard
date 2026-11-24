import { Callout, DocLink, H2 } from "@/components/docs/primitives";

export default function Requirements() {
  return (
    <>
      <p>
        SENTINEL berukuran kecil, tetapi punya satu syarat mutlak: harus bisa membaca{" "}
        <code>alerts.json</code> milik Wazuh sebagai berkas lokal. Saat merencanakan host, mulailah dari Wazuh
        manager.
      </p>

      <H2 id="software">Perangkat lunak</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Komponen</th>
              <th scope="col">Kebutuhan</th>
              <th scope="col">Diuji di lab</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Wazuh manager</td>
              <td>
                Wazuh 4.x dengan keluaran alert JSON diaktifkan (<code>jsonout_output</code>, aktif secara bawaan),
                yang menulis <code>logs/alerts/alerts.json</code>
              </td>
              <td>4.14.8, image Docker resmi, single node</td>
            </tr>
            <tr>
              <td>Sistem operasi</td>
              <td>Linux. Halaman-halaman ini memakai Ubuntu Server.</td>
              <td>Ubuntu Server 24.04</td>
            </tr>
            <tr>
              <td>Runtime container (pemasangan dengan container)</td>
              <td>Docker Engine dengan plugin Compose</td>
              <td>Docker Engine 29 dengan Compose</td>
            </tr>
            <tr>
              <td>Node.js (menjalankan dari kode sumber)</td>
              <td>Node.js 18 atau yang lebih baru dan npm, sesuai README repositori</td>
              <td>Image backend memakai Node.js 24</td>
            </tr>
            <tr>
              <td>Browser</td>
              <td>Versi terkini Chrome, Edge, Firefox, atau Safari dengan JavaScript aktif</td>
              <td>Chromium; tata letak diperiksa pada lebar layar desktop, tablet, dan ponsel</td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="placement">Tempat SENTINEL berjalan</H2>
      <p>
        Backend membaca <code>alerts.json</code> secara langsung; tidak ada protokol jaringan untuk mengambil alert
        dari mesin lain. Jalankan backend di host Wazuh manager, atau di mana pun direktori alert milik manager
        di-mount. Di lab, container backend me-mount volume log milik manager dalam mode hanya-baca, dan yang bisa
        dilihatnya hanya subdirektori <code>alerts/</code>.
      </p>

      <H2 id="permissions">Izin akses</H2>
      <ul>
        <li>
          <strong>Alert:</strong> akses baca ke <code>alerts.json</code>. Pada pemasangan standar, direktori dan
          berkas alert dimiliki grup <code>wazuh</code> (<code>750</code> dan <code>640</code>), jadi akun atau
          container yang menjalankan backend harus menjadi anggota grup itu.
        </li>
        <li>
          <strong>Daftar agent (opsional):</strong> akses baca ke berkas berformat <code>client.keys</code>. Berkas{" "}
          <code>client.keys</code> yang asli berisi kunci rahasia setiap agent. SENTINEL hanya memakai ID, nama, dan
          IP, jadi berikan salinan yang kuncinya sudah dihapus. Lihat{" "}
          <DocLink to="configuration" hash="agent-list">Daftar agent</DocLink>.
        </li>
        <li>
          <strong>Cache GeoIP:</strong> akses tulis ke direktori <code>.cache/</code> milik backend.
        </li>
      </ul>
      <p>SENTINEL tidak pernah memerlukan akses tulis ke apa pun di Wazuh.</p>

      <H2 id="resources">Sumber daya</H2>
      <p>
        Di lab, batas container adalah 512&nbsp;MB dan satu CPU untuk backend, 128&nbsp;MB untuk server web, dan
        32&nbsp;MB untuk sidecar daftar agent. Pemeriksaan sesaat pada 3 November 2026 menunjukkan pemakaian sekitar
        96&nbsp;MB, 25&nbsp;MB, dan 4&nbsp;MB. Tentukan ukuran mesin berdasarkan kebutuhan Wazuh, yang jauh lebih
        besar; lihat{" "}
        <a href="https://documentation.wazuh.com/current/quickstart.html" rel="noopener noreferrer">
          kebutuhan sistem di panduan quickstart Wazuh
        </a>
        .
      </p>

      <H2 id="network">Jaringan</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Port atau host</th>
              <th scope="col">Arah</th>
              <th scope="col">Kegunaan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>8443/tcp</td>
              <td>Masuk, dari administrator</td>
              <td>Dashboard lewat HTTPS pada pemasangan dengan container</td>
            </tr>
            <tr>
              <td>3001/tcp</td>
              <td>Hanya lokal</td>
              <td>
                API backend. Tidak dipublikasikan pada pemasangan dengan container; saat dijalankan dari kode sumber,
                API ini terbuka di semua antarmuka jaringan kecuali <code>BIND_HOST</code> diatur
              </td>
            </tr>
            <tr>
              <td>3000/tcp</td>
              <td>Masuk, hanya untuk pengembangan</td>
              <td>Server pengembangan dashboard saat dijalankan dari kode sumber</td>
            </tr>
            <tr>
              <td><code>ip-api.com</code>:80</td>
              <td>Keluar, dari backend</td>
              <td>Pencarian lokasi GeoIP (opsional)</td>
            </tr>
            <tr>
              <td><code>server.arcgisonline.com</code>, <code>fonts.googleapis.com</code>, <code>fonts.gstatic.com</code>:443</td>
              <td>Keluar, dari browser</td>
              <td>Petak peta (<i>map tiles</i>) dan font</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="warning" title="Jangan buka SENTINEL ke internet publik">
        Hanya ada satu akun administrator, dan token bertanda tangan adalah satu-satunya perlindungan pada API.
        Pastikan dashboard hanya bisa dijangkau dari jaringan lokal atau VPN, dan batasi port-nya dengan firewall.
      </Callout>

      <H2 id="checklist">Daftar periksa</H2>
      <ul className="docs-checklist">
        <li>Wazuh manager berjalan dan <code>alerts.json</code> bertambah saat Anda memicu event uji.</li>
        <li>Anda tahu akun atau container mana yang akan membaca <code>alerts.json</code>, dan akun atau container itu memang bisa membacanya.</li>
        <li>Anda sudah punya lintang, bujur, kota, dan negara yang akan ditampilkan untuk server yang dipantau.</li>
        <li>Administrator bisa menjangkau host di port dashboard dari LAN atau VPN.</li>
        <li>Anda sudah memutuskan apakah backend boleh menghubungi <code>ip-api.com</code>.</li>
      </ul>
      <p>
        Berikutnya: <DocLink to="installation">Pemasangan</DocLink>.
      </p>
    </>
  );
}
