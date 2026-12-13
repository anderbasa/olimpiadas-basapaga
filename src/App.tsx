import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { crearSala, inaugurar, irAlPaso, PASOS, terminarCeremonia } from './datos/acciones';
import { prepararAdmin, useAdmin } from './datos/admin';
import { ProveedorAlmacen, useAlmacen, useCarga } from './datos/almacen';
import { configurado } from './datos/firebase';
import { fijarEnlace, guardarCodigo, guardarYo, ponerBandera, useBandera, useCodigo, useYo } from './datos/sesion';
import { IDS } from './nucleo/tipos';
import { Atletas, Perfil } from './pantallas/Atletas';
import { Ceremonia } from './pantallas/Ceremonia';
import { Estadisticas } from './pantallas/Estadisticas';
import { ListaAtletas } from './pantallas/FormAtleta';
import { Exenciones, Gestion } from './pantallas/Gestion';
import { Intro } from './pantallas/Intro';
import { entrar, Intruso, Mas } from './pantallas/Mas';
import { Partidos } from './pantallas/Partidos';
import { PruebaDetalle } from './pantallas/PruebaDetalle';
import { Ranking } from './pantallas/Ranking';
import { Reglamento } from './pantallas/Reglamento';
import { useTareasVotacion, Votacion } from './pantallas/Votacion';
import { Avisos, intentar, PopLogro, useRetransmision } from './ui/avisos';
import { Avatar, Boton, Pulsable, PULSAR, REBOTE } from './ui/basicos';
import { IcoAtletas, IcoDatos, IcoMas, IcoPartidos, IcoPodio } from './ui/iconos';
import { Logo } from './ui/Logo';
import { Navegador, PESTANAS, useNav, type Pestana, type Ruta } from './ui/navegacion';

export function App() {
  const codigo = useCodigo();
  useEffect(() => { if (codigo) fijarEnlace(codigo); }, [codigo]);
  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {!configurado ? <SinFirebase /> : codigo ? <ProveedorAlmacen key={codigo} codigo={codigo}><ConSala /></ProveedorAlmacen> : <Puerta />}
        <Avisos />
      </div>
    </MotionConfig>
  );
}

const Centro = ({ children }: { children: ReactNode }) => (
  <motion.div className="centro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>{children}</motion.div>
);

function SinFirebase() {
  return (
    <Centro>
      <Logo dibujar tamano={150} />
      <h1>Falta encender la llama</h1>
      <p>La web ya está publicada, pero todavía no está conectada a Firebase. Pega tu configuración en <b>src/firebase.config.ts</b>.</p>
    </Centro>
  );
}

/** Sin código secreto no se pasa. El admin puede entrar con Google y recuperarlo o crear la sala. */
function Puerta({ motivo }: { motivo?: string }) {
  const { estado } = useAdmin();
  const [texto, setTexto] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const limpio = texto.trim().split('#').at(-1)!.trim();
  useEffect(prepararAdmin, []);
  useEffect(() => { if (estado.tipo === 'si' && estado.sala) guardarCodigo(estado.sala); }, [estado]);
  return (
    <Centro>
      <Logo dibujar tamano={150} />
      <h1>Olimpiadas Basapaga</h1>
      {estado.tipo === 'si' && !estado.sala ? (
        <>
          <p>Hola, organización. Todavía no hay olimpiadas: créalas y tendrás tu enlace secreto para la familia.</p>
          <Boton disabled={ocupado} onClick={async () => { setOcupado(true); await intentar(crearSala); setOcupado(false); }}>{ocupado ? 'Creando…' : 'Crear las olimpiadas'}</Boton>
        </>
      ) : (
        <>
          <p>{motivo ?? 'Se entra con invitación. Abre el enlace que te han mandado o pégalo aquí.'}</p>
          <form className="pila" style={{ width: 'min(340px, 100%)' }} onSubmit={(e) => { e.preventDefault(); if (/^[\w-]{6,80}$/.test(limpio)) guardarCodigo(limpio); }}>
            <label className="campo"><span className="sr">Enlace o código</span><input value={texto} placeholder="Enlace o código" autoCapitalize="none" autoCorrect="off" onChange={(e) => setTexto(e.target.value)} style={{ textAlign: 'center' }} /></label>
            <Boton ancho type="submit" disabled={!/^[\w-]{6,80}$/.test(limpio)}>Entrar</Boton>
          </form>
          {estado.tipo === 'intruso' ? <Intruso uid={estado.uid} />
            : <Boton chico tono="gris" disabled={estado.tipo === 'comprobando'} onClick={entrar}>{estado.tipo === 'comprobando' ? 'Comprobando…' : 'Soy de la organización'}</Boton>}
        </>
      )}
    </Centro>
  );
}

function ConSala() {
  const carga = useCarga();
  const { esAdmin, estado } = useAdmin();
  const introVista = useBandera('intro');
  const [repetirIntro, setRepetirIntro] = useState(false);
  const yo = useYo();

  if (carga.tipo === 'cargando') return <Cargando />;
  if (carga.tipo === 'error') return <Centro><Logo tamano={110} /><h1>Se ha ido la luz en el estadio</h1><p>No hay forma de conectar con la base de datos. Comprueba la conexión y vuelve a intentarlo.</p><Boton onClick={() => location.reload()}>Reintentar</Boton></Centro>;
  if (carga.tipo === 'no_existe') return <Puerta motivo="Ese enlace no lleva a ninguna parte. Pide otro a la organización o pégalo aquí." />;
  const { datos } = carga.almacen;

  if (!datos.sala.configurada) {
    if (estado.tipo === 'comprobando') return <Cargando />;
    return esAdmin ? <PrimeraVez /> : (
      <Centro><Logo dibujar tamano={150} /><h1>El estadio está en obras</h1><p>La organización está presentando a los atletas. Esto se abrirá solo en cuanto termine.</p>
        {estado.tipo === 'intruso' ? <Intruso uid={estado.uid} /> : <Boton chico tono="gris" onClick={entrar}>Soy de la organización</Boton>}</Centro>
    );
  }
  const conIntro = !introVista || repetirIntro;
  return (
    <>
      {yo ? <Dentro verIntro={() => setRepetirIntro(true)} /> : introVista && <QuienEres />}
      <AnimatePresence>{conIntro && <Intro key="intro" alAcabar={() => { ponerBandera('intro'); setRepetirIntro(false); }} />}</AnimatePresence>
    </>
  );
}

function Cargando() {
  return <Centro><motion.div animate={{ scale: [1, 1.07, 1] }} transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}><Logo tamano={120} /></motion.div><span className="sr">Cargando</span></Centro>;
}

function PrimeraVez() {
  return (
    <Navegador barra={null} rutas={() => null} pantallas={Object.fromEntries(PESTANAS.map((p) => [p, <Presentacion key={p} />])) as Record<Pestana, ReactNode>} />
  );
}
function Presentacion() {
  const { datos, codigo } = useAlmacen();
  const faltan = 4 - datos.atletas.length;
  return (
    <Centro>
      <Logo tamano={88} />
      <h1>Presenta a los atletas</h1>
      <p>Nombre, apodo y foto de los cuatro. Podrás cambiarlo cuando quieras.</p>
      <ListaAtletas />
      <Boton disabled={faltan > 0} onClick={() => intentar(() => inaugurar(codigo))}>{faltan > 0 ? `Faltan ${faltan}` : 'Que empiecen los juegos'}</Boton>
    </Centro>
  );
}

function QuienEres() {
  const { atleta } = useAlmacen();
  return (
    <Centro>
      <h1>¿Quién eres?</h1>
      <p>Lo recordaremos en este móvil. Y sí, se puede saber quién apunta cada resultado.</p>
      <div className="quien">
        {IDS.map((id, i) => (
          <motion.div key={id} initial={{ opacity: 0, y: 40, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ ...REBOTE, delay: 0.1 + i * 0.07 }}>
            <Pulsable style={{ width: '100%' }} onClick={() => guardarYo(id)}><Avatar id={id} t={92} /><span style={{ minWidth: 0, maxWidth: '100%' }}><b className="corta">{atleta(id).nombre}</b>{atleta(id).apodo && <span className="mini suave corta" style={{ display: 'block' }}>«{atleta(id).apodo}»</span>}</span></Pulsable>
          </motion.div>
        ))}
      </div>
    </Centro>
  );
}

const ruta = (r: Ruta) => {
  switch (r.tipo) {
    case 'perfil': return <Perfil id={r.id} />;
    case 'prueba': return <PruebaDetalle id={r.id} />;
    case 'votacion': return <Votacion />;
    case 'reglamento': return <Reglamento />;
    case 'gestion': return <Gestion />;
    case 'exenciones': return <Exenciones />;
  }
};

function Dentro({ verIntro }: { verIntro: () => void }) {
  const { datos, ceremonia, codigo } = useAlmacen();
  const { esAdmin } = useAdmin();
  const [fuera, setFuera] = useState(false);
  const [repeticion, setRepeticion] = useState<number | null>(null);
  const { fase } = datos.sala;
  useEffect(() => { if (fase !== 'ceremonia') setFuera(false); }, [fase]);
  const enVivo = fase === 'ceremonia' && !!ceremonia && !fuera;

  return (
    <>
      <Navegador barra={<Barra />} rutas={ruta} flotante={(ocupado) => <EnAntena ocupado={ocupado || enVivo || repeticion !== null} />} pantallas={{
        ranking: <Ranking />, partidos: <Partidos />, atletas: <Atletas />, datos: <Estadisticas />,
        mas: <Mas verIntro={verIntro} verCeremonia={() => (fase === 'fin' ? setRepeticion(0) : setFuera(false))} />,
      }} />
      <AnimatePresence>
        {enVivo && <Ceremonia key="vivo" c={ceremonia} paso={ceremonia.paso} alSalir={() => setFuera(true)}
          mandos={esAdmin ? { ir: (p) => void intentar(() => irAlPaso(codigo, p)), terminar: () => void intentar(() => terminarCeremonia(codigo)) } : undefined} />}
        {repeticion !== null && ceremonia && <Ceremonia key="otra" c={ceremonia} paso={repeticion} alSalir={() => setRepeticion(null)}
          mandos={{ ir: (p) => setRepeticion(Math.min(p, PASOS.length - 1)), terminar: () => setRepeticion(null) }} />}
      </AnimatePresence>
    </>
  );
}

function EnAntena({ ocupado }: { ocupado: boolean }) {
  useRetransmision();
  return <PopLogro espera={ocupado} />;
}

const TABS: { id: Pestana; texto: string; Ico: typeof IcoPodio }[] = [
  { id: 'ranking', texto: 'Ranking', Ico: IcoPodio },
  { id: 'partidos', texto: 'Partidos', Ico: IcoPartidos },
  { id: 'atletas', texto: 'Atletas', Ico: IcoAtletas },
  { id: 'datos', texto: 'Datos', Ico: IcoDatos },
  { id: 'mas', texto: 'Más', Ico: IcoMas },
];

function Barra() {
  const nav = useNav();
  const tareas = useTareasVotacion();
  const ref = useRef<HTMLElement>(null);
  return (
    <nav ref={ref} className="pestanas" role="tablist" aria-label="Secciones">
      {TABS.map(({ id, texto, Ico }) => {
        const activa = nav.pestana === id;
        return (
          <motion.button key={id} type="button" role="tab" aria-selected={activa} className="pestana" whileTap={{ scale: 0.9 }} transition={PULSAR} onClick={() => nav.irA(id)}>
            {activa && <motion.i className="pestana-luz" layoutId="pestana" transition={{ type: 'spring', bounce: 0.22, duration: 0.45 }} />}
            <motion.span style={{ display: 'grid' }} animate={{ y: activa ? [0, -4, 0] : 0 }} transition={{ duration: 0.32 }}><Ico lleno={activa} /></motion.span>
            <span>{texto}</span>
            {id === 'mas' && tareas > 0 && <span className="globo">{tareas}</span>}
          </motion.button>
        );
      })}
    </nav>
  );
}
