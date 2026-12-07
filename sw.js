/* Service Worker - Latihan Soal UAS
 * Strategi:
 *  - Precache app shell saat install (agar bisa dibuka offline)
 *  - Navigasi: network-first (dapat versi terbaru), fallback ke cache saat offline
 *  - Aset same-origin lain: stale-while-revalidate
 *  - Request lintas-origin (ut.ac.id, wa.me, dll.) tidak disentuh
 *  - Update TIDAK langsung aktif: menunggu pesan 'SKIP_WAITING' dari tombol
 *    "Perbarui" di index.html, supaya progres pengguna tidak terputus.
 *
 * Setiap kali index.html diubah, naikkan CACHE_VERSION.
 */
const CACHE_VERSION = 'v1';
const CACHE_NAME = 'soal-uas-' + CACHE_VERSION;

// Aset inti (relatif terhadap lokasi sw.js)
const CORE_ASSETS = ['./', './index.html'];

// Aset opsional: kalau salah satu tidak ada, install tetap berhasil
const OPTIONAL_ASSETS = [
  './manifest.webmanifest',
  './icon-192.png',
  './apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Wajib berhasil
      await cache.addAll(CORE_ASSETS.map((u) => new Request(u, { cache: 'reload' })));
      // Boleh gagal
      await Promise.allSettled(
        OPTIONAL_ASSETS.map((u) => cache.add(new Request(u, { cache: 'reload' })))
      );
      // Sengaja tanpa self.skipWaiting(): aktivasi menunggu persetujuan pengguna.
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Hapus cache versi lama
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('soal-uas-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

// Dipicu tombol "Perbarui" pada banner di index.html
self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING' || (event.data && event.data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // biarkan link luar apa adanya

  // Navigasi halaman: network-first, fallback cache
  if (req.mode === 'navigate') {
    event.respondWith(networkFirstNavigate(req));
    return;
  }

  // Aset same-origin lain: stale-while-revalidate
  event.respondWith(staleWhileRevalidate(req, event));
});

async function networkFirstNavigate(req) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const fresh = await fetch(req);
    if (fresh && fresh.ok) {
      // Simpan sebagai index.html agar fallback offline selalu tersedia
      cache.put('./index.html', fresh.clone());
    }
    return fresh;
  } catch (err) {
    const cached =
      (await cache.match(req, { ignoreSearch: true })) ||
      (await cache.match('./index.html')) ||
      (await cache.match('./'));
    if (cached) return cached;
    return new Response('Anda sedang offline dan halaman belum tersimpan.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function staleWhileRevalidate(req, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(req);

  const network = fetch(req)
    .then((res) => {
      if (res && res.ok && res.type === 'basic') {
        cache.put(req, res.clone());
      }
      return res;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(network); // perbarui di latar belakang
    return cached;
  }

  const res = await network;
  return res || new Response('', { status: 504, statusText: 'Offline' });
}
