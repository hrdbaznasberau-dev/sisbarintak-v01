// Service worker: tampilan aplikasi disimpan di perangkat supaya terbuka seketika.
// Data dari server TIDAK pernah disimpan di sini.
const VERSI = '1947b2a828'; // diisi otomatis oleh alat/build.js
const CACHE = 'sisbarintak-' + VERSI;
const BERKAS = ['./', './css/app.css', './js/config.js', './js/ikon.js', './js/inti.js', './js/foto.js', './js/berkas.js', './js/soal.js', './js/survei.js', './js/salur.js', './js/tugas.js', './js/kinerja.js', './js/pantau.js', './js/kontak.js', './js/ai.js', './js/pengaturan.js', './js/halaman.js',
  './fonts/inter.woff2', './fonts/jakarta.woff2', './manifest.webmanifest', './ikon/ikon-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x.startsWith('sisbarintak-') && x !== CACHE).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // config.js selalu dicek ke jaringan dulu, supaya URL backend yang diganti langsung terpakai.
  if (url.pathname.endsWith('/js/config.js')) {
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) { const s = r.clone(); caches.open(CACHE).then(c => c.put('./js/config.js', s)); }
      return r;
    }).catch(() => caches.match('./js/config.js')));
    return;
  }
  const kunci = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(kunci, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
