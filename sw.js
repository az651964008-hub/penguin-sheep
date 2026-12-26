const CACHE_NAME = 'penguin-sheep-v13';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=13',
  './three.min.js?v=13',
  './duo_3d_mascots.js?v=13',
  './sync_engine.js?v=13',
  './audio_studio.js?v=13',
  './couple_plus.js?v=13',
  './ai_companion.js?v=13',
  './home_builder.js?v=13',
  './app.js?v=13',
  './manifest.json?v=13',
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
