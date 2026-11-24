import detail from "@/assets/screenshots/attacker-detail.webp";
import attackers from "@/assets/screenshots/threat-investigation.webp";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function Attackers() {
  return (
    <>
      <p>
        <Ui>Penyerang</Ui> mengelompokkan alert yang sedang dimuat menurut alamat sumber. Gunakan halaman ini
        untuk membedakan sumber yang terus-menerus muncul dari derau latar (<i>background noise</i>), dan untuk
        membaca riwayat satu sumber di satu tempat.
      </p>

      <Screenshot
        src={attackers}
        priority
        alt="Halaman Penyerang: kalimat ringkasan, chip negara, tabel 12 alamat sumber dengan lokasi, jumlah serangan, level, layanan, dan waktu terakhir terlihat, kartu ringkasan sumber, serta panel detail untuk 203.0.113.24 di Frankfurt."
        caption="Halaman Penyerang dengan 203.0.113.24 terpilih."
      />

      <H2 id="what-counts">Apa yang dihitung sebagai sumber</H2>
      <p>
        Halaman ini hanya mengelompokkan alert yang memiliki alamat sumber di dalam event. Event host, seperti
        pemakaian sudo, pesan PAM, atau perubahan integritas berkas, tidak memiliki alamat sumber sehingga tidak
        disertakan; kalimat di bagian atas menyebutkan berapa banyak yang dikecualikan. Sumber dengan alamat di
        rentang privat, loopback, atau carrier-grade NAT diberi tag <Ui>Internal</Ui>.
      </p>

      <H2 id="source-list">Daftar sumber</H2>
      <ul>
        <li>
          <strong>Chip negara</strong> di bawah ringkasan menyaring daftar ke salah satu dari sepuluh negara paling
          aktif. <Ui>Semua negara</Ui> menghapus filter tersebut. Angka pada setiap chip adalah jumlah alamat.
        </li>
        <li>
          <strong>Pencarian</strong> (<Ui>Cari IP, kota, negara</Ui>) mencocokkan sebagian alamat, kota, atau
          negara.
        </li>
        <li>
          <strong>Kolom:</strong> IP, <Ui>Lokasi</Ui>, <Ui>Serangan</Ui> (jumlah alert), Level (tingkat dan level
          tertinggi), Service (dua layanan yang paling sering), <Ui>Terakhir</Ui> (terakhir terlihat). Urutkan
          menurut Serangan, Level, atau Terakhir lewat judul kolom.
        </li>
        <li>
          <strong><Ui>Ringkasan sumber</Ui></strong> di bawah daftar menampilkan negara teratas dan layanan yang
          paling sering diserang. Memilih sebuah negara di sana akan menyaring daftar.
        </li>
      </ul>
      <p>
        Jika belum ada yang dipilih, sumber yang paling aktif ditampilkan di sebelah kanan. Alamat yang dipilih
        menjadi bagian dari URL, misalnya <code>/attackers?ip=203.0.113.24</code>.
      </p>

      <H2 id="source-detail">Detail sumber</H2>
      <div className="docs-split">
        <Screenshot
          src={detail}
          maxWidth={360}
          alt="Detail sumber 203.0.113.24: Frankfurt, Germany; Critical level 10; 103 serangan, 11 critical, pertama terlihat 2 Nov 17.47, terakhir 1 jam lalu; grafik batang aktivitas; layanan SSH; teknik Password Guessing, SSH, Brute Force; agent sasaran web-01; enam event terbaru; serta tombol Lihat semua alert, Analisis JAGAD, Salin IP, AbuseIPDB."
        />
        <div>
          <ul>
            <li><strong>Bagian atas:</strong> alamat, lokasi GeoIP, dan severity tertinggi beserta levelnya.</li>
            <li>
              <strong>Penghitung:</strong> total alert, alert Critical, serta waktu <Ui>Pertama</Ui> dan{" "}
              <Ui>Terakhir</Ui> terlihat.
            </li>
            <li>
              <strong><Ui>Aktivitas</Ui>:</strong> alert dari waktu ke waktu dalam sekitar 24 batang, ditumpuk
              menurut severity, sejak pertama terlihat (atau sejak satu jam lalu) sampai sekarang. Lonjakan dan
              jeda mudah dikenali.
            </li>
            <li>
              <strong>Layanan, teknik ATT&amp;CK, dan agent sasaran</strong> beserta jumlahnya. Pilih sebuah
              layanan atau teknik untuk menampilkan alert yang cocok.
            </li>
            <li><strong><Ui>Event terbaru</Ui>:</strong> enam alert terbaru dari sumber ini.</li>
          </ul>
          <H3 id="attacker-actions">Tindakan</H3>
          <ul>
            <li><Ui>Lihat semua alert</Ui>: membuka Security alerts yang disaring ke alamat ini.</li>
            <li><Ui>Analisis JAGAD</Ui>: membuka JAGAD yang dibatasi pada alert dari sumber ini.</li>
            <li>
              <Ui>Salin IP</Ui>: menyalin alamat. Browser hanya mengizinkan ini di HTTPS atau{" "}
              <code>localhost</code>.
            </li>
            <li>
              <Ui>AbuseIPDB</Ui>: membuka alamat tersebut di abuseipdb.com pada tab baru, khusus untuk alamat
              publik. Tindakan ini mengirim alamat tersebut ke situs itu.
            </li>
          </ul>
        </div>
      </div>

      <H2 id="attacker-interpretation">Menafsirkan yang Anda lihat</H2>
      <ul>
        <li>
          <strong>Banyak alert dalam lonjakan singkat dari satu alamat</strong>, sebagian besar pada satu layanan,
          adalah pola khas penebakan kata sandi otomatis. Bandingkan waktu pertama dan terakhir terlihat dengan
          catatan perubahan (<i>change log</i>) Anda.
        </li>
        <li>
          <strong>Sedikit alert yang tersebar di banyak alamat</strong> dari satu negara sering kali berasal dari
          layanan pemindaian atau botnet; satu sumber saja mungkin tidak sepenting totalnya.
        </li>
        <li>
          <strong>Sumber Internal</strong> adalah perangkat di dalam jaringan atau VPN Anda. Di lab, sumber ini
          sering kali mesin penyerang dalam latihan; di luar lab, sumber seperti ini perlu diperhatikan.
        </li>
      </ul>
      <Callout tone="warning" title="Lokasi hanyalah perkiraan">
        GeoIP menggambarkan tempat sebuah alamat terdaftar atau dirutekan, bukan tempat seseorang berada. VPN,
        proxy, host cloud, dan operator seluler lazim membuat alamat tampak berada di kota atau negara lain.
        Jangan mengaitkan serangan dengan suatu negara atau organisasi hanya berdasarkan peta.
      </Callout>
      <p>
        Angka-angka ini bergantung pada rentang waktu dan batas alert yang dipakai saat memuat data. Sumber yang
        tidak ada di daftar bisa jadi hanya karena alertnya lebih lama dari rentang waktu; lihat{" "}
        <DocLink to="settings">Pengaturan</DocLink>.
      </p>
    </>
  );
}
