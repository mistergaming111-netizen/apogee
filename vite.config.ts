import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/**
 * Les données partent avec les pages qui s'en servent. L'accueil lit `socle`, `cours`, `etoiles` et `recits` : ses questions du jour y puisent.
 * `univers`, `almanach` et `jeux` attendent qu'on ouvre une page qui en a besoin.
 */
const LOTS: Record<string, string> = Object.fromEntries(Object.entries({
  socle: ['modes', 'astres', 'photos', 'missions'],
  cours: ['chapitres'],
  univers: ['lieux', 'sites', 'exoplanetes', 'visites'],
  etoiles: ['ciel'],
  almanach: ['eclipses', 'passages', 'villes'],
  recits: ['fous', 'gens', 'louche', 'enquete'],
  jeux: ['mots'],
}).flatMap(([lot, l]) => l.map((f) => [f, `donnees-${lot}`])));
const lot = (id: string) => LOTS[/\/src\/data\/([\w-]+)\./.exec(id)?.[1] ?? ''];

export default defineConfig({
  // Chemins relatifs : le site fonctionne aussi dans un sous-dossier (GitHub Pages).
  base: './',
  // L'adresse publique vient du déploiement ; en local, un chemin relatif suffit.
  plugins: [react(), { name: 'adresse', transformIndexHtml: { order: 'pre', handler: (h) => h.split('%VITE_SITE%').join(loadEnv('', '.', 'VITE_').VITE_SITE ?? './') } }],
  server: { port: 5185, strictPort: true },
  build: { rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/data/') ? lot(id) : id.includes('node_modules/three') ? 'three' : id.includes('node_modules') ? 'vendor' : undefined) } } },
});
