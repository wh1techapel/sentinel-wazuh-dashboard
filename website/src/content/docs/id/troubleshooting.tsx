import offline from "@/assets/screenshots/backend-offline-banner.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, Problem, Ui } from "@/components/docs/primitives";

const logLine = `Alerts: 262 in 48ms | read 262 lines (165KB, stop=start-of-file) | geo 10 unique, 9 cached, 1 batch(es)`;

export default function Troubleshooting() {
  return (
    <>
      <p>
        Setiap entri menjelaskan apa yang Anda lihat, mengapa hal itu terjadi, cara memastikan penyebabnya, cara
        memperbaikinya, dan cara memeriksa hasil perbaikannya. Jika perintah untuk kedua cara pemasangan berbeda,
        keduanya dicantumkan. Jalankan perintah container dari direktori yang berisi berkas Compose SENTINEL.
      </p>

      <H2 id="first-checks">Pemeriksaan awal</H2>
      <p>Sebagian besar pertanyaan terjawab di tiga tempat ini:</p>
      <ul>
        <li>
          <strong>Bilah atas dan status di sidebar:</strong> <Ui>LIVE</Ui> atau <Ui>OFFLINE</Ui>, waktu sejak
          pembaruan terakhir, dan waktu alert terbaru.
        </li>
        <li>
          <strong><DocLink to="settings" hash="system-status">Pengaturan → Status sistem</DocLink>:</strong> uptime
          backend, jumlah baris yang dibaca dari <code>alerts.json</code>, dan penghitung cache GeoIP.
        </li>
        <li>
          <strong>Log backend.</strong> Setiap permintaan alert menulis satu baris:
        </li>
      </ul>
      <CodeBlock kind="output" title="Baris log backend" code={logLine} />
      <p>
        <code>stop=</code> menunjukkan alasan pembacaan berhenti (lihat{" "}
        <DocLink to="how-it-works" hash="read">alur pemrosesan alert</DocLink>), dan bagian <code>geo</code>{" "}
        menunjukkan berapa alamat yang perlu dicari lokasinya. Untuk membaca log:
      </p>
      <CodeBlock title="Pemasangan dengan container" code="sudo docker compose logs --tail 100 sentinel-backend" />
      <p>
        Jika SENTINEL dijalankan dari kode sumber, log tersebut adalah keluaran{" "}
        <code>npm start --prefix backend</code>.
      </p>

      <H2 id="connection">Koneksi dan proses masuk</H2>

      <Problem
        id="backend-offline"
        title="Dashboard menampilkan OFFLINE"
        symptoms={
          <>
            <Screenshot
              src={offline}
              alt="Bilah atas dengan indikator OFFLINE berwarna merah dan sebuah banner: Koneksi ke backend terputus. Status OFFLINE. Data yang tampil mungkin tidak terbaru."
              caption="Banner ini memberi tahu bahwa koneksi ke backend terputus dan data yang tampil mungkin sudah tidak terbaru."
            />
            <p>Sidebar menampilkan <Ui>Backend offline</Ui>. Angka tidak lagi berubah.</p>
          </>
        }
        causes={
          <ul>
            <li>Backend tidak berjalan, atau langsung keluar saat dijalankan karena kesalahan konfigurasi.</li>
            <li>Reverse proxy tidak bisa menjangkau backend.</li>
            <li>Perangkat Anda kehilangan koneksi ke server, misalnya karena VPN terputus.</li>
          </ul>
        }
        diagnose={
          <>
            <CodeBlock title="Pemasangan dengan container" code="sudo docker compose ps" />
            <CodeBlock title="Kedua cara pemasangan, di server" code="curl http://localhost:3001/api/health" />
            <p>
              Pada pemasangan dengan container, port 3001 tidak dipublikasikan; gunakan{" "}
              <code>curl -k https://localhost:8443/api/health</code> sebagai gantinya. Lalu cari baris{" "}
              <code>FATAL</code> atau stack trace di log backend.
            </p>
          </>
        }
        resolve={
          <>
            <p>
              Perbaiki masalah yang dilaporkan log. Tanpa <code>JWT_SECRET</code> atau{" "}
              <code>ADMIN_PASSWORD_HASH</code>, backend langsung berhenti. Setelah itu, jalankan lagi backend:
            </p>
            <CodeBlock title="Pemasangan dengan container" code="sudo docker compose up -d sentinel-backend" />
            <p>Jika SENTINEL berjalan dari kode sumber, jalankan lagi <code>npm start --prefix backend</code>.</p>
          </>
        }
        verify={
          <p>
            Health check mengembalikan <code>{`{"status":"ok",…}`}</code>, dan dalam 10 detik bilah atas
            menampilkan <Ui>LIVE</Ui> serta banner menghilang.
          </p>
        }
      />

      <Problem
        id="sign-in-fails"
        title="Gagal masuk"
        symptoms={
          <p>
            <code>Invalid credentials</code>, <code>Terlalu banyak percobaan login…</code>, atau{" "}
            <code>Account terkunci…</code>.
          </p>
        }
        causes={
          <ul>
            <li>Nama pengguna atau kata sandi salah.</li>
            <li>
              Hash di konfigurasi rusak. Di berkas <code>.env</code> Compose, hash bcrypt yang tidak diapit tanda kutip
              kehilangan bagian <code>$…</code> di dalamnya.
            </li>
            <li>
              Lima kali gagal dalam 15 menit, atau sepuluh kali gagal secara keseluruhan, dari alamat Anda memicu
              pembatasan percobaan atau penguncian.
            </li>
            <li>
              Di belakang proxy tanpa <code>TRUST_PROXY</code>, semua pengguna tampak berasal dari alamat proxy yang
              sama, sehingga kegagalan satu orang mengunci semua pengguna.
            </li>
          </ul>
        }
        diagnose={
          <p>
            Untuk setiap kegagalan, backend mencatat <code>[AUTH] Failed login from &lt;address&gt;</code> di log.
            Jika alamat yang tercatat adalah alamat proxy, bukan alamat pengguna, berarti <code>TRUST_PROXY</code>{" "}
            belum diatur.
          </p>
        }
        resolve={
          <ul>
            <li>
              Buat hash baru dengan <code>npm run hash --prefix backend</code>, lalu, di berkas <code>.env</code>{" "}
              Compose, apit hash itu dengan tanda kutip tunggal.
            </li>
            <li>Tunggu sampai batasnya berakhir, atau mulai ulang backend: penghitungnya hanya disimpan di memori.</li>
            <li>
              Atur <code>TRUST_PROXY</code> ke jaringan proxy (lihat{" "}
              <DocLink to="configuration">Referensi konfigurasi</DocLink>).
            </li>
          </ul>
        }
        verify={
          <p>
            Log menampilkan <code>[AUTH] Login successful from &lt;your address&gt;</code> dan halaman Overview
            terbuka.
          </p>
        }
      />

      <Problem
        id="signed-out"
        title="Dashboard kembali ke layar masuk"
        symptoms={<p>Anda dikembalikan ke layar masuk saat sedang bekerja.</p>}
        causes={
          <ul>
            <li>Sesi sudah mencapai masa berlakunya, yaitu satu jam. Ini perilaku yang normal.</li>
            <li><code>JWT_SECRET</code> diubah, atau backend dipasang ulang dengan kunci rahasia baru.</li>
          </ul>
        }
        diagnose={
          <p>
            Perhatikan kapan terakhir kali Anda masuk. Jika Anda dikeluarkan tepat satu jam kemudian, penyebabnya
            adalah batas sesi.
          </p>
        }
        resolve={<p>Masuk lagi. Mode data dan preferensi Anda tetap tersimpan di browser.</p>}
        verify={<p>Setelah Anda masuk, halaman dan cakupan sebelumnya dipulihkan.</p>}
      />

      <Problem
        id="cors-blocked"
        title="Permintaan diblokir saat dashboard dibuka lewat alamat lain"
        symptoms={
          <p>
            Proses masuk atau pemuatan data gagal dari satu alamat (misalnya alamat VPN atau nama host), tetapi
            berhasil dari alamat lain. Konsol browser melaporkan bahwa sebuah permintaan diblokir oleh kebijakan CORS.
          </p>
        }
        causes={
          <ul>
            <li>
              <code>CORS_ORIGINS</code> diisi, tetapi tidak mencantumkan origin yang persis sama, termasuk skema dan
              port-nya.
            </li>
            <li>
              <code>CORS_ORIGINS</code> kosong, dan alamatnya bukan loopback atau rentang privat, misalnya nama host
              publik.
            </li>
          </ul>
        }
        diagnose={
          <p>
            Bandingkan origin di bilah alamat, misalnya <code>https://soc.example.lan:8443</code>, dengan{" "}
            <code>CORS_ORIGINS</code>.
          </p>
        }
        resolve={
          <p>Tambahkan origin tersebut ke <code>CORS_ORIGINS</code> (dipisahkan koma), lalu mulai ulang backend.</p>
        }
        verify={<p>Masuk dari alamat tersebut berhasil, dan konsol browser tidak menampilkan kesalahan CORS.</p>}
      />

      <H2 id="data">Data</H2>

      <Problem
        id="demo-data"
        title="Dashboard selalu menampilkan beberapa alert yang sama"
        symptoms={
          <p>
            Dua belas alert dari Beijing, Moscow, Amsterdam, dan kota lain, lencana <Ui>Demo</Ui> di bilah atas,
            serta <Ui>Mode demo · data contoh</Ui> di sidebar.
          </p>
        }
        causes={
          <p>
            Browser sedang dalam mode Demo data, yaitu mode bawaan untuk browser yang belum pernah memakai
            SENTINEL.
          </p>
        }
        diagnose={<p>Lihat <Ui>Sumber data</Ui> di sidebar.</p>}
        resolve={<p>Buka <Ui>Sumber data</Ui>, lalu pilih <Ui>Real alerts</Ui>.</p>}
        verify={<p>Lencana Demo menghilang, dan sidebar menampilkan waktu alert sungguhan yang terbaru.</p>}
      />

      <Problem
        id="empty-dashboard"
        title="Mode Real alerts tidak menampilkan alert apa pun"
        symptoms={
          <p>
            Semua kotak ringkasan menunjukkan 0, sidebar menampilkan <Ui>Tidak ada event dalam N jam</Ui>, dan peta
            menampilkan <Ui>NO THREATS DETECTED</Ui>.
          </p>
        }
        causes={
          <ul>
            <li>
              Backend tidak bisa membuka <code>alerts.json</code>: <code>ALERTS_JSON_PATH</code> salah, izin akses
              kurang, atau volume tidak ada.
            </li>
            <li>Wazuh tidak menulis alert: manager berhenti, atau keluaran JSON dinonaktifkan.</li>
            <li>
              Tidak ada alert dengan level 3 atau lebih tinggi dalam rentang waktu tersebut, misalnya tepat setelah
              rotasi harian.
            </li>
            <li>Cakupan dashboard diatur ke satu agent yang tidak memiliki alert.</li>
          </ul>
        }
        diagnose={
          <>
            <p>
              Baca baris log backend. <code>stop=open-failed: EACCES</code> berarti izin ditolak, sedangkan{" "}
              <code>stop=open-failed: ENOENT</code> berarti path salah atau mount tidak ada. Jika berkas bisa dibuka,
              pastikan Wazuh menulis ke berkas itu:
            </p>
            <CodeBlock title="Wazuh yang dipasang dari paket" code="sudo tail -n 1 /var/ossec/logs/alerts/alerts.json" />
            <CodeBlock
              title="Wazuh di Docker (single-node), dari direktori Compose-nya"
              code="sudo docker compose exec wazuh.manager tail -n 1 /var/ossec/logs/alerts/alerts.json"
            />
            <p>Nilai <code>timestamp</code> di baris terakhir seharusnya menunjukkan waktu yang belum lama berlalu.</p>
          </>
        }
        resolve={
          <ul>
            <li>
              Perbaiki path, atau beri backend akses baca (grup <code>wazuh</code>); untuk container, periksa mount
              volume dan <code>group_add</code>.
            </li>
            <li>Jalankan Wazuh manager, atau aktifkan <code>jsonout_output</code> di konfigurasinya.</li>
            <li>Pilih <Ui>Semua sumber</Ui> sebagai cakupan, atau pilih rentang yang lebih panjang di Pengaturan.</li>
          </ul>
        }
        verify={
          <p>
            <DocLink to="settings" hash="system-status">Status sistem</DocLink> menampilkan jumlah baris lebih dari
            nol untuk <Ui>Pembacaan alerts.json</Ui>, dan kotak ringkasan menampilkan alert.
          </p>
        }
      />

      <Problem
        id="not-updating"
        title="Angka tidak diperbarui"
        symptoms={<p>Waktu di samping tombol pembaruan terus bertambah; alert Wazuh yang baru tidak muncul.</p>}
        causes={
          <ul>
            <li>Interval pembaruan diatur ke Manual.</li>
            <li>Mode demo sedang aktif; data demo tidak pernah berubah.</li>
            <li>
              Backend sedang offline. Jika pembaruan di latar belakang gagal, data sebelumnya tetap tampil di layar.
            </li>
          </ul>
        }
        diagnose={<p>Periksa mode di sidebar, interval di Pengaturan, dan indikator LIVE.</p>}
        resolve={
          <p>
            Pilih salah satu interval, beralih ke Real alerts, atau perbaiki backend (lihat{" "}
            <a href="#backend-offline">OFFLINE</a>).
          </p>
        }
        verify={<p>Waktu pembaruan tetap lebih singkat daripada interval yang dipilih.</p>}
      />

      <Problem
        id="capped"
        title="Total menampilkan “batas” atau tampak terlalu rendah"
        symptoms={
          <p>Muncul <Ui>batas</Ui> di samping total, atau ada pemberitahuan di laporan tentang batas pembacaan.</p>
        }
        causes={
          <p>
            Jumlah alert dalam rentang waktu itu melebihi batas alert, sehingga alert yang paling lama tidak dimuat.
          </p>
        }
        diagnose={<p>Log backend menampilkan <code>stop=max-alerts</code>.</p>}
        resolve={<p>Naikkan <Ui>Batas jumlah alert</Ui> atau perpendek <Ui>Rentang waktu data</Ui> di Pengaturan.</p>}
        verify={
          <p>
            <code>batas</code> menghilang; log menampilkan <code>stop=time-cutoff</code> atau{" "}
            <code>stop=start-of-file</code>.
          </p>
        }
      />

      <H2 id="map">Peta</H2>

      <Problem
        id="map-no-sources"
        title="Alert ada, tetapi peta menampilkan sedikit sumber atau tidak sama sekali"
        symptoms={
          <p>
            Kotak ringkasan menghitung alert, tetapi peta tidak menampilkan penanda sumber, atau jumlah penandanya
            lebih sedikit daripada jumlah sumber.
          </p>
        }
        causes={
          <ul>
            <li>
              Alert tersebut adalah event host atau berasal dari alamat internal; keduanya digambar pada penanda
              server.
            </li>
            <li>
              Pencarian GeoIP gagal: backend tidak punya akses keluar ke <code>ip-api.com</code> di port 80, atau
              layanan itu membatasi laju permintaannya. Sumber tersebut ditampilkan sebagai <code>Unknown</code> dan
              tidak digambar.
            </li>
            <li>Lebih dari 40 sumber: hanya 40 sumber dengan severity tertinggi yang digambar.</li>
          </ul>
        }
        diagnose={
          <>
            <p>
              Di Security alerts, cari <code>Unknown</code> di kolom Country. Log backend menampilkan pencarian yang
              gagal:
            </p>
            <CodeBlock
              kind="output"
              title="Log backend"
              code={`[geoip] batch failed: getaddrinfo EAI_AGAIN ip-api.com
[geoip] rate limited by ip-api, deferring remaining lookups`}
            />
          </>
        }
        resolve={
          <ul>
            <li>Izinkan HTTP keluar dari backend ke <code>ip-api.com</code>, atau</li>
            <li>
              tetapkan lokasi alamat yang penting bagi Anda di{" "}
              <DocLink to="configuration" hash="location-overrides">known-locations.json</DocLink>.
            </li>
          </ul>
        }
        verify={
          <p>
            Pencarian yang gagal dicoba lagi setelah 30 menit; lokasi yang ditetapkan manual berlaku pada pembaruan
            berikutnya. Nama negara menggantikan <code>Unknown</code>, dan penanda muncul.
          </p>
        }
      />

      <Problem
        id="map-tiles"
        title="Latar belakang peta kosong"
        symptoms={<p>Penanda dan jalur digambar di atas latar gelap polos tanpa gambar negara.</p>}
        causes={
          <p>
            Browser Anda tidak bisa memuat tile peta dari <code>server.arcgisonline.com</code>: jaringan admin tidak
            punya akses internet, ada proxy, atau ada pemblokir konten.
          </p>
        }
        diagnose={
          <p>
            Buka alat pengembang (<i>developer tools</i>) di browser, tab Network, lalu cari permintaan ke{" "}
            <code>server.arcgisonline.com</code> yang gagal.
          </p>
        }
        resolve={
          <p>
            Izinkan HTTPS dari perangkat para administrator ke host tersebut, atau tambahkan pengecualian di
            pemblokir konten.
          </p>
        }
        verify={<p>Setelah halaman dimuat ulang, peta dunia muncul di belakang penanda.</p>}
      />

      <H2 id="agents-and-tools">Agent dan alat bantu</H2>

      <Problem
        id="agent-missing"
        title="Agent tidak muncul atau tidak menampilkan alert"
        symptoms={
          <p>
            Halaman Agents atau menu sumber hanya mencantumkan manager, atau kartu agent menampilkan{" "}
            <Ui>Tidak ada alert dalam N jam</Ui>.
          </p>
        }
        causes={
          <ul>
            <li>
              Backend tidak bisa membaca daftar agent (<code>CLIENT_KEYS_PATH</code>); hanya manager yang
              ditampilkan.
            </li>
            <li>Agent belum didaftarkan, sudah dihapus, atau terputus.</li>
            <li>
              Agent terhubung, tetapi tidak satu pun event-nya menghasilkan alert dengan level 3 atau lebih tinggi
              dalam rentang waktu tersebut.
            </li>
          </ul>
        }
        diagnose={
          <>
            <p>Periksa status agent di Wazuh. Di manager:</p>
            <CodeBlock title="Wazuh yang dipasang dari paket" code="sudo /var/ossec/bin/agent_control -l" />
            <CodeBlock title="Wazuh di Docker (single-node)" code="sudo docker compose exec wazuh.manager /var/ossec/bin/agent_control -l" />
          </>
        }
        resolve={
          <ul>
            <li>
              Perbaiki path atau izin akses daftar agent (lihat{" "}
              <DocLink to="configuration" hash="agent-list">Daftar agent</DocLink>).
            </li>
            <li>Hubungkan ulang atau daftarkan ulang agent di Wazuh.</li>
            <li>Buat event uji di agent, misalnya login SSH yang gagal, untuk memastikan alert mengalir.</li>
          </ul>
        }
        verify={
          <p>
            <code>agent_control</code> mencantumkan agent dengan status Active, dan kartunya menampilkan event
            terbaru.
          </p>
        }
      />

      <Problem
        id="container-unhealthy"
        title="Container tidak sehat atau terus dimulai ulang"
        symptoms={
          <p>
            <code>docker compose ps</code> menampilkan <code>(unhealthy)</code> atau <code>Restarting</code>.
          </p>
        }
        causes={
          <ul>
            <li>
              Backend: tidak bisa membaca <code>alerts.json</code>, misalnya karena stack Wazuh beserta volume-nya
              sedang mati.
            </li>
            <li>Frontend: berkas sertifikat tidak bisa dibaca, atau backend tidak bisa dijangkau.</li>
            <li>
              Sidecar daftar agent: tidak bisa membaca <code>client.keys</code>, sehingga daftarnya sudah berumur
              lebih dari tiga menit.
            </li>
          </ul>
        }
        diagnose={
          <>
            <CodeBlock code={`sudo docker inspect --format '{{json .State.Health}}' <container-name>`} />
            <p>Entri terakhir menampilkan keluaran pemeriksaan yang gagal. Baca juga log container tersebut.</p>
          </>
        }
        resolve={
          <p>
            Perbaiki penyebabnya, lalu jalankan <code>sudo docker compose up -d</code>. Jangan pernah menambahkan{" "}
            <code>-v</code> pada <code>down</code>: opsi itu menghapus volume.
          </p>
        }
        verify={
          <p>
            Setelah masa awal (<i>start period</i>) masing-masing berakhir, semua layanan menampilkan{" "}
            <code>(healthy)</code>.
          </p>
        }
      />

      <Problem
        id="copy-ip"
        title="Salin IP tidak berfungsi"
        symptoms={
          <p>
            Setelah Anda memilih <Ui>Salin IP</Ui>, tombolnya tidak berubah menjadi <Ui>Tersalin</Ui>.
          </p>
        }
        causes={<p>Browser hanya mengizinkan akses ke papan klip melalui HTTPS atau di <code>localhost</code>.</p>}
        diagnose={<p>Periksa apakah alamat di bilah alamat diawali <code>http://</code>.</p>}
        resolve={<p>Buka dashboard melalui HTTPS, atau pilih dan salin alamatnya secara manual.</p>}
        verify={<p>Tombol menampilkan <Ui>Tersalin</Ui> sesaat.</p>}
      />

      <Callout tone="note" title="Masih belum teratasi?">
        Kumpulkan baris log backend di sekitar waktu masalah terjadi dan tangkapan layar Pengaturan → Status sistem,
        hapus alamat yang tidak boleh Anda bagikan, lalu kirimkan ke tim. Untuk pertanyaan seputar akurasi dan
        cakupan, lihat <DocLink to="faq">Tanya jawab</DocLink>.
      </Callout>
    </>
  );
}
