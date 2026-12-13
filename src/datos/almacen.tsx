import { createContext, startTransition, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { calcularPruebas, type PruebaCalculada } from '../nucleo/clasificacion';
import { calcularGeneral, calcularMedallero, movimientos, situacion, type FilaMedallero, type General, type Situacion } from '../nucleo/general';
import { calcularLogros, type LogroConseguido } from '../nucleo/logros';
import type { Atleta, AtletaId, Ceremonia, Datos, Propuesta, Prueba, Resultado, Sala, TipoPropuesta } from '../nucleo/tipos';
import { enIdioma } from '../nucleo/catalogo';
import { di } from '../nucleo/idioma';
import { borrarCopia, guardarCopia, leerCopia } from './copia';

export interface Suceso { tipo: 'nuevo' | 'corregido'; resultado: Resultado }
export interface Participacion { atleta: AtletaId; accion: 'propone' | 'vota'; tipo: TipoPropuesta }

/** Lo que hay en la base de datos, sin calcular nada. */
export interface Crudo {
  sala: Sala | null;
  atletas: Atleta[];
  pruebas: Prueba[];
  resultados: Resultado[];
  fotos: Partial<Record<AtletaId, string>>;
  ceremonia: Ceremonia | null;
  participacion: Participacion[];
}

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

const SIN_FOTOS: Crudo['fotos'] = {};
const NADIE: Participacion[] = [];

/** Los logros repasan toda la historia: se calculan solo si alguien los mira. */
const alPedirlo = <T,>(f: () => T) => {
  let hecho: { valor: T } | null = null;
  return () => (hecho ??= { valor: f() }).valor;
};

/** Cada foto se convierte una sola vez en imagen: si no, el móvil la descifra de nuevo en cada sitio donde sale. */
const imagenes = new Map<string, string>();
function imagen(datos: string) {
  let url = imagenes.get(datos);
  if (!url) {
    const [tipo, texto] = datos.split(';base64,');
    const letras = atob(texto);
    const bytes = new Uint8Array(letras.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = letras.charCodeAt(i);
    url = URL.createObjectURL(new Blob([bytes], { type: tipo.slice(5) }));
    imagenes.set(datos, url);
  }
  return url;
}

export function ProveedorAlmacen({ codigo, children }: { codigo: string; children: ReactNode }) {
  const [copia] = useState(() => leerCopia(codigo));
  const [crudo, setCrudo] = useState<Partial<Crudo>>(copia ?? {});
  const [error, setError] = useState<string>();
  const ultimo = useRef(crudo);
  const oyentes = useRef(new Set<(s: Suceso) => void>());

  useEffect(() => {
    let vivo = true;
    let baja = () => {};
    const recibir = <K extends keyof Crudo>(que: K, valor: Crudo[K], dudoso: boolean) => {
      const antes = ultimo.current[que];
      // Si no cambia nada, no se repinta nada.
      if (antes !== undefined && (dudoso || JSON.stringify(antes) === JSON.stringify(valor))) return;
      ultimo.current = { ...ultimo.current, [que]: valor };
      // Sin prisa: si justo estás tocando algo, primero va tu dedo.
      startTransition(() => setCrudo(ultimo.current));
    };
    const suceder = (s: Suceso) => oyentes.current.forEach((f) => f(s));
    // Con copia, primero se pinta y luego se conecta.
    const t = setTimeout(() => {
      import('./escucha').then(
        ({ escuchar }) => { if (vivo) baja = escuchar(codigo, recibir, suceder, (e) => setError(e.message)); },
        () => {
          if (!vivo) return;
          if (!copia) setError(di('Sin conexión', 'Konexiorik ez'));
          addEventListener('online', () => location.reload(), { once: true });
        },
      );
    }, copia ? 50 : 0);
    return () => { vivo = false; clearTimeout(t); baja(); };
  }, [codigo, copia]);

  useEffect(() => {
    if (crudo.sala === null) borrarCopia();
    if (crudo === copia || !crudo.sala || !crudo.atletas || !crudo.pruebas || !crudo.resultados) return;
    const t = setTimeout(() => guardarCopia(codigo, crudo), 300);
    return () => clearTimeout(t);
  }, [codigo, copia, crudo]);

  const { sala, atletas, pruebas, resultados, fotos = SIN_FOTOS, ceremonia = null, participacion = NADIE } = crudo;
  const retratos = useMemo(() => Object.fromEntries(Object.entries(fotos).map(([a, f]) => [a, imagen(f)])) as Crudo['fotos'], [fotos]);

  // Los cálculos dependen solo de estos cuatro: una foto o un voto no los repite.
  const calculo = useMemo(() => {
    if (!sala || !atletas || !pruebas || !resultados) return null;
    const datos: Datos = { sala, atletas, pruebas: pruebas.map(enIdioma), resultados };
    const pcs = calcularPruebas(datos);
    const oficial = calcularGeneral(pcs);
    const directo = calcularGeneral(pcs, true);
    return {
      datos, pruebas: pcs, oficial, directo,
      medallero: calcularMedallero(oficial),
      flechas: { oficial: movimientos(datos, pcs, oficial, false), directo: movimientos(datos, pcs, directo, true) },
      situacion: situacion(pcs, oficial),
      verLogros: alPedirlo(() => calcularLogros(datos)),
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
    return { tipo: 'listo', almacen: { ...calculo, get logros() { return calculo.verLogros(); }, codigo, fotos: retratos, ceremonia, participacion, alSuceder } };
  }, [codigo, sala, calculo, retratos, ceremonia, participacion, error, alSuceder]);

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
    let baja: (() => void) | null = null;
    let vivo = true;
    void import('./escucha').then(({ escucharPropuestas }) => { if (vivo) baja = escucharPropuestas(codigo, setLista); });
    return () => { vivo = false; baja?.(); };
  }, [codigo, visibles]);
  return lista;
}
