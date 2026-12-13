import { useState } from 'react';
import { motion } from 'motion/react';
import { useAlmacen } from '../datos/almacen';
import { plazo, useAhora, useReloj } from '../datos/reloj';
import { useYo } from '../datos/sesion';
import { comentar } from '../nucleo/comentarista';
import type { FilaGeneral } from '../nucleo/general';
import { rachas, rachaDestacada } from '../nucleo/estadisticas';
import { IDS, type Medalla as TMedalla } from '../nucleo/tipos';
import { campeon, plural, puntos } from '../nucleo/texto';
import { Avatar, Boton, Contador, Emoji, Flecha, Medalla, Pulsable, Seccion, Segmentos, Tarjeta, Vacio, X2 } from '../ui/basicos';
import { Logo } from '../ui/Logo';
import { Pantalla, useNav } from '../ui/navegacion';
import { useApuntar } from './HojaResultado';
import { pendientes } from './Partidos';
import { noren } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

type Vista = 'oficial' | 'directo' | 'medallero';
let vistaRecordada: Vista = 'oficial';

export function Ranking() {
  const s = useAlmacen();
  const nav = useNav();
  const yo = useYo();
  const [vista, setVista] = useState<Vista>(vistaRecordada);
  const cambiar = (v: Vista) => { vistaRecordada = v; setVista(v); };
  const general = vista === 'directo' ? s.directo : s.oficial;
  const flechas = s.flechas[vista === 'directo' ? 'directo' : 'oficial'];
  const nadaCerrado = s.oficial.filas.every((f) => f.puntos === 0);
  const ultimo = [...s.datos.resultados].sort((a, b) => b.creado - a.creado)[0];
  const fin = s.datos.sala.fase === 'fin';

  return (
    <Pantalla titulo={vista === 'medallero' ? di('Medallero', 'Dominak') : di('Ranking', 'Sailkapena')}
      derecha={yo && <Pulsable aria-label={di('Tu perfil', 'Zure profila')} onClick={(e) => nav.verAtleta(yo, e.currentTarget)}><Avatar id={yo} t={32} /></Pulsable>}>
      {fin ? <Campeon /> : <Cuenta />}

      <div style={{ margin: '16px 0 14px' }}>
        <Segmentos etiqueta={di('Clasificación', 'Sailkapena')} valor={vista} alCambiar={cambiar}
          opciones={[{ id: 'oficial', texto: di('Oficial', 'Ofiziala') }, { id: 'directo', texto: di('En directo', 'Zuzenean') }, { id: 'medallero', texto: di('Medallero', 'Dominak') }]} />
        <p className="mini suave" style={{ padding: '9px 6px 0' }}>
          {vista === 'oficial' ? (nadaCerrado ? di('Aún no hay pruebas terminadas. Mira «En directo» para ver cómo va la cosa.', 'Oraindik ez dago amaitutako probarik. Begiratu «Zuzenean» nola doan ikusteko.') : di('Cuenta solo las pruebas terminadas.', 'Amaitutako probak bakarrik hartzen ditu kontuan.'))
            : vista === 'directo' ? di('Así quedaría si las pruebas a medias acabaran ahora mismo.', 'Horrela geratuko litzateke erdizka dauden probak oraintxe amaituko balira.')
              : di('Manda el oro, luego la plata y luego el bronce.', 'Urreak agintzen du; gero zilarrak, eta gero brontzeak.')}
        </p>
      </div>

      {vista === 'medallero' ? <Medallero /> : (
        <ol className="pila" style={{ gap: 10 }}>
          {general.filas.map((f, i) => (
            <motion.li key={f.atleta} layout="position" transition={{ type: 'spring', bounce: 0.18, duration: 0.65 }} style={{ position: 'relative', zIndex: 5 - i }}>
              <FilaRanking f={f} flecha={flechas[f.atleta]} soy={f.atleta === yo} lider={f.puesto === 1 && f.puntos > 0} />
            </motion.li>
          ))}
        </ol>
      )}
      {vista !== 'medallero' && !nadaCerrado && (
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <Boton chico tono="claro" onClick={() => nav.abrirHoja(di('De dónde sale cada punto', 'Nondik datorren puntu bakoitza'), <Desglose directo={vista === 'directo'} />)}>{di('De dónde sale cada punto', 'Nondik datorren puntu bakoitza')}</Boton>
        </div>
      )}

      {!fin && <MisPartidos />}

      {ultimo && (
        <>
          <Seccion titulo={di('Última hora', 'Azken ordukoa')}><button type="button" onClick={() => nav.irA('partidos')}>{di('Ver todo', 'Ikusi dena')}</button></Seccion>
          <Tarjeta i={3} alto={110} className="rellena">
            <div className="fila" style={{ alignItems: 'flex-start' }}>
              <Emoji>{s.prueba(ultimo.prueba)?.prueba.emoji}</Emoji>
              <p className="cronica"><b>{comentar(ultimo, s.prueba(ultimo.prueba), s.datos.atletas).titular}</b> {comentar(ultimo, s.prueba(ultimo.prueba), s.datos.atletas).texto}</p>
            </div>
          </Tarjeta>
        </>
      )}
    </Pantalla>
  );
}

function FilaRanking({ f, flecha, soy, lider }: { f: FilaGeneral; flecha: number; soy: boolean; lider: boolean }) {
  const { atleta, datos } = useAlmacen();
  const nav = useNav();
  const a = atleta(f.atleta);
  const racha = rachaDestacada(rachas(datos, f.atleta));
  return (
    <Pulsable hundir={0.975} className={`puesto-fila c-${a.color} ${lider ? 'lider' : ''} ${soy ? 'soy' : ''}`} onClick={(e) => nav.verAtleta(f.atleta, e.currentTarget)}>
      <span className="n num">{f.puesto}</span>
      <Avatar id={f.atleta} t={lider ? 66 : 50} vuela />
      <span style={{ minWidth: 0 }}>
        <span className="nombre corta" style={{ display: 'block' }}>{a.nombre}</span>
        {racha ? <span className="mini suave corta" style={{ display: 'block' }}>{racha.emoji} {racha.texto}</span>
          : a.apodo && <span className="mini suave corta" style={{ display: 'block' }}>«{a.apodo}»</span>}
        {(f.extra > 0 || Object.values(f.medallas).some(Boolean)) && <span className="medallitas">
          {(['oro', 'plata', 'bronce'] as TMedalla[]).map((m) => f.medallas[m] > 0 && <span key={m}><Medalla tipo={m} t={17} />{f.medallas[m]}</span>)}
          {f.extra > 0 && <span className="x2">×2 +{puntos(f.extra)}</span>}
        </span>}
      </span>
      <span>
        <span className="total" style={{ display: 'block' }}><Contador valor={f.puntos} /></span>
        <span className="pts" style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, alignItems: 'center' }}>{di('puntos', 'puntu')} <Flecha n={flecha} /></span>
      </span>
    </Pulsable>
  );
}

function Medallero() {
  const { medallero, atleta } = useAlmacen();
  const nav = useNav();
  return (
    <Tarjeta style={{ padding: '10px 16px 6px' }}>
      <table className="tabla">
        <thead><tr><th>Atleta</th>{(['oro', 'plata', 'bronce'] as TMedalla[]).map((m, i) => <th key={m}><Medalla tipo={m} t={30} retraso={i * 0.35} /></th>)}<th>{di('Total', 'Guztira')}</th></tr></thead>
        <tbody>
          {medallero.map((f) => (
            <tr key={f.atleta} onClick={(e) => nav.verAtleta(f.atleta, e.currentTarget)}>
              <td><span className="fila" style={{ gap: 10 }}><b style={{ width: 16, color: 'var(--tinta3)' }}>{f.puesto}</b><Avatar id={f.atleta} t={40} vuela /><span className="corta" style={{ fontWeight: 650, maxWidth: '26vw' }}>{atleta(f.atleta).nombre}</span></span></td>
              {([f.oro, f.plata, f.bronce]).map((n, i) => <td key={i} style={{ fontSize: '1.1875rem', fontWeight: n ? 750 : 400, color: n ? undefined : 'var(--tinta3)' }}><Contador valor={n} /></td>)}
              <td className="fuerte" style={{ fontSize: '1.1875rem' }}>{f.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Tarjeta>
  );
}

export function Desglose({ directo }: { directo: boolean }) {
  const { oficial, directo: d, atleta, pruebas } = useAlmacen();
  const g = directo ? d : oficial;
  const cols = IDS;
  const de = (a: string) => g.filas.find((f) => f.atleta === a)!;
  const filas = pruebas.filter((p) => !p.prueba.desempate && (p.estado === 'cerrada' || p.estado === 'anulada' || (directo && p.estado === 'en_juego')));
  return (
    <div className="carta" style={{ padding: '10px 14px 4px' }}>
      <table className="tabla">
        <thead><tr><th>{di('Prueba', 'Proba')}</th>{cols.map((a) => <th key={a}><Avatar id={a} t={32} /><span className="sr">{atleta(a).nombre}</span></th>)}</tr></thead>
        <tbody>
          {filas.map((pc) => (
            <tr key={pc.prueba.id}>
              <td><span className="corta" style={{ display: 'block', maxWidth: 104, fontWeight: 600 }}>{pc.prueba.emoji} {pc.prueba.nombre}</span>{pc.estado === 'en_juego' && <span className="mini suave">{di('provisional', 'behin-behinekoa')}</span>}</td>
              {cols.map((a) => {
                const ap = de(a).aportes.find((x) => x.pc.prueba.id === pc.prueba.id);
                return (
                  <td key={a}>
                    {pc.estado === 'anulada' ? <span className="suave">–</span>
                      : pc.prueba.exentos.includes(a) ? <span className="mini suave">{di('Exento', 'Libre')}</span>
                        : <>{puntos(ap?.base ?? 0)}{!!ap?.extra && <span className="x2" style={{ display: 'flex', justifyContent: 'center', marginTop: 3, padding: '0 3px' }}>+{puntos(ap.extra)}</span>}</>}
                  </td>
                );
              })}
            </tr>
          ))}
          <tr><td className="fuerte">{di('Total', 'Guztira')}</td>{cols.map((a) => <td key={a} className="fuerte" style={{ fontSize: '1.125rem' }}>{puntos(de(a).puntos)}</td>)}</tr>
        </tbody>
      </table>
      {filas.some((p) => p.estado === 'anulada') && <p className="mini suave" style={{ padding: '4px 0 10px' }}>{di('Las pruebas con guion se quedaron sin jugar y no cuentan para nadie.', 'Marratxoa duten probak jokatu gabe geratu ziren, eta ez dira inorentzat zenbatzen.')}</p>}
    </div>
  );
}

function Cuenta() {
  const { datos, situacion } = useAlmacen();
  const nav = useNav();
  const p = { terminado: useReloj((t) => plazo(t).terminado), avisar: useReloj((t) => plazo(t).avisar) };
  const faltan = situacion.abiertas.reduce((s, x) => s + x.total - x.jugados, 0);
  const cerrado = p.terminado || datos.sala.cierre;
  return (
    <Tarjeta className={`cuenta ${p.avisar && faltan ? 'aviso-plazo' : ''}`}>
      <Logo className="cuenta-aros" fondo="transparent" tamano={190} />
      {cerrado ? (
        <><div className="cuenta-tit">{di('Han llegado los Reyes', 'Iritsi dira Erregeak')}</div>
          <p style={{ fontSize: '1.25rem', fontWeight: 750, letterSpacing: '-0.02em', marginTop: 4, position: 'relative' }}>{datos.sala.cierre ? di('Las olimpiadas están cerradas.', 'Olinpiadak itxita daude.') : di('Se acabó el plazo. La organización tiene la palabra.', 'Epea amaitu da. Antolakuntzak du hitza.')}</p></>
      ) : (
        <><div className="cuenta-tit">{di('Faltan para Reyes', 'Errege egunera arte')}</div>
          <Cifras /></>
      )}
      {p.avisar && faltan > 0 && !datos.sala.cierre && (
        <div style={{ position: 'relative', marginTop: 14, borderTop: '0.5px solid rgba(120,80,0,.25)', paddingTop: 12 }}>
          <p style={{ fontWeight: 650 }}>⏰ {faltan === 1 ? di('Queda 1 partido sin jugar.', 'Partida bat falta da jokatzeko.') : di(`Quedan ${faltan} partidos sin jugar.`, `${faltan} partida falta dira jokatzeko.`)}</p>
          <p className="mini suave" style={{ margin: '2px 0 10px' }}>{di('Los que no se jueguen serán derrota para los dos. Los Reyes no negocian.', 'Jokatzen ez direnak porrota izango dira bientzat. Erregeek ez dute negoziatzen.')}</p>
          <Boton chico tono="oro" onClick={() => nav.irA('partidos')}>{di('Ver los que faltan', 'Ikusi falta direnak')}</Boton>
        </div>
      )}
    </Tarjeta>
  );
}

function Cifras() {
  const p = plazo(useAhora());
  const cifras: [number, string, string][] = [[p.dias, di('día', 'egun'), di('días', 'egun')], [p.horas, di('hora', 'ordu'), di('horas', 'ordu')], [p.minutos, 'min', 'min'], [p.segundos, 'seg', 'seg']];
  return <div className="cuenta-cifras" role="timer">{cifras.map(([n, uno, varios]) => <div key={varios}><b>{n}</b><span>{n === 1 ? uno : varios}</span></div>)}</div>;
}

function Campeon() {
  const { ceremonia, atleta } = useAlmacen();
  if (!ceremonia) return null;
  const a = atleta(ceremonia.podio[0]);
  return (
    <Tarjeta className="rellena brilla" style={{ background: 'var(--oro)', color: '#3c2700', textAlign: 'center', paddingBlock: 26 }}>
      <Avatar id={a.id} t={104} />
      <h2 style={{ fontSize: '1.75rem', fontWeight: 880, letterSpacing: '-0.035em', marginTop: 12 }}>{a.nombre}</h2>
      <p style={{ fontWeight: 650 }}>{campeon(a)}</p>
    </Tarjeta>
  );
}

function MisPartidos() {
  const s = useAlmacen();
  const yo = useYo();
  const nav = useNav();
  const apuntar = useApuntar();
  if (!yo || !s.datos.pruebas.length) return null;
  const mios = pendientes(s).filter((x) => x.jugadores.includes(yo));
  return (
    <>
      <Seccion titulo={di('Te falta por jugar', 'Jokatzeko dituzunak')}><button type="button" onClick={() => nav.irA('partidos')}>{di('Calendario', 'Egutegia')}</button></Seccion>
      <Tarjeta i={2} alto={57 * Math.min(5, Math.max(1, mios.length))} className="lista">
        {mios.slice(0, 4).map((x) => (
          <Pulsable key={x.clave} hundir={0.98} className="opcion" onClick={() => apuntar(x.pc, x.duelo ?? undefined)}>
            <Emoji>{x.pc.prueba.emoji}</Emoji>
            <span className="crece"><b className="corta" style={{ display: 'block', fontWeight: 650 }}>{x.pc.prueba.nombre}</b>
              <span className="mini suave corta" style={{ display: 'block' }}>{x.duelo ? di(`Contra ${s.atleta(x.duelo.find((a) => a !== yo)!).nombre}`, `${noren(s.atleta(x.duelo.find((a) => a !== yo)!).nombre)} kontra`) : di('Todos a la vez', 'Denak batera')}</span></span>
            {x.pc.prueba.comodines.includes(yo) && <X2 />}
            <span className="etiqueta azul" style={{ height: 30, borderRadius: 15, padding: '0 12px', fontSize: '.875rem' }}>{di('Apuntar', 'Apuntatu')}</span>
          </Pulsable>
        ))}
        {!mios.length && <Vacio emoji="🧘" titulo={di('Has cumplido', 'Bete duzu zurea')}>{di('No te queda nada por jugar. Toca animar o sabotear.', 'Ez zaizu ezer geratzen jokatzeko. Orain, animatu edo sabotatu.')}</Vacio>}
        {mios.length > 4 && <button type="button" className="opcion suave" onClick={() => nav.irA('partidos')}>{di(`Y ${plural(mios.length - 4, 'partido', 'partidos', 'partida')} más`, `Eta beste ${plural(mios.length - 4, 'partido', 'partidos', 'partida')}`)}</button>}
      </Tarjeta>
    </>
  );
}

