import { DocLink, H2 } from "@/components/docs/primitives";

type Entry = [label: string, meaning: string, where: string];

const sections: { id: string; title: string; entries: Entry[] }[] = [
  {
    id: "navigation",
    title: "Navigasi dan tata letak",
    entries: [
      ["Pantau", "Grup menu untuk halaman pemantauan: Overview dan Security alerts", "Sidebar"],
      ["Selidiki", "Grup menu untuk halaman investigasi: Penyerang, MITRE ATT&CK, dan Agents", "Sidebar"],
      ["Analisis", "Grup menu untuk analisis: JAGAD AI dan Laporan", "Sidebar"],
      ["Penyerang", "Halaman yang mengelompokkan alert menurut IP sumber dan negara", "Sidebar, judul halaman"],
      ["Laporan", "Halaman untuk membuat laporan siap cetak dan ekspor CSV", "Sidebar, judul halaman"],
      ["Pengaturan", "Halaman preferensi tampilan, yang tersimpan per browser", "Sidebar, judul halaman"],
      ["Sistem", "Nama grup halaman Pengaturan pada jejak navigasi", "Bilah atas"],
      ["Sumber data", "Pemilih mode data (Real alerts atau Demo data) dan cakupan sumber untuk semua halaman", "Sidebar"],
      ["Semua sumber", "Cakupan semua sumber: Wazuh manager dan semua agent", "Sidebar, menu sumber"],
      ["Data contoh", "Cakupan dalam mode demo: alert contoh, bukan alert sungguhan", "Sidebar"],
      ["Mode data", "Pilihan antara Real alerts dan Demo data", "Menu sumber"],
      ["Sumber", "Pilihan cakupan: semua sumber atau satu agent", "Menu sumber"],
      ["Keluar", "Mengakhiri sesi dan keluar dari akun", "Sidebar"],
      ["Ciutkan / Lebarkan sidebar", "Menciutkan sidebar menjadi deretan ikon / melebarkannya kembali", "Tombol di sidebar"],
      ["Buka menu", "Membuka menu navigasi di layar sempit", "Bilah atas di ponsel"],
    ],
  },
  {
    id: "status",
    title: "Status dan waktu",
    entries: [
      ["Backend online / offline", "Backend SENTINEL menjawab / tidak menjawab", "Sidebar"],
      ["Event terakhir … lalu", "Waktu sejak alert terbaru; bukan status koneksi", "Sidebar, Agents"],
      ["Tidak ada event dalam N jam", "Tidak ada alert dalam N jam terakhir", "Sidebar"],
      ["Mode demo · data contoh", "Mode demo aktif; dashboard menampilkan data contoh", "Sidebar"],
      ["dtk / mnt / jam / hari lalu", "Waktu relatif: detik / menit / jam / hari yang lalu", "Seluruh dashboard"],
      ["memuat…", "Data sedang dimuat", "Bilah atas"],
      ["Koneksi ke backend terputus", "Backend tidak menjawab; data di layar tidak diperbarui lagi", "Banner"],
      ["Zona waktu", "Zona waktu untuk jam dan semua waktu yang tampil di layar", "Jam, Pengaturan"],
      ["WIB / WITA / WIT", "Waktu Indonesia Barat / Tengah / Timur (UTC+7 / +8 / +9)", "Jam, Pengaturan"],
    ],
  },
  {
    id: "data-labels",
    title: "Label data",
    entries: [
      ["Total alert", "Jumlah semua alert yang dimuat dalam rentang waktu", "Kotak ringkasan"],
      ["IP sumber", "Jumlah alamat sumber yang berbeda", "Kotak ringkasan"],
      ["Negara", "Negara asal alamat sumber, menurut GeoIP", "Kotak ringkasan, filter"],
      ["batas", "Batas jumlah alert tercapai; angka di halaman adalah batas bawah", "Kotak ringkasan"],
      ["Hasil filter dari N", "Jumlah alert yang cocok dengan filter, dari total N alert", "Kotak ringkasan"],
      ["Negara asal teratas", "Lima negara dengan alert terbanyak", "Overview"],
      ["IP penyerang teratas", "Lima alamat sumber yang paling aktif", "Overview"],
      ["Aktivitas terbaru", "Enam alert terbaru", "Overview"],
      ["lokal", "Event host tanpa alamat sumber; yang tampil adalah alamat agent", "Tabel alert"],
      ["Internal", "Alamat di rentang privat atau VPN", "Penyerang"],
      ["Waktu", "Waktu alert dalam zona waktu yang dipilih", "Detail alert"],
      ["Lokasi", "Kota dan negara menurut GeoIP", "Detail alert, Penyerang"],
      ["Taktik / Teknik", "Taktik / teknik ATT&CK yang dipasangkan rule Wazuh", "Detail alert, filter"],
      ["Serangan", "Jumlah alert dari sumber tersebut", "Penyerang"],
      ["Pertama / Terakhir", "Waktu sumber pertama / terakhir terlihat", "Penyerang"],
      ["Aktivitas", "Grafik alert sumber ini dari waktu ke waktu", "Penyerang"],
      ["Service yang diserang", "Layanan yang disasar sumber ini", "Penyerang"],
      ["Target (agent)", "Agent yang disasar sumber ini", "Penyerang"],
      ["Event terbaru", "Enam alert terbaru dari sumber ini", "Penyerang"],
      ["Ringkasan sumber", "Negara teratas dan layanan yang paling sering diserang", "Penyerang"],
      ["Alur taktik serangan", "Deretan taktik ATT&CK beserta jumlah alert per taktik", "MITRE ATT&CK"],
      ["Teknik terdeteksi", "Kartu teknik ATT&CK yang ditemukan pada alert", "MITRE ATT&CK"],
      ["Sumber terdaftar", "Wazuh manager dan agent yang terdaftar di Wazuh", "Agents"],
      ["IP dinamis", "Agent yang terdaftar dengan alamat “any”", "Agents"],
      ["Sumber aktif", "Agent yang sedang dipilih sebagai cakupan dashboard", "Agents"],
      ["Paling sering", "Deskripsi rule yang paling sering muncul pada agent", "Agents"],
      ["Aktivitas per sumber", "Grafik alert per agent sepanjang rentang waktu", "Agents"],
      ["Ringkasan eksekutif", "Paragraf ringkasan yang disusun otomatis, beserta enam kotak ringkasan", "Laporan"],
      ["Distribusi severity", "Jumlah alert per tingkat severity", "Laporan"],
      ["Layanan yang diserang", "Jumlah alert per layanan yang disasar", "Laporan"],
      ["Rule Wazuh paling sering", "Sepuluh rule Wazuh dengan alert terbanyak", "Laporan"],
    ],
  },
  {
    id: "action-labels",
    title: "Tindakan",
    entries: [
      ["Masuk", "Masuk ke dashboard dengan nama pengguna dan kata sandi", "Layar masuk"],
      ["Tampilkan / Sembunyikan", "Menampilkan / menyembunyikan kata sandi yang diketik", "Layar masuk"],
      ["Hapus filter / Hapus semua filter", "Menghapus satu filter / semua filter yang aktif", "Security alerts"],
      ["Selidiki IP", "Membuka sumber tersebut di halaman Penyerang", "Detail alert, peta"],
      ["Analisis JAGAD", "Membuka JAGAD yang dibatasi pada alert dari sumber ini", "Detail alert, Penyerang"],
      ["Lihat semua alert", "Membuka Security alerts yang disaring ke alamat ini", "Penyerang"],
      ["Salin IP / Tersalin", "Menyalin alamat IP / alamat berhasil disalin", "Penyerang"],
      ["Pantau di peta", "Membatasi dashboard ke agent ini, lalu membuka Overview", "Agents"],
      ["Lihat alert", "Membatasi dashboard ke agent ini, lalu membuka Security alerts", "Agents"],
      ["Status koneksi di Wazuh", "Membuka Wazuh dashboard untuk memeriksa status koneksi agent", "Agents"],
      ["Beralih ke Real alerts", "Pindah dari mode demo ke alert sungguhan", "Agents (mode demo)"],
      ["Buat ulang", "Memuat ulang data dan menyusun ulang laporan", "Laporan"],
      ["Unduh CSV", "Mengunduh semua alert dalam laporan sebagai berkas CSV", "Laporan"],
      ["Cetak / PDF", "Membuka dialog cetak browser untuk mencetak atau menyimpan sebagai PDF", "Laporan"],
      ["Simpan / Tersimpan", "Menyimpan perubahan / perubahan berhasil disimpan", "Pengaturan"],
      ["Kembalikan default", "Mengembalikan semua pengaturan ke nilai bawaan", "Pengaturan"],
      ["Mulai Analisis", "Melanjutkan dari layar pembuka ke panel JAGAD", "JAGAD"],
      ["Saran", "Topik berisi saran pengamanan dari daftar tetap", "JAGAD"],
    ],
  },
  {
    id: "settings-labels",
    title: "Pengaturan",
    entries: [
      ["Data & pembaruan", "Bagian berisi interval pembaruan, rentang waktu, dan batas alert", "Pengaturan"],
      ["Interval pembaruan otomatis", "Seberapa sering alert baru diambil", "Pengaturan"],
      ["Rentang waktu data", "Rentang waktu alert yang dimuat", "Pengaturan"],
      ["Batas jumlah alert", "Jumlah maksimum alert terbaru yang dimuat per permintaan", "Pengaturan"],
      ["Tampilan", "Bagian berisi pilihan zona waktu", "Pengaturan"],
      ["Integrasi", "Bagian berisi URL Wazuh dashboard", "Pengaturan"],
      ["Status sistem", "Nilai diagnostik untuk pemecahan masalah", "Pengaturan"],
      ["Pembacaan alerts.json", "Jumlah baris dan kilobyte yang dibaca pada permintaan terakhir", "Pengaturan"],
      ["Waktu proses", "Waktu yang dipakai backend untuk permintaan terakhir", "Pengaturan"],
      ["detik / jam / hari", "Satuan waktu pada pilihan interval dan rentang waktu", "Pengaturan"],
    ],
  },
];

export default function Glossary() {
  return (
    <>
      <p>
        Dashboard memakai label berbahasa Indonesia, ditambah beberapa istilah keamanan standar dalam bahasa
        Inggris seperti <i>alert</i>, <i>severity</i>, dan <i>agent</i>. Daftar ini menjelaskan arti setiap label
        dan di mana label itu muncul. Untuk konsep seperti event host dan tingkat severity, lihat{" "}
        <DocLink to="how-it-works">Cara kerja SENTINEL</DocLink>.
      </p>
      {sections.map((section) => (
        <div key={section.id}>
          <H2 id={section.id}>{section.title}</H2>
          <div className="docs-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Label</th>
                  <th scope="col">Arti</th>
                  <th scope="col">Letak</th>
                </tr>
              </thead>
              <tbody>
                {section.entries.map(([label, meaning, where]) => (
                  <tr key={label}>
                    <td lang="id"><span className="docs-ui">{label}</span></td>
                    <td>{meaning}</td>
                    <td>{where}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}
