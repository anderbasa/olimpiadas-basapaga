import type * as Escrituras from './escrituras';

/**
 * Todo lo que se puede guardar. Firestore pesa más que el resto de la app junta, así que
 * se carga aparte: aquí solo están los nombres, y el trabajo de verdad lo hace escrituras.ts.
 */
export type { DatosPrueba, NuevoResultado } from './escrituras';

/** Error con un mensaje pensado para enseñarlo en pantalla. */
export class Aviso extends Error {}
export const PASOS = ['apertura', 'bronce', 'plata', 'oro', 'premio', 'castigo', 'final'] as const;

const diferida = <K extends keyof typeof Escrituras>(k: K) =>
  (async (...datos: unknown[]) => ((await import('./escrituras'))[k] as (...d: unknown[]) => unknown)(...datos)) as unknown as (typeof Escrituras)[K];

export const crearSala = diferida('crearSala');
export const guardarAtleta = diferida('guardarAtleta');
export const inaugurar = diferida('inaugurar');
export const crearPrueba = diferida('crearPrueba');
export const crearDesempate = diferida('crearDesempate');
export const editarPrueba = diferida('editarPrueba');
export const borrarPrueba = diferida('borrarPrueba');
export const cerrarPrueba = diferida('cerrarPrueba');
export const alternarExencion = diferida('alternarExencion');
export const alternarComodin = diferida('alternarComodin');
export const guardarResultado = diferida('guardarResultado');
export const borrarResultado = diferida('borrarResultado');
export const aplicarFechaLimite = diferida('aplicarFechaLimite');
export const abrirVotacion = diferida('abrirVotacion');
export const proponer = diferida('proponer');
export const votar = diferida('votar');
export const lanzarCeremonia = diferida('lanzarCeremonia');
export const irAlPaso = diferida('irAlPaso');
export const terminarCeremonia = diferida('terminarCeremonia');
export const reabrirOlimpiadas = diferida('reabrirOlimpiadas');
export const reiniciar = diferida('reiniciar');
