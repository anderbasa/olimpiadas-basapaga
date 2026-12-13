import { collection, doc, onSnapshot, type DocumentData, type DocumentSnapshot, type QuerySnapshot, type Timestamp } from 'firebase/firestore';
import type { Atleta, AtletaId, Ceremonia, Propuesta, Prueba, Resultado, Sala } from '../nucleo/tipos';
import type { Crudo, Participacion, Suceso } from './almacen';
import { db } from './firebase';

const ms = (t: Timestamp | number | null | undefined) => (t == null ? null : typeof t === 'number' ? t : t.toMillis());

const resultadoDe = (id: string, d: DocumentData) =>
  ({ ...d, id, creado: ms(d.creado)!, editado: ms(d.editado), editadoPor: d.editadoPor ?? null }) as Resultado;
const huella = (r: Resultado) => (r.clase === 'duelo' ? `${r.marcador}|${r.ganador}` : `${r.orden}|${JSON.stringify(r.puntuacion)}`);

/**
 * Escucha la sala entera. `dudoso` avisa de que lo recibido está vacío y aún no lo confirma el servidor:
 * si ya había algo en pantalla, es mejor no borrarlo por eso.
 */
export function escuchar(codigo: string, recibir: <K extends keyof Crudo>(que: K, valor: Crudo[K], dudoso: boolean) => void, suceder: (s: Suceso) => void, fallo: (e: Error) => void) {
  const raiz = doc(db, 'salas', codigo);
  const todo = { includeMetadataChanges: true };
  let sincronizado = false;
  let previos: Map<string, Resultado> | null = null;

  // Las fotos pesan más que todo lo demás y van por el mismo hilo: si se piden a la vez, retrasan el ranking.
  let conFotos = false;
  const pedirFotos = () => {
    if (conFotos) return;
    conFotos = true;
    bajas.push(coleccion('fotos', (s, dudoso) => recibir('fotos', Object.fromEntries(s.docs.map((x) => [x.id, x.data().datos as string])) as Partial<Record<AtletaId, string>>, dudoso)));
  };

  const coleccion = (n: string, alLlegar: (s: QuerySnapshot, dudoso: boolean) => void) => {
    let primera = true;
    return onSnapshot(collection(raiz, n), todo, (s) => {
      alLlegar(s, primera && s.empty && s.metadata.fromCache);
      primera = false;
    }, fallo);
  };
  const documento = (d: DocumentSnapshot) => d.data({ serverTimestamps: 'estimate' })!;

  const bajas: (() => void)[] = [];
  bajas.push(
    onSnapshot(raiz, todo, (s) => {
      if (s.exists()) {
        const d = documento(s);
        recibir('sala', { fase: d.fase, configurada: !!d.configurada, cierre: ms(d.cierre) } as Sala, false);
      } else if (!s.metadata.fromCache) recibir('sala', null, false); // sin conexión aún no sabemos si existe
    }, fallo),
    coleccion('atletas', (s, dudoso) => recibir('atletas', s.docs.map((x) => ({ ...x.data(), id: x.id }) as Atleta), dudoso)),
    coleccion('pruebas', (s, dudoso) => recibir('pruebas', s.docs.map((x) => {
      const d = documento(x);
      return { ...d, id: x.id, cerradaEn: ms(d.cerradaEn), creada: ms(d.creada) ?? 0 } as Prueba;
    }), dudoso)),
    coleccion('resultados', (s, dudoso) => {
      const lista = s.docs.map((x) => resultadoDe(x.id, documento(x)));
      // Hasta la primera foto del servidor no avisamos: lo que llega es lo que ya había pasado.
      if (sincronizado && previos) {
        for (const c of s.docChanges()) {
          if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) continue;
          const r = lista.find((x) => x.id === c.doc.id)!;
          const antes = previos.get(r.id);
          if (antes && huella(antes) === huella(r)) continue;
          // En el siguiente ciclo, cuando las pantallas ya conocen el resultado.
          setTimeout(() => suceder({ tipo: antes ? 'corregido' : 'nuevo', resultado: r }), 60);
        }
      }
      recibir('resultados', lista, dudoso);
      previos = new Map(lista.map((r) => [r.id, r]));
      if (!s.metadata.fromCache) sincronizado = true;
      if (!dudoso) pedirFotos();
    }),
    coleccion('participacion', (s, dudoso) => recibir('participacion', s.docs.map((x) => x.data() as Participacion), dudoso)),
    onSnapshot(doc(raiz, 'ceremonia', 'estado'), todo, (s) => recibir('ceremonia', s.exists() ? (s.data() as Ceremonia) : null, !s.exists() && s.metadata.fromCache), fallo),
  );
  return () => bajas.forEach((f) => f());
}

export const escucharPropuestas = (codigo: string, alLlegar: (p: Propuesta[]) => void) =>
  onSnapshot(
    collection(db, 'salas', codigo, 'propuestas'),
    (s) => alLlegar(s.docs.map((x) => ({ ...x.data(), id: x.id }) as Propuesta)),
    () => alLlegar([]),
  );
