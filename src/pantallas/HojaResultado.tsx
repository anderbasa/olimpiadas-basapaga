import { useState } from 'react';
import { motion } from 'motion/react';
import { borrarResultado, guardarResultado, type NuevoResultado } from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { useYo } from '../datos/sesion';
import { comentar, type Comentario } from '../nucleo/comentarista';
import type { PruebaCalculada } from '../nucleo/clasificacion';
import type { AtletaId, Conjunta, Duelo, Prueba, Resultado } from '../nucleo/tipos';
import { gana, horaDe, UNIDAD } from '../nucleo/texto';
import { avisar, intentar } from '../ui/avisos';
import { Avatar, Boton, Pulsable, REBOTE, X2 } from '../ui/basicos';
import { confeti } from '../ui/confeti';
import { IcoDeshacer, IcoLapiz, IcoPapelera, IcoResta, IcoSuma } from '../ui/iconos';
import { useNav } from '../ui/navegacion';
import { nork } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

/** Abre la hoja para apuntar (o corregir) un partido o una partida conjunta. */
export function useApuntar() {
  const nav = useNav();
  return (pc: PruebaCalculada, jugadores?: [AtletaId, AtletaId], existente?: Resultado | null) =>
    nav.abrirHoja(existente ? di('Modificar resultado', 'Aldatu emaitza') : pc.prueba.nombre,
      pc.prueba.tipo === 'liguilla' && jugadores
        ? <FormularioDuelo pc={pc} jugadores={jugadores} existente={(existente as Duelo) ?? null} />
        : <FormularioConjunta pc={pc} existente={(existente as Conjunta) ?? null} />);
}

/** Un resultado ya guardado, listo para volver a guardarlo tal cual. */
const otraVez = (r: Resultado, prueba: Prueba): NuevoResultado => (r.clase === 'duelo'
  ? { clase: 'duelo', prueba, jugadores: r.jugadores, marcador: r.marcador, ganador: r.ganador }
  : { clase: 'conjunta', prueba, orden: r.orden, puntuacion: r.puntuacion });

function useGuardar(pc: PruebaCalculada, inicial: Resultado | null) {
  const nav = useNav();
  const { codigo, datos } = useAlmacen();
  const yo = useYo();
  const [ocupado, setOcupado] = useState(false);
  const [cronica, setCronica] = useState<Comentario | null>(null);
  /** Lo que hay guardado ahora y lo que había justo antes, para poder volver atrás. */
  const [existente, setExistente] = useState(inicial);
  const [anterior, setAnterior] = useState<Resultado | null>(null);

  const ejecutar = async (accion: () => Promise<unknown>, bien?: string) => {
    setOcupado(true);
    const ok = await intentar(accion, bien);
    setOcupado(false);
    return ok;
  };
  const guardar = async (r: NuevoResultado, id: string) => {
    if (!yo || !(await ejecutar(() => guardarResultado(codigo, r, yo, existente)))) return;
    const { prueba, ...resto } = r;
    const guardado = { ...resto, id, prueba: prueba.id, autor: existente?.autor ?? yo, creado: existente?.creado ?? Date.now(), editado: null, editadoPor: existente ? yo : null } as Resultado;
    setAnterior(existente);
    setExistente(guardado);
    setCronica(comentar(guardado, pc, datos.atletas));
    confeti({ y: 0.62 });
    navigator.vibrate?.([18, 40, 28]);
  };
  const deshacer = async () => {
    if (!yo || !existente) return;
    const ok = anterior
      ? await ejecutar(() => guardarResultado(codigo, otraVez(anterior, pc.prueba), yo, existente), di('Deshecho. Vale el resultado de antes.', 'Desegina. Lehengo emaitzak balio du.'))
      : await ejecutar(() => borrarResultado(codigo, existente.id), di('Deshecho. Vuelve a estar pendiente.', 'Desegina. Berriro jokatzeke dago.'));
    if (ok) nav.cerrarHoja();
  };
  return { ocupado, cronica, guardar, existente, deshacer, modificar: () => setCronica(null) };
}

/** Borra un resultado preguntando antes, y deja unos segundos para arrepentirse. */
export function useBorrarResultado() {
  const nav = useNav();
  const { codigo, prueba } = useAlmacen();
  return async (r: Resultado) => {
    const pc = prueba(r.prueba);
    if (!(await nav.confirmar({ titulo: di('¿Borrar este resultado?', 'Emaitza hau ezabatu?'), texto: di('El partido vuelve a estar pendiente y se recalculan puntos, medallas y logros.', 'Partida berriro jokatzeke geratuko da, eta puntuak, dominak eta lorpenak berriro kalkulatuko dira.'), aceptar: di('Borrar resultado', 'Ezabatu emaitza'), peligro: true }))) return false;
    if (!(await intentar(() => borrarResultado(codigo, r.id)))) return false;
    avisar(di('Resultado borrado', 'Emaitza ezabatuta'), {
      icono: '🗑️',
      accion: pc && { texto: di('Deshacer', 'Desegin'), hacer: () => void intentar(() => guardarResultado(codigo, otraVez(r, pc.prueba), r.autor, null), di('Deshecho. El resultado ha vuelto.', 'Desegina. Emaitza itzuli da.')) },
    });
    return true;
  };
}

function Cronica({ c, ids, guardado: { ocupado, modificar, deshacer } }: { c: Comentario; ids: AtletaId[]; guardado: ReturnType<typeof useGuardar> }) {
  const nav = useNav();
  return (
    <div style={{ textAlign: 'center', padding: '10px 6px 6px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
        {ids.map((a, i) => (
          <motion.span key={a} initial={{ scale: 0, rotate: i ? 20 : -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.7, delay: 0.06 * i }} style={{ marginLeft: i ? -16 : 0, zIndex: 9 - i }}>
            <Avatar id={a} t={i ? 70 : 96} />
          </motion.span>
        ))}
      </div>
      <motion.h3 initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...REBOTE, delay: 0.12 }} style={{ fontSize: '1.75rem', fontWeight: 880, letterSpacing: '-0.035em' }}>{c.titular}</motion.h3>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...REBOTE, delay: 0.22 }} style={{ fontSize: '1.125rem', margin: '10px 0 26px' }}>{c.texto}</motion.p>
      <Boton ancho disabled={ocupado} onClick={nav.cerrarHoja}>{di('Que conste en acta', 'Jaso bedi aktan')}</Boton>
      <div className="par-botones">
        <Boton tono="gris" disabled={ocupado} onClick={modificar}><IcoLapiz />{di('Modificar', 'Aldatu')}</Boton>
        <Boton tono="gris" disabled={ocupado} onClick={deshacer}><IcoDeshacer />{di('Deshacer', 'Desegin')}</Boton>
      </div>
    </div>
  );
}

function BotonBorrar({ existente }: { existente: Resultado }) {
  const nav = useNav();
  const { atleta } = useAlmacen();
  const borrar = useBorrarResultado();
  return (
    <>
      <Boton ancho tono="peligro" onClick={async () => { if (await borrar(existente)) nav.cerrarHoja(); }}><IcoPapelera />{di('Borrar resultado', 'Ezabatu emaitza')}</Boton>
      <p className="mini suave" style={{ textAlign: 'center' }}>
        {di(`Lo apuntó ${atleta(existente.autor).nombre} a las ${horaDe(existente.creado)}`, `${nork(atleta(existente.autor).nombre)} apuntatu zuen (${horaDe(existente.creado)})`)}
        {existente.editadoPor && di(`. Lo corrigió ${atleta(existente.editadoPor).nombre}`, `. ${nork(atleta(existente.editadoPor).nombre)} zuzendu zuen`)}
      </p>
    </>
  );
}

function FormularioDuelo({ pc, jugadores, existente: inicial }: { pc: PruebaCalculada; jugadores: [AtletaId, AtletaId]; existente: Duelo | null }) {
  const { atleta } = useAlmacen();
  const conMarcador = pc.prueba.marcador !== 'ninguno';
  const ids = [...jugadores].sort() as [AtletaId, AtletaId];
  const [valores, setValores] = useState<[string, string]>(inicial?.marcador ? [`${inicial.marcador[0]}`, `${inicial.marcador[1]}`] : ['0', '0']);
  const [ganador, setGanador] = useState<Duelo['ganador'] | null>(inicial?.ganador ?? null);
  const guardado = useGuardar(pc, inicial);
  const { ocupado, cronica, guardar, existente } = guardado;
  const u = UNIDAD[pc.prueba.marcador];

  const n = valores.map((v) => Math.min(99999, parseInt(v, 10) || 0)) as [number, number];
  const poner = (i: 0 | 1, v: string) => setValores((x) => (i ? [x[0], v] : [v, x[1]]));
  const definitivo = conMarcador ? (n[0] === n[1] ? 'tablas' : ids[n[0] > n[1] ? 0 : 1]) : ganador;

  if (cronica) return <Cronica c={cronica} guardado={guardado} ids={definitivo === ids[1] ? [ids[1], ids[0]] : ids} />;
  return (
    <div className="pila" style={{ gap: 16 }}>
      {conMarcador ? (
        <div className="marcador-grande">
          {ids.map((a, k) => {
            const i = k as 0 | 1;
            return (
              <div key={a} className={`lado c-${atleta(a).color}`}>
                <Avatar id={a} t={64} />
                <b className="corta">{atleta(a).nombre}</b>
                {pc.prueba.comodines.includes(a) && <X2 />}
                <input inputMode="numeric" pattern="[0-9]*" value={valores[i]} aria-label={di(`${u.nombre} de ${atleta(a).nombre}`, `${u.nombre}: ${atleta(a).nombre}`)}
                  onFocus={(e) => e.target.select()} onChange={(e) => poner(i, e.target.value.replace(/\D/g, '').slice(0, 5))} onBlur={() => poner(i, `${n[i]}`)} />
                <div className="paso">
                  <Pulsable hundir={0.86} aria-label={di(`Quitar uno a ${atleta(a).nombre}`, `Kendu bat: ${atleta(a).nombre}`)} disabled={n[i] === 0} onClick={() => poner(i, `${Math.max(0, n[i] - 1)}`)}><IcoResta /></Pulsable>
                  <Pulsable hundir={0.86} className="mas" aria-label={di(`Sumar uno a ${atleta(a).nombre}`, `Gehitu bat: ${atleta(a).nombre}`)} onClick={() => poner(i, `${n[i] + 1}`)}><IcoSuma /></Pulsable>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="elegir" role="radiogroup" aria-label={di('¿Quién gana?', 'Nork irabazi du?')}>
          {ids.map((a) => (
            <Pulsable key={a} role="radio" aria-checked={ganador === a} className={`c-${atleta(a).color}`} onClick={() => setGanador(a)}>
              <Avatar id={a} t={46} /><span className="crece corta">{gana(atleta(a).nombre)}</span>{pc.prueba.comodines.includes(a) && <X2 />}
            </Pulsable>
          ))}
          <Pulsable role="radio" aria-checked={ganador === 'tablas'} onClick={() => setGanador('tablas')}>
            <span className="emoji">🤝</span>{di('Tablas', 'Berdinketa')}
          </Pulsable>
        </div>
      )}
      <Boton ancho disabled={!definitivo || ocupado} onClick={() => definitivo && guardar({ clase: 'duelo', prueba: pc.prueba, jugadores: ids, marcador: conMarcador ? n : null, ganador: definitivo }, `${pc.prueba.id}__${ids[0]}__${ids[1]}`)}>
        {ocupado ? di('Guardando…', 'Gordetzen…') : !definitivo ? di('¿Quién ha ganado?', 'Nork irabazi du?') : definitivo === 'tablas' ? di(`Guardar ${conMarcador ? 'empate' : 'tablas'}`, 'Gorde berdinketa') : gana(atleta(definitivo).nombre)}
      </Boton>
      {existente && <BotonBorrar existente={existente} />}
    </div>
  );
}

function FormularioConjunta({ pc, existente: inicial }: { pc: PruebaCalculada; existente: Conjunta | null }) {
  const { atleta } = useAlmacen();
  const [orden, setOrden] = useState<AtletaId[]>(inicial?.orden ?? []);
  const [puntos, setPuntos] = useState<Partial<Record<AtletaId, string>>>(
    () => Object.fromEntries(Object.entries(inicial?.puntuacion ?? {}).map(([k, v]) => [k, `${v}`])));
  const guardado = useGuardar(pc, inicial);
  const { ocupado, cronica, guardar, existente } = guardado;
  const u = UNIDAD[pc.prueba.marcador];
  const total = pc.participantes.length;

  const tocar = (a: AtletaId) => setOrden((o) => {
    if (o.includes(a)) return o.filter((x) => x !== a);
    const nuevo = [...o, a];
    // El último cae por su propio peso.
    return nuevo.length === total - 1 ? [...nuevo, ...pc.participantes.filter((p) => !nuevo.includes(p))] : nuevo;
  });
  const puntuacion = Object.fromEntries(Object.entries(puntos).filter(([, v]) => v !== '' && v !== '-').map(([k, v]) => [k, Number(v)]));

  if (cronica) return <Cronica c={cronica} guardado={guardado} ids={orden} />;
  return (
    <div className="pila" style={{ gap: 16 }}>
      <p className="suave" style={{ padding: '0 4px' }}>{di('Toca a los atletas por orden de llegada, del 1º al último.', 'Ukitu atletak sailkapenaren ordenan, lehenengotik azkenera.')}</p>
      <div className="elegir">
        {pc.participantes.map((a) => {
          const p = orden.indexOf(a);
          return (
            <Pulsable key={a} aria-checked={p >= 0} role="checkbox" className={`c-${atleta(a).color}`} onClick={() => tocar(a)}>
              <Avatar id={a} t={46} /><span className="crece corta">{atleta(a).nombre}</span>{pc.prueba.comodines.includes(a) && <X2 />}
              {p >= 0 && p < 3
                ? <motion.span key={p} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.45 }} className={`medalla ${['oro', 'plata', 'bronce'][p]}`} style={{ '--t': '36px' } as never}><span style={{ position: 'relative' }}>{p + 1}</span></motion.span>
                : <span className="puesto-n">{p >= 0 ? p + 1 : ''}</span>}
            </Pulsable>
          );
        })}
      </div>
      {pc.prueba.marcador !== 'ninguno' && orden.length === total && (
        <motion.div className="carta rellena" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={REBOTE}>
          <p className="mini suave" style={{ marginBottom: 10 }}>{di(`${u.nombre} al final, si los lleváis apuntados. Es opcional.`, `${u.nombre} amaieran, apuntatuta badituzue. Aukerakoa da.`)}</p>
          <div className="pila">
            {orden.map((a) => (
              <label key={a} className="fila">
                <span className="crece corta" style={{ fontWeight: 600 }}>{atleta(a).nombre}</span>
                <span className="campo" style={{ width: 130 }}>
                  <input inputMode="text" value={puntos[a] ?? ''} placeholder="–" style={{ textAlign: 'right' }}
                    onChange={(e) => setPuntos((x) => ({ ...x, [a]: e.target.value.replace(/[^\d-]/g, '').replace(/(?!^)-/g, '').slice(0, 7) }))} />
                </span>
              </label>
            ))}
          </div>
        </motion.div>
      )}
      <Boton ancho disabled={orden.length !== total || ocupado} onClick={() => guardar({ clase: 'conjunta', prueba: pc.prueba, orden, puntuacion: Object.keys(puntuacion).length ? puntuacion : null }, `${pc.prueba.id}__conjunta`)}>
        {ocupado ? di('Guardando…', 'Gordetzen…') : orden.length === total ? di('Guardar clasificación', 'Gorde sailkapena') : orden.length ? di(`¿Quién ha quedado ${orden.length + 1}º?`, `Nor geratu da ${orden.length + 1}. postuan?`) : di('¿Quién ha ganado?', 'Nork irabazi du?')}
      </Boton>
      {existente && <BotonBorrar existente={existente} />}
    </div>
  );
}
