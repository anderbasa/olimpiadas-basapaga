import { useEffect, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAlmacen } from '../datos/almacen';
import { ponerBandera } from '../datos/sesion';
import { CONFIG } from '../config';
import { IDS } from '../nucleo/tipos';
import { Avatar, Boton } from '../ui/basicos';
import { confeti } from '../ui/confeti';
import { Logo } from '../ui/Logo';
import { di } from '../nucleo/idioma';

/** Duración de cada escena: emblema, los cuatro atletas y la foto de familia. Unos 10 segundos. */
const TIEMPOS = [3400, 1250, 1250, 1250, 1250, 2200];

export function Intro({ alAcabar }: { alAcabar: () => void }) {
  const { atleta } = useAlmacen();
  const [escena, setEscena] = useState(0);
  const reducido = useReducedMotion();
  // Vista desde que empieza: si cierras la app a la mitad, no te la vuelve a poner.
  useEffect(() => ponerBandera('intro'), []);
  useEffect(() => {
    if (escena === 5) confeti({ y: 0.5, cantidad: 90 });
    const t = setTimeout(() => (escena < 5 ? setEscena(escena + 1) : alAcabar()), TIEMPOS[escena]);
    return () => clearTimeout(t);
  }, [escena]); // eslint-disable-line
  const a = escena >= 1 && escena <= 4 ? atleta(IDS[escena - 1]) : null;
  const palabras = CONFIG.nombre.split(' ');

  return (
    <motion.div className="intro" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: reducido ? 1 : 1.06 }} transition={{ duration: 0.35 }}>
      <Boton chico tono="gris" className="saltar" onClick={alAcabar}>{di('Saltar', 'Saltatu')}</Boton>
      <AnimatePresence>
        {escena === 0 && (
          <motion.div key="logo" className="escena" exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.3 }}>
            <Logo dibujar tamano="min(62vw, 270px)" />
            <h1>{palabras.map((p, i) => (
              <span key={p} style={{ display: 'block', overflow: 'hidden', padding: '0 0.06em 0.22em', marginBottom: '-0.22em' }}>
                <motion.span style={{ display: 'block' }} initial={{ y: '110%' }} animate={{ y: 0 }} transition={{ type: 'spring', bounce: 0.22, duration: 0.8, delay: 1.5 + i * 0.14 }}>{p}</motion.span>
              </span>
            ))}</h1>
            <motion.p className="suave" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.2 }}>{CONFIG.edicion}</motion.p>
          </motion.div>
        )}
        {a && (
          <motion.div key={a.id} className={`escena c-${a.color}`} style={{ background: 'var(--aro)', color: '#fff' } as CSSProperties}
            initial={{ x: escena % 2 ? '100%' : '-100%' }} animate={{ x: 0 }} exit={{ scale: 0.92, opacity: 0.4 }} transition={{ type: 'spring', bounce: 0.1, duration: 0.5 }}>
            <motion.div initial={{ scale: 0.4, rotate: escena % 2 ? 14 : -14 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.45, duration: 0.75, delay: 0.1 }}><Avatar id={a.id} t="min(58vw, 250px)" /></motion.div>
            <motion.h1 initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.3, duration: 0.6, delay: 0.18 }}>{a.nombre}</motion.h1>
            {a.apodo && <motion.p initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.2, duration: 0.6, delay: 0.28 }} style={{ fontSize: '1.5rem', fontWeight: 650, letterSpacing: '-0.02em' }}>«{a.apodo}»</motion.p>}
          </motion.div>
        )}
        {escena === 5 && (
          <motion.div key="todos" className="escena" style={{ background: '#fff' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            <Logo tamano={84} />
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              {IDS.map((id, i) => <motion.span key={id} style={{ margin: '0 -7px' }} initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', bounce: 0.45, duration: 0.7, delay: i * 0.07 }}><Avatar id={id} t="min(23vw, 104px)" /></motion.span>)}
            </div>
            <motion.h1 initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', bounce: 0.4, duration: 0.7, delay: 0.3 }} style={{ fontSize: 'clamp(2.2rem, 11vw, 3.6rem)' }}>{di('Que gane quien haga menos trampas', 'Irabaz dezala tranpa gutxien egiten duenak')}</motion.h1>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
