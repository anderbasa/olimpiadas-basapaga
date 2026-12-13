import { calcularPruebas, clave, type PruebaCalculada } from './clasificacion';
import { IDS, type AtletaId, type Datos, type Medalla } from './tipos';
import { di } from './idioma';

export interface Aporte {
  pc: PruebaCalculada;
  puesto: number;
  base: number;
  extra: number;
  medalla: Medalla | null;
  provisional: boolean;
}
export interface FilaGeneral {
  atleta: AtletaId;
  puesto: number;
  puntos: number;
  base: number;
  extra: number;
  medallas: Record<Medalla, number>;
  aportes: Aporte[];
}
export interface General {
  filas: FilaGeneral[];
  /** Grupos con los mismos puntos que ninguna prueba de desempate ha resuelto todavía. */
  empates: AtletaId[][];
}

/**
 * Separa un grupo empatado a puntos usando las pruebas de desempate ya cerradas
 * que se jugaron exactamente entre esos atletas.
 */
function resolverEmpate(grupo: FilaGeneral[], desempates: PruebaCalculada[]): FilaGeneral[][] {
  if (grupo.length < 2) return [grupo];
  const ids = grupo.map((f) => f.atleta).sort().join();
  for (const d of desempates) {
    if ([...d.prueba.desempate!].sort().join() !== ids) continue;
    const puestos = new Map(d.clasificacion.map((f) => [f.atleta, f.puesto]));
    const valores = [...new Set(puestos.values())].sort((a, b) => a - b);
    if (valores.length < 2) continue; // el desempate acabó en empate: hará falta otro
    return valores.flatMap((v) => resolverEmpate(grupo.filter((f) => puestos.get(f.atleta) === v), desempates));
  }
  return [grupo];
}

export function calcularGeneral(pcs: PruebaCalculada[], directo = false): General {
  const filas: FilaGeneral[] = IDS.map((atleta) => {
    const f: FilaGeneral = { atleta, puesto: 1, puntos: 0, base: 0, extra: 0, medallas: { oro: 0, plata: 0, bronce: 0 }, aportes: [] };
    for (const pc of pcs) {
      if (pc.prueba.desempate) continue;
      const provisional = pc.estado === 'en_juego';
      if (pc.estado !== 'cerrada' && !(directo && provisional)) continue;
      const suya = pc.clasificacion.find((c) => c.atleta === atleta);
      if (!suya) continue;
      f.base += suya.base;
      f.extra += suya.extra;
      if (suya.medalla && !provisional) f.medallas[suya.medalla]++;
      f.aportes.push({ pc, puesto: suya.puesto, base: suya.base, extra: suya.extra, medalla: provisional ? null : suya.medalla, provisional });
    }
    f.puntos = f.base + f.extra;
    return f;
  });

  const desempates = pcs.filter((p) => p.prueba.desempate && p.estado === 'cerrada');
  const porPuntos = new Map<number, FilaGeneral[]>();
  for (const f of filas) porPuntos.set(clave(f.puntos), [...(porPuntos.get(clave(f.puntos)) ?? []), f]);
  const grupos = [...porPuntos.entries()].sort((a, b) => b[0] - a[0]).flatMap(([, g]) => resolverEmpate(g, desempates));

  let puesto = 1;
  for (const g of grupos) {
    for (const f of g) f.puesto = puesto;
    puesto += g.length;
  }
  return { filas: grupos.flat(), empates: grupos.filter((g) => g.length > 1).map((g) => g.map((f) => f.atleta)) };
}

export interface FilaMedallero {
  atleta: AtletaId;
  puesto: number;
  oro: number; plata: number; bronce: number; total: number;
}
export function calcularMedallero(general: General): FilaMedallero[] {
  const filas = general.filas.map(({ atleta, medallas: m }) => ({ atleta, puesto: 0, ...m, total: m.oro + m.plata + m.bronce }));
  const valor = (f: (typeof filas)[number]) => f.oro * 10000 + f.plata * 100 + f.bronce;
  filas.sort((a, b) => valor(b) - valor(a));
  filas.forEach((f, i) => { f.puesto = i && valor(f) === valor(filas[i - 1]) ? filas[i - 1].puesto : i + 1; });
  return filas;
}

/** Los datos tal y como estaban en el momento `t`. */
export function instantanea(d: Datos, t: number): Datos {
  const vigente = (x: number | null) => (x !== null && x <= t ? x : null);
  return {
    ...d,
    sala: { ...d.sala, cierre: vigente(d.sala.cierre) },
    pruebas: d.pruebas.map((p) => ({ ...p, cerradaEn: vigente(p.cerradaEn) })),
    resultados: d.resultados.filter((r) => r.creado <= t),
  };
}

/** Momentos en los que algo cambió: resultados y cierres. */
export function hitos(d: Datos): number[] {
  const t = [...d.resultados.map((r) => r.creado), ...d.pruebas.map((p) => p.cerradaEn), d.sala.cierre];
  return [...new Set(t.filter((x): x is number => x !== null))].sort((a, b) => a - b);
}

/** Puestos ganados (+) o perdidos (−) desde el último cambio. */
export function movimientos(d: Datos, pcs: PruebaCalculada[], actual: General, directo: boolean): Record<AtletaId, number> {
  const cero = { a1: 0, a2: 0, a3: 0, a4: 0 };
  const tiempos = directo
    ? hitos(d)
    : pcs.filter((p) => p.estado === 'cerrada').map((p) => p.cerradaEn!);
  if (!tiempos.length) return cero;
  const antes = calcularGeneral(calcularPruebas(instantanea(d, Math.max(...tiempos) - 1)), directo);
  if (antes.filas.every((f) => f.puntos === 0)) return cero;
  for (const f of actual.filas) cero[f.atleta] = antes.filas.find((x) => x.atleta === f.atleta)!.puesto - f.puesto;
  return cero;
}

/** Puntos oficiales acumulados tras cada prueba cerrada, para el gráfico de evolución. */
export function evolucion(pcs: PruebaCalculada[]): { pc: PruebaCalculada; puntos: Record<AtletaId, number> }[] {
  const acumulado: Record<AtletaId, number> = { a1: 0, a2: 0, a3: 0, a4: 0 };
  return pcs
    .filter((p) => p.estado === 'cerrada' && !p.prueba.desempate)
    .sort((a, b) => a.cerradaEn! - b.cerradaEn!)
    .map((pc) => {
      for (const f of pc.clasificacion) acumulado[f.atleta] += f.base + f.extra;
      return { pc, puntos: { ...acumulado } };
    });
}

export interface Situacion {
  pruebas: PruebaCalculada[];
  /** Pruebas normales que siguen abiertas. */
  abiertas: PruebaCalculada[];
  desempatesAbiertos: PruebaCalculada[];
  /** Empates que necesitan una prueba de desempate (solo cuando ya está todo lo demás cerrado). */
  empatesPendientes: AtletaId[][];
  listaParaCeremonia: boolean;
}
export function situacion(pcs: PruebaCalculada[], oficial: General): Situacion {
  const normales = pcs.filter((p) => !p.prueba.desempate);
  const abiertas = normales.filter((p) => p.estado === 'pendiente' || p.estado === 'en_juego');
  const desempatesAbiertos = pcs.filter((p) => p.prueba.desempate && (p.estado === 'pendiente' || p.estado === 'en_juego'));
  const hayAlgo = normales.some((p) => p.estado === 'cerrada');
  const enMarcha = new Set(desempatesAbiertos.map((p) => [...p.prueba.desempate!].sort().join()));
  const empatesPendientes = !abiertas.length && hayAlgo ? oficial.empates.filter((g) => !enMarcha.has([...g].sort().join())) : [];
  return {
    pruebas: pcs, abiertas, desempatesAbiertos, empatesPendientes,
    listaParaCeremonia: hayAlgo && !abiertas.length && !desempatesAbiertos.length && !oficial.empates.length,
  };
}

/** Comodines x2: uno por cada exención, menos los que ya están puestos en otra prueba. */
export function comodines(d: Datos, a: AtletaId) {
  const ganados = d.pruebas.filter((p) => !p.desempate && p.exentos.includes(a));
  const usados = d.pruebas.filter((p) => !p.desempate && p.comodines.includes(a));
  return { ganados, usados, disponibles: ganados.length - usados.length };
}

/** Motivo por el que no se puede poner el comodín ahí, o null si se puede. */
export function impedimentoComodin(d: Datos, p: Prueba, a: AtletaId): string | null {
  if (p.desempate) return di('En los desempates no hay comodines', 'Desenpateetan ez dago komodinik');
  if (p.exentos.includes(a)) return di('Está exento en esta prueba', 'Libre dago proba honetan');
  if (p.comodines.includes(a)) return di('Ya tiene un x2 aquí', 'Badu x2 bat hemen');
  if (haJugado(d, p.id, a)) return di('Ya ha jugado aquí: bloqueado', 'Jokatu du jada hemen: blokeatuta');
  if (p.cerradaEn || d.sala.cierre) return di('La prueba ya está cerrada', 'Proba itxita dago jada');
  if (comodines(d, a).disponibles < 1) return di('No le quedan comodines', 'Ez zaio komodinik geratzen');
  return null;
}
export const haJugado = (d: Datos, prueba: string, a: AtletaId) =>
  d.resultados.some((r) => r.prueba === prueba && (r.clase === 'duelo' ? r.jugadores.includes(a) : r.orden.includes(a)));

type Prueba = Datos['pruebas'][number];
