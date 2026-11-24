import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, H2, H3 } from "@/components/docs/primitives";

const alertExample = `{
  "id": "1793667602.100241",
  "timestamp": "2026-11-03T02:59:02.831+0000",
  "rule_id": "31106",
  "rule_description": "A web attack returned code 200 (success).",
  "rule_level": 12,
  "source_ip": "192.0.2.201",
  "has_source_ip": true,
  "has_external_ip": true,
  "source_country": "United States",
  "source_city": "Ashburn",
  "source_lat": 39.0438,
  "source_lon": -77.4874,
  "geo_resolved": true,
  "destination_ip": "192.168.50.11",
  "destination_country": "Indonesia",
  "destination_city": "Purwokerto",
  "destination_lat": -7.4333,
  "destination_lon": 109.2333,
  "service": "OTHER",
  "port": 0,
  "mitre_technique": ["Exploit Public-Facing Application"],
  "mitre_id": ["T1190"],
  "mitre_tactic": ["Initial Access"],
  "agent_id": "001",
  "agent_name": "web-01",
  "agent_ip": "192.168.50.11",
  "full_log": "192.0.2.201 - - [...] \\"GET /search.php?q=... HTTP/1.1\\" 200 153 ..."
}`;

const metaExample = `"meta": {
  "window_hours": 24,
  "limit": 500,
  "agent": "all",
  "read": { "bytesScanned": 168891, "linesScanned": 262, "stoppedBecause": "start-of-file", "readMs": 1.7 },
  "geo": { "requested": 1, "unique": 1, "cacheHits": 0, "lookedUp": 1, "batchesSent": 0 },
  "coverage": { "complete": true, "from": "2026-11-04T12:00:00.000Z" },
  "rolled_up": 0,
  "rollups": [],
  "total_ms": 47.9,
  "cached": false
}`;

export default function Api() {
  return (
    <>
      <p>
        Dashboard berkomunikasi dengan backend melalui API JSON kecil di bawah <code>/api</code>. API ini
        didokumentasikan di sini untuk keperluan pemecahan masalah dan pembuatan skrip. API ini adalah antarmuka
        internal dan bisa berubah dari satu build ke build berikutnya.
      </p>
      <Callout tone="note">
        Pada pemasangan dengan container, API diakses melalui alamat dashboard, misalnya{" "}
        <code>https://&lt;host&gt;:8443/api/…</code>. Jika SENTINEL dijalankan dari kode sumber, alamatnya{" "}
        <code>http://&lt;host&gt;:3001/api/…</code>. Contoh di bawah memakai <code>$SENTINEL</code> sebagai URL
        dasar tersebut.
      </Callout>

      <H2 id="endpoints">Daftar endpoint</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Metode dan path</th>
              <th scope="col">Token</th>
              <th scope="col">Kegunaan</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>GET /api/health</code></td><td>Tidak</td><td>Status hidup backend: <code>status</code>, <code>uptime_s</code>, <code>ts</code></td></tr>
            <tr><td><code>POST /api/auth/login</code></td><td>Tidak</td><td>Masuk; mengembalikan token yang berlaku selama satu jam</td></tr>
            <tr><td><code>GET /api/auth/verify</code></td><td>Ya</td><td>Memeriksa token; mengembalikan data pengguna</td></tr>
            <tr><td><code>POST /api/auth/logout</code></td><td>Ya</td><td>Mencatat proses keluar di log; token tetap berlaku sampai kedaluwarsa</td></tr>
            <tr><td><code>GET /api/alerts</code></td><td>Ya</td><td>Alert yang sudah dinormalisasi dari <code>alerts.json</code></td></tr>
            <tr><td><code>GET /api/alerts/demo</code></td><td>Ya</td><td>12 alert demo yang isinya tetap</td></tr>
            <tr><td><code>GET /api/agents</code></td><td>Ya</td><td>Manager dan agent yang terdaftar</td></tr>
            <tr><td><code>GET /api/test</code></td><td>Ya</td><td>Pemeriksaan backend beserta penghitung cache GeoIP</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="authentication">Autentikasi</H2>
      <p>Minta token, lalu kirimkan sebagai bearer token:</p>
      <CodeBlock
        code={`curl -s -X POST "$SENTINEL/api/auth/login" \\
  -H 'Content-Type: application/json' \\
  -d '{"username":"admin","password":"<password>"}'`}
      />
      <CodeBlock
        kind="output"
        code={`{"token":"<token>","expiresIn":3600,"user":{"username":"admin","role":"admin"}}`}
      />
      <p>
        Hindari menaruh kata sandi asli di riwayat shell Anda; bacalah kata sandi dari berkas atau dari prompt.
        Kemungkinan kesalahan:
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Isi respons</th>
              <th scope="col">Arti</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>400</td><td><code>Invalid credentials</code></td><td>Field tidak ada atau bukan string</td></tr>
            <tr><td>401</td><td><code>Invalid credentials</code></td><td>Nama pengguna atau kata sandi salah</td></tr>
            <tr><td>401</td><td><code>Authentication required</code></td><td>Tidak ada token pada endpoint yang dilindungi</td></tr>
            <tr><td>403</td><td><code>Invalid or expired token</code></td><td>Token kedaluwarsa atau ditandatangani dengan kunci rahasia lain</td></tr>
            <tr><td>429</td><td>Pesan berbahasa Indonesia</td><td>Pembatasan percobaan (5 kali gagal dalam 15 menit) atau penguncian (10 kali gagal, 1 jam)</td></tr>
          </tbody>
        </table>
      </div>

      <H2 id="alerts">GET /api/alerts</H2>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Parameter</th>
              <th scope="col">Bawaan</th>
              <th scope="col">Rentang nilai</th>
              <th scope="col">Arti</th>
            </tr>
          </thead>
          <tbody>
            <tr><td><code>hours</code></td><td>24</td><td>1–168</td><td>Rentang waktu</td></tr>
            <tr><td><code>limit</code></td><td>500</td><td>1–5000</td><td>Jumlah alert maksimum setelah penyaringan</td></tr>
            <tr><td><code>agent</code></td><td><code>all</code></td><td><code>all</code> atau 1–5 digit</td><td>ID agent, misalnya <code>001</code>; nilai lain diperlakukan sebagai <code>all</code></td></tr>
          </tbody>
        </table>
      </div>
      <CodeBlock code={`curl -s "$SENTINEL/api/alerts?hours=6&limit=1000&agent=001" -H "Authorization: Bearer $TOKEN"`} />
      <p>
        Respons berisi <code>success</code>, <code>count</code>, <code>alerts</code> (terbaru lebih dulu), dan{" "}
        <code>meta</code>. Contoh satu alert:
      </p>
      <CodeBlock kind="output" title="Objek alert" code={alertExample} />
      <H3 id="alert-fields">Field yang perlu penjelasan</H3>
      <ul>
        <li><code>has_source_ip</code>: <code>false</code> untuk event host; dalam hal ini <code>source_ip</code> berisi alamat agent atau server.</li>
        <li><code>has_external_ip</code>: <code>true</code> untuk alamat publik dan untuk alamat yang lokasinya ditetapkan manual.</li>
        <li><code>geo_resolved</code>: <code>false</code> jika lokasinya tidak ditemukan; dalam hal ini <code>source_lat</code> dan <code>source_lon</code> bernilai <code>null</code>.</li>
        <li><code>service</code> dan <code>port</code>: ditebak dari deskripsi rule, lihat <DocLink to="how-it-works" hash="normalize">Normalisasi</DocLink>.</li>
        <li><code>mitre_id</code> dan <code>mitre_technique</code>: daftar paralel yang disalin dari rule Wazuh.</li>
      </ul>
      <H3 id="alerts-meta">Blok meta</H3>
      <CodeBlock kind="output" code={metaExample} />
      <p>
        <code>read.stoppedBecause</code> menjelaskan alasan pembacaan berhenti. <code>cached: true</code> berarti
        respons disajikan ulang dari memori; dalam hal ini, angka waktunya menggambarkan penyusunan respons yang
        asli.
      </p>

      <H2 id="agents">GET /api/agents</H2>
      <CodeBlock kind="output" code={`{"agents":[{"id":"000","name":"demo-manager","ip":"127.0.0.1","local":true},{"id":"001","name":"web-01","ip":"192.168.50.11","local":false}]}`} />
      <p>
        Agent <code>000</code> adalah manager, dinamai sesuai host backend. Jika <code>ip</code> bernilai{" "}
        <code>any</code>, agent tersebut terdaftar tanpa alamat tetap.
      </p>

      <H2 id="health">GET /api/health</H2>
      <p>Bersifat publik dan tidak pernah di-cache, untuk sistem pemantauan dan load balancer.</p>
      <CodeBlock code={`curl -s "$SENTINEL/api/health"`} />
      <CodeBlock kind="output" code={`{"status":"ok","uptime_s":4180,"ts":1793688008547}`} />
    </>
  );
}
