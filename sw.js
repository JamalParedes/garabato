// Guarda la app para usarla sin internet. Sube el número al publicar cambios.
const CACHE = 'garabato-v3';
const FILES = ['./', 'index.html', 'estilo.css', 'musica.js', 'app.js', 'acordes.json', 'datos/indice.json', 'datos/especiales.json', 'datos/k/populares.txt', 'datos/k/rock-espanol.txt', 'manifest.webmanifest', 'letra/marcador.woff2', 'letra/mano.woff2', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  // Solo borra cachés propias: el Afinador vive en el mismo dominio y tiene las suyas
  const viejas = (await caches.keys()).filter(k => k.startsWith('garabato-') && k !== CACHE);
  await Promise.all(viejas.map(k => caches.delete(k)));
  await self.clients.claim();
  // si había una versión anterior abierta, se recarga ya con la nueva
  if (viejas.length) (await self.clients.matchAll({type: 'window'})).forEach(c => c.navigate(c.url).catch(() => {}));
})()); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), datos = u.pathname.includes('/datos/');
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;                        // las letras van directo a internet
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), guardado = () => cache.match(e.request, {ignoreSearch: true});
    if (datos) { const g = await guardado(); if (g) return g; }                                   // los datos no cambian dentro de una versión
    try { const r = await fetch(e.request, {cache: 'no-cache'}); if (r.ok) cache.put(e.request, r.clone()); return r; }
    catch (err) { return await guardado() || (e.request.mode === 'navigate' ? cache.match('index.html') : Response.error()); }
  })());
});
