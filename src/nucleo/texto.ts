import { nork } from './euskara';
import { di } from './idioma';
import type { Atleta, Marcador, Medalla, Trato } from './tipos';

/** Solo para el castellano: el euskera no tiene género. */
export const g = (t: Trato | undefined, m: string, f: string, n: string) => (t === 'm' ? m : t === 'f' ? f : n);

export const ordinal = (n: number) => di(`${n}º`, `${n}.`);
export const MEDALLA: Record<Medalla, string> = di(
  { oro: 'Oro', plata: 'Plata', bronce: 'Bronce' },
  { oro: 'Urrea', plata: 'Zilarra', bronce: 'Brontzea' },
);

const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' as unknown as boolean });
export const puntos = (n: number) => num.format(Math.round(n * 100) / 100);
/** "1 voto", "3 votos" y en euskera "boto bat", "3 boto". */
export const plural = (n: number, uno: string, varios: string, eu: string) =>
  di(`${puntos(n)} ${Math.abs(n) === 1 ? uno : varios}`, n === 1 ? `${eu} bat` : `${puntos(n)} ${eu}`);

export const UNIDAD: Record<Marcador, { nombre: string }> = {
  goles: { nombre: di('Goles', 'Golak') },
  sets: { nombre: di('Sets', 'Setak') },
  puntos: { nombre: di('Puntos', 'Puntuak') },
  dinero: { nombre: di('Dinero', 'Dirua') },
  ninguno: { nombre: di('Sin marcador', 'Markagailurik ez') },
};

const ZONA = 'Europe/Madrid';
const fecha = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: ZONA });
const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: ZONA });
const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });
export const horaDe = (t: number) => hora.format(t);

// No todos los navegadores saben fechas en euskera, así que las ponemos nosotros.
const ASTEGUNAK = ['Igandea', 'Astelehena', 'Asteartea', 'Asteazkena', 'Osteguna', 'Ostirala', 'Larunbata'];
const HILAK = ['urtarrilak', 'otsailak', 'martxoak', 'apirilak', 'maiatzak', 'ekainak', 'uztailak', 'abuztuak', 'irailak', 'urriak', 'azaroak', 'abenduak'];
function dataEuskaraz(t: number) {
  const [d, m, a] = dia.format(t).split('/').map(Number);
  return { asteguna: ASTEGUNAK[new Date(Date.UTC(a, m - 1, d)).getUTCDay()], data: `${HILAK[m - 1]} ${d}` };
}
const mayuscula = (s: string) => s[0].toUpperCase() + s.slice(1);

export function fechaRelativa(t: number, ahora: number) {
  if (dia.format(t) === dia.format(ahora)) return di('Hoy', 'Gaur');
  if (dia.format(t) === dia.format(ahora - 864e5)) return di('Ayer', 'Atzo');
  const { asteguna, data } = dataEuskaraz(t);
  return di(mayuscula(fecha.format(t)), `${asteguna}, ${data}`);
}
/** "6 de enero, 23:59" o "Urtarrilak 6, 23:59". */
export const diaYHora = (t: number) => {
  const f = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: ZONA });
  return `${di(f.format(t), mayuscula(dataEuskaraz(t).data))}, ${horaDe(t)}`;
};

export function lista(nombres: string[]) {
  if (nombres.length < 2) return nombres.join('');
  const ultimo = nombres.at(-1)!;
  return `${nombres.slice(0, -1).join(', ')} ${di(/^(i|hi(?!e))/i.test(ultimo) ? 'e' : 'y', 'eta')} ${ultimo}`;
}

export const campeon = (a: Atleta) => di(
  `${g(a.trato, 'Campeón', 'Campeona', 'Oro olímpico')} de las Olimpiadas Basapaga`,
  'Basapaga Olinpiadetako txapelduna',
);
export const gana = (nombre: string) => di(`Gana ${nombre}`, `${nork(nombre)} irabazi du`);
