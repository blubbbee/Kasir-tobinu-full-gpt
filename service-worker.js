const CACHE='tobinu-pos-v1';
const ASSETS=['./','./index.html','./style.css','./script.js','./manifest.json','./assets/icon-192.png','./assets/icon-512.png','./assets/logo.png','./assets/bg.jpg'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS))); });
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{ e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(net=>{ if(e.request.method==='GET'){ caches.open(CACHE).then(c=>c.put(e.request, net.clone())); } return net; }).catch(()=>caches.match('./index.html')))); });
