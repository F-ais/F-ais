/* Service worker Latihan Soal UAS.
   - Shell (index.html, catalog.json, manifest): jaringan dulu, cache sebagai cadangan offline.
   - data/*.json dan img/*.webp: cache dulu. Alamatnya memuat versi (?v=) atau hash,
     jadi isi baru otomatis diambil saat versi di catalog.json dinaikkan.
   - Naikkan VERSION hanya jika sw.js atau kerangka aplikasi berubah dan kamu ingin
     banner "Versi baru tersedia" muncul di pengguna. */
const VERSION = 'v8';
const SDK = ['app', 'auth', 'firestore'].map(n => 'https://www.gstatic.com/firebasejs/13.5.0/firebase-' + n + '.js');
const CACHE = 'soal-uas-' + VERSION;
const SCOPE = self.registration.scope;
const SHELL = ['index.html', 'login.js', 'catalog.json', 'jadwal.json', 'manifest.webmanifest', 'pgsd-logo-simbol.png', 'pgsd-icon-192.png', 'pgsd-icon-512.png', 'pgsd-apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(async f => {
      const r = await fetch(SCOPE + f, { cache: 'reload' });
      if (!r.ok) throw new Error(f + ' ' + r.status);
      await c.put(SCOPE + f, r);
    }));
    // Pustaka login disimpan agar aplikasi tetap bisa dibuka offline.
    await Promise.allSettled(SDK.map(u => c.add(u)));
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('soal-uas-') && k !== CACHE).map(k => caches.delete(k)));
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

async function networkFirst(key) {
  const c = await caches.open(CACHE);
  try {
    const r = await fetch(key, { cache: 'no-cache' });
    if (r.ok) { c.put(key, r.clone()); return r; }
  } catch (err) {}
  return (await c.match(key)) || Response.error();
}

async function cacheFirst(req) {
  const c = await caches.open(CACHE);
  const hit = await c.match(req);
  if (hit) return hit;
  try {
    const r = await fetch(req);
    if (r.ok) {
      c.put(req, r.clone());
      // Buang versi lama dari file data yang sama
      const u = new URL(req.url);
      if (/\/data\/[^/]+\.json$/.test(u.pathname)) {
        const ks = await c.keys();
        ks.forEach(k => { const x = new URL(k.url); if (x.pathname === u.pathname && x.search !== u.search) c.delete(k); });
      }
    }
    return r;
  } catch (err) {
    return Response.error();
  }
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (SDK.includes(u.href)) { e.respondWith(cacheFirst(req)); return; }
  if (u.origin !== location.origin || !u.href.startsWith(SCOPE)) return;
  const rel = u.href.slice(SCOPE.length).split(/[?#]/)[0];
  if (req.mode === 'navigate' && (rel === '' || rel === 'index.html')) { e.respondWith(networkFirst(SCOPE + 'index.html')); return; }
  if (['index.html', 'login.js', 'catalog.json', 'jadwal.json', 'manifest.webmanifest'].includes(rel)) { e.respondWith(networkFirst(SCOPE + rel)); return; }
  if (rel === 'sw.js' || rel === 'upload.html') return;
  e.respondWith(cacheFirst(req));
});
