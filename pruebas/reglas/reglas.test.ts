import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest';
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';

let env: RulesTestEnvironment;
const S = 'salas/codigo-secreto';
const prueba = (x = {}) => ({ nombre: 'x', emoji: 'x', descripcion: '', tipo: 'liguilla', marcador: 'goles', orden: 0, exentos: [], comodines: [], cerradaEn: null, desempate: null, ...x });
const duelo = (p: string, m: number[] | null, ganador: string, x = {}) => ({ clase: 'duelo', prueba: p, jugadores: ['a1', 'a2'], marcador: m, ganador, autor: 'a1', creado: serverTimestamp(), editado: null, editadoPor: null, ...x });
const conjunta = (p: string, orden: string[], x = {}) => ({ clase: 'conjunta', prueba: p, orden, puntuacion: null, autor: 'a1', creado: serverTimestamp(), editado: null, editadoPor: null, ...x });

const nadie = () => env.unauthenticatedContext().firestore() as unknown as Firestore;
const admin = () => env.authenticatedContext(process.env.ADMIN ?? 'UID_DEL_ADMIN').firestore() as unknown as Firestore;
const otro = () => env.authenticatedContext('primo-listillo').firestore() as unknown as Firestore;
const fase = (f: string, x = {}) => env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore() as unknown as Firestore, S), { fase: f, cierre: null, configurada: true, ...x }));

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-basapaga', firestore: { rules: readFileSync(process.env.REGLAS ?? 'firestore.rules', 'utf8') } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await fase('juego');
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore() as unknown as Firestore;
    await setDoc(doc(db, S, 'pruebas/fifa'), prueba());
    await setDoc(doc(db, S, 'pruebas/ajedrez'), prueba({ marcador: 'ninguno' }));
    await setDoc(doc(db, S, 'pruebas/poly'), prueba({ tipo: 'conjunta' }));
    await setDoc(doc(db, S, 'pruebas/sin2'), prueba({ exentos: ['a2'] }));
    await setDoc(doc(db, S, 'pruebas/poly3'), prueba({ tipo: 'conjunta', exentos: ['a4'] }));
    await setDoc(doc(db, S, 'pruebas/cerrada'), prueba({ cerradaEn: 5 }));
    await setDoc(doc(db, S, 'pruebas/desempate'), prueba({ desempate: ['a1', 'a2'] }));
    await setDoc(doc(db, S, 'atletas/a1'), { nombre: 'Ana' });
  });
});
afterAll(() => env.cleanup());

describe('configuración', () => {
  it('sin el código no se puede listar nada', async () => {
    await assertFails(getDocs(collection(nadie(), 'salas')));
    await assertFails(getDocs(collectionGroup(nadie(), 'atletas')));
    await assertFails(getDocs(collectionGroup(nadie(), 'fotos')));
    await assertSucceeds(getDoc(doc(nadie(), S)));
    await assertSucceeds(getDocs(collection(nadie(), S, 'atletas')));
  });
  it('solo el admin la cambia', async () => {
    for (const db of [nadie(), otro()]) {
      await assertFails(updateDoc(doc(db, S), { fase: 'fin' }));
      await assertFails(setDoc(doc(db, 'salas/nueva'), { fase: 'juego' }));
      await assertFails(updateDoc(doc(db, S, 'atletas/a1'), { nombre: 'Hackeado' }));
      await assertFails(setDoc(doc(db, S, 'fotos/a1'), { datos: 'x' }));
      await assertFails(updateDoc(doc(db, S, 'pruebas/fifa'), { comodines: ['a1'] }));
      await assertFails(deleteDoc(doc(db, S, 'pruebas/fifa')));
      await assertFails(setDoc(doc(db, S, 'ceremonia/estado'), { paso: 1 }));
      await assertFails(getDoc(doc(db, 'admin/yo')));
    }
    const db = admin();
    await assertSucceeds(getDoc(doc(db, 'admin/yo')));
    await assertSucceeds(updateDoc(doc(db, S), { fase: 'votacion' }));
    await assertSucceeds(updateDoc(doc(db, S, 'pruebas/fifa'), { comodines: ['a1'] }));
    await assertSucceeds(setDoc(doc(db, S, 'ceremonia/estado'), { paso: 1 }));
  });
});

describe('resultados', () => {
  const r = (id: string) => doc(nadie(), S, 'resultados', id);
  it('cualquiera apunta, corrige y borra con la forma correcta', async () => {
    await assertSucceeds(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1')));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [0, 3], 'a2'))); // segunda alta del mismo partido
    await assertSucceeds(updateDoc(r('fifa__a1__a2'), { marcador: [1, 1], ganador: 'tablas', editado: serverTimestamp(), editadoPor: 'a2' }));
    await assertFails(updateDoc(r('fifa__a1__a2'), { autor: 'a3', editado: serverTimestamp(), editadoPor: 'a2' }));
    await assertSucceeds(deleteDoc(r('fifa__a1__a2')));
    await assertSucceeds(setDoc(r('ajedrez__a1__a2'), duelo('ajedrez', null, 'tablas')));
    await assertSucceeds(setDoc(r('poly__conjunta'), conjunta('poly', ['a3', 'a1', 'a4', 'a2'], { puntuacion: { a1: 1500 } })));
    await assertSucceeds(setDoc(r('poly3__conjunta'), conjunta('poly3', ['a3', 'a1', 'a2'])));
    await assertSucceeds(setDoc(r('desempate__a1__a2'), duelo('desempate', [1, 0], 'a1')));
  });
  it('rechaza datos mal formados', async () => {
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a2')));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [-1, 0], 'a2')));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [1.5, 0], 'a1')));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', null, 'a1')));
    await assertFails(setDoc(r('fifa__a1__a3'), duelo('fifa', [3, 0], 'a1')));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1', { colado: true })));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1', { autor: 'intruso' })));
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1', { creado: new Date(0) })));
    await assertFails(setDoc(r('noexiste__a1__a2'), duelo('noexiste', [3, 0], 'a1')));
    await assertFails(setDoc(r('poly__conjunta'), conjunta('poly', ['a3', 'a1', 'a4'])));
    await assertFails(setDoc(r('poly__conjunta'), conjunta('poly', ['a3', 'a1', 'a4', 'a4'])));
    await assertFails(setDoc(r('poly__conjunta'), conjunta('poly', ['a3', 'a1', 'a4', 'a2'], { puntuacion: { a1: 'mil' } })));
  });
  it('un exento no puede jugar', async () => {
    await assertFails(setDoc(r('sin2__a1__a2'), duelo('sin2', [3, 0], 'a1')));
    await assertFails(setDoc(r('poly3__conjunta'), conjunta('poly3', ['a3', 'a1', 'a4'])));
    await assertFails(setDoc(r('poly3__conjunta'), conjunta('poly3', ['a3', 'a1', 'a4', 'a2'])));
  });
  it('se bloquean en pruebas cerradas, tras la fecha límite y en la ceremonia', async () => {
    await assertFails(setDoc(r('cerrada__a1__a2'), duelo('cerrada', [3, 0], 'a1')));
    await assertSucceeds(setDoc(doc(admin(), S, 'resultados/cerrada__a1__a2'), duelo('cerrada', [3, 0], 'a1')));
    await fase('juego', { cierre: 5 });
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1')));
    await assertSucceeds(setDoc(r('desempate__a1__a2'), duelo('desempate', [1, 0], 'a1')));
    await fase('ceremonia');
    await assertFails(setDoc(r('fifa__a1__a2'), duelo('fifa', [3, 0], 'a1')));
    await assertFails(deleteDoc(r('desempate__a1__a2')));
  });
});

describe('premio y castigo', () => {
  const proponer = (db: Firestore, atleta: string, id: string, tipo = 'premio', autor = atleta) => {
    const b = writeBatch(db);
    b.set(doc(db, S, 'propuestas', id), { tipo, texto: 'Desayuno en la cama' });
    b.set(doc(db, S, 'autorias', id), { atleta: autor, tipo });
    b.set(doc(db, S, 'participacion', `${atleta}_propone_${tipo}`), { atleta, accion: 'propone', tipo });
    return b.commit();
  };
  const votar = (db: Firestore, atleta: string, propuesta: string, tipo = 'premio', primera = true) => {
    const b = writeBatch(db);
    b.set(doc(db, S, 'votos', `${atleta}_${tipo}`), { atleta, tipo, propuesta });
    if (primera) b.set(doc(db, S, 'participacion', `${atleta}_vota_${tipo}`), { atleta, accion: 'vota', tipo });
    return b.commit();
  };
  it('una propuesta por persona y tipo, con autor secreto', async () => {
    await assertSucceeds(proponer(nadie(), 'a1', 'p1'));
    await assertFails(proponer(nadie(), 'a1', 'p2'));
    await assertSucceeds(proponer(nadie(), 'a1', 'p3', 'castigo'));
    await assertSucceeds(updateDoc(doc(nadie(), S, 'propuestas/p1'), { texto: 'Mejor un masaje' }));
    await assertFails(updateDoc(doc(nadie(), S, 'propuestas/p1'), { tipo: 'castigo' }));
    await assertFails(setDoc(doc(nadie(), S, 'propuestas/suelta'), { tipo: 'premio', texto: 'Sin autor' }));
    await assertFails(getDoc(doc(nadie(), S, 'autorias/p1')));
    await assertFails(getDocs(collection(nadie(), S, 'autorias')));
    await assertFails(getDocs(collection(nadie(), S, 'propuestas'))); // hasta que se abra la votación
    await fase('votacion');
    await assertSucceeds(getDocs(collection(nadie(), S, 'propuestas')));
    await assertFails(proponer(nadie(), 'a2', 'p9'));
  });
  it('un voto por persona, nunca a lo tuyo, y en secreto', async () => {
    await proponer(nadie(), 'a1', 'p1');
    await proponer(nadie(), 'a2', 'p2');
    await proponer(nadie(), 'a2', 'c2', 'castigo');
    await assertFails(votar(nadie(), 'a1', 'p2')); // aún no está abierta
    await fase('votacion');
    await assertFails(votar(nadie(), 'a1', 'p1'));
    await assertFails(votar(nadie(), 'a1', 'c2'));
    await assertSucceeds(votar(nadie(), 'a1', 'p2'));
    await assertSucceeds(votar(nadie(), 'a3', 'p1'));
    await assertSucceeds(votar(nadie(), 'a3', 'p2', 'premio', false)); // cambia de opinión
    await assertFails(getDoc(doc(nadie(), S, 'votos/a1_premio')));
    await assertFails(getDocs(collection(nadie(), S, 'votos')));
    await assertSucceeds(getDocs(collection(nadie(), S, 'participacion')));
    await assertSucceeds(getDocs(collection(admin(), S, 'votos')));
    await fase('ceremonia');
    await assertFails(votar(nadie(), 'a4', 'p1'));
  });
});
