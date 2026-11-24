import settings from "@/assets/screenshots/settings.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

export default function Settings() {
  return (
    <>
      <p>
        Halaman <Ui>Pengaturan</Ui> berisi preferensi tampilan. Preferensi ini hanya disimpan di browser yang
        sedang Anda pakai. Preferensi tersebut tidak mengubah server, Wazuh, maupun apa yang dilihat pengguna lain.
        Konfigurasi server dilakukan lewat variabel lingkungan; lihat{" "}
        <DocLink to="configuration">Referensi konfigurasi</DocLink>.
      </p>

      <Screenshot
        src={settings}
        priority
        alt="Halaman Pengaturan dengan bagian Data & pembaruan (Interval pembaruan otomatis, Rentang waktu data, Batas jumlah alert), Tampilan (Zona waktu), Integrasi (URL Wazuh dashboard), serta bagian awal Status sistem dan Shortcut keyboard."
      />

      <H2 id="options">Opsi</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Pengaturan</th>
              <th scope="col">Pilihan</th>
              <th scope="col">Bawaan</th>
              <th scope="col">Pengaruh</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><Ui>Interval pembaruan otomatis</Ui></td>
              <td>5, 10, 30, 60 detik, atau Manual</td>
              <td>5 detik</td>
              <td>Seberapa sering alert baru diambil dalam mode Real alerts. Manual hanya mengambil data saat Anda memilih tombol pembaruan di bilah atas.</td>
            </tr>
            <tr>
              <td><Ui>Rentang waktu data</Ui></td>
              <td>1 jam, 6 jam, 1, 3, atau 7 hari</td>
              <td>1 hari</td>
              <td>Jendela waktu yang dimuat untuk Overview, Security alerts, Penyerang, MITRE, dan Agents. Laporan memiliki periodenya sendiri.</td>
            </tr>
            <tr>
              <td><Ui>Batas jumlah alert</Ui></td>
              <td>500, 1.000, 2.000</td>
              <td>1.000</td>
              <td>Jumlah alert terbaru yang dimuat per permintaan. Nilai yang lebih tinggi mencakup lebih banyak bagian dari rentang waktu, tetapi membuat peta dan tabel lebih berat.</td>
            </tr>
            <tr>
              <td><Ui>Zona waktu</Ui></td>
              <td>WIB (UTC+7), WITA (UTC+8), WIT (UTC+9)</td>
              <td>WIB</td>
              <td>Dipakai oleh jam dan semua stempel waktu yang tampil di layar, termasuk di laporan. Ekspor CSV tetap memakai stempel waktu asli dari Wazuh.</td>
            </tr>
            <tr>
              <td><Ui>URL Wazuh dashboard</Ui></td>
              <td>Alamat <code>http://</code> atau <code>https://</code></td>
              <td><code>https://&lt;same host&gt;/</code></td>
              <td>Tujuan tautan Wazuh dashboard di sidebar dan di halaman Agents. Pilih <Ui>Simpan</Ui> untuk menerapkannya.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        <Ui>Kembalikan default</Ui> mengembalikan kelima pengaturan ke nilai bawaan. Perubahan langsung berlaku.
      </p>
      <Callout tone="note" title="Memilih rentang waktu dan batas sekaligus">
        Jika Overview menampilkan <Ui>batas</Ui> di samping total, batas jumlah alert sudah habis sebelum awal
        rentang waktu tercapai. Naikkan batasnya atau persingkat rentang waktunya agar angka-angkanya mencakup
        seluruh periode. Rentang waktu juga tidak bisa menjangkau lebih jauh ke belakang daripada rotasi harian{" "}
        <code>alerts.json</code> oleh Wazuh.
      </Callout>

      <H2 id="system-status">Status sistem</H2>
      <p><Ui>Status sistem</Ui> menampilkan nilai diagnostik yang berguna untuk pemecahan masalah:</p>
      <ul>
        <li><strong>Backend</strong> dan <strong>Uptime backend</strong>: hasil pemeriksaan kesehatan dan waktu sejak backend dijalankan.</li>
        <li><strong><Ui>Data terakhir dimuat</Ui></strong>: waktu pengambilan data terakhir yang berhasil.</li>
        <li><strong><Ui>Pembacaan alerts.json</Ui></strong>: jumlah baris dan kilobyte yang dibaca untuk permintaan terakhir.</li>
        <li><strong><Ui>Waktu proses</Ui></strong>: waktu yang dipakai backend untuk permintaan itu, ditandai <code>(cache)</code> jika dijawab dari cache.</li>
        <li><strong>Cache GeoIP</strong>: jumlah alamat di cache, jumlah cache hit, dan jumlah alamat yang dicari lokasinya sejak backend dijalankan.</li>
      </ul>

      <H3 id="settings-shortcuts">Pintasan keyboard</H3>
      <p>
        Halaman ini mencantumkan pintasan yang tersedia: <Kbd>[</Kbd> sidebar, <Kbd>J</Kbd> JAGAD, <Kbd>/</Kbd>{" "}
        pencarian, <Kbd>Esc</Kbd> tutup. Lihat <DocLink to="interface" hash="shortcuts">Navigasi dashboard</DocLink>.
      </p>

      <H2 id="where-stored">Tempat preferensi disimpan</H2>
      <p>
        Preferensi disimpan di <code>localStorage</code> browser, untuk alamat dashboard tersebut. Jendela pribadi,
        browser lain, atau data situs yang dihapus akan membuat dashboard mulai lagi dari nilai bawaan, dalam mode
        Demo data. Jika penyimpanan diblokir, dashboard tetap berfungsi dengan nilai bawaan.
      </p>
    </>
  );
}
