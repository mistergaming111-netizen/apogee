import { useSyncExternalStore } from 'react';
import type { Fiche } from './conduite';
import { L } from './i18n';
import { read, write } from './storage';
import { BANDES, ANTENNES, COUPES, lisTenue, LUEURS, LUMIERES, RUBANS, SACS, TOILES, VISIERES, type Nuance, type Tenue } from './tenues';
export * from './tenues';

/** Les réglages du joueur au sol. Rien ici ne connaît la 3D : l'interface écrit, les vues écoutent. */
/** « origine » garde les couleurs du vrai engin. */
export const CAISSES: Nuance[] = [
  { id: 'origine', nom: L('Couleurs d’origine', 'Original colours'), c: '' }, { id: 'blanc', nom: L('Blanc thermique', 'Thermal white'), c: '#e4e5e3', m: 0 }, { id: 'or', nom: L('Or Kapton', 'Kapton gold'), c: '#d9a441', m: 1 }, { id: 'orange', nom: L('Orange sécurité', 'Safety orange'), c: '#cf5a1c', m: 0 },
  { id: 'titane', nom: L('Gris titane', 'Titanium grey'), c: '#7b8189', m: 3 }, { id: 'carbone', nom: L('Noir carbone', 'Carbon black'), c: '#25272b', m: 0 }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#6a4fbd', m: 0 },
];
/** Cinq crans par réglage. Le deuxième est celui du vrai engin. */
export const CRANS = [L('Prudent', 'Gentle'), L('D’origine', 'Original'), L('Relevé', 'Raised'), L('Sportif', 'Sporty'), L('Extrême', 'Extreme')];
export const FORCE = { vitesse: [0.75, 1, 1.4, 1.9, 2.5], prise: [0.85, 1, 1.2, 1.4, 1.65], portee: [0.65, 1, 1.6, 2.4, 3.4], /** Secondes de poussée. */ boost: [2, 3, 4.5, 6, 8] };
export type Cran = keyof typeof FORCE;
export interface ReglageEngin extends Record<Cran, number> { caisse: string; chassis: string; phares: string }
export interface Reglages { engin: ReglageEngin; tenue: Tenue; /** Touche pour monter et descendre. */ touche: 'e' | 'f' }
export const ENGIN0: ReglageEngin = { caisse: 'origine', chassis: 'origine', phares: 'blanc', vitesse: 1, prise: 1, portee: 1, boost: 1 };
export const nuance = (l: Nuance[], id: string) => l.find((n) => n.id === id) ?? l[0];

const CLE = 'atelier';
/** Relit ce qui est gardé, en refusant ce qui n'existe pas ou plus. */
function relit(): Reglages {
  const v = read<Partial<Reglages>>(CLE, {}); const e = (v.engin ?? {}) as Partial<ReglageEngin>; const dans = (l: Nuance[], id: unknown, d: string) => (l.some((n) => n.id === id) ? (id as string) : d); const cran = (k: Cran) => (Number.isInteger(e[k]) && e[k]! >= 0 && e[k]! < 5 ? e[k]! : ENGIN0[k]);
  return { engin: { caisse: dans(CAISSES, e.caisse, ENGIN0.caisse), chassis: dans(CAISSES, e.chassis, ENGIN0.chassis), phares: dans(LUEURS, e.phares, ENGIN0.phares), vitesse: cran('vitesse'), prise: cran('prise'), portee: cran('portee'), boost: cran('boost') }, tenue: lisTenue(v.tenue), touche: v.touche === 'f' ? 'f' : 'e' };
}
let etat = relit(); const oreilles = new Set<() => void>();
export const atelier = () => etat;
export function regle(v: Partial<Reglages>) { etat = { ...etat, ...v }; try { write(CLE, etat); } catch { /* mémoire pleine ou refusée : le réglage vaut pour cette visite */ } oreilles.forEach((f) => f()); }
export const regleEngin = (v: Partial<ReglageEngin>) => regle({ engin: { ...etat.engin, ...v } });
export const regleTenue = (v: Partial<Tenue>) => regle({ tenue: { ...etat.tenue, ...v } });
/** Une tenue tirée au sort. */
export function hasard() { const un = <K extends string>(l: { id: K }[]) => l[Math.floor(Math.random() * l.length)].id; const pile = (p: number) => Math.random() < p; regleTenue({ coupe: un(COUPES), toile: un(TOILES), second: un(TOILES), visiere: un(VISIERES), led: un(LUEURS), bande: un(BANDES), ruban: un(RUBANS), lumiere: un(LUMIERES), dos: un(SACS), antenne: un(ANTENNES), jetpack: pile(0.4), lampes: pile(0.6), balise: pile(0.5) }); }
/** La couleur des diodes du scaphandre, une fois résolue. */
export const diode = () => (etat.tenue.led === 'phares' ? nuance(LUEURS, etat.engin.phares).c : nuance(LUEURS, etat.tenue.led).c);
export const ecoute = (f: () => void) => { oreilles.add(f); return () => { oreilles.delete(f); }; };
export const useAtelier = () => useSyncExternalStore(ecoute, atelier);
/** La fiche de l'engin, une fois les réglages appliqués. */
export function accorde(f: Fiche, r: ReglageEngin = etat.engin): Fiche { const v = FORCE.vitesse[r.vitesse]; const p = FORCE.prise[r.prise]; return { ...f, puissance: f.puissance * v, max: f.max && f.max * v, mu: f.mu * p, souple: 1.25 * (0.9 + 0.1 * p) }; }
