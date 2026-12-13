import { useState } from 'react';
import { useAlmacen, type Almacen } from '../datos/almacen';
import { useAdmin } from '../datos/admin';
import { ahora } from '../datos/reloj';
import type { Enfrentamiento, PruebaCalculada } from '../nucleo/clasificacion';
import { comentar } from '../nucleo/comentarista';
import type { AtletaId, Resultado } from '../nucleo/tipos';
import { fechaRelativa, g, horaDe, lista, puntos } from '../nucleo/texto';
import { Avatar, Boton, Emoji, Medalla, Progreso, Pulsable, Segmentos, Tarjeta, Vacio, X2 } from '../ui/basicos';
import { IcoLapiz, IcoPapelera, IcoSeguir } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { useApuntar, useBorrarResultado } from './HojaResultado';
import { noren, nork } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

export interface Pendiente { clave: string; pc: PruebaCalculada; duelo: [AtletaId, AtletaId] | null; jugadores: AtletaId[] }
export function pendientes(s: Almacen): Pendiente[] {
  return s.pruebas.filter((p) => p.estado === 'pendiente' || p.estado === 'en_juego').flatMap((pc): Pendiente[] =>
    pc.prueba.tipo === 'conjunta'
      ? [{ clave: pc.prueba.id, pc, duelo: null, jugadores: pc.participantes }]
      : pc.enfrentamientos.filter((e) => e.estado === 'pendiente').map((e) => ({ clave: e.id, pc, duelo: e.jugadores, jugadores: e.jugadores })));
}

/** Los resultados se tocan mientras dure el juego; en pruebas cerradas a mano o por fecha, solo el admin. */
export function useEditable() {
  const { datos } = useAlmacen();
  const { esAdmin } = useAdmin();
  const enJuego = datos.sala.fase === 'juego' || datos.sala.fase === 'votacion';
  return (pc: PruebaCalculada) => enJuego && (esAdmin || (!pc.prueba.cerradaEn && (!datos.sala.cierre || !!pc.prueba.desempate)));
}

let vistaRecordada: 'calendario' | 'historial' = 'calendario';
export function Partidos() {
  const s = useAlmacen();
  const [vista, setVista] = useState(vistaRecordada);
  const cambiar = (v: typeof vista) => { vistaRecordada = v; setVista(v); };
  const n = pendientes(s).length;
  return (
    <Pantalla titulo={vista === 'calendario' ? di('Calendario', 'Egutegia') : di('Historial', 'Historia')}
      subtitulo={vista === 'calendario' ? (n ? di(`${n === 1 ? 'Queda 1 cita' : `Quedan ${n} citas`} con la gloria`, n === 1 ? 'Hitzordu bat falta da loriarekin' : `${n} hitzordu falta dira loriarekin`) : di('Está todo jugado', 'Dena jokatuta dago')) : di('Todo lo que ha pasado, para bien o para mal', 'Gertatu den guztia, onerako zein txarrerako')}>
      <div style={{ marginBottom: 16 }}>
        <Segmentos etiqueta={di('Partidos', 'Partidak')} valor={vista} alCambiar={cambiar} opciones={[{ id: 'calendario', texto: di('Calendario', 'Egutegia') }, { id: 'historial', texto: di('Historial', 'Historia') }]} />
      </div>
      {vista === 'calendario' ? <Calendario /> : <Historial />}
    </Pantalla>
  );
}

function Calendario() {
  const { pruebas } = useAlmacen();
  const orden = (p: PruebaCalculada) => (p.prueba.desempate && p.estado !== 'cerrada' ? -1 : p.estado === 'cerrada' || p.estado === 'anulada' ? 1 : 0);
  if (!pruebas.length) return <Vacio emoji="🏟️" titulo={di('El estadio está vacío', 'Estadioa hutsik dago')}>{di('La organización todavía no ha creado ninguna prueba.', 'Antolakuntzak oraindik ez du probarik sortu.')}</Vacio>;
  return (
    <div className="pila" style={{ gap: 16 }}>
      {[...pruebas].sort((a, b) => orden(a) - orden(b)).map((pc, i) => <TarjetaPrueba key={pc.prueba.id} pc={pc} i={i} />)}
    </div>
  );
}

export function EstadoPrueba({ pc }: { pc: PruebaCalculada }) {
  if (pc.prueba.desempate && pc.estado !== 'cerrada') return <span className="etiqueta rojo">{di('Desempate', 'Desenpatea')}</span>;
  if (pc.estado === 'cerrada') return <span className="etiqueta verde">{di('Terminada', 'Amaituta')}</span>;
  if (pc.estado === 'anulada') return <span className="etiqueta">{di('Anulada', 'Baliogabea')}</span>;
  if (pc.estado === 'en_juego') return <span className="etiqueta azul">{di(`${pc.jugados} de ${pc.total}`, `${pc.jugados}/${pc.total}`)}</span>;
  return <span className="etiqueta">{di('Sin empezar', 'Hasi gabe')}</span>;
}

function TarjetaPrueba({ pc, i }: { pc: PruebaCalculada; i: number }) {
  const { atleta } = useAlmacen();
  const nav = useNav();
  const { prueba: p } = pc;
  return (
    <Tarjeta i={i} alto={i < 2 ? undefined : pc.prueba.tipo === 'liguilla' ? 80 + 56 * pc.enfrentamientos.length : 150}>
      <Pulsable hundir={0.985} className="cabecera-prueba" onClick={() => nav.abrir({ tipo: 'prueba', id: p.id })}>
        <Emoji>{p.emoji}</Emoji>
        <span className="crece">
          <h3 className="corta">{p.nombre}</h3>
          <span className="mini suave">{p.desempate ? di(`Entre ${lista(p.desempate.map((a) => atleta(a).nombre))}`, `${noren(lista(p.desempate.map((a) => atleta(a).nombre)))} artean`) : p.tipo === 'liguilla' ? di('Uno contra uno', 'Buruz buru') : di('Todos a la vez', 'Denak batera')}</span>
        </span>
        <EstadoPrueba pc={pc} />
        <span style={{ color: 'var(--tinta3)', display: 'grid' }}><IcoSeguir /></span>
      </Pulsable>
      {pc.estado === 'en_juego' && <div style={{ padding: '0 16px 10px' }}><Progreso valor={pc.jugados / pc.total} /></div>}
      <Especiales pc={pc} />
      <ListaPartidos pc={pc} />
    </Tarjeta>
  );
}

/** Quién tiene el x2 y quién está exento. */
export function Especiales({ pc }: { pc: PruebaCalculada }) {
  const { atleta } = useAlmacen();
  const { comodines, exentos } = pc.prueba;
  if (!comodines.length && !exentos.length) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '0 16px 12px' }}>
      {comodines.map((a) => <span key={a} className="x2" style={{ height: 26, borderRadius: 9 }}>×2 {atleta(a).nombre}</span>)}
      {exentos.map((a) => <span key={a} className="etiqueta" style={{ height: 26, borderRadius: 9 }}>{atleta(a).nombre}: {di(g(atleta(a).trato, 'exento', 'exenta', 'no juega'), 'libre')}</span>)}
    </div>
  );
}

export function ListaPartidos({ pc }: { pc: PruebaCalculada }) {
  const apuntar = useApuntar();
  const editable = useEditable()(pc);
  if (pc.prueba.tipo === 'conjunta') {
    if (pc.partida) return <div className="lista" style={{ borderTop: '0.5px solid var(--linea)' }}><Pulsable hundir={0.98} className="fila" disabled={!editable} style={{ width: '100%' }} onClick={() => apuntar(pc, undefined, pc.partida)}><OrdenLlegada r={pc.partida} pc={pc} />{editable && <Lapiz />}</Pulsable></div>;
    if (pc.estado === 'anulada') return <p className="mini suave" style={{ padding: '0 16px 16px' }}>{di('Se quedó sin jugar, así que no cuenta para nadie.', 'Jokatu gabe geratu zen; beraz, ez da inorentzat zenbatzen.')}</p>;
    return (
      <div className="lista" style={{ borderTop: '0.5px solid var(--linea)' }}>
        <Pulsable hundir={0.98} className="fila" style={{ width: '100%', justifyContent: 'space-between' }} disabled={!editable} onClick={() => apuntar(pc)}>
          <span style={{ display: 'flex' }}>{pc.participantes.map((a, i) => <span key={a} style={{ marginLeft: i ? -9 : 0 }}><Avatar id={a} t={36} /></span>)}</span>
          <span className="etiqueta azul" style={{ height: 34, borderRadius: 17, padding: '0 15px', fontSize: '.9063rem' }}>{di('Apuntar', 'Apuntatu')}</span>
        </Pulsable>
      </div>
    );
  }
  return (
    <div className="lista" style={{ borderTop: '0.5px solid var(--linea)' }}>
      {pc.enfrentamientos.map((e) => <FilaPartido key={e.id} e={e} pc={pc} editable={editable} />)}
    </div>
  );
}

/** Señal de que eso se puede tocar para cambiarlo. */
const Lapiz = () => <span className="lapiz" role="img" aria-label={di('Modificar', 'Aldatu')}><IcoLapiz /></span>;

function FilaPartido({ e, pc, editable }: { e: Enfrentamiento; pc: PruebaCalculada; editable: boolean }) {
  const { atleta } = useAlmacen();
  const apuntar = useApuntar();
  const r = e.resultado;
  const lado = (a: AtletaId) => (
    <span className={`lado ${(r && r.ganador !== 'tablas' && r.ganador !== a) || e.estado === 'no_presentado' ? 'pierde' : ''}`}>
      <Avatar id={a} t={34} /><span className="corta">{atleta(a).nombre}</span>
    </span>
  );
  return (
    <Pulsable hundir={0.98} className="partido" disabled={!editable} onClick={() => apuntar(pc, e.jugadores, r)}>
      {lado(e.jugadores[0])}
      {r ? <span className="marcador">{r.marcador ? `${r.marcador[0]}-${r.marcador[1]}` : r.ganador === 'tablas' ? '½-½' : r.ganador === e.jugadores[0] ? '1-0' : '0-1'}{editable && <Lapiz />}</span>
        : e.estado === 'no_presentado' ? <span className="marcador mini" style={{ color: 'var(--rojo)', fontSize: '.75rem', fontWeight: 700 }}>{di('No jugado', 'Jokatu gabe')}</span>
          : <span className="versus">{di('Apuntar', 'Apuntatu')}</span>}
      {lado(e.jugadores[1])}
    </Pulsable>
  );
}

export function OrdenLlegada({ r, pc }: { r: Extract<Resultado, { clase: 'conjunta' }>; pc?: PruebaCalculada }) {
  const { atleta } = useAlmacen();
  return (
    <span className="pila llegada">
      {r.orden.map((a, i) => (
        <span key={a} className="fila">
          {i < 3 && !pc?.prueba.desempate ? <Medalla tipo={(['oro', 'plata', 'bronce'] as const)[i]} t="var(--med, 24px)">{i + 1}</Medalla> : <Medalla tipo="vacia" t="var(--med, 24px)">{i + 1}</Medalla>}
          <Avatar id={a} t="var(--ava, 28px)" /><span className="crece corta" style={{ fontWeight: i ? 500 : 700 }}>{atleta(a).nombre}</span>
          {r.puntuacion?.[a] !== undefined && <span className="num suave">{puntos(r.puntuacion[a]!)}</span>}
        </span>
      ))}
    </span>
  );
}

type Entrada = { t: number; clave: string; r?: Resultado; e?: Enfrentamiento; pc: PruebaCalculada };

function Historial() {
  const s = useAlmacen();
  const nav = useNav();
  const apuntar = useApuntar();
  const borrar = useBorrarResultado();
  const editable = useEditable();
  const entradas: Entrada[] = s.datos.resultados.flatMap((r) => { const pc = s.prueba(r.prueba); return pc ? [{ t: r.creado, clave: r.id, r, pc }] : []; });
  // Los partidos que se quedaron sin jugar también pasan a la historia.
  for (const pc of s.pruebas) {
    for (const e of pc.enfrentamientos) if (e.estado === 'no_presentado' && pc.estado === 'cerrada') entradas.push({ t: pc.cerradaEn!, clave: e.id, e, pc });
    if (pc.estado === 'anulada') entradas.push({ t: pc.cerradaEn!, clave: pc.prueba.id, pc });
  }
  entradas.sort((a, b) => b.t - a.t);
  if (!entradas.length) return <Vacio emoji="📜" titulo={di('La historia está por escribir', 'Historia idazteko dago')}>{di('Cuando apuntéis el primer resultado, saldrá aquí.', 'Lehen emaitza apuntatzen duzuenean, hemen agertuko da.')}</Vacio>;

  const dias = new Map<string, Entrada[]>();
  for (const e of entradas) { const d = fechaRelativa(e.t, ahora()); dias.set(d, [...(dias.get(d) ?? []), e]); }
  return (
    <>
      {[...dias].map(([dia, lista], k) => (
        <section key={dia}>
          <div className="seccion" style={{ marginTop: k ? 26 : 4 }}><h2>{dia}</h2></div>
          <div className="pila">
            {lista.map(({ r, e, pc, clave, t }, i) => (
              <Tarjeta key={clave} i={i} alto={k || i > 4 ? 150 : undefined} className="rellena" style={{ padding: '14px 16px' }} onClick={() => (r && editable(pc) ? apuntar(pc, r.clase === 'duelo' ? r.jugadores : undefined, r) : nav.abrir({ tipo: 'prueba', id: pc.prueba.id }))}>
                <div className="fila mini suave" style={{ marginBottom: 10, gap: 7 }}>
                  <span style={{ fontSize: '1rem' }}>{pc.prueba.emoji}</span><b style={{ color: 'var(--tinta)' }}>{pc.prueba.nombre}</b>
                  {pc.prueba.desempate && <span className="etiqueta rojo">{di('Desempate', 'Desenpatea')}</span>}
                  <span style={{ marginLeft: 'auto' }}>{horaDe(t)}</span>
                </div>
                {r?.clase === 'duelo' ? <MarcadorDuelo r={r} pc={pc} />
                  : r?.clase === 'conjunta' ? <OrdenLlegada r={r} pc={pc} />
                    : e ? <><MarcadorNoJugado e={e} /><p className="cronica" style={{ marginTop: 10 }}><b>{di('INCOMPARECENCIA.', 'EZ DIRA AGERTU.')}</b> {di('No se jugó a tiempo: derrota para los dos.', 'Ez zen garaiz jokatu: porrota bientzat.')}</p></>
                      : <p className="cronica"><b>{di('PRUEBA ANULADA.', 'PROBA BALIOGABEA.')}</b> {di('Nadie jugó a tiempo y queda fuera del cómputo.', 'Inork ez zuen garaiz jokatu, eta kontaketatik kanpo geratu da.')}</p>}
                {r && (
                  <>
                    <p className="cronica" style={{ marginTop: 11 }}><b>{comentar(r, pc, s.datos.atletas).titular}</b> {comentar(r, pc, s.datos.atletas).texto}</p>
                    <p className="mini suave" style={{ marginTop: 8 }}>{di(`Apuntado por ${s.atleta(r.autor).nombre}`, `${nork(s.atleta(r.autor).nombre)} apuntatua`)}{r.editadoPor && di(`, corregido por ${s.atleta(r.editadoPor).nombre}`, `, ${nork(s.atleta(r.editadoPor).nombre)} zuzendua`)}</p>
                    {editable(pc) && ( // «Modificar» hace lo mismo que tocar la tarjeta: el toque le llega a ella
                      <div className="par-botones">
                        <Boton chico tono="gris"><IcoLapiz />{di('Modificar', 'Aldatu')}</Boton>
                        <Boton chico tono="gris" onClick={(ev) => { ev.stopPropagation(); void borrar(r); }}><IcoPapelera />{di('Borrar', 'Ezabatu')}</Boton>
                      </div>
                    )}
                  </>
                )}
              </Tarjeta>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function MarcadorDuelo({ r, pc }: { r: Extract<Resultado, { clase: 'duelo' }>; pc: PruebaCalculada }) {
  const { atleta } = useAlmacen();
  const [a, b] = r.jugadores;
  const lado = (x: AtletaId) => <span className={`lado ${r.ganador !== 'tablas' && r.ganador !== x ? 'pierde' : ''}`}><span className="con-x2"><Avatar id={x} t={38} />{pc.prueba.comodines.includes(x) && <X2 />}</span><span className="corta">{atleta(x).nombre}</span></span>;
  return <div className="partido">{lado(a)}<span className="marcador" style={{ fontSize: '1.5rem' }}>{r.marcador ? `${r.marcador[0]}-${r.marcador[1]}` : r.ganador === 'tablas' ? '½-½' : r.ganador === a ? '1-0' : '0-1'}</span>{lado(b)}</div>;
}
function MarcadorNoJugado({ e }: { e: Enfrentamiento }) {
  const { atleta } = useAlmacen();
  return <div className="partido">{e.jugadores.map((x, i) => [i === 1 && <span key="m" className="marcador" style={{ color: 'var(--rojo)' }}>✕</span>, <span key={x} className="lado pierde"><Avatar id={x} t={38} /><span className="corta">{atleta(x).nombre}</span></span>])}</div>;
}
