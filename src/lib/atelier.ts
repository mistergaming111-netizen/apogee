import { useSyncExternalStore } from 'react';
import type { Fiche } from './conduite';
import { L } from './i18n';
import { read, write } from './storage';

/** Les réglages du joueur au sol. Rien ici ne connaît la 3D : l'interface écrit, les vues écoutent. */
export interface Nuance { id: string; nom: string; c: string; /** Matière du rendu : 0 peinture, 1 feuille métallisée, 3 métal. Sans elle, la pièce garde la sienne. */ m?: number }
/** « origine » garde les couleurs du vrai engin. */
export const CAISSES: Nuance[] = [
  { id: 'origine', nom: L('Couleurs d’origine', 'Original colours'), c: '' }, { id: 'blanc', nom: L('Blanc thermique', 'Thermal white'), c: '#e4e5e3', m: 0 }, { id: 'or', nom: L('Or Kapton', 'Kapton gold'), c: '#d9a441', m: 1 }, { id: 'orange', nom: L('Orange sécurité', 'Safety orange'), c: '#cf5a1c', m: 0 },
  { id: 'titane', nom: L('Gris titane', 'Titanium grey'), c: '#7b8189', m: 3 }, { id: 'carbone', nom: L('Noir carbone', 'Carbon black'), c: '#25272b', m: 0 }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#6a4fbd', m: 0 },
];
export const LUEURS: Nuance[] = [
  { id: 'blanc', nom: L('Blanc froid', 'Cool white'), c: '#f2f6ff' }, { id: 'chaud', nom: L('Blanc chaud', 'Warm white'), c: '#ffdcaa' }, { id: 'ambre', nom: L('Ambre', 'Amber'), c: '#ffb24d' }, { id: 'bleu', nom: L('Bleu', 'Blue'), c: '#86b7ff' }, { id: 'vert', nom: L('Vert', 'Green'), c: '#8dffb4' }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#b894ff' },
];
/** Cinq crans par réglage. Le deuxième est celui du vrai engin. */
export const CRANS = [L('Prudent', 'Gentle'), L('D’origine', 'Original'), L('Relevé', 'Raised'), L('Sportif', 'Sporty'), L('Extrême', 'Extreme')];
export const FORCE = { vitesse: [0.75, 1, 1.4, 1.9, 2.5], prise: [0.85, 1, 1.2, 1.4, 1.65], portee: [0.65, 1, 1.6, 2.4, 3.4], /** Secondes de poussée. */ boost: [2, 3, 4.5, 6, 8] };
export type Cran = keyof typeof FORCE;
export interface ReglageEngin extends Record<Cran, number> { caisse: string; chassis: string; phares: string }
export const TOILES: Nuance[] = [
  { id: 'blanc', nom: L('Blanc Apollo', 'Apollo white'), c: '' }, { id: 'orange', nom: L('Orange EVA', 'EVA orange'), c: '#cc5a20' }, { id: 'carbone', nom: L('Noir carbone', 'Carbon black'), c: '#2b2d31' }, { id: 'titane', nom: L('Titane sombre', 'Dark titanium'), c: '#626871' }, { id: 'bleu', nom: L('Bleu mission', 'Mission blue'), c: '#2d4c8a' }, { id: 'violet', nom: L('Violet', 'Violet'), c: '#664bb0' },
];
export const VISIERES: Nuance[] = [
  { id: 'or', nom: L('Or réfléchissant', 'Reflective gold'), c: '#f0bb45' }, { id: 'argent', nom: L('Argent miroir', 'Mirror silver'), c: '#d4d8de' }, { id: 'irise', nom: L('Bleu irisé', 'Iridescent blue'), c: '#4f86f0' }, { id: 'sombre', nom: L('Teintée sombre', 'Dark tint'), c: '#2b2f38' }, { id: 'clair', nom: L('Transparente', 'Clear'), c: '#b4c6d4' },
];
/** La diode du scaphandre peut suivre la couleur des phares. */
export const DIODES: Nuance[] = [...LUEURS, { id: 'phares', nom: L('Comme les phares', 'Same as the headlights'), c: '' }];
export const MODULES = { plss: L('Sac de survie PLSS', 'PLSS backpack'), antenne: L('Antenne longue portée', 'Long-range antenna'), jetpack: L('Propulseur EVA', 'EVA thruster'), bandeau: L('Bandeaux lumineux', 'Light bands'), lumieres: L('Lampes et balise', 'Lamps and beacon') };
export type Module = keyof typeof MODULES;
export interface Tenue extends Record<Module, boolean> { toile: string; second: string; visiere: string; led: string }
export const TENUE0: Tenue = { toile: 'blanc', second: 'blanc', visiere: 'or', led: 'phares', plss: true, antenne: false, jetpack: false, bandeau: false, lumieres: false };
export interface Reglages { engin: ReglageEngin; tenue: Tenue; /** Touche pour monter et descendre. */ touche: 'e' | 'f' }
export const ENGIN0: ReglageEngin = { caisse: 'origine', chassis: 'origine', phares: 'blanc', vitesse: 1, prise: 1, portee: 1, boost: 1 };
export const nuance = (l: Nuance[], id: string) => l.find((n) => n.id === id) ?? l[0];

const CLE = 'atelier';
/** Relit ce qui est gardé, en refusant ce qui n'existe pas ou plus. */
function relit(): Reglages {
  const v = read<Partial<Reglages>>(CLE, {}); const e = (v.engin ?? {}) as Partial<ReglageEngin>; const t = (v.tenue ?? {}) as Partial<Tenue>; const mod = (k: Module) => (typeof t[k] === 'boolean' ? t[k]! : TENUE0[k]); const dans = (l: Nuance[], id: unknown, d: string) => (l.some((n) => n.id === id) ? (id as string) : d); const cran = (k: Cran) => (Number.isInteger(e[k]) && e[k]! >= 0 && e[k]! < 5 ? e[k]! : ENGIN0[k]);
  return { engin: { caisse: dans(CAISSES, e.caisse, ENGIN0.caisse), chassis: dans(CAISSES, e.chassis, ENGIN0.chassis), phares: dans(LUEURS, e.phares, ENGIN0.phares), vitesse: cran('vitesse'), prise: cran('prise'), portee: cran('portee'), boost: cran('boost') }, tenue: { toile: dans(TOILES, t.toile, TENUE0.toile), second: dans(TOILES, t.second, TENUE0.second), visiere: dans(VISIERES, t.visiere, TENUE0.visiere), led: dans(DIODES, t.led, TENUE0.led), plss: mod('plss'), antenne: mod('antenne'), jetpack: mod('jetpack'), bandeau: mod('bandeau'), lumieres: mod('lumieres') }, touche: v.touche === 'f' ? 'f' : 'e' };
}
let etat = relit(); const oreilles = new Set<() => void>();
export const atelier = () => etat;
export function regle(v: Partial<Reglages>) { etat = { ...etat, ...v }; try { write(CLE, etat); } catch { /* mémoire pleine ou refusée : le réglage vaut pour cette visite */ } oreilles.forEach((f) => f()); }
export const regleEngin = (v: Partial<ReglageEngin>) => regle({ engin: { ...etat.engin, ...v } });
export const regleTenue = (v: Partial<Tenue>) => regle({ tenue: { ...etat.tenue, ...v } });
/** Une tenue tirée au sort. */
export function hasard() { const un = (l: Nuance[]) => l[Math.floor(Math.random() * l.length)].id; const pile = (p: number) => Math.random() < p; regleTenue({ toile: un(TOILES), second: un(TOILES), visiere: un(VISIERES), led: un(LUEURS), plss: pile(0.7), antenne: pile(0.5), jetpack: pile(0.5), bandeau: pile(0.6), lumieres: pile(0.6) }); }
/** La couleur des diodes du scaphandre, une fois résolue. */
export const diode = () => (etat.tenue.led === 'phares' ? nuance(LUEURS, etat.engin.phares).c : nuance(LUEURS, etat.tenue.led).c);
export const ecoute = (f: () => void) => { oreilles.add(f); return () => { oreilles.delete(f); }; };
export const useAtelier = () => useSyncExternalStore(ecoute, atelier);
/** La fiche de l'engin, une fois les réglages appliqués. */
export function accorde(f: Fiche, r: ReglageEngin = etat.engin): Fiche { const v = FORCE.vitesse[r.vitesse]; const p = FORCE.prise[r.prise]; return { ...f, puissance: f.puissance * v, max: f.max && f.max * v, mu: f.mu * p, souple: 1.25 * (0.9 + 0.1 * p) }; }
