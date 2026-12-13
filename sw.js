/* Service worker Latihan Soal UAS.
   - Shell (index.html, catalog.json, manifest): jaringan dulu, cache sebagai cadangan offline.
   - data/*.json dan img/*.webp: cache dulu. Alamatnya memuat versi (?v=) atau hash,
     jadi isi baru otomatis diambil saat versi di catalog.json dinaikkan.
   - Naikkan VERSION hanya jika sw.js atau kerangka aplikasi berubah dan kamu ingin
     banner "Versi baru tersedia" muncul di pengguna. */
const VERSION = 'v4';
const CACHE = 'soal-uas-' + VERSION;
const SCOPE = self.registration.scope;
const SHELL = ['index.html', 'catalog.json', 'jadwal.json', 'manifest.webmanifest', 'pgsd-logo-simbol.png', 'pgsd-icon-192.png', 'pgsd-icon-512.png', 'pgsd-apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(SHELL.map(async f => {
      const r = await fetch(SCOPE + f, { cache: 'reload' });
      if (!r.ok) throw new Error(f + ' ' + r.status);
      await c.put(SCOPE + f, r);
    }));
    // Soal dan gambar semua mata kuliah ikut disimpan agar bisa dibuka offline.
    // Kegagalan satu file tidak membatalkan pemasangan.
    try {
      const cat = await (await c.match(SCOPE + 'catalog.json')).json();
      const imgs = new Set();
      await Promise.allSettled(cat.subjects.map(async s => {
        const u = new URL(s.file + '?v=' + s.v, SCOPE).href;
        let r = await c.match(u);
        if (!r) { r = await fetch(u); if (!r.ok) return; await c.put(u, r.clone()); }
        ((await r.text()).match(/img\/[0-9a-f]{12}\.webp/g) || []).forEach(x => imgs.add(x));
      }));
      await Promise.allSettled([...imgs].map(async x => {
        const u = SCOPE + x;
        if (await c.match(u)) return;
        const r = await fetch(u);
        if (r.ok) await c.put(u, r);
      }));
    } catch (err) {}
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
  if (u.origin !== location.origin || !u.href.startsWith(SCOPE)) return;
  const rel = u.href.slice(SCOPE.length).split('?')[0];
  if (rel === 'upload.html' || rel === 'login.js') return;
  if (req.mode === 'navigate') { e.respondWith(networkFirst(SCOPE + 'index.html')); return; }
  if (rel === 'index.html' || rel === 'catalog.json' || rel === 'jadwal.json' || rel === 'manifest.webmanifest') { e.respondWith(networkFirst(SCOPE + rel)); return; }
  if (rel === 'sw.js') return;
  e.respondWith(cacheFirst(req));
});
