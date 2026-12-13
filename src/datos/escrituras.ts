import { collection, deleteDoc, doc, getDocFromServer, getDocs, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { idConjunta, idDuelo, participantesDe } from '../nucleo/clasificacion';
import { comodines, impedimentoComodin, type General } from '../nucleo/general';
import { INICIALES } from '../nucleo/catalogo';
import { IDS, type Atleta, type AtletaId, type Ceremonia, type Datos, type Duelo, type Prueba, type Resultado, type TipoPropuesta, type Veredicto } from '../nucleo/tipos';
import { Aviso } from './acciones';
import { recordarSala } from './admin';
import { db } from './firebase';
import { codigoNuevo, guardarMisVotos } from './sesion';
import { nork } from '../nucleo/euskara';
import { di } from '../nucleo/idioma';

const en = (sala: string, ...ruta: string[]) => doc(db, 'salas', sala, ...ruta);

/**
 * Sin cobertura, Firestore guarda el cambio en el móvil y lo envía después.
 * Esperamos un poco a la confirmación, pero nunca dejamos la pantalla colgada.
 */
async function confirmar(p: Promise<unknown>): Promise<'guardado' | 'pendiente'> {
  try {
    return await Promise.race([
      p.then(() => 'guardado' as const),
      new Promise<'pendiente'>((ok) => { setTimeout(() => ok('pendiente'), 5000); }),
    ]);
  } catch (e) {
    if (e instanceof Aviso) throw e;
    throw new Aviso((e as { code?: string }).code === 'permission-denied'
      ? di('La organización no te deja hacer eso.', 'Antolakuntzak ez dizu hori egiten uzten.')
      : di('Algo ha fallado. Prueba otra vez.', 'Zerbaitek huts egin du. Saiatu berriro.'));
  }
}

/* ───────────── Sesión del admin ───────────── */

/** El documento admin/yo solo lo puede leer el admin: si se deja leer, eres tú. */
export const salaDelAdmin = async () => ((await getDocFromServer(doc(db, 'admin', 'yo'))).data()?.sala as string | undefined) ?? null;
export const apuntarSalaDelAdmin = (sala: string) => setDoc(doc(db, 'admin', 'yo'), { sala });

/* ───────────── Sala y atletas (admin) ───────────── */

export type DatosPrueba = Pick<Prueba, 'nombre' | 'emoji' | 'descripcion' | 'tipo' | 'marcador'>;
const nuevaPrueba = (p: DatosPrueba, orden: number, desempate: AtletaId[] | null = null) => ({
  nombre: p.nombre, emoji: p.emoji, descripcion: p.descripcion, tipo: p.tipo, marcador: p.marcador,
  orden, exentos: [], comodines: [], cerradaEn: null, desempate, creada: serverTimestamp(),
});
const refPruebaNueva = (sala: string) => doc(collection(db, 'salas', sala, 'pruebas'));

export async function crearSala() {
  const codigo = codigoNuevo();
  const b = writeBatch(db);
  b.set(en(codigo), { fase: 'juego', configurada: false, cierre: null });
  INICIALES.forEach((p, i) => b.set(refPruebaNueva(codigo), nuevaPrueba(p, i)));
  await confirmar(b.commit());
  await recordarSala(codigo);
  return codigo;
}

export async function guardarAtleta(sala: string, { id, ...a }: Atleta, foto?: string) {
  const b = writeBatch(db);
  b.set(en(sala, 'atletas', id), { ...a, nombre: a.nombre.trim(), apodo: a.apodo.trim() });
  if (foto) b.set(en(sala, 'fotos', id), { datos: foto });
  return confirmar(b.commit());
}
export const inaugurar = (sala: string) => confirmar(updateDoc(en(sala), { configurada: true }));

/* ───────────── Pruebas (admin) ───────────── */

const siguienteOrden = (d: Datos) => Math.max(-1, ...d.pruebas.map((x) => x.orden)) + 1;
const nombre = (d: Datos, a: AtletaId) => d.atletas.find((x) => x.id === a)?.nombre ?? di('Ese atleta', 'Atleta');

export const crearPrueba = (sala: string, d: Datos, p: DatosPrueba) =>
  confirmar(setDoc(refPruebaNueva(sala), nuevaPrueba(p, siguienteOrden(d))));

export const crearDesempate = (sala: string, d: Datos, p: DatosPrueba, grupo: AtletaId[]) =>
  confirmar(setDoc(refPruebaNueva(sala), nuevaPrueba(p, siguienteOrden(d), [...grupo].sort())));

export async function editarPrueba(sala: string, d: Datos, p: Prueba, cambio: DatosPrueba) {
  const jugada = d.resultados.some((r) => r.prueba === p.id);
  if (jugada && (cambio.tipo !== p.tipo || cambio.marcador !== p.marcador)) {
    throw new Aviso(di('Ya hay resultados: no puedes cambiar el tipo ni el marcador.', 'Badaude emaitzak: ezin dira mota eta markagailua aldatu.'));
  }
  return confirmar(updateDoc(en(sala, 'pruebas', p.id), { ...cambio }));
}

export async function borrarPrueba(sala: string, d: Datos, p: Prueba) {
  for (const a of p.exentos) {
    if (comodines(d, a).disponibles < 1) {
      throw new Aviso(di(`${nombre(d, a)} ya ha puesto en otra prueba el comodín que le dio esta exención. Quítaselo primero.`, `${nork(nombre(d, a))} beste proba batean jarri du salbuespen honek emandako komodina. Kendu lehenengo.`));
    }
  }
  const b = writeBatch(db);
  d.resultados.filter((r) => r.prueba === p.id).forEach((r) => b.delete(en(sala, 'resultados', r.id)));
  b.delete(en(sala, 'pruebas', p.id));
  return confirmar(b.commit());
}

export const cerrarPrueba = (sala: string, p: Prueba, cerrar: boolean) =>
  confirmar(updateDoc(en(sala, 'pruebas', p.id), { cerradaEn: cerrar ? serverTimestamp() : null }));

/** Cambia la prueba solo si el atleta sigue sin haber jugado en el momento exacto de guardar. */
const siNoHaJugado = (sala: string, p: Prueba, a: AtletaId, aplicar: (actual: Prueba) => Partial<Prueba>, mensaje: string) =>
  confirmar(runTransaction(db, async (t) => {
    const ref = en(sala, 'pruebas', p.id);
    const actual = (await t.get(ref)).data() as Prueba;
    const posibles = p.tipo === 'conjunta' ? [idConjunta(p.id)] : IDS.filter((b) => b !== a).map((b) => idDuelo(p.id, a, b));
    for (const id of posibles) if ((await t.get(en(sala, 'resultados', id))).exists()) throw new Aviso(mensaje);
    t.update(ref, aplicar(actual));
  }));

export async function alternarExencion(sala: string, d: Datos, p: Prueba, a: AtletaId) {
  const exento = p.exentos.includes(a);
  if (exento && comodines(d, a).disponibles < 1) throw new Aviso(di(`${nombre(d, a)} ya ha puesto el comodín que le dio esta exención. Quítaselo primero.`, `${nork(nombre(d, a))} jarri du jada salbuespen honek emandako komodina. Kendu lehenengo.`));
  if (!exento && participantesDe(p).length <= 2) throw new Aviso(di('Tienen que quedar al menos dos jugando.', 'Gutxienez bik jokatu behar dute.'));
  if (!exento && p.comodines.includes(a)) throw new Aviso(di(`${nombre(d, a)} tiene aquí su x2. Quítaselo antes de marcar la exención.`, `${nork(nombre(d, a))} hemen dauka bere x2a. Kendu salbuespena markatu aurretik.`));
  return siNoHaJugado(sala, p, a, (x) => ({
    exentos: exento ? x.exentos.filter((e) => e !== a) : [...new Set([...x.exentos, a])],
  }), p.tipo === 'conjunta' ? di('La partida ya se ha jugado.', 'Partida jokatuta dago jada.') : di(`${nombre(d, a)} ya ha jugado en esta prueba: no se le puede eximir.`, `${nork(nombre(d, a))} jokatu du jada proba honetan: ezin da libre utzi.`));
}

export async function alternarComodin(sala: string, d: Datos, p: Prueba, a: AtletaId) {
  const puesto = p.comodines.includes(a);
  const pega = puesto ? null : impedimentoComodin(d, p, a);
  if (pega) throw new Aviso(pega);
  return siNoHaJugado(sala, p, a, (x) => ({
    comodines: puesto ? x.comodines.filter((c) => c !== a) : [...new Set([...x.comodines, a])],
  }), di(`${nombre(d, a)} ya ha jugado aquí: el x2 está bloqueado.`, `${nork(nombre(d, a))} jokatu du jada hemen: x2a blokeatuta dago.`));
}

/* ───────────── Resultados (cualquiera) ───────────── */

export type NuevoResultado =
  | { clase: 'duelo'; prueba: Prueba; jugadores: [AtletaId, AtletaId]; marcador: [number, number] | null; ganador: Duelo['ganador'] }
  | { clase: 'conjunta'; prueba: Prueba; orden: AtletaId[]; puntuacion: Partial<Record<AtletaId, number>> | null };

export async function guardarResultado(sala: string, r: NuevoResultado, yo: AtletaId, existente: Resultado | null) {
  const id = r.clase === 'duelo' ? idDuelo(r.prueba.id, ...r.jugadores) : idConjunta(r.prueba.id);
  const contenido = r.clase === 'duelo' ? { marcador: r.marcador, ganador: r.ganador } : { orden: r.orden, puntuacion: r.puntuacion };
  const ref = en(sala, 'resultados', id);
  try {
    if (existente) return await confirmar(updateDoc(ref, { ...contenido, editado: serverTimestamp(), editadoPor: yo }));
    return await confirmar(setDoc(ref, {
      clase: r.clase, prueba: r.prueba.id, ...(r.clase === 'duelo' ? { jugadores: r.jugadores } : {}), ...contenido,
      autor: yo, creado: serverTimestamp(), editado: null, editadoPor: null,
    }));
  } catch {
    throw new Aviso(existente
      ? di('No se ha podido corregir. Puede que la prueba ya esté cerrada.', 'Ezin izan da zuzendu. Baliteke proba itxita egotea.')
      : di('No se ha podido apuntar. Puede que alguien se te haya adelantado o que la prueba ya esté cerrada.', 'Ezin izan da apuntatu. Baliteke norbaitek aurrea hartu izana edo proba itxita egotea.'));
  }
}

export const borrarResultado = (sala: string, id: string) => confirmar(deleteDoc(en(sala, 'resultados', id)));

/* ───────────── Fases (admin) ───────────── */

export const aplicarFechaLimite = (sala: string, aplicar: boolean) =>
  confirmar(updateDoc(en(sala), { cierre: aplicar ? serverTimestamp() : null }));
export const abrirVotacion = (sala: string, abrir: boolean) =>
  confirmar(updateDoc(en(sala), { fase: abrir ? 'votacion' : 'juego' }));

export async function proponer(sala: string, yo: AtletaId, tipo: TipoPropuesta, texto: string, existente?: string) {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  if (limpio.length < 3) throw new Aviso(di('Cuéntanos un poco más.', 'Kontatu zerbait gehiago.'));
  let id = existente;
  if (id) {
    await confirmar(updateDoc(en(sala, 'propuestas', id), { texto: limpio }));
  } else {
    const ref = doc(collection(db, 'salas', sala, 'propuestas'));
    id = ref.id;
    const b = writeBatch(db);
    b.set(ref, { tipo, texto: limpio });
    b.set(en(sala, 'autorias', id), { atleta: yo, tipo });
    b.set(en(sala, 'participacion', `${yo}_propone_${tipo}`), { atleta: yo, accion: 'propone', tipo });
    await confirmar(b.commit());
  }
  const definitivo = id;
  guardarMisVotos(sala, yo, (v) => { v.propuse[tipo] = { id: definitivo, texto: limpio }; });
}

export async function votar(sala: string, yo: AtletaId, tipo: TipoPropuesta, propuesta: string, primeraVez: boolean) {
  const b = writeBatch(db);
  b.set(en(sala, 'votos', `${yo}_${tipo}`), { atleta: yo, tipo, propuesta });
  if (primeraVez) b.set(en(sala, 'participacion', `${yo}_vota_${tipo}`), { atleta: yo, accion: 'vota', tipo });
  try {
    await confirmar(b.commit());
  } catch {
    throw new Aviso(di('Voto nulo: no puedes votar tu propia propuesta.', 'Boto baliogabea: ezin diozu zeure proposamenari botoa eman.'));
  }
  guardarMisVotos(sala, yo, (v) => { v.vote[tipo] = propuesta; });
}

async function recuento(sala: string, tipo: TipoPropuesta): Promise<Veredicto | null> {
  const todo = async (n: string) => (await getDocs(collection(db, 'salas', sala, n))).docs;
  const [propuestas, autorias, votos] = await Promise.all([todo('propuestas'), todo('autorias'), todo('votos')]);
  const lista = propuestas.filter((p) => p.data().tipo === tipo).map((p) => ({
    texto: p.data().texto as string,
    autor: (autorias.find((a) => a.id === p.id)?.data().atleta as AtletaId | undefined) ?? null,
    votos: votos.filter((v) => v.data().propuesta === p.id).length,
  }));
  if (!lista.length) return null;
  const max = Math.max(...lista.map((p) => p.votos));
  const empatadas = lista.filter((p) => p.votos === max);
  const ganadora = empatadas[crypto.getRandomValues(new Uint32Array(1))[0] % empatadas.length];
  return { ...ganadora, sorteo: empatadas.length > 1 ? empatadas.map((p) => p.texto) : [] };
}

export async function lanzarCeremonia(sala: string, general: General) {
  const [premio, castigo] = await Promise.all([recuento(sala, 'premio'), recuento(sala, 'castigo')]);
  const estado: Ceremonia = {
    paso: 0, premio, castigo,
    podio: general.filas.slice(0, 3).map((f) => f.atleta),
    puestos: general.filas.map(({ atleta, puesto, puntos }) => ({ atleta, puesto, puntos })),
  };
  const b = writeBatch(db);
  b.set(en(sala, 'ceremonia', 'estado'), estado);
  b.update(en(sala), { fase: 'ceremonia' });
  return confirmar(b.commit());
}
export const irAlPaso = (sala: string, paso: number) => confirmar(updateDoc(en(sala, 'ceremonia', 'estado'), { paso }));
export const terminarCeremonia = (sala: string) => confirmar(updateDoc(en(sala), { fase: 'fin' }));
export async function reabrirOlimpiadas(sala: string) {
  const b = writeBatch(db);
  b.delete(en(sala, 'ceremonia', 'estado'));
  b.update(en(sala), { fase: 'votacion' });
  return confirmar(b.commit());
}

/** Borra resultados y votos. Con 'todo', también atletas y pruebas: como recién estrenada. */
export async function reiniciar(sala: string, d: Datos, que: 'resultados' | 'todo') {
  const b = writeBatch(db);
  for (const n of ['resultados', 'propuestas', 'autorias', 'participacion', 'votos', 'ceremonia']) {
    (await getDocs(collection(db, 'salas', sala, n))).docs.forEach((x) => b.delete(x.ref));
  }
  for (const p of d.pruebas) {
    if (que === 'todo' || p.desempate) b.delete(en(sala, 'pruebas', p.id));
    else b.update(en(sala, 'pruebas', p.id), { cerradaEn: null });
  }
  if (que === 'todo') {
    INICIALES.forEach((p, i) => b.set(refPruebaNueva(sala), nuevaPrueba(p, i)));
    for (const a of IDS) { b.delete(en(sala, 'atletas', a)); b.delete(en(sala, 'fotos', a)); }
  }
  b.update(en(sala), { fase: 'juego', cierre: null, ...(que === 'todo' ? { configurada: false } : {}) });
  return confirmar(b.commit());
}
