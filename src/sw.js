// Para que la app abra al instante, también sin cobertura.
// Al compilar, vite.config.ts rellena la versión y la lista de archivos. Cuando hay versión nueva, se guarda
// entera por detrás y solo entonces sustituye a la anterior: nunca se mezclan piezas de dos versiones.
const COPIA = 'basapaga-__VERSION__';
const PIEZAS = __PIEZAS__;
const BASE = new URL('./', location).href;

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const copia = await caches.open(COPIA);
  await Promise.all(PIEZAS.map(async (p) => {
    const url = BASE + p;
    // Los archivos de /assets llevan una huella en el nombre: si ya estaban, valen los mismos.
    const guardada = p.startsWith('assets/') && (await caches.match(url, { ignoreVary: true }));
    const r = guardada || await fetch(url, { cache: p.startsWith('assets/') ? 'default' : 'reload' });
    if (!r.ok) throw new Error(`Falta ${p}`);
    // Recién publicada, GitHub aún puede dar la página anterior: no se acepta y se reintenta en la próxima visita.
    if (r.headers.get('content-type')?.includes('text/html')) {
      const suyas = (await r.clone().text()).match(/assets\/[\w.-]+\.(?:js|css)/g) ?? [];
      if (!suyas.length || suyas.some((s) => !PIEZAS.includes(s))) throw new Error(`${url} es de otra versión`);
    }
    await copia.put(url, r);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Se conserva la anterior por si queda alguna pantalla abierta que aún la use.
  const viejas = (await caches.keys()).filter((k) => k.startsWith('basapaga-') && k !== COPIA);
  for (const k of viejas.slice(0, -1)) await caches.delete(k);
  await self.clients.claim();
})()));

const pedirYGuardar = async (peticion) => {
  const r = await fetch(peticion);
  if (r.ok) await (await caches.open(COPIA)).put(peticion, r.clone());
  return r;
};

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const igual = { ignoreSearch: true, ignoreVary: true };
  const guardada = async () => (await (await caches.open(COPIA)).match(request, igual)) ?? caches.match(request, igual);
  // La tele se deja encendida toda la tarde y tiene buena conexión: mejor la última versión.
  if (request.mode === 'navigate' && url.pathname.endsWith('/tv/')) {
    e.respondWith(pedirYGuardar(request.url).catch(async () => (await guardada()) ?? Response.error()));
  } else {
    e.respondWith(guardada().then((c) => c ?? pedirYGuardar(request)));
  }
});
