import { di } from './idioma';
import type { Marcador, Prueba, TipoPrueba } from './tipos';

export interface Plantilla { nombre: string; emoji: string; descripcion: string; tipo: TipoPrueba; marcador: Marcador }
type Texto = [nombre: string, descripcion: string];

const conocidas: { es: Texto; eu: Texto }[] = [];
const p = (emoji: string, tipo: TipoPrueba, marcador: Marcador, es: Texto, eu: Texto): Plantilla => {
  conocidas.push({ es, eu });
  const [nombre, descripcion] = di(es, eu);
  return { nombre, emoji, tipo, marcador, descripcion };
};

/** Las cinco con las que arrancan las olimpiadas. */
export const INICIALES: Plantilla[] = [
  p('⚽', 'liguilla', 'goles',
    ['FIFA', 'Un partido por pareja. El que deje el mando pegajoso, descalificado.'],
    ['FIFA', 'Partida bat bikoteko. Agintea itsaskor uzten duena, kanpora.']),
  p('♟️', 'liguilla', 'ninguno',
    ['Ajedrez', 'Una partida por pareja. Pieza tocada, pieza movida. Y sin suspirar.'],
    ['Xakea', 'Partida bat bikoteko. Ukitutako pieza, mugitutako pieza. Eta hasperenik ez.']),
  p('🏓', 'liguilla', 'sets',
    ['Ping pong', 'Un partido por pareja, se apuntan los sets. La mesa del salón es reglamentaria.'],
    ['Ping-ponga', 'Partida bat bikoteko; setak apuntatzen dira. Egongelako mahaia araudizkoa da.']),
  p('🔢', 'conjunta', 'puntos',
    ['Rummikub', 'Todos a la vez. Prohibido esconder comodines en la manga.'],
    ['Rummikub', 'Denak batera. Debekatuta dago komodinak mahukan ezkutatzea.']),
  p('🎩', 'conjunta', 'dinero',
    ['Monopoly', 'Todos a la vez. La banca siempre vigila. Las amistades, por su cuenta y riesgo.'],
    ['Monopoly', 'Denak batera. Bankua beti zelatan. Adiskidetasunak, nork bere ardurapean.']),
];

/** Catálogo para añadir más pruebas de un toque. Amplíalo cuanto quieras. */
export const CATALOGO: Plantilla[] = [
  p('🏎️', 'conjunta', 'puntos',
    ['Mario Kart', 'Una copa con todos. El caparazón azul es legal. Y cruel.'],
    ['Mario Kart', 'Kopa bat denak batera. Oskol urdina legezkoa da. Eta krudela.']),
  p('🎯', 'conjunta', 'puntos',
    ['Dardos', 'Todos a la vez. Cualquier daño al gotelé lo paga el autor.'],
    ['Dardoak', 'Denak batera. Paretari egindako kaltea egileak ordainduko du.']),
  p('🎲', 'conjunta', 'ninguno',
    ['Parchís', 'Todos a la vez. Comer una y contar veinte, sin rencor.'],
    ['Partxisa', 'Denak batera. Bat jan eta hogei kontatu, gorrotorik gabe.']),
  p('🃏', 'conjunta', 'puntos',
    ['Uno', 'Todos a la vez. Se canta «¡UNO!» con la boca vacía de polvorón.'],
    ['Uno', 'Denak batera. «UNO!» oihukatu behar da, ahoa polboroiz beteta eduki gabe.']),
  p('🎳', 'conjunta', 'puntos',
    ['Bolos', 'Una partida todos juntos. Las barreras infantiles restan dignidad.'],
    ['Bowlinga', 'Partida bat denak batera. Haurrentzako hesiek duintasuna kentzen dute.']),
  p('🥅', 'liguilla', 'goles',
    ['Futbolín', 'Uno contra uno. Sin ruleta, que nos conocemos.'],
    ['Mahai-futbola', 'Buruz buru. Erruletarik ez, elkar ondo ezagutzen dugu eta.']),
  p('🎱', 'liguilla', 'ninguno',
    ['Billar', 'Una partida por pareja. Meter la negra antes de tiempo, derrota.'],
    ['Billarra', 'Partida bat bikoteko. Bola beltza garaia baino lehen sartzea, porrota.']),
  p('💪', 'liguilla', 'ninguno',
    ['Pulso', 'Uno contra uno. Codo en la mesa y sin morder.'],
    ['Beso-borroka', 'Buruz buru. Ukondoa mahaian eta hozkarik ez.']),
  p('🧠', 'conjunta', 'puntos',
    ['Trivial', 'Todos a la vez. Consultar el móvil es dopaje.'],
    ['Triviala', 'Denak batera. Mugikorra begiratzea dopina da.']),
  p('🎤', 'conjunta', 'puntos',
    ['Karaoke', 'Actuación individual. Los vecinos también puntúan.'],
    ['Karaokea', 'Banakako emanaldia. Bizilagunek ere puntuatzen dute.']),
  p('♠️', 'conjunta', 'puntos',
    ['Cartas', 'Brisca, chinchón o lo que se tercie. Las señas, solo de tráfico.'],
    ['Kartak', 'Briska, txintxona edo nahi duzuena. Keinuak, trafikokoak bakarrik.']),
  p('♣️', 'liguilla', 'ninguno',
    ['Mus', 'Uno contra uno. Mentir con los ojos está permitido. Con las cartas, no.'],
    ['Musa', 'Buruz buru. Begiekin gezurra esatea zilegi da. Kartekin, ez.']),
  p('🪨', 'conjunta', 'puntos',
    ['Petanca', 'Todos a la vez. El metro lo pone la organización.'],
    ['Petanka', 'Denak batera. Metroa antolakuntzak jartzen du.']),
  p('⚫', 'liguilla', 'ninguno',
    ['Damas', 'Una partida por pareja. Comer es obligatorio, como en casa de la abuela.'],
    ['Damak', 'Partida bat bikoteko. Jatea nahitaezkoa da, amonaren etxean bezala.']),
  p('🎾', 'liguilla', 'sets',
    ['Tenis', 'Un partido por pareja. Los gemidos, con moderación.'],
    ['Tenisa', 'Partida bat bikoteko. Intziriak, neurrian.']),
  p('🏀', 'liguilla', 'puntos',
    ['Baloncesto', 'Uno contra uno a una canasta. Falta personal no es un insulto.'],
    ['Saskibaloia', 'Buruz buru, saski bakarrera. Falta pertsonala ez da iraina.']),
  p('🎮', 'conjunta', 'puntos',
    ['Wii Sports', 'Todos a la vez. Correa del mando puesta, por la tele.'],
    ['Wii Sports', 'Denak batera. Agintearen uhala jarrita, telebistaren onerako.']),
  p('🐑', 'conjunta', 'puntos',
    ['Catan', 'Todos a la vez. Cambio oveja por cualquier cosa.'],
    ['Catan', 'Denak batera. Ardi bat ematen dut edozeren truke.']),
  p('👨‍🍳', 'conjunta', 'puntos',
    ['Cocina', 'Cada uno un plato. El jurado come primero.'],
    ['Sukaldaritza', 'Plater bana. Epaimahaiak jaten du lehenengo.']),
];

/** Las pruebas del catálogo se ven en el idioma de cada uno, se guardaran en el que se guardaran. */
export function enIdioma<T extends Pick<Prueba, 'nombre' | 'descripcion'>>(x: T): T {
  const c = conocidas.find((k) => k.es[0] === x.nombre || k.eu[0] === x.nombre);
  if (!c) return x;
  const suya = x.descripcion === c.es[1] || x.descripcion === c.eu[1];
  const [nombre, descripcion] = di(c.es, c.eu);
  return { ...x, nombre, descripcion: suya ? descripcion : x.descripcion };
}

export const EMOJIS = ['⚽', '♟️', '🏓', '🔢', '🎩', '🏎️', '🎯', '🎲', '🃏', '🎳', '🥅', '🎱', '💪', '🧠', '🎤', '♠️', '🎾', '🏀', '🏐', '🏸', '⛳', '🎮', '🕹️', '🐑', '🧩', '🏊', '🚴', '🏃', '⛷️', '🛷', '🥊', '🤸', '🍗', '🍺', '🎸', '🎨', '📸', '🪑', '🎄', '⭐'];
