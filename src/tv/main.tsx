import { createRoot } from 'react-dom/client';
import { CONFIG } from '../config';
import { di, rotularPagina } from '../nucleo/idioma';
import { pulsarAlInstante } from '../ui/pulsar';
import { Tv } from './Tv';
import '../estilos.css';
import './tv.css';

pulsarAlInstante();
rotularPagina(`${CONFIG.nombre} ${di('en la tele', 'telebistan')}`);
createRoot(document.getElementById('raiz')!).render(<Tv />);
