import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Nombre del repositorio en GitHub Pages. Si lo renombras, cámbialo aquí.
  base: '/olimpiadas-basapaga/',
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5199, strictPort: true, watch: { ignored: ['**/capturas/**', '**/*.log'] } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { movil: 'index.html', tele: 'tv/index.html' } },
  },
});
