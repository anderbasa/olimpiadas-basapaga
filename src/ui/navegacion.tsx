import { Activity, createContext, startTransition, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useTransform } from 'motion/react';
import type { AtletaId } from '../nucleo/tipos';
import { Hoja } from './Hoja';
import { Boton, MUELLE, Pulsable, REBOTE } from './basicos';
import { IcoAtras } from './iconos';
import { aterrizar, despegar } from './vuelo';
import { di } from '../nucleo/idioma';

export type Pestana = 'ranking' | 'partidos' | 'atletas' | 'datos' | 'mas';
export const PESTANAS: Pestana[] = ['ranking', 'partidos', 'atletas', 'datos', 'mas'];
export type Ruta =
  | { tipo: 'perfil'; id: AtletaId }
  | { tipo: 'prueba'; id: string }
  | { tipo: 'votacion' | 'reglamento' | 'gestion' | 'exenciones' };

interface Entrada { clave: number; ruta: Ruta; vuela: boolean }
interface ContenidoHoja { clave: number; titulo: string; nodo: ReactNode }
interface Pregunta { titulo: string; texto: string; aceptar: string; peligro?: boolean; resolver: (v: boolean) => void }

interface Navegacion {
  irA: (p: Pestana) => void;
  abrir: (r: Ruta) => void;
  verAtleta: (id: AtletaId, desde: Element) => void;
  volver: () => void;
  abrirHoja: (titulo: string, nodo: ReactNode) => void;
  cerrarHoja: () => void;
  confirmar: (p: Omit<Pregunta, 'resolver'>) => Promise<boolean>;
}
const Contexto = createContext<Navegacion>(null!);
export const useNav = () => useContext(Contexto);
/** Aparte de useNav, para que cambiar de pestaña no repinte todas las pantallas. */
const ContextoPestana = createContext<Pestana>('ranking');
export const usePestana = () => useContext(ContextoPestana);

/** En iPhone, deslizar desde el borde ya trae la animación del sistema: no la repetimos. */
const esIphone = 'standalone' in navigator;

export function Navegador({ pantallas, rutas, barra, flotante }: {
  pantallas: Record<Pestana, ReactNode>;
  rutas: (r: Ruta) => ReactNode;
  barra: ReactNode;
  /** Lo que aparece por sorpresa. Recibe si hay algo abierto, para no pisarlo. */
  flotante?: (ocupado: boolean) => ReactNode;
}) {
  const [pestana, setPestana] = useState<Pestana>('ranking');
  const [sentido, setSentido] = useState(0);
  // Las pestañas no se desmontan: se esconden, y volver a ellas es inmediato.
  const [montadas, setMontadas] = useState<Pestana[]>(['ranking']);
  const [pila, setPila] = useState<Entrada[]>([]);
  const [hojas, setHojas] = useState<ContenidoHoja[]>([]);
  const [pregunta, setPregunta] = useState<Pregunta | null>(null);
  const [seco, setSeco] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLDivElement>(null);
  const clave = useRef(0);
  const propio = useRef(false);
  const vivo = useRef({ pila, hojas, pestana });
  vivo.current = { pila, hojas, pestana };

  // Con la primera ya en pantalla, se preparan las demás en los ratos muertos.
  const conPestanas = !!barra;
  useEffect(() => {
    if (!conPestanas) return;
    const t = setTimeout(() => startTransition(() => setMontadas(PESTANAS)), 700);
    return () => clearTimeout(t);
  }, [conPestanas]);

  const capaVisible = () => raiz.current?.querySelector<HTMLElement>('[data-capa="activa"]') ?? null;

  // El historial del navegador lleva la cuenta: así el botón atrás de Android y el gesto del iPhone funcionan.
  useEffect(() => {
    history.replaceState({ nivel: 0 }, '');
    const alVolver = () => {
      const { pila: p, hojas: h } = vivo.current;
      const nativo = !propio.current;
      propio.current = false;
      if (h.length) { setHojas(h.slice(0, -1)); return; }
      if (!p.length) return;
      const ultima = p.at(-1)!;
      const gesto = nativo && esIphone;
      setSeco(gesto);
      if (ultima.vuela && !gesto && ultima.ruta.tipo === 'perfil') {
        const { id } = ultima.ruta;
        if (despegar(id, capaVisible())) requestAnimationFrame(() => requestAnimationFrame(() => aterrizar(id, capaVisible())));
      }
      setPila(p.slice(0, -1));
    };
    addEventListener('popstate', alVolver);
    return () => removeEventListener('popstate', alVolver);
  }, []);

  const avanzar = () => history.pushState({ nivel: vivo.current.pila.length + vivo.current.hojas.length + 1 }, '');
  const atras = useCallback(() => { propio.current = true; history.back(); }, []);

  const nav = useMemo<Navegacion>(() => ({
    irA: (p) => {
      const { pila: actual, pestana: desde } = vivo.current;
      if (actual.length) {
        // Vacía la pila sin ir pantalla a pantalla.
        setPila([]);
        history.go(-actual.length);
        vivo.current = { ...vivo.current, pila: [] };
      } else if (p === desde) {
        capaVisible()?.querySelector('.desliza')?.scrollTo({ top: 0, behavior: 'smooth' });
      }
      if (p === desde) return;
      setSentido(PESTANAS.indexOf(p) > PESTANAS.indexOf(desde) ? 1 : -1);
      setMontadas((m) => (m.includes(p) ? m : [...m, p]));
      setPestana(p);
    },
    abrir: (ruta) => { setSeco(false); avanzar(); setPila((x) => [...x, { clave: ++clave.current, ruta, vuela: false }]); },
    verAtleta: (id, desde) => {
      const vuela = despegar(id, desde.matches(`[data-vuela="${id}"]`) ? desde.parentElement : desde);
      setSeco(false);
      avanzar();
      setPila((x) => [...x, { clave: ++clave.current, ruta: { tipo: 'perfil', id }, vuela }]);
    },
    volver: atras,
    abrirHoja: (titulo, nodo) => { avanzar(); setHojas((h) => [...h, { clave: ++clave.current, titulo, nodo }]); },
    cerrarHoja: () => { if (vivo.current.hojas.length) atras(); },
    confirmar: (p) => new Promise((resolver) => setPregunta({ ...p, resolver })),
  }), [atras]);

  const responder = (v: boolean) => { pregunta?.resolver(v); setPregunta(null); };
  const cima = pila.length - 1;
  const tapada = cima >= 0 && !pila[cima].vuela;

  return (
    <Contexto.Provider value={nav}>
      <div ref={raiz} style={{ position: 'absolute', inset: 0 }}>
        <motion.div ref={base} className="capa" inert={cima >= 0} initial={false}
          animate={{ x: tapada ? '-26%' : '0%' }} transition={seco ? { duration: 0 } : MUELLE}>
          {PESTANAS.filter((p) => montadas.includes(p)).map((p) => (
            <Activity key={p} mode={p === pestana ? 'visible' : 'hidden'}>
              <div className="capa" data-capa={p === pestana && cima < 0 ? 'activa' : undefined} data-sentido={sentido || undefined}>
                <NombrePestana.Provider value={p}>{pantallas[p]}</NombrePestana.Provider>
              </div>
            </Activity>
          ))}
        </motion.div>

        <AnimatePresence custom={seco}>
          {pila.map((e, i) => (
            <motion.div key={e.clave} className="capa encima" inert={i < cima} data-capa={i === cima ? 'activa' : undefined} custom={seco}
              variants={{
                entra: e.vuela ? { opacity: 0, x: '0%' } : { x: '100%' },
                esta: { x: i < cima && !pila[cima].vuela ? '-26%' : '0%', opacity: 1 },
                sale: (s: boolean) => ({ ...(e.vuela ? { opacity: 0 } : { x: '100%' }), transition: s ? { duration: 0 } : e.vuela ? { duration: 0.22 } : MUELLE }),
              }}
              initial="entra" animate="esta" exit="sale" transition={e.vuela ? { opacity: { duration: 0.22 }, x: MUELLE } : MUELLE}>
              <CapaRuta id={e.vuela && e.ruta.tipo === 'perfil' ? e.ruta.id : null}>{rutas(e.ruta)}</CapaRuta>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <ContextoPestana.Provider value={pestana}>{barra}</ContextoPestana.Provider>

      <AnimatePresence>
        {hojas.map((h) => <Hoja key={h.clave} titulo={h.titulo} alCerrar={nav.cerrarHoja}>{h.nodo}</Hoja>)}
      </AnimatePresence>

      {flotante?.(hojas.length > 0 || !!pregunta)}

      <AnimatePresence>
        {pregunta && (
          <motion.div key="p" className="alerta-caja velo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} style={{ zIndex: 50 }}>
            <motion.div className="alerta" role="alertdialog" aria-modal aria-label={pregunta.titulo} initial={{ scale: 1.14 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} transition={REBOTE}>
              <h2>{pregunta.titulo}</h2>
              <p>{pregunta.texto}</p>
              <div className="pila">
                <Boton ancho tono={pregunta.peligro ? 'peligro' : ''} onClick={() => responder(true)}>{pregunta.aceptar}</Boton>
                <Boton ancho tono="gris" onClick={() => responder(false)}>{di('Cancelar', 'Utzi')}</Boton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Contexto.Provider>
  );
}

function CapaRuta({ id, children }: { id: AtletaId | null; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (id) aterrizar(id, ref.current); }, [id]);
  return <div ref={ref}><NombrePestana.Provider value={null}>{children}</NombrePestana.Provider></div>;
}

/** Recuerda por dónde ibas en cada pestaña. */
const NombrePestana = createContext<Pestana | null>(null);
const desplazamientos = new Map<Pestana, number>();
/** Al abrir la app el contenido sale puesto: las entradas animadas son para las pantallas que abres tú. */
let arrancada = false;

/** Pantalla con título grande que se encoge en la barra de cristal al hacer scroll. */
export function Pantalla({ titulo, subtitulo, atras, derecha, oculto, children }: {
  titulo: string; subtitulo?: ReactNode; atras?: boolean; derecha?: ReactNode; oculto?: boolean; children: ReactNode;
}) {
  const nav = useNav();
  const pestana = useContext(NombrePestana);
  const ref = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const fondo = useTransform(y, [4, 28], [0, 1]);
  const umbral = oculto ? 190 : 34;
  const visible = useTransform(y, [umbral, umbral + 20], [0, 1]);
  const sube = useTransform(y, [umbral, umbral + 24], [10, 0]);
  const estira = useTransform(y, [-120, 0], [1.1, 1]);

  useLayoutEffect(() => {
    const el = ref.current!;
    // Leer el.scrollTop aquí obligaría a maquetar la pantalla entera antes de tiempo.
    const donde = (pestana && desplazamientos.get(pestana)) || 0;
    if (donde) el.scrollTop = donde;
    y.set(donde);
    const s = () => y.set(el.scrollTop);
    el.addEventListener('scroll', s, { passive: true });
    return () => el.removeEventListener('scroll', s);
  }, [y, pestana]);
  useMotionValueEvent(y, 'change', (v) => { if (pestana) desplazamientos.set(pestana, v); });

  // Las tarjetas entran animadas solo la primera vez que se ve la pantalla.
  const estrenada = useRef(false);
  useLayoutEffect(() => {
    if (estrenada.current) return;
    estrenada.current = true;
    if (!arrancada) { arrancada = true; return; }
    const el = ref.current!;
    el.dataset.estreno = '';
    const t = setTimeout(() => { delete el.dataset.estreno; }, 1100);
    return () => { clearTimeout(t); delete el.dataset.estreno; };
  }, []);

  return (
    <>
      <header className="barra">
        <motion.div className="barra-fondo" style={{ opacity: fondo }} />
        <div className="barra-filas">
          {atras ? <Pulsable className="atras" onClick={nav.volver}><IcoAtras />{di('Atrás', 'Atzera')}</Pulsable> : <span />}
          <motion.div className="barra-titulo corta" aria-hidden style={{ opacity: visible, y: sube }}>{titulo}</motion.div>
          <div className="barra-der">{derecha}</div>
        </div>
      </header>
      <div ref={ref} className="desliza">
        {!oculto && (
          <motion.h1 className="titulo-grande" style={{ scale: estira }}>
            {titulo}{subtitulo && <small>{subtitulo}</small>}
          </motion.h1>
        )}
        {children}
      </div>
    </>
  );
}
