/**
 * Declinaciones: en euskera el nombre cambia según su papel en la frase.
 * Leo → Leok, Leori, Leoren. Martin → Martinek, Martini. Oskar → Oskarrek, Oskarri.
 */
const VOCAL = /[aeiouyáéíóúàèìòùü]$/i;
const LETRA = /\p{L}$/u;

function declinar(nombre: string, trasVocal: string, trasConsonante: string) {
  const n = nombre.trim();
  if (!LETRA.test(n)) return `${n}-${trasVocal}`; // acaba en número o emoji
  if (VOCAL.test(n)) return n + trasVocal;
  return (/[^r]r$/i.test(n) ? `${n}r` : n) + trasConsonante;
}
/** Quién hace la acción: Leok, Oskarrek. */
export const nork = (n: string) => declinar(n, 'k', 'ek');
/** A quién: Leori, Oskarri. */
export const nori = (n: string) => declinar(n, 'ri', 'i');
/** De quién: Leoren, Oskarren. */
export const noren = (n: string) => declinar(n, 'ren', 'en');
/** Para quién: Leorentzat, Oskarrentzat. */
export const norentzat = (n: string) => `${noren(n)}tzat`;

/** En qué juego. Los que no conocemos van entre comillas, que así nunca se declina mal. */
const JUEGOS: Record<string, string> = {
  fifa: 'FIFAn', xakea: 'xakean', 'ping-ponga': 'ping-pongean', rummikub: 'Rummikuben', monopoly: 'Monopolyn',
  'mario kart': 'Mario Karten', dardoak: 'dardoetan', partxisa: 'partxisean', uno: 'Unon', bowlinga: 'bowlingean',
  'mahai-futbola': 'mahai-futbolean', billarra: 'billarrean', 'beso-borroka': 'beso-borrokan', triviala: 'Trivialean',
  karaokea: 'karaokean', kartak: 'kartetan', musa: 'musean', petanka: 'petankan', damak: 'dametan', tenisa: 'tenisean',
  saskibaloia: 'saskibaloian', 'wii sports': 'Wii Sportsen', catan: 'Catanen', sukaldaritza: 'sukaldaritzan',
};
export const non = (juego: string) => JUEGOS[juego.trim().toLowerCase()] ?? `«${juego.trim()}» proban`;
