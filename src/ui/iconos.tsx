import type { ReactNode, SVGProps } from 'react';

const Icono = ({ children, ...p }: SVGProps<SVGSVGElement> & { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>{children}</svg>
);
type P = { lleno?: boolean };
const f = (lleno?: boolean) => (lleno ? 'currentColor' : 'none');

export const IcoPodio = ({ lleno }: P) => <Icono fill={f(lleno)} strokeWidth={1.8}><path d="M9 20V9.5A1.5 1.5 0 0 1 10.500 8h3A1.5 1.5 0 0 1 15 9.500V20" /><path d="M9 13H5.500A1.500 1.500 0 0 0 4 14.500V20h16v-3.500a1.500 1.500 0 0 0-1.500-1.500H15" /><circle cx="12" cy="4" r="1.3" /></Icono>;
export const IcoPartidos = ({ lleno }: P) => <Icono strokeWidth={1.8}><rect x="3.500" y="5" width="17" height="15.500" rx="3.500" fill={f(lleno)} /><path d="M8 3v3.500M16 3v3.500" /><path d="M8.500 13.500l2.500 2.500 4.500-5" stroke={lleno ? '#fff' : 'currentColor'} /></Icono>;
export const IcoAtletas = ({ lleno }: P) => <Icono fill={f(lleno)} strokeWidth={1.8}><circle cx="9" cy="8" r="3.500" /><path d="M2.800 19.500c.5-3.500 3-5.500 6.200-5.500s5.700 2 6.200 5.500z" /><path d="M15.500 4.900a3.300 3.300 0 0 1 0 6.200M18 14.600c1.900.8 3 2.500 3.300 4.900" fill="none" /></Icono>;
export const IcoDatos = ({ lleno }: P) => <Icono fill={f(lleno)} strokeWidth={1.8}><rect x="3.500" y="12" width="4" height="8" rx="1.300" /><rect x="10" y="4" width="4" height="16" rx="1.300" /><rect x="16.500" y="8.500" width="4" height="11.500" rx="1.300" /></Icono>;
export const IcoMas = ({ lleno }: P) => <Icono fill={f(lleno)} strokeWidth={1.8}><rect x="4" y="4" width="6.500" height="6.500" rx="2" /><rect x="13.500" y="4" width="6.500" height="6.500" rx="2" /><rect x="4" y="13.500" width="6.500" height="6.500" rx="2" /><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="3.250" /></Icono>;

export const IcoAtras = () => <Icono strokeWidth={2.4}><path d="M15 4.500 7.500 12l7.500 7.500" /></Icono>;
export const IcoSeguir = () => <Icono strokeWidth={2.6}><path d="M9 5l7 7-7 7" /></Icono>;
export const IcoCerrar = () => <Icono strokeWidth={2.6}><path d="M6 6l12 12M18 6 6 18" /></Icono>;
export const IcoSuma = () => <Icono strokeWidth={2.6}><path d="M12 5v14M5 12h14" /></Icono>;
export const IcoResta = () => <Icono strokeWidth={2.6}><path d="M5 12h14" /></Icono>;
export const IcoOk = () => <Icono strokeWidth={3}><path d="M5 12.500l4.500 4.500L19 7.500" /></Icono>;
export const IcoSube = () => <Icono strokeWidth={3} width="13" height="13"><path d="M12 19V6M6 11.500 12 5.500l6 6" /></Icono>;
export const IcoBaja = () => <Icono strokeWidth={3} width="13" height="13"><path d="M12 5v13M6 12.500l6 6 6-6" /></Icono>;
export const IcoCamara = () => <Icono strokeWidth={1.9}><path d="M4 8.500h3l1.500-2.500h7L17 8.500h3a1 1 0 0 1 1 1V18a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18V9.500a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.500" r="3.300" /></Icono>;
export const IcoSonido = () => <Icono><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></Icono>;
export const IcoSilencio = () => <Icono><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path d="M16 9.500l5 5M21 9.500l-5 5" /></Icono>;
export const IcoCandado = () => <Icono strokeWidth={2.2}><rect x="5" y="11" width="14" height="9" rx="2.500" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Icono>;
export const IcoLapiz = () => <Icono strokeWidth={2.1}><path d="M4 20l1-4.500L16.500 4 20 7.500 8.500 19z" /></Icono>;
export const IcoDeshacer = () => <Icono strokeWidth={2.2}><path d="M8.500 5 4 9.500 8.500 14" /><path d="M4.500 9.500H14a5.250 5.250 0 0 1 0 10.500H9" /></Icono>;
export const IcoPapelera = () => <Icono strokeWidth={2}><path d="M4.500 7h15M9.500 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.500 7l.8 11.600A1.500 1.500 0 0 0 8.800 20h6.400a1.500 1.500 0 0 0 1.500-1.400L17.500 7" /></Icono>;
export const IcoPantalla = () => <Icono strokeWidth={2}><path d="M4 9V5.500A1.500 1.500 0 0 1 5.500 4H9M15 4h3.500A1.500 1.500 0 0 1 20 5.500V9M20 15v3.500a1.500 1.500 0 0 1-1.500 1.500H15M9 20H5.500A1.500 1.500 0 0 1 4 18.500V15" /></Icono>;
