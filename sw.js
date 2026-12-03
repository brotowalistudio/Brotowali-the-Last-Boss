const CACHE_NAME = 'btlb-shell-v3';
const SHELL_FILES = ['./', './index.html', './style.css', './js/db.js', './js/pet.js', './js/economy.js', './js/konfig.js', './js/lang.js', './js/ikon.js', './js/skema.js', './js/migrasi.js', './js/penyimpanan.js', './js/mesin.js', './js/tampil-inti.js', './js/tampil-quest.js', './js/tampil-shop.js', './js/tampil-profil.js', './js/tampil-setelan.js', './js/dialog.js', './js/cadangan.js', './js/aksi.js', './js/boot.js'];
const SHELL_PATHS = new Set(SHELL_FILES.map(path => new URL(path, self.registration.scope).pathname));

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('btlb-shell-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin ||
      (request.mode !== 'navigate' && !SHELL_PATHS.has(url.pathname))) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    url.search = '';
    url.hash = '';
    const cached = await cache.match(url.href);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        event.waitUntil(cache.put(url.href, response.clone()).catch(error => {
          console.error('BTLB offline shell cache update failed', error);
        }));
      }
      return response;
    } catch (error) {
      if (cached) return cached;
      if (request.mode === 'navigate') {
        const fallback = await cache.match(new URL('./index.html', self.registration.scope).href);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
