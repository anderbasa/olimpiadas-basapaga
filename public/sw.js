// Para que la app abra al instante y también sin cobertura.
// Las páginas se piden siempre a la red y, si falla, se sirve la copia guardada.
// Los archivos de /assets llevan una huella en el nombre, así que nunca caducan.
const COPIA = 'basapaga-1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== COPIA) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const guardar = async (r) => {
    if (r.ok) (await caches.open(COPIA)).put(e.request, r.clone());
    return r;
  };
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(e.request).then((c) => c ?? fetch(e.request).then(guardar)));
  } else {
    e.respondWith(fetch(e.request).then(guardar).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ?? Response.error()));
  }
});
