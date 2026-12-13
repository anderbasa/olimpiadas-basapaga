// Prepara las reglas de Firestore con el identificador del admin, listas para pegar en la consola.
//   npm run reglas -- TU_UID
import { readFileSync, writeFileSync } from 'node:fs';

const uid = process.argv[2]?.trim();
if (!uid || !/^[A-Za-z0-9]{20,40}$/.test(uid)) {
  console.error('Falta tu identificador. Uso: npm run reglas -- TU_UID\nSale en la app, al pulsar "Soy de la organización", o en Firebase → Authentication → Usuarios.');
  process.exit(1);
}
const reglas = readFileSync('firestore.rules', 'utf8');
if (reglas.split("'UID_DEL_ADMIN'").length !== 2) throw new Error("No encuentro 'UID_DEL_ADMIN' en firestore.rules");
writeFileSync('reglas-para-pegar.txt', reglas.replace("'UID_DEL_ADMIN'", `'${uid}'`));
console.log('Listo: abre reglas-para-pegar.txt, cópialo entero y pégalo en Firebase → Firestore Database → Reglas → Publicar.');
