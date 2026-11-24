import type { ReactNode } from "react";

import { CodeBlock } from "@/components/docs/CodeBlock";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

type Row = [name: string, def: ReactNode, description: ReactNode];

const backendVars: Row[] = [
  ["JWT_SECRET", "— (wajib)", <>Kunci rahasia untuk menandatangani token yang diterbitkan saat masuk. Gunakan nilai acak yang panjang. Backend menolak berjalan tanpa variabel ini.</>],
  ["ADMIN_USERNAME", "—", <>Nama pengguna untuk satu-satunya akun.</>],
  ["ADMIN_PASSWORD_HASH", "— (wajib)", <>Hash bcrypt dari kata sandi akun, hasil <code>npm run hash</code> (cost 12). Backend menolak berjalan tanpa variabel ini.</>],
  ["ALERTS_JSON_PATH", <code key="a">/var/ossec/logs/alerts/alerts.json</code>, <>Berkas alert yang dibaca. Berkas apa pun dengan format yang sama bisa dipakai, dan ini berguna untuk pengujian.</>],
  ["CLIENT_KEYS_PATH", <code key="c">/var/ossec/etc/client.keys</code>, <>Berkas berisi daftar agent dengan format <code>id name ip [key]</code>. Hanya tiga kolom pertama yang dipakai. Lihat <a href="#agent-list">Daftar agent</a>.</>],
  ["SERVER_LAT, SERVER_LON", "-7.4333, 109.2333", <>Posisi server yang dipantau di peta, yaitu tujuan setiap jalur serangan. Sumber internal juga digambar di posisi ini.</>],
  ["SERVER_CITY, SERVER_COUNTRY", "Server, Indonesia", <>Label untuk penanda server dan untuk sumber internal.</>],
  ["PORT", "3001", <>Port tempat backend menerima koneksi.</>],
  ["BIND_HOST", "0.0.0.0", <>Alamat tempat backend menerima koneksi. Isi dengan <code>127.0.0.1</code> jika satu-satunya klien adalah reverse proxy di host yang sama.</>],
  ["CORS_ORIGINS", "kosong", <>Daftar origin yang diizinkan memanggil API dari browser, ditulis persis dan dipisahkan koma. Lihat <a href="#cors">Origin browser</a>.</>],
  ["TRUST_PROXY", "loopback", <>Proxy mana saja yang boleh mengisi <code>X-Forwarded-For</code>, dalam sintaks Express, misalnya <code>loopback, 172.30.10.0/24</code>. Hanya di build lab.</>],
  ["NODE_ENV", "—", <>Isi dengan <code>production</code> di luar lingkungan pengembangan.</>],
];

export default function Configuration() {
  return (
    <>
      <p>
        Perilaku sisi server dikonfigurasi dengan variabel lingkungan, yang dibaca satu kali saat backend mulai
        berjalan. Sementara itu, preferensi tampilan per pengguna diatur di dashboard; lihat{" "}
        <DocLink to="settings">Pengaturan</DocLink>.
      </p>

      <H2 id="backend-variables">Variabel lingkungan backend</H2>
      <p>
        Jika SENTINEL dijalankan dari kode sumber, variabel ini ditulis di <code>backend/.env</code>. Pada
        pemasangan dengan container, nilainya berasal dari berkas Compose dan <code>.env</code> miliknya.
      </p>
      <div className="docs-table-wrap">
        <table className="docs-table-vars">
          <thead>
            <tr>
              <th scope="col">Variabel</th>
              <th scope="col">Bawaan</th>
              <th scope="col">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {backendVars.map(([name, def, description]) => (
              <tr key={name}>
                <td><code>{name}</code></td>
                <td>{def}</td>
                <td>{description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Callout tone="note" title="Variabel yang tidak dipakai">
        <code>WAZUH_API_URL</code>, <code>WAZUH_USERNAME</code>, dan <code>WAZUH_PASSWORD</code> tercantum di{" "}
        <code>.env.example</code> sebagai placeholder untuk fitur mendatang. Backend tidak membacanya; biarkan
        kosong.
      </Callout>

      <H3 id="dashboard-build-variables">Variabel build dashboard</H3>
      <p>Nilai variabel berikut ditetapkan saat dashboard di-build atau dijalankan dengan <code>npm start</code>:</p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Variabel</th>
              <th scope="col">Bawaan</th>
              <th scope="col">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>REACT_APP_API_PORT</code></td>
              <td>3001</td>
              <td>Port backend yang dihubungi dashboard pada nama host yang sama dengan dashboard.</td>
            </tr>
            <tr>
              <td><code>REACT_APP_API_BASE</code></td>
              <td>tidak diatur</td>
              <td>
                Hanya di build lab. Jika diatur (lab mengaturnya ke string kosong), dashboard memanggil{" "}
                <code>&lt;base&gt;/api</code>, bukan <code>http://&lt;host&gt;:&lt;port&gt;/api</code>.
              </td>
            </tr>
            <tr>
              <td><code>PORT</code></td>
              <td>3000</td>
              <td>Port server pengembangan, di <code>frontend/.env</code>.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <H2 id="secrets">Membuat nilai rahasia</H2>
      <p>Hash kata sandi (kata sandi diminta secara interaktif):</p>
      <CodeBlock code="npm run hash --prefix backend" />
      <p>Kunci rahasia untuk menandatangani token:</p>
      <CodeBlock code="openssl rand -base64 48" />
      <Callout tone="warning">
        Pastikan <code>.env</code> hanya bisa dibaca pemiliknya (<code>chmod 600</code>), jangan pernah
        menyertakannya dalam commit, dan jangan memakai ulang kata sandi Wazuh. Mengubah <code>JWT_SECRET</code>{" "}
        membuat semua pengguna keluar dari sesinya.
      </Callout>

      <H2 id="sign-in-rules">Aturan masuk</H2>
      <ul>
        <li>Hanya ada satu akun, yang ditentukan oleh <code>ADMIN_USERNAME</code> dan <code>ADMIN_PASSWORD_HASH</code>. Akun ini berperan sebagai <Ui>Administrator</Ui>; tidak ada peran lain.</li>
        <li>Proses masuk yang berhasil mengembalikan token yang berlaku selama <strong>1 jam</strong>. Token ini tidak diperpanjang; setelah satu jam, dashboard kembali ke layar masuk.</li>
        <li>Percobaan yang gagal dibatasi per alamat klien: setelah 5 kali gagal dalam 15 menit, percobaan berikutnya mendapat <code>429</code>, dan setelah 10 kali gagal, alamat tersebut dikunci selama 1 jam.</li>
        <li>Kedua penghitung itu disimpan di memori backend dan kembali ke nol saat backend dimulai ulang.</li>
        <li>Saat Anda keluar, token dihapus dari browser. Token itu sendiri tetap berlaku sampai kedaluwarsa.</li>
      </ul>

      <H2 id="location-overrides">Penetapan lokasi manual</H2>
      <p>
        Hasil GeoIP bersifat perkiraan dan terkadang salah, misalnya untuk jaringan seluler atau satelit. Anda bisa
        menetapkan lokasi alamat tertentu di <code>known-locations.json</code>, yang terletak di samping kode backend
        (di container lab, berkas ini di-mount dari <code>config/</code>):
      </p>
      <CodeBlock
        kind="file"
        title="known-locations.json"
        code={`{
  "203.0.113.10": { "city": "Purwokerto", "country": "Indonesia", "lat": -7.4256, "lon": 109.2297 },
  "192.168.50.99": { "city": "Lab attacker", "country": "Indonesia", "lat": -7.43, "lon": 109.25 }
}`}
      />
      <ul>
        <li>Setiap entri harus memiliki <code>lat</code> dan <code>lon</code> berupa angka; entri yang tidak memenuhinya diabaikan.</li>
        <li>Berkas dimuat ulang secara otomatis saat berubah; backend tidak perlu dimulai ulang.</li>
        <li>Lokasi yang ditetapkan di sini lebih diutamakan daripada GeoIP, dan alamat yang lokasinya ditetapkan tidak pernah dikirim ke <code>ip-api.com</code>.</li>
        <li>Jika lokasi sebuah alamat privat ditetapkan di sini, alamat itu tampil sebagai sumber eksternal di posisi tersebut. Lab memakai cara ini agar mesin penyerang tampil di peta, bukan bertumpuk di atas server.</li>
      </ul>

      <H2 id="agent-list">Daftar agent</H2>
      <p>
        Halaman <DocLink to="agents">Agents</DocLink> dan pemilih sumber mencantumkan manager itu sendiri sebagai
        agent <code>000</code>, dengan nama host backend sebagai namanya, ditambah setiap baris dari{" "}
        <code>CLIENT_KEYS_PATH</code>. Baris yang diawali <code>#</code> atau <code>!</code> (agent yang sudah
        dihapus) dilewati. Jika berkas tidak bisa dibaca, hanya manager yang dicantumkan.
      </p>
      <p>
        Karena <code>client.keys</code> menyimpan kunci rahasia setiap agent, berikan backend salinan tanpa kolom
        keempat. Sidecar di lab melakukannya seperti ini, setiap 60 detik:
      </p>
      <CodeBlock
        kind="file"
        title="Perintah sidecar"
        code={`awk 'NF>=3 && $1 !~ /^[!#]/ {print $1, $2, $3}' /wazuh-etc/client.keys > /out/.agents.tmp \\
  && chmod 0644 /out/.agents.tmp && mv -f /out/.agents.tmp /out/agents.list`}
      />

      <H2 id="cors">Origin browser (CORS)</H2>
      <p>
        API hanya menerima permintaan browser dari origin yang diizinkan. Permintaan tanpa header{" "}
        <code>Origin</code>, seperti dari <code>curl</code>, tidak terpengaruh, tetapi tetap memerlukan token.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col"><code>CORS_ORIGINS</code></th>
              <th scope="col">Origin browser yang diizinkan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>kosong</td>
              <td>Port mana pun di <code>localhost</code>, 127.x, 10.x, 172.16–31.x, dan 192.168.x</td>
            </tr>
            <tr>
              <td><code>https://10.0.0.5:8443</code></td>
              <td>Persis origin tersebut</td>
            </tr>
            <tr>
              <td><code>https://10.0.0.5:8443,https://soc.example.lan:8443</code></td>
              <td>Salah satu dari keduanya</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Cantumkan setiap alamat yang dipakai orang untuk membuka dashboard, termasuk alamat VPN dan nama host. Origin
        yang tidak diizinkan tidak mendapat header CORS, dan browser memblokir responsnya; lihat{" "}
        <DocLink to="troubleshooting" hash="cors-blocked">Pemecahan masalah</DocLink>.
      </p>

      <H2 id="tls">HTTPS</H2>
      <p>
        Backend memakai HTTP biasa. Sajikan dashboard melalui reverse proxy yang menangani TLS, seperti yang
        dilakukan container nginx di lab pada port 8443. Lab memakai sertifikat dari otoritas sertifikat (CA)
        internal, yang sertifikat root-nya dipasang satu kali di perangkat setiap administrator.
      </p>
    </>
  );
}
