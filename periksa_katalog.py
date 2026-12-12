#!/usr/bin/env python3
"""Periksa catalog.json, jadwal.json, dan berkas data/*.json sebelum diunggah.

    python3 periksa_katalog.py            # periksa folder saat ini
    python3 periksa_katalog.py folder_situs

Keluaran: ERROR (harus diperbaiki) dan PERINGATAN (sebaiknya dicek).
Kode keluar 1 jika ada ERROR.
"""
import datetime, json, os, re, sys

dasar = sys.argv[1] if len(sys.argv) > 1 else '.'
err, pri = [], []
E_ = lambda m: err.append(m)
W_ = lambda m: pri.append(m)


def muat(nama):
    p = os.path.join(dasar, nama)
    if not os.path.exists(p):
        E_(f'{nama}: berkas tidak ditemukan'); return None
    try:
        return json.load(open(p, encoding='utf-8'))
    except Exception as e:
        E_(f'{nama}: bukan JSON yang valid ({e})'); return None


# ---------- catalog.json ----------
cat = muat('catalog.json')
if cat:
    for k in ('updated', 'periods', 'courses', 'subjects'):
        if k not in cat: E_(f'catalog.json: field "{k}" tidak ada')
    per = cat.get('periods', {})
    for k in ('baru', 'lama'):
        if not re.fullmatch(r'\d{4}\.\d', str(per.get(k, ''))):
            E_(f'catalog.json: periods.{k} harus seperti 2027.1')
    if not cat.get('versi'): W_('catalog.json: field "versi" kosong (label versi di halaman Tentang akan hilang)')
    kode = {c['code'] for c in cat.get('courses', [])}
    ids, per_kode = set(), {}
    for s in cat.get('subjects', []):
        sid = s.get('id', '?')
        for k in ('id', 'code', 'title', 'ver', 'n', 'v', 'file'):
            if k not in s: E_(f'{sid}: field "{k}" tidak ada')
        if sid in ids: E_(f'{sid}: id ganda')
        ids.add(sid)
        if s.get('code') not in kode: E_(f'{sid}: kode {s.get("code")} tidak ada di courses')
        if s.get('ver') not in ('baru', 'lama'): E_(f'{sid}: ver harus "baru" atau "lama"')
        per_kode.setdefault(s.get('code'), set()).add(s.get('ver'))
        ns = s.get('ns')
        if ns is not None:
            if len(ns) != s.get('n'): E_(f'{sid}: jumlah ns ({len(ns)}) tidak sama dengan n ({s.get("n")})')
            if ns != sorted(set(ns)): E_(f'{sid}: ns tidak urut atau ada nomor ganda')
        # ---------- berkas data ----------
        rel = s.get('file', '')
        if rel != f'data/{sid}.json': W_(f'{sid}: nama berkas "{rel}" tidak sama dengan data/{sid}.json')
        d = muat(rel) if rel else None
        if d is None: continue
        soal = d.get('data')
        if not isinstance(soal, list): E_(f'{rel}: field "data" harus berupa daftar'); continue
        if len(soal) != s.get('n'): E_(f'{rel}: berisi {len(soal)} soal, katalog menulis n={s.get("n")}')
        nomor, tanpa_pem, gambar = [], 0, []
        for i, q in enumerate(soal, 1):
            tag = f'{rel} soal ke-{i}'
            if not isinstance(q, dict): E_(f'{tag}: bukan objek'); continue
            if 'n' not in q: E_(f'{tag}: field "n" tidak ada')
            else: nomor.append(q['n'])
            # soal sah bila ada teks (stem atau bagian "t") atau gambar (bagian "c" / img)
            teks = str(q.get('stem', '')).strip() or q.get('img') or any(
                isinstance(x, (list, tuple)) and len(x) > 1 and x[0] in ('t', 'c') and str(x[1]).strip()
                for x in (q.get('parts') or []))
            if not teks: E_(f'{tag}: soal kosong (tidak ada teks maupun gambar)')
            for x in (q.get('parts') or []):
                if isinstance(x, (list, tuple)) and len(x) > 1 and x[0] == 'c': gambar.append((tag, x[1]))
            if q.get('img'): gambar.append((tag, q['img']))
            if not q.get('kind'): E_(f'{tag}: field "kind" tidak ada')
            key, opts = q.get('key'), q.get('opts')
            for o in (opts or []):
                if isinstance(o, (list, tuple)):
                    if len(o) > 2 and o[2]: gambar.append((tag + f' opsi {o[0]}', o[2]))
                    if len(o) < 2 or (not str(o[1]).strip() and not (len(o) > 2 and o[2])):
                        E_(f'{tag}: opsi {o[0] if o else "?"} kosong (tanpa teks dan tanpa gambar)')
            if not key: E_(f'{tag}: kunci jawaban ("key") kosong')
            elif isinstance(opts, list) and opts:
                oid = {str(o[0]) for o in opts if isinstance(o, (list, tuple)) and o}
                salah = [k for k in (key if isinstance(key, list) else [key]) if str(k) not in oid]
                if salah: E_(f'{tag}: kunci {salah} tidak ada di pilihan {sorted(oid)}')
            if not q.get('pem'): tanpa_pem += 1
        if gambar:
            if not os.path.isdir(os.path.join(dasar, 'img')):
                W_(f'{rel}: {len(gambar)} gambar dirujuk tetapi folder img/ tidak ada di {dasar}, gambar tidak diperiksa')
            else:
                for tg, g in gambar:
                    if not os.path.exists(os.path.join(dasar, str(g))): E_(f'{tg}: gambar {g} tidak ditemukan')
        dup = {x for x in nomor if nomor.count(x) > 1}
        if dup: E_(f'{rel}: nomor soal ganda {sorted(dup)}')
        if ns is not None and sorted(nomor) != ns:
            W_(f'{rel}: nomor soal (field n) tidak sama dengan ns di katalog, cek apakah ns masih benar')
        if tanpa_pem: W_(f'{rel}: {tanpa_pem} soal tanpa pembahasan ("pem")')
    for k, v in per_kode.items():
        if v != {'baru', 'lama'}: W_(f'{k}: hanya punya soal {"/".join(sorted(v))}')
    for k in kode - set(per_kode): W_(f'{k}: ada di courses tetapi belum punya soal')

# ---------- jadwal.json ----------
jd = muat('jadwal.json')
if jd:
    if not jd.get('tahun'): E_('jadwal.json: field "tahun" kosong')
    kat = {'pendaftaran', 'registrasi', 'tutorial', 'taps', 'ujian', 'nilai', 'pribadi'}
    idj = set()
    for r in jd.get('items', []):
        if len(r) != 7: E_(f'jadwal.json: baris {r[:1]} harus punya 7 kolom'); continue
        i, k, jdl, a, b, sem, rm = r
        if i in idj: E_(f'jadwal.json: id {i} ganda')
        idj.add(i)
        if k not in kat: E_(f'jadwal.json {i}: kategori "{k}" tidak dikenal')
        if sem not in ('g', 'n'): E_(f'jadwal.json {i}: semester harus g atau n')
        try:
            if datetime.date.fromisoformat(a) > datetime.date.fromisoformat(b):
                E_(f'jadwal.json {i}: tanggal mulai setelah tanggal selesai')
        except ValueError:
            E_(f'jadwal.json {i}: tanggal bukan format YYYY-MM-DD')

for m in err: print('ERROR     ', m)
for m in pri: print('PERINGATAN', m)
print(f'\n{len(err)} error, {len(pri)} peringatan.' + ('  Siap diunggah.' if not err else '  Perbaiki error dulu.'))
sys.exit(1 if err else 0)
