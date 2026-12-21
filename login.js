// Login Google + persetujuan admin + pengambilan soal dari Firestore
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocFromCache, getDocFromServer, setDoc, serverTimestamp, collection, onSnapshot, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

export const ADMIN = '1970carim@gmail.com';
const app = initializeApp({
  apiKey: 'AIzaSyB7nIJM-lIhf1O9r8VWye8PldTNjpGH1T4',
  authDomain: 'pgsd-learning-hub.firebaseapp.com',
  projectId: 'pgsd-learning-hub',
  storageBucket: 'pgsd-learning-hub.firebasestorage.app',
  messagingSenderId: '416899415537',
  appId: '1:416899415537:web:0646e9d31e9e9d5d7a1850'
});
export const auth = getAuth(app);
export const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
export const masuk = () => signInWithPopup(auth, new GoogleAuthProvider());
export const keluar = () => signOut(auth).then(() => location.reload());

// Kunci ujian: true = terkunci, false = terbuka, null = tidak bisa diperiksa (mis. offline)
async function bacaKunci() {
  try { const s = await getDocFromServer(doc(db, 'config', 'ujian')); return s.exists() && s.data().kunci === true; } catch (e) { return null; }
}
async function bolehBuka(user) {
  if (user.email === ADMIN) return true;
  if ((await bacaKunci()) !== true) return true;
  try { return (await getDocFromServer(doc(db, 'users', user.uid))).data()?.pengawas === true; } catch (e) { return false; }
}
export const bolehCetak = () => auth.currentUser ? bolehBuka(auth.currentUser) : Promise.resolve(false);
// true = admin atau pengawas (cetak tanpa batas jumlah soal)
export async function hakCetak() {
  const u = auth.currentUser; if (!u) return false;
  if (u.email === ADMIN) return true;
  try { return (await getDocFromServer(doc(db, 'users', u.uid))).data()?.pengawas === true; } catch (e) { return false; }
}
let cek = { t: 0, ok: true };
async function izin() {
  if (Date.now() - cek.t > 60000) cek = { t: Date.now(), ok: await bolehBuka(auth.currentUser) };
  return cek.ok;
}

export async function ambilSoal(id, v) {
  if (auth.currentUser && !(await izin())) throw new Error('Soal sedang dikunci selama masa ujian. Hubungi admin bila Anda pengawas.');
  const ref = doc(db, 'soal', id);
  if (v != null) { // pakai salinan di perangkat bila versinya sama (hemat kuota, bisa offline)
    try { const c = await getDocFromCache(ref); if (c.exists() && c.data().v === v) return JSON.parse(c.data().json); } catch (e) {}
  }
  let s;
  try { s = await getDoc(ref); } catch (e) {
    if (e.code === 'permission-denied') throw new Error('Akses akun ini belum disetujui atau sudah dinonaktifkan. Hubungi admin.');
    throw e;
  }
  if (!s.exists()) throw new Error('Soal ' + id + ' belum diunggah');
  return JSON.parse(s.data().json);
}

const IKON_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;

let box;
function layar(judul, teks, tombol, masukan) {
  if (!box) {
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:var(--bg);color:var(--tx);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
    document.body.append(box);
  }
  const c = document.createElement('div');
  c.className = 'card'; c.style.cssText = 'width:100%;max-width:420px;box-sizing:border-box;text-align:center;margin:auto;padding:32px 24px 24px;border-top:4px solid var(--hi,#ffc53d)';
  const img = document.createElement('img'); img.src = 'pgsd-logo-simbol.png'; img.alt = ''; img.style.cssText = 'display:block;height:64px;margin:0 auto';
  const h = document.createElement('h1'); h.textContent = judul; h.style.cssText = 'font-size:1.35rem;line-height:1.3;margin:14px 0 6px';
  const p = document.createElement('p'); p.className = 'mu'; p.textContent = teks; p.style.cssText = 'line-height:1.55;margin:0 0 20px;text-wrap:balance;overflow-wrap:anywhere';
  c.append(img, h);
  if (masukan) {
    const sj = document.createElement('div'); sj.className = 'mu'; sj.textContent = 'Latihan Soal UAS · Universitas Terbuka';
    sj.style.cssText = 'margin:-2px 0 16px;font-size:.88rem;font-weight:500;color:var(--mu)';
    c.append(sj);
  }
  const email = auth.currentUser?.email;
  if (email && teks.includes('\n' + email + '\n')) {
    const [awal, akhir] = teks.split('\n' + email + '\n');
    const b = document.createElement('b'); b.textContent = email; b.style.cssText = 'display:block;margin:4px 0;color:var(--tx)';
    p.replaceChildren(awal, b, akhir);
  }
  c.append(p);
  tombol.forEach(([label, aksi, utama]) => {
    const b = document.createElement(typeof aksi === 'string' ? 'a' : 'button');
    b.textContent = label; b.className = 'btn' + (utama ? '' : ' g');
    b.style.cssText = 'display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;min-height:48px;margin-top:10px;text-decoration:none';
    if (typeof aksi === 'string') { b.href = aksi; b.target = '_blank'; b.rel = 'noopener noreferrer'; }
    else { b.type = 'button'; b.onclick = () => aksi(p, b); }
    if (masukan) {
      // Tombol gaya Google: putih, ikon G ditanam langsung (tidak perlu berkas gambar)
      b.className = 'btn g';
      b.style.cssText += ';gap:10px;background:#fff;color:#1f1f1f;border:1px solid #747775;border-radius:8px;font-weight:500';
      const g = document.createElement('span'); g.style.cssText = 'display:flex;flex:none'; g.innerHTML = IKON_G;
      const t = document.createElement('span'); t.textContent = label; t.className = 'lbl';
      b.replaceChildren(g, t);
    }
    if (!masukan && label === 'Ganti akun') {
      b.className = '';
      b.style.cssText = 'display:block;margin:14px auto 0;min-height:44px;padding:8px 16px;background:none;border:0;font:inherit;color:var(--mu);text-decoration:underline;cursor:pointer';
    } else if (!masukan && !utama) b.style.borderColor = 'var(--mu)';
    c.append(b);
  });
  if (masukan) {
    const k = document.createElement('p'); k.className = 'mu'; k.textContent = 'Nama dan email Anda disimpan untuk mengatur akses.';
    k.style.cssText = 'font-size:.8rem;line-height:1.5;margin:14px 0 0;text-wrap:balance';
    const f = document.createElement('div'); f.className = 'mu';
    f.style.cssText = 'font-size:.8rem;margin-top:14px;padding-top:12px;border-top:1px solid var(--bd)';
    const a = document.createElement('a'); a.className = 'wa'; a.textContent = 'Hubungi admin';
    a.href = 'https://wa.me/6285201197548?text=' + encodeURIComponent('Halo admin, saya butuh bantuan untuk masuk.');
    a.target = '_blank'; a.rel = 'noopener noreferrer';
    f.append('Bukan situs resmi Universitas Terbuka', a);
    a.style.cssText = 'display:block;width:max-content;margin:6px auto 0;white-space:nowrap';
    c.append(k, f);
  }
  box.replaceChildren(c);
}

export function gerbang() {
  return new Promise(lanjut => {
    const stop = onAuthStateChanged(auth, async user => {
      if (!user) {
        layar('PGSD Learning Hub', 'Masuk dengan akun Google untuk mulai berlatih. Akun baru memerlukan persetujuan admin.', [
          ['Masuk dengan Google', (p, b) => {
            const t = b.querySelector('.lbl');
            b.disabled = true; t.textContent = 'Membuka Google…';
            masuk().catch(e => {
              b.disabled = false; t.textContent = 'Masuk dengan Google';
              p.setAttribute('role', 'alert');
              p.textContent = ({
                'auth/popup-closed-by-user': 'Jendela Google ditutup sebelum selesai. Coba masuk lagi.',
                'auth/cancelled-popup-request': 'Proses masuk dibatalkan. Coba sekali lagi.',
                'auth/popup-blocked': 'Jendela Google diblokir browser. Izinkan pop-up, lalu coba lagi.',
                'auth/network-request-failed': 'Tidak ada koneksi. Periksa internet, lalu coba lagi.'
              })[e.code] || 'Belum berhasil masuk. Coba lagi atau hubungi admin (kode: ' + e.code + ').';
            });
          }, true]], true);
        return;
      }
      // Layar tunggu hanya muncul bila pemeriksaan lama, agar tidak berkedip seperti diminta login ulang
      const cek = () => layar('Memeriksa akun', 'Mohon tunggu…', []);
      const tunggu = box ? (cek(), 0) : setTimeout(cek, 1500);
      navigator.storage?.persist?.().catch(() => {});
      const ulang = ['Cek lagi', () => location.reload(), true], ganti = ['Ganti akun', keluar];
      try {
        let boleh = user.email === ADMIN, blok = false;
        if (!boleh) {
          const ref = doc(db, 'users', user.uid), s = await getDoc(ref);
          if (!s.exists()) await setDoc(ref, { nama: user.displayName || '', email: user.email, daftar: serverTimestamp(), disetujui: false });
          else { boleh = s.data().disetujui === true; blok = s.data().diblokir === true; }
        }
        if (blok) {
          clearTimeout(tunggu);
          layar('Akses dinonaktifkan', 'Akun ' + user.email + ' tidak dapat membuka soal. Hubungi admin bila ini keliru.', [
            ['Hubungi admin', 'https://wa.me/6285201197548?text=' + encodeURIComponent('Halo admin, akses akun saya dinonaktifkan: ' + user.email)],
            ganti]);
          return;
        }
        const buka = boleh && await bolehBuka(user);
        clearTimeout(tunggu);
        if (buka) { stop(); if (box) box.remove(); lanjut(user); return; }
        if (boleh) {
          layar('Soal sedang dikunci', 'Akses soal ditutup sementara selama masa ujian. Hanya pengawas yang disetujui admin yang bisa membuka.', [
            ulang,
            ['Hubungi admin', 'https://wa.me/6285201197548?text=' + encodeURIComponent('Halo admin, saya pengawas ujian: ' + user.email)],
            ganti]);
          return;
        }
        layar('Menunggu persetujuan', 'Akun ini sudah terdaftar:\n' + user.email + '\nSoal dapat dibuka setelah admin menyetujui akun Anda.', [
          ulang,
          ['Hubungi admin', 'https://wa.me/6285201197548?text=' + encodeURIComponent('Halo admin, mohon setujui akun saya: ' + user.email)],
          ganti]);
      } catch (e) {
        clearTimeout(tunggu);
        console.error(e);
        layar('Akun belum bisa diperiksa', 'Periksa koneksi internet, lalu coba lagi.', [ulang, ganti]);
      }
    });
  });
}

// Satu email bisa punya lebih dari satu dokumen (UID berbeda): gabungkan per email
function gabungPengguna(arr) {
  const m = new Map();
  arr.forEach(u => {
    const k = (u.email || u.id).toLowerCase(), g = m.get(k);
    if (!g) { m.set(k, { ...u, ids: [u.id], daftar0: u.daftar }); return; }
    g.ids.push(u.id);
    g.disetujui = g.disetujui === true || u.disetujui === true;
    g.pengawas = g.pengawas === true || u.pengawas === true;
    g.diblokir = g.diblokir === true || u.diblokir === true;
    if ((u.daftar?.seconds || 0) > (g.daftar?.seconds || 0)) g.daftar = u.daftar;
    if (u.daftar?.seconds && (!g.daftar0?.seconds || u.daftar.seconds < g.daftar0.seconds)) g.daftar0 = u.daftar;
    if (!g.nama && u.nama) g.nama = u.nama;
  });
  return [...m.values()];
}
const statusPengguna = u => u.diblokir === true ? 'diblokir' : u.disetujui === true ? 'disetujui' : 'menunggu';
// Admin: pantau jumlah pendaftar yang menunggu persetujuan. Mengembalikan fungsi untuk berhenti.
export function pantauMenunggu(cb) {
  if (auth.currentUser?.email !== ADMIN) return () => {};
  return onSnapshot(collection(db, 'users'), s => {
    cb(gabungPengguna(s.docs.map(d => ({ id: d.id, ...d.data() }))).filter(u => statusPengguna(u) === 'menunggu').length);
  }, () => cb(0));
}

// Daftar pengguna untuk admin (akses tetap dibatasi oleh aturan Firestore)
export function kelolaPengguna() {
  if (auth.currentUser?.email !== ADMIN) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const tombol = (t, utama, f) => { const b = el('button', 'btn' + (utama ? '' : ' g'), t); b.type = 'button'; b.style.flex = '1'; b.onclick = f; return b; };
  const kecil = (t, utama, f, bahaya) => { const b = tombol(t, utama, f); b.style.cssText = 'flex:1 1 0;min-height:38px;padding:6px 10px;font-size:.88rem' + (bahaya ? ';color:var(--no);border-color:var(--no)' : ''); return b; };
  const baris = () => { const r = el('div'); r.style.cssText = 'display:flex;gap:8px;margin-top:10px'; return r; };
  const lencana = (t, warna) => { const b = el('span', '', t); b.style.cssText = 'display:inline-block;margin-left:8px;padding:2px 8px;border-radius:99px;font-size:.7rem;font-weight:700;vertical-align:middle;background:var(--anb,#e8ecfb);color:' + (warna || 'var(--ac)'); return b; };
  const layer = el('div'), isi = el('div'), info = el('p', 'mu', 'Memuat…'), tabs = baris(), cari = el('input'), daftar = el('div'), kk = el('div', 'card');
  const lengket = el('div');
  kk.style.cssText = 'margin-top:10px;padding:14px';
  layer.style.cssText = 'position:fixed;inset:0;z-index:10000;background:var(--bg);color:var(--tx);overflow:auto;padding:0 16px 16px';
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-label', 'Kelola pengguna');
  isi.style.cssText = 'max-width:520px;margin:auto';
  lengket.style.cssText = 'position:sticky;top:0;z-index:2;background:var(--bg);padding:calc(16px + env(safe-area-inset-top,0px)) 0 6px';
  cari.type = 'search'; cari.placeholder = 'Cari nama atau email'; cari.setAttribute('aria-label', cari.placeholder);
  cari.style.cssText = 'width:100%;box-sizing:border-box;margin:10px 0 0;padding:11px;font:inherit;border-radius:10px;border:1px solid var(--bd);background:var(--card);color:inherit';
  let data = [], catatan = {}, tab = 'menunggu', kunci = false, stop = () => {};
  const atas = baris(); atas.style.cssText = 'display:flex;gap:8px;align-items:center;margin-top:0';
  const judul = el('h2', '', 'Kelola pengguna'); judul.style.cssText = 'flex:1;margin:0';
  const tutup = tombol('Tutup', false, () => { stop(); layer.remove(); }); tutup.style.flex = 'none';
  atas.append(judul, tutup); lengket.append(atas, tabs, cari); isi.append(lengket, kk, info, daftar); layer.append(isi); document.body.append(layer);
  const gagal = e => { info.textContent = e.code === 'permission-denied' ? 'Ditolak database. Periksa Rules di Firestore.' : 'Gagal: ' + (e.code || e.message); };
  // Semua aksi berlaku ke semua dokumen dengan email yang sama
  const gabung = gabungPengguna;
  const ubah = (u, f) => Promise.all(u.ids.map(id => updateDoc(doc(db, 'users', id), f))).catch(gagal);
  const gambarKunci = () => {
    const b = kecil(kunci ? 'Buka kunci' : 'Kunci soal', !kunci, () => {
      if (confirm(kunci ? 'Buka kunci? Semua pengguna yang disetujui bisa membuka soal lagi.' : 'Kunci soal? Hanya admin dan pengawas yang bisa membuka soal.'))
        setDoc(doc(db, 'config', 'ujian'), { kunci: !kunci, diubah: serverTimestamp() }).catch(gagal);
    }, !kunci);
    b.style.flex = 'none'; b.style.minWidth = '110px';
    const t = el('div'); t.append(el('b', '', kunci ? 'Soal DIKUNCI' : 'Soal terbuka'), el('div', 'mu', kunci ? 'Hanya admin dan pengawas yang bisa membuka.' : 'Semua pengguna yang disetujui bisa membuka.'));
    t.style.flex = '1';
    const r = el('div'); r.style.cssText = 'display:flex;gap:12px;align-items:center'; r.append(t, b);
    kk.replaceChildren(r);
  };
  gambarKunci();
  const status = statusPengguna;
  const tgl = t => t?.toDate ? t.toDate().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  const alasanDari = u => u.ids.map(id => catatan[id]).find(Boolean) || '';
  const simpanCatatan = (u, t) => Promise.all(u.ids.map(id => t
    ? setDoc(doc(db, 'catatan_admin', id), { alasan: t, email: u.email, waktu: serverTimestamp() })
    : deleteDoc(doc(db, 'catatan_admin', id))));
  const gambar = () => {
    const sem = gabung(data), hit = { menunggu: 0, disetujui: 0, diblokir: 0 };
    sem.forEach(u => hit[status(u)]++);
    tabs.replaceChildren(...[['menunggu', 'Menunggu'], ['disetujui', 'Disetujui'], ['diblokir', 'Diblokir']].map(([v, t]) => { const b = kecil(t + ' (' + hit[v] + ')', v === tab, () => { tab = v; gambar(); }); b.style.fontSize = '.82rem'; b.style.padding = '6px 4px'; return b; }));
    const q = cari.value.trim().toLowerCase();
    const list = sem.filter(u => status(u) === tab && ((u.nama || '') + ' ' + u.email).toLowerCase().includes(q))
      .sort((a, b) => (b.daftar?.seconds || 0) - (a.daftar?.seconds || 0));
    info.textContent = q ? list.length + ' hasil untuk "' + cari.value.trim() + '"' : sem.length + ' pendaftar';
    const blokir = u => kecil('Blokir', false, () => {
      const a = prompt('Blokir ' + u.email + '?\nTulis alasan (opsional, hanya terlihat admin), lalu tekan OK. Tekan Batal untuk membatalkan.');
      if (a === null) return;
      Promise.all(u.ids.map(id => updateDoc(doc(db, 'users', id), { diblokir: true }))).then(() => simpanCatatan(u, a.trim())).catch(gagal);
    }, true);
    const semua = [];
    if (tab === 'menunggu' && list.length > 1) {
      const sb = kecil('Setujui semua (' + list.length + ')', true, () => { if (confirm('Setujui ' + list.length + ' pendaftar' + (q ? ' sesuai pencarian' : '') + '?')) Promise.all(list.map(u => ubah(u, { disetujui: true }))); });
      sb.style.cssText = 'display:block;width:100%;min-height:42px;margin-top:8px'; semua.push(sb);
    }
    daftar.replaceChildren(...semua, ...(list.length ? list.map(u => {
      const c = el('div', 'card'), r = baris(), judulU = el('b', '', u.nama || '(tanpa nama)');
      c.style.cssText = 'margin-top:8px;padding:12px 14px;overflow-wrap:anywhere';
      if (u.pengawas === true) judulU.append(lencana('Pengawas'));
      if (u.ids.length > 1) judulU.append(lencana(u.ids.length + ' akun', 'var(--wn)'));
      r.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:8px';
      if (tab === 'disetujui') r.append(kecil(u.pengawas === true ? 'Cabut pengawas' : 'Jadikan pengawas', false, () => ubah(u, { pengawas: u.pengawas !== true })),
        kecil('Cabut akses', false, () => { if (confirm('Cabut akses ' + u.email + '?')) ubah(u, { disetujui: false }); }, true), blokir(u));
      else if (tab === 'menunggu') r.append(kecil('Setujui', true, () => ubah(u, { disetujui: true })),
        kecil('Tolak', false, () => { if (confirm('Hapus pendaftaran ' + u.email + '?')) Promise.all(u.ids.map(id => deleteDoc(doc(db, 'users', id)))).catch(gagal); }, true), blokir(u));
      else r.append(kecil('Buka blokir', true, () => { if (confirm('Buka blokir ' + u.email + '? Statusnya kembali seperti sebelum diblokir.')) Promise.all(u.ids.map(id => updateDoc(doc(db, 'users', id), { diblokir: false }))).then(() => simpanCatatan(u, '')).catch(gagal); }),
        kecil('Ubah catatan', false, () => { const a = prompt('Alasan blokir ' + u.email + ' (kosongkan untuk menghapus):', alasanDari(u)); if (a !== null) simpanCatatan(u, a.trim()).catch(gagal); }));
      Array.from(r.children).forEach(b => { b.style.flex = '1 1 110px'; });
      c.append(judulU, el('div', 'mu', u.email));
      const tg = tgl(u.daftar0 || u.daftar);
      if (tg) { const d = el('div', 'mu', 'Daftar ' + tg); d.style.fontSize = '.78rem'; c.append(d); }
      if (tab === 'diblokir') { const al = alasanDari(u); const d = el('div', '', al ? 'Alasan: ' + al : 'Tanpa catatan alasan'); d.style.cssText = 'margin-top:6px;font-size:.85rem;color:' + (al ? 'var(--no)' : 'var(--mu)'); c.append(d); }
      c.append(r);
      return c;
    }) : [el('p', 'mu', 'Tidak ada pengguna di daftar ini.')]));
  };
  cari.oninput = gambar;
  const s1 = onSnapshot(collection(db, 'users'), s => { data = s.docs.map(d => ({ id: d.id, ...d.data() })); gambar(); }, gagal);
  const s2 = onSnapshot(doc(db, 'config', 'ujian'), s => { kunci = s.exists() && s.data().kunci === true; gambarKunci(); }, gagal);
  const s3 = onSnapshot(collection(db, 'catatan_admin'), s => { catatan = {}; s.docs.forEach(d => { catatan[d.id] = d.data().alasan || ''; }); gambar(); }, e => console.warn('catatan_admin:', e.code));
  stop = () => { s1(); s2(); s3(); };
}
