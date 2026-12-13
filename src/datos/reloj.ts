import { useLayoutEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';

/** En el simulador se puede viajar en el tiempo: localStorage['basapaga:hora'] = '2027-01-04T12:00:00+01:00' */
function calcularSalto() {
  if (import.meta.env.MODE !== 'simulador') return 0;
  const h = localStorage.getItem('basapaga:hora');
  return h ? Date.parse(h) - Date.now() : 0;
}
const salto = calcularSalto();
export const ahora = () => Date.now() + salto;

/**
 * Un dato que depende de la hora. Solo se repinta cuando el dato cambia, no a cada segundo.
 * Al volver a una pestaña que estaba escondida se pone en hora antes de que se vea.
 */
export function useReloj<T extends string | number | boolean>(dato: (t: number) => T, cadaMs = 1000) {
  const [v, setV] = useState(() => dato(ahora()));
  const ultimo = useRef(dato);
  ultimo.current = dato;
  useLayoutEffect(() => {
    const poner = () => setV(() => ultimo.current(ahora()));
    poner();
    const id = setInterval(poner, cadaMs);
    return () => clearInterval(id);
  }, [cadaMs]);
  return v;
}
export const useAhora = (cadaMs = 1000) => useReloj((t) => t, cadaMs);

const limite = Date.parse(CONFIG.fechaLimite);
const aviso = Date.parse(CONFIG.avisoDesde);
export function plazo(t: number) {
  const resto = Math.max(0, limite - t);
  return {
    terminado: t >= limite,
    avisar: t >= aviso,
    dias: Math.floor(resto / 864e5),
    horas: Math.floor(resto / 36e5) % 24,
    minutos: Math.floor(resto / 6e4) % 60,
    segundos: Math.floor(resto / 1000) % 60,
  };
}
