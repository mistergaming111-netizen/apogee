import { read, write } from './storage';

/** Qualité de l'image et lisibilité : deux réglages gardés en mémoire, lus par les moteurs 3D et par la feuille de style. */
export type Qualite = 'leger' | 'equilibre' | 'beau';
let q: Qualite = ((v) => (v === 'leger' || v === 'beau' ? v : 'equilibre'))(read<string>('qualite', 'equilibre'));
const suivis = new Set<() => void>();
export const qualite = () => q;
/** Prévenu quand la qualité change, pour régler la finesse sans attendre le prochain lieu. */
export const surQualite = (fn: () => void) => (suivis.add(fn), () => void suivis.delete(fn));
export function setQualite(v: Qualite) { q = v; write('qualite', v); suivis.forEach((f) => f()); }
/** Finesse la plus haute, en points par pixel de l'écran. `max` : la limite habituelle de ce moteur. */
export function finesse(max: number) { const d = window.devicePixelRatio || 1; return q === 'leger' ? Math.min(d, 1) * 0.8 : q === 'beau' ? Math.min(2, Math.max(d, 1.25)) : Math.min(d, max); }
/** Finesse sous laquelle le régulateur ne descend pas. `bas` : la limite habituelle. */
export const plancher = (bas: number) => (q === 'leger' ? Math.min(bas, 0.55) : q === 'beau' ? Math.max(bas, 1) : bas);
/** Scènes allégées : moins de pierres, de sommets et de pas de calcul. Sur téléphone, sur petit écran, ou à la demande. */
export const allege = () => q === 'leger' || window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 640;

export const lisible = () => read('lisible', false);
/** Textes plus grands, contraste renforcé, et bleu / orange à la place du vert / rouge. */
export function appliqueLisible() { document.documentElement.classList.toggle('ap-lisible', lisible()); }
