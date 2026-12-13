// Recorre las olimpiadas enteras, de la primera configuración a la ceremonia.
import { abrirNavegador, cara, comprobar, errores, foto, limpiarSimulador, movil, resumen, tele, WEB } from './comun.mjs';

const hasta = process.argv[2] ? Number(process.argv[2]) : 99;
const paso = (n, t) => { if (n > hasta) return false; console.log(`\n${n}. ${t}`); return true; };
const ATLETAS = [
  ['Leo', 'El Patrón', 'Campeón', ['#f0c8a0', '#3a2a1c', '#0a6fd6']],
  ['Vera', 'La Calculadora', 'Campeona', ['#f3d3b4', '#7a3b12', '#f2a100']],
  ['Hugo', 'Dedos Rápidos', 'Campeón', ['#e3b48a', '#1b1b1b', '#26262b']],
  ['Alma', 'Doña Remontada', 'Campeona', ['#f6dcc4', '#c9962b', '#c8142c']],
];
const nav = await abrirNavegador();
let salida = 1;
try {
  await limpiarSimulador();

  paso(1, 'Primera vez: el admin crea las olimpiadas y los atletas');
  const leo = await movil(nav, 'leo');
  await leo.goto(WEB);
  await leo.getByText('Se entra con invitación').waitFor();
  await foto(leo, '01-puerta');
  await leo.getByRole('button', { name: 'Soy de la organización' }).click();
  await leo.getByRole('button', { name: 'Crear las olimpiadas' }).click();
  await leo.getByText('Presenta a los atletas').waitFor();
  const codigo = new URL(leo.url()).hash.slice(1);
  comprobar('la dirección lleva el código secreto', /^[a-z0-9]{16}$/.test(codigo), codigo);

  const vera = await movil(nav, 'vera');
  await vera.goto(`${WEB}#${codigo}`);
  await vera.getByText('El estadio está en obras').waitFor();
  comprobar('mientras tanto, el resto ve que está en obras', true);

  for (const [i, [nombre, apodo, trato, colores]] of ATLETAS.entries()) {
    await leo.getByRole('button', { name: 'Sin atleta' }).first().click();
    const hoja = leo.getByRole('dialog');
    await hoja.getByLabel('Nombre').fill(nombre);
    await hoja.getByLabel('Apodo de guerra').fill(apodo);
    await hoja.getByRole('tab', { name: trato, exact: true }).click();
    await hoja.locator('input[type=file]').setInputFiles({ name: 'cara.jpg', mimeType: 'image/jpeg', buffer: await cara(...colores) });
    await hoja.getByText('Usar esta foto').waitFor();
    if (i === 0) { await leo.waitForTimeout(500); await foto(leo, '02-recorte'); }
    await hoja.getByText('Usar esta foto').click();
    if (i === 0) { await leo.waitForTimeout(300); await foto(leo, '03-ficha'); }
    await hoja.getByRole('button', { name: 'Guardar atleta' }).click();
    await hoja.waitFor({ state: 'detached' });
  }
  await foto(leo, '04-presentacion');
  await leo.getByRole('button', { name: 'Que empiecen los juegos' }).click();

  paso(2, 'Intro y elección de atleta');
  await Promise.all([leo, vera].map((p) => p.locator('.intro').waitFor()));
  comprobar('al inaugurar, la intro salta sola en el resto de móviles', true);
  await leo.waitForTimeout(2900);
  await foto(leo, '05-intro-logo');
  await leo.waitForTimeout(1350);
  await foto(leo, '06-intro-atleta');
  await vera.getByRole('button', { name: 'Saltar' }).click();
  await vera.getByText('¿Quién eres?').waitFor({ timeout: 2500 });
  comprobar('la intro se puede saltar', true);
  const t0 = Date.now();
  await leo.locator('.intro').waitFor({ state: 'detached', timeout: 15000 });
  comprobar('la intro dura unos 10 segundos', Date.now() - t0 + 4250 < 12500, `${Date.now() - t0 + 4250} ms`);
  await leo.getByText('¿Quién eres?').waitFor();
  await leo.waitForTimeout(700);
  await foto(leo, '07-quien-eres');
  await leo.getByRole('button', { name: /Leo/ }).click();
  await leo.getByRole('tab', { name: 'Ranking' }).waitFor();
  await vera.getByRole('button', { name: /Vera/ }).click();
  await vera.getByRole('tab', { name: 'Ranking' }).waitFor();
  await vera.reload();
  await vera.getByRole('tab', { name: 'Ranking' }).waitFor();
  comprobar('al volver a abrir no repite la intro ni pregunta quién eres', !(await vera.locator('.intro').count()) && !(await vera.getByText('¿Quién eres?').count()));
  await vera.waitForTimeout(700);
  await foto(vera, '08-ranking-vacio');

  const tv = await tele(nav);
  await tv.goto(`${WEB}tv/#${codigo}`);
  await tv.getByText('Faltan para Reyes').waitFor();
  await tv.waitForTimeout(800);
  await foto(tv, '09-tele-ranking');

  const pestana = (p, n) => p.locator('.pestanas').getByRole('tab', { name: n }).click();
  const gestion = async () => { await pestana(leo, 'Más'); await leo.getByRole('button', { name: /Gestión/ }).click(); await leo.getByText('El despacho del comité').waitFor(); await leo.waitForTimeout(600); };

  paso(3, 'El no admin no ve ni puede tocar la configuración');
  await pestana(vera, 'Más');
  await vera.waitForTimeout(700);
  await foto(vera, '10-mas-sin-admin');
  comprobar('no ve el botón de gestión', !(await vera.getByRole('button', { name: /Gestión/ }).count()));
  const rechazo = await vera.evaluate(async () => {
    const mod = await import('/olimpiadas-basapaga/pruebas/completo/puente.ts');
    const { db } = mod;
    const sala = localStorage.getItem('basapaga:codigo');
    const pr = await mod.getDocs(mod.collection(db, 'salas', sala, 'pruebas'));
    const intentos = [
      () => mod.updateDoc(mod.doc(db, 'salas', sala), { fase: 'fin' }),
      () => mod.updateDoc(pr.docs[0].ref, { nombre: 'Trampa' }),
      () => mod.updateDoc(pr.docs[0].ref, { comodines: ['a2'] }),
      () => mod.deleteDoc(pr.docs[0].ref),
      () => mod.setDoc(mod.doc(db, 'salas', sala, 'atletas', 'a1'), { nombre: 'Hackeado' }),
      () => mod.getDocs(mod.collection(db, 'salas')),
    ];
    const r = [];
    for (const f of intentos) { try { await f(); r.push('permitido'); } catch (e) { r.push(e.code); } }
    return r;
  });
  comprobar('la base de datos rechaza sus 6 intentos de tocar la configuración', rechazo.every((x) => x === 'permission-denied'), rechazo.join());
  errores.length = 0; // los rechazos anteriores se avisan por consola y son justo lo que buscábamos
  if (hasta < 4) throw 'fin';

  paso(4, 'Crear pruebas nuevas, del catálogo y desde cero');
  await gestion();
  await foto(leo, '11-gestion');
  await leo.getByRole('button', { name: 'Añadir prueba' }).click();
  await leo.getByRole('dialog').waitFor();
  await leo.waitForTimeout(600);
  await foto(leo, '12-catalogo');
  await leo.getByRole('button', { name: /Futbolín/ }).click();
  await leo.waitForTimeout(250);
  await foto(leo, '13-form-prueba');
  await leo.getByRole('dialog').getByRole('button', { name: 'Añadir prueba' }).click();
  await leo.getByRole('dialog').waitFor({ state: 'detached' });
  await pestana(vera, 'Partidos');
  await vera.getByText('Futbolín').waitFor();
  comprobar('la prueba nueva aparece sola en el otro móvil', true);

  paso(5, 'Exención y comodín x2');
  await leo.getByRole('button', { name: /Exentos y comodines/ }).click();
  await leo.getByText('Cada prueba que alguien se salta').waitFor();
  await leo.waitForTimeout(600);
  const interruptor = (n, p) => leo.getByRole('switch', { name: `${n} exento en ${p}`, exact: true }).or(leo.getByRole('switch', { name: `${n} exenta en ${p}`, exact: true }));
  const comodin = (n, p) => leo.getByRole('button', { name: `Comodín de ${n} en ${p}`, exact: true });
  comprobar('sin exención no hay comodín que poner', !(await comodin('Alma', 'Ping pong').count()));
  await interruptor('Alma', 'Ajedrez').click();
  await comodin('Alma', 'Ping pong').waitFor();
  comprobar('no se puede poner el x2 en la prueba de la que está exenta', !(await comodin('Alma', 'Ajedrez').count()));
  await comodin('Alma', 'Ping pong').click();
  await leo.getByText('Lleva ×2').waitFor();
  comprobar('gastado el comodín, no puede poner otro', !(await comodin('Alma', 'FIFA').count()));
  await leo.locator('section').filter({ hasText: 'Alma' }).scrollIntoViewIfNeeded();
  await leo.waitForTimeout(400);
  await foto(leo, '14-exenciones');
  await vera.getByText('Alma: exenta').waitFor();
  await vera.locator('.x2', { hasText: 'Alma' }).waitFor();
  comprobar('el calendario enseña a la exenta y el x2', true);
  await vera.waitForTimeout(500);
  await foto(vera, '15-calendario');
  comprobar('ajedrez se queda en 3 partidos', (await vera.locator('section.carta').filter({ hasText: 'Ajedrez' }).locator('.partido').count()) === 3);

  paso(6, 'Resultados desde dos móviles a la vez, con la tele mirando');
  const prueba = (p, n) => p.locator('section.carta').filter({ has: p.getByRole('heading', { name: n, exact: true }) });
  const apuntar = async (p, juego, a, b, ga, gb, cerrar = true) => {
    const fila = prueba(p, juego).locator('.partido').filter({ hasText: a }).filter({ hasText: b });
    await fila.click();
    const h = p.getByRole('dialog');
    await h.waitFor();
    if (ga === null) await h.getByRole('radio', { name: gb ? `Gana ${gb}` : 'Tablas' }).click();
    else {
      await h.getByLabel(new RegExp(`^(Goles|Sets|Puntos) de ${a}$`)).fill(`${ga}`);
      await h.getByLabel(new RegExp(`^(Goles|Sets|Puntos) de ${b}$`)).fill(`${gb}`);
    }
    await h.getByRole('button', { name: /^(Gana|Guardar) ?(empate|tablas|[A-Z]\w+)$/ }).last().click();
    await h.getByRole('button', { name: 'Que conste en acta' }).waitFor();
    if (cerrar) { await h.getByRole('button', { name: 'Que conste en acta' }).click(); await h.waitFor({ state: 'detached' }); await logros(p); }
  };
  const logros = async (p) => { await p.waitForTimeout(250); while (await p.locator('.pop-logro').count()) { await p.locator('.pop-logro').first().click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(350); } };

  await pestana(leo, 'Partidos');
  await leo.waitForTimeout(500);
  await prueba(vera, 'FIFA').locator('.partido').filter({ hasText: 'Leo' }).filter({ hasText: 'Vera' }).click();
  await vera.getByRole('dialog').waitFor();
  for (let i = 0; i < 3; i++) await vera.getByRole('button', { name: 'Sumar uno a Vera' }).click();
  await vera.waitForTimeout(450);
  await foto(vera, '16-hoja-resultado');
  const t1 = Date.now();
  await vera.getByRole('dialog').getByRole('button', { name: 'Gana Vera' }).click();
  await leo.locator('.aviso').waitFor();
  const t2 = Date.now();
  await tv.locator('.rotulo').waitFor();
  comprobar('llega al otro móvil sin recargar', true);
  console.log(`     (en ${t2 - t1} ms)`);
  comprobar('la tele interrumpe la rotación con el rótulo', true);
  await foto(leo, '17-aviso-otro-movil');
  await vera.waitForTimeout(500);
  await foto(vera, '18-cronica');
  await tv.waitForTimeout(1900);
  await foto(tv, '20-tele-rotulo');
  comprobar('el marcador se ve en el calendario del otro', (await prueba(leo, 'FIFA').locator('.marcador').first().innerText()).includes('0-3'));
  await vera.getByRole('button', { name: 'Que conste en acta' }).click();
  await vera.locator('.pop-logro').waitFor();
  await vera.waitForTimeout(700);
  await foto(vera, '19-logro');
  // A partir de aquí, cierra los logros según saltan, como haría cualquiera.
  const cerrarLogros = (p) => p.addLocatorHandler(p.locator('.pop-logro'), async (l) => { await l.first().click({ position: { x: 20, y: 20 }, force: true, timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200); }, { noWaitAfter: true });
  await cerrarLogros(vera); await cerrarLogros(leo);
  await logros(vera); await logros(leo);

  // Los dos a la vez, partidos distintos.
  await Promise.all([apuntar(leo, 'FIFA', 'Leo', 'Hugo', 2, 1), apuntar(vera, 'FIFA', 'Vera', 'Alma', 1, 1)]);
  await Promise.all([leo, vera].map((p) => p.waitForFunction(() => [...document.querySelectorAll('[data-capa=activa] section.carta')].find((s) => s.textContent.includes('FIFA'))?.querySelectorAll('.marcador').length === 3)));
  comprobar('dos resultados simultáneos llegan a los dos', true);

  // Los dos apuntan el mismo partido a la vez: solo puede entrar uno.
  const abrirMismo = async (p, g) => {
    await prueba(p, 'FIFA').locator('.partido').filter({ hasText: 'Leo' }).filter({ hasText: 'Alma' }).click();
    await p.getByRole('dialog').getByLabel('Goles de Leo').fill(`${g}`);
  };
  await abrirMismo(leo, 4); await abrirMismo(vera, 2);
  await Promise.all([leo, vera].map((p) => p.getByRole('dialog').getByRole('button', { name: 'Gana Leo' }).click()));
  await leo.waitForTimeout(1200);
  const acta = async (p) => p.getByRole('button', { name: 'Que conste en acta' }).count();
  comprobar('si dos apuntan el mismo partido, entra uno y al otro se le avisa', (await acta(leo)) + (await acta(vera)) === 1);
  errores.length = 0;
  for (const p of [leo, vera]) { if (await p.getByRole('dialog').count()) await p.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).click(); await p.getByRole('dialog').waitFor({ state: 'detached' }); await logros(p); }

  // Corregir y borrar
  await prueba(vera, 'FIFA').locator('.partido').filter({ hasText: 'Leo' }).filter({ hasText: 'Hugo' }).click();
  await vera.getByRole('dialog').getByLabel('Goles de Hugo').fill('2');
  await vera.getByRole('dialog').getByRole('button', { name: 'Guardar empate' }).click();
  await leo.getByText('EL VAR CORRIGE').waitFor();
  comprobar('una corrección también se anuncia', true);
  await vera.getByRole('button', { name: 'Que conste en acta' }).click();
  await vera.getByRole('dialog').waitFor({ state: 'detached' });
  await logros(vera); await logros(leo);

  paso(7, 'El comodín se bloquea después de jugar');
  await apuntar(leo, 'Ping pong', 'Hugo', 'Alma', 1, 3);
  await gestion();
  await leo.getByRole('button', { name: /Exentos y comodines/ }).click();
  await comodin('Alma', 'Ping pong').waitFor();
  comprobar('el x2 de Alma en ping pong ya no se puede mover', await comodin('Alma', 'Ping pong').isDisabled());
  await interruptor('Vera', 'Monopoly').click();
  await comodin('Vera', 'FIFA').waitFor();
  comprobar('Vera no puede poner su x2 en FIFA, donde ya jugó', await comodin('Vera', 'FIFA').isDisabled());
  comprobar('pero sí en ping pong, donde no ha jugado', await comodin('Vera', 'Ping pong').isEnabled());
  await leo.locator('section').filter({ hasText: 'Vera' }).first().scrollIntoViewIfNeeded();
  await leo.waitForTimeout(500);
  await foto(leo, '21-comodin-bloqueado');
  const saltado = await leo.evaluate(async () => {
    const { alternarComodin } = await import('/olimpiadas-basapaga/src/datos/acciones.ts');
    const mod = await import('/olimpiadas-basapaga/pruebas/completo/puente.ts');
    const { db } = mod;
    const sala = localStorage.getItem('basapaga:codigo');
    const ps = (await mod.getDocs(mod.collection(db, 'salas', sala, 'pruebas'))).docs.map((d) => ({ ...d.data(), id: d.id, desempate: null, cerradaEn: null }));
    // Datos "viejos" sin resultados, como si el móvil no se hubiera enterado aún del partido.
    const viejos = { sala: { fase: 'juego', cierre: null }, atletas: [{ id: 'a2', nombre: 'Vera' }], pruebas: ps, resultados: [] };
    try { await alternarComodin(sala, viejos, ps.find((p) => p.nombre === 'FIFA'), 'a2'); return 'colado'; } catch (e) { return e.message; }
  });
  comprobar('ni siquiera con datos atrasados en el móvil', /bloqueado/.test(saltado), saltado);
  await comodin('Vera', 'Ping pong').click();
  await leo.waitForTimeout(400);

  paso(8, 'Se completan pruebas y el ranking se mueve');
  await pestana(leo, 'Partidos'); await leo.waitForTimeout(400);
  await apuntar(leo, 'FIFA', 'Hugo', 'Vera', 0, 2);
  await apuntar(leo, 'FIFA', 'Hugo', 'Alma', 2, 5);
  await pestana(vera, 'Ranking');
  await vera.waitForTimeout(2200);
  await logros(vera);
  await foto(vera, '22-ranking');
  comprobar('FIFA se cierra sola y reparte 24-25 puntos', (await vera.locator('.puesto-fila .total').allInnerTexts()).reduce((s, x) => s + Number(x.replace(',', '.')), 0) === 25);
  await apuntar(leo, 'Ping pong', 'Alma', 'Leo', 3, 0);
  await apuntar(leo, 'Ping pong', 'Alma', 'Vera', 3, 2);
  await apuntar(leo, 'Ping pong', 'Vera', 'Leo', 3, 1);
  await apuntar(leo, 'Ping pong', 'Vera', 'Hugo', 3, 0);
  await apuntar(leo, 'Ping pong', 'Leo', 'Hugo', 3, 2);
  await apuntar(leo, 'Ajedrez', 'Leo', 'Hugo', null, null);
  await apuntar(leo, 'Ajedrez', 'Leo', 'Vera', null, 'Vera');
  await vera.waitForTimeout(1500); await logros(vera);
  comprobar('el x2 suma 10 extra a Alma por el oro de ping pong', (await vera.locator('.puesto-fila').filter({ hasText: 'Alma' }).innerText()).includes('+10'));
  await foto(vera, '23-ranking-x2');
  await vera.getByRole('button', { name: 'De dónde sale cada punto' }).click();
  await vera.waitForTimeout(700);
  await foto(vera, '24-desglose');
  await vera.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await vera.getByRole('dialog').waitFor({ state: 'detached' });
  await vera.getByRole('tab', { name: 'Medallero' }).click();
  await vera.waitForTimeout(600);
  await foto(vera, '25-medallero');
  await vera.getByRole('tab', { name: 'En directo' }).click();
  await vera.waitForTimeout(900);
  await foto(vera, '26-en-directo');
  await vera.getByRole('tab', { name: 'Oficial' }).click();

  // Partida conjunta
  await prueba(leo, 'Rummikub').getByRole('button', { name: /Apuntar/ }).click();
  const hr = leo.getByRole('dialog');
  for (const n of ['Hugo', 'Leo', 'Alma']) await hr.getByRole('checkbox', { name: new RegExp(n) }).click();
  await leo.waitForTimeout(600);
  await foto(leo, '27-conjunta');
  await hr.getByRole('button', { name: 'Guardar clasificación' }).click();
  await hr.getByRole('button', { name: 'Que conste en acta' }).click();
  await hr.waitFor({ state: 'detached' });
  await logros(leo);
  await tv.locator('.rotulo .orden').waitFor({ timeout: 90000 });
  await tv.waitForTimeout(2200);
  await foto(tv, '28-tele-conjunta');

  paso(9, 'Resto de pantallas');
  await logros(vera);
  await vera.evaluate(() => document.querySelector('[data-capa=activa] .desliza').scrollTo(0, 0));
  await vera.locator('.puesto-fila').filter({ hasText: 'Alma' }).click();
  await vera.waitForTimeout(130);
  await foto(vera, '29-foto-volando');
  await vera.waitForTimeout(900);
  await foto(vera, '30-perfil');
  await vera.locator('[data-capa=activa] .desliza').evaluate((e) => e.scrollTo(0, 420));
  await vera.waitForTimeout(500);
  await foto(vera, '31-perfil-abajo');
  await vera.goBack();
  await vera.waitForTimeout(900);
  comprobar('el botón atrás del móvil vuelve al ranking', await vera.locator('.puesto-fila').first().isVisible());
  await pestana(vera, 'Atletas'); await vera.waitForTimeout(800); await foto(vera, '32-atletas');
  await vera.getByRole('tab', { name: 'Logros' }).click(); await vera.waitForTimeout(900); await foto(vera, '33-logros');
  await pestana(vera, 'Datos'); await vera.waitForTimeout(1500); await foto(vera, '34-datos');
  await vera.locator('.desliza').evaluate((e) => e.scrollTo(0, 520)); await vera.waitForTimeout(400); await foto(vera, '35-datos-2');
  await vera.locator('.desliza').evaluate((e) => e.scrollTo(0, 1250)); await vera.waitForTimeout(400); await foto(vera, '36-datos-3');
  await pestana(vera, 'Partidos'); await vera.getByRole('tab', { name: 'Historial' }).click(); await vera.waitForTimeout(800); await foto(vera, '37-historial');
  await vera.getByRole('tab', { name: 'Calendario' }).click(); await vera.waitForTimeout(400);
  await vera.getByRole('heading', { name: 'Ping pong' }).click(); await vera.waitForTimeout(800); await foto(vera, '38-prueba');
  await pestana(vera, 'Más'); await vera.waitForTimeout(500);
  await vera.getByRole('button', { name: 'Reglamento' }).click(); await vera.waitForTimeout(700); await foto(vera, '39-reglamento');
  for (const [n, t] of [['ranking', 'Ranking'], ['medallero', 'Medallero'], ['ultimos', 'Últimos resultados'], ['proximos', 'Próximos partidos']]) {
    for (let i = 0; i < 5 && !(await tv.locator('.tv-panel h1').last().innerText()).startsWith(t); i++) { await tv.keyboard.press('ArrowRight'); await tv.waitForTimeout(900); }
    await tv.locator('.rotulo').waitFor({ state: 'detached', timeout: 60000 });
    await foto(tv, `40-tele-${n}`);
  }

  paso(10, 'Premio y castigo: propuestas secretas');
  const hugo = await movil(nav, 'hugo', { intro: '1', yo: 'a3' });
  const alma = await movil(nav, 'alma', { intro: '1', yo: 'a4' });
  await Promise.all([hugo, alma].map((p) => p.goto(`${WEB}#${codigo}`)));
  await cerrarLogros(hugo); await cerrarLogros(alma);
  const todos = [['Leo', leo], ['Vera', vera], ['Hugo', hugo], ['Alma', alma]];
  const IDEAS = { Leo: ['Desayuno en la cama un domingo', 'Cantar un villancico en el balcón'], Vera: ['Elegir película todo enero', 'Fregar los platos de Nochevieja'], Hugo: ['Un mes de mando a distancia', 'Pasear al perro con gorro de reno'], Alma: ['Masaje de pies con crema cara', 'Limpiar el horno por dentro'] };
  const irVotar = async (p) => { await logros(p); await pestana(p, 'Más'); await p.waitForTimeout(400); await p.getByRole('button', { name: /Premio y castigo/ }).click(); await p.getByRole('heading', { name: 'Premio y castigo' }).last().waitFor(); await p.waitForTimeout(500); };
  for (const [n, p] of todos) {
    await irVotar(p);
    for (const idea of IDEAS[n]) {
      await p.getByRole('button', { name: 'Proponer', exact: true }).first().click();
      await p.getByRole('dialog').locator('textarea').fill(idea);
      await p.getByRole('button', { name: 'Guardar en secreto' }).click();
      await p.getByRole('dialog').waitFor({ state: 'detached' });
    }
  }
  await vera.getByText('Han propuesto 4 de 4').first().waitFor();
  await foto(vera, '41-propuestas');
  comprobar('antes de votar solo ves la tuya', !(await vera.getByText(IDEAS.Leo[0]).count()));

  paso(11, 'Fecha límite: aviso desde el 3 y cierre al llegar el 6');
  const viajar = async (p, h) => { await p.evaluate((x) => localStorage.setItem('basapaga:hora', x), h); await p.reload(); await p.locator('.pestanas').waitFor(); await p.waitForTimeout(900); await logros(p); };
  await viajar(vera, '2027-01-04T12:00:00+01:00');
  comprobar('el 4 de enero avisa de los partidos que faltan', await vera.getByText(/Quedan \d+ partidos sin jugar/).isVisible());
  await foto(vera, '42-aviso-plazo');
  await viajar(leo, '2027-01-07T00:00:30+01:00');
  await gestion();
  await foto(leo, '43-fin-plazo');
  await leo.getByRole('button', { name: 'Cerrar lo que falta' }).click();
  await leo.getByRole('alertdialog').waitFor();
  await leo.waitForTimeout(400);
  await foto(leo, '44-confirmar-cierre');
  await leo.getByRole('alertdialog').getByRole('button', { name: 'Cerrar' }).click();
  await vera.getByText('Las olimpiadas están cerradas').waitFor();
  await pestana(vera, 'Partidos'); await vera.getByRole('tab', { name: 'Historial' }).click(); await vera.waitForTimeout(900);
  comprobar('el historial enseña la incomparecencia', (await vera.getByText('INCOMPARECENCIA').count()) >= 1);
  comprobar('y las pruebas anuladas', (await vera.getByText('PRUEBA ANULADA').count()) >= 2);
  await foto(vera, '45-historial-cierre');
  salida = { leo, vera, hugo, alma, tv, codigo, todos, gestion, logros, pestana, prueba, apuntar, IDEAS };

  paso(12, 'Empate final y prueba de desempate');
  await vera.getByRole('tab', { name: 'Calendario' }).click();
  await pestana(vera, 'Ranking'); await vera.waitForTimeout(1500);
  const puntosAhora = await vera.locator('.puesto-fila').evaluateAll((f) => f.map((x) => [x.querySelector('.nombre').textContent, x.querySelector('.total').textContent]));
  console.log('     puntos:', JSON.stringify(puntosAhora));
  // Fuerza un empate real: se reparten resultados espejo en una sala limpia de resultados.
  await leo.evaluate(() => localStorage.removeItem('basapaga:hora')); await leo.reload(); await leo.locator('.pestanas').waitFor();
  await gestion();
  await leo.getByRole('button', { name: 'Borrar resultados' }).click();
  await leo.getByRole('alertdialog').getByRole('button', { name: 'Borrar resultados' }).click();
  await leo.getByText('Marcadores a cero').waitFor();
  for (const n of ['Ajedrez', 'Monopoly', 'Ping pong', 'Futbolín']) {
    await leo.locator('section .opcion').filter({ hasText: n }).first().click();
    if (n === 'Ajedrez' || n === 'Monopoly') {
      await leo.getByRole('dialog').getByRole('button', { name: 'Borrar prueba' }).click();
      await leo.getByRole('alertdialog').getByRole('button', { name: 'Borrar prueba' }).click();
      await leo.waitForTimeout(700);
      comprobar(`no deja borrar ${n} con su comodín ya puesto`, await leo.getByText(/ya ha puesto en otra prueba el comodín/).last().isVisible());
      await leo.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).click();
    } else {
      await leo.getByRole('dialog').getByRole('button', { name: 'Borrar prueba' }).click();
      await leo.getByRole('alertdialog').getByRole('button', { name: 'Borrar prueba' }).click();
    }
    await leo.getByRole('dialog').waitFor({ state: 'detached' });
  }
  for (const n of ['Ajedrez', 'Monopoly']) { // al irse ping pong, vuelve el comodín y ya se pueden borrar
    await leo.locator('section .opcion').filter({ hasText: n }).first().click();
    await leo.getByRole('dialog').getByRole('button', { name: 'Borrar prueba' }).click();
    await leo.getByRole('alertdialog').getByRole('button', { name: 'Borrar prueba' }).click();
    await leo.getByRole('dialog').waitFor({ state: 'detached' });
  }
  await pestana(leo, 'Partidos'); await leo.waitForTimeout(500);
  // FIFA: Leo > Vera > Hugo > Alma. Rummikub: Vera > Leo > Hugo > Alma. Empatan Leo y Vera a 17.
  await apuntar(leo, 'FIFA', 'Leo', 'Vera', 1, 0); await apuntar(leo, 'FIFA', 'Leo', 'Hugo', 2, 0); await apuntar(leo, 'FIFA', 'Leo', 'Alma', 3, 0);
  await apuntar(leo, 'FIFA', 'Vera', 'Hugo', 2, 0); await apuntar(leo, 'FIFA', 'Vera', 'Alma', 2, 0); await apuntar(leo, 'FIFA', 'Hugo', 'Alma', 2, 0);
  await prueba(leo, 'Rummikub').getByRole('button', { name: /Apuntar/ }).click();
  for (const n of ['Vera', 'Leo', 'Hugo']) await leo.getByRole('dialog').getByRole('checkbox', { name: new RegExp(n) }).click();
  await leo.getByRole('button', { name: 'Guardar clasificación' }).click();
  await leo.getByRole('button', { name: 'Que conste en acta' }).click();
  await leo.getByRole('dialog').waitFor({ state: 'detached' });
  await logros(leo);
  await gestion();
  comprobar('la app detecta el empate entre Leo y Vera', await leo.getByText('Empate entre Leo y Vera').isVisible());
  comprobar('y no deja lanzar la ceremonia', !(await leo.getByRole('button', { name: 'Lanzar la ceremonia' }).count()));
  await foto(leo, '46-empate');
  await leo.getByRole('button', { name: 'Crear desempate' }).click();
  await leo.waitForTimeout(600);
  await leo.getByRole('dialog').getByRole('button', { name: /Pulso/ }).click();
  await leo.getByRole('dialog').getByRole('button', { name: 'Crear desempate' }).click();
  await leo.getByRole('dialog').waitFor({ state: 'detached' });
  await leo.getByText('Desempate en juego').waitFor();
  await pestana(leo, 'Partidos'); await leo.waitForTimeout(600);
  await foto(leo, '47-desempate');
  await apuntar(leo, 'Pulso', 'Leo', 'Vera', null, 'Vera');
  await pestana(vera, 'Ranking'); await vera.waitForTimeout(1500); await logros(vera);
  const orden = await vera.locator('.puesto-fila .nombre').allInnerTexts();
  comprobar('el desempate pone a Vera por delante sin darle puntos', orden.join() === 'Vera,Leo,Hugo,Alma', orden.join());

  paso(13, 'Votación secreta');
  // Al borrar resultados también se fueron las propuestas: se vuelven a enviar.
  for (const [n, p] of todos) {
    await irVotar(p);
    for (const idea of IDEAS[n]) {
      await p.getByRole('button', { name: 'Proponer', exact: true }).first().click();
      await p.getByRole('dialog').locator('textarea').fill(idea);
      await p.getByRole('button', { name: 'Guardar en secreto' }).click();
      await p.getByRole('dialog').waitFor({ state: 'detached' });
    }
  }
  await gestion();
  await leo.getByRole('button', { name: 'Abrir votación', exact: true }).click();
  await vera.getByText(IDEAS.Leo[0]).waitFor();
  comprobar('al abrir la votación salen todas sin firma', true);
  await irVotar(leo);
  const votar = async (p, idea) => { await p.getByRole('radio', { name: new RegExp(idea.slice(0, 20)) }).click(); await p.waitForTimeout(500); };
  comprobar('tu propia propuesta no se puede votar', await vera.getByRole('radio', { name: /Elegir película/ }).isDisabled());
  // Premio: gana el de Hugo con 2 votos. Castigo: empate a 2 entre el de Leo y el de Vera.
  await votar(leo, IDEAS.Hugo[0]); await votar(vera, IDEAS.Hugo[0]); await votar(hugo, IDEAS.Leo[0]); await votar(alma, IDEAS.Vera[0]);
  await votar(leo, IDEAS.Vera[1]); await votar(vera, IDEAS.Leo[1]); await votar(hugo, IDEAS.Leo[1]); await votar(alma, IDEAS.Vera[1]);
  await vera.getByText('Han votado 4 de 4').first().waitFor();
  await foto(vera, '48-votacion');
  const espia = await vera.evaluate(async () => {
    const mod = await import('/olimpiadas-basapaga/pruebas/completo/puente.ts');
    const { db } = mod;
    const sala = localStorage.getItem('basapaga:codigo');
    const r = [];
    for (const c of ['votos', 'autorias']) { try { await mod.getDocs(mod.collection(db, 'salas', sala, c)); r.push('leído'); } catch (e) { r.push(e.code); } }
    return r.join();
  });
  comprobar('nadie puede espiar los votos ni los autores', espia === 'permission-denied,permission-denied', espia);
  errores.length = 0;

  paso(14, 'Ceremonia de clausura en todos los dispositivos');
  await gestion();
  await foto(leo, '49-lista');
  await leo.getByRole('button', { name: 'Lanzar la ceremonia' }).click();
  await leo.getByRole('button', { name: 'Que empiece' }).click();
  await Promise.all([vera, tv].map((p) => p.locator('.ceremonia').waitFor()));
  comprobar('sale a la vez en móviles y en la tele', true);
  comprobar('solo el admin tiene los mandos', (await leo.locator('.cer-mandos').count()) === 1 && (await vera.locator('.cer-mandos').count()) === 0);
  await tv.waitForTimeout(3200); await foto(tv, '50-cer-apertura'); await foto(leo, '50b-cer-apertura-movil');
  const seguir = async (espera, n) => { await leo.locator('.cer-mandos .boton.oro').click(); await tv.waitForTimeout(espera); await foto(tv, n); };
  await seguir(3300, '51-cer-bronce');
  comprobar('el bronce es para Hugo', await tv.getByRole('heading', { name: '¡Hugo!' }).isVisible());
  await seguir(3600, '52-cer-plata');
  comprobar('la plata es para Leo', await tv.getByRole('heading', { name: '¡Leo!' }).isVisible());
  await seguir(1500, '53-cer-redoble');
  await tv.waitForTimeout(3600); await foto(tv, '54-cer-oro'); await foto(vera, '54b-cer-oro-movil');
  comprobar('el oro es para Vera, campeona', await tv.getByText('Campeona de las Olimpiadas Basapaga').isVisible());
  await seguir(5200, '55-cer-premio'); await foto(vera, '55b-cer-premio-movil');
  comprobar('el premio es el más votado', await tv.getByText(IDEAS.Hugo[0]).isVisible());
  await seguir(2600, '56-cer-ruleta');
  comprobar('el castigo empatado va a sorteo', await tv.getByText('decide el azar').isVisible());
  await tv.waitForTimeout(7500); await foto(tv, '57-cer-castigo');
  const castigos = await Promise.all([tv, vera, leo].map((p) => p.locator('.veredicto').innerText()));
  comprobar('sale el mismo castigo en todas las pantallas', new Set(castigos).size === 1 && [IDEAS.Leo[1], IDEAS.Vera[1]].includes(castigos[0]), castigos.join(' | '));
  await seguir(2500, '58-cer-final'); await foto(vera, '58b-cer-final-movil');
  await leo.getByRole('button', { name: 'Apagar la llama' }).click();
  await vera.locator('.ceremonia').waitFor({ state: 'detached' });
  await pestana(vera, 'Ranking'); await vera.waitForTimeout(900); await foto(vera, '59-fin');
  await tv.waitForTimeout(1200); await foto(tv, '60-tele-fin');
  salida = 0;
} catch (e) {
  if (e !== 'fin') { console.error('\n✘ Se paró aquí:', e); for (const [i, c] of nav.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `capturas/error-${i}.png` }).catch(() => {}); } else salida = 0;
} finally {
  const ok = resumen();
  await nav.close();
  process.exit(salida === 0 && ok ? 0 : 1);
}
