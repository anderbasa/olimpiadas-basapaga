// Arranca el simulador de Firebase y la web, recorre las olimpiadas enteras y lo apaga todo.
//   npm run test:completo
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

let codigo = 1;
try {
  arrancar('npm run simulador');
  arrancar('npm run dev:simulador');
  await Promise.all(['http://127.0.0.1:8180', 'http://127.0.0.1:9199', 'http://127.0.0.1:5199/olimpiadas-basapaga/'].map(esperar));
  codigo = await new Promise((r) => spawn('node', ['pruebas/completo/flujo.mjs'], { stdio: 'inherit' }).on('exit', r));
} finally {
  apagar();
}
process.exit(codigo ?? 1);
