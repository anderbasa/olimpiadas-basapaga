import { idConjunta, idDuelo } from '../../src/nucleo/clasificacion';
import type { AtletaId, Conjunta, Datos, Duelo, Prueba } from '../../src/nucleo/tipos';

let reloj = 1000;
export const reiniciarReloj = () => { reloj = 1000; };
export const tic = () => ++reloj;

export const prueba = (id: string, x: Partial<Prueba> = {}): Prueba => ({
  id, nombre: id, emoji: '⚽', descripcion: '', tipo: 'liguilla', marcador: 'goles', orden: 0,
  exentos: [], comodines: [], cerradaEn: null, desempate: null, creada: 0, ...x,
});
export const duelo = (p: string, a: AtletaId, b: AtletaId, ga: number, gb: number): Duelo => {
  const [x, y] = a < b ? [a, b] : [b, a];
  const m: [number, number] = a < b ? [ga, gb] : [gb, ga];
  return {
    id: idDuelo(p, a, b), clase: 'duelo', prueba: p, jugadores: [x, y], marcador: m,
    ganador: m[0] === m[1] ? 'tablas' : m[0] > m[1] ? x : y, autor: 'a1', creado: tic(), editado: null, editadoPor: null,
  };
};
export const conjunta = (p: string, orden: AtletaId[]): Conjunta => ({
  id: idConjunta(p), clase: 'conjunta', prueba: p, orden, puntuacion: null, autor: 'a1', creado: tic(), editado: null, editadoPor: null,
});
export const datos = (pruebas: Prueba[], resultados: Datos['resultados'] = [], cierre: number | null = null): Datos => ({
  sala: { fase: 'juego', configurada: true, cierre },
  atletas: (['a1', 'a2', 'a3', 'a4'] as const).map((id, i) => ({ id, nombre: ['Ana', 'Beto', 'Cris', 'Dani'][i], apodo: '', trato: 'n', color: 'azul' })),
  pruebas, resultados,
});
