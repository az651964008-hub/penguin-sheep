const CACHE_NAME = 'penguin-sheep-v17';
const SHELL_ASSETS = [
  './',
  './index.html',
  './style.css?v=17',
  './three.min.js?v=17',
  './GLTFLoader.js?v=17',
  './duo_3d_mascots.js?v=17',
  './sync_engine.js?v=17',
  './audio_studio.js?v=17',
  './couple_plus.js?v=17',
  './ai_companion.js?v=17',
  './home_builder.js?v=17',
  './app.js?v=17',
  './manifest.json?v=17',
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
