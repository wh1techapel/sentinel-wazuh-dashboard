import overview from "@/assets/screenshots/overview-dashboard.webp";
import panels from "@/assets/screenshots/overview-panels.webp";
import statistics from "@/assets/screenshots/overview-statistics.webp";
import threatMap from "@/assets/screenshots/threat-map.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Overview() {
  return (
    <>
      <p>
        Overview adalah halaman awal. Halaman ini menjawab tiga pertanyaan dalam sekali lihat: seberapa serius
        aktivitas saat ini, dari mana asalnya, dan apa yang terjadi paling akhir. Setiap elemennya mengarah ke
        halaman dengan rincian yang lebih lengkap.
      </p>

      <Screenshot
        src={overview}
        priority
        alt="Overview SENTINEL dengan kotak ringkasan severity (262 Total alert, 17 Critical, 13 High, 227 Medium, 12 IP sumber, 10 Negara), peta ancaman, dan bagian atas tiga panel ringkasan."
        caption="Overview dalam mode Real alerts, semua sumber, 24 jam terakhir."
      />

      <H2 id="statistics">Kotak ringkasan severity</H2>
      <Screenshot
        src={statistics}
        alt="Enam kotak ringkasan: 262 Total alert, 17 Critical, 13 High, 227 Medium, 12 IP sumber, 10 Negara."
      />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Kotak ringkasan</th>
              <th scope="col">Yang dihitung</th>
              <th scope="col">Membuka</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><Ui>Total alert</Ui></td>
              <td>Semua alert yang dimuat dalam rentang waktu, setelah filter derau (<i>noise filter</i>)</td>
              <td>Security alerts</td>
            </tr>
            <tr>
              <td><Ui>Critical</Ui>, <Ui>High</Ui>, <Ui>Medium</Ui></td>
              <td>Alert per tingkat: level 9+, 7–8, dan 5–6. Low (3–4) hanya ikut dihitung di total.</td>
              <td>Security alerts yang disaring ke tingkat tersebut</td>
            </tr>
            <tr>
              <td><Ui>IP sumber</Ui></td>
              <td>Alamat sumber yang unik. Event host tanpa IP sumber tidak ikut dihitung.</td>
              <td>Penyerang</td>
            </tr>
            <tr>
              <td><Ui>Negara</Ui></td>
              <td>Negara asal unik yang berhasil ditentukan GeoIP. Sumber internal dihitung sebagai negara server Anda.</td>
              <td>Penyerang</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="important" title={'Jika "batas" muncul di samping total'}>
        Label <Ui>batas</Ui> berarti batas jumlah alert sudah tercapai sebelum awal rentang waktu, sehingga alert
        yang lebih lama dalam rentang itu tidak dimuat dan setiap angka di halaman ini merupakan batas bawah.
        Naikkan batasnya atau persingkat rentang waktunya di <DocLink to="settings">Pengaturan</DocLink>.
      </Callout>

      <H2 id="threat-map">Peta ancaman</H2>
      <Screenshot
        src={threatMap}
        alt="Peta dunia berjudul Threat Monitor, dengan penanda sumber di Ashburn, Amsterdam, Frankfurt, Sao Paulo, Mumbai, Hanoi, Seoul, dan Tokyo, serta jalur berwarna yang menyatu di penanda server di Purwokerto."
        caption="Setiap penanda adalah satu alamat sumber. Angka pada tag penanda menunjukkan jumlah alert yang ditimbulkan sumber itu."
      />
      <ul>
        <li>
          <strong>Penanda sumber.</strong> Satu penanda untuk setiap IP sumber, diwarnai menurut severity tertinggi
          yang dicapai sumber itu, di lokasi yang diberikan GeoIP. Paling banyak 40 sumber yang digambar, dimulai
          dari severity tertinggi.
        </li>
        <li>
          <strong>Jalur</strong> ditarik dari setiap sumber ke <strong>penanda server</strong>, yang berada di
          posisi yang ditetapkan oleh <code>SERVER_LAT</code> dan <code>SERVER_LON</code> serta diberi label{" "}
          <code>SERVER_CITY</code> dan alamat server.
        </li>
        <li>
          <strong>Sumber internal dan event host</strong> tidak memiliki lokasi luar dan ditempatkan di penanda
          server. Sumber yang lokasinya tidak bisa ditemukan GeoIP tidak digambar.
        </li>
        <li>
          <strong>Pilih sebuah penanda</strong> untuk melihat IP, lokasi, agent yang disasar, layanan, deskripsi
          rule, dan teknik ATT&amp;CK dari sumber tersebut. Dari situ, <Ui>Selidiki IP ini</Ui> membuka sumber itu
          di halaman <DocLink to="attackers">Penyerang</DocLink>.
        </li>
        <li>
          <strong>Kontrol:</strong> <code>+</code> dan <code>−</code> untuk memperbesar dan memperkecil;{" "}
          <Ui>Global</Ui> menampilkan seluruh dunia; <Ui>Fit attacks</Ui> membingkai semua sumber yang digambar;{" "}
          <Ui>Zoom target</Ui> memusatkan peta ke server.
        </li>
      </ul>
      <p>
        Dalam mode Real alerts, alert baru muncul di peta begitu tiba, dengan animasi singkat di sepanjang
        jalurnya. Jika pengaturan <q>kurangi gerakan</q> (<i>reduce motion</i>) aktif di sistem operasi Anda, jalur
        dan penanda digambar tanpa denyut yang bergerak.
      </p>
      <Callout tone="warning" title="Penanda bukan lokasi penyerang">
        GeoIP menempatkan sebuah alamat di tempat jaringannya terdaftar atau dirutekan. VPN, proxy, hosting cloud,
        dan jaringan seluler sering menempatkannya di kota atau negara yang berbeda dari orang yang memakainya.
        Anggap peta ini sebagai gambaran asal jaringan, bukan lokasi orangnya.
      </Callout>
      <p>
        Tile peta dimuat oleh browser Anda dari Esri. Jika latar peta tetap kosong, lihat{" "}
        <DocLink to="troubleshooting" hash="map-tiles">Pemecahan masalah</DocLink>.
      </p>

      <H2 id="panels">Panel ringkasan</H2>
      <Screenshot
        src={panels}
        alt="Tiga panel: Negara asal teratas berisi Germany, Singapore, Netherlands, Vietnam, India; IP penyerang teratas berisi lima alamat sumber beserta jumlah alert-nya; Aktivitas terbaru berisi enam alert terbaru."
      />
      <H3 id="top-countries">Negara asal teratas</H3>
      <p>
        <Ui>Negara asal teratas</Ui> menampilkan lima negara dengan alert terbanyak, beserta jumlah alamat unik di
        bawah setiap negara. Warna batangnya mengikuti severity tertinggi dari negara tersebut. Pilih sebuah negara
        untuk melihat sumber-sumbernya di halaman Penyerang.
      </p>
      <H3 id="top-ips">IP penyerang teratas</H3>
      <p>
        <Ui>IP penyerang teratas</Ui> menampilkan lima alamat sumber yang paling aktif beserta lokasinya. Pilih
        salah satu untuk membuka riwayatnya.
      </p>
      <H3 id="recent-activity">Aktivitas terbaru</H3>
      <p>
        <Ui>Aktivitas terbaru</Ui> menampilkan enam alert terbaru beserta sumber, layanan, dan umurnya. Pilih salah
        satu untuk membukanya di Security alerts.
      </p>
    </>
  );
}
