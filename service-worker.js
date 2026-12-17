/* TBG DIGITAL PWA: Local shell + optional external Leaflet assets. OSM map tiles are not promised offline. */
const CACHE_VERSION = 'tbg-digital-pwa-v3-2-visitor-1';
const RUNTIME_CACHE = 'tbg-digital-pwa-runtime-v3-2-visitor-1';
const CORE = ['./', './privacy.html', './katalog.html', './garden-logo.png', './index.html', './manifest.webmanifest', './icon-192.png?v=31', './icon-512.png?v=31', './shop-catalog.json', './garden.css', './garden-logo.png?v=2', './garden-swans.gif', './garden-still.webp', './staff-31.css', './staff-31.js', './ui-32.css?v=nav1', './words-32.js?v=nav1', './field-store.js?v=field1', './field-book.js?v=field1', './walk-flora.js?v=eye1', './garden-objects.js?v=eye1', './trail-buildings.js?v=eye1', './trail-scene.js?v=eye1', './walk-voice.js?v=eye1', './pedestrian.js?v=eye1', './walk-32.js?v=eye1', './ui-32.js?v=field1'];
const LEAFLET = [
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(CORE);
    // Leaflet can be available offline if the CDN responds during installation.
    await Promise.allSettled(LEAFLET.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('tbg-digital-pwa-') && ![CACHE_VERSION, RUNTIME_CACHE].includes(name)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    // Only these static pages are safe to persist. Never store a query string.
    const base = new URL('./', self.location.href).pathname;
    const file = url.pathname.slice(base.length) || 'index.html';
    if (!url.pathname.startsWith(base) || !['index.html','katalog.html','privacy.html'].includes(file)) return;
    const key = './' + file;
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok && !response.redirected && !url.search) {
          try { await (await caches.open(CACHE_VERSION)).put(key, response.clone()); } catch {}
        }
        return response;
      } catch {
        return (await (await caches.open(CACHE_VERSION)).match(key)) || Response.error();
      }
    })());
    return;
  }
  if (url.origin === self.location.origin && (url.pathname.endsWith('/shop-catalog.json') || url.pathname.endsWith('/manifest.webmanifest'))) {
    event.respondWith((async () => {
      try { const response = await fetch(request, {cache: 'no-store'}); if (response.ok) { const cache=await caches.open(CACHE_VERSION); await cache.put(request,response.clone()); } return response; }
      catch { return (await caches.match(request)) || Response.error(); }
    })());
    return;
  }
  if (url.origin === self.location.origin || (url.hostname === 'unpkg.com' && url.pathname.startsWith('/leaflet@1.9.4/'))) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
  // Remote OSM tiles stay network-dependent. Do not cache the whole map.
});
