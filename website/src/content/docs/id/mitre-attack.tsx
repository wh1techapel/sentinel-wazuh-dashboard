import mitre from "@/assets/screenshots/mitre-attack.webp";
import mitreTactic from "@/assets/screenshots/mitre-attack-tactic.webp";
import { CodeBlock } from "@/components/docs/CodeBlock";
import { Screenshot } from "@/components/docs/Screenshot";
import { Callout, DocLink, H2, H3, Ui } from "@/components/docs/primitives";

export default function MitreAttack() {
  return (
    <>
      <p>
        Halaman MITRE ATT&amp;CK mengelompokkan alert yang dimuat menurut taktik dan teknik ATT&amp;CK yang
        dipasangkan Wazuh pada alert tersebut. Halaman ini memberi kosakata bersama untuk menggambarkan
        aktivitas: <q>penebakan kata sandi lewat SSH</q>, bukan daftar ID rule.
      </p>

      <H2 id="where-mappings-come-from">Asal pemetaan</H2>
      <p>
        SENTINEL tidak mengklasifikasikan alert sendiri. Banyak rule Wazuh membawa pemetaan ATT&amp;CK, dan Wazuh
        menuliskannya ke setiap alert. SENTINEL membaca ketiga daftar tersebut dan menampilkannya:
      </p>
      <CodeBlock
        kind="file"
        title="Potongan alert Wazuh di alerts.json"
        code={`"rule": {
  "id": "5710",
  "level": 5,
  "description": "sshd: Attempt to login using a non-existent user",
  "mitre": {
    "id": ["T1110.001", "T1021.004"],
    "technique": ["Password Guessing", "SSH"],
    "tactic": ["Credential Access", "Lateral Movement"]
  }
}`}
      />
      <p>
        Akibatnya, alert dari rule tanpa pemetaan hanya muncul di halaman ini dalam hitungan{" "}
        <q>alert tidak memiliki pemetaan MITRE</q>, dan rule buatan sendiri (<i>custom rule</i>) baru menampilkan
        teknik jika Anda menambahkan blok <code>&lt;mitre&gt;</code> pada rule tersebut di Wazuh. Cakupannya
        sebatas yang disediakan kumpulan rule Anda; SENTINEL tidak mengklaim mencakup matriks ATT&amp;CK.
      </p>

      <Screenshot
        src={mitre}
        priority
        alt="Halaman MITRE ATT&CK: ringkasan 9 teknik dari 9 taktik dan 51 alert tanpa pemetaan, deretan taktik dengan jumlah alert per taktik, serta kartu teknik seperti T1110.001 Password Guessing, T1190 Exploit Public-Facing Application, dan T1110 Brute Force."
      />

      <H2 id="tactic-strip">Deretan taktik</H2>
      <p>
        <Ui>Alur taktik serangan</Ui> menampilkan 14 taktik Enterprise ATT&amp;CK dalam urutan yang lazim, dari
        Reconnaissance sampai Impact, beserta jumlah alert di setiap taktik. Sel dengan warna lebih pekat berisi
        lebih banyak alert; taktik tanpa alert tampil redup dan tidak bisa dipilih. Nama taktik di luar 14 taktik
        itu ditambahkan di bagian akhir.
      </p>
      <p>
        Sebuah alert dihitung satu kali di setiap taktik yang dicantumkannya, sehingga jika dijumlahkan, angka
        semua taktik melebihi jumlah alert. Pilih sebuah taktik untuk membatasi kartu teknik pada taktik itu;
        pilihan tersebut disimpan di URL (<code>?tactic=…</code>).
      </p>
      <Screenshot
        src={mitreTactic}
        alt="Halaman MITRE dengan Credential Access terpilih: sel taktik tersebut disorot dan kartu menampilkan teknik di bawah Credential Access, dengan tautan Lihat alert taktik ini dan Semua taktik."
        caption="Credential Access terpilih. Tautan Lihat alert taktik ini membuka Security alerts yang disaring ke taktik tersebut."
      />

      <H2 id="technique-cards">Kartu teknik</H2>
      <p>Teknik diurutkan menurut jumlah alert. Setiap kartu menampilkan:</p>
      <ul>
        <li>ID teknik dan tingkat severity tertinggi di antara alert dengan teknik tersebut;</li>
        <li>nama teknik;</li>
        <li>jumlah alert, jumlah alamat sumber yang berbeda, dan waktu alert terbaru;</li>
        <li>hingga dua alamat yang paling sering muncul;</li>
        <li>taktik tempat teknik tersebut muncul.</li>
      </ul>
      <p>
        Pilih sebuah kartu untuk membuka Security alerts yang disaring ke teknik tersebut. Ikon panah membuka
        halaman teknik itu di attack.mitre.org pada tab baru.
      </p>

      <H2 id="mitre-interpretation">Menafsirkan halaman ini</H2>
      <ul>
        <li>
          <strong>Sebuah teknik berarti ada rule yang cocok, bukan berarti teknik itu berhasil.</strong> Ratusan
          alert <q>Password Guessing</q> biasanya berarti percobaan yang gagal. Baca alert dan log lengkapnya
          sebelum menyimpulkan apa pun.
        </li>
        <li>
          <strong>Satu alert bisa menyebut beberapa teknik.</strong> Rule SSH Wazuh dipetakan ke Password
          Guessing (T1110.001) sekaligus SSH (T1021.004), sehingga kedua kartu itu sering menunjukkan jumlah yang
          sama.
        </li>
        <li>
          <strong>Alamat pada kartu bisa berasal dari event host.</strong> Untuk alert tanpa alamat sumber, seperti
          sudo atau perubahan integritas berkas, alamat yang ditampilkan adalah alamat agent itu sendiri.
        </li>
        <li>
          <strong>Perhatikan taktik tahap lanjut.</strong> Aktivitas di bawah Persistence, Privilege Escalation,
          atau Impact pada host Anda sendiri biasanya perlu diperhatikan lebih dulu daripada derau Credential
          Access bervolume tinggi dari luar.
        </li>
      </ul>

      <H3 id="empty-states">Tampilan kosong</H3>
      <p>
        <Ui>Belum ada pemetaan MITRE ATT&amp;CK</Ui> berarti ada alert dalam rentang waktu, tetapi tidak satu pun
        rule dari alert itu membawa pemetaan. Untuk mengetahui apa saja yang tercakup dalam rentang waktu, lihat{" "}
        <DocLink to="how-it-works" hash="read">alur pemrosesan alert</DocLink>.
      </p>
      <Callout tone="note">
        ATT&amp;CK dan MITRE ATT&amp;CK adalah merek dagang terdaftar milik The MITRE Corporation. SENTINEL tidak
        berafiliasi dengan MITRE.
      </Callout>
    </>
  );
}
