import { animate } from 'motion/react';

/**
 * Transición compartida: la foto "vuela" de una pantalla a otra.
 * Se clona la foto, se coloca en el destino y se anima solo con transform desde donde estaba.
 * Si se interrumpe a mitad, el siguiente vuelo sale de la posición exacta en pantalla.
 */
interface EnVuelo { id: string; clon: HTMLElement; parar: () => void }
let pendiente: { id: string; rect: DOMRect; nodo: HTMLElement } | null = null;
let activo: EnVuelo | null = null;

const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Recuerda de dónde sale la foto de ese atleta. Devuelve false si no hay foto a la vista. */
export function despegar(id: string, desde: ParentNode | null): boolean {
  const enAire = activo?.id === id ? activo.clon : null;
  const origen = enAire ?? desde?.querySelector<HTMLElement>(`[data-vuela="${id}"]`);
  if (!origen || reducir()) return false;
  const rect = origen.getBoundingClientRect();
  if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return false;
  pendiente = { id, rect, nodo: origen.cloneNode(true) as HTMLElement };
  activo?.parar();
  return true;
}

/** Hace aterrizar la foto pendiente en su nuevo sitio. */
export function aterrizar(id: string, en: ParentNode | null) {
  const p = pendiente;
  pendiente = null;
  const destino = en?.querySelector<HTMLElement>(`[data-vuela="${id}"]`);
  if (!p || p.id !== id || !destino) return;
  const fin = destino.getBoundingClientRect();
  if (!fin.width || fin.bottom < 0 || fin.top > innerHeight) return;

  const clon = p.nodo;
  clon.removeAttribute('data-vuela');
  clon.style.cssText = `--t:${fin.width}px;position:fixed;left:${fin.left}px;top:${fin.top}px;margin:0;z-index:40;transform-origin:0 0;will-change:transform;pointer-events:none;`;
  document.body.append(clon);
  destino.style.visibility = 'hidden';

  let terminado = false;
  const recoger = () => {
    if (terminado) return;
    terminado = true;
    anim.stop();
    clon.remove();
    destino.style.visibility = '';
    if (activo?.clon === clon) activo = null;
  };
  const anim = animate(clon, {
    x: [p.rect.left - fin.left, 0],
    y: [p.rect.top - fin.top, 0],
    scale: [p.rect.width / fin.width, 1],
  }, { type: 'spring', bounce: 0.16, duration: 0.55 });
  activo = { id, clon, parar: recoger };
  void anim.then(recoger);
}
