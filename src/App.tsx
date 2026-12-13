import { startTransition, useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { crearSala, inaugurar, irAlPaso, PASOS, terminarCeremonia } from './datos/acciones';
import { prepararAdmin, useAdmin } from './datos/admin';
import { ProveedorAlmacen, useAlmacen, useCarga } from './datos/almacen';
import { configurado } from './datos/entorno';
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
import { Avatar, Boton, Pulsable, REBOTE } from './ui/basicos';
import { IcoAtletas, IcoDatos, IcoMas, IcoPartidos, IcoPodio } from './ui/iconos';
import { Logo } from './ui/Logo';
import { Navegador, PESTANAS, useNav, usePestana, type Pestana, type Ruta } from './ui/navegacion';
import { CONFIG } from './config';
import { cambiarIdioma, di, idioma } from './nucleo/idioma';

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
      <h1>{di('Falta encender la llama', 'Sugarra piztea falta da')}</h1>
      <p>{di(<>La web ya está publicada, pero todavía no está conectada a Firebase. Pega tu configuración en <b>src/firebase.config.ts</b>.</>, <>Webgunea argitaratuta dago, baina oraindik ez dago Firebasera konektatuta. Itsatsi zure konfigurazioa hemen: <b>src/firebase.config.ts</b>.</>)}</p>
    </Centro>
  );
}

const OtroIdioma = () => <button type="button" className="suave mini" style={{ padding: 10 }} onClick={() => cambiarIdioma(idioma === 'eu' ? 'es' : 'eu')}>{di('Euskaraz', 'En castellano')}</button>;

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
      <h1>{CONFIG.nombre}</h1>
      {estado.tipo === 'si' && !estado.sala ? (
        <>
          <p>{di('Hola, organización. Todavía no hay olimpiadas: créalas y tendrás tu enlace secreto para la familia.', 'Kaixo, antolakuntza. Oraindik ez dago olinpiadarik: sortu, eta familiarentzako esteka sekretua izango duzu.')}</p>
          <Boton disabled={ocupado} onClick={async () => { setOcupado(true); await intentar(crearSala); setOcupado(false); }}>{ocupado ? di('Creando…', 'Sortzen…') : di('Crear las olimpiadas', 'Sortu olinpiadak')}</Boton>
        </>
      ) : (
        <>
          <p>{motivo ?? di('Se entra con invitación. Abre el enlace que te han mandado o pégalo aquí.', 'Gonbidapenarekin sartzen da. Ireki bidali dizuten esteka, edo itsatsi hemen.')}</p>
          <form className="pila" style={{ width: 'min(340px, 100%)' }} onSubmit={(e) => { e.preventDefault(); if (/^[\w-]{6,80}$/.test(limpio)) guardarCodigo(limpio); }}>
            <label className="campo"><span className="sr">{di('Enlace o código', 'Esteka edo kodea')}</span><input value={texto} placeholder={di('Enlace o código', 'Esteka edo kodea')} autoCapitalize="none" autoCorrect="off" onChange={(e) => setTexto(e.target.value)} style={{ textAlign: 'center' }} /></label>
            <Boton ancho type="submit" disabled={!/^[\w-]{6,80}$/.test(limpio)}>{di('Entrar', 'Sartu')}</Boton>
          </form>
          {estado.tipo === 'intruso' ? <Intruso uid={estado.uid} />
            : <Boton chico tono="gris" disabled={estado.tipo === 'comprobando'} onClick={entrar}>{estado.tipo === 'comprobando' ? di('Comprobando…', 'Egiaztatzen…') : di('Soy de la organización', 'Antolatzailea naiz')}</Boton>}
          <OtroIdioma />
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
  const verIntro = useCallback(() => setRepetirIntro(true), []);

  if (carga.tipo === 'cargando') return <Cargando />;
  if (carga.tipo === 'error') return <Centro><Logo tamano={110} /><h1>{di('Se ha ido la luz en el estadio', 'Argia joan da estadioan')}</h1><p>{di('No hay forma de conectar con la base de datos. Comprueba la conexión y vuelve a intentarlo.', 'Ezin da datu-basearekin konektatu. Egiaztatu konexioa eta saiatu berriro.')}</p><Boton onClick={() => location.reload()}>{di('Reintentar', 'Saiatu berriro')}</Boton></Centro>;
  if (carga.tipo === 'no_existe') return <Puerta motivo={di('Ese enlace no lleva a ninguna parte. Pide otro a la organización o pégalo aquí.', 'Esteka horrek ez darama inora. Eskatu beste bat antolakuntzari, edo itsatsi hemen.')} />;
  const { datos } = carga.almacen;

  if (!datos.sala.configurada) {
    if (estado.tipo === 'comprobando') return <Cargando />;
    return esAdmin ? <PrimeraVez /> : (
      <Centro><Logo dibujar tamano={150} /><h1>{di('El estadio está en obras', 'Estadioa obretan dago')}</h1><p>{di('La organización está presentando a los atletas. Esto se abrirá solo en cuanto termine.', 'Antolakuntza atletak aurkezten ari da. Amaitu bezain laster irekiko da hau, berez.')}</p>
        {estado.tipo === 'intruso' ? <Intruso uid={estado.uid} /> : <Boton chico tono="gris" onClick={entrar}>{di('Soy de la organización', 'Antolatzailea naiz')}</Boton>}</Centro>
    );
  }
  const conIntro = !introVista || repetirIntro;
  return (
    <>
      {yo ? <Dentro verIntro={verIntro} /> : introVista && <QuienEres />}
      <AnimatePresence>{conIntro && <Intro key="intro" alAcabar={() => { ponerBandera('intro'); setRepetirIntro(false); }} />}</AnimatePresence>
    </>
  );
}

function Cargando() {
  // Igual que la portada que ya trae la página (ver vite.config.ts), para que no se note el relevo.
  return <div className="centro"><div className="late"><Logo tamano={120} /></div><span className="sr">{di('Cargando', 'Kargatzen')}</span></div>;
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
      <h1>{di('Presenta a los atletas', 'Aurkeztu atletak')}</h1>
      <p>{di('Nombre, apodo y foto de los cuatro. Podrás cambiarlo cuando quieras.', 'Lauren izena, ezizena eta argazkia. Nahi duzunean aldatu ahal izango duzu.')}</p>
      <ListaAtletas />
      <Boton disabled={faltan > 0} onClick={() => intentar(() => inaugurar(codigo))}>{faltan > 0 ? di(`Faltan ${faltan}`, faltan === 1 ? 'Bat falta da' : `${faltan} falta dira`) : di('Que empiecen los juegos', 'Has daitezela jokoak')}</Boton>
    </Centro>
  );
}

function QuienEres() {
  const { atleta } = useAlmacen();
  return (
    <Centro>
      <h1>{di('¿Quién eres?', 'Nor zara?')}</h1>
      <p>{di('Lo recordaremos en este móvil. Y sí, se puede saber quién apunta cada resultado.', 'Mugikor honetan gogoratuko dugu. Eta bai, jakin daiteke nork apuntatzen duen emaitza bakoitza.')}</p>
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
  // Siempre las mismas pantallas: así cada una se repinta solo cuando cambia algo suyo.
  const pantallas = useMemo(() => ({
    ranking: <Ranking />, partidos: <Partidos />, atletas: <Atletas />, datos: <Estadisticas />,
    mas: <Mas verIntro={verIntro} verCeremonia={() => (fase === 'fin' ? setRepeticion(0) : setFuera(false))} />,
  }), [fase, verIntro]);

  return (
    <>
      <Navegador barra={<Barra />} rutas={ruta} flotante={(ocupado) => <EnAntena ocupado={ocupado || enVivo || repeticion !== null} />} pantallas={pantallas} />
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
  // Los logros nuevos esperan a que la app esté abierta del todo.
  const [listo, setListo] = useState(false);
  useEffect(() => { const t = setTimeout(() => startTransition(() => setListo(true)), 900); return () => clearTimeout(t); }, []);
  return listo && <PopLogro espera={ocupado} />;
}

const TABS: { id: Pestana; texto: string; Ico: typeof IcoPodio }[] = [
  { id: 'ranking', texto: di('Ranking', 'Sailkapena'), Ico: IcoPodio },
  { id: 'partidos', texto: di('Partidos', 'Partidak'), Ico: IcoPartidos },
  { id: 'atletas', texto: di('Atletas', 'Atletak'), Ico: IcoAtletas },
  { id: 'datos', texto: di('Datos', 'Datuak'), Ico: IcoDatos },
  { id: 'mas', texto: di('Más', 'Gehiago'), Ico: IcoMas },
];

function Barra() {
  const nav = useNav();
  const tareas = useTareasVotacion();
  const pestana = usePestana();
  return (
    <nav className="pestanas" role="tablist" aria-label={di('Secciones', 'Atalak')} style={{ '--k': PESTANAS.indexOf(pestana) } as CSSProperties}>
      <i className="pestana-luz" />
      {TABS.map(({ id, texto, Ico }) => {
        const activa = pestana === id;
        return (
          <Pulsable key={id} role="tab" aria-selected={activa} className="pestana" hundir={0.9} onClick={() => nav.irA(id)}>
            <span className="pestana-ico"><Ico lleno={activa} /></span>
            <span>{texto}</span>
            {id === 'mas' && tareas > 0 && <span className="globo">{tareas}</span>}
          </Pulsable>
        );
      })}
    </nav>
  );
}
