import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { collection, doc, onSnapshot, type DocumentData, type Timestamp } from 'firebase/firestore';
import { calcularPruebas, type PruebaCalculada } from '../nucleo/clasificacion';
import { calcularGeneral, calcularMedallero, movimientos, situacion, type FilaMedallero, type General, type Situacion } from '../nucleo/general';
import { calcularLogros, type LogroConseguido } from '../nucleo/logros';
import type { Atleta, AtletaId, Ceremonia, Datos, Propuesta, Prueba, Resultado, Sala, TipoPropuesta } from '../nucleo/tipos';
import { db } from './firebase';
import { enIdioma } from '../nucleo/catalogo';

const ms = (t: Timestamp | number | null | undefined) => (t == null ? null : typeof t === 'number' ? t : t.toMillis());

export interface Suceso { tipo: 'nuevo' | 'corregido'; resultado: Resultado }
export interface Participacion { atleta: AtletaId; accion: 'propone' | 'vota'; tipo: TipoPropuesta }

export interface Almacen {
  codigo: string;
  datos: Datos;
  fotos: Partial<Record<AtletaId, string>>;
  ceremonia: Ceremonia | null;
  participacion: Participacion[];
  pruebas: PruebaCalculada[];
  oficial: General;
  directo: General;
  medallero: FilaMedallero[];
  flechas: { oficial: Record<AtletaId, number>; directo: Record<AtletaId, number> };
  situacion: Situacion;
  logros: LogroConseguido[];
  atleta: (id: AtletaId) => Atleta;
  prueba: (id: string) => PruebaCalculada | undefined;
  /** Avisa cuando otra persona apunta o corrige un resultado. */
  alSuceder: (f: (s: Suceso) => void) => () => void;
}

type Carga = { tipo: 'cargando' } | { tipo: 'no_existe' } | { tipo: 'error'; mensaje: string } | { tipo: 'listo'; almacen: Almacen };
const Contexto = createContext<Carga>({ tipo: 'cargando' });

const resultadoDe = (id: string, d: DocumentData) =>
  ({ ...d, id, creado: ms(d.creado)!, editado: ms(d.editado), editadoPor: d.editadoPor ?? null }) as Resultado;
const huella = (r: Resultado) => (r.clase === 'duelo' ? `${r.marcador}|${r.ganador}` : `${r.orden}|${JSON.stringify(r.puntuacion)}`);

export function ProveedorAlmacen({ codigo, children }: { codigo: string; children: ReactNode }) {
  const [sala, setSala] = useState<Sala | null | undefined>(undefined);
  const [atletas, setAtletas] = useState<Atleta[]>();
  const [pruebas, setPruebas] = useState<Prueba[]>();
  const [resultados, setResultados] = useState<Resultado[]>();
  const [fotos, setFotos] = useState<Almacen['fotos']>({});
  const [ceremonia, setCeremonia] = useState<Ceremonia | null>(null);
  const [participacion, setParticipacion] = useState<Participacion[]>([]);
  const [error, setError] = useState<string>();
  const oyentes = useRef(new Set<(s: Suceso) => void>());

  useEffect(() => {
    const raiz = doc(db, 'salas', codigo);
    const fallo = (e: Error) => setError(e.message);
    const col = (n: string) => collection(raiz, n);
    let sincronizado = false;
    let previos: Map<string, Resultado> | null = null;

    const bajas = [
      onSnapshot(raiz, { includeMetadataChanges: true }, (s) => {
        if (s.exists()) {
          const d = s.data({ serverTimestamps: 'estimate' });
          setSala({ fase: d.fase, configurada: !!d.configurada, cierre: ms(d.cierre) });
        } else if (!s.metadata.fromCache) setSala(null); // sin conexión aún no sabemos si existe
      }, fallo),
      onSnapshot(col('atletas'), (s) => setAtletas(s.docs.map((x) => ({ ...x.data(), id: x.id }) as Atleta)), fallo),
      onSnapshot(col('pruebas'), (s) => setPruebas(s.docs.map((x) => {
        const d = x.data({ serverTimestamps: 'estimate' });
        return enIdioma({ ...d, id: x.id, cerradaEn: ms(d.cerradaEn), creada: ms(d.creada) ?? 0 } as Prueba);
      })), fallo),
      onSnapshot(col('fotos'), (s) => setFotos(Object.fromEntries(s.docs.map((x) => [x.id, x.data().datos as string]))), fallo),
      onSnapshot(doc(raiz, 'ceremonia', 'estado'), (s) => setCeremonia(s.exists() ? (s.data() as Ceremonia) : null), fallo),
      onSnapshot(col('participacion'), (s) => setParticipacion(s.docs.map((x) => x.data() as Participacion)), fallo),
      onSnapshot(col('resultados'), { includeMetadataChanges: true }, (s) => {
        const cambios = s.docChanges();
        const lista = s.docs.map((x) => resultadoDe(x.id, x.data({ serverTimestamps: 'estimate' })));
        // Hasta la primera foto del servidor no avisamos: lo que llega es lo que ya había pasado.
        if (sincronizado && previos) {
          for (const c of cambios) {
            if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) continue;
            const r = lista.find((x) => x.id === c.doc.id)!;
            const antes = previos.get(r.id);
            if (antes && huella(antes) === huella(r)) continue;
            const suceso: Suceso = { tipo: antes ? 'corregido' : 'nuevo', resultado: r };
            // En el siguiente ciclo, cuando las pantallas ya conocen el resultado.
            setTimeout(() => oyentes.current.forEach((f) => f(suceso)), 60);
          }
        }
        if (cambios.length || !previos) setResultados(lista);
        previos = new Map(lista.map((r) => [r.id, r]));
        if (!s.metadata.fromCache) sincronizado = true;
      }, fallo),
    ];
    return () => bajas.forEach((f) => f());
  }, [codigo]);

  // Los cálculos dependen solo de estos cuatro: una foto o un voto no los repite.
  const calculo = useMemo(() => {
    if (!sala || !atletas || !pruebas || !resultados) return null;
    const datos: Datos = { sala, atletas, pruebas, resultados };
    const pcs = calcularPruebas(datos);
    const oficial = calcularGeneral(pcs);
    const directo = calcularGeneral(pcs, true);
    return {
      datos, pruebas: pcs, oficial, directo,
      medallero: calcularMedallero(oficial),
      flechas: { oficial: movimientos(datos, pcs, oficial, false), directo: movimientos(datos, pcs, directo, true) },
      situacion: situacion(pcs, oficial),
      logros: calcularLogros(datos),
      atleta: (id: AtletaId): Atleta => atletas.find((a) => a.id === id) ?? { id, nombre: '¿?', apodo: '', trato: 'n', color: 'negro' },
      prueba: (id: string) => pcs.find((p) => p.prueba.id === id),
    };
  }, [sala, atletas, pruebas, resultados]);

  const alSuceder = useRef((f: (s: Suceso) => void) => {
    oyentes.current.add(f);
    return () => { oyentes.current.delete(f); };
  }).current;

  const valor = useMemo<Carga>(() => {
    if (error) return { tipo: 'error', mensaje: error };
    if (sala === null) return { tipo: 'no_existe' };
    if (!calculo) return { tipo: 'cargando' };
    return { tipo: 'listo', almacen: { ...calculo, codigo, fotos, ceremonia, participacion, alSuceder } };
  }, [codigo, sala, calculo, fotos, ceremonia, participacion, error, alSuceder]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export const useCarga = () => useContext(Contexto);
export function useAlmacen(): Almacen {
  const c = useContext(Contexto);
  if (c.tipo !== 'listo') throw new Error('Los datos aún no están listos');
  return c.almacen;
}

/** Las propuestas solo se pueden leer cuando se abre la votación. */
export function usePropuestas(codigo: string, visibles: boolean): Propuesta[] {
  const [lista, setLista] = useState<Propuesta[]>([]);
  useEffect(() => {
    if (!visibles) { setLista([]); return; }
    return onSnapshot(
      collection(db, 'salas', codigo, 'propuestas'),
      (s) => setLista(s.docs.map((x) => ({ ...x.data(), id: x.id }) as Propuesta)),
      () => setLista([]),
    );
  }, [codigo, visibles]);
  return lista;
}
