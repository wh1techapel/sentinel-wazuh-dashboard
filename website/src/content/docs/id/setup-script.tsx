import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, GuideSummary, H2, H3, Status, Step, Steps } from "@/components/docs/primitives";
import { installerFacts } from "./installer";

const checkOutput = `SENTINEL setup 1.0.2  (build 2e59b5f-11, Wazuh tested: 4.14.8)

Host inspection (read-only)

  Component                      Need          Status        Details
  Operating system               required      available     Ubuntu 24.04.5 LTS (tested)
  CPU architecture               required      available     amd64 (tested)
  systemd                        required      available     running as init
  Administrative privileges      required      available     running as root
  System resources               required      available     12 CPU, 14.7 GiB RAM, 34.9 GiB free for Docker data
  Base tools                     required      missing       missing: curl git openssl ca-certificates (apt: ...)
  Docker Engine                  required      missing       not installed
  Docker Compose v2              required      missing       not installed
  Docker Buildx                  required      missing       not installed
  Wazuh manager                  required      missing       not found; will deploy official wazuh-docker single-node v4.14.8
  vm.max_map_count               required      available     1048576
  SENTINEL services              required      missing       not installed
  Dashboard port 8443/tcp        required      available     free
  Wazuh ports                    required      available     443, 1514, 1515, 514/udp free; 9200 and 55000 will bind to 127.0.0.1
  Docker network sentinel-net    required      missing       will create on 172.30.10.0/24
  TLS certificate                required      missing       will create a local CA and a server certificate
  Host reverse proxy             not-required  -             none; SENTINEL ships its own nginx (TLS) container
  Firewall                       optional      -             no host firewall changes are made
  ThingsBoard / IoT Shield       not-required  -             not used by SENTINEL; not inspected or changed`;

const conflictOutput = `Blocking problems (nothing will be changed until they are resolved)
  [error] Port 8443/tcp is already used by perl.
         Resolution: Stop that service, or choose another dashboard port with --port (e.g. --port 9443).
         The installer does not stop other services.`;

export default function SetupScript() {
  const f = installerFacts;
  return (
    <>
      <p>
        <code>setup.sh</code> memasang SENTINEL berdampingan dengan Wazuh manager. Skrip ini memeriksa host lebih
        dulu, mempertahankan setiap komponen yang sudah terpasang dan berfungsi baik, hanya memasang yang belum ada,
        dan berhenti disertai penjelasan jika ada yang menghalangi. Tidak ada yang berubah sampai Anda menyetujui
        rencana yang ditampilkannya.
      </p>

      <GuideSummary
        purpose="Memasang SENTINEL, beserta Docker atau Wazuh jika belum ada, dengan satu perintah terpandu."
        prerequisites={[
          <>Ubuntu Server 24.04 (sudah diuji), 22.04, atau Debian 12, dengan systemd dan akses root.</>,
          <>Akses internet ke github.com, Docker Hub, dan registry npm selama pemasangan.</>,
          <>Wazuh manager yang sedang berjalan, atau sumber daya untuk manager baru (4 CPU, RAM 8 GB, disk 50 GB).</>,
        ]}
        result={
          <>
            Dashboard di <code>https://&lt;host&gt;:8443</code>, tiga container yang sehat, dan laporan status.
          </>
        }
      />

      <Callout tone="status" title={`Status: ${f.statusLabel}`}>
        {f.statusNote} Pemasang ini ada di folder <code>installer/</code> repositori publik.
      </Callout>

      <H2 id="setup-quick-start">Mulai cepat</H2>
      <Steps>
        <Step title="Ambil pemasang di host Wazuh manager">
          <CodeBlock
            code={`git clone --depth 1 --filter=blob:none --sparse https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
cd sentinel-wazuh-dashboard
git sparse-checkout set installer
cd installer`}
          />
          <p>
            Perintah ini hanya mengunduh folder <code>installer/</code>; pemasang mengambil kode sumber SENTINEL
            sendiri. Pasang <code>git</code> dulu jika host belum memilikinya (<code>sudo apt install git</code>).
          </p>
        </Step>
        <Step title="Periksa host (tidak mengubah apa pun)">
          <CodeBlock code="sudo ./setup.sh --check" />
          <p>
            Setiap komponen dicantumkan sebagai wajib, opsional, atau tidak diperlukan, beserta statusnya: tersedia,
            belum ada, tidak kompatibel, konflik, berhenti, atau belum diverifikasi.
          </p>
        </Step>
        <Step title="Tinjau rencana (tidak mengubah apa pun)">
          <CodeBlock code="sudo ./setup.sh --plan" />
        </Step>
        <Step title="Pasang">
          <p>
            Jalankan tanpa argumen untuk pemasangan terpandu yang mengajukan beberapa pertanyaan, atau terapkan
            rencananya secara langsung:
          </p>
          <CodeBlock code="sudo ./setup.sh" />
          <CodeBlock code={`sudo ./setup.sh --install --location "-7.4333,109.2333,Purwokerto,Indonesia"`} />
          <p>
            <code>--install</code> tetap meminta konfirmasi. Tambahkan <code>--yes</code> untuk pemakaian tanpa
            interaksi; tanpa terminal dan tanpa <code>--yes</code>, pemasang berhenti dengan kode keluar 3 dan tidak
            mengubah apa pun.
          </p>
        </Step>
        <Step title="Periksa hasilnya">
          <CodeBlock code="sudo ./setup.sh --status" />
          <p>
            Masuk sebagai <code>admin</code>. Kata sandi yang dibuat otomatis disimpan di berkas yang hanya bisa dibaca
            root dan tidak pernah ditampilkan:
          </p>
          <CodeBlock code="sudo cat /opt/project-sentinel/secrets/admin-password" />
          <p>
            Lalu lanjutkan ke <DocLink to="first-sign-in">Masuk pertama kali</DocLink>, termasuk langkah memercayai
            sertifikat.
          </p>
        </Step>
      </Steps>

      <H2 id="setup-commands">Perintah</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Perintah</th>
              <th scope="col">Yang dilakukan</th>
              <th scope="col">Mengubah host</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>./setup.sh</code></td><td>Terpandu: menanyakan port, menawarkan pemasangan Wazuh jika belum ditemukan, menampilkan rencana, meminta persetujuan untuk menerapkannya, dan menanyakan lokasi peta.</td><td>Setelah dikonfirmasi</td></tr>
            <tr><td><code>--check</code></td><td>Memeriksa host dan mencantumkan setiap komponen beserta statusnya.</td><td>Tidak</td></tr>
            <tr><td><code>--plan</code></td><td>Memeriksa host, lalu mencantumkan tindakan yang akan dijalankan <code>--install</code>, atau masalah yang menghalanginya.</td><td>Tidak</td></tr>
            <tr><td><code>--install</code></td><td>Menjalankan rencana. Meminta konfirmasi kecuali <code>--yes</code> diberikan.</td><td>Setelah dikonfirmasi</td></tr>
            <tr><td><code>--status</code></td><td>Pemeriksaan kesehatan SENTINEL yang sudah terpasang: container, HTTPS, API, daftar agent, sertifikat, sumber Wazuh.</td><td>Tidak</td></tr>
            <tr><td><code>--help</code></td><td>Semua perintah dan opsi.</td><td>Tidak</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Semua perintah memerlukan root, termasuk yang hanya membaca: membaca status Docker dan Wazuh membutuhkan hak
        root.
      </p>

      <H3 id="setup-options">Opsi</H3>
      <div className="docs-table-wrap docs-table-vars">
        <table>
          <thead>
            <tr>
              <th scope="col">Opsi</th>
              <th scope="col">Bawaan</th>
              <th scope="col">Arti</th>
            </tr>
          </thead>
          <tbody>
            {f.options.map(([opt, def, meaning]) => (
              <tr key={opt}>
                <td><code>{opt}</code></td>
                <td>{def ? <code>{def}</code> : "—"}</td>
                <td>{meaning}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H3 id="setup-exit-codes">Kode keluar</H3>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Kode</th><th scope="col">Arti</th></tr>
          </thead>
          <tbody>
            <tr><td><code>0</code></td><td>Berhasil, atau tidak ada yang perlu dilakukan.</td></tr>
            <tr><td><code>1</code></td><td>Salah satu langkah pemasangan atau pemeriksaan kesehatan gagal. Log menyebutkan langkah yang gagal.</td></tr>
            <tr><td><code>2</code></td><td>Terhalang konflik. Tidak ada yang diubah.</td></tr>
            <tr><td><code>3</code></td><td>Dibatalkan, atau tidak ada terminal untuk konfirmasi dan tidak ada <code>--yes</code>.</td></tr>
            <tr><td><code>64</code></td><td>Penggunaan baris perintah tidak valid.</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="setup-inspection">Apa yang diperiksa</H2>
      <p>
        Sebuah komponen baru dianggap tersedia jika benar-benar berfungsi, bukan sekadar programnya ada. Docker harus
        menjawab <code>docker info</code>, container Wazuh tidak boleh berstatus tidak sehat (<i>unhealthy</i>), dan
        sertifikat yang sudah ada harus cocok dengan kuncinya serta belum kedaluwarsa.
      </p>
      <CodeBlock kind="output" title="sudo ./setup.sh --check di server Ubuntu 24.04 yang masih baru" code={checkOutput} />
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Komponen</th>
              <th scope="col">Kebutuhan</th>
              <th scope="col">Cara pemeriksaan</th>
              <th scope="col">Jika belum ada</th>
            </tr>
          </thead>
          <tbody>
            {f.inventory.map(([name, need, check, missing]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{need}</td>
                <td>{check}</td>
                <td>{missing}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <H2 id="setup-order">Urutan pemasangan</H2>
      <p>Rencana selalu dijalankan dengan urutan ini, dan setiap langkah dilewati jika hasilnya sudah ada:</p>
      <ol>
        <li>Paket dasar dari apt, sesuai kebutuhan: <code>curl</code>, <code>git</code>, <code>openssl</code>, <code>ca-certificates</code>, <code>iproute2</code>, <code>perl-base</code>.</li>
        <li>
          Docker Engine, Compose, dan Buildx dari repositori apt milik Docker, mengikuti panduan Docker untuk Ubuntu dan
          Debian. Docker yang sudah terpasang tidak pernah diganti; <code>docker.service</code> yang berhenti akan
          dinyalakan.
        </li>
        <li>Host diperiksa sekali lagi, kini dengan semua perkakas sudah tersedia. Masalah baru akan menghentikan proses di tahap ini.</li>
        <li>Wazuh, hanya jika belum ada manager (lihat di bawah).</li>
        <li>
          SENTINEL: grup <code>sentinel-cfg</code>, <code>/opt/project-sentinel</code>, kode sumber pada commit{" "}
          <code>{f.commit}</code> ditambah {f.patches} patch, kedua image, <code>.env</code>, sertifikat TLS,{" "}
          <code>docker-compose.yml</code>, lalu <code>docker compose up -d</code>.
        </li>
        <li>Pemeriksaan kesehatan dan laporan status akhir.</li>
      </ol>

      <H2 id="setup-wazuh">Wazuh</H2>
      <H3 id="setup-wazuh-existing">Manager yang sudah ada dipakai ulang, tidak pernah diubah</H3>
      <p>
        Jika Wazuh manager berjalan di Docker, SENTINEL me-mount volume log dan konfigurasi milik manager dalam mode
        hanya-baca, dan yang bisa dilihatnya hanya <code>alerts/</code> serta <code>client.keys</code>. Jika
        manager-nya native (dipasang dari paket), SENTINEL melakukan bind-mount <code>/var/ossec/logs/alerts</code>{" "}
        dan <code>/var/ossec/etc</code> dalam mode hanya-baca. Pemasang tidak memulai ulang, mengubah konfigurasi,
        atau menaikkan versi Wazuh. Jika versinya bukan {f.wazuhTested}, pemasang memberi peringatan, bukan menaikkan
        versinya.
      </p>
      <p>Pemasang memilih berhenti daripada menebak-nebak jika:</p>
      <ul>
        <li>ada beberapa container manager yang berjalan (pilih salah satunya dengan <code>--wazuh-container</code>),</li>
        <li>manager ada tetapi berhenti atau tidak sehat (nyalakan atau perbaiki dulu),</li>
        <li>manager menyimpan log-nya di dalam container, bukan di volume.</li>
      </ul>

      <H3 id="setup-wazuh-deploy">Jika belum ada manager</H3>
      <p>
        Dengan <code>--wazuh auto</code> (bawaan) atau <code>deploy</code>, skrip ini memasang stack single-node resmi
        dari <code>wazuh/wazuh-docker</code> pada tag <code>v{f.wazuhTested}</code>, versi yang dipakai untuk menguji
        SENTINEL, dengan mengikuti{" "}
        <a href="https://documentation.wazuh.com/current/deployment-options/docker/wazuh-container.html">
          dokumentasi Wazuh Docker
        </a>
        . Ada empat perbedaan yang disengaja dibandingkan berkas upstream:
      </p>
      <ul>
        <li>
          Kata sandi bawaan yang tercantum di dokumentasi untuk <code>admin</code>, <code>kibanaserver</code>, dan{" "}
          <code>wazuh-wui</code> diganti dengan kata sandi acak sebelum stack dijalankan pertama kali, lalu di-hash
          dengan <code>hash.sh</code> milik indexer itu sendiri.
        </li>
        <li>Akun demo yang kata sandinya sudah dipublikasikan (<code>kibanaro</code>, <code>logstash</code>, <code>readall</code>, <code>snapshotrestore</code>) dihapus.</li>
        <li>Port indexer (9200) dan API Wazuh (55000) hanya terbuka di 127.0.0.1.</li>
        <li><code>vm.max_map_count=262144</code> diatur secara permanen jika nilainya lebih rendah.</li>
      </ul>
      <p>
        Kata sandi baru ditulis ke <code>/opt/wazuh-docker/single-node/.credentials</code> (root, 0600). Wazuh
        dashboard kemudian tersedia di <code>https://&lt;host&gt;/</code>. Deteksi kerentanan tetap aktif seperti di
        upstream, kecuali Anda memberikan <code>--no-vulnerability-detection</code>; feed-nya membutuhkan sekitar 10 GB
        ruang disk.
      </p>
      <Callout tone="note">
        Pakai <code>--wazuh none</code> jika Wazuh harus dipasang dengan cara lain. Pemasang kemudian berhenti jika
        tidak ada manager yang berjalan, dan tidak memasang apa pun.
      </Callout>

      <H2 id="setup-files">Berkas yang dibuat</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Lokasi</th><th scope="col">Pemilik dan mode</th><th scope="col">Isi</th></tr>
          </thead>
          <tbody>
            {f.files.map(([path, mode, content]) => (
              <tr key={path}>
                <td><code>{path}</code></td>
                <td><code>{mode}</code></td>
                <td>{content}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Berkas yang sudah ada tetap dipertahankan. Jika pemasang harus mengganti salah satunya (misalnya sertifikat
        yang diberikan lewat <code>--cert</code>), berkas itu lebih dulu disalin ke{" "}
        <code>&lt;file&gt;.bak-&lt;time&gt;</code>. Pemasang tidak pernah menghapus volume, tidak pernah menjalankan{" "}
        <code>docker compose down</code>, dan tidak pernah menampilkan kata sandi atau kunci; nilai rahasia diteruskan
        ke perintah lewat standard input atau variabel lingkungan, sehingga tidak muncul di log.
      </p>

      <H2 id="setup-tls">Sertifikat TLS</H2>
      <p>
        Tanpa <code>--cert</code> dan <code>--key</code>, pemasang membuat otoritas sertifikat (CA) lokal dan
        sertifikat server (ECDSA P-256, berlaku 825 hari) untuk nama host, alamat IPv4-nya,{" "}
        <code>localhost</code>, dan semua nama di <code>--hostnames</code>. Nama-nama yang sama menjadi origin browser
        yang diizinkan (<code>CORS_ORIGINS</code>). Impor <code>/opt/project-sentinel/certs/sentinel-ca.pem</code>{" "}
        sekali ke browser atau sistem operasi Anda agar sertifikat itu dipercaya.
      </p>

      <H2 id="setup-conflicts">Konflik dan cara pelaporannya</H2>
      <p>
        Jika ada yang menghalangi, <code>--plan</code> dan <code>--install</code> berhenti dengan kode keluar 2, tidak
        mengubah apa pun, dan menampilkan masalahnya beserta usulan penyelesaian:
      </p>
      <CodeBlock kind="output" title="sudo ./setup.sh --plan saat program lain memakai port 8443" code={conflictOutput} />
      <p>Konflik yang dideteksi antara lain:</p>
      <ul>
        {f.conflicts.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>

      <H2 id="setup-rerun">Menjalankan ulang</H2>
      <p>
        Pemasang aman dijalankan ulang. Di host tempat SENTINEL sudah berjalan dan sehat, rencana akan menampilkan{" "}
        <q>Nothing to install</q>, dan <code>--install</code> membiarkan container, konfigurasi, dan volume apa adanya.
        Opsi seperti <code>--port</code> tidak mengubah pemasangan yang sudah ada: sunting{" "}
        <code>/opt/project-sentinel/.env</code> atau <code>docker-compose.yml</code> secara manual, lalu jalankan{" "}
        <code>sudo docker compose up -d</code> di direktori itu. Container SENTINEL yang berhenti dinyalakan kembali;
        container yang tidak sehat dilaporkan, bukan dimulai ulang.
      </p>
      <p>
        Jika proses berhenti di tengah jalan, perbaiki penyebabnya lalu jalankan perintah yang sama sekali lagi: langkah
        yang sudah selesai akan dilewati.
      </p>

      <H2 id="setup-troubleshooting">Pemecahan masalah</H2>
      <ul>
        <li>
          Setiap kali <code>--install</code> dijalankan dan mengubah sesuatu, pemasang menulis log ke{" "}
          <code>/var/log/sentinel-setup/</code> (root, 0600). Jika gagal, baris-baris terakhir log ditampilkan bersama
          lokasi berkasnya.{" "}
          <code>--check</code>, <code>--plan</code>, dan <code>--status</code> tidak menulis apa pun.
        </li>
        <li>
          <q>Docker Engine … is too old</q>: SENTINEL me-mount subdirektori dari sebuah volume Docker, dan ini
          membutuhkan Docker Engine 26 atau yang lebih baru. Naikkan sendiri versi Docker Anda; pemasang tidak
          menaikkan versi Docker yang sudah berfungsi.
        </li>
        <li>
          <q>Docker is installed as a snap</q>: pasang Docker Engine dari repositori apt milik Docker sebagai gantinya.
        </li>
        <li>
          Gagal masuk dari alamat baru: masukkan alamat itu lewat <code>--hostnames</code> saat memasang dari awal,
          atau tambahkan <code>https://&lt;address&gt;:&lt;port&gt;</code> ke <code>CORS_ORIGINS</code> di{" "}
          <code>.env</code>, lalu buat ulang container-nya.
        </li>
        <li>
          Gejala dan perbaikan lainnya ada di <DocLink to="troubleshooting">Pemecahan masalah</DocLink>.
        </li>
      </ul>

      <H2 id="setup-tests">Cara pengujiannya</H2>
      <p>{f.testIntro}</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr><th scope="col">Skenario</th><th scope="col">Kondisi awal</th><th scope="col">Yang diverifikasi</th><th scope="col">Hasil</th></tr>
          </thead>
          <tbody>
            {f.tests.map(([name, start, verified, result]) => (
              <tr key={name}>
                <td>{name}</td>
                <td>{start}</td>
                <td>{verified}</td>
                <td>{result}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm">{f.testSummary}</p>
      <Callout tone="warning" title="Belum dijalankan di server produksi">
        {f.limits}
      </Callout>
      <p className="text-sm">
        Status rilis: <Status status={f.status} />
      </p>
    </>
  );
}
