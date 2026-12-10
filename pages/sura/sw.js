const CACHE='lbds-city-adventure-v2';
const FILES=['./','./index.html','./style.css','./app.js','./map.js','./adventure.css','./navigation.js','./characters.js','./rooms.js','./world-art.js','./assets/title.svg','./music.js','./data.js','./assets/crest.svg','./manifest.webmanifest','../../shared/api.js','../../shared/api-config.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lbds-city-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url),scope=new URL(self.registration.scope);if(e.request.method!=='GET'||u.origin!==scope.origin||!FILES.some(f=>new URL(f,scope).pathname===u.pathname))return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));}return r;}).catch(()=>caches.match(e.request)));});
