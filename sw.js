/* Service worker: cache offline + banner "Versi baru tersedia".
 *
 * PENTING: setiap kali kamu upload index.html baru ke GitHub, naikkan VERSION
 * di bawah (v1 -> v2 -> v3 ...). Perubahan isi sw.js inilah yang memicu
 * browser mendeteksi pembaruan dan menampilkan banner "Perbarui" di aplikasi.
 */
var VERSION = 'v2';
var CACHE = 'soal-uas-' + VERSION;

/* Path relatif, supaya jalan di GitHub Pages (https://user.github.io/nama-repo/). */
var CORE = ['./', './index.html'];
var EXTRA = ['./manifest.webmanifest', './icon-192.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  /* Tidak memanggil skipWaiting() di sini: versi baru menunggu sampai
     pengguna menekan "Perbarui" (pesan SKIP_WAITING dari index.html). */
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(CORE).then(function () {
        /* Aset tambahan opsional: kalau ada yang belum ada, jangan gagalkan instalasi. */
        return Promise.all(EXTRA.map(function (u) { return c.add(u).catch(function () {}); }));
      });
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('soal-uas-') === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

/* Halaman utama: jaringan dulu (maks 4 detik), jatuh ke cache kalau offline/lambat. */
function networkFirst(req) {
  return new Promise(function (resolve) {
    var done = false;
    function fromCache() {
      return caches.match('./index.html', { ignoreSearch: true }).then(function (r) {
        return r || caches.match(req, { ignoreSearch: true });
      });
    }
    var timer = setTimeout(function () {
      fromCache().then(function (r) { if (r && !done) { done = true; resolve(r); } });
    }, 4000);
    fetch(req).then(function (res) {
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
      }
      if (!done) { done = true; resolve(res); }
    }).catch(function () {
      clearTimeout(timer);
      fromCache().then(function (r) {
        if (!done) { done = true; resolve(r || new Response('Anda sedang offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })); }
      });
    });
  });
}

/* Aset lain (ikon, manifest): cache dulu, perbarui di latar belakang. */
function staleWhileRevalidate(req) {
  return caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return hit; });
    return hit || net;
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* link luar tidak disentuh */

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req));
  } else {
    e.respondWith(staleWhileRevalidate(req));
  }
});
