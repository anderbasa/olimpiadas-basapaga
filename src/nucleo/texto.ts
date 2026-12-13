import type { Atleta, Marcador, Medalla, Trato } from './tipos';

export const g = (t: Trato | undefined, m: string, f: string, n: string) => (t === 'm' ? m : t === 'f' ? f : n);

export const ordinal = (n: number) => `${n}º`;
export const MEDALLA: Record<Medalla, string> = { oro: 'Oro', plata: 'Plata', bronce: 'Bronce' };

const num = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' as unknown as boolean });
export const puntos = (n: number) => num.format(Math.round(n * 100) / 100);
export const plural = (n: number, uno: string, varios: string) => `${puntos(n)} ${Math.abs(n) === 1 ? uno : varios}`;

export const UNIDAD: Record<Marcador, { nombre: string; uno: string; varios: string }> = {
  goles: { nombre: 'Goles', uno: 'gol', varios: 'goles' },
  sets: { nombre: 'Sets', uno: 'set', varios: 'sets' },
  puntos: { nombre: 'Puntos', uno: 'punto', varios: 'puntos' },
  dinero: { nombre: 'Dinero', uno: 'euro', varios: 'euros' },
  ninguno: { nombre: 'Sin marcador', uno: '', varios: '' },
};

const fecha = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Madrid' });
const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Europe/Madrid' });
const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
export function fechaRelativa(t: number, ahora: number) {
  if (dia.format(t) === dia.format(ahora)) return 'Hoy';
  if (dia.format(t) === dia.format(ahora - 864e5)) return 'Ayer';
  const s = fecha.format(t);
  return s[0].toUpperCase() + s.slice(1);
}
export const horaDe = (t: number) => hora.format(t);

export function lista(nombres: string[]) {
  if (nombres.length < 2) return nombres.join('');
  const ultimo = nombres.at(-1)!;
  return `${nombres.slice(0, -1).join(', ')} ${/^(i|hi(?!e))/i.test(ultimo) ? 'e' : 'y'} ${ultimo}`;
}

export const campeon = (a: Atleta) => g(a.trato, 'Campeón', 'Campeona', 'Oro olímpico');
export const ultimo = (a: Atleta) => g(a.trato, 'El último', 'La última', 'En último lugar');
