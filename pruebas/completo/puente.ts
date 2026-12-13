// Solo para las pruebas: da acceso directo a la base de datos, saltándose la interfaz,
// para comprobar que quien protege los datos son las reglas y no los botones escondidos.
export * from 'firebase/firestore';
export { db } from '../../src/datos/firebase';
