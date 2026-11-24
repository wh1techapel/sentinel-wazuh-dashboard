import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

const flow = [
  { tag: "Wazuh", title: "Agent dan syslog", body: "Event dari sistem yang dipantau sampai ke manager." },
  { tag: "Wazuh", title: "Manager", body: "Decoder dan rule menghasilkan alert, masing-masing satu baris JSON, di alerts.json." },
  { tag: "SENTINEL", title: "Backend", body: "Membaca baris terbaru, menyaring, mencari lokasi IP, menyimpan ke cache, dan melayani /api." },
  { tag: "SENTINEL", title: "Dashboard", body: "Meminta data ke API secara berkala, merangkumnya di browser, dan menampilkan setiap halaman." },
];

export default function HowItWorks() {
  return (
    <>
      <p>
        SENTINEL tidak memiliki basis data maupun agent sendiri. Setiap angka di dashboard dihitung dari berkas{" "}
        <code>alerts.json</code> milik Wazuh pada saat browser memintanya. Halaman ini mengikuti perjalanan sebuah
        alert di sepanjang jalur tersebut dan mencantumkan aturan yang menentukan apa yang Anda lihat.
      </p>

      <H2 id="data-flow">Alur data</H2>
      <ol className="docs-flow not-prose" aria-label="Alur data dari Wazuh ke dashboard SENTINEL">
        {flow.map((step, i) => (
          <li key={step.title} data-owner={step.tag === "Wazuh" ? "wazuh" : "sentinel"}>
            <span className="docs-flow-tag">
              {i + 1}. {step.tag}
            </span>
            <span className="docs-flow-title">{step.title}</span>
            <span className="docs-flow-body">{step.body}</span>
          </li>
        ))}
      </ol>
      <p>
        SENTINEL tidak mengambil data dari Wazuh indexer maupun Wazuh API, dan tidak membutuhkan Filebeat.
        Variabel <code>WAZUH_API_*</code> di contoh konfigurasi backend hanyalah isian sementara
        (<i>placeholder</i>) dan tidak dibaca.
      </p>

      <H2 id="components">Komponen</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Komponen</th>
              <th scope="col">Peran</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Backend (Node.js, Express)</td>
              <td>
                Membaca <code>alerts.json</code>, menerapkan filter derau (<i>noise filter</i>), mencari lokasi,
                menangani proses masuk pengguna, dan menyediakan API JSON di port 3001.
              </td>
            </tr>
            <tr>
              <td>Dashboard (aplikasi React satu halaman)</td>
              <td>
                Semua yang Anda lihat. Penghitungan, daftar teratas, pengelompokan ATT&amp;CK, laporan, dan JAGAD
                berjalan di browser, memakai alert yang dikembalikan backend.
              </td>
            </tr>
            <tr>
              <td>Reverse proxy</td>
              <td>
                Pada pemasangan di lab, nginx menyajikan dashboard lewat HTTPS di port 8443 dan meneruskan{" "}
                <code>/api</code> ke backend, yang tidak dibuka ke luar.
              </td>
            </tr>
            <tr>
              <td>Daftar agent</td>
              <td>
                Backend membaca ID, nama, dan IP agent dari <code>client.keys</code> milik Wazuh. Di lab, sebuah
                sidecar kecil menyalin ketiga field itu setiap 60 detik sehingga backend tidak pernah melihat kunci
                agent.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="pipeline">Alur pemrosesan alert</H2>
      <H3 id="read">1. Membaca</H3>
      <p>
        Untuk setiap permintaan, backend membuka <code>alerts.json</code> dan membacanya mundur dari akhir berkas
        dalam potongan 256&nbsp;KB. Backend berhenti pada kondisi pertama yang terpenuhi dari daftar berikut, lalu
        melaporkannya sebagai <code>stoppedBecause</code> di respons dan di log backend:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Alasan</th>
              <th scope="col">Arti</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>max-alerts</code></td>
              <td>Batas jumlah alert tercapai. Alert yang lebih lama dalam jendela waktu tidak dimuat.</td>
            </tr>
            <tr>
              <td><code>time-cutoff</code></td>
              <td>64 baris berturut-turut lebih lama daripada awal jendela waktu.</td>
            </tr>
            <tr>
              <td><code>start-of-file</code></td>
              <td>Seluruh berkas sudah dibaca.</td>
            </tr>
            <tr>
              <td><code>byte-budget</code></td>
              <td>64&nbsp;MB sudah dipindai, tetapi pembacaan belum selesai.</td>
            </tr>
            <tr>
              <td><code>open-failed: CODE</code></td>
              <td>Berkas tidak bisa dibuka, misalnya karena <code>EACCES</code> atau <code>ENOENT</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Jendela waktunya 1 sampai 168 jam (bawaan 24) dan batasnya 1 sampai 5.000 alert (bawaan 500 untuk API,
        1.000 di dashboard). Dashboard menyediakan pilihan 500, 1.000, atau 2.000 di{" "}
        <DocLink to="settings">Pengaturan</DocLink>; laporan meminta hingga 5.000.
      </p>
      <Callout tone="warning" title="Hanya alerts.json saat ini yang dibaca">
        Wazuh merotasi <code>alerts.json</code> setiap hari dan memindahkan alert yang lebih lama ke{" "}
        <code>logs/alerts/&lt;year&gt;/&lt;month&gt;/</code>. SENTINEL tidak membaca arsip tersebut, sehingga
        jendela waktu 3 hari atau 7 hari hanya berisi alert yang ditulis sejak rotasi terakhir. Gunakan Wazuh
        dashboard untuk riwayat yang lebih lama.
      </Callout>

      <H3 id="filter">2. Menyaring</H3>
      <p>Alert dibuang saat dibaca, sebelum dihitung ke dalam batas, jika:</p>
      <ul>
        <li>level rule di bawah 3, atau tidak ada;</li>
        <li>deskripsinya mengandung <code>pam: login session closed</code> atau <code>netstat listening ports</code>;</li>
        <li>level-nya 3 dan deskripsinya mengandung <code>pam: login session opened</code>.</li>
      </ul>
      <p>
        Jika cakupan dashboard dibatasi ke satu agent, filter agent juga diterapkan di tahap ini, sehingga agent
        yang jarang menghasilkan alert tetap mendapat satu halaman penuh berisi alert miliknya sendiri.
      </p>

      <H3 id="normalize">3. Menormalkan</H3>
      <p>Setiap alert dipangkas hingga hanya berisi field yang dipakai dashboard. Dua di antaranya perlu dijelaskan.</p>
      <ul>
        <li>
          <strong>IP sumber</strong> diambil dari <code>data.srcip</code>, <code>data.src_ip</code>, atau{" "}
          <code>data.win.eventdata.ipAddress</code>. Jika tidak ada satu pun, misalnya pada event sudo, PAM, atau
          integritas berkas, alert tersebut adalah <em>event host</em>: alert ini menampilkan IP agent dengan tag{" "}
          <Ui>lokal</Ui> dan tidak dihitung sebagai penyerang di mana pun.
        </li>
        <li>
          <strong>Layanan</strong> ditebak dari kata kunci di deskripsi rule: <code>sshd</code> atau{" "}
          <code>ssh</code> → SSH, <code>ftp</code> → FTP, <code>https</code> atau <code>ssl</code> → HTTPS,{" "}
          <code>http</code>, <code>apache</code>, <code>nginx</code> → HTTP, <code>mysql</code> → MySQL,{" "}
          <code>rdp</code> → RDP, <code>smtp</code> → SMTP, <code>dns</code> → DNS, <code>integrity</code> →
          FIM, <code>pam</code> atau <code>sudo</code> → AUTH, selain itu → OTHER. Port yang ditampilkan adalah
          port yang biasa dipakai layanan tersebut, bukan port yang tercatat di event.
        </li>
      </ul>
      <Callout tone="note">
        Banyak rule web Wazuh, misalnya <q>SQL injection attempt.</q>, tidak menyebut HTTP di deskripsinya sehingga
        tampil sebagai <code>OTHER</code>.
      </Callout>

      <H3 id="locate">4. Menentukan lokasi</H3>
      <p>
        Sebuah sumber dianggap <strong>internal</strong> dan ditempatkan di lokasi server Anda sesuai konfigurasi
        jika alamatnya berada di 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 100.64.0.0/10
        (carrier-grade NAT, dipakai oleh Tailscale), /24 milik server itu sendiri, atau rentang IPv6 loopback,
        link-local, atau unique-local. Sumber internal diberi tag <Ui>Internal</Ui>.
      </p>
      <p>Lokasi alamat publik dicari dengan urutan berikut:</p>
      <ol>
        <li>
          entri manual di <code>known-locations.json</code> (lihat{" "}
          <DocLink to="configuration" hash="location-overrides">Penetapan lokasi manual</DocLink>);
        </li>
        <li>cache GeoIP: hasil disimpan selama 12 jam, kegagalan selama 30 menit;</li>
        <li>
          permintaan berkelompok (<i>batch</i>) ke <code>http://ip-api.com/batch</code>, hingga 100 alamat per
          permintaan dan paling banyak 13 permintaan per menit.
        </li>
      </ol>
      <p>
        Alamat yang lokasinya tidak bisa ditemukan ditampilkan sebagai <code>Unknown</code> dan tidak dimasukkan ke
        peta, alih-alih digambar di posisi tebakan.
      </p>

      <H3 id="cache">5. Menyimpan ke cache</H3>
      <p>
        Respons yang sudah jadi disimpan di cache berdasarkan waktu modifikasi dan ukuran berkas. Jika berkas tidak
        berubah, jawabannya diambil dari memori; berkas yang terus bertambah dibaca ulang paling sering sekali
        setiap 3 detik untuk tiap kombinasi parameter kueri. Permintaan yang datang bersamaan berbagi satu kali
        pembacaan.
      </p>

      <H2 id="severity">Tingkat severity</H2>
      <p>SENTINEL memetakan level rule Wazuh (0–15) ke empat tingkat yang dipakai di semua tampilan:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tingkat</th>
              <th scope="col">Level rule</th>
              <th scope="col">Contoh umum</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span className="docs-sev" data-sev="critical">Critical</span></td>
              <td>9 ke atas</td>
              <td>Brute force SSH (5712, 5763), serangan web yang dijawab dengan 200 (31106)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="high">High</span></td>
              <td>7–8</td>
              <td>Perubahan integritas berkas (550), percobaan SQL injection (31103)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="medium">Medium</span></td>
              <td>5–6</td>
              <td>Login SSH gagal (5760), pengguna yang tidak ada (5710)</td>
            </tr>
            <tr>
              <td><span className="docs-sev" data-sev="low">Low</span></td>
              <td>3–4</td>
              <td>Login berhasil (5715), sudo ke root (5402)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>Level 0–2 tidak pernah sampai ke dashboard karena filter di atas.</p>

      <H2 id="data-modes">Mode Real alerts dan Demo data</H2>
      <p>
        Pemilih <Ui>Sumber data</Ui> di bagian atas sidebar menentukan dari mana setiap halaman mengambil
        alert-nya:
      </p>
      <ul>
        <li>
          <strong>Real alerts</strong> membaca <code>alerts.json</code> melalui alur pemrosesan di atas, untuk
          semua sumber atau satu agent.
        </li>
        <li>
          <strong>Demo data</strong> mengembalikan 12 alert contoh tetap yang sudah tertanam di backend. Alert ini
          sama di setiap pemasangan, bukan serangan sungguhan, dan tidak berubah. Bilah atas menampilkan lencana{" "}
          <Ui>Demo</Ui> selama mode ini aktif.
        </li>
      </ul>
      <Callout tone="important">
        Browser yang belum pernah membuka SENTINEL dimulai dalam mode <strong>Demo data</strong>. Beralihlah ke
        Real alerts satu kali setelah Anda masuk untuk pertama kali; pilihan itu diingat di browser tersebut.
      </Callout>

      <H2 id="storage">Apa yang disimpan, dan di mana</H2>
      <ul>
        <li>
          <strong>Di server:</strong> tidak ada apa pun selain cache GeoIP (<code>.cache/geoip.json</code> di
          direktori backend). Alert tetap berada di berkas-berkas Wazuh.
        </li>
        <li>
          <strong>Di browser</strong> (<code>localStorage</code>): token masuk, nama pengguna, mode data dan
          cakupan agent, lebar sidebar, serta preferensi dari Pengaturan.
        </li>
      </ul>

      <H2 id="outbound">Koneksi keluar</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Tujuan</th>
              <th scope="col">Dari</th>
              <th scope="col">Yang dikirim</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>ip-api.com</code> (HTTP, port 80)</td>
              <td>Backend</td>
              <td>Alamat IP sumber publik, secara berkelompok, jika belum ada di cache dan tidak ditetapkan manual</td>
            </tr>
            <tr>
              <td><code>server.arcgisonline.com</code></td>
              <td>Browser</td>
              <td>Permintaan tile peta</td>
            </tr>
            <tr>
              <td><code>fonts.googleapis.com</code>, <code>fonts.gstatic.com</code></td>
              <td>Browser</td>
              <td>Permintaan font antarmuka</td>
            </tr>
            <tr>
              <td><code>www.abuseipdb.com</code>, <code>attack.mitre.org</code></td>
              <td>Browser</td>
              <td>Hanya saat pengguna mengklik tautan referensi eksternal</td>
            </tr>
          </tbody>
        </table>
      </div>
      <Callout tone="warning" title="Privasi">
        Pencarian GeoIP mengirim alamat penyerang ke layanan pihak ketiga melalui HTTP tanpa enkripsi. Jika hal itu
        tidak dapat diterima, blokir akses keluar backend ke <code>ip-api.com</code> dan tetapkan sendiri lokasi
        alamat yang penting bagi Anda di <code>known-locations.json</code>. Semua fungsi lain tetap berjalan; sumber
        yang lokasinya tidak ditemukan hanya tidak digambar di peta.
      </Callout>
    </>
  );
}
