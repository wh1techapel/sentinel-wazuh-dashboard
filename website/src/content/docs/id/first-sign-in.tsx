import login from "@/assets/screenshots/login.webp";
import sourceSwitcher from "@/assets/screenshots/source-switcher.webp";
import topbar from "@/assets/screenshots/overview-topbar.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, GuideSummary, H2, Step, Steps, Ui } from "@/components/docs/primitives";

export default function FirstSignIn() {
  return (
    <>
      <GuideSummary
        purpose="Membuka dashboard untuk pertama kali dan membuatnya menampilkan alert Wazuh Anda sendiri."
        prerequisites={[
          <>SENTINEL yang sudah terpasang dan berjalan (lihat <DocLink to="installation">Pemasangan</DocLink>).</>,
          <>Nama pengguna dan kata sandi yang dikonfigurasi untuk backend.</>,
          <>Akses jaringan dari perangkat Anda ke alamat dashboard.</>,
        ]}
        result={
          <>
            Halaman Overview dengan <Ui>Real alerts</Ui> terpilih, indikator <Ui>LIVE</Ui> berwarna hijau, dan waktu
            pembaruan yang baru beberapa detik lalu.
          </>
        }
      />

      <H2 id="certificate">Memercayai sertifikat</H2>
      <p>
        Pada pemasangan dengan container, dashboard disajikan melalui HTTPS di port 8443, misalnya{" "}
        <code>https://&lt;manager-address&gt;:8443/</code>. Jika sertifikatnya berasal dari otoritas sertifikat
        internal, pasang sertifikat root otoritas tersebut di perangkat Anda satu kali. Mengeklik terus melewati
        peringatan browser memang cukup untuk uji coba, tetapi cara itu membuat pengguna terbiasa mengabaikan
        peringatan, dan beberapa fitur browser, seperti menyalin ke papan klip, memerlukan koneksi aman yang
        tepercaya.
      </p>

      <H2 id="sign-in">Masuk</H2>
      <Steps>
        <Step title="Buka alamat dashboard">
          <p>
            Animasi singkat diputar sebelum formulir muncul. Animasi ini dilewati jika sistem Anda diatur untuk
            mengurangi gerakan.
          </p>
        </Step>
        <Step title="Isi nama pengguna dan kata sandi, lalu pilih Masuk">
          <Screenshot
            src={login}
            maxWidth={760}
            alt="Kartu masuk SENTINEL dengan kolom Username dan Password, tombol Tampilkan untuk memperlihatkan kata sandi, dan tombol Masuk."
            caption="Layar masuk. Tombol Tampilkan memperlihatkan kata sandi saat Anda mengetik."
          />
          <p>Pesan yang mungkin muncul:</p>
          <ul>
            <li>
              <code>Invalid credentials</code>: nama pengguna atau kata sandi salah.
            </li>
            <li>
              <code>Terlalu banyak percobaan login. Coba lagi dalam 15 menit.</code>: lima kali gagal dari alamat Anda
              dalam 15 menit.
            </li>
            <li>
              <code>Account terkunci. Coba lagi dalam N menit.</code>: sepuluh kali gagal dari alamat Anda; penguncian
              berlangsung satu jam.
            </li>
          </ul>
        </Step>
        <Step title="Beralih dari data demo ke alert Anda">
          <p>
            Browser yang belum pernah memakai SENTINEL akan terbuka dalam mode <strong>Demo data</strong>: dua belas
            alert contoh yang isinya tetap, ditandai lencana <Ui>Demo</Ui> di samping judul halaman. Buka{" "}
            <Ui>Sumber data</Ui> di bagian atas sidebar, lalu pilih <Ui>Real alerts</Ui>.
          </p>
          <Screenshot
            src={sourceSwitcher}
            alt="Menu sumber data terbuka di sidebar, dengan mode Real alerts dan Demo data, serta daftar sumber yang berisi semua sumber, manager lokal, dan empat agent."
            caption="Menu sumber data. Di bawah Sumber, Anda bisa tetap memilih Semua sumber atau memilih satu agent."
          />
        </Step>
        <Step title="Pastikan data sudah live">
          <Screenshot
            src={topbar}
            alt="Bilah atas yang menampilkan jejak navigasi Pantau > Overview, indikator LIVE berwarna hijau, tombol pembaruan bertuliskan 4 dtk lalu, jam dengan zona waktu WIB, dan tombol JAGAD AI."
            caption="LIVE berarti backend menjawab health check. Tombol pembaruan menunjukkan sudah berapa lama sejak data terakhir dimuat."
          />
          <p>
            Blok status di sidebar seharusnya menampilkan <Ui>Backend online</Ui> dan <Ui>Event terakhir … lalu</Ui>.
            Jika yang tertulis <Ui>Tidak ada event dalam 24 jam</Ui>, berarti Wazuh belum menulis alert yang memenuhi
            syarat dalam rentang waktu tersebut; lihat{" "}
            <DocLink to="troubleshooting" hash="empty-dashboard">Pemecahan masalah</DocLink>.
          </p>
        </Step>
      </Steps>

      <H2 id="session">Durasi sesi</H2>
      <p>
        Satu sesi berlangsung satu jam dan tidak diperpanjang oleh aktivitas. Saat sesi berakhir, permintaan
        berikutnya ditolak dan dashboard kembali ke layar masuk. Sumber data, cakupan agent, dan preferensi Anda
        disimpan di browser dan dipulihkan setelah Anda masuk lagi.
      </p>
      <Callout tone="note">
        Setiap browser menyimpan pilihan mode data dan preferensinya sendiri. Rekan yang membuka URL yang sama di
        perangkat lain akan mulai dalam mode Demo data sampai ia beralih.
      </Callout>

      <H2 id="next">Langkah selanjutnya</H2>
      <ul>
        <li><DocLink to="interface">Navigasi dashboard</DocLink>: tata letak dan pintasan keyboard.</li>
        <li><DocLink to="settings">Pengaturan</DocLink>: zona waktu, interval pembaruan, dan rentang waktu.</li>
        <li><DocLink to="overview">Overview</DocLink>: apa yang ditampilkan halaman awal.</li>
      </ul>
    </>
  );
}
