import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : le site fonctionne aussi dans un sous-dossier (GitHub Pages).
  base: './',
  plugins: [react()],
  server: { port: 5185, strictPort: true },
  build: { rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/data/') ? 'ciel' : id.includes('node_modules') ? 'vendor' : undefined) } } },
});
