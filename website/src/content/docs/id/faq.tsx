import type { ReactNode } from "react";

import { DocLink, H2, H3 } from "@/components/docs/primitives";

type QA = { id: string; q: string; a: ReactNode };

const groups: { id: string; title: string; items: QA[] }[] = [
  {
    id: "scope",
    title: "Cakupan",
    items: [
      {
        id: "need-indexer",
        q: "Apakah SENTINEL memerlukan Wazuh indexer, Wazuh dashboard, atau API Wazuh?",
        a: (
          <p>
            Tidak. SENTINEL hanya memerlukan <code>alerts.json</code> milik Wazuh manager dan, secara opsional,
            daftar agent yang terdaftar (<i>agent registry</i>). Lab kami tetap menjalankan stack Wazuh lengkap,
            karena Wazuh dashboard masih menjadi alat untuk riwayat, kepatuhan, dan konfigurasi.
          </p>
        ),
      },
      {
        id: "remote-manager",
        q: "Bisakah SENTINEL berjalan di mesin yang berbeda dari Wazuh manager?",
        a: (
          <p>
            Hanya jika mesin tersebut bisa membaca berkas alert sebagai path lokal, misalnya lewat volume bersama
            (<i>shared volume</i>). Tidak ada protokol jaringan untuk mengambil alert dari manager jarak jauh.
          </p>
        ),
      },
      {
        id: "changes-wazuh",
        q: "Apakah SENTINEL mengubah sesuatu di Wazuh?",
        a: (
          <p>
            Tidak. SENTINEL membuka berkas alert dan daftar agent dalam mode baca saja (<i>read-only</i>) dan tidak
            memiliki kredensial Wazuh.
          </p>
        ),
      },
      {
        id: "response",
        q: "Bisakah SENTINEL memblokir penyerang?",
        a: (
          <p>
            Tidak. Pemblokiran dan isolasi dilakukan oleh active response Wazuh, yang dikonfigurasi di manager.
            SENTINEL menampilkan alert yang dihasilkannya seperti alert lainnya.
          </p>
        ),
      },
      {
        id: "multiple-users",
        q: "Bisakah beberapa orang memiliki akun masing-masing?",
        a: (
          <p>
            Tidak di build ini. Hanya ada satu akun dari konfigurasi backend, tanpa peran (<i>role</i>). Semua orang
            yang masuk memakai akun yang sama, dan riwayat masuk hanya menampilkan alamat.
          </p>
        ),
      },
    ],
  },
  {
    id: "faq-data",
    title: "Data dan akurasi",
    items: [
      {
        id: "counts-differ",
        q: "Mengapa angkanya lebih kecil daripada di Wazuh dashboard?",
        a: (
          <ul>
            <li>SENTINEL membuang alert di bawah level 3 serta alert dengan beberapa deskripsi rule yang hanya menambah derau.</li>
            <li>Per permintaan, SENTINEL memuat alert paling banyak sesuai batas alert (bawaannya 1.000), dan merangkum alert berulang yang bukan Critical alih-alih memuat semuanya. Alert tersebut tetap dihitung di Total alert.</li>
            <li>SENTINEL hanya membaca <code>alerts.json</code> saat ini, yang dirotasi Wazuh setiap hari.</li>
            <li>Wazuh dashboard mungkin memakai zona waktu atau rentang waktu yang berbeda.</li>
          </ul>
        ),
      },
      {
        id: "missing-on-penyerang",
        q: "Mengapa sebuah alert tidak muncul di halaman Penyerang?",
        a: (
          <p>
            Penyerang hanya mencantumkan alert yang memiliki alamat sumber di dalam event. Pemakaian sudo, pesan
            PAM, perubahan integritas berkas, dan event host serupa tidak memilikinya. Alert tersebut tetap muncul
            di Security alerts dengan tag <code>lokal</code>.
          </p>
        ),
      },
      {
        id: "wrong-country",
        q: "Mengapa penyerang ditampilkan di negara yang tidak terduga?",
        a: (
          <p>
            GeoIP melaporkan tempat jaringan sebuah alamat terdaftar atau dirutekan. VPN, proxy, penyedia cloud,
            dan operator seluler sering menempatkan alamat jauh dari orang yang memakainya. Tetapkan lokasi alamat
            yang sudah Anda kenal dengan{" "}
            <DocLink to="configuration" hash="location-overrides">penetapan lokasi manual</DocLink>, dan jangan
            menyimpulkan asal serangan hanya dari peta.
          </p>
        ),
      },
      {
        id: "service-other",
        q: "Mengapa serangan web ditampilkan dengan layanan OTHER?",
        a: (
          <p>
            Layanan ditebak dari kata-kata dalam deskripsi rule. Deskripsi seperti <q>SQL injection attempt.</q>{" "}
            tidak menyebut protokol apa pun, sehingga masuk ke OTHER. ID rule dan log lengkapnya tetap menunjukkan
            dengan tepat apa yang terjadi.
          </p>
        ),
      },
      {
        id: "history",
        q: "Seberapa jauh ke belakang saya bisa melihat alert?",
        a: (
          <p>
            Anda bisa meminta hingga 7 hari, tetapi hanya alert yang masih ada di <code>alerts.json</code> saat ini
            yang dibaca. Dengan rotasi harian bawaan Wazuh, biasanya itu berarti hari ini saja. Gunakan Wazuh
            dashboard untuk alert yang lebih lama.
          </p>
        ),
      },
    ],
  },
  {
    id: "privacy",
    title: "Privasi dan keamanan",
    items: [
      {
        id: "what-leaves",
        q: "Apa saja yang keluar dari jaringan saya?",
        a: (
          <p>
            Alamat sumber publik dikirim ke ip-api.com untuk GeoIP, lewat HTTP, kecuali sudah ada di cache atau
            lokasinya sudah disesuaikan. Browser memuat petak peta (<i>map tiles</i>) dari Esri dan font dari Google
            Fonts. AbuseIPDB dan attack.mitre.org hanya dihubungi jika seseorang membuka tautan ke sana. Isi alert
            tidak pernah dikirim ke mana pun. Lihat{" "}
            <DocLink to="how-it-works" hash="outbound">Koneksi keluar</DocLink>.
          </p>
        ),
      },
      {
        id: "internet",
        q: "Bisakah saya membuka akses SENTINEL ke internet?",
        a: (
          <p>
            SENTINEL tidak dirancang untuk itu. Tempatkan SENTINEL di jaringan lokal atau di balik VPN, dengan HTTPS
            dan aturan firewall yang membatasi akses ke port SENTINEL hanya untuk administrator.
          </p>
        ),
      },
      {
        id: "stored",
        q: "Apakah SENTINEL menyimpan salinan alert saya?",
        a: (
          <p>
            Tidak. Server hanya menyimpan cache GeoIP. Browser menyimpan token sesi dan preferensi; alert hanya ada
            di memori selama halaman terbuka, serta di berkas CSV atau PDF yang Anda simpan.
          </p>
        ),
      },
    ],
  },
  {
    id: "using",
    title: "Memakai SENTINEL",
    items: [
      {
        id: "jagad-ai",
        q: "Apakah JAGAD sebuah model AI?",
        a: (
          <p>
            Bukan. JAGAD adalah panel berbasis aturan di browser yang mengisi templat teks tetap dengan angka dari
            alert yang dimuat. Lihat <DocLink to="jagad">Asisten JAGAD</DocLink>.
          </p>
        ),
      },
      {
        id: "without-wazuh",
        q: "Bisakah saya mencoba SENTINEL tanpa Wazuh?",
        a: (
          <p>
            Bisa. Mode Demo data berfungsi tanpa berkas alert. Untuk mencoba alur pemrosesan yang sebenarnya,
            arahkan <code>ALERTS_JSON_PATH</code> ke berkas berisi alert dalam format JSON Wazuh; tangkapan layar di
            dokumentasi ini dibuat dengan cara itu.
          </p>
        ),
      },
      {
        id: "language",
        q: "Apakah dashboard tersedia dalam bahasa Inggris?",
        a: (
          <p>
            Antarmuka memakai label berbahasa Indonesia dengan istilah keamanan standar dalam bahasa Inggris. Tidak
            ada pilihan untuk mengganti bahasa. <DocLink to="glossary">Label antarmuka</DocLink> menjelaskan arti
            setiap label.
          </p>
        ),
      },
      {
        id: "phone",
        q: "Apakah dashboard bisa dipakai di ponsel?",
        a: (
          <p>
            Bisa. Pada lebar di bawah 768&nbsp;px, navigasi dipindahkan ke balik tombol menu dan kotak ringkasan
            disusun ulang menjadi dua kolom. Tabel yang lebar bisa digulir ke samping.
          </p>
        ),
      },
    ],
  },
];

export default function Faq() {
  return (
    <>
      <p>
        Jawaban di halaman ini berlaku untuk build dashboard 2e59b5f-11. Untuk perbaikan langkah demi langkah,
        lihat <DocLink to="troubleshooting">Pemecahan masalah</DocLink>.
      </p>
      {groups.map((group) => (
        <div key={group.id}>
          <H2 id={group.id}>{group.title}</H2>
          {group.items.map((item) => (
            <div key={item.id} className="docs-qa">
              <H3 id={item.id}>{item.q}</H3>
              {item.a}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
