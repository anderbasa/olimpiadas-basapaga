import { createRoot } from 'react-dom/client';
import { Tv } from './Tv';
import '../estilos.css';
import './tv.css';

createRoot(document.getElementById('raiz')!).render(<Tv />);
