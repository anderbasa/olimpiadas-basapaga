import { memo } from 'react';
import { motion } from 'motion/react';
import { di } from '../nucleo/idioma';

/**
 * El emblema: cinco aros entrelazados en corona, como una guirnalda de Navidad,
 * con la estrella en el centro. Inspirado en los colores olímpicos, pero nuestro.
 */
const R = 31;
const r = 22;
const COLORES = ['var(--azul)', 'var(--amarillo)', 'var(--negro)', 'var(--verde)', 'var(--rojo)'];
const rad = (g: number) => (g * Math.PI) / 180;
const centros = COLORES.map((_, i) => {
  const a = rad(-90 + i * 72);
  return { x: 60 + R * Math.cos(a), y: 60 + R * Math.sin(a) };
});

const arco = (i: number, desde: number, hasta: number) => {
  const c = centros[i];
  const p = (a: number) => `${(c.x + r * Math.cos(a)).toFixed(2)} ${(c.y + r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(desde)} A ${r} ${r} 0 ${Math.abs(hasta - desde) > Math.PI ? 1 : 0} 1 ${p(hasta)}`;
};
/** Cruces del aro i con su vecino siguiente, vistos desde el aro `desde`. */
function cruce(i: number, desde: number, exterior: boolean) {
  const j = (i + 1) % 5;
  const a = centros[desde];
  const b = centros[desde === i ? j : i];
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const rumbo = Math.atan2(b.y - a.y, b.x - a.x);
  const apertura = Math.acos(d / 2 / r);
  const lejos = (ang: number) => Math.hypot(a.x + r * Math.cos(ang) - 60, a.y + r * Math.sin(ang) - 60);
  const [x, y] = [rumbo + apertura, rumbo - apertura];
  return lejos(x) > lejos(y) === exterior ? x : y;
}
// Cada aro pasa por encima de su vecino por fuera y por debajo por dentro.
const puentes = [0, 1, 2, 3].map((i) => ({ i, a: cruce(i, i, true), antes: 0.57 })).concat({ i: 0, a: cruce(4, 0, false), antes: 0.29 });
const estrella = Array.from({ length: 10 }, (_, i) => {
  const a = rad(-90 + i * 36);
  const l = i % 2 ? 2.3 : 5.7;
  return `${(60 + l * Math.cos(a)).toFixed(2)},${(60 + l * Math.sin(a)).toFixed(2)}`;
}).join(' ');

export const Logo = memo(function Logo({ tamano = 96, dibujar = false, fondo = '#fff', negro, className }: {
  tamano?: number | string; dibujar?: boolean; fondo?: string; negro?: string; className?: string;
}) {
  const color = (i: number) => (i === 2 && negro ? negro : COLORES[i]);
  const Trazo = dibujar ? motion.path : 'path';
  const Grupo = dibujar ? motion.g : 'g';
  const Estrella = dibujar ? motion.polygon : 'polygon';
  const anima = (x: object) => (dibujar ? x : {});
  return (
    <svg viewBox="0 0 120 120" width={tamano} height={tamano} className={className} role="img" aria-label={di('Emblema de las Olimpiadas Basapaga', 'Basapaga Olinpiaden ikurra')} fill="none">
      {centros.map((_, i) => {
        const d = `${arco(i, -Math.PI / 2, Math.PI / 2)} ${arco(i, Math.PI / 2, Math.PI * 1.5).replace(/^M \S+ \S+ /, '')}`;
        return (
          <g key={i}>
            <Trazo d={d} stroke={fondo} strokeWidth={8.4} {...anima({ initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.9, delay: 0.15 + i * 0.28, ease: [0.65, 0, 0.35, 1] } })} />
            <Trazo d={d} stroke={color(i)} strokeWidth={5.2} {...anima({ initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 },
              transition: { duration: 0.9, delay: 0.15 + i * 0.28, ease: [0.65, 0, 0.35, 1], opacity: { duration: 0.01, delay: 0.15 + i * 0.28 } } })} />
          </g>
        );
      })}
      <Grupo {...anima({ initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2, delay: 2.1 } })}>
        {puentes.map(({ i, a, antes }) => (
          <g key={`${i}-${a}`}>
            <path d={arco(i, a - antes, a + 0.57)} stroke={fondo} strokeWidth={8.4} />
            <path d={arco(i, a - antes - 0.03, a + 0.6)} stroke={color(i)} strokeWidth={5.2} />
          </g>
        ))}
      </Grupo>
      <Estrella points={estrella} fill="var(--amarillo)" style={{ transformOrigin: '60px 60px' }}
        {...anima({ initial: { scale: 0, rotate: -120 }, animate: { scale: 1, rotate: 0 }, transition: { type: 'spring', bounce: 0.5, duration: 0.9, delay: 2.1 } })} />
    </svg>
  );
});
