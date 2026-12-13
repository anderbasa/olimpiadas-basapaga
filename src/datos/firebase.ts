import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { firebaseConfig } from '../firebase.config';
import { configurado, SIMULADOR } from './entorno';

// Ojo: este archivo arrastra Firestore entero. Las pantallas no lo importan; se carga aparte, por detrás.

export const app = initializeApp(
  SIMULADOR
    ? { apiKey: 'demo', authDomain: 'localhost', projectId: 'demo-basapaga', appId: 'demo' }
    : configurado ? firebaseConfig : { projectId: 'sin-configurar', apiKey: 'x', appId: 'x' },
);

/** Guarda una copia en el dispositivo: abre al instante y aguanta la mala cobertura. */
export const db = initializeFirestore(
  app,
  SIMULADOR && !import.meta.env.VITE_PERSISTE ? {} : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
);
if (SIMULADOR) connectFirestoreEmulator(db, '127.0.0.1', 8180);
