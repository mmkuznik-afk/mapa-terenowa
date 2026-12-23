// Zawieszenie CR-V II: pliki strony w pamięci telefonu, żeby działała bez zasięgu (np. w garażu).
// Własny zakres (folder zawieszenie/), niezależny od mapy, Pomiaru stosu i Ładunku.
const CACHE = 'zawieszenie-v2';
const PLIKI = ['./', 'index.html', 'widok3d.js', 'lib/three.module.min.js', 'lib/OrbitControls.js', 'manifest.webmanifest', 'ikona-192.png', 'ikona-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(PLIKI.map(u => new Request(u, {cache:'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('zawieszenie-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const z = await c.match(e.request, {ignoreSearch:true});
    const siec = fetch(e.request, {cache:'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => z);
    return z || siec;
  }));
});
