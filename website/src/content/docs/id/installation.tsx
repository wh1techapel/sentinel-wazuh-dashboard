import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, GuideSummary, H2, H3, Status, Step, Steps } from "@/components/docs/primitives";
import { documentedBuild } from "@/content/docs/nav";

const composeExcerpt = `services:
  sentinel-backend:
    image: project-sentinel-backend:\${SENTINEL_VERSION}
    hostname: <manager-hostname>        # shown as agent 000 in the source list
    read_only: true
    cap_drop: [ALL]
    security_opt: [no-new-privileges:true]
    environment:
      PORT: "3001"
      TRUST_PROXY: "loopback, <proxy-subnet>"
      CORS_ORIGINS: \${CORS_ORIGINS}
      JWT_SECRET: \${JWT_SECRET}
      ADMIN_USERNAME: \${ADMIN_USERNAME}
      ADMIN_PASSWORD_HASH: \${ADMIN_PASSWORD_HASH}
      ALERTS_JSON_PATH: /var/ossec/logs/alerts/alerts.json
      CLIENT_KEYS_PATH: /agents/agents.list
      SERVER_LAT: \${SERVER_LAT}
      SERVER_LON: \${SERVER_LON}
      SERVER_CITY: \${SERVER_CITY}
      SERVER_COUNTRY: \${SERVER_COUNTRY}
    group_add: ["999"]                  # the wazuh group inside the manager image
    volumes:
      - type: volume
        source: wazuh_logs              # the Wazuh manager's logs volume
        target: /var/ossec/logs/alerts
        read_only: true
        volume: { subpath: alerts, nocopy: true }
      - geoip-cache:/app/.cache
      - ./config:/config:ro              # optional known-locations.json
      - /var/lib/project-sentinel/agents:/agents:ro

  sentinel-frontend:
    image: project-sentinel-frontend:\${SENTINEL_VERSION}
    read_only: true
    cap_drop: [ALL]
    ports: ["8443:8443"]               # HTTPS; /api is proxied to the backend
    volumes:
      - ./certs/sentinel.pem:/etc/nginx/certs/sentinel.pem:ro
      - ./certs/sentinel-key.pem:/etc/nginx/certs/sentinel-key.pem:ro`;

export default function Installation() {
  return (
    <>
      <p>
        Ada tiga cara pemasangan. Untuk pemasangan permanen, mulailah dengan{" "}
        <DocLink to="setup-script">pemasang setup.sh</DocLink>: skrip ini menjalankan pemasangan dengan container
        yang dijelaskan di bawah, setelah lebih dulu memeriksa host.
      </p>

      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Cara</th>
              <th scope="col">Cocok untuk</th>
              <th scope="col">Antarmuka yang didapat</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><a href="#from-source">Menjalankan dari kode sumber</a></td>
              <td>Evaluasi dan pengembangan</td>
              <td>Kode terbaru di <code>main</code> (build lab 2e59b5f-13 dan edisi SENTINEL for School)</td>
              <td><Status status="available" /></td>
            </tr>
            <tr>
              <td><a href="#container-deployment">Pemasangan dengan container</a></td>
              <td>Pemasangan permanen di samping Wazuh</td>
              <td>Build yang didokumentasikan di halaman-halaman ini</td>
              <td><Status status="labTested" /></td>
            </tr>
            <tr>
              <td><DocLink to="setup-script">Pemasang <code>setup.sh</code></DocLink></td>
              <td>Pemasangan dengan container secara terpandu, sekaligus memasang Docker dan Wazuh jika belum ada</td>
              <td>Build yang didokumentasikan di halaman-halaman ini</td>
              <td><Status status="labTested" /></td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="from-source">Menjalankan dari kode sumber</H2>
      <GuideSummary
        purpose="Menjalankan backend dan server pengembangan dashboard langsung dari repositori publik."
        prerequisites={[
          <>Node.js 18 atau yang lebih baru, npm, dan Git di host Wazuh manager.</>,
          <>Akun yang bisa membaca <code>alerts.json</code>, atau salinan berkas alert untuk pengujian.</>,
        ]}
        result={
          <>
            Dashboard di <code>http://&lt;host&gt;:3000</code> yang berkomunikasi dengan backend di port 3001.
            Keduanya adalah server pengembangan yang memakai HTTP biasa.
          </>
        }
      />
      <Callout tone="status" title="Cara ini menghasilkan kode terbaru">
        Branch <code>main</code> berisi kode yang kini berjalan di laboratorium (build <code>2e59b5f-13</code>) dan
        edisi SENTINEL for School. Isinya bisa berbeda di beberapa bagian dari halaman-halaman ini, yang menjelaskan
        build <code>2e59b5f-11</code>, yaitu build yang dihasilkan pemasang.
      </Callout>

      <Steps>
        <Step title="Ambil kode dan pasang dependensinya">
          <CodeBlock
            code={`git clone https://github.com/wh1techapel/sentinel-wazuh-dashboard.git
cd sentinel-wazuh-dashboard
npm install --prefix backend
npm install --prefix frontend`}
          />
        </Step>
        <Step title="Buat konfigurasi backend">
          <CodeBlock code="cp backend/.env.example backend/.env" />
          <p>Buat hash kata sandi. Skrip ini meminta kata sandi minimal 12 karakter, lalu menampilkan hash bcrypt:</p>
          <CodeBlock code="npm run hash --prefix backend" />
          <p>Buat kunci rahasia untuk menandatangani token:</p>
          <CodeBlock code="openssl rand -base64 48" />
          <p>
            Sunting <code>backend/.env</code> dan isi setidaknya <code>ADMIN_USERNAME</code>,{" "}
            <code>ADMIN_PASSWORD_HASH</code>, <code>JWT_SECRET</code>, <code>ALERTS_JSON_PATH</code>, serta keempat
            nilai <code>SERVER_*</code>. Setiap variabel dijelaskan di{" "}
            <DocLink to="configuration">Referensi konfigurasi</DocLink>.
          </p>
        </Step>
        <Step title="Izinkan backend membaca alert">
          <p>
            Pada Wazuh yang dipasang dari paket, tambahkan akun yang akan menjalankan backend ke grup{" "}
            <code>wazuh</code>, lalu keluar dan masuk lagi agar keanggotaan grup yang baru berlaku:
          </p>
          <CodeBlock code={`sudo usermod -aG wazuh "$USER"`} />
          <p>
            Untuk evaluasi tanpa Wazuh manager, arahkan <code>ALERTS_JSON_PATH</code> ke salinan berkas alert, atau
            pakai data demo bawaan.
          </p>
        </Step>
        <Step title="Jalankan backend">
          <CodeBlock code="npm start --prefix backend" />
          <CodeBlock
            kind="output"
            code={`Server IP: <host address>
CORS allowlist: (CORS_ORIGINS unset) loopback + private LAN ranges only
Backend running on http://0.0.0.0:3001`}
          />
          <p>
            Proses langsung berhenti dengan pesan{" "}
            <code>FATAL: JWT_SECRET dan ADMIN_PASSWORD_HASH harus di-set di .env</code> jika salah satu nilai itu
            tidak ada.
          </p>
        </Step>
        <Step title="Jalankan dashboard di terminal kedua">
          <CodeBlock code="npm start --prefix frontend" />
          <p>
            Server pengembangan berjalan di port 3000. Dashboard memanggil backend di{" "}
            <code>http://&lt;same host&gt;:3001</code>, jadi port 3001 juga harus bisa dijangkau dari browser Anda.
          </p>
        </Step>
      </Steps>

      <H3 id="from-source-verify">Verifikasi</H3>
      <CodeBlock code="curl http://localhost:3001/api/health" />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":12,"ts":1793688008547}`} />
      <p>
        Lalu buka <code>http://&lt;host&gt;:3000</code> dan lanjutkan ke{" "}
        <DocLink to="first-sign-in">Masuk pertama kali</DocLink>.
      </p>
      <Callout tone="warning">
        Server pengembangan tidak dirancang untuk terus berjalan. Keduanya memakai HTTP biasa, dan token yang diterima
        saat masuk dikirim tanpa enkripsi. Untuk pemasangan permanen, tempatkan keduanya di belakang reverse proxy
        dengan TLS, atau pakai pemasangan dengan container.
      </Callout>

      <H2 id="container-deployment">Pemasangan dengan container (acuan lab)</H2>
      <p>
        Beginilah SENTINEL berjalan di laboratorium IoT Shield, berdampingan dengan Wazuh 4.14.8 di Docker. Susunan ini
        didokumentasikan agar Anda bisa memahami dan mereproduksi rancangannya. Berkas build-nya ada di repositori
        publik pada <code>installer/payload</code>, dan{" "}
        <DocLink to="setup-script">pemasang setup.sh</DocLink> menjalankan pemasangan ini untuk Anda.
      </p>

      <H3 id="container-layout">Susunan</H3>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Layanan</th>
              <th scope="col">Image</th>
              <th scope="col">Peran</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>sentinel-frontend</code></td>
              <td>nginx (tanpa hak istimewa) dengan dashboard hasil build</td>
              <td>HTTPS di 8443, menyajikan aplikasi, meneruskan <code>/api</code> ke backend</td>
            </tr>
            <tr>
              <td><code>sentinel-backend</code></td>
              <td>Node.js dengan backend</td>
              <td>Membaca alert dari volume log Wazuh dalam mode hanya-baca; tidak dipublikasikan di host</td>
            </tr>
            <tr>
              <td><code>sentinel-agents-sync</code></td>
              <td>BusyBox, tanpa jaringan</td>
              <td>
                Setiap 60 detik menulis <code>id name ip</code> dari <code>client.keys</code> ke berkas yang dibaca
                backend. Kuncinya tidak ikut disalin.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Ketiganya berjalan dengan sistem berkas root yang hanya-baca, semua capability Linux dicabut, dan{" "}
        <code>no-new-privileges</code>. Tidak satu pun yang me-mount socket Docker.
      </p>

      <H3 id="container-changes">Perbedaan dengan commit sumber</H3>
      <p>
        Build lab menerapkan empat patch ke commit <code>{documentedBuild.upstreamCommit}</code>, yaitu sumber yang
        di-build oleh pemasang. Dua patch pertama kecil dan tetap kompatibel dengan versi sebelumnya. Dua patch
        terakhir menambahkan antarmuka dan field alert yang dijelaskan dokumentasi ini.
      </p>
      <ul>
        <li>
          <code>REACT_APP_API_BASE</code>: di-build dengan nilai kosong, sehingga dashboard memanggil{" "}
          <code>/api</code> di origin-nya sendiri melalui nginx, bukan <code>http://&lt;host&gt;:3001</code>. Tanpa
          perubahan ini, dashboard yang disajikan lewat HTTPS tidak bisa menjangkau API.
        </li>
        <li>
          <code>TRUST_PROXY</code>: membuat backend memercayai <code>X-Forwarded-For</code> dari jaringan proxy,
          sehingga batas laju percobaan masuk (<i>rate limit</i>) berlaku per klien, bukan untuk proxy.
        </li>
        <li>
          Antarmuka: sidebar dengan halaman terpisah untuk ringkasan, alert, penyerang, MITRE ATT&amp;CK, agent,
          laporan, dan pengaturan. Lihat <DocLink to="interface">Navigasi dashboard</DocLink>.
        </li>
        <li>
          Data alert: ID teknik dan taktik ATT&amp;CK di setiap alert, flag <code>has_source_ip</code> untuk event
          host yang tidak membawa alamat sumber, rentang IPv6 privat dan 100.64.0.0/10 yang dihitung sebagai
          internal, serta perbaikan agar laporan 7 hari tidak pernah dijawab dengan data peta 24 jam. Lihat{" "}
          <DocLink to="api">Referensi API</DocLink>.
        </li>
      </ul>

      <H3 id="container-compose">Konfigurasi runtime</H3>
      <p>
        Bagian yang relevan dari berkas Compose di lab, dengan nilai yang spesifik untuk lokasi pemasangan diganti
        placeholder:
      </p>
      <CodeBlock kind="file" title="docker-compose.yml (cuplikan)" code={composeExcerpt} />
      <p>
        Nilai rahasia diambil dari berkas <code>.env</code> di sebelahnya, yang hanya bisa dibaca root. Di berkas itu,
        apit hash bcrypt dengan tanda kutip tunggal; hash tersebut berisi karakter <code>$</code> yang jika tidak
        dikutip akan coba diekspansi oleh Compose.
      </p>

      <H3 id="container-verify">Verifikasi</H3>
      <CodeBlock code="sudo docker compose ps" />
      <p>
        Ketiga layanan seharusnya berstatus <code>(healthy)</code>. Pemeriksaan kesehatan backend hanya lolos jika
        backend bisa menandatangani token, membaca <code>alerts.json</code>, dan menjawab <code>/api/alerts</code>.
        Lalu periksa jalur melalui proxy:
      </p>
      <CodeBlock code="curl -k https://localhost:8443/api/health" />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":4180,"ts":1793688008547}`} />
      <p>
        <code>-k</code> melewati verifikasi sertifikat untuk uji lokal ini. Browser seharusnya memercayai sertifikat
        dengan cara yang benar; lihat <DocLink to="first-sign-in" hash="certificate">Masuk pertama kali</DocLink>.
      </p>

      <H2 id="installer">Skrip pemasang</H2>
      <p>
        <code>setup.sh</code> menghasilkan susunan container yang persis sama: skrip ini membangun image yang sama,
        menulis berkas Compose seperti cuplikan di atas sesuai pemasangan Wazuh Anda, serta membuat nilai rahasia dan
        sertifikatnya. Lihat <DocLink to="setup-script">Memasang dengan setup.sh</DocLink>.
      </p>
    </>
  );
}
