import type { Crudo } from './almacen';

/**
 * Copia de lo último que se vio en este dispositivo. Con ella la app se pinta nada más abrir,
 * sin esperar a Firestore, que llega por detrás y corrige lo que haya cambiado.
 * Las fotos van aparte para no reescribirlas con cada resultado.
 */
const DATOS = 'basapaga:copia';
const FOTOS = 'basapaga:copia-fotos';
const VERSION = 1;

export function leerCopia(codigo: string): Partial<Crudo> | null {
  try {
    const c = JSON.parse(localStorage.getItem(DATOS) ?? 'null');
    if (c?.version !== VERSION || c.codigo !== codigo) return null;
    return { ...c.crudo, fotos: JSON.parse(localStorage.getItem(FOTOS) ?? '{}') };
  } catch { return null; }
}

let fotosGuardadas: Crudo['fotos'] | undefined;
export function guardarCopia(codigo: string, { fotos, ...crudo }: Partial<Crudo>) {
  try {
    localStorage.setItem(DATOS, JSON.stringify({ version: VERSION, codigo, crudo }));
    if (fotos !== fotosGuardadas) localStorage.setItem(FOTOS, JSON.stringify(fotos ?? {}));
    fotosGuardadas = fotos;
  } catch { borrarCopia(); /* sin sitio: se abrirá como siempre, esperando a Firestore */ }
}
export function borrarCopia() {
  try { localStorage.removeItem(DATOS); localStorage.removeItem(FOTOS); } catch { /* modo privado */ }
}
