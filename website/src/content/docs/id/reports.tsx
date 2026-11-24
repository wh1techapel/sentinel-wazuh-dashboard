import controls from "@/assets/screenshots/report-controls.webp";
import reports from "@/assets/screenshots/reports.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, GuideSummary, H2, Step, Steps, Ui } from "@/components/docs/primitives";

const csvColumns =
  "timestamp,level,severity,rule_id,rule_description,source_ip,source_country,source_city,service,port,mitre_id,mitre_technique,mitre_tactic,agent_id,agent_name,destination_ip";

export default function Reports() {
  return (
    <>
      <p>
        <Ui>Laporan</Ui> menyusun ringkasan keamanan satu halaman untuk satu periode tetap. Laporan ini dirancang
        untuk dicetak atau disimpan sebagai PDF untuk keperluan tinjauan berkala, dan alert yang mendasarinya bisa
        diekspor sebagai CSV.
      </p>

      <Screenshot
        src={reports}
        priority
        alt="Halaman Laporan: tombol periode 24 jam, 3 hari, 7 hari, tombol Buat ulang, Unduh CSV, dan Cetak / PDF, serta laporan berjudul Ringkasan ancaman 24 jam dengan periode, sumber, pembuat, ringkasan eksekutif, kotak ringkasan severity, dan grafik tren per jam."
      />

      <H2 id="generate">Membuat laporan</H2>
      <GuideSummary
        purpose="Membuat ringkasan alert bertanggal untuk satu periode dan menyimpannya sebagai PDF atau CSV."
        prerequisites={[
          <>Mode Real alerts sudah dipilih, dengan cakupan yang ingin dilaporkan (semua sumber atau satu agent).</>,
        ]}
        result="Laporan di layar, PDF yang disimpan lewat browser, dan secara opsional berkas CSV berisi alert-alert tersebut."
      />
      <Screenshot
        src={controls}
        alt="Kontrol laporan: pemilih periode dengan 24 jam terpilih, serta tombol Buat ulang, Unduh CSV, dan Cetak / PDF."
      />
      <Steps>
        <Step title="Pilih periode">
          <p>
            <Ui>24 jam</Ui>, <Ui>3 hari</Ui>, atau <Ui>7 hari</Ui>. Laporan langsung disusun ulang. Cakupan sumber
            diambil dari sidebar, sedangkan rentang waktu dari Pengaturan tidak dipakai.
          </p>
        </Step>
        <Step title="Periksa pemberitahuan">
          <p>
            Pemberitahuan kuning muncul jika laporan mencapai batas baca 5.000 alert, yang berarti bagian awal
            periode tidak ikut dimuat. Pemberitahuan lain muncul dalam mode demo.
          </p>
        </Step>
        <Step title="Simpan laporan">
          <p>
            <Ui>Cetak / PDF</Ui> membuka dialog cetak browser. Pilih <q>Save as PDF</q> sebagai printer. Tata letak
            cetak memakai kertas A4 dengan margin 12&nbsp;mm dan menyembunyikan tampilan dashboard di sekitar
            laporan.
          </p>
        </Step>
        <Step title="Ekspor alert (opsional)">
          <p>
            <Ui>Unduh CSV</Ui> mengunduh semua alert dalam laporan, mulai dari yang terbaru.{" "}
            <Ui>Buat ulang</Ui> memuat ulang data, misalnya sebelum mencetak.
          </p>
        </Step>
      </Steps>
      <Callout tone="warning" title="Periode 3 hari dan 7 hari">
        Laporan membaca <code>alerts.json</code> yang sama dengan bagian dashboard lainnya. Karena Wazuh merotasi
        berkas itu setiap hari, laporan 3 hari atau 7 hari hanya berisi alert sejak rotasi terakhir, kecuali Wazuh
        manager Anda dikonfigurasi lain. Periksa baris periode dan grafik tren sebelum mengandalkan laporan dengan
        periode yang lebih panjang. Lihat <DocLink to="how-it-works" hash="read">Alur pemrosesan alert</DocLink>.
      </Callout>

      <H2 id="contents">Isi laporan</H2>
      <ol>
        <li><strong>Kepala laporan:</strong> periode beserta zona waktu, sumber (<q>Real alerts · cakupan</q>), waktu pembuatan, dan pengguna yang membuatnya.</li>
        <li><strong><Ui>Ringkasan eksekutif</Ui>:</strong> paragraf yang disusun otomatis berisi total per tingkat, sumber paling aktif, layanan yang paling banyak disasar, dan teknik yang paling sering muncul, ditambah enam kotak ringkasan.</li>
        <li><strong>Tren:</strong> alert per jam (24 jam), per 3 jam (3 hari), atau per 6 jam (7 hari), ditumpuk menurut severity.</li>
        <li><strong>Distribusi severity</strong> dan <strong>layanan yang diserang</strong>.</li>
        <li><strong>10 IP sumber teratas</strong> beserta lokasi, jumlah alert, level tertinggi, layanan, dan waktu terakhir terlihat.</li>
        <li><strong>Negara asal</strong> dan <strong>teknik ATT&amp;CK</strong> (masing-masing 8 teratas).</li>
        <li><strong>Rule Wazuh paling sering</strong> (10 teratas) beserta ID rule, deskripsi, level, dan jumlahnya.</li>
        <li><strong>Per sumber (agent)</strong>: jumlah alert, Critical, High, dan event terakhir untuk setiap agent.</li>
        <li><strong>Kaki laporan:</strong> skala severity dan jumlah alert yang dianalisis.</li>
      </ol>

      <H2 id="csv">Ekspor CSV</H2>
      <p>
        Nama berkasnya <code>sentinel-alerts-&lt;period&gt;-&lt;date-time&gt;.csv</code>, misalnya{" "}
        <code>sentinel-alerts-24h-2026-11-03-06-42.csv</code>. Berkas ini berisi satu baris per alert dengan kolom
        berikut:
      </p>
      <CodeBlock kind="file" title="Header CSV" code={csvColumns} />
      <p>
        <code>timestamp</code> adalah nilai yang ditulis Wazuh, beserta selisih waktunya terhadap UTC, sedangkan
        tanggal pada nama berkas memakai UTC. Field yang berisi beberapa nilai, seperti <code>mitre_id</code>,
        digabung dengan <code>; </code> dalam satu sel. Sel yang diawali <code>=</code>, <code>+</code>,{" "}
        <code>-</code>, atau <code>@</code> diberi awalan <code>&apos;</code> agar program spreadsheet tidak
        menjalankan teks yang dikendalikan penyerang sebagai rumus. Berkas ini berisi alamat sumber dan deskripsi
        log; perlakukan sebagai data keamanan.
      </p>

      <H2 id="report-interpretation">Membaca laporan</H2>
      <ul>
        <li>Laporan menggambarkan alert yang dimunculkan Wazuh, bukan insiden yang sudah dipastikan. Jumlah yang tinggi bisa saja hanya pemindaian yang tidak berbahaya.</li>
        <li>Bandingkan grafik tren dengan baris periode: bagian awal grafik yang kosong biasanya berarti data baru dimulai setelah awal periode, bukan berarti keadaan sedang tenang.</li>
        <li>Negara berasal dari GeoIP dan menggambarkan jaringan, bukan penyerang.</li>
        <li>Untuk tinjauan rutin, buat laporan pada jam yang sama dengan cakupan yang sama agar periodenya bisa dibandingkan.</li>
      </ul>
      <p>
        Dalam mode Demo data, tombol periode dinonaktifkan dan laporan diberi label <q>(demo)</q>.
      </p>
    </>
  );
}
