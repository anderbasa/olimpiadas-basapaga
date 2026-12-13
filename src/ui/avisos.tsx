import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Aviso as ErrorAviso } from '../datos/acciones';
import { useAlmacen } from '../datos/almacen';
import { guardarJson, leerJson } from '../datos/sesion';
import { comentar, resumen } from '../nucleo/comentarista';
import { logroPorId, type LogroConseguido } from '../nucleo/logros';
import { confeti } from './confeti';
import { Avatar, Boton, REBOTE } from './basicos';
import { di } from '../nucleo/idioma';

interface Accion { texto: string; hacer: () => void }
interface Mensaje { clave: number; icono: ReactNode; titular?: string; texto: string; accion?: Accion }
let cola: Mensaje[] = [];
let siguiente = 0;
let pintar: (m: Mensaje[]) => void = () => {};

/** Aviso breve que baja desde arriba. Se quita solo o al tocarlo. Puede llevar un botón, como «Deshacer». */
export function avisar(texto: string, { icono = '✅', titular, accion, dura = accion ? 8000 : 3600 }: { icono?: ReactNode; titular?: string; accion?: Accion; dura?: number } = {}) {
  const clave = ++siguiente;
  cola = [...cola.slice(-1), { clave, icono, titular, texto, accion }];
  pintar(cola);
  setTimeout(() => quitar(clave), dura);
}
const quitar = (clave: number) => { cola = cola.filter((m) => m.clave !== clave); pintar(cola); };

/** Ejecuta una acción y cuenta en pantalla si algo va mal. Devuelve si fue bien. */
export async function intentar(accion: () => Promise<unknown>, bien?: string): Promise<boolean> {
  try {
    const r = await accion();
    if (r === 'pendiente') avisar(di('Sin conexión: se enviará solo en cuanto vuelva.', 'Konexiorik ez: itzultzen denean bidaliko da, berez.'), { icono: '📡' });
    else if (bien) avisar(bien);
    return true;
  } catch (e) {
    avisar(e instanceof ErrorAviso ? e.message : di('Algo ha fallado. Prueba otra vez.', 'Zerbaitek huts egin du. Saiatu berriro.'), { icono: '🚫', dura: 5000 });
    if (!(e instanceof ErrorAviso)) console.error(e);
    return false;
  }
}

export function Avisos() {
  const [lista, setLista] = useState<Mensaje[]>([]);
  useEffect(() => { pintar = setLista; return () => { pintar = () => {}; }; }, []);
  return (
    <div className="avisos" role="status" aria-live="polite">
      <AnimatePresence mode="popLayout">
        {lista.map((m) => (
          <motion.div key={m.clave} layout className="aviso" onClick={() => quitar(m.clave)}
            initial={{ opacity: 0, y: -70, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -50, scale: 0.88 }} transition={REBOTE}>
            {typeof m.icono === 'string' ? <span className="emoji">{m.icono}</span> : m.icono}
            <span>{m.titular && <b>{m.titular}</b>}{m.texto}</span>
            {m.accion && <button type="button" className="accion pulsable" onClick={m.accion.hacer}>{m.accion.texto}</button>}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Cuenta en directo lo que apuntan los demás. */
export function useRetransmision() {
  const { alSuceder, prueba, datos } = useAlmacen();
  useEffect(() => alSuceder(({ tipo, resultado }) => {
    const pc = prueba(resultado.prueba);
    avisar(`${pc?.prueba.nombre}: ${resumen(resultado, datos.atletas)}`, {
      icono: pc?.prueba.emoji ?? '📣', dura: 5200,
      titular: tipo === 'nuevo' ? comentar(resultado, pc, datos.atletas).titular : di('EL VAR CORRIGE', 'VARAK ZUZENDU DU'),
    });
  }), [alSuceder, prueba, datos]);
}

/** Logros que este dispositivo aún no ha celebrado. La primera vez da por vistos los que ya había. */
export function useLogrosNuevos(dura = 4200) {
  const { logros, codigo } = useAlmacen();
  const [pendientes, setPendientes] = useState<LogroConseguido[]>([]);
  const guardado = `logros:${codigo}`;
  useEffect(() => {
    const claves = logros.map((l) => `${l.atleta}:${l.logro}`);
    const vistos = leerJson<string[] | null>(guardado, null);
    if (vistos) {
      const nuevos = logros.filter((l) => !vistos.includes(`${l.atleta}:${l.logro}`));
      // Si se deshace el resultado que lo dio, el logro que esperaba turno ya no sale.
      setPendientes((p) => { const siguen = p.filter((l) => claves.includes(`${l.atleta}:${l.logro}`)); return nuevos.length || siguen.length < p.length ? [...siguen, ...nuevos].slice(-6) : p; });
    }
    // Se guardan los actuales, no la suma: si se borra un resultado, el logro se puede volver a ganar.
    if (!vistos || vistos.join() !== claves.join()) guardarJson(guardado, claves);
  }, [logros, guardado]);
  const actual = pendientes[0] ?? null;
  const pasar = () => setPendientes((p) => p.slice(1));
  useEffect(() => {
    if (!actual || !dura) return;
    const t = setTimeout(pasar, dura);
    return () => clearTimeout(t);
  }, [actual, dura]);
  return { actual, quedan: pendientes.length - 1, pasar };
}

export function PopLogro({ espera }: { espera: boolean }) {
  const { actual: proximo, quedan, pasar } = useLogrosNuevos(0);
  const actual = espera ? null : proximo;
  const { atleta } = useAlmacen();
  useEffect(() => { if (actual) confeti({ y: 0.42, cantidad: 70 }); }, [actual]);
  const l = actual && logroPorId(actual.logro);
  return (
    <AnimatePresence mode="wait">
      {actual && l && (
        <motion.div key={`${actual.atleta}${actual.logro}`} className="pop-logro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} onClick={pasar}>
          <motion.div className="tarjeta" initial={{ scale: 0.5, y: 60 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.85 }} transition={{ type: 'spring', bounce: 0.42, duration: 0.65 }}>
            <motion.div className={`insignia brilla c-${l.color}`} style={{ '--t': '112px', margin: '0 auto' } as never} initial={{ rotate: -25, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', bounce: 0.6, duration: 0.9, delay: 0.1 }}>{l.emoji}</motion.div>
            <h2>{l.nombre}</h2>
            <div className="fila" style={{ justifyContent: 'center', margin: '10px 0 8px', fontWeight: 650 }}><Avatar id={actual.atleta} t={30} />{atleta(actual.atleta).nombre}</div>
            <p className="suave" style={{ marginBottom: 20 }}>{l.descripcion}</p>
            <Boton ancho tono="claro">{quedan > 0 ? di(`Siguiente logro (${quedan})`, `Hurrengo lorpena (${quedan})`) : di('Olé', 'Aupa!')}</Boton>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
