// Offline support for the web version. The iOS app bundles its files and does not use this.
const V='miran-v2';
const FILES=['./','index.html','app.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','privacy.html','img/art.js','fonts/fonts.css',
 ...['readex-pro','tajawal'].flatMap(f=>(f=='tajawal'?[400,500,700]:[400,600,700]).flatMap(w=>['arabic','latin'].map(s=>`fonts/${f}-${s}-${w}-normal.woff2`)))];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
// Network first so updates arrive, cache as fallback when offline.
self.addEventListener('fetch',e=>{if(e.request.method!='GET')return;e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
