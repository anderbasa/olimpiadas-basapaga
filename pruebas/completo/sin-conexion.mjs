// Con la versión compilada: la app se abre sin conexión y los resultados apuntados sin cobertura se envían al volver.
import { abrirNavegador, comprobar, foto, movil, resumen, errores } from './comun.mjs';
const [web, codigo] = process.argv.slice(2);
const nav = await abrirNavegador();
const p = await movil(nav, 'sin-conexion', { intro: '1', yo: 'a2' });
await p.goto(`${web}#${codigo}`);
await p.locator('.pestanas').waitFor();
comprobar('lleva manifiesto para instalarse', await p.locator('link[rel=manifest]').count() === 1 || await p.evaluate(() => 'standalone' in navigator));
await p.evaluate(() => navigator.serviceWorker.ready);
await p.reload(); await p.locator('.pestanas').waitFor(); await p.waitForTimeout(800);

// Otro móvil con cobertura, mirando.
const otro = await movil(nav, 'otro', { intro: '1', yo: 'a1' });
await otro.goto(`${web}#${codigo}`);
for (const x of [p, otro]) await x.locator('.pestanas').getByRole('tab', { name: 'Partidos' }).click();
await p.context().setOffline(true);
await p.locator('.partido').filter({ hasText: 'Apuntar' }).first().click();
await p.getByRole('dialog').getByRole('button', { name: /^Sumar uno/ }).first().click();
await p.getByRole('dialog').getByRole('button', { name: /^Gana / }).last().click();
await p.getByText('Sin conexión').waitFor({ timeout: 9000 });
comprobar('avisa de que se enviará al volver la conexión', true);
comprobar('mientras tanto, el otro móvil no lo ve', !(await otro.locator('.marcador').count()));
await p.context().setOffline(false);
await otro.locator('.marcador').first().waitFor({ timeout: 60000 });
comprobar('al volver la cobertura, llega solo al otro móvil', true);
await p.waitForTimeout(500);

await p.context().setOffline(true);
await p.reload();
await p.waitForTimeout(2500);
comprobar('la app abre sin conexión', (await p.locator('.app').count()) === 1);
await foto(p, 'z-sin-conexion');
await p.context().setOffline(false);
errores.length = 0;
const ok = resumen(); await nav.close(); process.exit(ok ? 0 : 1);
