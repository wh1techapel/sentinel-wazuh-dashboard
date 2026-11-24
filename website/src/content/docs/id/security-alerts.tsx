import detail from "@/assets/screenshots/alert-detail.webp";
import search from "@/assets/screenshots/alerts-search.webp";
import alerts from "@/assets/screenshots/security-alerts.webp";
import filtered from "@/assets/screenshots/security-alerts-filtered.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Step, Steps, Ui } from "@/components/docs/primitives";

export default function SecurityAlerts() {
  return (
    <>
      <p>
        Security alerts adalah daftar lengkap alert yang dimuat, diurutkan dari yang terbaru. Gunakan halaman ini
        untuk mencari, mempersempit hasil menurut severity atau sumber, dan membaca baris log asli di balik sebuah
        alert.
      </p>

      <Screenshot
        src={alerts}
        priority
        alt="Halaman Security alerts: kotak ringkasan severity, kotak pencarian dengan chip pencarian cepat, dan tabel dengan kolom Time, Source IP, City, Country, Service, Rule Description, Level, dan MITRE ATT&CK."
      />

      <H2 id="columns">Tabel alert</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Kolom</th>
              <th scope="col">Isi</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Time</td><td>Waktu alert dalam zona waktu yang dipilih</td></tr>
            <tr><td>Source IP</td><td>Alamat sumber. Event host menampilkan alamat agent dengan tag <Ui>lokal</Ui>.</td></tr>
            <tr><td>City, Country</td><td>Hasil GeoIP, atau lokasi server Anda untuk sumber internal</td></tr>
            <tr><td>Service</td><td>Layanan yang ditebak dari deskripsi rule, beserta port yang biasa dipakainya, misalnya <code>SSH:22</code></td></tr>
            <tr><td>Rule Description</td><td>Deskripsi rule Wazuh</td></tr>
            <tr><td>Level</td><td>Level rule Wazuh, diwarnai menurut tingkatnya</td></tr>
            <tr><td>MITRE ATT&amp;CK</td><td>Nama teknik yang dipasangkan oleh rule Wazuh, atau <code>-</code></td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Pilih <strong>Time</strong>, <strong>Source IP</strong>, <strong>Country</strong>,{" "}
        <strong>Service</strong>, atau <strong>Level</strong> di judul kolom untuk mengurutkan; pilih lagi untuk
        membalik urutannya.
      </p>
      <Callout tone="note">
        Tabel ini berisi alert yang dimuat untuk rentang waktu saat ini, hingga batas jumlah alert (bawaan 1.000).
        Alert berulang yang bukan critical diringkas dalam sebuah pemberitahuan di atas tabel. Pencarian dan
        penyaringan hanya bekerja pada alert tersebut. Untuk menjangkau data yang lebih lama, ubah rentang waktu
        atau batasnya di <DocLink to="settings">Pengaturan</DocLink>.
      </Callout>

      <H2 id="search">Pencarian</H2>
      <Screenshot
        src={search}
        alt="Kotak pencarian berisi ssh, baris hasil bertuliskan Menampilkan 185 hasil untuk ssh, dan daftar saran berisi SSH sebagai layanan serta beberapa deskripsi rule sshd."
        caption="Saat Anda mengetik, muncul saran berupa layanan, jenis serangan, level, dan deskripsi rule yang ada di data."
      />
      <p>
        Tekan <Kbd>/</Kbd> di mana saja untuk langsung ke kotak pencarian. Pencarian mencocokkan, tanpa
        membedakan huruf besar dan kecil, deskripsi rule, layanan, IP sumber, negara, kota, IP tujuan, nama agent,
        level rule, ID rule, serta nama dan ID teknik ATT&amp;CK. Chip pencarian cepat di bawah kotak itu
        (SSH, Brute Force, SQL Injection, FTP, RDP, Web Scanning) mengisikan kata kunci yang umum dicari. Jumlah
        hasil muncul di atas tabel sebagai <Ui>Menampilkan N hasil untuk …</Ui>.
      </p>

      <H2 id="filters">Filter dari halaman lain</H2>
      <p>
        Memilih kotak ringkasan severity, negara, sumber, teknik, atau taktik di halaman lain akan membuka halaman
        ini dengan filter. Filter yang aktif tampil sebagai pil (<i>pill</i>) di atas tabel; hapus satu filter
        dengan tanda <code>×</code> miliknya, atau semuanya dengan <Ui>Hapus semua filter</Ui>. Kotak ringkasan di
        bagian atas kemudian hanya menghitung alert yang tersaring, dan kotak pertama bertuliskan{" "}
        <Ui>Hasil filter</Ui> dengan total tanpa filter di sampingnya.
      </p>
      <Screenshot
        src={filtered}
        alt="Security alerts yang disaring ke severity Critical: pil filter Severity: Critical, kotak ringkasan pertama bertuliskan 17 Hasil filter dari 262, dan tabel berisi alert brute force dan serangan web."
        caption="Disaring ke Critical dengan memilih kotak ringkasan Critical."
      />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Pil</th>
              <th scope="col">Yang dicocokkan</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>level</code></td><td>Severity</td><td><code>critical</code>, <code>high</code>, <code>medium</code>, atau <code>low</code></td></tr>
            <tr><td><code>ip</code></td><td>IP</td><td>Alamat sumber yang sama persis</td></tr>
            <tr><td><code>country</code></td><td>Negara</td><td>Nama negara yang sama persis</td></tr>
            <tr><td><code>service</code></td><td>Service</td><td>Layanan yang sama persis, misalnya <code>SSH</code></td></tr>
            <tr><td><code>mitre</code></td><td>Teknik</td><td>Nama atau ID teknik</td></tr>
            <tr><td><code>tactic</code></td><td>Taktik</td><td>Nama taktik</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="alert-detail">Rincian alert</H2>
      <p>Pilih sebuah baris untuk membuka <Ui>Log Detail</Ui> di bawah tabel.</p>
      <Screenshot
        src={detail}
        alt="Panel Log Detail untuk alert critical dengan level rule 12: waktu, IP sumber 192.0.2.201, lokasi Ashburn, United States, layanan OTHER, tujuan, agent web-01, ID rule 31106, teknik T1190 Exploit Public-Facing Application, taktik Initial Access, deskripsi rule, dan baris access log lengkap."
        caption="Rincian sebuah serangan web critical. Layanannya tertulis OTHER karena deskripsi rule tidak menyebut protokol."
      />
      <ul>
        <li>
          <strong>Field:</strong> waktu, IP sumber, lokasi, layanan, tujuan (alamat server), agent beserta ID-nya,
          ID rule, teknik ATT&amp;CK beserta ID-nya, taktik, dan deskripsi rule.
        </li>
        <li>
          <strong>Full log:</strong> baris event asli seperti yang diterima Wazuh. Inilah field yang paling dapat
          diandalkan saat Anda perlu tahu persis apa yang terjadi.
        </li>
        <li>
          <strong><Ui>Selidiki IP</Ui></strong> membuka sumber tersebut di halaman Penyerang. Tombol ini
          disembunyikan untuk event host, yang tidak memiliki alamat sumber.
        </li>
        <li>
          <strong><Ui>Analisis JAGAD</Ui></strong> membuka JAGAD yang dibatasi pada alert dari sumber ini.
        </li>
      </ul>
      <p>
        Alert yang sedang terbuka menjadi bagian dari URL (<code>?id=…</code>), sehingga tautan ke alert itu akan
        membuka alert yang sama, selama alert tersebut masih berada dalam rentang yang dimuat di sisi penerima.
      </p>

      <H2 id="example">Contoh: menindaklanjuti alert brute force</H2>
      <Steps>
        <Step title="Persempit ke alert critical">
          <p>Di Overview, pilih kotak <Ui>Critical</Ui>. Security alerts terbuka dengan filter Severity: Critical.</p>
        </Step>
        <Step title="Baca alert-nya">
          <p>
            Pilih alert seperti <q>sshd: brute force trying to get access to the system</q>. Periksa agent-nya, lalu
            baca log lengkapnya untuk melihat nama pengguna yang dicoba.
          </p>
        </Step>
        <Step title="Periksa sumbernya">
          <p>
            Pilih <Ui>Selidiki IP</Ui> untuk melihat kapan sumber itu mulai muncul, layanan dan agent mana yang
            disasarnya, dan bagaimana aktivitasnya berkembang. Lihat{" "}
            <DocLink to="attackers">Investigasi ancaman</DocLink>.
          </p>
        </Step>
        <Step title="Ambil tindakan di Wazuh">
          <p>
            SENTINEL tidak memblokir apa pun. Tanggapi dengan active response Wazuh, aturan firewall, atau
            perubahan pada host yang disasar, lalu pantau di halaman yang sama sampai aktivitas sumber itu berhenti.
          </p>
        </Step>
      </Steps>

      <H3 id="severity-reference">Acuan severity</H3>
      <p>
        Tingkatnya mengikuti level rule Wazuh: Critical 9+, High 7–8, Medium 5–6, Low 3–4. Lihat contohnya di{" "}
        <DocLink to="how-it-works" hash="severity">Tingkat severity</DocLink>.
      </p>
    </>
  );
}
