// Login Google + persetujuan admin + pengambilan soal dari Firestore
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, getDocFromCache, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/13.5.0/firebase-firestore.js';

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
      layar('Memeriksa akun', 'Mohon tunggu…', []);
      const ulang = ['Cek lagi', () => location.reload(), true], ganti = ['Ganti akun', keluar];
      try {
        let boleh = user.email === ADMIN;
        if (!boleh) {
          const ref = doc(db, 'users', user.uid), s = await getDoc(ref);
          if (!s.exists()) await setDoc(ref, { nama: user.displayName || '', email: user.email, daftar: serverTimestamp(), disetujui: false });
          else boleh = s.data().disetujui === true;
        }
        if (boleh) { stop(); if (box) box.remove(); lanjut(user); return; }
        layar('Menunggu persetujuan', 'Akun ' + user.email + ' sudah terdaftar. Soal bisa dibuka setelah disetujui admin.', [
          ulang,
          ['Hubungi admin', 'https://wa.me/6285201197548?text=' + encodeURIComponent('Halo admin, mohon setujui akun saya: ' + user.email)],
          ganti]);
      } catch (e) {
        console.error(e);
        layar('Akun belum bisa diperiksa', 'Periksa koneksi internet, lalu coba lagi.', [ulang, ganti]);
      }
    });
  });
}
