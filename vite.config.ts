import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const BASE = '/olimpiadas-basapaga/';

/**
 * Arranque rápido: pone el emblema en la propia página para que se vea antes de que llegue el código,
 * va pidiendo Firestore mientras tanto y escribe el service worker con la lista de archivos de esta versión.
 */
function arranque(): Plugin {
  const deModulo = (bundle: object, final: string) =>
    Object.values(bundle as Record<string, { type: string; fileName: string; imports: string[]; moduleIds: string[] }>)
      .find((c) => c.type === 'chunk' && c.moduleIds.some((m) => m.replaceAll('\\', '/').endsWith(final)));
  const conLoQueImporta = (bundle: object, f: string, vistos = new Set<string>()) => {
    if (vistos.has(f)) return vistos;
    vistos.add(f);
    (bundle as Record<string, { imports?: string[] }>)[f]?.imports?.forEach((x) => conLoQueImporta(bundle, x, vistos));
    return vistos;
  };
  return {
    name: 'arranque',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle, path }) {
        const escucha = bundle && deModulo(bundle, 'src/datos/escucha.ts');
        if (!escucha) throw new Error('No encuentro el trozo de Firestore');
        const emblema = readFileSync('public/icono.svg', 'utf8').replace('<svg ', '<svg width="120" height="120" ').replace(/\d+\.\d{3,}/g, (n) => Number(n).toFixed(2));
        return {
          html: path.includes('tv') ? html : html.replace('<div id="raiz"></div>', `<div id="raiz"><div class="app"><div class="centro" aria-hidden="true"><div>${emblema}</div></div></div></div>`),
          tags: [...conLoQueImporta(bundle, escucha.fileName)].filter((f) => !html.includes(f))
            .map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: BASE + f }, injectTo: 'head' as const })),
        };
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        // El acceso con Google solo lo usa la organización: que no lo descargue toda la familia.
        const google = Object.values(bundle).find((c) => c.type === 'chunk' && c.moduleIds.some((m) => /[\\/]@firebase[\\/]auth[\\/]/.test(m)))?.fileName;
        const piezas = Object.keys(bundle).filter((f) => f !== google && /\.(js|css)$/.test(f)).sort();
        const paginas = ['index.html', 'tv/index.html'].map((f) => {
          const p = bundle[f];
          if (p?.type !== 'asset') throw new Error(`Falta ${f}`);
          return String(p.source);
        });
        const plantilla = readFileSync('src/sw.js', 'utf8');
        const version = createHash('sha256').update([plantilla, ...piezas, ...paginas].join('\n')).digest('hex').slice(0, 10);
        const lista = ['', 'tv/', 'icono.svg', ...piezas];
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: plantilla.replace('__VERSION__', version).replace('__PIEZAS__', JSON.stringify(lista)) });
      },
    },
  };
}

export default defineConfig({
  // Nombre del repositorio en GitHub Pages. Si lo renombras, cámbialo aquí.
  base: BASE,
  plugins: [react(), arranque()],
  server: { host: '127.0.0.1', port: 5199, strictPort: true, watch: { ignored: ['**/capturas/**', '**/dist-*/**', '**/*.log'] } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { movil: 'index.html', tele: 'tv/index.html' } },
  },
});
