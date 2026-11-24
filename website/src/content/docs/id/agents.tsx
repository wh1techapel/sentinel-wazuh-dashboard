import agents from "@/assets/screenshots/agent-monitoring.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Agents() {
  return (
    <>
      <p>
        Halaman Agents menunjukkan seberapa banyak aktivitas alert yang dihasilkan setiap sumber Wazuh dalam rentang
        waktu saat ini: manager itu sendiri dan setiap agent yang terdaftar. Gunakan halaman ini untuk melihat mesin
        mana yang sedang disasar dan untuk membatasi cakupan seluruh dashboard ke satu mesin.
      </p>

      <Callout tone="important" title="Halaman ini tidak menampilkan status koneksi">
        SENTINEL membaca daftar agent yang terdaftar, bukan kondisi terkininya. <Ui>Event terakhir</Ui> adalah
        waktu alert terbaru dari agent tersebut, bukan heartbeat. Sebuah agent bisa saja terputus tetapi masih
        menampilkan event baru-baru ini, atau sehat tetapi tidak menampilkan event sama sekali. Periksa status
        koneksi di Wazuh dashboard; tombol <Ui>Status koneksi di Wazuh</Ui> membukanya.
      </Callout>

      <Screenshot
        src={agents}
        priority
        alt="Halaman Agents: 5 sumber terdaftar, 4 di antaranya mengirim alert dalam 24 jam; kartu untuk demo-manager, web-01, db-01, lab-gateway, dan iot-node-01 dengan jumlah Alert, Critical, dan High, waktu event terakhir, rule yang paling sering muncul, serta tombol Pantau di peta dan Lihat alert."
        caption="Lima sumber. iot-node-01 terdaftar tetapi tidak menghasilkan alert dalam 24 jam terakhir."
      />

      <H2 id="availability">Ketersediaan</H2>
      <p>
        Halaman ini membutuhkan mode <Ui>Real alerts</Ui>. Dalam mode Demo data, halaman ini menampilkan tombol
        untuk beralih, karena alert contoh tidak memiliki agent.
      </p>

      <H2 id="list-source">Asal daftar agent</H2>
      <ul>
        <li>
          <strong>#000</strong> adalah Wazuh manager, berlabel <Ui>manager (local)</Ui> dan dinamai sesuai host
          tempat backend berjalan. Alert tentang host manager itu sendiri dihitung di sini.
        </li>
        <li>
          Setiap kartu lainnya adalah satu baris dari registri agent Wazuh (<code>client.keys</code>): ID, nama, dan
          IP terdaftar. Agent yang didaftarkan dengan <code>any</code> sebagai alamatnya menampilkan{" "}
          <Ui>IP dinamis</Ui>.
        </li>
        <li>
          Agent yang dihapus di Wazuh akan hilang dari daftar. Pada pemasangan di lab, daftar ini diperbarui setiap
          60 detik; muat ulang halaman untuk melihat agent baru.
        </li>
      </ul>
      <p>
        Agent didaftarkan dan dikelola di Wazuh, bukan di SENTINEL. Ikuti{" "}
        <a href="https://documentation.wazuh.com/current/installation-guide/wazuh-agent/index.html" rel="noopener noreferrer">
          panduan pemasangan agent Wazuh
        </a>
        ; agent baru muncul di sini setelah tercatat di registri, dan alert-nya muncul setelah agent itu mengirim
        event yang memicu rule.
      </p>

      <H2 id="cards">Kartu agent</H2>
      <ul>
        <li><strong>Nama dan ID</strong>, beserta alamat yang terdaftar.</li>
        <li><strong>Alert, Critical, High</strong>: jumlah dalam rentang waktu saat ini.</li>
        <li>
          <strong>Baris status:</strong> <Ui>Event terakhir … lalu</Ui> dengan titik hijau, atau{" "}
          <Ui>Tidak ada alert dalam N jam</Ui> dengan titik abu-abu.
        </li>
        <li><strong><Ui>Paling sering</Ui>:</strong> deskripsi rule yang paling sering muncul pada agent tersebut.</li>
        <li>
          <strong><Ui>Pantau di peta</Ui></strong> membatasi cakupan dashboard ke agent ini dan membuka Overview.{" "}
          <strong><Ui>Lihat alert</Ui></strong> melakukan hal yang sama, lalu membuka Security alerts. Kartu agent
          yang sedang menjadi cakupan diberi tanda <Ui>Sumber aktif</Ui>.
        </li>
      </ul>
      <p>
        Untuk kembali ke semua agent, buka <Ui>Sumber data</Ui> di sidebar, lalu pilih <Ui>Semua sumber</Ui>.
      </p>

      <H3 id="activity">Aktivitas per sumber</H3>
      <p>
        Di bawah kartu, <Ui>Aktivitas per sumber</Ui> menggambar satu baris untuk setiap agent, berisi 48 batang di
        sepanjang rentang waktu yang ditumpuk menurut severity. Dengan begitu, mudah terlihat apakah dua mesin
        diserang pada waktu yang sama.
      </p>

      <H2 id="troubleshooting">Pemecahan masalah</H2>
      <ul>
        <li>
          <strong>Hanya manager yang tercantum:</strong> backend tidak bisa membaca daftar agent. Periksa{" "}
          <code>CLIENT_KEYS_PATH</code> dan izin aksesnya; lihat{" "}
          <DocLink to="configuration" hash="agent-list">Daftar agent</DocLink>.
        </li>
        <li>
          <strong>Sebuah agent tidak menampilkan alert:</strong> agent itu mungkin sedang menganggur, terputus, atau
          hanya menghasilkan event di bawah level 3. Pastikan di Wazuh dashboard bahwa agent tersebut aktif dan
          event-nya sampai ke manager.
        </li>
        <li>
          Kasus lainnya ada di <DocLink to="troubleshooting" hash="agent-missing">Pemecahan masalah</DocLink>.
        </li>
      </ul>
    </>
  );
}
