# Panduan Guru — SENTINEL Academy

Panduan ringkas untuk guru: masuk, membuat kelas dan siswa, menjalankan latihan serangan,
dan meninjau pekerjaan siswa. Semua lewat dashboard di browser; tidak ada yang perlu diketik di server.

Alamat dashboard dan akun Anda diberikan oleh admin sekolah. Sertifikatnya mungkin perlu "dipercayai"
di browser sekali (admin membagikan berkas CA, lihat Panduan Admin).

## 1. Masuk pertama kali

1. Buka alamat dashboard, masuk dengan username dan **kata sandi sekali pakai** dari admin.
2. Sistem meminta Anda **mengganti kata sandi** sebelum bisa melanjutkan. Pilih kata sandi baru
   (minimal 8 karakter, tidak memuat username Anda).
3. Setelah itu Anda masuk ke dashboard seperti biasa.

## 2. Membuat kelas dan siswa

Menu **Kelas → Kelola kelas**.

1. **Buat kelas**: beri nama (mis. "XI TKJ 1").
2. **Tambah siswa**: tempel satu baris per siswa, format `username, Nama Lengkap`. Contoh:

   ```
   siswa01, Budi Santoso
   siswa02, Citra Dewi
   ```

3. Setelah dibuat, setiap siswa mendapat **kata sandi sekali pakai**. Catat/bagikan ke masing-masing
   siswa — kata sandi ini hanya tampil sekali. Siswa wajib menggantinya saat login pertama.
4. Lupa / perlu ganti kata sandi siswa: tombol **Reset kata sandi** memberi kata sandi sekali pakai baru.

Siswa hanya melihat workspace-nya sendiri; siswa lain tidak bisa melihat kasus atau triase temannya.

## 3. Menjalankan latihan (Attack Replay)

Menu **Kelas → Latihan**. Latihan memutar skenario serangan **sintetis** yang diproses Wazuh Academy
menjadi alert, lalu siswa menyelidikinya seperti alert sungguhan. Tidak ada serangan jaringan nyata.

1. Pilih **kelas**, lalu **skenario** dari pustaka (mis. *SSH brute force terhadap server lab*).
2. Pilih **kecepatan**: **Normal** (±8 menit) atau **Cepat**.
3. Tekan **Mulai**. Status sesi berubah: antre → berjalan → verifikasi → selesai.

### Antrean dan waktu tunggu

Hanya **satu sesi latihan yang berjalan di seluruh Academy pada satu waktu**, dengan **jeda 300 detik**
antar-sesi (supaya korelasi Wazuh tidak tercampur). Jadi:

- Bila kelas lain sedang menjalankan sesi, sesi Anda **antre**. Posisi antrean dan perkiraan waktu mulai
  tampil di halaman Latihan.
- Dua kelas yang memulai bersamaan: kelas kedua menunggu **sampai sekitar 13 menit** (8 menit sesi + 5 menit jeda).
- Rencanakan jadwal kelas agar tidak menumpuk di jam yang sama.

### Verifikasi dan kunci jawaban

- Saat sesi **berjalan**, tunggu sampai **verifikasi** menandai semua alert yang diharapkan sudah muncul.
- **Buka kunci jawaban** (tombol di halaman Latihan): berisi alert yang diharapkan dan ground truth
  (bahan diskusi, **bukan** kunci skor). Setiap pembukaan tercatat di audit log.
- **Hentikan sesi**: tombol **Hentikan** menutup sesi lebih awal bila perlu.

## 4. Siswa menyelidiki

Alert hasil latihan diberi catatan netral **"Latihan"** di detailnya. Siswa mengerjakannya seperti SOC:
triase (True positive / False positive / dll.), menambahkan ke **Kasus**, dan menulis **Laporan insiden**.
Siswa **tidak** melihat kunci jawaban dan **tidak** punya akses ke halaman Latihan.

## 5. Meninjau pekerjaan siswa

Menu **Kelas → Tinjau siswa**.

1. Pilih siswa, lalu kasusnya. Panel **"Sesi latihan terkait"** menampilkan kunci jawaban sesi
   di samping kasus siswa, memudahkan penilaian.
2. Beri **umpan balik** (komentar, minta revisi, atau setujui). Umpan balik disimpan terpisah dari
   tulisan siswa. Kasus yang sudah ditinjau tidak bisa dihapus siswa.

## 6. Kalau ada yang tidak beres

- **Tidak bisa memulai latihan / "Replay Engine tidak aktif" / "Wazuh Academy tidak menerima event"**:
  laporkan ke admin sekolah. Admin bisa melihat kesehatan sistem di **Sistem → Status sistem**.
- **Peta di Overview tampil tanpa dasar peta**: server sedang tanpa internet. Penanda dan jalur serangan
  tetap tampil; ini tidak memengaruhi latihan atau penyelidikan.
- **Lupa kata sandi**: minta admin me-reset akun Anda.
