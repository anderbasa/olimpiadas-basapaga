import { useSyncExternalStore } from 'react';
import { IDS, type AtletaId, type TipoPropuesta } from '../nucleo/tipos';
import { idioma } from '../nucleo/idioma';
import { instalada } from './entorno';

/** Preferencias guardadas en este dispositivo. */
const oyentes = new Set<() => void>();
const leer = (k: string) => {
  try { return localStorage.getItem(`basapaga:${k}`); } catch { return null; }
};
const escribir = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(`basapaga:${k}`);
    else localStorage.setItem(`basapaga:${k}`, v);
  } catch { /* modo privado sin almacenamiento */ }
  oyentes.forEach((f) => f());
};
const suscribir = (f: () => void) => {
  oyentes.add(f);
  window.addEventListener('storage', f);
  return () => { oyentes.delete(f); window.removeEventListener('storage', f); };
};
const useClave = (k: string) => useSyncExternalStore(suscribir, () => leer(k));

/**
 * Código de la sala: viaja detrás de la almohadilla, que el navegador nunca envía al servidor.
 * Cuando ya has dicho quién eres, la dirección lo lleva al final (#codigo.a1). Es por el iPhone: la app de
 * la pantalla de inicio no comparte memoria con Safari y, si no, al estrenar el icono preguntaría otra vez.
 */
const DIRECCION = /^([\w-]{6,80})(?:\.(a[1-4]))?$/;
const partes = (texto: string) => DIRECCION.exec(texto.trim().split('#').at(-1)!.trim());
/** El código que hay en un enlace pegado, o en el código a secas. */
export const codigoDe = (texto: string) => partes(texto)?.[1] ?? null;
const recogerEnlace = () => {
  const [, codigo, quien] = partes(decodeURIComponent(location.hash.slice(1))) ?? [];
  if (!codigo) return;
  if (codigo !== leer('codigo')) escribir('codigo', codigo);
  // Solo se hace caso desde el icono: si alguien copia su dirección y la manda, quien la abra no pasa a ser él.
  if (quien && !leer('yo') && instalada()) escribir('yo', quien);
};
recogerEnlace();
window.addEventListener('hashchange', recogerEnlace);

const base = new URL(import.meta.env.BASE_URL, location.origin).href;
export const enlaceMovil = (codigo: string) => `${base}#${codigo}`;
export const enlaceTv = (codigo: string) => `${base}tv/${idioma === 'es' ? '?idioma=es' : ''}#${codigo}`;
/** Deja siempre el código y el atleta en la dirección: así "Añadir a pantalla de inicio" en iPhone los conserva. */
export const fijarEnlace = (codigo: string, yo: AtletaId | null = null) => {
  const final = yo ? `${codigo}.${yo}` : codigo;
  if (location.hash.slice(1) !== final) history.replaceState(history.state, '', `${location.pathname}${location.search}#${final}`);
};

export const useCodigo = () => useClave('codigo');
export const guardarCodigo = (c: string | null) => escribir('codigo', c);
export const codigoNuevo = () => {
  const letras = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => letras[n % letras.length]).join('');
};

export const useYo = (): AtletaId | null => {
  const v = useClave('yo');
  return IDS.includes(v as AtletaId) ? (v as AtletaId) : null;
};
export const guardarYo = (a: AtletaId | null) => {
  escribir('yo', a);
  // Que el navegador no lo borre por falta de sitio. Firefox lo preguntaría con una ventana: ahí no.
  if (a && !/firefox/i.test(navigator.userAgent)) void navigator.storage?.persist?.().catch(() => {});
};

export const ponerBandera = (k: string, v = true) => escribir(k, v ? '1' : null);
export const tieneBandera = (k: string) => leer(k) === '1';

export const leerJson = <T,>(k: string, porDefecto: T): T => {
  try { return (JSON.parse(leer(k) ?? 'null') as T) ?? porDefecto; } catch { return porDefecto; }
};
export const guardarJson = (k: string, v: unknown) => escribir(k, JSON.stringify(v));

/** Lo que tú has propuesto y votado. Solo vive en tu móvil, porque en la base de datos es secreto. */
export interface MisVotos {
  propuse: Partial<Record<TipoPropuesta, { id: string; texto: string }>>;
  vote: Partial<Record<TipoPropuesta, string>>;
}
const claveVotos = (sala: string, yo: AtletaId) => `votos:${sala}:${yo}`;
const interpretar = (crudo: string | null): MisVotos => {
  try { return { propuse: {}, vote: {}, ...JSON.parse(crudo ?? '{}') }; } catch { return { propuse: {}, vote: {} }; }
};
export const useMisVotos = (sala: string, yo: AtletaId | null) => interpretar(useClave(yo ? claveVotos(sala, yo) : 'nadie'));
export const guardarMisVotos = (sala: string, yo: AtletaId, cambio: (v: MisVotos) => void) => {
  const v = interpretar(leer(claveVotos(sala, yo)));
  cambio(v);
  guardarJson(claveVotos(sala, yo), v);
};
