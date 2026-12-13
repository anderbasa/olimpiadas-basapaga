import { participantesDe, type PruebaCalculada } from './clasificacion';
import { IDS, type AtletaId, type Datos, type Duelo, type Marcador } from './tipos';
import { di } from './idioma';

export interface Rachas {
  victorias: number;
  sinPerder: number;
  derrotas: number;
  mejorVictorias: number;
  mejorSinPerder: number;
  peorDerrotas: number;
  ultimos: ('V' | 'E' | 'D')[];
}

export const duelosDe = (d: Datos, a: AtletaId): Duelo[] =>
  d.resultados.filter((r): r is Duelo => r.clase === 'duelo' && r.jugadores.includes(a)).sort((x, y) => x.creado - y.creado);

export const signo = (d: Duelo, a: AtletaId): 'V' | 'E' | 'D' => (d.ganador === 'tablas' ? 'E' : d.ganador === a ? 'V' : 'D');

export function rachas(d: Datos, a: AtletaId): Rachas {
  const r: Rachas = { victorias: 0, sinPerder: 0, derrotas: 0, mejorVictorias: 0, mejorSinPerder: 0, peorDerrotas: 0, ultimos: [] };
  for (const duelo of duelosDe(d, a)) {
    const s = signo(duelo, a);
    r.victorias = s === 'V' ? r.victorias + 1 : 0;
    r.sinPerder = s === 'D' ? 0 : r.sinPerder + 1;
    r.derrotas = s === 'D' ? r.derrotas + 1 : 0;
    r.mejorVictorias = Math.max(r.mejorVictorias, r.victorias);
    r.mejorSinPerder = Math.max(r.mejorSinPerder, r.sinPerder);
    r.peorDerrotas = Math.max(r.peorDerrotas, r.derrotas);
    r.ultimos.push(s);
  }
  r.ultimos = r.ultimos.slice(-5);
  return r;
}

/** La racha que merece la pena enseñar, si la hay. */
export function rachaDestacada(r: Rachas): { texto: string; emoji: string; tipo: 'buena' | 'mala' } | null {
  if (r.victorias >= 2) return { texto: di(`${r.victorias} victorias seguidas`, `${r.victorias} irabazi segidan`), emoji: '🔥', tipo: 'buena' };
  if (r.derrotas >= 2) return { texto: di(`${r.derrotas} derrotas seguidas`, `${r.derrotas} porrot segidan`), emoji: '🐈‍⬛', tipo: 'mala' };
  if (r.sinPerder >= 3) return { texto: di(`${r.sinPerder} sin perder`, `${r.sinPerder} galdu gabe`), emoji: '🛡️', tipo: 'buena' };
  return null;
}

/** Partidos ganados por prueba. En las partidas conjuntas cuenta acabar primero. */
export function victoriasPorPrueba(pcs: PruebaCalculada[]) {
  return pcs.filter((p) => !p.prueba.desempate).map((pc) => ({
    pc,
    porAtleta: IDS.map((a) => ({
      atleta: a,
      exento: !participantesDe(pc.prueba).includes(a),
      victorias: pc.prueba.tipo === 'conjunta'
        ? Number(pc.partida?.orden[0] === a)
        : pc.enfrentamientos.filter((e) => e.resultado?.ganador === a).length,
    })),
  }));
}

/** La prueba que mejor se le da: mejor puesto y, a igualdad, más porcentaje de victorias. */
export function pruebaFavorita(pcs: PruebaCalculada[], a: AtletaId): PruebaCalculada | null {
  const candidatas = pcs.flatMap((pc) => {
    if (pc.prueba.desempate || (pc.estado !== 'cerrada' && pc.estado !== 'en_juego')) return [];
    const f = pc.clasificacion.find((x) => x.atleta === a);
    if (!f || f.pj === 0 || f.puesto === pc.participantes.length) return [];
    return [{ pc, valor: f.base * 10 + (f.pj ? f.g / f.pj : 0) + (pc.estado === 'cerrada' ? 0.5 : 0) }];
  });
  return candidatas.sort((x, y) => y.valor - x.valor)[0]?.pc ?? null;
}

export function aFavorYEnContra(d: Datos, pcs: PruebaCalculada[], a: AtletaId) {
  const suma = new Map<Marcador, { favor: number; contra: number }>();
  for (const duelo of duelosDe(d, a)) {
    const m = pcs.find((p) => p.prueba.id === duelo.prueba)?.prueba.marcador;
    if (!m || m === 'ninguno' || !duelo.marcador) continue;
    const i = duelo.jugadores.indexOf(a);
    const s = suma.get(m) ?? { favor: 0, contra: 0 };
    suma.set(m, { favor: s.favor + duelo.marcador[i], contra: s.contra + duelo.marcador[1 - i] });
  }
  return suma;
}

export function cara(d: Datos, a: AtletaId, b: AtletaId) {
  const duelos = duelosDe(d, a).filter((x) => x.jugadores.includes(b));
  return {
    duelos,
    a: duelos.filter((x) => x.ganador === a).length,
    b: duelos.filter((x) => x.ganador === b).length,
    tablas: duelos.filter((x) => x.ganador === 'tablas').length,
  };
}
