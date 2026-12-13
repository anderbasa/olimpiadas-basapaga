let ocupado = 0;
/** Mientras dure (la ventana de Google tapa la app y parece que te has ido), no se cambia de versión. */
export async function sinCambiarDeVersion<T>(tarea: () => Promise<T>) {
  ocupado++;
  try { return await tarea(); } finally { ocupado--; }
}

/**
 * La app abre siempre con lo que tiene guardado, que es instantáneo, y busca versión nueva por detrás.
 * Cuando ya la tiene entera, se cambia sola sin que se note: si aún no has tocado nada, en el acto;
 * si no, la próxima vez que dejes la app y no tengas nada a medias.
 */
export function mantenerAlDia() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  const primeraVez = !sw.controller;
  let tocado = false;
  let nueva = false;
  const aMedias = () => ocupado > 0 || !!document.querySelector('.hoja, .alerta, .ceremonia, .intro, .pop-logro, form');
  const cambiar = () => { if (nueva && !aMedias()) location.reload(); };

  addEventListener('pointerdown', () => { tocado = true; }, { once: true, capture: true });
  sw.addEventListener('controllerchange', () => {
    if (primeraVez || nueva) return;
    nueva = true;
    if (!tocado) cambiar();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') cambiar();
    else void sw.getRegistration().then((r) => r?.update()).catch(() => {});
  });

  // Después de pintar, para no quitarle sitio al arranque.
  const registrar = () => setTimeout(() => void sw.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}), 1500);
  if (document.readyState === 'complete') registrar(); else addEventListener('load', registrar, { once: true });
}
