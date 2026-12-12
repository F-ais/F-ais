# Latihan Soal UAS: catatan format data

Situs ini terdiri dari `index.html` (kode), tiga berkas data, dan folder `data/` (soal).
Mengganti periode atau tahun akademik **tidak perlu mengubah `index.html`**.

## catalog.json

| Field | Arti |
|---|---|
| `updated` | Tanggal pembaruan terakhir (`YYYY-MM-DD`). Bulan dan tahunnya tampil di halaman Tentang. |
| `versi` | Nomor versi yang tampil di halaman Tentang. |
| `periods` | `baru` dan `lama`: kode periode UAS, misalnya `2026.2`. Dipakai untuk semua label "UAS ...". |
| `courses` | Daftar mata kuliah: `code`, `title` (nama lengkap, yang ditampilkan), `short`, `sem` (semester). |
| `subjects` | Satu entri per paket soal (satu mata kuliah, satu versi). |
| `groups` | Tautan grup WhatsApp per semester. Tulis tanpa parameter di belakang tanda `?`. |

Isi tiap entri di `subjects`:

| Field | Arti |
|---|---|
| `id` | Pengenal unik. **Jangan diganti** setelah dipakai: progres pengguna tersimpan per `id`. |
| `code` | Kode mata kuliah, harus ada di `courses`. |
| `title` | Nama cadangan. Yang tampil memakai `title` dari `courses`. |
| `ver` | `baru` (periode terbaru) atau `lama` (periode sebelumnya). Inilah yang menentukan label. |
| `n` | Jumlah soal. Harus sama dengan isi berkas data. |
| `v` | Versi isi berkas data. **Naikkan setiap kali isi soal diubah**, supaya browser pengguna memuat ulang. |
| `updated` | Tanggal terakhir isi soal diubah. |
| `file` | Lokasi berkas soal, `data/<id>.json`. |
| `ns` | Opsional. Daftar nomor soal yang dipakai, bila sebagian nomor asli dibuang. Bila tidak ada, dianggap 1 sampai `n`. |
| `old` | Opsional. Kunci penyimpanan lama, dipakai untuk memindahkan progres dari `id` sebelumnya. |

## jadwal.json

`tahun` (misalnya `2026/2027`), `sumber`, dan `items`. Tiap item punya 7 kolom:
`id`, `kategori`, `judul`, `mulai`, `selesai`, `semester` (`g` ganjil, `n` genap), `pengingat bawaan` (`0` atau `1`).
Kategori yang dikenal: pendaftaran, registrasi, tutorial, taps, ujian, nilai, pribadi.
Judul yang diawali "Ujian Akhir Semester" dipakai untuk hitung mundur UAS di beranda.
Pergantian tahun akademik cukup dengan mengganti isi berkas ini.

## Berkas soal (data/*.json)

Bentuk: `{"id": ..., "MN": {...}, "data": [ soal, soal, ... ]}`. Tiap soal punya:

- `n` (nomor), `kind` (`l` pilihan tunggal, `s` pernyataan 1, 2, 3 yang dikonversi aplikasi), `mod` (modul), `pem` (pembahasan), `key` (kunci, daftar huruf).
- Teks soal: `stem` (teks biasa) **atau** `parts`, yaitu daftar bagian: `["t", "teks"]` untuk teks dan `["c", "img/xxx.webp"]` untuk gambar. Soal bergambar boleh memiliki `stem` kosong.
- `opts`: daftar `["A", "teks"]`. Opsi bergambar ditulis `["A", "", "img/xxx.webp", "c"]`.
- Opsional: `warn` (soal yang kuncinya perlu dicocokkan), `alt`, `img`, `top`, `stem2`.

Gambar disimpan di folder `img/` di folder utama situs.

## Pergantian periode UAS

1. Siapkan `data/<kode>_<tahun>_<n>.json`, misalnya `data/spgk4411_2027_1.json`.
2. Jalankan `python3 ganti_periode.py 2027.1 --dry-run`, lalu tanpa `--dry-run`.
3. Jalankan `python3 periksa_katalog.py` dan perbaiki semua ERROR.
4. Naikkan nomor versi cache di `sw.js`, lalu unggah.

## Pergantian tahun akademik

Ganti isi `jadwal.json` (tahun dan daftar kegiatan), jalankan `periksa_katalog.py`, lalu unggah.
