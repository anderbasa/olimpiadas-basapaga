import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';
import { firebaseConfig } from '../firebase.config';

export const SIMULADOR = import.meta.env.MODE === 'simulador';
export const configurado = SIMULADOR || !!firebaseConfig.projectId;

export const app = initializeApp(
  SIMULADOR
    ? { apiKey: 'demo', authDomain: 'localhost', projectId: 'demo-basapaga', appId: 'demo' }
    : configurado ? firebaseConfig : { projectId: 'sin-configurar', apiKey: 'x', appId: 'x' },
);

/** Guarda una copia en el dispositivo: abre al instante y aguanta la mala cobertura. */
export const db = initializeFirestore(
  app,
  SIMULADOR ? {} : { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
);
if (SIMULADOR) connectFirestoreEmulator(db, '127.0.0.1', 8180);
