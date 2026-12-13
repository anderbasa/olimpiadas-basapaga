import { createRoot } from 'react-dom/client';
import { App } from './App';
import { CONFIG } from './config';
import { mantenerAlDia } from './datos/version';
import { rotularPagina } from './nucleo/idioma';
import { pulsarAlInstante } from './ui/pulsar';
import './estilos.css';

// En iPhone, "Añadir a pantalla de inicio" guarda la dirección actual, con su código secreto, siempre que
// no haya manifiesto que diga otra cosa. En el resto de móviles el manifiesto es lo que permite instalar.
if (!('standalone' in navigator)) {
  const m = document.createElement('link');
  m.rel = 'manifest';
  m.href = `${import.meta.env.BASE_URL}manifest.webmanifest`;
  document.head.append(m);
}

// Altura que ocupa el teclado, para que las hojas no queden tapadas al escribir.
const vv = window.visualViewport;
vv?.addEventListener('resize', () => {
  document.documentElement.style.setProperty('--teclado', `${Math.max(0, innerHeight - vv.height)}px`);
  if (innerHeight - vv.height > 80) setTimeout(() => (document.activeElement as HTMLElement | null)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  window.scrollTo(0, 0);
});

pulsarAlInstante();
mantenerAlDia();

rotularPagina(CONFIG.nombre);
createRoot(document.getElementById('raiz')!).render(<App />);
