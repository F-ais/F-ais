// Login Google + persetujuan admin + pengambilan soal dari Firestore
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocFromCache, setDoc, serverTimestamp, collection, onSnapshot, updateDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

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

export async function ambilSoal(id, v) {
  const ref = doc(db, 'soal', id);
  if (v != null) { // pakai salinan di perangkat bila versinya sama (hemat kuota, bisa offline)
    try { const c = await getDocFromCache(ref); if (c.exists() && c.data().v === v) return JSON.parse(c.data().json); } catch (e) {}
  }
  const s = await getDoc(ref);
  if (!s.exists()) throw new Error('Soal ' + id + ' belum diunggah');
  return JSON.parse(s.data().json);
}

let box;
function layar(judul, teks, tombol) {
  if (!box) {
    box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;z-index:10000;background:var(--bg);color:var(--tx);display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto';
    document.body.append(box);
  }
  const c = document.createElement('div');
  c.className = 'card'; c.style.cssText = 'width:100%;max-width:400px;text-align:center;margin:auto';
  const img = document.createElement('img'); img.src = 'pgsd-logo-simbol.png'; img.alt = ''; img.style.height = '56px';
  const h = document.createElement('h1'); h.textContent = judul;
  const p = document.createElement('p'); p.className = 'mu'; p.textContent = teks;
  c.append(img, h, p);
  tombol.forEach(([label, aksi, utama]) => {
    const b = document.createElement(typeof aksi === 'string' ? 'a' : 'button');
    b.textContent = label; b.className = 'btn' + (utama ? '' : ' g');
    b.style.cssText = 'display:block;width:100%;margin-top:10px;text-decoration:none';
    if (typeof aksi === 'string') { b.href = aksi; b.target = '_blank'; b.rel = 'noopener noreferrer'; }
    else { b.type = 'button'; b.onclick = () => aksi(p); }
    c.append(b);
  });
  box.replaceChildren(c);
}

export function gerbang() {
  return new Promise(lanjut => {
    const stop = onAuthStateChanged(auth, async user => {
      if (!user) {
        layar('PGSD Learning Hub', 'Masuk dengan akun Google untuk berlatih. Nama dan email Anda dicatat untuk mengatur akses.', [
          ['Masuk dengan Google', p => masuk().catch(e => { p.textContent = 'Login belum berhasil (' + e.code + '). Izinkan pop-up lalu coba lagi.'; }), true]]);
        return;
      }
      // Layar tunggu hanya muncul bila pemeriksaan lama, agar tidak berkedip seperti diminta login ulang
      const cek = () => layar('Memeriksa akun', 'Mohon tunggu…', []);
      const tunggu = box ? (cek(), 0) : setTimeout(cek, 1500);
      navigator.storage?.persist?.().catch(() => {});
      const ulang = ['Cek lagi', () => location.reload(), true], ganti = ['Ganti akun', keluar];
      try {
        let boleh = user.email === ADMIN;
        if (!boleh) {
          const ref = doc(db, 'users', user.uid), s = await getDoc(ref);
          if (!s.exists()) await setDoc(ref, { nama: user.displayName || '', email: user.email, daftar: serverTimestamp(), disetujui: false });
          else boleh = s.data().disetujui === true;
        }
        clearTimeout(tunggu);
        if (boleh) { stop(); if (box) box.remove(); lanjut(user); return; }
        layar('Menunggu persetujuan', 'Akun ' + user.email + ' sudah terdaftar. Soal bisa dibuka setelah disetujui admin.', [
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

// Daftar pengguna untuk admin (akses tetap dibatasi oleh aturan Firestore)
export function kelolaPengguna() {
  if (auth.currentUser?.email !== ADMIN) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const tombol = (t, utama, f) => { const b = el('button', 'btn' + (utama ? '' : ' g'), t); b.type = 'button'; b.style.flex = '1'; b.onclick = f; return b; };
  const baris = () => { const r = el('div'); r.style.cssText = 'display:flex;gap:8px;margin-top:10px'; return r; };
  const layer = el('div'), isi = el('div'), info = el('p', 'mu', 'Memuat…'), tabs = baris(), cari = el('input'), daftar = el('div');
  layer.style.cssText = 'position:fixed;inset:0;z-index:10000;background:var(--bg);color:var(--tx);overflow:auto;padding:16px';
  layer.setAttribute('role', 'dialog'); layer.setAttribute('aria-label', 'Kelola pengguna');
  isi.style.cssText = 'max-width:520px;margin:auto';
  cari.type = 'search'; cari.placeholder = 'Cari nama atau email'; cari.setAttribute('aria-label', cari.placeholder);
  cari.style.cssText = 'width:100%;box-sizing:border-box;margin:10px 0;padding:11px;font:inherit;border-radius:10px;border:1px solid var(--bd);background:transparent;color:inherit';
  let data = [], disetujui = false, stop = () => {};
  const atas = baris(); atas.style.alignItems = 'center';
  const judul = el('h2', '', 'Kelola pengguna'); judul.style.cssText = 'flex:1;margin:0';
  const tutup = tombol('Tutup', false, () => { stop(); layer.remove(); }); tutup.style.flex = 'none';
  atas.append(judul, tutup); isi.append(atas, info, tabs, cari, daftar); layer.append(isi); document.body.append(layer);
  const gagal = e => { info.textContent = e.code === 'permission-denied' ? 'Ditolak database. Periksa Rules di Firestore.' : 'Gagal: ' + (e.code || e.message); };
  const gambar = () => {
    const n = data.filter(u => u.disetujui !== true).length;
    info.textContent = data.length + ' pendaftar';
    tabs.replaceChildren(...[[false, 'Menunggu (' + n + ')'], [true, 'Disetujui (' + (data.length - n) + ')']].map(([v, t]) => tombol(t, v === disetujui, () => { disetujui = v; gambar(); })));
    const q = cari.value.trim().toLowerCase();
    const list = data.filter(u => (u.disetujui === true) === disetujui && ((u.nama || '') + ' ' + u.email).toLowerCase().includes(q))
      .sort((a, b) => (b.daftar?.seconds || 0) - (a.daftar?.seconds || 0));
    daftar.replaceChildren(...(list.length ? list.map(u => {
      const c = el('div', 'card'), r = baris(), ref = doc(db, 'users', u.id);
      c.style.cssText = 'margin-top:10px;overflow-wrap:anywhere';
      if (disetujui) r.append(tombol('Cabut akses', false, () => { if (confirm('Cabut akses ' + u.email + '?')) updateDoc(ref, { disetujui: false }).catch(gagal); }));
      else r.append(tombol('Setujui', true, () => updateDoc(ref, { disetujui: true }).catch(gagal)),
        tombol('Tolak', false, () => { if (confirm('Hapus pendaftaran ' + u.email + '?')) deleteDoc(ref).catch(gagal); }));
      c.append(el('b', '', u.nama || '(tanpa nama)'), el('div', 'mu', u.email), r);
      return c;
    }) : [el('p', 'mu', 'Tidak ada pengguna di daftar ini.')]));
  };
  cari.oninput = gambar;
  stop = onSnapshot(collection(db, 'users'), s => { data = s.docs.map(d => ({ id: d.id, ...d.data() })); gambar(); }, gagal);
}
