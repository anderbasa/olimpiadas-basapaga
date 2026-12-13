/**
 * Respuesta al tocar: un solo vigilante para todos los botones. Se hunden en cuanto baja el dedo,
 * sin esperar a que lo levantes, y la animación la lleva el navegador.
 */
const MINIMO = 90;

export function pulsarAlInstante() {
  let hundido: HTMLElement | null = null;
  let desde = 0;
  const soltar = () => {
    const el = hundido;
    hundido = null;
    // Un toque muy rápido también se tiene que ver.
    if (el) setTimeout(() => { if (el !== hundido) delete el.dataset.hundido; }, Math.max(0, MINIMO - (performance.now() - desde)));
  };
  const opciones = { capture: true, passive: true };
  addEventListener('pointerdown', (e) => {
    const el = e.isPrimary && !e.button ? (e.target as Element).closest<HTMLButtonElement>('.pulsable') : null;
    if (!el || el.disabled) return;
    soltar();
    hundido = el;
    desde = performance.now();
    el.dataset.hundido = '';
  }, opciones);
  for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, soltar, opciones);
}
