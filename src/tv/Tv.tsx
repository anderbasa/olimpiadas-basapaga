import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { CONFIG } from '../config';
import { ProveedorAlmacen, useAlmacen, useCarga, type Suceso } from '../datos/almacen';
import { configurado } from '../datos/firebase';
import { plazo, useAhora } from '../datos/reloj';
import { fijarEnlace, useCodigo } from '../datos/sesion';
import { comentar } from '../nucleo/comentarista';
import { logroPorId } from '../nucleo/logros';
import type { AtletaId, Medalla as TMedalla } from '../nucleo/tipos';
import { campeon, puntos } from '../nucleo/texto';
import { Ceremonia } from '../pantallas/Ceremonia';
import { OrdenLlegada, pendientes } from '../pantallas/Partidos';
import { useLogrosNuevos } from '../ui/avisos';
import { Avatar, Boton, Contador, Flecha, Medalla, REBOTE, X2 } from '../ui/basicos';
import { confeti } from '../ui/confeti';
import { activarSonido, tocar } from '../ui/fanfarria';
import { Logo } from '../ui/Logo';
import { di } from '../nucleo/idioma';

export function Tv() {
  const codigo = useCodigo();
  useEffect(() => { if (codigo) fijarEnlace(codigo); }, [codigo]);
  return (
    <MotionConfig reducedMotion="user">
      {configurado && codigo ? <ProveedorAlmacen key={codigo} codigo={codigo}><Emision /></ProveedorAlmacen>
        : <Carta emoji="📺" titulo={di('Sin señal', 'Seinalerik ez')}>{configurado ? di('Abre el enlace de la tele que sale en la app, en Más → Modo TV.', 'Ireki aplikazioan agertzen den telebistako esteka: Gehiago → Telebista modua.') : di('Falta conectar Firebase.', 'Firebase konektatzea falta da.')}</Carta>}
    </MotionConfig>
  );
}

const Carta = ({ emoji, titulo, children }: { emoji: string; titulo: string; children?: ReactNode }) => (
  <div className="tv"><div /><div className="tv-vacio"><div>{emoji}</div><b>{titulo}</b>{children}</div><div /></div>
);

function Emision() {
  const carga = useCarga();
  if (carga.tipo === 'cargando') return <div className="tv"><div /><div className="tv-vacio"><motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ duration: 1.4, repeat: Infinity }}><Logo tamano="14rem" /></motion.div></div><div /></div>;
  if (carga.tipo !== 'listo') return <Carta emoji="📡" titulo={di('Se ha perdido la señal', 'Seinalea galdu da')}>{di('Comprueba el enlace y la conexión.', 'Egiaztatu esteka eta konexioa.')}</Carta>;
  if (!carga.almacen.datos.sala.configurada) return <Carta emoji="🚧" titulo={di('El estadio está en obras', 'Estadioa obretan dago')}>{di('La organización está presentando a los atletas.', 'Antolakuntza atletak aurkezten ari da.')}</Carta>;
  return <Directo />;
}

function Directo() {
  const s = useAlmacen();
  const [cola, setCola] = useState<Suceso[]>([]);
  const [listo, setListo] = useState(false);
  const { fase } = s.datos.sala;
  const enCeremonia = fase === 'ceremonia' && !!s.ceremonia;

  useEffect(() => s.alSuceder((x) => setCola((c) => [...c.filter((y) => y.resultado.id !== x.resultado.id), x])), [s.alSuceder]);

  // Que la tele no se apague sola, y el cursor fuera de la vista.
  useEffect(() => {
    let bloqueo: { release: () => Promise<void> } | undefined;
    const pedir = async () => { try { if (document.visibilityState === 'visible') bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* no disponible */ } };
    void pedir();
    document.addEventListener('visibilitychange', pedir);
    let t: ReturnType<typeof setTimeout>;
    const mover = () => { document.body.classList.add('raton'); clearTimeout(t); t = setTimeout(() => document.body.classList.remove('raton'), 2500); };
    addEventListener('mousemove', mover);
    return () => { document.removeEventListener('visibilitychange', pedir); removeEventListener('mousemove', mover); void bloqueo?.release(); };
  }, []);

  const suceso = cola[0];
  return (
    <>
      <div className="tv">
        <Logo className="tv-aros" fondo="transparent" tamano="46rem" />
        <header className="tv-cab">
          <div className="tv-marca"><Logo fondo="#f2f4f9" /><span>{di(<>Olimpiadas<br />Basapaga</>, <>Basapaga<br />Olinpiadak</>)}</span></div>
          <CuentaTv />
        </header>
        <Rotacion pausada={!!suceso || enCeremonia} />
        <AnimatePresence>
          {suceso && !enCeremonia && <Rotulo key={`${suceso.resultado.id}${suceso.resultado.editado ?? ''}`} s={suceso} alAcabar={() => setCola((c) => c.slice(1))} />}
        </AnimatePresence>
        {!suceso && !enCeremonia && <LogroTv />}
        {!listo && !suceso && <Boton tono="gris" className="tv-boton" onClick={async () => { setListo(true); await activarSonido(); tocar('puesto'); try { await document.documentElement.requestFullscreen(); } catch { /* ya lo está */ } }}>{di('Sonido y pantalla completa', 'Soinua eta pantaila osoa')}</Boton>}
      </div>
      <AnimatePresence>{enCeremonia && <Ceremonia key={`c${listo}`} tele c={s.ceremonia!} paso={s.ceremonia!.paso} />}</AnimatePresence>
    </>
  );
}

function CuentaTv() {
  const { datos } = useAlmacen();
  const p = plazo(useAhora());
  const dos = (n: number) => `${n}`.padStart(2, '0');
  if (datos.sala.fase === 'fin') return <div className="tv-cuenta"><b>{di('Olimpiadas terminadas', 'Olinpiadak amaituta')}</b></div>;
  if (p.terminado || datos.sala.cierre) return <div className="tv-cuenta"><b>{di('¡Han llegado los Reyes!', 'Iritsi dira Erregeak!')}</b></div>;
  return (
    <div className="tv-cuenta"><span className="t">{di('Faltan para Reyes', 'Errege egunera arte')}</span>
      <div>{([[`${p.dias}`, di('días', 'egun')], [dos(p.horas), di('horas', 'ordu')], [dos(p.minutos), 'min'], [dos(p.segundos), 'seg']]).map(([n, t]) => <div key={t}><b>{n}</b><span>{t}</span></div>)}</div>
    </div>
  );
}

function Rotacion({ pausada }: { pausada: boolean }) {
  const s = useAlmacen();
  const { fase } = s.datos.sala;
  const pantallas: [string, ReactNode][] = [
    ...(fase === 'fin' && s.ceremonia ? [['campeon', <CampeonTv key="c" />] as [string, ReactNode]] : []),
    ['ranking', <RankingTv key="r" />],
    ['medallero', <MedalleroTv key="m" />],
    ['ultimos', <UltimosTv key="u" />],
    ...(fase === 'juego' || fase === 'votacion' ? [['proximos', <ProximosTv key="p" />] as [string, ReactNode]] : []),
    ...(fase === 'votacion' ? [['votacion', <VotacionTv key="v" />] as [string, ReactNode]] : []),
  ];
  const [i, setI] = useState(0);
  const n = pantallas.length;
  const actual = i % n;
  useEffect(() => {
    if (pausada) return;
    const t = setTimeout(() => setI((x) => x + 1), CONFIG.segundosPorPantallaTv * 1000);
    return () => clearTimeout(t);
  }, [i, pausada, n]);
  // Las flechas del teclado o del mando también pasan de pantalla.
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === 'ArrowRight') setI((x) => x + 1); if (e.key === 'ArrowLeft') setI((x) => x + n - 1); };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, [n]);
  return (
    <>
      <main className="tv-escena">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.section key={pantallas[actual][0]} className="tv-panel" initial={{ x: '12%', opacity: 0 }} animate={{ x: '0%', opacity: 1 }} exit={{ x: '-9%', opacity: 0 }} transition={{ type: 'spring', bounce: 0, duration: 0.7, opacity: { duration: 0.3 } }}>
            {pantallas[actual][1]}
          </motion.section>
        </AnimatePresence>
      </main>
      <footer className="tv-pie" aria-hidden>
        {pantallas.map(([id], k) => <i key={id}>{k === actual && !pausada && <motion.b key={i} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: CONFIG.segundosPorPantallaTv, ease: 'linear' }} />}</i>)}
      </footer>
    </>
  );
}

const Meds = ({ m }: { m: Record<TMedalla, number> }) => (
  <div className="tv-meds">{(['oro', 'plata', 'bronce'] as const).map((t, i) => <span key={t} style={{ opacity: m[t] ? 1 : 0.28 }}><Medalla tipo={t} t="2.5rem" retraso={i * 0.4} />{m[t]}</span>)}</div>
);

function RankingTv() {
  const s = useAlmacen();
  // Hasta que termine la primera prueba enseñamos el provisional, que si no son cuatro ceros.
  const provisional = s.oficial.filas.every((f) => f.puntos === 0) && s.directo.filas.some((f) => f.puntos > 0);
  const gral = provisional ? s.directo : s.oficial;
  const flechas = s.flechas[provisional ? 'directo' : 'oficial'];
  return (
    <>
      <h1>{di('Ranking', 'Sailkapena')}{provisional && <small>{di('Provisional, con pruebas a medias', 'Behin-behinekoa, probak amaitu gabe')}</small>}</h1>
      <div className="tv-filas">
        {gral.filas.map((f) => {
          const a = s.atleta(f.atleta);
          return (
            <motion.div key={f.atleta} layout="position" transition={{ type: 'spring', bounce: 0.2, duration: 0.9 }}>
              <div className={`tv-fila c-${a.color} ${f.puesto === 1 && f.puntos ? 'lider' : ''}`}>
                <span className="n">{f.puesto}</span><Avatar id={f.atleta} t="5.6rem" />
                <div style={{ minWidth: 0 }}><div className="nombre corta">{a.nombre}</div>{a.apodo && <div className="apodo corta">«{a.apodo}»</div>}</div>
                <div style={{ display: 'flex', gap: '1.4rem', alignItems: 'center' }}>{f.extra > 0 && <X2> +{puntos(f.extra)}</X2>}<Flecha n={flechas[f.atleta]} /></div>
                <div className="total"><Contador valor={f.puntos} duracion={1600} /></div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </>
  );
}

function MedalleroTv() {
  const s = useAlmacen();
  return (
    <>
      <h1>{di('Medallero', 'Dominak')}</h1>
      <div className="tv-filas">
        {s.medallero.map((f) => (
          <motion.div key={f.atleta} layout="position" transition={{ type: 'spring', bounce: 0.2, duration: 0.9 }}>
            <div className={`tv-fila c-${s.atleta(f.atleta).color} ${f.puesto === 1 && f.total ? 'lider' : ''}`}>
              <span className="n">{f.puesto}</span><Avatar id={f.atleta} t="5.6rem" /><div className="nombre corta">{s.atleta(f.atleta).nombre}</div>
              <Meds m={f} /><div className="total" style={{ minWidth: '6rem' }}>{f.total}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}

const Nombre = ({ id, gris }: { id: AtletaId; gris?: boolean }) => {
  const { atleta } = useAlmacen();
  return <span className={`lado ${gris ? 'pierde' : ''}`}><Avatar id={id} t="4rem" /><span className="corta">{atleta(id).nombre}</span></span>;
};

function UltimosTv() {
  const s = useAlmacen();
  const ultimos = [...s.datos.resultados].sort((a, b) => b.creado - a.creado).slice(0, 4);
  return (
    <>
      <h1>{di('Últimos resultados', 'Azken emaitzak')}</h1>
      {!ultimos.length ? <div className="tv-vacio"><div>📜</div><b>{di('La historia está por escribir', 'Historia idazteko dago')}</b>{di('Aquí saldrá el primer resultado.', 'Hemen agertuko da lehen emaitza.')}</div> : (
        <div className="tv-rejilla">
          {ultimos.map((r) => {
            const pc = s.prueba(r.prueba);
            const c = comentar(r, pc, s.datos.atletas);
            return (
              <div key={r.id} className="tv-carta">
                <div className="cab"><span style={{ fontSize: '1.7rem' }}>{pc?.prueba.emoji}</span>{pc?.prueba.nombre}</div>
                {r.clase === 'duelo'
                  ? <><div className="partido"><Nombre id={r.jugadores[0]} gris={r.ganador === r.jugadores[1]} /><span className="marcador">{r.marcador ? r.marcador.join('-') : r.ganador === 'tablas' ? '½-½' : r.ganador === r.jugadores[0] ? '1-0' : '0-1'}</span><Nombre id={r.jugadores[1]} gris={r.ganador === r.jugadores[0]} /></div>
                    <p className="cronica"><b>{c.titular}</b> {c.texto}</p></>
                  : <OrdenLlegada r={r} pc={pc} />}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function ProximosTv() {
  const s = useAlmacen();
  const todos = pendientes(s);
  return (
    <>
      <h1>{di('Próximos partidos', 'Hurrengo partidak')}{todos.length > 6 && <small>{di(`y ${todos.length - 6} más`, `eta beste ${todos.length - 6 === 1 ? 'bat' : todos.length - 6}`)}</small>}</h1>
      {!todos.length ? <div className="tv-vacio"><div>🏁</div><b>{di('Está todo jugado', 'Dena jokatuta dago')}</b>{di('Solo falta repartir gloria y fregar los platos.', 'Loria banatzea eta ontziak garbitzea baino ez da falta.')}</div> : (
        <div className="tv-rejilla">
          {todos.slice(0, 6).map((x) => (
            <div key={x.clave} className="tv-carta">
              <div className="cab"><span style={{ fontSize: '1.7rem' }}>{x.pc.prueba.emoji}</span>{x.pc.prueba.nombre}{x.pc.prueba.desempate && <span className="etiqueta rojo" style={{ fontSize: '1rem', height: '1.8rem' }}>{di('Desempate', 'Desenpatea')}</span>}
                {x.pc.prueba.comodines.filter((a) => x.jugadores.includes(a)).map((a) => <X2 key={a}> {s.atleta(a).nombre}</X2>)}</div>
              {x.duelo ? <div className="partido"><Nombre id={x.duelo[0]} /><span className="versus">{di('contra', 'kontra')}</span><Nombre id={x.duelo[1]} /></div>
                : <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>{x.jugadores.map((a) => <Avatar key={a} id={a} t="4rem" />)}<span className="suave" style={{ marginLeft: '0.6rem' }}>{di('Todos a la vez', 'Denak batera')}</span></div>}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function VotacionTv() {
  const s = useAlmacen();
  const votos = s.participacion.filter((p) => p.accion === 'vota');
  return (
    <>
      <h1>{di('Votación abierta', 'Bozketa irekita')}</h1>
      <div className="tv-vacio"><div>🗳️</div><b>{di('¿Premio para quien gane? ¿Castigo para quien pierda?', 'Saria irabazlearentzat? Zigorra azkenarentzat?')}</b>
        <span>{di('Vota desde el móvil, en Más → Premio y castigo.', 'Bozkatu mugikorretik: Gehiago → Saria eta zigorra.')}</span>
        <div style={{ display: 'flex', gap: '1.4rem', marginTop: '1rem' }}>
          {s.datos.atletas.map((a) => { const n = votos.filter((v) => v.atleta === a.id).length; return <motion.span key={a.id} animate={{ opacity: n === 2 ? 1 : 0.3 + n * 0.25, scale: n === 2 ? 1 : 0.88 }}><Avatar id={a.id} t="7.5rem" /></motion.span>; })}
        </div></div>
    </>
  );
}

function CampeonTv() {
  const s = useAlmacen();
  const a = s.atleta(s.ceremonia!.podio[0]);
  return (
    <>
      <span />
      <div className="tv-vacio"><motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={REBOTE}><Avatar id={a.id} t="19rem" /></motion.span>
        <b style={{ fontSize: '6rem' }}>{a.nombre}</b>{campeon(a)}</div>
    </>
  );
}

/** Rótulo de retransmisión: entra en cuanto alguien apunta o corrige un resultado. */
function Rotulo({ s: { tipo, resultado: r }, alAcabar }: { s: Suceso; alAcabar: () => void }) {
  const s = useAlmacen();
  const pc = s.prueba(r.prueba);
  const c = comentar(r, pc, s.datos.atletas);
  const fin = useRef(alAcabar);
  fin.current = alAcabar;
  useEffect(() => {
    tocar('puesto');
    const a = setTimeout(() => confeti({ y: 0.55, cantidad: 140, fuerza: 1.2 }), 900);
    const b = setTimeout(() => fin.current(), 9000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  const colores = ['var(--azul)', 'var(--amarillo)', 'var(--negro)', 'var(--verde)', 'var(--rojo)', '#0c1838'];
  const entra = (d: number) => ({ initial: { opacity: 0, y: 70 }, animate: { opacity: 1, y: 0 }, transition: { ...REBOTE, delay: d } });
  return (
    <motion.div className="rotulo" exit={{ opacity: 0, x: '-18%' }} transition={{ duration: 0.4 }}>
      {colores.map((k, i) => <motion.div key={k} className="banda" style={{ background: k, skewX: -14 }} initial={{ x: '120vw' }} animate={{ x: `${i * 1.9 - 6}rem` }} transition={{ type: 'spring', bounce: 0, duration: 0.75, delay: i * 0.075 }} />)}
      <Logo className="rotulo-aros" fondo="#0c1838" negro="#e6ecf8" tamano="40rem" />
      <div className="dentro">
        <motion.div className="prueba" {...entra(0.5)}>{pc?.prueba.emoji} {pc?.prueba.nombre}{tipo === 'corregido' && di(': el VAR corrige', ': VARak zuzendu du')}{pc?.prueba.desempate && di(': desempate', ': desenpatea')}</motion.div>
        {r.clase === 'duelo' ? (
          <div className="duelo">
            {r.jugadores.map((a, i) => [
              i === 1 && <motion.span key="t" className="tanteo" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.5, duration: 0.8, delay: 0.95 }}>{r.marcador ? r.marcador.join('-') : r.ganador === 'tablas' ? '½' : di('gana', 'garaile')}</motion.span>,
              <motion.div key={a} initial={{ x: i ? 300 : -300, opacity: 0 }} animate={{ x: 0, opacity: r.ganador === 'tablas' || r.ganador === a ? 1 : 0.6, scale: r.ganador === a ? 1.1 : r.ganador === 'tablas' ? 1 : 0.88 }} transition={{ ...REBOTE, delay: 0.6 }} style={{ order: !r.marcador && r.ganador !== 'tablas' ? (r.ganador === a ? -1 : 1) : i * 2 - 1 }}>
                <Avatar id={a} t="14rem" />{s.atleta(a).nombre}
              </motion.div>,
            ])}
          </div>
        ) : (
          <div className="orden">
            {r.orden.map((a, i) => <motion.div key={a} initial={{ y: 200, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...REBOTE, delay: 0.6 + (r.orden.length - i) * 0.18 }}><Avatar id={a} t={i ? '8.5rem' : '13rem'} /><Medalla tipo={(['oro', 'plata', 'bronce'] as const)[i] ?? 'vacia'} t="2.8rem">{i + 1}</Medalla>{s.atleta(a).nombre}</motion.div>)}
          </div>
        )}
        <motion.h2 {...entra(1.2)}>{c.titular}</motion.h2>
        <motion.p {...entra(1.32)}>{c.texto}</motion.p>
      </div>
    </motion.div>
  );
}

function LogroTv() {
  const { actual } = useLogrosNuevos(5500);
  const { atleta } = useAlmacen();
  const l = actual && logroPorId(actual.logro);
  useEffect(() => { if (actual) { tocar('puesto'); confeti({ y: 0.5, cantidad: 100 }); } }, [actual]);
  return (
    <AnimatePresence mode="wait">
      {actual && l && (
        <motion.div key={`${actual.atleta}${actual.logro}`} className="pop-logro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="tarjeta" initial={{ scale: 0.4, y: 100 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8 }} transition={{ type: 'spring', bounce: 0.42, duration: 0.7 }}>
            <p className="suave" style={{ fontSize: '1.4rem', fontWeight: 600, marginBottom: '1.2rem' }}>{di('Logro desbloqueado', 'Lorpen berria')}</p>
            <span className={`insignia brilla c-${l.color}`} style={{ '--t': '13rem', margin: '0 auto' } as never}>{l.emoji}</span>
            <h2>{l.nombre}</h2>
            <div className="fila" style={{ justifyContent: 'center', gap: '1rem', margin: '1rem 0', fontSize: '2rem', fontWeight: 720 }}><Avatar id={actual.atleta} t="3.6rem" />{atleta(actual.atleta).nombre}</div>
            <p className="suave" style={{ fontSize: '1.5rem' }}>{l.descripcion}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

