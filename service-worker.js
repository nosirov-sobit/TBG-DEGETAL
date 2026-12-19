/* Static application shell only. Supabase/auth/API responses are never cached
 * here. GardenData maintains a separate, curated public snapshot on-device. */
const CACHE_VERSION='tbg-digital-pwa-v4-unified-2';
const CORE=['./','./index.html','./mobile.html','./katalog.html','./privacy.html','./mobile-privacy.html',
  './manifest.webmanifest','./icon-192.png?v=31','./icon-512.png?v=31','./garden-logo.png','./garden-logo.png?v=2',
  './garden.css','./garden-swans.gif','./garden-still.webp','./staff-31.css','./staff-31.js?v=unified1',
  './ui-32.css?v=nav1','./words-32.js?v=nav1','./field-store.js?v=field1','./field-book.js?v=field1',
  './walk-flora.js?v=eye1','./garden-objects.js?v=eye1','./trail-buildings.js?v=eye1',
  './trail-scene.js?v=eye1','./walk-voice.js?v=eye1','./pedestrian.js?v=eye1','./walk-32.js?v=unified1','./ui-32.js?v=unified1',
  './shared-config.js','./shared-data.js','./shared-ui.js','./shared-ui.css','./catalog-page.js',
  './live-navigation.js','./live-camera.js','./live-controls.js','./mobile.css','./mobile.js',
  './icon-192.png','./walk-flora.js','./garden-objects.js','./trail-buildings.js','./trail-scene.js',
  './walk-voice.js','./pedestrian.js','./walk-32.js'];
const LEAFLET=['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
const allowed=new Set([...CORE,...LEAFLET].map(path=>new URL(path,self.location.href).href));
const pages=new Set(['index.html','mobile.html','katalog.html','privacy.html','mobile-privacy.html']);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE_VERSION);
  await cache.addAll(CORE);
  await Promise.allSettled(LEAFLET.map(url=>cache.add(url)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith('tbg-digital-pwa-')&&name!==CACHE_VERSION).map(name=>caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;if(request.method!=='GET')return;
  const url=new URL(request.url),base=new URL('./',self.location.href);
  if(request.mode==='navigate' && url.origin===base.origin && url.pathname.startsWith(base.pathname)){
    const file=url.pathname.slice(base.pathname.length)||'index.html';
    if(!pages.has(file))return;
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_VERSION),key='./'+file;
      try{
        const response=await fetch(request);
        if(response.ok && !response.redirected && !url.search)await cache.put(key,response.clone());
        return response;
      }catch{return await cache.match(key)||Response.error();}
    })());return;
  }
  if(!allowed.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_VERSION),cached=await cache.match(request);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok && !response.redirected)await cache.put(request,response.clone());
    return response;
  })());
});
