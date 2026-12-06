# Latihan Soal UAS

Sarana belajar mandiri untuk mahasiswa PGSD Universitas Terbuka. Berisi soal pilihan ganda (soal baru dan soal lama) per mata kuliah, lengkap dengan pembahasan. Saat ini tersedia semester 5.

> Ini bukan situs resmi Universitas Terbuka. Bila ada perbedaan, cocokkan dengan modul dan kunci resmi dari dosen.

**Tautan aplikasi:** _isi dengan alamat GitHub Pages setelah diaktifkan (lihat bagian "Untuk pengelola")._

## Cara memakai di HP

1. Buka tautan aplikasi di Chrome (Android) atau Safari (iPhone).
2. Pasang ke layar utama agar terbuka seperti aplikasi dan bisa dipakai tanpa internet:
   - **Chrome:** menu titik tiga, lalu **Tambahkan ke layar utama** (atau **Instal aplikasi**).
   - **Safari:** tombol bagikan, lalu **Tambah ke Layar Utama**.
3. Pilih semester atau cari mata kuliah, lalu mulai latihan atau ujian.

## Simpan cadangan progres

Progres, tanda ragu, dan catatan hanya tersimpan di browser perangkat. Data bisa hilang jika data situs dihapus atau HP diganti.

Buka halaman mata kuliah, cari bagian **Cadangan progres**, lalu pilih **Simpan cadangan**. File yang tersimpan bisa dipulihkan lewat **Pulihkan dari file**, termasuk di perangkat lain.

## Untuk pengelola

### Mengaktifkan GitHub Pages

1. Unggah semua file di folder ini ke repo (langsung di folder utama, bukan di dalam subfolder).
2. Buka **Settings**, lalu **Pages**.
3. Pada **Build and deployment**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
4. Tunggu satu sampai dua menit. Alamat situs akan muncul di halaman yang sama, biasanya berbentuk `https://NAMA-PENGGUNA.github.io/NAMA-REPO/`.
5. Tempel alamat itu di bagian "Tautan aplikasi" di atas.

### Isi repo

| File | Fungsi |
| --- | --- |
| `index.html` | Seluruh aplikasi (soal, pembahasan, tampilan) |
| `manifest.webmanifest` | Nama dan ikon saat dipasang ke layar utama |
| `sw.js` | Mode offline dan pemberitahuan pembaruan |
| `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | Ikon aplikasi |

Semua file harus berada di folder yang sama.

### Merilis pembaruan

Setiap kali `index.html` diubah (misalnya memperbaiki kunci atau menambah soal):

1. Naikkan `VERSION` di bagian atas `sw.js` (misalnya `v1.0` menjadi `v1.1`).
2. Ubah teks "Versi 1.0 · Desember 2026" di `index.html` (cari kata `Versi 1.0`) agar sama.
3. Unggah ulang kedua file.

Pengguna akan melihat banner "Versi baru tersedia" dan progres mereka tetap aman. Tanpa langkah 1, HP yang sudah memasang aplikasi bisa tetap memakai versi lama.

### Laporan soal

Tombol **Laporkan soal ini** di bawah tiap pembahasan membuka WhatsApp dengan pesan terisi (nomor soal, mata kuliah, versi, dan awal kalimat soal). Nomor tujuannya ada di `index.html` (cari `wa.me`).
