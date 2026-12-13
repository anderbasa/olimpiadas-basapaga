/**
 * Los dos idiomas de la app. Cada texto se escribe junto a su traducción: di('Hola', 'Kaixo').
 * Se elige una vez al abrir; cambiarlo recarga la página, así que vale también para constantes.
 */
export type Idioma = 'eu' | 'es';
const CLAVE = 'basapaga:idioma';
const valido = (x: string | null | undefined): x is Idioma => x === 'eu' || x === 'es';

function elegir(): Idioma {
  try {
    // ?idioma=es sirve para la tele, que no tiene dónde tocar.
    const enlace = new URLSearchParams(location.search).get('idioma');
    if (valido(enlace)) { localStorage.setItem(CLAVE, enlace); return enlace; }
    const guardado = localStorage.getItem(CLAVE);
    if (valido(guardado)) return guardado;
  } catch { /* sin navegador o sin almacenamiento */ }
  const deEntorno = import.meta.env.VITE_IDIOMA as string | undefined;
  return valido(deEntorno) ? deEntorno : 'eu';
}

export const idioma = elegir();
export const di = <T,>(es: T, eu: T): T => (idioma === 'eu' ? eu : es);

export function cambiarIdioma(i: Idioma) {
  if (i === idioma) return;
  try { localStorage.setItem(CLAVE, i); } catch { /* modo privado: no se recuerda */ }
  const q = new URLSearchParams(location.search);
  q.delete('idioma');
  history.replaceState(null, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`);
  location.reload();
}

/** El HTML viene en euskera; si se elige castellano, se corrige al arrancar. */
export function rotularPagina(titulo: string) {
  document.documentElement.lang = idioma;
  document.title = titulo;
}
