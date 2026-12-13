import { useState } from 'react';
import {
  abrirVotacion, alternarComodin, alternarExencion, aplicarFechaLimite, borrarPrueba, cerrarPrueba, crearDesempate, crearPrueba,
  editarPrueba, irAlPaso, lanzarCeremonia, reabrirOlimpiadas, reiniciar, type DatosPrueba,
} from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { plazo, useAhora } from '../datos/reloj';
import { CATALOGO, EMOJIS } from '../nucleo/catalogo';
import type { PruebaCalculada } from '../nucleo/clasificacion';
import { comodines, haJugado, impedimentoComodin } from '../nucleo/general';
import { IDS, type AtletaId, type Marcador, type TipoPrueba } from '../nucleo/tipos';
import { lista, UNIDAD } from '../nucleo/texto';
import { intentar } from '../ui/avisos';
import { Avatar, Boton, Emoji, Interruptor, Pulsable, Seccion, Segmentos, Tarjeta, X2 } from '../ui/basicos';
import { IcoCandado, IcoLapiz, IcoSeguir, IcoSuma } from '../ui/iconos';
import { Pantalla, useNav } from '../ui/navegacion';
import { ListaAtletas } from './FormAtleta';
import { EstadoPrueba } from './Partidos';

export function Gestion() {
  const s = useAlmacen();
  const nav = useNav();
  const { sala } = s.datos;
  const p = plazo(useAhora(5000));
  const normales = s.pruebas.filter((x) => !x.prueba.desempate);
  const desempates = s.pruebas.filter((x) => x.prueba.desempate);
  const enJuego = sala.fase === 'juego' || sala.fase === 'votacion';
  const faltan = s.situacion.abiertas.reduce((n, x) => n + x.total - x.jugados, 0);
  const sinColocar = IDS.reduce((n, a) => n + comodines(s.datos, a).disponibles, 0);

  return (
    <Pantalla titulo="Gestión" atras subtitulo="El despacho del comité olímpico, o sea, tú">
      <SiguientePaso />

      <Seccion titulo="Pruebas">{enJuego && <button type="button" onClick={() => nav.abrirHoja('Añadir prueba', <Catalogo />)}>Añadir</button>}</Seccion>
      <Tarjeta i={1} className="lista">
        {normales.map((pc) => <FilaGestion key={pc.prueba.id} pc={pc} />)}
        {enJuego && (
          <Pulsable hundir={0.98} className="opcion" style={{ color: 'var(--azul)', fontWeight: 600 }} onClick={() => nav.abrirHoja('Añadir prueba', <Catalogo />)}>
            <span className="emoji" style={{ background: 'rgba(10,111,214,.1)' }}><IcoSuma /></span>Añadir prueba
          </Pulsable>
        )}
      </Tarjeta>

      {desempates.length > 0 && <><Seccion titulo="Desempates" /><Tarjeta className="lista">{desempates.map((pc) => <FilaGestion key={pc.prueba.id} pc={pc} />)}</Tarjeta></>}

      <Seccion titulo="Atletas" />
      <Tarjeta i={2} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja('Atletas', <ListaAtletas />)}><Emoji>🪪</Emoji><span className="crece">Nombres, apodos y fotos</span><IcoSeguir /></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrir({ tipo: 'exenciones' })}><Emoji>🃏</Emoji><span className="crece">Exentos y comodines</span>{sinColocar > 0 && <X2> {sinColocar} sin poner</X2>}<IcoSeguir /></Pulsable>
      </Tarjeta>

      <Seccion titulo="Cierre y ceremonia" />
      <Tarjeta i={3} className="lista">
        <div className="fila">
          <Emoji t={34}>⏰</Emoji>
          <span className="crece"><b style={{ fontWeight: 600 }}>Fecha límite</b><span className="mini suave" style={{ display: 'block' }}>
            {sala.cierre ? 'Aplicada: lo no jugado cuenta como derrota o queda anulado.' : p.terminado ? (faltan ? 'Ya ha pasado. Puedes cerrar lo que falta.' : 'Ya ha pasado y no falta nada.') : 'Se activa el 6 de enero, cuando acabe el plazo.'}</span></span>
          {enJuego && (sala.cierre
            ? <Boton chico tono="gris" onClick={() => intentar(() => aplicarFechaLimite(s.codigo, false), 'Olimpiadas reabiertas')}>Reabrir</Boton>
            : <Boton chico tono="claro" disabled={!p.terminado || !faltan} onClick={() => cerrarPorFecha(s, nav)}>Cerrar</Boton>)}
        </div>
        <div className="fila">
          <Emoji t={34}>🗳️</Emoji>
          <span className="crece"><b style={{ fontWeight: 600 }}>Votación</b><span className="mini suave" style={{ display: 'block' }}>{sala.fase === 'juego' ? 'Se pueden enviar propuestas. Al abrirla, ya no.' : sala.fase === 'votacion' ? 'Abierta: todos pueden votar.' : 'Cerrada.'}</span></span>
          {enJuego && <Interruptor aria-label="Abrir votación" activo={sala.fase === 'votacion'} onClick={() => intentar(() => abrirVotacion(s.codigo, sala.fase === 'juego'), sala.fase === 'juego' ? 'Votación abierta. ¡A las urnas!' : 'Votación cerrada')} />}
        </div>
        {!enJuego && <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: '¿Deshacer la ceremonia?', texto: 'Se borra el veredicto y vuelve la votación. Los resultados no se tocan.', aceptar: 'Deshacer', peligro: true })) await intentar(() => reabrirOlimpiadas(s.codigo));
        }}><Emoji>↩️</Emoji><span className="crece">Deshacer la ceremonia</span></Pulsable>}
      </Tarjeta>

      <Seccion titulo="Zona peligrosa" />
      <Tarjeta i={4} className="lista">
        <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: '¿Borrar todos los resultados?', texto: 'Se borran resultados, desempates, propuestas y votos. Se quedan atletas, pruebas, exentos y comodines. No se puede deshacer.', aceptar: 'Borrar resultados', peligro: true })) await intentar(() => reiniciar(s.codigo, s.datos, 'resultados'), 'Marcadores a cero');
        }}><Emoji>🧽</Emoji><span className="crece" style={{ color: '#a90f24' }}>Borrar resultados</span></Pulsable>
        <Pulsable hundir={0.98} className="opcion" onClick={async () => {
          if (await nav.confirmar({ titulo: '¿Empezar de cero?', texto: 'Se borra todo: atletas, fotos, pruebas y resultados. El enlace sigue siendo el mismo. No se puede deshacer.', aceptar: 'Borrarlo todo', peligro: true })) await intentar(() => reiniciar(s.codigo, s.datos, 'todo'), 'Como recién estrenada');
        }}><Emoji>💣</Emoji><span className="crece" style={{ color: '#a90f24' }}>Empezar de cero</span></Pulsable>
      </Tarjeta>
    </Pantalla>
  );
}

type S = ReturnType<typeof useAlmacen>;
type N = ReturnType<typeof useNav>;
async function cerrarPorFecha(s: S, nav: N) {
  const anuladas = s.situacion.abiertas.filter((x) => !x.jugados).map((x) => x.prueba.nombre);
  const texto = `Los uno contra uno que falten serán derrota para los dos.${anuladas.length ? ` ${lista(anuladas)}: sin jugar, ${anuladas.length === 1 ? 'queda anulada' : 'quedan anuladas'}.` : ''}`;
  if (await nav.confirmar({ titulo: '¿Cerrar las olimpiadas?', texto, aceptar: 'Cerrar' })) await intentar(() => aplicarFechaLimite(s.codigo, true), 'Olimpiadas cerradas');
}

/** Dice en cada momento qué toca hacer. */
function SiguientePaso() {
  const s = useAlmacen();
  const nav = useNav();
  const [ocupado, setOcupado] = useState(false);
  const p = plazo(useAhora(5000));
  const { sala } = s.datos;
  const { abiertas, empatesPendientes, desempatesAbiertos, listaParaCeremonia } = s.situacion;
  const nombres = (g: AtletaId[]) => lista(g.map((a) => s.atleta(a).nombre));
  const votos = s.participacion.filter((x) => x.accion === 'vota').length;

  const paso = (() => {
    if (sala.fase === 'fin') return { emoji: '🏁', titulo: 'Olimpiadas terminadas', texto: 'Descansa, que te lo has ganado.' };
    if (sala.fase === 'ceremonia') return { emoji: '🎇', titulo: 'La ceremonia está en marcha', texto: 'Cualquier móvil y la tele la están viendo.', boton: 'Empezarla otra vez', accion: () => intentar(() => irAlPaso(s.codigo, 0)) };
    if (empatesPendientes.length) {
      const grupo = empatesPendientes[0];
      return { emoji: '⚔️', titulo: `Empate entre ${nombres(grupo)}`, texto: 'Hace falta una prueba de desempate antes de la ceremonia. Elige el juego.', boton: 'Crear desempate', accion: async () => nav.abrirHoja('Desempate', <Catalogo grupo={grupo} />) };
    }
    if (desempatesAbiertos.length) return { emoji: '⚔️', titulo: 'Desempate en juego', texto: `${nombres(desempatesAbiertos[0].prueba.desempate!)} se lo juegan a ${desempatesAbiertos[0].prueba.nombre}.` };
    if (abiertas.length && p.terminado && !sala.cierre) return { emoji: '⏰', titulo: 'Se acabó el plazo', texto: 'Quedan partidos sin jugar. Ciérralos para poder repartir medallas.', boton: 'Cerrar lo que falta', accion: () => cerrarPorFecha(s, nav) };
    if (listaParaCeremonia && sala.fase === 'juego') return { emoji: '🗳️', titulo: 'Todo jugado. Toca votar', texto: 'Abre la votación del premio y el castigo antes de la ceremonia.', boton: 'Abrir votación', accion: () => intentar(() => abrirVotacion(s.codigo, true), 'Votación abierta. ¡A las urnas!') };
    if (listaParaCeremonia) return {
      emoji: '🎆', titulo: 'Todo listo para la clausura', texto: votos < 8 ? `Han entrado ${votos} de 8 votos. Puedes esperar o lanzarla ya.` : 'Han votado todos. Enciende la tele y reúne a la familia.', boton: 'Lanzar la ceremonia', oro: true,
      accion: async () => {
        if (await nav.confirmar({ titulo: '¿Lanzamos la ceremonia?', texto: 'Saldrá en todos los móviles y en la tele. A partir de ahora no se pueden tocar resultados ni votos.', aceptar: 'Que empiece' })) await intentar(() => lanzarCeremonia(s.codigo, s.oficial));
      },
    };
    const n = abiertas.reduce((x, y) => x + y.total - y.jugados, 0);
    return { emoji: '🏟️', titulo: 'Olimpiadas en juego', texto: s.pruebas.length ? (n === 1 ? 'Queda 1 partido por jugar.' : `Quedan ${n} partidos por jugar.`) : 'Añade la primera prueba para empezar.' };
  })();

  return (
    <Tarjeta className="rellena" style={{ background: 'linear-gradient(130deg, #fff 40%, #e4effb)' }}>
      <div className="fila" style={{ alignItems: 'flex-start' }}><Emoji>{paso.emoji}</Emoji><div className="crece"><h2 style={{ fontSize: '1.25rem', letterSpacing: '-0.02em' }}>{paso.titulo}</h2><p className="suave" style={{ marginTop: 4 }}>{paso.texto}</p></div></div>
      {'boton' in paso && paso.boton && <Boton ancho disabled={ocupado} tono={'oro' in paso ? 'oro' : ''} style={{ marginTop: 16 }} onClick={async () => { setOcupado(true); await paso.accion?.(); setOcupado(false); }}>{paso.boton}</Boton>}
    </Tarjeta>
  );
}

function FilaGestion({ pc }: { pc: PruebaCalculada }) {
  const nav = useNav();
  return (
    <Pulsable hundir={0.98} className="opcion" onClick={() => nav.abrirHoja('Editar prueba', <FormPrueba pc={pc} />)}>
      <Emoji>{pc.prueba.emoji}</Emoji><span className="crece corta" style={{ fontWeight: 600 }}>{pc.prueba.nombre}</span><EstadoPrueba pc={pc} />
      <span style={{ color: 'var(--tinta3)', display: 'grid' }}><IcoLapiz /></span>
    </Pulsable>
  );
}

function Catalogo({ grupo }: { grupo?: AtletaId[] }) {
  const s = useAlmacen();
  const nav = useNav();
  const [propia, setPropia] = useState<DatosPrueba | null>(null);
  const existentes = s.datos.pruebas.filter((p) => !p.desempate);
  const puestas = new Set(existentes.map((p) => p.nombre.toLowerCase()));
  // Para un desempate valen las de siempre; para añadir, solo las que faltan.
  const opciones: DatosPrueba[] = grupo ? [...existentes, ...CATALOGO.filter((c) => !puestas.has(c.nombre.toLowerCase()))] : CATALOGO.filter((c) => !puestas.has(c.nombre.toLowerCase()));
  if (propia) return <FormPrueba inicial={propia} grupo={grupo} />;
  return (
    <div className="pila" style={{ gap: 16 }}>
      {grupo && <p className="suave" style={{ padding: '0 4px' }}>Lo juegan {lista(grupo.map((a) => s.atleta(a).nombre))}. No da puntos ni medallas: solo decide quién queda por delante.</p>}
      <Boton ancho onClick={() => setPropia({ nombre: '', emoji: '⭐', descripcion: '', tipo: grupo?.length === 2 ? 'liguilla' : 'conjunta', marcador: 'ninguno' })}><IcoSuma /> Crear una desde cero</Boton>
      <div className="carta lista">
        {opciones.map((c) => (
          <Pulsable key={c.nombre} hundir={0.98} className="opcion" onClick={() => setPropia({ nombre: c.nombre, emoji: c.emoji, descripcion: c.descripcion, tipo: c.tipo, marcador: c.marcador })}>
            <Emoji>{c.emoji}</Emoji><span className="crece"><b style={{ fontWeight: 600 }}>{c.nombre}</b><span className="mini suave" style={{ display: 'block' }}>{c.tipo === 'liguilla' ? 'Uno contra uno' : 'Todos a la vez'}{c.marcador !== 'ninguno' && `, con ${UNIDAD[c.marcador].nombre.toLowerCase()}`}</span></span><IcoSeguir />
          </Pulsable>
        ))}
      </div>
      <Boton ancho tono="gris" onClick={nav.cerrarHoja}>Cancelar</Boton>
    </div>
  );
}

const MARCADORES: Record<TipoPrueba, Marcador[]> = { liguilla: ['goles', 'sets', 'puntos', 'ninguno'], conjunta: ['puntos', 'dinero', 'ninguno'] };

function FormPrueba({ pc, inicial, grupo }: { pc?: PruebaCalculada; inicial?: DatosPrueba; grupo?: AtletaId[] }) {
  const s = useAlmacen();
  const nav = useNav();
  const actual = pc ? s.prueba(pc.prueba.id) : undefined;
  const [d, setD] = useState<DatosPrueba>(() => {
    const x = pc?.prueba ?? inicial!;
    return { nombre: x.nombre, emoji: x.emoji, descripcion: x.descripcion, tipo: x.tipo, marcador: x.marcador };
  });
  const [ocupado, setOcupado] = useState(false);
  const jugada = !!actual?.jugados;
  const enJuego = s.datos.sala.fase === 'juego' || s.datos.sala.fase === 'votacion';
  const guardar = async () => {
    setOcupado(true);
    const limpio = { ...d, nombre: d.nombre.trim(), descripcion: d.descripcion.trim() };
    const ok = await intentar(() => (pc ? editarPrueba(s.codigo, s.datos, pc.prueba, limpio) : grupo ? crearDesempate(s.codigo, s.datos, limpio, grupo) : crearPrueba(s.codigo, s.datos, limpio)),
      pc ? 'Prueba guardada' : `${limpio.emoji} ${limpio.nombre} entra en el programa olímpico`);
    setOcupado(false);
    if (ok) nav.cerrarHoja();
  };
  return (
    <form className="pila" style={{ gap: 18 }} onSubmit={(e) => { e.preventDefault(); void guardar(); }}>
      <div className="fila"><Emoji t={54}>{d.emoji}</Emoji><label className="campo crece"><span className="sr">Nombre</span><input value={d.nombre} maxLength={22} placeholder="Nombre de la prueba" onChange={(e) => setD({ ...d, nombre: e.target.value })} /></label></div>
      <div className="emojis" role="radiogroup" aria-label="Icono">
        {EMOJIS.map((e) => <Pulsable key={e} hundir={0.8} role="radio" aria-checked={d.emoji === e} aria-label={e} onClick={() => setD({ ...d, emoji: e })}>{e}</Pulsable>)}
      </div>
      <label className="campo"><span>Descripción</span><textarea rows={2} maxLength={160} value={d.descripcion} placeholder="Normas de la casa, trampas permitidas…" onChange={(e) => setD({ ...d, descripcion: e.target.value })} /></label>
      {jugada ? <p className="mini suave">Ya hay resultados, así que el tipo y el marcador no se pueden cambiar.</p> : (
        <>
          <div className="campo"><span>Cómo se juega</span><Segmentos<TipoPrueba> etiqueta="Tipo" valor={d.tipo} alCambiar={(tipo) => setD({ ...d, tipo, marcador: MARCADORES[tipo].includes(d.marcador) ? d.marcador : 'ninguno' })} opciones={[{ id: 'liguilla', texto: 'Uno contra uno' }, { id: 'conjunta', texto: 'Todos a la vez' }]} />
            <p className="mini suave" style={{ padding: '2px 6px' }}>{d.tipo === 'liguilla' ? 'Se crean solos los partidos de todos contra todos.' : 'Una sola partida. Se apunta el orden de llegada.'}</p></div>
          <div className="campo"><span>Qué se apunta</span><Segmentos<Marcador> etiqueta="Marcador" valor={d.marcador} alCambiar={(marcador) => setD({ ...d, marcador })} opciones={MARCADORES[d.tipo].map((m) => ({ id: m, texto: m === 'ninguno' ? (d.tipo === 'liguilla' ? 'Quién gana' : 'Solo orden') : UNIDAD[m].nombre }))} /></div>
        </>
      )}
      <Boton ancho type="submit" disabled={!d.nombre.trim() || ocupado}>{ocupado ? 'Guardando…' : pc ? 'Guardar cambios' : grupo ? 'Crear desempate' : 'Añadir prueba'}</Boton>
      {pc && actual && enJuego && (
        <>
          {pc.prueba.cerradaEn
            ? <Boton ancho tono="gris" onClick={async () => { if (await intentar(() => cerrarPrueba(s.codigo, pc.prueba, false), 'Prueba reabierta')) nav.cerrarHoja(); }}>Reabrir la prueba</Boton>
            : actual.motivo !== 'completa' && !s.datos.sala.cierre && <Boton ancho tono="gris" onClick={async () => {
              const texto = actual.jugados ? 'Los partidos que faltan serán derrota para los dos.' : 'No se ha jugado nada, así que quedará anulada y no contará para nadie.';
              if (await nav.confirmar({ titulo: `¿Cerrar ${pc.prueba.nombre}?`, texto, aceptar: 'Cerrar la prueba' }) && await intentar(() => cerrarPrueba(s.codigo, pc.prueba, true), 'Prueba cerrada')) nav.cerrarHoja();
            }}>Cerrar la prueba ya</Boton>}
          <Boton ancho tono="peligro" onClick={async () => {
            if (await nav.confirmar({ titulo: `¿Borrar ${pc.prueba.nombre}?`, texto: 'Se borra la prueba con todos sus resultados. No se puede deshacer.', aceptar: 'Borrar prueba', peligro: true }) && await intentar(() => borrarPrueba(s.codigo, s.datos, pc.prueba), 'Prueba borrada')) nav.cerrarHoja();
          }}>Borrar prueba</Boton>
        </>
      )}
    </form>
  );
}

export function Exenciones() {
  const s = useAlmacen();
  const pruebas = s.pruebas.filter((p) => !p.prueba.desempate);
  const enJuego = s.datos.sala.fase === 'juego' || s.datos.sala.fase === 'votacion';
  return (
    <Pantalla titulo="Exentos y comodines" atras subtitulo="Cada prueba que alguien se salta le da un ×2 para otra. Hay que ponerlo antes de que juegue en ella.">
      {IDS.map((a, i) => {
        const c = comodines(s.datos, a);
        return (
          <Tarjeta key={a} i={i} style={{ marginBottom: 16 }}>
            <div className="cabecera-prueba"><Avatar id={a} t={48} /><h3 className="crece corta">{s.atleta(a).nombre}</h3>
              {c.ganados.length > 0 && (c.disponibles > 0 ? <X2> {c.disponibles} sin poner</X2> : <span className="etiqueta verde">×2 colocado</span>)}</div>
            <div className="mini suave" style={{ textAlign: 'right', padding: '0 18px 8px', fontWeight: 600 }}>Exento</div>
            <div className="lista" style={{ borderTop: '0.5px solid var(--linea)' }}>
              {pruebas.map(({ prueba: p }) => {
                const exento = p.exentos.includes(a);
                const puesto = p.comodines.includes(a);
                const jugado = haJugado(s.datos, p.id, a);
                const pega = impedimentoComodin(s.datos, p, a);
                const bloqueadaExencion = !enJuego || (!exento && (jugado || puesto)) || !!p.cerradaEn || !!s.datos.sala.cierre || (p.tipo === 'conjunta' && s.datos.resultados.some((r) => r.prueba === p.id));
                return (
                  <div key={p.id} className="fila" data-prueba={p.nombre} data-atleta={a}>
                    <span style={{ fontSize: '1.25rem' }}>{p.emoji}</span>
                    <span className="crece"><span className="corta" style={{ display: 'block', fontWeight: 600 }}>{p.nombre}</span>
                      {jugado && <span className="mini suave" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}><IcoCandado />Ya ha jugado</span>}</span>
                    {(puesto || (!exento && c.disponibles > 0)) && (
                      <Pulsable aria-pressed={puesto} aria-label={`Comodín de ${s.atleta(a).nombre} en ${p.nombre}`} disabled={!enJuego || jugado || (!puesto && !!pega)} onClick={() => intentar(() => alternarComodin(s.codigo, s.datos, p, a), puesto ? 'Comodín retirado' : `×2 para ${s.atleta(a).nombre} en ${p.nombre}`)}
                        className={puesto ? 'x2' : 'etiqueta azul'} style={{ height: 34, borderRadius: 12, padding: '0 12px', fontSize: '.875rem', opacity: !puesto && pega ? 0.35 : 1 }}>{puesto ? 'Lleva ×2' : 'Poner ×2'}</Pulsable>
                    )}
                    <Interruptor aria-label={`${s.atleta(a).nombre} exento en ${p.nombre}`} activo={exento} disabled={bloqueadaExencion} onClick={() => intentar(() => alternarExencion(s.codigo, s.datos, p, a))} />
                  </div>
                );
              })}
            </div>
          </Tarjeta>
        );
      })}
    </Pantalla>
  );
}
