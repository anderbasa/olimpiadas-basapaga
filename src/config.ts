/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  REGLAS DE LAS OLIMPIADAS BASAPAGA                               ║
 * ║  Todo lo que quizá quieras cambiar está en este archivo.         ║
 * ║  Edítalo, guarda y sube el cambio: la web se actualiza sola.     ║
 * ╚══════════════════════════════════════════════════════════════════╝
 */
import { di } from './nucleo/idioma';

export const CONFIG = {
  nombre: di('Olimpiadas Basapaga', 'Basapaga Olinpiadak'),
  edicion: di('Navidades 2026-2027', '2026-2027ko Gabonak'),

  /** Puntos olímpicos por puesto en cada prueba: 1º, 2º, 3º y 4º. */
  puntosPorPuesto: [10, 7, 5, 3],

  /** Puntos dentro de una liguilla 1 vs 1. */
  liguilla: { victoria: 3, empate: 1, derrota: 0 },

  /**
   * Desempate dentro de una liguilla, en orden. Puedes cambiar el orden o quitar alguno:
   *   'directo'    → puntos en los partidos entre los empatados
   *   'diferencia' → goles/puntos a favor menos en contra
   *   'favor'      → goles/puntos a favor
   * Si todo sigue igual, comparten puesto.
   */
  desempates: ['directo', 'diferencia', 'favor'] as ('directo' | 'diferencia' | 'favor')[],

  /** Por cuánto multiplica el comodín los puntos olímpicos. */
  multiplicadorComodin: 2,

  /** Fecha límite. El "+01:00" es la hora peninsular en invierno. */
  fechaLimite: '2027-01-06T23:59:59+01:00',

  /** Desde cuándo sale el aviso con los partidos que faltan. */
  avisoDesde: '2027-01-03T00:00:00+01:00',

  /** Segundos que dura cada pantalla del modo TV. */
  segundosPorPantallaTv: 15,

  /** Requisitos de algunos logros. */
  logros: {
    rachaVictorias: 3,
    rachaDerrotas: 3,
    empatesParaPacificador: 2,
    pruebasConMedalla: 3,
    pruebasUltimo: 3,
    pruebasBestiaNegra: 3,
    /** Diferencia para "Apisonadora" según lo que se cuente en la prueba. */
    paliza: { goles: 4, sets: 3, puntos: 10, dinero: 1000 },
  },
};
