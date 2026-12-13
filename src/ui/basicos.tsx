import { useEffect, type ButtonHTMLAttributes, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { motion, useSpring, useTransform } from 'motion/react';
import { useAlmacen } from '../datos/almacen';
import type { AtletaId, Medalla as TMedalla } from '../nucleo/tipos';
import { MEDALLA, puntos } from '../nucleo/texto';
import { IcoBaja, IcoSube } from './iconos';
import { di } from '../nucleo/idioma';

/**
 * Muelles de la casa. El rebote se reserva para lo que tiene peso o entra en escena.
 * Lo que se repite mucho en pantalla (botones, tarjetas, pestañas) usa los mismos muelles desde
 * estilos.css: los mueve el propio navegador y no se atascan aunque la app esté ocupada.
 */
export const MUELLE = { type: 'spring', bounce: 0, duration: 0.38 } as const;
export const REBOTE = { type: 'spring', bounce: 0.28, duration: 0.55 } as const;

/** Cualquier cosa que se pulsa: se hunde al instante y vuelve con muelle (ver pulsar.ts). */
export function Pulsable({ hundir = 0.96, className = '', style, ...p }: ComponentProps<'button'> & { hundir?: number }) {
  return <button type="button" className={`pulsable ${className}`} style={{ '--hundir': hundir, ...style } as CSSProperties} {...p} />;
}

export function Boton({ tono = '', ancho, chico, className = '', ...p }: ComponentProps<'button'> & { tono?: string; ancho?: boolean; chico?: boolean }) {
  return <Pulsable className={`boton ${tono} ${ancho ? 'ancho' : ''} ${chico ? 'chico' : ''} ${className}`} {...p} />;
}

/**
 * Tarjeta que entra con un rebote suave, escalonada según `i`, la primera vez que se ve su pantalla.
 * Con `alto` (lo que suele medir) el navegador no la prepara hasta que está a punto de verse.
 */
export function Tarjeta({ i = 0, alto, className = '', style, ...p }: ComponentProps<'section'> & { i?: number; alto?: number }) {
  return <section className={`carta entra ${alto ? 'luego' : ''} ${className}`} style={{ '--i': Math.min(i, 6), '--alto': alto && `${alto}px`, ...style } as CSSProperties} {...p} />;
}

export function Avatar({ id, t = 48, vuela, className = '' }: { id: AtletaId; t?: number | string; vuela?: boolean; className?: string }) {
  const { atleta, fotos } = useAlmacen();
  const a = atleta(id);
  return <Foto nombre={a.nombre} color={a.color} foto={fotos[id]} t={t} vuela={vuela ? id : undefined} className={className} />;
}

export function Foto({ nombre, color, foto, t = 48, vuela, className = '' }: { nombre: string; color: string; foto?: string; t?: number | string; vuela?: string; className?: string }) {
  return (
    <span className={`avatar c-${color} ${className}`} data-vuela={vuela} style={{ '--t': typeof t === 'number' ? `${t}px` : t } as CSSProperties}>
      <span>{foto ? <img src={foto} alt="" draggable={false} /> : (nombre.trim().slice(0, 2) || '?')}</span>
    </span>
  );
}

export function Medalla({ tipo, t = 26, children, retraso = 0 }: { tipo: TMedalla | 'vacia'; t?: number | string; children?: ReactNode; retraso?: number }) {
  return (
    <span className={`medalla ${tipo}`} style={{ '--t': typeof t === 'number' ? `${t}px` : t, '--d': `${retraso}s` } as CSSProperties} role="img" aria-label={tipo === 'vacia' ? di('Sin medalla', 'Dominarik ez') : di(`Medalla de ${tipo}`, MEDALLA[tipo])}>
      <span style={{ position: 'relative' }}>{children}</span>
    </span>
  );
}

export const X2 = ({ children }: { children?: ReactNode }) => <span className="x2" title={di('Comodín: puntos dobles', 'Komodina: puntu bikoitzak')}>×2{children}</span>;
export const Emoji = ({ children, t }: { children: ReactNode; t?: number | string }) => (
  <span className="emoji" aria-hidden style={t ? ({ '--t': typeof t === 'number' ? `${t}px` : t } as CSSProperties) : undefined}>{children}</span>
);

export function Flecha({ n }: { n: number }) {
  if (!n) return <span className="flecha igual" aria-label={di('Sin cambios', 'Aldaketarik ez')}>–</span>;
  const sube = n > 0;
  return (
    <span className={`flecha ${sube ? 'sube' : 'baja'}`} aria-label={`${sube ? di('Sube', 'Gora') : di('Baja', 'Behera')} ${Math.abs(n)}`}>
      {sube ? <IcoSube /> : <IcoBaja />}{Math.abs(n)}
    </span>
  );
}

/** Número que sube o baja contando hasta su nuevo valor. */
export function Contador({ valor, duracion = 900 }: { valor: number; duracion?: number }) {
  const muelle = useSpring(valor, { bounce: 0, duration: duracion });
  useEffect(() => { muelle.set(valor); }, [valor, muelle]);
  const texto = useTransform(muelle, (v) => puntos(Math.abs(v - valor) < 0.02 ? valor : Math.round(v)));
  return <motion.span className="num">{texto}</motion.span>;
}

export function Segmentos<T extends string>({ valor, opciones, alCambiar, etiqueta }: { valor: T; opciones: { id: T; texto: string }[]; alCambiar: (v: T) => void; etiqueta: string }) {
  return (
    <div className="segmentos" role="tablist" aria-label={etiqueta} style={{ '--n': opciones.length, '--k': opciones.findIndex((o) => o.id === valor) } as CSSProperties}>
      <i className="luz" />
      {opciones.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === valor} onClick={() => alCambiar(o.id)}>
          <span>{o.texto}</span>
        </button>
      ))}
    </div>
  );
}

export function Interruptor({ activo, ...p }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { activo: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={activo} className="interruptor" {...p}>
      <i />
    </button>
  );
}

export const Seccion = ({ titulo, children }: { titulo: string; children?: ReactNode }) => (
  <div className="seccion"><h2>{titulo}</h2>{children}</div>
);

export const Vacio = ({ emoji, titulo, children }: { emoji: string; titulo: string; children?: ReactNode }) => (
  <div className="vacio"><div className="grande">{emoji}</div><b>{titulo}</b>{children}</div>
);

export function Progreso({ valor }: { valor: number }) {
  return <div className="progreso" aria-hidden><i style={{ transform: `scaleX(${valor})` }} /></div>;
}
