import type * as T from 'three';
import type { Perf, Releve } from './perf';

/** `?perf=1`, avant ou après le dièse. */
export const mesure = () => /[?&]perf=1\b/.test(window.location.href);
/** Branche la télémétrie si l'adresse la demande. Sinon, rien n'est chargé. */
export function suivi(r: T.WebGLRenderer, nom: string, plus: Releve, pose: (p: Perf) => boolean) { if (mesure()) void import('./perf').then(({ Perf }) => { const p = new Perf(r, nom, plus); if (!pose(p)) p.dispose(); }); }
