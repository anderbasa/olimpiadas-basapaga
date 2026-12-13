// Recorre la app en euskera, del alta a la ceremonia, con los datos puestos de golpe.
// Avisa si se cuela castellano o si algún texto no cabe en un móvil estrecho.
process.env.IDIOMA = 'eu';
const { abrirNavegador, comprobar, desbordes, errores, foto, limpiarSimulador, movil, resumen, tele, WEB } = await import('./comun.mjs');

const ATLETAS = [['Leo', 'Nagusia', 'azul'], ['Vera', 'Kalkulagailua', 'amarillo'], ['Oskar', 'Hatz Bizkorrak', 'negro'], ['Martin', 'Azken Orduko Dama', 'rojo']];
const CASTELLANO = /(?<![\p{L}«])(el|la|los|las|de|del|que|para|con|una|por|en|y|no|se|al|lo|su|sin|más|hay|queda|quedan|falta la|puntos|partido|partidos|prueba|pruebas|oro|plata|bronce|premio|castigo|empate|gana|guardar|cerrar|apuntar|exento|atletas|comodín|logro|logros)(?![\p{L}»])/giu;
// Botones del móvil que el propio iPhone enseña en castellano, y texto que escribe la familia.
const PERMITIDO = /«Añadir[^»]*»|«Instalar[^»]*»|Castellano|En castellano/g;

const nav = await abrirNavegador();
const textos = [];
let nFoto = 0;
async function mirar(p, nombre, { hoja = false } = {}) {
  await p.waitForTimeout(650);
  const donde = hoja ? p.getByRole('dialog').or(p.getByRole('alertdialog')).last() : p.locator('body');
  const t = await donde.evaluate((e) => {
    const atributos = [...e.querySelectorAll('[aria-label],[placeholder],[title]')].flatMap((x) => ['aria-label', 'placeholder', 'title'].map((a) => x.getAttribute(a))).filter(Boolean);
    return `${e.innerText}\n· ${[...new Set(atributos)].join(' · ')}`;
  });
  textos.push(`\n━━ ${nombre}\n${t.replace(/\n{2,}/g, '\n')}`);
  const raros = [...new Set((t.replace(PERMITIDO, '').match(CASTELLANO) ?? []).map((x) => x.toLowerCase()))];
  comprobar(`${nombre}: sin castellano`, !raros.length, raros.join(', '));
  if (!nombre.startsWith('tele')) {
    const malos = await desbordes(p);
    comprobar(`${nombre}: todo cabe`, !malos.length, malos.join(' | '));
  }
  await foto(p, `eu-${String(++nFoto).padStart(2, '0')}-${nombre.replace(/[^\w]+/g, '-')}`);
}

let salida = 1;
try {
  await limpiarSimulador();
  const p = await movil(nav, 'mugikorra', {}, { viewport: { width: Number(process.env.ANCHO ?? 360), height: 740 } });
  await p.goto(WEB);
  await p.getByText('Gonbidapenarekin sartzen da').waitFor();
  await mirar(p, 'atea');
  await p.getByRole('button', { name: 'Antolatzailea naiz' }).click();
  await p.getByRole('button', { name: 'Sortu olinpiadak' }).click();
  await p.getByText('Aurkeztu atletak').waitFor();
  await mirar(p, 'aurkezpena');
  await p.getByRole('button', { name: 'Atletarik ez' }).first().click();
  await mirar(p, 'atleta fitxa', { hoja: true });
  await p.getByRole('dialog').getByRole('button', { name: 'Itxi' }).click();

  const codigo = new URL(p.url()).hash.slice(1);
  const tv = await tele(nav);
  await tv.goto(`${WEB}tv/#${codigo}`);
  await tv.getByText('Estadioa obretan dago').waitFor();
  await mirar(tv, 'tele obretan');

  // Desde aquí los datos entran de golpe, con las mismas funciones que usan los botones.
  const hacer = (f, arg) => p.evaluate(`(async () => { const ac = await import('/olimpiadas-basapaga/src/datos/acciones.ts'); const m = await import('/olimpiadas-basapaga/pruebas/completo/puente.ts'); const sala = localStorage.getItem('basapaga:codigo'); const pruebas = async () => Object.fromEntries((await m.getDocs(m.collection(m.db, 'salas', sala, 'pruebas'))).docs.map((d) => [d.data().nombre, { ...d.data(), id: d.id }])); return (${f})({ ac, m, sala, pruebas }, ${JSON.stringify(arg ?? null)}); })()`);
  await hacer(async ({ ac, sala }, at) => { for (const [i, [nombre, apodo, color]] of at.entries()) await ac.guardarAtleta(sala, { id: `a${i + 1}`, nombre, apodo, color, trato: 'n' }); await ac.inaugurar(sala); }, ATLETAS);
  await p.locator('.intro').waitFor();
  await p.waitForTimeout(2600);
  await foto(p, 'eu-intro');
  await p.getByRole('button', { name: 'Saltatu' }).click();
  await mirar(p, 'nor zara');
  await p.getByRole('button', { name: /Leo/ }).click();
  const pestana = (n) => p.locator('.pestanas').getByRole('tab', { name: n }).click();
  const vista = async (n) => { await p.locator('[data-capa=activa], .app').first().getByRole('tab', { name: n, exact: true }).first().click(); };
  const cerrarHoja = async () => { await p.getByRole('dialog').getByRole('button', { name: 'Itxi', exact: true }).click(); await p.getByRole('dialog').waitFor({ state: 'detached' }); };
  const logros = async () => { for (let i = 0; i < 12 && await p.locator('.pop-logro').count(); i++) { await p.locator('.pop-logro').first().click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(380); } };
  await p.locator('.pestanas').waitFor();
  await mirar(p, 'sailkapena hutsik');
  for (const n of ['Partidak', 'Atletak', 'Datuak']) { await pestana(n); await mirar(p, `${n} hutsik`); }
  await pestana('Partidak'); await vista('Historia'); await mirar(p, 'historia hutsik'); await vista('Egutegia');
  await mirar(tv, 'tele hutsik');

  // Las pruebas iniciales se guardaron en euskera.
  const nombres = Object.keys(await hacer(({ pruebas }) => pruebas()));
  comprobar('las pruebas nacen en euskera', nombres.includes('Xakea') && nombres.includes('Ping-ponga'), nombres.join());

  await p.locator('.partido').filter({ hasText: 'Leo' }).filter({ hasText: 'Vera' }).first().click();
  await mirar(p, 'emaitza orria', { hoja: true });
  await p.getByRole('dialog').getByRole('button', { name: 'Gehitu bat: Vera' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'Verak irabazi du' }).click();
  await p.getByRole('button', { name: 'Jaso bedi aktan' }).waitFor();
  await mirar(p, 'kronika', { hoja: true });
  await p.getByRole('button', { name: 'Jaso bedi aktan' }).click();
  await p.locator('.pop-logro').waitFor();
  await mirar(p, 'lorpena');
  await logros();
  await tv.locator('.rotulo').waitFor();
  await tv.waitForTimeout(1600);
  await mirar(tv, 'tele errotulua');

  await hacer(async ({ ac, pruebas, sala }) => {
    const ps = await pruebas();
    const d = { sala: { fase: 'juego', cierre: null }, atletas: [], pruebas: Object.values(ps), resultados: [] };
    await ac.alternarExencion(sala, d, ps.Xakea, 'a4');
    const d2 = { ...d, pruebas: Object.values(await pruebas()) };
    await ac.alternarComodin(sala, d2, (await pruebas())['Ping-ponga'], 'a4');
    const duelo = (pr, a, b, marcador, ganador) => ac.guardarResultado(sala, { clase: 'duelo', prueba: ps[pr], jugadores: [a, b], marcador, ganador }, 'a1', null);
    await duelo('FIFA', 'a1', 'a3', [4, 0], 'a1'); await duelo('FIFA', 'a1', 'a4', [2, 2], 'tablas'); await duelo('FIFA', 'a2', 'a3', [3, 1], 'a2'); await duelo('FIFA', 'a2', 'a4', [0, 1], 'a4'); await duelo('FIFA', 'a3', 'a4', [0, 2], 'a4');
    await duelo('Xakea', 'a1', 'a2', null, 'a1'); await duelo('Xakea', 'a1', 'a3', null, 'tablas');
    await duelo('Ping-ponga', 'a3', 'a4', [1, 3], 'a4');
    await ac.guardarResultado(sala, { clase: 'conjunta', prueba: ps.Rummikub, orden: ['a4', 'a1', 'a2', 'a3'], puntuacion: { a1: 40, a2: 12, a3: -30, a4: 1250 } }, 'a2', null);
  });
  await p.waitForTimeout(1500); await logros();
  await mirar(p, 'egutegia');
  await vista('Historia'); await mirar(p, 'historia'); await vista('Egutegia');
  await p.getByRole('heading', { name: 'Ping-ponga' }).click(); await mirar(p, 'proba'); await p.goBack(); await p.waitForTimeout(500);
  await p.locator('.partido').filter({ has: p.locator('.marcador') }).first().click(); await mirar(p, 'zuzendu', { hoja: true });
  await p.getByRole('dialog').getByRole('button', { name: 'Ezabatu emaitza' }).click(); await mirar(p, 'galdera', { hoja: true });
  await p.getByRole('alertdialog').getByRole('button', { name: 'Utzi' }).click(); await cerrarHoja();
  await p.locator('section.carta').filter({ has: p.getByRole('heading', { name: 'Monopoly' }) }).getByRole('button', { name: /Apuntatu/ }).click();
  for (const n of ['Vera', 'Leo', 'Oskar']) await p.getByRole('dialog').getByRole('checkbox', { name: new RegExp(n) }).click();
  await mirar(p, 'denak batera orria', { hoja: true }); await cerrarHoja();

  await pestana('Sailkapena'); await mirar(p, 'sailkapena');
  await vista('Zuzenean'); await mirar(p, 'zuzenean'); await vista('Dominak'); await mirar(p, 'dominak'); await vista('Ofiziala');
  await p.getByRole('button', { name: 'Nondik datorren puntu bakoitza' }).click(); await mirar(p, 'puntuak', { hoja: true }); await cerrarHoja();
  await p.locator('.puesto-fila').filter({ hasText: 'Martin' }).click(); await mirar(p, 'profila'); await p.goBack(); await p.waitForTimeout(600);
  await pestana('Atletak'); await mirar(p, 'atletak'); await vista('Lorpenak'); await mirar(p, 'lorpenak');
  await pestana('Datuak'); await mirar(p, 'datuak');
  await p.getByRole('button', { name: 'Ikusi taula' }).click(); await mirar(p, 'bilakaera taula', { hoja: true }); await cerrarHoja();
  await pestana('Gehiago'); await mirar(p, 'gehiago');
  const abrir = async (boton, nombre) => { await p.getByRole('button', { name: boton }).first().click(); await mirar(p, nombre); };
  await abrir(/Araudia/, 'araudia'); await p.goBack(); await p.waitForTimeout(500);
  await abrir(/Saria eta zigorra/, 'proposamenak');
  await p.getByRole('button', { name: 'Proposatu' }).first().click(); await mirar(p, 'proposamen orria', { hoja: true }); await cerrarHoja(); await p.goBack(); await p.waitForTimeout(500);
  await abrir(/Telebista modua/, 'telebista modua'); await cerrarHoja();
  if (await p.getByRole('button', { name: /Instalatu/ }).count()) { await abrir(/Instalatu/, 'instalatu'); await cerrarHoja(); }
  await abrir(/Kudeaketa/, 'kudeaketa');
  await p.getByRole('button', { name: 'Gehitu proba' }).first().click(); await mirar(p, 'katalogoa', { hoja: true });
  await p.getByRole('button', { name: /Beso-borroka/ }).click(); await mirar(p, 'proba orria', { hoja: true }); await cerrarHoja();
  await p.getByRole('button', { name: /Libreak eta komodinak/ }).click(); await mirar(p, 'libreak'); await p.goBack(); await p.waitForTimeout(500);

  // La tele enseña los resultados y los logros uno detrás de otro: hay que dejarla acabar.
  const teleLibre = async () => { for (let libre = 0; libre < 5;) { libre = await tv.locator('.rotulo, .pop-logro').count() ? 0 : libre + 1; await tv.waitForTimeout(400); } };
  await teleLibre();
  for (let i = 0; i < 4; i++) { await tv.keyboard.press('ArrowRight'); await tv.waitForTimeout(900); await mirar(tv, `tele ${i + 1}`); }

  // Se juega lo que falta, se vota y se abre la ceremonia.
  await hacer(async ({ ac, m, pruebas, sala }) => {
    const ps = await pruebas();
    const duelo = (pr, a, b, marcador, ganador) => ac.guardarResultado(sala, { clase: 'duelo', prueba: ps[pr], jugadores: [a, b], marcador, ganador }, 'a1', null);
    await ac.cerrarPrueba(sala, ps['Ping-ponga'], true); await ac.cerrarPrueba(sala, ps.Monopoly, true);
    await duelo('Xakea', 'a2', 'a3', null, 'a2');
    void m;
  });
  await p.waitForTimeout(1200); await logros();
  await mirar(p, 'kudeaketa bukatuta');
  await pestana('Partidak'); await vista('Historia'); await mirar(p, 'historia itxita');
  await hacer(async ({ ac, sala }) => { await ac.proponer(sala, 'a1', 'premio', 'Hilabete bat sofan'); await ac.proponer(sala, 'a1', 'castigo', 'Ontziak garbitu'); await ac.abrirVotacion(sala, true); });
  await pestana('Gehiago'); await p.getByRole('button', { name: /Saria eta zigorra/ }).click(); await mirar(p, 'bozketa');
  await teleLibre();
  for (let i = 0; i < 6 && !(await tv.locator('.tv-panel h1').last().innerText()).startsWith('Bozketa'); i++) { await tv.keyboard.press('ArrowRight'); await tv.waitForTimeout(900); }
  await mirar(tv, 'tele bozketa');

  await hacer(async ({ ac, m, sala }) => {
    const estado = { paso: 0, podio: ['a4', 'a1', 'a2'], puestos: [['a4', 39], ['a1', 22], ['a2', 17], ['a3', 9]].map(([atleta, puntos], i) => ({ atleta, puntos, puesto: i + 1 })),
      premio: { texto: 'Hilabete bat sofan', autor: 'a1', votos: 2, sorteo: [] }, castigo: { texto: 'Ontziak garbitu', autor: 'a3', votos: 1, sorteo: ['Ontziak garbitu', 'Zuhaitza jaso'] } };
    const b = m.writeBatch(m.db);
    b.set(m.doc(m.db, 'salas', sala, 'ceremonia', 'estado'), estado); b.update(m.doc(m.db, 'salas', sala), { fase: 'ceremonia' });
    await b.commit(); void ac;
  });
  await p.locator('.ceremonia').waitFor();
  const esperas = [3000, 900, 900, 900, 3600, 13500, 1200];
  for (const [i, n] of ['irekiera', 'brontzea', 'zilarra', 'urrea', 'saria', 'zigorra', 'argazkia'].entries()) {
    if (i) await p.locator('.cer-mandos .boton').last().click();
    await p.waitForTimeout(esperas[i]);
    await mirar(p, `zeremonia ${n}`);
    if (n === 'urrea') { await p.waitForTimeout(3600); await mirar(p, 'zeremonia txapelduna'); await mirar(tv, 'tele txapelduna'); }
  }
  await p.getByRole('button', { name: 'Itzali sugarra' }).click();
  await p.locator('.ceremonia').waitFor({ state: 'detached' });
  await logros(); await pestana('Sailkapena'); await mirar(p, 'sailkapena amaituta');
  await tv.waitForTimeout(1500); await mirar(tv, 'tele amaituta');

  // Cambio de idioma desde el móvil, y la tele lo recibe por su enlace.
  await pestana('Gehiago'); await p.getByRole('tab', { name: 'Castellano' }).click();
  await p.locator('.pestanas').getByRole('tab', { name: 'Ranking' }).waitFor();
  comprobar('cambia a castellano desde «Gehiago» sin perder quién eres', await p.evaluate(() => document.documentElement.lang === 'es' && document.title === 'Olimpiadas Basapaga' && localStorage.getItem('basapaga:yo') === 'a1'));
  await p.locator('.pestanas').getByRole('tab', { name: 'Partidos' }).click();
  await p.getByRole('heading', { name: 'Ajedrez' }).waitFor();
  comprobar('las pruebas guardadas en euskera se ven en castellano', true);
  await p.locator('.pestanas').getByRole('tab', { name: 'Más' }).click(); await p.getByRole('tab', { name: 'Euskara' }).click();
  await p.locator('.pestanas').getByRole('tab', { name: 'Sailkapena' }).waitFor();
  comprobar('y vuelve a euskera', true);
  salida = 0;
} catch (e) {
  console.error('\nSe ha cortado:', e.message ?? e);
  for (const c of nav.contexts()) for (const [i, p] of c.pages().entries()) await foto(p, `eu-error-${nav.contexts().indexOf(c)}-${i}`).catch(() => {});
}
const { writeFileSync } = await import('node:fs');
writeFileSync('capturas/euskara.txt', textos.join('\n'));
if (errores.length) salida = 1;
const ok = resumen();
await nav.close();
process.exit(ok && !salida ? 0 : 1);
