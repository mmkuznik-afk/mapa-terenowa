const key='fingerstyle-gitara-2';
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','180.png','192.png','512.png','manifest.webmanifest']))));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(e.request).catch(async()=> (await caches.open(key)).match(e.request.mode==='navigate'?'./':e.request)));
});
