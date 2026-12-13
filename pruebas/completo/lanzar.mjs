// Arranca el simulador de Firebase y la web, recorre las olimpiadas enteras y lo apaga todo.
//   npm run test:completo            → en castellano (flujo), perfil y deshacer (cambios) y en euskera
//   npm run test:completo -- euskara → solo uno
import { spawn, spawnSync } from 'node:child_process';

const abiertos = [];
const arrancar = (orden) => abiertos.push(spawn(orden, { shell: true, stdio: 'ignore' }));
const apagar = () => abiertos.forEach((p) => (process.platform === 'win32' ? spawnSync('taskkill', ['/pid', `${p.pid}`, '/t', '/f']) : p.kill()));
const esperar = async (url) => {
  for (let i = 0; i < 90; i++) {
    try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 1000)); }
  }
  throw new Error(`No responde ${url}`);
};

const guiones = process.argv.length > 2 ? process.argv.slice(2) : ['flujo', 'cambios', 'euskara'];
let codigo = 1;
try {
  arrancar('npm run simulador');
  arrancar('npm run dev:simulador');
  await Promise.all(['http://127.0.0.1:8180', 'http://127.0.0.1:9199', 'http://127.0.0.1:5199/olimpiadas-basapaga/'].map(esperar));
  codigo = 0;
  for (const guion of guiones) codigo ||= await new Promise((r) => spawn('node', [`pruebas/completo/${guion}.mjs`], { stdio: 'inherit' }).on('exit', r));
} finally {
  apagar();
}
process.exit(codigo ?? 1);
