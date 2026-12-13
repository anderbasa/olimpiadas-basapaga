// Mide lo que nota quien usa la app: cuánto tarda en abrir y si hay tirones.
// Imita un móvil modesto (CPU 2 veces más lenta; con más, el freno de Edge en Windows deja de ser fiable) con 4G floja y unas olimpiadas ya avanzadas.
//   npm run test:velocidad                  → compila y mide la versión actual
//   npm run test:velocidad -- carpeta       → mide una versión ya compilada (para comparar)
import { spawn, spawnSync } from 'node:child_process';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { createGzip } from 'node:zlib';
import { chromium, devices } from 'playwright-core';
import sharp from 'sharp';

const CARPETA = process.argv[2] ?? 'dist-velocidad';
const CPU = Number(process.env.CPU ?? 2);
const PUERTO = 5200;
const WEB = `http://127.0.0.1:${PUERTO}/olimpiadas-basapaga/`;
const SALA = 'velocidad1234567';
const DOCS = 'http://127.0.0.1:8180/v1/projects/demo-basapaga/databases/(default)/documents';
const LENTA = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };

/* ───────────── Servidor como el de GitHub Pages: comprime y guarda 10 minutos ───────────── */
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const servidor = createServer((q, r) => {
  let ruta = decodeURIComponent(new URL(q.url, WEB).pathname).replace('/olimpiadas-basapaga', '');
  if (ruta.endsWith('/')) ruta += 'index.html';
  const f = join(CARPETA, ruta);
  if (!existsSync(f) || !statSync(f).isFile()) { r.writeHead(404).end(); return; }
  const tipo = TIPOS[extname(f)] ?? 'application/octet-stream';
  const gzip = !/png/.test(tipo);
  r.writeHead(200, { 'content-type': tipo, 'cache-control': 'max-age=600', ...(gzip ? { 'content-encoding': 'gzip' } : {}) });
  if (gzip) createReadStream(f).pipe(createGzip()).pipe(r); else createReadStream(f).pipe(r);
});

/* ───────────── Datos: diez pruebas, unas cuarenta partidas y fotos ───────────── */
const valor = (x) => (x === null ? { nullValue: null } : typeof x === 'boolean' ? { booleanValue: x } : typeof x === 'number' ? { integerValue: `${x}` } : typeof x === 'string' ? { stringValue: x }
  : x instanceof Date ? { timestampValue: x.toISOString() } : Array.isArray(x) ? { arrayValue: { values: x.map(valor) } } : { mapValue: { fields: campos(x) } });
const campos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)]));
const poner = async (ruta, datos) => {
  const r = await fetch(`${DOCS}/salas/${SALA}${ruta}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: campos(datos) }) });
  if (!r.ok) throw new Error(await r.text());
};
async function sembrar() {
  await fetch('http://127.0.0.1:8180/emulator/v1/projects/demo-basapaga/databases/(default)/documents', { method: 'DELETE' });
  const ids = ['a1', 'a2', 'a3', 'a4'];
  const colores = ['azul', 'amarillo', 'negro', 'rojo'];
  for (const [i, nombre] of ['Leo', 'Vera', 'Oskar', 'Martin'].entries()) {
    await poner(`/atletas/${ids[i]}`, { nombre, apodo: 'Apodo de guerra', trato: 'n', color: colores[i] });
    // Ruido suave: pesa como una foto de verdad.
    const ruido = await sharp({ create: { width: 320, height: 320, channels: 3, background: ['#8ab', '#db8', '#777', '#c77'][i], noise: { type: 'gaussian', mean: 128, sigma: 60 } } }).blur(0.7).jpeg({ quality: 88 }).toBuffer();
    await poner(`/fotos/${ids[i]}`, { datos: `data:image/jpeg;base64,${ruido.toString('base64')}` });
  }
  const nombres = ['FIFA', 'Xakea', 'Ping-ponga', 'Mahai-futbola', 'Billarra', 'Tenisa', 'Damak', 'Rummikub', 'Monopoly', 'Uno'];
  const emojis = ['⚽', '♟️', '🏓', '🥅', '🎱', '🎾', '⚫', '🔢', '🎩', '🃏'];
  let t = Date.now() - 6 * 864e5;
  for (const [i, nombre] of nombres.entries()) {
    const conjunta = i >= 7;
    const id = `p${i}`;
    await poner(`/pruebas/${id}`, { nombre, emoji: emojis[i], descripcion: '', tipo: conjunta ? 'conjunta' : 'liguilla', marcador: conjunta ? 'puntos' : ['goles', 'ninguno', 'sets', 'goles', 'ninguno', 'sets', 'ninguno'][i], orden: i, exentos: [], comodines: [], cerradaEn: null, desempate: null, creada: new Date(t) });
    const creado = () => new Date((t += 35 * 6e4));
    const resto = { autor: 'a1', editado: null, editadoPor: null };
    if (conjunta) { if (i < 9) await poner(`/resultados/${id}__conjunta`, { clase: 'conjunta', prueba: id, orden: [...ids.slice(i % 4), ...ids.slice(0, i % 4)], puntuacion: null, creado: creado(), ...resto }); continue; }
    for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
      if (i === 6 && b === 3) continue;
      const [x, y] = [(a * 3 + i) % 4, (b * 5 + i) % 4];
      await poner(`/resultados/${id}__${ids[a]}__${ids[b]}`, { clase: 'duelo', prueba: id, jugadores: [ids[a], ids[b]], marcador: [x, y], ganador: x === y ? 'tablas' : x > y ? ids[a] : ids[b], creado: creado(), ...resto });
    }
  }
  await poner('', { fase: 'juego', configurada: true, cierre: null });
}

/* ───────────── Medidas dentro de la página ───────────── */
const espia = () => {
  window.__largas = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__largas.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  /** Toca algo y cuenta: cuándo reacciona la pantalla, cuánto se bloquea y cuántos fotogramas se pierden. */
  window.__tocar = async (buscar, listo, ms = 700) => {
    const el = buscar();
    if (!el) throw new Error('no encuentro qué tocar');
    const t0 = performance.now();
    const marcas = [];
    let primero = 0;
    let vivo = true;
    const vuelta = (t) => { marcas.push(t); if (!primero && listo()) primero = performance.now(); if (vivo) requestAnimationFrame(vuelta); };
    requestAnimationFrame(vuelta);
    el.click();
    const sincrono = performance.now() - t0;
    await new Promise((r) => setTimeout(r, ms));
    vivo = false;
    const saltos = marcas.slice(1).map((m, i) => m - marcas[i]);
    const largas = window.__largas.filter(([i]) => i >= t0 - 5).map(([, d]) => d);
    return { reacciona: primero ? primero - t0 : ms, sincrono, peor: Math.max(0, ...saltos), perdidos: saltos.reduce((s, d) => s + Math.max(0, Math.round(d / 16.7) - 1), 0), bloqueo: largas.reduce((s, d) => s + d, 0) };
  };
};
const mediana = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
const n0 = (x) => `${Math.round(x)}`;

const abiertos = [];
const apagar = () => { servidor.close(); abiertos.forEach((p) => (process.platform === 'win32' ? spawnSync('taskkill', ['/pid', `${p.pid}`, '/t', '/f']) : p.kill())); };
let codigo = 1;
let nav;
try {
  if (!process.argv[2]) {
    const r = spawnSync(`npx vite build --mode simulador --outDir ${CARPETA} --emptyOutDir --logLevel error`, { shell: true, stdio: 'inherit', env: { ...process.env, VITE_PERSISTE: '1' } });
    if (r.status) throw new Error('No compila');
  }
  // Si ya hay un simulador encendido, se aprovecha.
  if (!(await fetch('http://127.0.0.1:8180').catch(() => null))) abiertos.push(spawn('npm run simulador', { shell: true, stdio: 'ignore' }));
  for (let i = 0; ; i++) { try { await fetch('http://127.0.0.1:8180'); break; } catch { if (i > 90) throw new Error('No arranca el simulador'); await new Promise((r) => setTimeout(r, 1000)); } }
  await new Promise((r) => setTimeout(r, 1500));
  await sembrar();
  await new Promise((r) => servidor.listen(PUERTO, '127.0.0.1', r));
  nav = await chromium.launch({ channel: process.env.NAVEGADOR ?? 'msedge', headless: true });

  const preparar = async (contexto) => {
    const p = await contexto.newPage();
    p.on('pageerror', (e) => console.log('   error →', e.message));
    const cdp = await contexto.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', LENTA);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    return { p, cdp };
  };
  const nuevoMovil = async () => {
    const contexto = await nav.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
    await contexto.addInitScript(() => { for (const [k, v] of [['intro', '1'], ['yo', 'a1'], ['codigo', 'velocidad1234567']]) localStorage.setItem(`basapaga:${k}`, v); });
    await contexto.addInitScript(espia);
    return contexto;
  };
  const apertura = async (contexto) => {
    const { p, cdp } = await preparar(contexto);
    let bytes = 0;
    cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
    await p.goto(`${WEB}#${SALA}`, { waitUntil: 'commit' });
    await p.waitForFunction(() => document.querySelector('.puesto-fila')?.getBoundingClientRect().height > 0, null, { polling: 50, timeout: 60000 });
    const r = await p.evaluate(() => ({ lista: performance.now(), pintada: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, bloqueo: window.__largas.reduce((s, [, d]) => s + Math.max(0, d - 50), 0) }));
    return { p, cdp, ...r, kb: bytes / 1024 };
  };

  console.log(`\n${CARPETA} · CPU ×${CPU} más lenta · 4G floja`);
  const frias = [], tibias = [];
  let ultimo;
  const VECES = Number(process.env.VECES ?? 5);
  for (let i = 0; i < VECES; i++) {
    const contexto = await nuevoMovil();
    const a = await apertura(contexto);
    frias.push(a);
    await a.p.waitForTimeout(4000);
    await a.p.close();
    const b = await apertura(contexto);
    tibias.push(b);
    if (i < VECES - 1) await contexto.close(); else ultimo = b;
  }
  const fila = (n, l) => console.log(`${n.padEnd(26)} pinta algo ${n0(mediana(l.map((x) => x.pintada))).padStart(5)} ms   ranking listo ${n0(mediana(l.map((x) => x.lista))).padStart(5)} ms   bloqueada ${n0(mediana(l.map((x) => x.bloqueo))).padStart(5)} ms   ${n0(mediana(l.map((x) => x.kb)))} KB`);
  fila('Primera vez', frias);
  fila('Las demás veces', tibias);

  const { p, cdp } = ultimo;
  await p.waitForTimeout(4000);
  const visto = (sel) => `(() => { const e = [...document.querySelectorAll('${sel}')].some((x) => x.offsetParent !== null || x.getClientRects().length); return e; })()`;
  const toque = async (nombre, buscar, listo, ms) => {
    const r = await p.evaluate(`window.__tocar(() => ${buscar}, () => ${listo}, ${ms ?? 700})`);
    await p.waitForTimeout(500);
    return { nombre, ...r };
  };
  const pest = (i) => `document.querySelectorAll('.pestanas [role=tab]')[${i}]`;
  const activa = (i, sel) => `document.querySelectorAll('.pestanas [role=tab]')[${i}].getAttribute('aria-selected') === 'true' && ${visto(sel)}`;
  const pasos = [
    ['Partidak (1ª vez)', pest(1), activa(1, '.partido')],
    ['Atletak (1ª vez)', pest(2), activa(2, '.avatar')],
    ['Datuak (1ª vez)', pest(3), activa(3, '.barra-h')],
    ['Gehiago (1ª vez)', pest(4), activa(4, '.opcion')],
    ['Sailkapena (vuelta)', pest(0), activa(0, '.puesto-fila')],
    ['Partidak (vuelta)', pest(1), activa(1, '.partido')],
    ['Datuak (vuelta)', pest(3), activa(3, '.barra-h')],
    ['Sailkapena (vuelta)', pest(0), activa(0, '.puesto-fila')],
    ['Abrir perfil', `[...document.querySelectorAll('.puesto-fila')].find((x) => x.getClientRects().length)`, visto('.perfil-cabeza'), 900],
    ['Cerrar perfil', `[...document.querySelectorAll('.atras')].find((x) => x.getClientRects().length)`, `true`, 900],
    ['Partidak (otra vez)', pest(1), activa(1, '.partido')],
    ['Abrir hoja de resultado', `[...document.querySelectorAll('.partido')].find((x) => x.getClientRects().length)`, visto('.hoja'), 900],
  ];
  console.log('\nAl tocar                   reacciona   bloqueo   peor fotograma   perdidos');
  const total = { reacciona: 0, bloqueo: 0, perdidos: 0 };
  for (const [nombre, buscar, listo, ms] of pasos) {
    const r = await toque(nombre, buscar, listo, ms);
    for (const k in total) total[k] += r[k];
    console.log(`  ${nombre.padEnd(24)} ${n0(r.reacciona).padStart(6)} ms ${n0(r.bloqueo).padStart(6)} ms ${n0(r.peor).padStart(12)} ms ${n0(r.perdidos).padStart(9)}`);
  }
  console.log(`  ${'SUMA'.padEnd(24)} ${n0(total.reacciona).padStart(6)} ms ${n0(total.bloqueo).padStart(6)} ms ${''.padStart(15)} ${n0(total.perdidos).padStart(9)}`);

  // Deslizar el calendario con el dedo.
  await p.evaluate(() => history.back());
  await p.waitForTimeout(900);
  await p.evaluate(() => { window.__m = []; window.__v = true; const f = (t) => { window.__m.push(t); if (window.__v) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await cdp.send('Input.synthesizeScrollGesture', { x: 190, y: 560, yDistance: -2400, speed: 2600, gestureSourceType: 'touch' });
  await cdp.send('Input.synthesizeScrollGesture', { x: 190, y: 260, yDistance: 2400, speed: 2600, gestureSourceType: 'touch' });
  const scroll = await p.evaluate(() => { window.__v = false; const s = window.__m.slice(1).map((m, i) => m - window.__m[i]); return { n: s.length, perdidos: s.reduce((a, d) => a + Math.max(0, Math.round(d / 16.7) - 1), 0), peor: Math.max(...s) }; });
  console.log(`\nDeslizar el calendario: ${scroll.perdidos} fotogramas perdidos de ${scroll.n + scroll.perdidos}, el peor ${n0(scroll.peor)} ms`);

  // En reposo: lo que gasta sin que nadie toque nada.
  for (const [n, i] of [['Sailkapena', 0], ['Atletak', 2]]) {
    await p.evaluate(`${pest(i)}.click()`);
    await p.waitForTimeout(2500);
    await cdp.send('Performance.enable');
    const leer = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const a = await leer(); await p.waitForTimeout(5000); const b = await leer();
    const anim = await p.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running').length);
    console.log(`En reposo, ${n}: CPU al ${((b.TaskDuration - a.TaskDuration) / 5 * 100).toFixed(1)} %, ${anim} animaciones en marcha, ${b.Nodes} nodos`);
  }
  codigo = 0;
} catch (e) { console.error('Se ha cortado:', e.message); } finally { await nav?.close(); apagar(); }
process.exit(codigo);
