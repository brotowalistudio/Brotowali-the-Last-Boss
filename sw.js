// @tugas: Cache offline untuk shell aplikasi BTLB
const CACHE_NAME = 'btlb-v1.2.0-pwa-2';
const SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/room-bg-light.webp',
  './assets/room-bg-dark.webp',
  './style.css',
  './js/inti/db.js',
  './js/inti/capacitor-plugins.js',
  './js/pet/pet.js',
  './js/ekonomi/economy.js',
  './js/inti/konfig.js',
  './js/bahasa/lang.js',
  './js/ikon/ikon.js',
  './js/data/skema.js',
  './js/data/migrasi.js',
  './js/data/penyimpanan.js',
  './js/inti/weekly-ws.js',
  './js/inti/akun.js',
  './js/vendor/supabase.min.js',
  './js/inti/supabase-config.js',
  './js/inti/supabase-adapter.js',
  './js/inti/kalender-sync.js',
  './js/inti/notifikasi.js',
  './js/logika/mesin.js',
  './js/nlp/quick-parser.js',
  './js/logika/quick-task.js',
  './js/tampilan/tampil-inti.js',
  './js/tampilan/tampil-quest.js',
  './js/tampilan/tampil-relik.js',
  './js/tampilan/tampil-shop.js',
  './js/tampilan/tampil-profil.js',
  './js/tampilan/tampil-setelan.js',
  './js/tampilan/dialog.js',
  './js/tampilan/tampil-quick-pet.js',
  './js/data/import/cadangan.js',
  './js/logika/aksi.js',
  './js/inti/boot.js'
];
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
        .filter(key => (key.startsWith('btlb-shell-') || key.startsWith('btlb-v')) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.pathname.endsWith('/gcal-callback.html') || url.pathname.endsWith('/version.json') || url.pathname.includes('/functions/v1/google-calendar')) return;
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

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = new URL(event.notification?.data?.url || './', self.registration.scope).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});