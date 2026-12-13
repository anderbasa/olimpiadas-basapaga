import { firebaseConfig } from '../firebase.config';

// Aparte de firebase.ts para poder preguntarlo sin descargar Firebase.
export const SIMULADOR = import.meta.env.MODE === 'simulador';
export const configurado = SIMULADOR || !!firebaseConfig.projectId;
