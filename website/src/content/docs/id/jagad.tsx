import intro from "@/assets/screenshots/jagad-intro.webp";
import jagad from "@/assets/screenshots/jagad-ai.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Kbd, Ui } from "@/components/docs/primitives";

const topics: [chip: string, shows: string, words: string][] = [
  ["Risk Score", "Skor 0–100 dengan meteran dan penjelasan singkat", "risk, skor"],
  ["Serangan", "Alert per layanan, dalam bentuk grafik", "serang, distribusi, attack, vektor"],
  ["Negara", "Alert per negara asal", "negara, geo, country, asal, dari mana"],
  ["MITRE", "Teknik ATT&CK yang paling sering muncul", "mitre, teknik, taktik, att&ck"],
  ["Brief", "Ringkasan tertulis berisi total, serta layanan, negara, dan teknik teratas", "brief, ringkas, analisis, summary"],
  ["Saran", "Daftar saran pengamanan (hardening)", "saran, rekomendasi, langkah, tips, mitigasi, hardening"],
  ["Timeline", "Alert terbaru, diurutkan menurut waktu", "timeline, terbaru, recent, terakhir"],
  ["Severity", "Alert per tingkat severity beserta arti umum setiap tingkat", "severity, keparahan, tingkat, level"],
];

export default function Jagad() {
  return (
    <>
      <p>
        JAGAD (<i>Jaringan Analisis Garda Ancaman Digital</i>) adalah panel bergaya obrolan (<i>chat</i>) yang
        menjelaskan alert yang sedang dimuat di dashboard: skor risiko, distribusi, event terbaru, dan saran
        langkah berikutnya.
      </p>

      <Callout tone="important" title="Apa itu JAGAD, dan apa yang bukan">
        JAGAD <strong>berbasis aturan</strong>. Panel ini berjalan sepenuhnya di browser Anda, menghitung alert yang
        sedang dimuat, lalu mengisi templat teks tetap berbahasa Indonesia dengan hasilnya. JAGAD tidak memakai
        model bahasa atau layanan AI eksternal apa pun, tidak membaca data di luar yang sudah dimuat dashboard,
        dan tidak melakukan tindakan apa pun pada sistem Anda. Meskipun berlabel <Ui>JAGAD AI</Ui>, perlakukan
        JAGAD sebagai pembuat ringkasan, bukan sebagai analis.
      </Callout>

      <H2 id="open">Membuka JAGAD</H2>
      <ul>
        <li>
          Dari halaman mana pun: <Ui>JAGAD AI</Ui> di sidebar atau bilah atas, atau tombol <Kbd>J</Kbd>. JAGAD
          kemudian menjelaskan semua alert pada sumber data dan cakupan yang sedang dipilih.
        </li>
        <li>
          Dari sebuah sumber: <Ui>Analisis JAGAD</Ui> di detail alert atau di halaman Penyerang. JAGAD kemudian
          hanya menjelaskan alert dari alamat tersebut; konteksnya ditampilkan di bagian atas panel.
        </li>
      </ul>
      <p>
        Setiap kali JAGAD dibuka, layar pembuka muncul lebih dulu. Pilih <Ui>Mulai Analisis</Ui> atau{" "}
        <Ui>SKIP</Ui> untuk melanjutkan ke panel.
      </p>
      <Screenshot
        src={intro}
        alt="Layar pembuka JAGAD dengan nama JAGAD, baris Jaringan Analisis Garda Ancaman Digital, tombol Mulai Analisis, jumlah event yang terdeteksi, dan tombol SKIP."
        caption="Layar pembuka. Angka di bawah tombol adalah jumlah alert yang akan dijelaskan JAGAD."
      />

      <H2 id="panel">Panel</H2>
      <Screenshot
        src={jagad}
        alt="Panel JAGAD terbuka di samping Overview: baris status berisi 262 event yang dianalisis dan cakupannya, jawaban Risk Score bernilai 100 dari 100, Critical, dengan penjelasan dan meteran, chip topik, serta kolom pertanyaan."
        caption="JAGAD setelah chip Risk Score dipilih, dengan data demonstrasi."
      />
      <p>
        Pilih chip topik atau ketik pertanyaan di kolom bagian bawah. Pertanyaan dijawab dengan mencocokkan kata
        kunci, yang sebagian besar berbahasa Indonesia, jadi pertanyaan pendek memberi hasil terbaik.
      </p>
      <div className="docs-table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Chip</th>
              <th scope="col">Menampilkan</th>
              <th scope="col">Juga dipicu oleh</th>
            </tr>
          </thead>
          <tbody>
            {topics.map(([chip, shows, words]) => (
              <tr key={chip}>
                <td><Ui>{chip}</Ui></td>
                <td>{shows}</td>
                <td><code>{words}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Pertanyaan lain yang dikenali antara lain status sistem (<code>aman</code>, <code>status</code>), event
        Critical (<code>critical</code>, <code>kritis</code>), aktivitas SSH (<code>ssh</code>), dan alamat
        tertentu yang ada di data. Pertanyaan selain itu dijawab dengan daftar contoh pertanyaan.
      </p>

      <H2 id="risk-score">Cara skor risiko dihitung</H2>
      <p>
        Skor ini menilai sinyal serangan dalam 60 menit terakhir, dengan nilai paling tinggi 100. Event host tanpa
        IP sumber diabaikan kecuali tingkatnya Critical, sehingga layanan yang ramai menghasilkan event tidak
        terbaca sebagai serangan:
      </p>
      <CodeBlock
        kind="file"
        title="Skor risiko"
        code={`score = (35 + 7 × critical, up to 5, when any critical exists)
      + 4 × high (up to 5)
      + 0.5 × medium (up to 20)
      + 2.5 × each extra source IP (up to 4)
      + 5 × older critical in the loaded data (up to 3)

LOW < 20 ≤ MEDIUM < 45 ≤ HIGH < 70 ≤ CRITICAL`}
      />
      <p>
        Bobotnya adalah aturan tetap, bukan model. Brute force yang sedang berlangsung dari satu alamat
        menghasilkan skor sekitar 46 (HIGH). Jika tidak ada sinyal serangan baru-baru ini, skor tetap rendah,
        berapa pun jumlah total alert.
      </p>

      <H2 id="limitations">Keterbatasan</H2>
      <ul>
        <li>
          <strong>Kalimat tetap.</strong> Jawaban berasal dari templat. Beberapa jawaban menyebut{" "}
          <q>24 jam terakhir</q>, apa pun rentang waktu yang dipilih di Pengaturan.
        </li>
        <li>
          <strong>Saran yang umum.</strong> <Ui>Saran</Ui> memilih dari daftar tetap berdasarkan layanan teratas,
          ada tidaknya alert RDP, MySQL, atau Critical, dan jumlah negara. Saran seperti pemblokiran berdasarkan
          wilayah (<i>geo-blocking</i>) atau menonaktifkan login SSH dengan kata sandi adalah titik awal untuk
          dievaluasi, bukan instruksi untuk langsung diterapkan.
        </li>
        <li>
          <strong>Tidak menyelidiki sendiri.</strong> JAGAD tidak bisa melihat log, konfigurasi, atau keadaan
          Wazuh di luar alert yang dimuat, dan tidak bisa memastikan apakah sebuah serangan berhasil.
        </li>
        <li>
          <strong>Hanya bahasa Indonesia.</strong> Jawaban diberikan dalam bahasa Indonesia.
        </li>
      </ul>
      <p>
        Untuk fakta di balik setiap jawaban, buka alert yang bersangkutan di{" "}
        <DocLink to="security-alerts">Security alerts</DocLink> atau sumbernya di halaman{" "}
        <DocLink to="attackers">Penyerang</DocLink>.
      </p>

      <H3 id="close">Menutup JAGAD</H3>
      <p>
        Tutup JAGAD dengan tombol <code>×</code> pada panel, tombol di bilah atas (bertuliskan <Ui>CLOSE</Ui>{" "}
        selama panel terbuka), atau <Kbd>J</Kbd>. Percakapan tidak disimpan setelah JAGAD ditutup.
      </p>
    </>
  );
}
