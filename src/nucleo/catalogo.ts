import type { Marcador, TipoPrueba } from './tipos';

export interface Plantilla { nombre: string; emoji: string; descripcion: string; tipo: TipoPrueba; marcador: Marcador }

const p = (nombre: string, emoji: string, tipo: TipoPrueba, marcador: Marcador, descripcion: string): Plantilla => ({ nombre, emoji, tipo, marcador, descripcion });

/** Las cinco con las que arrancan las olimpiadas. */
export const INICIALES: Plantilla[] = [
  p('FIFA', '⚽', 'liguilla', 'goles', 'Un partido por pareja. El que deje el mando pegajoso, descalificado.'),
  p('Ajedrez', '♟️', 'liguilla', 'ninguno', 'Una partida por pareja. Pieza tocada, pieza movida. Y sin suspirar.'),
  p('Ping pong', '🏓', 'liguilla', 'sets', 'Un partido por pareja, se apuntan los sets. La mesa del salón es reglamentaria.'),
  p('Rummikub', '🔢', 'conjunta', 'puntos', 'Todos a la vez. Prohibido esconder comodines en la manga.'),
  p('Monopoly', '🎩', 'conjunta', 'dinero', 'Todos a la vez. La banca siempre vigila. Las amistades, por su cuenta y riesgo.'),
];

/** Catálogo para añadir más pruebas de un toque. Amplíalo cuanto quieras. */
export const CATALOGO: Plantilla[] = [
  p('Mario Kart', '🏎️', 'conjunta', 'puntos', 'Una copa con todos. El caparazón azul es legal. Y cruel.'),
  p('Dardos', '🎯', 'conjunta', 'puntos', 'Todos a la vez. Cualquier daño al gotelé lo paga el autor.'),
  p('Parchís', '🎲', 'conjunta', 'ninguno', 'Todos a la vez. Comer veinte y contar veinte, sin rencor.'),
  p('Uno', '🃏', 'conjunta', 'puntos', 'Todos a la vez. Se canta «¡UNO!» con la boca vacía de polvorón.'),
  p('Bolos', '🎳', 'conjunta', 'puntos', 'Una partida todos juntos. Las barreras infantiles restan dignidad.'),
  p('Futbolín', '🥅', 'liguilla', 'goles', 'Uno contra uno. Sin ruleta, que nos conocemos.'),
  p('Billar', '🎱', 'liguilla', 'ninguno', 'Una partida por pareja. Meter la negra antes de tiempo, derrota.'),
  p('Pulso', '💪', 'liguilla', 'ninguno', 'Uno contra uno. Codo en la mesa y sin morder.'),
  p('Trivial', '🧠', 'conjunta', 'puntos', 'Todos a la vez. Consultar el móvil es dopaje.'),
  p('Karaoke', '🎤', 'conjunta', 'puntos', 'Actuación individual. Los vecinos también puntúan.'),
  p('Cartas', '♠️', 'conjunta', 'puntos', 'Brisca, chinchón o lo que se tercie. Las señas, solo de tráfico.'),
  p('Mus', '♣️', 'liguilla', 'ninguno', 'Uno contra uno. Mentir con los ojos está permitido. Con las cartas, no.'),
  p('Petanca', '🪨', 'conjunta', 'puntos', 'Todos a la vez. El metro lo pone la organización.'),
  p('Damas', '⚫', 'liguilla', 'ninguno', 'Una partida por pareja. Comer es obligatorio, como en casa de la abuela.'),
  p('Tenis', '🎾', 'liguilla', 'sets', 'Un partido por pareja. Los gemidos, con moderación.'),
  p('Baloncesto', '🏀', 'liguilla', 'puntos', 'Uno contra uno a una canasta. Falta personal no es un insulto.'),
  p('Wii Sports', '🎮', 'conjunta', 'puntos', 'Todos a la vez. Correa del mando puesta, por la tele.'),
  p('Catan', '🐑', 'conjunta', 'puntos', 'Todos a la vez. Cambio oveja por cualquier cosa.'),
  p('Cocina', '👨‍🍳', 'conjunta', 'puntos', 'Cada uno un plato. El jurado come primero.'),
];

export const EMOJIS = ['⚽', '♟️', '🏓', '🔢', '🎩', '🏎️', '🎯', '🎲', '🃏', '🎳', '🥅', '🎱', '💪', '🧠', '🎤', '♠️', '🎾', '🏀', '🏐', '🏸', '⛳', '🎮', '🕹️', '🐑', '🧩', '🏊', '🚴', '🏃', '⛷️', '🛷', '🥊', '🤸', '🍗', '🍺', '🎸', '🎨', '📸', '🪑', '🎄', '⭐'];
