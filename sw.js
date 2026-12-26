const CACHE_NAME = 'penguin-sheep-v18';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=18',
  './three.min.js?v=18',
  './duo_3d_mascots.js?v=18',
  './sync_engine.js?v=18',
  './audio_studio.js?v=18',
  './couple_plus.js?v=18',
  './ai_companion.js?v=18',
  './home_builder.js?v=18',
  './app.js?v=18',
  './manifest.json?v=18',
  './icon.svg',
  './apple-touch-icon.png',
  './icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(SHELL_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
