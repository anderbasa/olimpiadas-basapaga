// Abre la sala que haya en el simulador en varios tamaños y avisa si algo se sale por los lados.
import { abrirNavegador, comprobar, desbordes, foto, IDIOMA, movil, resumen, WEB } from './comun.mjs';
const codigo = process.argv[2];
const nav = await abrirNavegador();
for (const [nombre, extra] of [
  ['320', { viewport: { width: 320, height: 568 } }], ['360', { viewport: { width: 360, height: 740 } }],
  ['430', { viewport: { width: 430, height: 932 }, reducedMotion: 'reduce' }], ['escritorio', { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }],
]) {
  const p = await movil(nav, nombre, { intro: '1', yo: 'a2' }, extra);
  await p.goto(`${WEB}#${codigo}`);
  await p.locator('.pestanas').waitFor();
  for (const t of IDIOMA === 'eu' ? ['Sailkapena', 'Partidak', 'Atletak', 'Datuak', 'Gehiago'] : ['Ranking', 'Partidos', 'Atletas', 'Datos', 'Más']) {
    await p.locator('.pestanas').getByRole('tab', { name: t }).click();
    await p.waitForTimeout(700);
    const malos = await desbordes(p);
    comprobar(`${nombre} ${t}: nada se sale`, !malos.length, malos.join(' | '));
    if (nombre === '320' || t === 'Ranking' || t === 'Sailkapena') await foto(p, `z-${nombre}-${t.replace('á', 'a')}`);
  }
}
const ok = resumen(); await nav.close(); process.exit(ok ? 0 : 1);
