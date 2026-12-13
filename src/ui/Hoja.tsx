import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, usePresence, useReducedMotion, useTransform } from 'motion/react';
import { IcoCerrar } from './iconos';
import { Pulsable } from './basicos';
import { di } from '../nucleo/idioma';

const goma = (exceso: number, alto: number) => (exceso * alto * 0.55) / (alto + 0.55 * Math.abs(exceso));

/**
 * Hoja que sube desde abajo. Sigue al dedo 1:1, se puede coger a mitad de animación,
 * hereda la velocidad al soltar y decide el destino proyectando el impulso.
 */
export function Hoja({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const alto = useRef(innerHeight);
  const velocidad = useRef(0);
  const y = useMotionValue(innerHeight);
  const velo = useTransform(y, (v) => Math.max(0, Math.min(1, 1 - v / alto.current)));
  const [presente, quitar] = usePresence();
  const reducido = useReducedMotion();

  useLayoutEffect(() => {
    alto.current = caja.current!.offsetHeight;
    if (presente) {
      if (reducido) { y.set(0); return; }
      y.set(Math.min(y.get(), alto.current));
      const a = animate(y, 0, { type: 'spring', bounce: 0.14, duration: 0.5 });
      return () => a.stop();
    }
    if (reducido) { quitar(); return; }
    const a = animate(y, alto.current + 40, { type: 'spring', bounce: 0, duration: 0.38, velocity: velocidad.current });
    void a.then(quitar);
    return () => a.stop();
  }, [presente]); // eslint-disable-line

  useEffect(() => {
    const el = caja.current!;
    let inicio: { x: number; y: number; base: number; libre: boolean } | null = null;
    let arrastrando = false;
    let historial: { t: number; y: number }[] = [];

    const empezar = (px: number, py: number, libre: boolean) => { inicio = { x: px, y: py, base: y.get(), libre }; arrastrando = false; historial = []; };
    const mover = (px: number, py: number) => {
      if (!inicio) return false;
      const dy = py - inicio.y;
      if (!arrastrando) {
        const baja = dy > 7 && dy > Math.abs(px - inicio.x);
        if (!(inicio.libre ? Math.abs(dy) > 4 : baja && cuerpo.current!.scrollTop <= 0)) return false;
        arrastrando = true;
        y.stop();
        inicio.base = y.get();
        inicio.y = py;
      }
      const v = inicio.base + py - inicio.y;
      y.set(v < 0 ? goma(v, alto.current) : v);
      historial.push({ t: performance.now(), y: py });
      if (historial.length > 6) historial.shift();
      return true;
    };
    const soltar = () => {
      if (arrastrando) {
        const a = historial[0];
        const b = historial.at(-1)!;
        const v = b.t - a.t > 8 && performance.now() - b.t < 80 ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0;
        velocidad.current = v;
        if (y.get() + v * 0.25 > alto.current * 0.42 && v > -100) alCerrar();
        else animate(y, 0, { type: 'spring', bounce: 0.16, duration: 0.42, velocity: v });
      }
      inicio = null;
      arrastrando = false;
    };

    const enAsa = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('.asa, .hoja-cabeza');
    const enCampo = (t: EventTarget | null) => !!(t as Element | null)?.closest?.('textarea, [data-sin-arrastre]');
    const ti = (e: TouchEvent) => { if (!enCampo(e.target)) empezar(e.touches[0].clientX, e.touches[0].clientY, enAsa(e.target)); };
    const tm = (e: TouchEvent) => { if (mover(e.touches[0].clientX, e.touches[0].clientY) && e.cancelable) e.preventDefault(); };
    const pd = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || !enAsa(e.target) || (e.target as Element).closest('button')) return;
      empezar(e.clientX, e.clientY, true);
      el.setPointerCapture(e.pointerId);
    };
    const pm = (e: PointerEvent) => { if (e.pointerType === 'mouse') mover(e.clientX, e.clientY); };
    const pu = (e: PointerEvent) => { if (e.pointerType === 'mouse') soltar(); };

    el.addEventListener('touchstart', ti, { passive: true });
    el.addEventListener('touchmove', tm, { passive: false });
    el.addEventListener('touchend', soltar);
    el.addEventListener('touchcancel', soltar);
    el.addEventListener('pointerdown', pd);
    el.addEventListener('pointermove', pm);
    el.addEventListener('pointerup', pu);
    return () => {
      el.removeEventListener('touchstart', ti);
      el.removeEventListener('touchmove', tm);
      el.removeEventListener('touchend', soltar);
      el.removeEventListener('touchcancel', soltar);
      el.removeEventListener('pointerdown', pd);
      el.removeEventListener('pointermove', pm);
      el.removeEventListener('pointerup', pu);
    };
  }, [alCerrar, y]);

  return (
    <>
      <motion.div className="velo" style={{ opacity: velo, pointerEvents: presente ? 'auto' : 'none' }} onClick={alCerrar} />
      <motion.div ref={caja} className="hoja" role="dialog" aria-modal aria-label={titulo} style={{ y }}>
        <div className="asa" />
        <header className="hoja-cabeza">
          <h2>{titulo}</h2>
          <Pulsable className="redondo" aria-label={di('Cerrar', 'Itxi')} onClick={alCerrar}><IcoCerrar /></Pulsable>
        </header>
        <div ref={cuerpo} className="hoja-cuerpo">{children}</div>
      </motion.div>
    </>
  );
}
