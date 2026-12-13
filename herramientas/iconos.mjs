// Genera los iconos de la app a partir del mismo emblema que usa src/ui/Logo.tsx.
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const R = 31, r = 22;
const C = ['#0a6fd6', '#f2a100', '#26262b', '#12a85c', '#c8142c'];
const rad = (g) => (g * Math.PI) / 180;
const centros = C.map((_, i) => ({ x: 60 + R * Math.cos(rad(-90 + i * 72)), y: 60 + R * Math.sin(rad(-90 + i * 72)) }));
const arco = (i, d, h) => {
  const p = (a) => `${(centros[i].x + r * Math.cos(a)).toFixed(2)} ${(centros[i].y + r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(d)} A ${r} ${r} 0 0 1 ${p(h)}`;
};
const cruce = (i, desde, exterior) => {
  const j = (i + 1) % 5, a = centros[desde], b = centros[desde === i ? j : i];
  const d = Math.hypot(b.x - a.x, b.y - a.y), rumbo = Math.atan2(b.y - a.y, b.x - a.x), ap = Math.acos(d / 2 / r);
  const lejos = (g) => Math.hypot(a.x + r * Math.cos(g) - 60, a.y + r * Math.sin(g) - 60);
  return lejos(rumbo + ap) > lejos(rumbo - ap) === exterior ? rumbo + ap : rumbo - ap;
};
const F = '#ffffff';
const aros = centros.map((c, i) => `<circle cx="${c.x}" cy="${c.y}" r="${r}" stroke="${F}" stroke-width="8.4"/><circle cx="${c.x}" cy="${c.y}" r="${r}" stroke="${C[i]}" stroke-width="5.2"/>`).join('');
const puentes = [0, 1, 2, 3].map((i) => [i, cruce(i, i, true), 0.57]).concat([[0, cruce(4, 0, false), 0.29]])
  .map(([i, a, antes]) => `<path d="${arco(i, a - antes, a + 0.57)}" stroke="${F}" stroke-width="8.4"/><path d="${arco(i, a - antes - 0.03, a + 0.6)}" stroke="${C[i]}" stroke-width="5.2"/>`).join('');
const estrella = Array.from({ length: 10 }, (_, i) => { const l = i % 2 ? 2.3 : 5.7, a = rad(-90 + i * 36); return `${60 + l * Math.cos(a)},${60 + l * Math.sin(a)}`; }).join(' ');
const dibujo = `<g fill="none">${aros}${puentes}</g><polygon points="${estrella}" fill="#f2a100"/>`;
const svg = (margen, fondo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-margen} ${-margen} ${120 + margen * 2} ${120 + margen * 2}">${fondo ? `<rect x="${-margen}" y="${-margen}" width="100%" height="100%" fill="${F}"/>` : ''}${dibujo}</svg>`;

writeFileSync('public/icono.svg', svg(0, false));
for (const [nombre, lado, margen] of [['icono-180', 180, 9], ['icono-192', 192, 6], ['icono-512', 512, 6], ['icono-maskable', 512, 24]]) {
  await sharp(Buffer.from(svg(margen, true)), { density: 600 }).resize(lado, lado).png().toFile(`public/${nombre}.png`);
}
console.log('Iconos listos en public/');
