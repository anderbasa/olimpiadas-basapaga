import { CONFIG } from '../config';
import { IDS, type AtletaId, type Conjunta, type Datos, type Duelo, type Medalla, type Prueba, type Resultado } from './tipos';

export interface Enfrentamiento {
  id: string;
  prueba: Prueba;
  jugadores: [AtletaId, AtletaId];
  resultado: Duelo | null;
  estado: 'pendiente' | 'jugado' | 'no_presentado';
}

export interface FilaPrueba {
  atleta: AtletaId;
  puesto: number;
  pj: number; g: number; e: number; p: number;
  gf: number; gc: number; dif: number; pts: number;
  puntuacion: number | null;
  /** Puntos olímpicos sin comodín. */
  base: number;
  /** Puntos de más gracias al comodín. */
  extra: number;
  medalla: Medalla | null;
}

export type EstadoDePrueba = 'pendiente' | 'en_juego' | 'cerrada' | 'anulada';
export interface PruebaCalculada {
  prueba: Prueba;
  participantes: AtletaId[];
  enfrentamientos: Enfrentamiento[];
  partida: Conjunta | null;
  estado: EstadoDePrueba;
  motivo: 'completa' | 'manual' | 'fecha' | null;
  cerradaEn: number | null;
  jugados: number;
  total: number;
  clasificacion: FilaPrueba[];
}

const MEDALLAS: Medalla[] = ['oro', 'plata', 'bronce'];
export const clave = (n: number) => Math.round(n * 1000);

export const idDuelo = (prueba: string, a: AtletaId, b: AtletaId) => {
  const [x, y] = [a, b].sort();
  return `${prueba}__${x}__${y}`;
};
export const idConjunta = (prueba: string) => `${prueba}__conjunta`;

export function participantesDe(p: Prueba): AtletaId[] {
  return (p.desempate ?? [...IDS]).filter((a) => !p.exentos.includes(a));
}

export function parejas(ids: AtletaId[]): [AtletaId, AtletaId][] {
  const n = [...ids].sort();
  // Orden de jornada (método del círculo): con 4 salen 3 jornadas de 2 partidos sin repetir jugador.
  if (n.length === 4) return [[n[0], n[3]], [n[1], n[2]], [n[0], n[2]], [n[1], n[3]], [n[0], n[1]], [n[2], n[3]]];
  return n.flatMap((a, i) => n.slice(i + 1).map((b) => [a, b] as [AtletaId, AtletaId]));
}

/** Agrupa por valor de mayor a menor. */
function particion<T>(elementos: T[], valor: (t: T) => number): T[][] {
  const mapa = new Map<number, T[]>();
  for (const el of elementos) {
    const k = clave(valor(el));
    mapa.set(k, [...(mapa.get(k) ?? []), el]);
  }
  return [...mapa.entries()].sort((a, b) => b[0] - a[0]).map(([, v]) => v);
}

type Fila = Omit<FilaPrueba, 'puesto' | 'base' | 'extra' | 'medalla'>;

function ordenarEmpatados(grupo: Fila[], duelos: Duelo[]): Fila[][] {
  if (grupo.length < 2) return [grupo];
  const ids = grupo.map((f) => f.atleta);
  const entreEllos = duelos.filter((d) => d.jugadores.every((j) => ids.includes(j)));
  const criterio = {
    directo: (f: Fila) => entreEllos.reduce((s, d) => s + puntosDeLiguilla(d, f.atleta), 0),
    diferencia: (f: Fila) => f.dif,
    favor: (f: Fila) => f.gf,
  };
  for (const nombre of CONFIG.desempates) {
    const partes = particion(grupo, criterio[nombre]);
    // Al separarse el grupo, los que sigan empatados vuelven a empezar por el primer criterio.
    if (partes.length > 1) return partes.flatMap((g) => ordenarEmpatados(g, duelos));
  }
  return [grupo];
}

function puntosDeLiguilla(d: Duelo, a: AtletaId): number {
  if (!d.jugadores.includes(a)) return 0;
  const { victoria, empate, derrota } = CONFIG.liguilla;
  return d.ganador === 'tablas' ? empate : d.ganador === a ? victoria : derrota;
}

/** Reparte puestos, puntos olímpicos y medallas a partir de grupos ya ordenados. */
function repartir(grupos: Fila[][], prueba: Prueba): FilaPrueba[] {
  let puesto = 1;
  return grupos.flatMap((grupo) => {
    const desde = puesto;
    puesto += grupo.length;
    const suma = grupo.reduce((s, _, i) => s + (CONFIG.puntosPorPuesto[desde - 1 + i] ?? 0), 0);
    const base = prueba.desempate ? 0 : suma / grupo.length;
    return grupo.map((f) => ({
      ...f,
      puesto: desde,
      base,
      extra: prueba.comodines.includes(f.atleta) ? base * (CONFIG.multiplicadorComodin - 1) : 0,
      medalla: prueba.desempate ? null : (MEDALLAS[desde - 1] ?? null),
    }));
  });
}

const filaVacia = (atleta: AtletaId): Fila => ({
  atleta, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dif: 0, pts: 0, puntuacion: null,
});

export function calcularPrueba(prueba: Prueba, todos: Resultado[], cierreGeneral: number | null): PruebaCalculada {
  const participantes = participantesDe(prueba);
  const suyos = todos.filter((r) => r.prueba === prueba.id);
  // El cierre por fecha no toca los desempates: se crean precisamente después.
  const cierre = prueba.desempate ? null : cierreGeneral;
  const forzado = prueba.cerradaEn ?? cierre;

  if (prueba.tipo === 'conjunta') {
    const partida = (suyos.find((r) => r.clase === 'conjunta') as Conjunta | undefined) ?? null;
    const valida = partida && partida.orden.length === participantes.length && partida.orden.every((a) => participantes.includes(a)) ? partida : null;
    const grupos = valida
      ? valida.orden.map((a) => [{ ...filaVacia(a), pj: 1, puntuacion: valida.puntuacion?.[a] ?? null }])
      : [];
    return {
      prueba, participantes, enfrentamientos: [], partida: valida,
      estado: valida ? 'cerrada' : forzado ? 'anulada' : 'pendiente',
      motivo: valida ? 'completa' : prueba.cerradaEn ? 'manual' : forzado ? 'fecha' : null,
      cerradaEn: valida ? valida.creado : forzado,
      jugados: valida ? 1 : 0, total: 1,
      clasificacion: repartir(grupos, prueba),
    };
  }

  const duelos = suyos.filter((r): r is Duelo => r.clase === 'duelo' && r.jugadores.every((j) => participantes.includes(j)));
  const enfrentamientos: Enfrentamiento[] = parejas(participantes).map((jugadores) => {
    const id = idDuelo(prueba.id, ...jugadores);
    const resultado = duelos.find((d) => d.id === id) ?? null;
    return { id, prueba, jugadores, resultado, estado: resultado ? 'jugado' : forzado ? 'no_presentado' : 'pendiente' };
  });
  const jugados = enfrentamientos.filter((e) => e.resultado).length;
  const completa = jugados === enfrentamientos.length && jugados > 0;

  const filas = participantes.map((atleta) => {
    const f = filaVacia(atleta);
    for (const e of enfrentamientos) {
      if (!e.jugadores.includes(atleta)) continue;
      if (e.estado === 'no_presentado') { f.p++; continue; }
      const d = e.resultado;
      if (!d) continue;
      f.pj++;
      if (d.ganador === 'tablas') f.e++;
      else if (d.ganador === atleta) f.g++;
      else f.p++;
      if (d.marcador) {
        const i = d.jugadores.indexOf(atleta);
        f.gf += d.marcador[i];
        f.gc += d.marcador[1 - i];
      }
      f.pts += puntosDeLiguilla(d, atleta);
    }
    f.dif = f.gf - f.gc;
    return f;
  });

  const estado: EstadoDePrueba = completa ? 'cerrada' : forzado ? (jugados ? 'cerrada' : 'anulada') : jugados ? 'en_juego' : 'pendiente';
  const grupos = jugados ? particion(filas, (f) => f.pts).flatMap((g) => ordenarEmpatados(g, duelos)) : [];
  return {
    prueba, participantes, enfrentamientos, partida: null, estado,
    motivo: completa ? 'completa' : prueba.cerradaEn ? 'manual' : forzado ? 'fecha' : null,
    cerradaEn: completa ? Math.max(...duelos.map((d) => d.creado)) : forzado,
    jugados, total: enfrentamientos.length,
    clasificacion: repartir(grupos, prueba),
  };
}

export const calcularPruebas = (d: Datos): PruebaCalculada[] =>
  [...d.pruebas]
    .sort((a, b) => Number(!!a.desempate) - Number(!!b.desempate) || a.orden - b.orden || a.creada - b.creada)
    .map((p) => calcularPrueba(p, d.resultados, d.sala.cierre));
