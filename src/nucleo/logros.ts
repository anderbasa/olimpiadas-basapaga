import { CONFIG } from '../config';
import { calcularPruebas, type FilaPrueba, type PruebaCalculada } from './clasificacion';
import { calcularGeneral, hitos, instantanea, type General } from './general';
import { IDS, type AtletaId, type Datos, type Duelo } from './tipos';

interface Contexto {
  a: AtletaId;
  duelos: Duelo[];
  pcs: PruebaCalculada[];
  /** Sus filas en pruebas cerradas (sin contar desempates). */
  cerradas: { pc: PruebaCalculada; fila: FilaPrueba }[];
  ahora: General;
  antes: General | null;
  fueUltimo: boolean;
}
export interface Logro {
  id: string;
  nombre: string;
  emoji: string;
  descripcion: string;
  color: string;
  cumple: (c: Contexto) => boolean;
}

const L = CONFIG.logros;
const marcadorDe = (c: Contexto, d: Duelo) => c.pcs.find((p) => p.prueba.id === d.prueba)?.prueba.marcador ?? 'ninguno';
const gana = (d: Duelo, a: AtletaId) => d.ganador === a;
const pierde = (d: Duelo, a: AtletaId) => d.ganador !== 'tablas' && d.ganador !== a;
const seguidos = (lista: Duelo[], si: (d: Duelo) => boolean) => {
  let racha = 0, mejor = 0;
  for (const d of lista) { racha = si(d) ? racha + 1 : 0; mejor = Math.max(mejor, racha); }
  return mejor;
};
const esUltimo = ({ pc, fila }: Contexto['cerradas'][number]) =>
  fila.puesto > 1 && fila.puesto === Math.max(...pc.clasificacion.map((f) => f.puesto));

export const LOGROS: Logro[] = [
  { id: 'primera_sangre', nombre: 'Primera sangre', emoji: '🩸', color: 'negro', descripcion: 'Consigue tu primera victoria.',
    cumple: (c) => c.duelos.some((d) => gana(d, c.a)) || c.pcs.some((p) => p.partida?.orden[0] === c.a) },
  { id: 'imbatible', nombre: 'Imbatible', emoji: '🛡️', color: 'amarillo', descripcion: 'Gana todos tus partidos de una liguilla.',
    cumple: (c) => c.cerradas.some(({ pc, fila }) => pc.prueba.tipo === 'liguilla' && fila.pj >= 2 && fila.g === pc.participantes.length - 1) },
  { id: 'goleador', nombre: 'Goleador', emoji: '⚽', color: 'verde', descripcion: 'Acaba una prueba de goles con más tantos que nadie.',
    cumple: (c) => c.cerradas.some(({ pc, fila }) => pc.prueba.tipo === 'liguilla' && pc.prueba.marcador === 'goles' && fila.gf > 0 && fila.gf === Math.max(...pc.clasificacion.map((f) => f.gf))) },
  { id: 'multideporte', nombre: 'Multideporte', emoji: '🎽', color: 'amarillo', descripcion: `Gana medalla en ${L.pruebasConMedalla} pruebas distintas.`,
    cumple: (c) => c.cerradas.filter((x) => x.fila.medalla).length >= L.pruebasConMedalla },
  { id: 'remontada', nombre: 'Remontada', emoji: '🚀', color: 'azul', descripcion: 'Pasa del último puesto al podio del ranking.',
    cumple: (c) => c.fueUltimo && c.ahora.filas.find((f) => f.atleta === c.a)!.puesto <= 3 },
  { id: 'rey_tablero', nombre: 'Rey del tablero', emoji: '👑', color: 'rojo', descripcion: 'Llévate el oro en una partida conjunta.',
    cumple: (c) => c.cerradas.some(({ pc, fila }) => pc.prueba.tipo === 'conjunta' && fila.medalla === 'oro') },
  { id: 'farolillo', nombre: 'Farolillo rojo', emoji: '🏮', color: 'verde', descripcion: `Acaba en último lugar en ${L.pruebasUltimo} pruebas. También hay que valer.`,
    cumple: (c) => c.cerradas.filter(esUltimo).length >= L.pruebasUltimo },
  { id: 'en_llamas', nombre: 'En llamas', emoji: '🔥', color: 'negro', descripcion: `Encadena ${L.rachaVictorias} victorias seguidas.`,
    cumple: (c) => seguidos(c.duelos, (d) => gana(d, c.a)) >= L.rachaVictorias },
  { id: 'gafe', nombre: 'Gafe oficial', emoji: '🐈‍⬛', color: 'rojo', descripcion: `Pierde ${L.rachaDerrotas} partidos seguidos.`,
    cumple: (c) => seguidos(c.duelos, (d) => pierde(d, c.a)) >= L.rachaDerrotas },
  { id: 'muralla', nombre: 'Muralla', emoji: '🧱', color: 'azul', descripcion: 'Gana un partido de goles con la portería a cero.',
    cumple: (c) => c.duelos.some((d) => gana(d, c.a) && marcadorDe(c, d) === 'goles' && Math.min(...d.marcador!) === 0) },
  { id: 'apisonadora', nombre: 'Apisonadora', emoji: '🚜', color: 'amarillo', descripcion: `Gana por paliza: ${L.paliza.goles} goles, ${L.paliza.sets} sets o ${L.paliza.puntos} puntos.`,
    cumple: (c) => c.duelos.some((d) => {
      const m = marcadorDe(c, d);
      return m !== 'ninguno' && gana(d, c.a) && Math.abs(d.marcador![0] - d.marcador![1]) >= L.paliza[m];
    }) },
  { id: 'matagigantes', nombre: 'Matagigantes', emoji: '🗡️', color: 'verde', descripcion: 'Tumba a quien va líder en solitario del ranking.',
    cumple: (c) => {
      const lideres = c.antes?.filas.filter((f) => f.puesto === 1) ?? [];
      if (lideres.length !== 1 || lideres[0].puntos === 0) return false;
      const ultimo = c.duelos.at(-1);
      return !!ultimo && gana(ultimo, c.a) && ultimo.jugadores.includes(lideres[0].atleta) && lideres[0].atleta !== c.a;
    } },
  { id: 'casco_azul', nombre: 'Casco azul', emoji: '🕊️', color: 'azul', descripcion: `Firma ${L.empatesParaPacificador} empates. La ONU te observa con orgullo.`,
    cumple: (c) => c.duelos.filter((d) => d.ganador === 'tablas').length >= L.empatesParaPacificador },
  { id: 'bestia_negra', nombre: 'Bestia negra', emoji: '👹', color: 'negro', descripcion: `Gana al mismo rival en ${L.pruebasBestiaNegra} pruebas distintas.`,
    cumple: (c) => IDS.some((r) => r !== c.a && new Set(c.duelos.filter((d) => gana(d, c.a) && d.jugadores.includes(r)).map((d) => d.prueba)).size >= L.pruebasBestiaNegra) },
  { id: 'all_in', nombre: 'All in', emoji: '🃏', color: 'azul', descripcion: 'Gana el oro en la prueba donde pusiste tu comodín x2.',
    cumple: (c) => c.cerradas.some(({ fila }) => fila.medalla === 'oro' && fila.extra > 0) },
];
export const logroPorId = (id: string) => LOGROS.find((l) => l.id === id)!;

export interface LogroConseguido { logro: string; atleta: AtletaId; cuando: number }

/** Repasa las olimpiadas momento a momento y apunta cuándo cayó cada logro. */
export function calcularLogros(d: Datos): LogroConseguido[] {
  const conseguidos: LogroConseguido[] = [];
  const tiene = new Set<string>();
  const fueUltimo = new Set<AtletaId>();
  let antes: General | null = null;
  for (const t of hitos(d)) {
    const foto = instantanea(d, t);
    const pcs = calcularPruebas(foto);
    const ahora = calcularGeneral(pcs);
    const duelosTodos = foto.resultados.filter((r): r is Duelo => r.clase === 'duelo').sort((x, y) => x.creado - y.creado);
    const ultimoDelHito = duelosTodos.at(-1)?.creado === t;
    for (const a of IDS) {
      const c: Contexto = {
        a, pcs, ahora, antes: ultimoDelHito ? antes : null, fueUltimo: fueUltimo.has(a),
        duelos: duelosTodos.filter((x) => x.jugadores.includes(a)),
        cerradas: pcs.filter((p) => p.estado === 'cerrada' && !p.prueba.desempate)
          .flatMap((pc) => pc.clasificacion.filter((f) => f.atleta === a).map((fila) => ({ pc, fila }))),
      };
      for (const l of LOGROS) {
        const k = `${a}:${l.id}`;
        if (tiene.has(k) || !l.cumple(c)) continue;
        tiene.add(k);
        conseguidos.push({ logro: l.id, atleta: a, cuando: t });
      }
    }
    for (const f of ahora.filas) if (f.puesto === 4 && ahora.filas[0].puntos > 0) fueUltimo.add(f.atleta);
    antes = ahora;
  }
  return conseguidos;
}
