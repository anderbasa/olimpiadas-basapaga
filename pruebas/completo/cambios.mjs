// El móvil recuerda quién eres, y lo que se apunta se puede modificar, deshacer o borrar.
import { abrirNavegador, comprobar, desbordes, errores, foto, limpiarSimulador, movil, resumen, WEB } from './comun.mjs';

const nav = await abrirNavegador();
let salida = 1;
try {
  await limpiarSimulador();
  const leo = await movil(nav, 'leo');
  await leo.goto(WEB);
  await leo.getByRole('button', { name: 'Soy de la organización' }).click();
  await leo.getByRole('button', { name: 'Crear las olimpiadas' }).click();
  await leo.getByText('Presenta a los atletas').waitFor();
  const codigo = new URL(leo.url()).hash.slice(1);
  await leo.evaluate(async () => {
    const ac = await import('/olimpiadas-basapaga/src/datos/acciones.ts');
    const sala = localStorage.getItem('basapaga:codigo');
    for (const [i, [nombre, color]] of [['Leo', 'azul'], ['Vera', 'amarillo'], ['Hugo', 'negro'], ['Alma', 'rojo']].entries()) await ac.guardarAtleta(sala, { id: `a${i + 1}`, nombre, apodo: `El ${i + 1}`, color, trato: 'n' });
    await ac.inaugurar(sala);
  });
  const dentro = (p) => p.locator('.pestanas').waitFor();
  const limpia = async (p) => { await dentro(p); await p.waitForTimeout(900); return !(await p.locator('.intro').count()) && !(await p.getByText('¿Quién eres?').count()); };
  const pestana = (p, n) => p.locator('.pestanas').getByRole('tab', { name: n }).click();

  console.log('\n1. El móvil recuerda quién eres');
  const vera = await movil(nav, 'vera');
  await vera.goto(`${WEB}#${codigo}`);
  await vera.locator('.intro').waitFor();
  comprobar('la primera vez sale la intro', true);
  await vera.reload();
  await vera.getByText('¿Quién eres?').waitFor();
  await vera.waitForTimeout(700);
  comprobar('si la cierras a medias, no vuelve a salir', !(await vera.locator('.intro').count()));
  await vera.getByRole('button', { name: /Vera/ }).click();
  await dentro(vera);
  const suya = vera.url();
  comprobar('la dirección guarda el perfil', suya.endsWith(`#${codigo}.a2`), suya);
  await vera.reload();
  comprobar('al recargar entra directo', await limpia(vera));
  const contexto = vera.context();
  const otra = await contexto.newPage();
  for (const [que, url] of [['con el enlace de siempre', `${WEB}#${codigo}`], ['sin código en la dirección', WEB]]) {
    await otra.goto('about:blank'); await otra.goto(url);
    comprobar(`al volver a abrir ${que} entra directo`, await limpia(otra));
  }
  await otra.close();

  // El iPhone da al icono una memoria vacía: solo le llega la dirección desde la que se añadió.
  const comoIcono = async (url) => { const c = await nav.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true }); await c.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { get: () => true }); localStorage.setItem('basapaga:idioma', 'es'); }); const p = await c.newPage(); await p.goto(url); return p; };
  const icono = await comoIcono(suya);
  comprobar('el icono del iPhone abre ya con su perfil', await limpia(icono) && await icono.evaluate(() => localStorage.getItem('basapaga:yo')) === 'a2');
  await icono.context().close();
  const ajeno = await movil(nav, 'ajeno');
  await ajeno.goto(suya);
  await Promise.race([ajeno.locator('.intro').waitFor(), ajeno.getByText('¿Quién eres?').waitFor()]);
  comprobar('si alguien abre una dirección copiada, no se convierte en otro', await ajeno.evaluate(() => localStorage.getItem('basapaga:yo')) === null);
  await ajeno.context().close();

  await pestana(vera, 'Más'); await vera.waitForTimeout(600);
  await foto(vera, 'c-01-mas');
  comprobar('no hay botón de cambiar de cuenta junto al perfil', !(await vera.getByText('No soy yo').count()));

  console.log('\n2. Modificar y deshacer');
  const hugo = await movil(nav, 'hugo', { intro: '1', yo: 'a3' });
  await hugo.goto(`${WEB}#${codigo}`); await dentro(hugo);
  for (const p of [vera, hugo]) { await pestana(p, 'Partidos'); await p.waitForTimeout(500); }
  const prueba = (p, n) => p.locator('section.carta').filter({ has: p.getByRole('heading', { name: n, exact: true }) });
  const fila = (p, n, a, b) => prueba(p, n).locator('.partido').filter({ hasText: a }).filter({ hasText: b });
  const marcador = async (p, n, a, b) => (await fila(p, n, a, b).locator('.marcador').count()) ? (await fila(p, n, a, b).locator('.marcador').innerText()).trim() : 'pendiente';
  const espera = async (p, n, a, b, que) => { for (let i = 0; i < 40; i++) { if ((await marcador(p, n, a, b)) === que) return true; await p.waitForTimeout(150); } return false; };
  const hoja = vera.getByRole('dialog');
  const cerrada = () => hoja.waitFor({ state: 'detached' });

  await fila(vera, 'FIFA', 'Leo', 'Vera').click();
  await hoja.getByLabel('Goles de Vera').fill('3');
  await hoja.getByRole('button', { name: 'Gana Vera' }).click();
  await hoja.getByRole('button', { name: 'Deshacer' }).waitFor();
  await vera.waitForTimeout(700);
  await foto(vera, 'c-02-cronica');
  comprobar('el otro móvil lo recibe', await espera(hugo, 'FIFA', 'Leo', 'Vera', '0-3'));
  await hoja.getByRole('button', { name: 'Modificar' }).click();
  comprobar('modificar vuelve a la hoja con lo que habías puesto', (await hoja.getByLabel('Goles de Vera').inputValue()) === '3');
  await hoja.getByLabel('Goles de Leo').fill('1');
  await hoja.getByRole('button', { name: 'Gana Vera' }).click();
  await hoja.getByRole('button', { name: 'Deshacer' }).waitFor();
  comprobar('el cambio llega al otro móvil', await espera(hugo, 'FIFA', 'Leo', 'Vera', '1-3'));
  await hoja.getByRole('button', { name: 'Deshacer' }).click(); await cerrada();
  comprobar('deshacer un cambio devuelve el resultado de antes', await espera(hugo, 'FIFA', 'Leo', 'Vera', '0-3') && await espera(vera, 'FIFA', 'Leo', 'Vera', '0-3'));
  const logros = async (p) => { await p.waitForTimeout(500); while (await p.locator('.pop-logro').count()) { await p.locator('.pop-logro').first().click({ timeout: 1500 }).catch(() => {}); await p.waitForTimeout(350); } };
  await logros(vera);

  // Alma no ha jugado nunca: su primera victoria daría un logro, que no debe salir si se deshace.
  await fila(vera, 'FIFA', 'Hugo', 'Alma').click();
  await hoja.getByLabel('Goles de Alma').fill('5');
  await hoja.getByRole('button', { name: 'Gana Alma' }).click();
  await hoja.getByRole('button', { name: 'Deshacer' }).click(); await cerrada();
  comprobar('deshacer uno nuevo lo deja pendiente en los dos móviles', await espera(vera, 'FIFA', 'Hugo', 'Alma', 'pendiente') && await espera(hugo, 'FIFA', 'Hugo', 'Alma', 'pendiente'));
  await vera.waitForTimeout(1500);
  comprobar('y no celebra logros de algo deshecho', !(await vera.locator('.pop-logro').count()));
  await foto(vera, 'c-03-calendario');

  // Partida conjunta
  await prueba(vera, 'Rummikub').getByRole('button', { name: /Apuntar/ }).click();
  for (const n of ['Vera', 'Leo', 'Hugo']) await hoja.getByRole('checkbox', { name: new RegExp(n) }).click();
  await hoja.getByRole('button', { name: 'Guardar clasificación' }).click();
  await hoja.getByRole('button', { name: 'Modificar' }).click();
  for (const n of ['Vera', 'Leo', 'Hugo', 'Alma']) await hoja.getByRole('checkbox', { name: new RegExp(n) }).click();
  for (const n of ['Alma', 'Leo', 'Hugo']) await hoja.getByRole('checkbox', { name: new RegExp(n) }).click();
  await hoja.getByRole('button', { name: 'Guardar clasificación' }).click();
  await hoja.getByRole('button', { name: 'Que conste en acta' }).click(); await cerrada(); await logros(vera);
  await hugo.waitForTimeout(600);
  const orden = await prueba(hugo, 'Rummikub').locator('.llegada .corta').allInnerTexts();
  comprobar('en una partida conjunta también se puede modificar el orden', orden.join() === 'Alma,Leo,Hugo,Vera', orden.join());
  await prueba(vera, 'Rummikub').scrollIntoViewIfNeeded(); await vera.waitForTimeout(400);
  await foto(vera, 'c-04-conjunta');

  console.log('\n3. Desde el historial');
  for (const p of [vera, hugo]) { await logros(p); await p.getByRole('tab', { name: 'Historial' }).click(); await p.waitForTimeout(600); }
  await foto(vera, 'c-05-historial');
  const tarjeta = (p, n) => p.locator('section.carta').filter({ hasText: n });
  await tarjeta(vera, 'FIFA').getByRole('button', { name: 'Modificar' }).click();
  await hoja.getByLabel('Goles de Leo').waitFor(); await vera.waitForTimeout(600);
  await foto(vera, 'c-06-modificar');
  comprobar('modificar desde el historial abre una sola hoja', (await hoja.count()) === 1);
  await hoja.getByRole('button', { name: 'Cerrar', exact: true }).click(); await cerrada();
  await tarjeta(hugo, 'FIFA').getByRole('button', { name: 'Borrar' }).click();
  await hugo.getByRole('alertdialog').getByRole('button', { name: 'Borrar resultado' }).click();
  await hugo.getByText('Resultado borrado').waitFor(); await hugo.waitForTimeout(400);
  comprobar('borrar no abre además la hoja', !(await hugo.getByRole('dialog').count()));
  await foto(hugo, 'c-07-borrado');
  await tarjeta(vera, 'FIFA').waitFor({ state: 'detached' });
  await hugo.locator('.aviso').getByRole('button', { name: 'Deshacer' }).click();
  await tarjeta(vera, 'FIFA').waitFor();
  comprobar('y si te arrepientes, el resultado vuelve como estaba', (await tarjeta(vera, 'FIFA').innerText()).includes('0-3') && (await tarjeta(vera, 'FIFA').innerText()).includes('Apuntado por Vera'));
  for (const p of [vera, hugo]) { const d = await desbordes(p); comprobar('todo cabe en pantalla', !d.length, d.join(' | ')); }
  salida = 0;
} catch (e) {
  console.error('\n✘ Se paró aquí:', e);
  for (const [i, c] of nav.contexts().entries()) for (const p of c.pages()) await p.screenshot({ path: `capturas/c-error-${i}.png` }).catch(() => {});
}
if (errores.length) salida = 1;
const ok = resumen(); await nav.close(); process.exit(ok && !salida ? 0 : 1);
