// Abre la sala que haya en el simulador en varios tamaños y avisa si algo se sale por los lados.
import { abrirNavegador, comprobar, foto, movil, resumen, WEB } from './comun.mjs';
const codigo = process.argv[2];
const nav = await abrirNavegador();
for (const [nombre, extra] of [
  ['320', { viewport: { width: 320, height: 568 } }], ['360', { viewport: { width: 360, height: 740 } }],
  ['430', { viewport: { width: 430, height: 932 }, reducedMotion: 'reduce' }], ['escritorio', { viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 }],
]) {
  const p = await movil(nav, nombre, { intro: '1', yo: 'a2' }, extra);
  await p.goto(`${WEB}#${codigo}`);
  await p.locator('.pestanas').waitFor();
  for (const t of ['Ranking', 'Partidos', 'Atletas', 'Datos', 'Más']) {
    await p.locator('.pestanas').getByRole('tab', { name: t }).click();
    await p.waitForTimeout(700);
    const malos = await p.evaluate(() => {
      const ancho = document.querySelector('.app').getBoundingClientRect();
      const r = [];
      for (const e of document.querySelectorAll('[data-capa=activa] .desliza *, .pestanas *')) {
        const b = e.getBoundingClientRect();
        if (b.width && (b.right > ancho.right + 1 || b.left < ancho.left - 1) && !e.closest('svg, .brilla, [aria-hidden]')) r.push(`${e.className || e.tagName}:${Math.round(b.right - ancho.right)}`);
        if (getComputedStyle(e).whiteSpace !== 'nowrap' && e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline') r.push(`texto ${e.textContent.slice(0, 20)}`);
      }
      return [...new Set(r)].slice(0, 6);
    });
    comprobar(`${nombre} ${t}: nada se sale`, !malos.length, malos.join(' | '));
    if (nombre === '320' || t === 'Ranking') await foto(p, `z-${nombre}-${t.replace('á', 'a')}`);
  }
}
const ok = resumen(); await nav.close(); process.exit(ok ? 0 : 1);
