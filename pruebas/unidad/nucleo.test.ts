import { beforeEach, describe, expect, it } from 'vitest';
import { calcularPrueba, calcularPruebas, parejas } from '../../src/nucleo/clasificacion';
import { calcularGeneral, calcularMedallero, comodines, evolucion, impedimentoComodin, movimientos, situacion } from '../../src/nucleo/general';
import { calcularLogros } from '../../src/nucleo/logros';
import { aFavorYEnContra, rachas } from '../../src/nucleo/estadisticas';
import { comentar, resumen } from '../../src/nucleo/comentarista';
import type { AtletaId, Datos, Resultado } from '../../src/nucleo/tipos';
import { conjunta, datos, duelo, prueba, reiniciarReloj, tic } from './fabrica';

beforeEach(reiniciarReloj);

const puestos = (d: Datos, i = 0) => Object.fromEntries(calcularPruebas(d)[i].clasificacion.map((f) => [f.atleta, f.puesto]));
const general = (d: Datos, directo = false) => calcularGeneral(calcularPruebas(d), directo);
const puntosDe = (d: Datos, directo = false) => Object.fromEntries(general(d, directo).filas.map((f) => [f.atleta, Math.round(f.puntos * 100) / 100]));

/** Liguilla en la que gana siempre el que va antes en la lista. */
const liguillaOrdenada = (p: string, orden: AtletaId[]): Resultado[] =>
  orden.flatMap((a, i) => orden.slice(i + 1).map((b) => duelo(p, a, b, 2, 1)));

describe('enfrentamientos', () => {
  it('genera 6 partidos entre 4, 3 entre 3 y 1 entre 2, sin repetir pareja', () => {
    for (const [n, total] of [[4, 6], [3, 3], [2, 1]] as const) {
      const ps = parejas((['a1', 'a2', 'a3', 'a4'] as const).slice(0, n) as AtletaId[]);
      expect(ps).toHaveLength(total);
      expect(new Set(ps.map((p) => [...p].sort().join())).size).toBe(total);
    }
  });
});

describe('liguilla', () => {
  it('se cierra sola al jugarse todo y reparte 10/7/5/3 y medallas', () => {
    const rs = liguillaOrdenada('p', ['a3', 'a1', 'a4', 'a2']);
    expect(calcularPrueba(prueba('p'), rs.slice(0, 5), null).estado).toBe('en_juego');
    const pc = calcularPrueba(prueba('p'), rs, null);
    expect(pc.estado).toBe('cerrada');
    expect(pc.clasificacion.map((f) => [f.atleta, f.pts, f.base, f.medalla])).toEqual([
      ['a3', 9, 10, 'oro'], ['a1', 6, 7, 'plata'], ['a4', 3, 5, 'bronce'], ['a2', 0, 3, null],
    ]);
  });

  it('desempata por enfrentamiento directo antes que por diferencia', () => {
    // a1 y a2 acaban con 6 puntos. a2 tiene mucha mejor diferencia, pero a1 ganó el directo.
    const rs = [duelo('p', 'a1', 'a2', 1, 0), duelo('p', 'a1', 'a3', 1, 0), duelo('p', 'a1', 'a4', 0, 1), duelo('p', 'a2', 'a3', 9, 0), duelo('p', 'a2', 'a4', 9, 0), duelo('p', 'a3', 'a4', 1, 0)];
    expect(puestos(datos([prueba('p')], rs))).toEqual({ a1: 1, a2: 2, a3: 3, a4: 4 });
  });

  it('en un triple empate circular decide la diferencia y los que siguen igual vuelven al directo', () => {
    // a1>a2>a3>a1 y los tres ganan a a4. a1 se separa por diferencia; a2 y a3 siguen igual y a2 ganó a a3.
    const rs = [duelo('p', 'a1', 'a2', 1, 0), duelo('p', 'a2', 'a3', 1, 0), duelo('p', 'a3', 'a1', 1, 0), duelo('p', 'a1', 'a4', 3, 0), duelo('p', 'a2', 'a4', 2, 0), duelo('p', 'a3', 'a4', 5, 3)];
    expect(puestos(datos([prueba('p')], rs))).toEqual({ a1: 1, a2: 2, a3: 3, a4: 4 });
  });

  it('con directo y diferencia iguales deciden los goles a favor', () => {
    const rs = [duelo('p', 'a1', 'a2', 1, 1), duelo('p', 'a1', 'a3', 2, 0), duelo('p', 'a1', 'a4', 2, 0), duelo('p', 'a2', 'a3', 4, 2), duelo('p', 'a2', 'a4', 2, 0), duelo('p', 'a3', 'a4', 1, 0)];
    expect(puestos(datos([prueba('p')], rs))).toEqual({ a2: 1, a1: 2, a3: 3, a4: 4 });
  });

  it('con puesto compartido se reparten los puntos y ambos reciben la medalla', () => {
    const rs = [duelo('p', 'a1', 'a2', 1, 1), duelo('p', 'a1', 'a3', 2, 0), duelo('p', 'a1', 'a4', 2, 0), duelo('p', 'a2', 'a3', 2, 0), duelo('p', 'a2', 'a4', 2, 0), duelo('p', 'a3', 'a4', 1, 0)];
    const f = calcularPrueba(prueba('p'), rs, null).clasificacion;
    expect(f.map((x) => [x.atleta, x.puesto, x.base, x.medalla])).toEqual([
      ['a1', 1, 8.5, 'oro'], ['a2', 1, 8.5, 'oro'], ['a3', 3, 5, 'bronce'], ['a4', 4, 3, null],
    ]);
  });
});

describe('exentos y comodín', () => {
  it('con un exento juegan 3, él no puntúa y no hay cuarto puesto', () => {
    const p = prueba('p', { exentos: ['a4'] });
    const pc = calcularPrueba(p, liguillaOrdenada('p', ['a2', 'a1', 'a3']), null);
    expect(pc.total).toBe(3);
    expect(pc.estado).toBe('cerrada');
    expect(pc.clasificacion.map((f) => [f.atleta, f.base, f.medalla])).toEqual([['a2', 10, 'oro'], ['a1', 7, 'plata'], ['a3', 5, 'bronce']]);
  });

  it('el x2 dobla solo los puntos de quien lo puso y no cambia medallas', () => {
    const d = datos([prueba('p', { exentos: ['a4'] }), prueba('q', { orden: 1, comodines: ['a4'] })], liguillaOrdenada('q', ['a1', 'a4', 'a2', 'a3']));
    expect(puntosDe(d)).toEqual({ a1: 10, a4: 14, a2: 5, a3: 3 });
    const a4 = general(d).filas.find((f) => f.atleta === 'a4')!;
    expect([a4.base, a4.extra, a4.medallas]).toEqual([7, 7, { oro: 0, plata: 1, bronce: 0 }]);
  });

  it('cuenta comodines y bloquea los usos no permitidos', () => {
    const p = prueba('p', { exentos: ['a4'] });
    const q = prueba('q', { orden: 1 });
    const r = prueba('r', { orden: 2 });
    const d = datos([p, q, r], [duelo('r', 'a1', 'a4', 1, 0)]);
    expect(comodines(d, 'a4').disponibles).toBe(1);
    expect(comodines(d, 'a1').disponibles).toBe(0);
    expect(impedimentoComodin(d, q, 'a4')).toBeNull();
    expect(impedimentoComodin(d, p, 'a4')).toMatch(/Libre/);
    expect(impedimentoComodin(d, r, 'a4')).toMatch(/Jokatu/);
    expect(impedimentoComodin(d, q, 'a1')).toMatch(/geratzen/);
    expect(impedimentoComodin({ ...d, pruebas: [p, { ...q, comodines: ['a4'] }, r] }, q, 'a4')).toMatch(/geratzen/);
    expect(impedimentoComodin(d, { ...q, comodines: ['a4'] }, 'a4')).toMatch(/Badu/);
  });
});

describe('fecha límite', () => {
  const pruebas = [prueba('p'), prueba('q', { orden: 1, tipo: 'conjunta' }), prueba('r', { orden: 2 })];
  it('los partidos sin jugar son derrota para los dos y lo que no empezó se anula', () => {
    const d = datos(pruebas, [duelo('p', 'a1', 'a2', 3, 0), duelo('p', 'a3', 'a4', 1, 1)], 9999);
    const [p, q, r] = calcularPruebas(d);
    expect([p.estado, q.estado, r.estado]).toEqual(['cerrada', 'anulada', 'anulada']);
    expect(p.enfrentamientos.filter((e) => e.estado === 'no_presentado')).toHaveLength(4);
    expect(p.clasificacion.map((f) => [f.atleta, f.pts, f.p])).toEqual([['a1', 3, 2], ['a3', 1, 2], ['a4', 1, 2], ['a2', 0, 3]]);
    expect(puntosDe(d)).toEqual({ a1: 10, a3: 6, a4: 6, a2: 3 });
  });
  it('no cuentan para la racha negra', () => {
    const d = datos(pruebas, [duelo('p', 'a1', 'a2', 3, 0)], 9999);
    expect(rachas(d, 'a2').derrotas).toBe(1);
    expect(calcularLogros(d).filter((l) => l.logro === 'gafe')).toEqual([]);
  });
  it('no toca las pruebas de desempate', () => {
    const d = datos([prueba('p'), prueba('z', { desempate: ['a3', 'a4'] })], [duelo('p', 'a1', 'a2', 3, 0), duelo('p', 'a3', 'a4', 1, 1)], 9999);
    expect(calcularPruebas(d)[1].estado).toBe('pendiente');
  });
});

describe('ranking general', () => {
  it('el oficial ignora las pruebas a medias y el directo no', () => {
    const d = datos([prueba('p')], [duelo('p', 'a1', 'a2', 1, 0)]);
    expect(puntosDe(d)).toEqual({ a1: 0, a2: 0, a3: 0, a4: 0 });
    expect(puntosDe(d, true).a1).toBe(10);
    expect(general(d, true).filas.every((f) => f.medallas.oro === 0)).toBe(true);
  });

  it('el medallero ordena por oros, platas y bronces', () => {
    const d = datos([1, 2, 3].map((i) => prueba(`p${i}`, { tipo: 'conjunta', orden: i })), [conjunta('p1', ['a1', 'a2', 'a3', 'a4']), conjunta('p2', ['a4', 'a2', 'a3', 'a1']), conjunta('p3', ['a4', 'a2', 'a1', 'a3'])]);
    expect(calcularMedallero(general(d)).map((f) => [f.atleta, f.puesto, f.oro, f.plata, f.bronce])).toEqual([['a4', 1, 2, 0, 0], ['a1', 2, 1, 0, 1], ['a2', 3, 0, 3, 0], ['a3', 4, 0, 0, 2]]);
  });

  it('las flechas comparan con antes de la última prueba cerrada', () => {
    const d = datos([1, 2].map((i) => prueba(`p${i}`, { tipo: 'conjunta', orden: i })), [conjunta('p1', ['a1', 'a2', 'a3', 'a4']), conjunta('p2', ['a3', 'a2', 'a4', 'a1'])]);
    const pcs = calcularPruebas(d);
    // Antes: a1 10, a2 7, a3 5, a4 3. Ahora: a3 15, a2 14, a1 13, a4 8.
    expect(movimientos(d, pcs, calcularGeneral(pcs), false)).toEqual({ a3: 2, a2: 0, a1: -2, a4: 0 });
    expect(evolucion(pcs).map((e) => e.puntos.a3)).toEqual([5, 15]);
  });
});

describe('desempate final', () => {
  // Dos pruebas espejo: a1/a2 empatan arriba y a3/a4 abajo.
  const pruebas = [prueba('p', { tipo: 'conjunta' }), prueba('q', { tipo: 'conjunta', orden: 1 })];
  const rs = () => [conjunta('p', ['a1', 'a2', 'a3', 'a4']), conjunta('q', ['a2', 'a1', 'a4', 'a3'])];
  const sit = (d: Datos) => { const pcs = calcularPruebas(d); return situacion(pcs, calcularGeneral(pcs)); };

  it('detecta los empates solo cuando todo está cerrado', () => {
    const r = rs();
    expect(sit(datos(pruebas, r.slice(0, 1))).empatesPendientes).toEqual([]);
    const s = sit(datos(pruebas, r));
    expect(s.empatesPendientes).toEqual([['a1', 'a2'], ['a3', 'a4']]);
    expect(s.listaParaCeremonia).toBe(false);
  });

  it('el desempate ordena sin dar puntos ni medallas y desbloquea la ceremonia', () => {
    const z1 = prueba('z1', { desempate: ['a1', 'a2'], orden: 9 });
    const z2 = prueba('z2', { desempate: ['a3', 'a4'], orden: 9 });
    const abierto = sit(datos([...pruebas, z1, z2], rs()));
    expect([abierto.empatesPendientes, abierto.desempatesAbiertos.length, abierto.listaParaCeremonia]).toEqual([[], 2, false]);
    const d = datos([...pruebas, z1, z2], [...rs(), duelo('z1', 'a2', 'a1', 1, 0), duelo('z2', 'a3', 'a4', 5, 4)]);
    expect(general(d).filas.map((f) => [f.atleta, f.puesto, f.puntos])).toEqual([['a2', 1, 17], ['a1', 2, 17], ['a3', 3, 8], ['a4', 4, 8]]);
    expect(general(d).filas[0].medallas.oro).toBe(1);
    expect(sit(d).listaParaCeremonia).toBe(true);
  });

  it('si el desempate acaba en tablas, pide otro', () => {
    const z = prueba('z', { desempate: ['a1', 'a2'] });
    expect(sit(datos([...pruebas, z], [...rs(), duelo('z', 'a1', 'a2', 1, 1)])).empatesPendientes[0]).toEqual(['a1', 'a2']);
  });
});

describe('logros', () => {
  const de = (d: Datos, a: AtletaId) => calcularLogros(d).filter((l) => l.atleta === a).map((l) => l.logro).sort();
  it('reparte los de una liguilla de goles', () => {
    const rs = [duelo('p', 'a1', 'a2', 5, 0), duelo('p', 'a1', 'a3', 2, 1), duelo('p', 'a1', 'a4', 1, 0), duelo('p', 'a2', 'a3', 1, 1), duelo('p', 'a2', 'a4', 2, 2), duelo('p', 'a3', 'a4', 1, 0)];
    const d = datos([prueba('p')], rs);
    expect(de(d, 'a1')).toEqual(['apisonadora', 'en_llamas', 'goleador', 'imbatible', 'muralla', 'primera_sangre']);
    expect(de(d, 'a2')).toEqual(['casco_azul']);
  });
  it('remontada, matagigantes, rey del tablero y all in', () => {
    const d = datos([prueba('p', { tipo: 'conjunta' }), prueba('q', { orden: 1 }), prueba('r', { tipo: 'conjunta', orden: 2, comodines: ['a4'] })],
      [conjunta('p', ['a1', 'a2', 'a3', 'a4']), duelo('q', 'a4', 'a1', 2, 1), conjunta('r', ['a4', 'a3', 'a2', 'a1'])]);
    expect(de(d, 'a4')).toEqual(['all_in', 'matagigantes', 'primera_sangre', 'remontada', 'rey_tablero']);
  });
  it('farolillo rojo y multideporte a la tercera', () => {
    const ps = [1, 2, 3].map((i) => prueba(`p${i}`, { tipo: 'conjunta', orden: i }));
    const rs = ps.map((p) => conjunta(p.id, ['a1', 'a2', 'a3', 'a4']));
    expect(de(datos(ps, rs.slice(0, 2)), 'a4')).toEqual([]);
    expect(de(datos(ps, rs), 'a4')).toEqual(['farolillo']);
    expect(de(datos(ps, rs), 'a2')).toEqual(['multideporte']);
  });
});

describe('textos', () => {
  it('suma goles a favor y en contra, y el comentarista no deja huecos', () => {
    const rs: Resultado[] = [duelo('p', 'a1', 'a2', 5, 0), duelo('p', 'a3', 'a4', 2, 2), duelo('p', 'a1', 'a3', 1, 0), conjunta('q', ['a1', 'a2', 'a3', 'a4'])];
    const sin = { ...duelo('s', 'a1', 'a2', 1, 0), marcador: null };
    const tablas = { ...duelo('s', 'a3', 'a4', 0, 0), marcador: null };
    const d = datos([prueba('p'), prueba('q', { tipo: 'conjunta' }), prueba('s', { marcador: 'ninguno' })], [...rs, sin, tablas]);
    const pcs = calcularPruebas(d);
    expect(aFavorYEnContra(d, pcs, 'a1').get('goles')).toEqual({ favor: 6, contra: 0 });
    for (const r of d.resultados) for (let i = 0; i < 12; i++) {
      const c = comentar({ ...r, id: r.id + i }, pcs.find((p) => p.prueba.id === r.prueba), d.atletas);
      expect(c.texto).not.toMatch(/[{}]|\s{2}|\s[.,]|undefined|¿\?/);
    }
    expect(resumen(rs[0], d.atletas)).toBe('Ana 5-0 Beto');
    expect(resumen(tablas, d.atletas)).toBe('Cris eta Dani, berdinketa');
    void tic;
  });
});
