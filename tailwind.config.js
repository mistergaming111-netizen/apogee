/** Couleurs pilotées par des variables CSS : chaque affiche de la boutique les redéfinit. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fond: v('fond'), soleil: v('soleil'), canard: v('canard'), rose: v('rose'),
        encre: { DEFAULT: v('encre'), 2: v('encre-2'), 3: v('encre-3') },
        papier: { DEFAULT: v('papier'), 2: v('papier-2') },
        nuit: { DEFAULT: v('nuit'), 2: v('nuit-2') },
        ok: '#1c7c54', ko: '#b3261e',
      },
      fontFamily: { sans: ['Jost', 'Futura', 'Century Gothic', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
