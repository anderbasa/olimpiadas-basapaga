import { firebaseConfig } from '../firebase.config';

// Aparte de firebase.ts para poder preguntarlo sin descargar Firebase.
export const SIMULADOR = import.meta.env.MODE === 'simulador';
/** Abierta desde su icono, sin barra de navegador. */
export const instalada = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const configurado = SIMULADOR || !!firebaseConfig.projectId;
