// Utilidades para recorrer la app con un navegador de verdad contra el simulador de Firebase.
import { mkdirSync } from 'node:fs';
import { chromium, devices } from 'playwright-core';
import sharp from 'sharp';

export const WEB = 'http://127.0.0.1:5199/olimpiadas-basapaga/';
const FIRESTORE = 'http://127.0.0.1:8180/emulator/v1/projects/demo-basapaga/databases/(default)/documents';
const AUTH = 'http://127.0.0.1:9199';
export const CAPTURAS = 'capturas';
mkdirSync(CAPTURAS, { recursive: true });

export async function limpiarSimulador() {
  await fetch(FIRESTORE, { method: 'DELETE' });
  await fetch(`${AUTH}/emulator/v1/projects/demo-basapaga/accounts`, { method: 'DELETE' });
  // El admin del simulador tiene el mismo identificador que espera firestore.rules sin rellenar.
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/demo-basapaga/accounts:batchCreate`, {
    method: 'POST', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ users: [{ localId: 'UID_DEL_ADMIN', email: 'admin@ejemplo.test', emailVerified: true, providerUserInfo: [{ providerId: 'google.com', rawId: 'admin', email: 'admin@ejemplo.test' }] }] }),
  });
  if (!r.ok) throw new Error(await r.text());
}

export const abrirNavegador = () => chromium.launch({ channel: process.env.NAVEGADOR ?? 'msedge', headless: true });

export const errores = [];
async function vigilar(pagina, quien) {
  pagina.on('pageerror', (e) => errores.push(`${quien}: ${e.message}`));
  pagina.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errores.push(`${quien}: ${m.text().slice(0, 300)}`); });
}

/** Un móvil nuevo. `previo` son valores de localStorage (sin el prefijo basapaga:). */
export async function movil(navegador, quien, previo = {}, extra = {}) {
  const contexto = await navegador.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, locale: 'es-ES', timezoneId: 'Europe/Madrid', ...extra });
  await contexto.addInitScript((v) => {
    if (sessionStorage.getItem('sembrado')) return;
    sessionStorage.setItem('sembrado', '1');
    for (const [k, x] of Object.entries(v)) localStorage.setItem(`basapaga:${k}`, x);
  }, previo);
  const pagina = await contexto.newPage();
  await vigilar(pagina, quien);
  return pagina;
}
export async function tele(navegador, previo = {}) {
  const contexto = await navegador.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'es-ES', timezoneId: 'Europe/Madrid' });
  await contexto.addInitScript((v) => { for (const [k, x] of Object.entries(v)) localStorage.setItem(`basapaga:${k}`, x); }, previo);
  const pagina = await contexto.newPage();
  await vigilar(pagina, 'tele');
  return pagina;
}

export const foto = (pagina, nombre) => pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png` });

/** Caras inventadas para no usar fotos de nadie. */
export async function cara(piel, pelo, ropa) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><rect width="900" height="1200" fill="#cfe0ee"/><ellipse cx="450" cy="1180" rx="390" ry="330" fill="${ropa}"/><rect x="375" y="730" width="150" height="180" rx="60" fill="${piel}"/><circle cx="450" cy="520" r="250" fill="${pelo}"/><ellipse cx="450" cy="580" rx="205" ry="240" fill="${piel}"/><circle cx="370" cy="560" r="20" fill="#222"/><circle cx="530" cy="560" r="20" fill="#222"/><path d="M360 680q90 80 180 0" stroke="#7a2d2d" stroke-width="18" fill="none" stroke-linecap="round"/></svg>`;
  return sharp(Buffer.from(svg)).jpeg().toBuffer();
}

let bien = 0;
export const fallos = [];
export function comprobar(que, ok, detalle = '') {
  if (ok) { bien++; console.log(`  ✔ ${que}`); } else { fallos.push(que); console.log(`  ✘ ${que} ${detalle}`); }
}
export function resumen() {
  console.log(`\n${bien} comprobaciones correctas, ${fallos.length} fallidas, ${errores.length} errores de consola`);
  errores.forEach((e) => console.log('   consola →', e));
  return fallos.length + errores.length === 0;
}
