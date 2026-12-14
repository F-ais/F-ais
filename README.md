# PGSD Learning Hub

Aplikasi latihan soal UAS untuk mahasiswa PGSD Universitas Terbuka. Bukan situs resmi Universitas Terbuka.

Masuk memakai akun Google. Akun baru perlu disetujui admin sebelum bisa berlatih.

## Fitur

- Mode latihan dengan pembahasan dan mode ujian dengan timer
- Ringkasan materi, pencarian soal, koleksi, dan riwayat
- Jadwal akademik, hitung mundur UAS, dan kalkulator nilai

## Berkas utama

| Berkas | Isi |
|---|---|
| `index.html` | Tampilan dan logika aplikasi |
| `login.js` | Login, persetujuan akun, dan pemuatan soal |
| `upload.html` | Unggah soal dan ringkasan (khusus admin) |
| `sw.js` | Cache dan pembaruan aplikasi |
| `catalog.json` | Daftar mata kuliah dan paket soal |
| `jadwal.json` | Kalender akademik |

Soal dan ringkasan disimpan di database, tidak di repositori ini. Simpan berkas aslinya di tempat pribadi.

## Memperbarui soal atau ringkasan

1. Ubah berkasnya di salinan pribadi. Jangan ganti nama berkas.
2. Di `catalog.json`, naikkan `v` paket soal tersebut. Sesuaikan `n`, `ns`, dan `updated` bila perlu.
3. Tunggu 1–2 menit, buka `upload.html`, masuk sebagai admin, lalu pilih berkas yang diubah.
4. Tunggu sampai muncul **SELESAI**.

## Menambah paket soal baru

1. Tambahkan entri di `subjects` pada `catalog.json` dengan `id` yang belum pernah dipakai.
2. Beri nama berkas soal `<id>.json`, lalu unggah lewat `upload.html`.
3. Unggah juga ringkasannya dengan nama `<id>.json`.

## Isi catalog.json

| Field | Arti |
|---|---|
| `updated`, `versi` | Ditampilkan di bagian Tentang |
| `periods` | Kode periode UAS untuk `baru` dan `lama` |
| `courses` | `code`, `title`, `short`, `sem` |
| `subjects` | `id`, `code`, `title`, `ver`, `n`, `v`, `updated`, `file`, `ns` (opsional), `old` (opsional) |
| `groups` | Tautan grup per semester (opsional, terlihat oleh umum) |

`id` jangan diganti karena progres pengguna tersimpan berdasarkan `id`.

## Format berkas soal

`{"id": ..., "MN": {...}, "data": [ ... ]}`

Tiap soal berisi `n`, `kind` (`l` atau `s`), `mod`, `stem` atau `parts`, `opts`, `key`, dan `pem`. Field `warn`, `alt`, `img`, `top`, dan `stem2` opsional.

Gambar soal disimpan di folder `img/` dan bisa dilihat oleh umum.

## Jadwal akademik

Ganti isi `jadwal.json` setiap pergantian tahun akademik. Judul yang diawali "Ujian Akhir Semester" dipakai untuk hitung mundur di beranda.
