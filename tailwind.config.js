/** Couleurs pilotées par des variables CSS : chaque lumière de la boutique les redéfinit. */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fond: v('fond'), soleil: v('soleil'), canard: v('canard'), rose: v('rose'),
        encre: { DEFAULT: v('encre'), 2: v('encre-2'), 3: v('encre-3') },
        papier: v('papier'), tole: { DEFAULT: v('tole'), 2: v('tole-2') },
        nuit: { DEFAULT: v('nuit'), 2: v('nuit-2') },
        ok: '#1f7a63', ko: '#b8352f',
      },
      textColor: { ok: '#5fd0a8', ko: '#ff7a70' },
      fontFamily: { sans: ['Archivo', 'Helvetica Neue', 'Arial', 'system-ui', 'sans-serif'] },
      fontWeight: { semibold: '560', bold: '640', extrabold: '680', black: '720' },
      borderRadius: { lg: '5px', xl: '5px', '2xl': '6px', '3xl': '8px' },
    },
  },
  plugins: [],
};
