// Guarda la app para usarla sin internet. Sube el número al publicar cambios.
const CACHE = 'garabato-v2';
const FILES = ['./', 'index.html', 'estilo.css', 'musica.js', 'app.js', 'acordes.json', 'datos/indice.json', 'datos/especiales.json', 'datos/k/populares.txt', 'datos/k/rock-espanol.txt', 'manifest.webmanifest', 'letra/marcador.woff2', 'letra/mano.woff2', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
// Solo borra cachés propias: el Afinador vive en el mismo dominio y tiene las suyas
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('garabato-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;   // las búsquedas van directo a internet
  e.respondWith(caches.open(CACHE).then(cache => cache.match(e.request, {ignoreSearch: true}).then(hit => {
    const net = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => hit || cache.match('index.html'));
    return hit || net;
  })));
});
