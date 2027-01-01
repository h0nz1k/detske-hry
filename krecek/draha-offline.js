// Service worker scoped to the hamster game. Precache the complete static game
// so every game mode can be opened without a connection.
const CACHE = 'krecek-offline-v20';
const PAGES = ['index.html', 'style.css', 'draha.css', 'pece.css'];
const MODULES = [
  'audio', 'costumes2', 'draha', 'draha-art', 'draha-camera', 'draha-challenges', 'draha-help', 'draha-library', 'draha-physics',
  'fur', 'fx', 'game', 'hamster', 'hamsterart', 'icons', 'items', 'levels',
  'main', 'pece', 'pece-model', 'pece-scene', 'pece-texts', 'render', 'rooms', 'scene', 'secrets3', 'shop', 'storage', 'texts', 'texts3', 'texts-secrets', 'worlds', 'worlds2', 'worlds3', 'material', 'worlds4', 'quality', 'menu-art', 'worlds5', 'worlds6',
];
const page = new URL('index.html', self.registration.scope);
const files = [...PAGES, ...MODULES.map(name => `js/${name}.js`)]
  .map(file => new URL(file, self.registration.scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('krecek-offline-') && name !== CACHE)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const isEntry = request.mode === 'navigate' && url.origin + url.pathname === self.registration.scope;
  const key = isEntry ? page.href : url.origin + url.pathname;
  if (request.method !== 'GET' || !files.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') {
        try { await cache.put(key, response.clone()); } catch { /* network response is still usable */ }
      }
      return response;
    } catch (error) {
      const response = await cache.match(key);
      if (response) return response;
      throw error;
    }
  })());
});
