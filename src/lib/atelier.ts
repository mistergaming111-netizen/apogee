import { useSyncExternalStore } from 'react';
import { CAISSES, DEPART, dispo, ENGIN0, ENGINS, KITS, type Modele, type Monde, type Niveau, type ReglageEngin } from './engins';
import { read, write } from './storage';
import { lisTenue, LUEURS, type Nuance, type Tenue } from './tenues';
export * from './engins';
export * from './tenues';

/** Les réglages du joueur au sol. Rien ici ne connaît la 3D : l'interface écrit, les vues écoutent. */
export interface Reglages { /** L'engin choisi sur chaque monde. */ garage: Record<Monde, Modele>; /** Chaque engin garde ses propres réglages. */ engins: Record<Modele, ReglageEngin>; tenue: Tenue; /** Touche pour monter et descendre. */ touche: 'e' | 'f' }
export const nuance = (l: Nuance[], id: string) => l.find((n) => n.id === id) ?? l[0];

const CLE = 'atelier';
type Vieux = { [k in 'caisse' | 'chassis' | 'phares']?: string } & { [k in 'vitesse' | 'prise' | 'portee' | 'boost']?: number };
/** Les anciens réglages allaient de 0 à 4 : ils deviennent trois niveaux. */
const cran = (v: unknown): Niveau => (typeof v !== 'number' || v < 2 ? 1 : v < 4 ? 2 : 3);
const niveau = (v: unknown): Niveau => (v === 2 || v === 3 ? v : 1);
/** Relit ce qui est gardé, en refusant ce qui n'existe pas ou plus. Une sauvegarde d'avant le garage règle la jeep et Curiosity, les deux seuls engins d'alors. */
export function lisReglages(brut: unknown): Reglages {
  const v = (brut ?? {}) as { garage?: Partial<Record<Monde, Modele>>; engins?: Partial<Record<Modele, Partial<ReglageEngin>>>; engin?: Vieux; tenue?: unknown; touche?: unknown };
  const dans = <K extends string>(l: { id: K }[], id: unknown, d: K): K => (l.some((n) => n.id === id) ? (id as K) : d); const vieux = v.engin;
  const un = (m: Modele): ReglageEngin => {
    const e = v.engins?.[m]; const o = !e && vieux && (m === 'lrv' || m === 'curiosity') ? vieux : null; const c = o ?? e ?? {};
    return { caisse: dans(CAISSES, c.caisse, ENGIN0.caisse), chassis: dans(CAISSES, c.chassis, ENGIN0.chassis), phares: dans(LUEURS, c.phares, ENGIN0.phares), kit: dans(KITS, e?.kit, ENGIN0.kit), moteur: o ? cran(o.vitesse) : niveau(e?.moteur), boost: o ? cran(o.boost) : niveau(e?.boost), pneus: o ? cran(o.prise) : niveau(e?.pneus), lampes: o ? cran(o.portee) : niveau(e?.lampes) };
  };
  const place = (m: Monde): Modele => dans(dispo(m), v.garage?.[m], DEPART[m]);
  return { garage: { lune: place('lune'), mars: place('mars') }, engins: Object.fromEntries([...ENGINS.map((e) => e.id), 'curiosity' as const].map((m) => [m, un(m)])) as Record<Modele, ReglageEngin>, tenue: lisTenue(v.tenue), touche: v.touche === 'f' ? 'f' : 'e' };
}
let etat = lisReglages(read<unknown>(CLE, {})); /** L'état avec l'article à l'essai par-dessus. C'est lui que la 3D montre ; lui seul n'est jamais enregistré. */ let vu = etat; const oreilles = new Set<() => void>(); const dis = () => oreilles.forEach((f) => f());
/** Ce qui s'affiche, essai compris. */
export const atelier = () => vu;
/** Ce qui est enregistré. */
export const reel = () => etat;
export function regle(v: Partial<Reglages>) { etat = vu = { ...etat, ...v }; try { write(CLE, etat); } catch { /* mémoire pleine ou refusée : le réglage vaut pour cette visite */ } dis(); }
/** Ce que la caméra cadre pendant qu'on règle : l'engin de face ou de dos, la personne de face ou de dos, ou rien de spécial. */
export type Vue = '' | 'engin' | 'arriere' | 'moi' | 'dos';
/** Montre un réglage sans l'enregistrer. */
export function essaie(v: Partial<Reglages>) { vu = { ...etat, ...v }; dis(); }
/** Fin de l'essai : retour à ce qui est enregistré. */
export function fige() { if (vu === etat) return; vu = etat; dis(); }
export const regleEngin = (m: Modele, v: Partial<ReglageEngin>) => regle({ engins: { ...etat.engins, [m]: { ...etat.engins[m], ...v } } });
export const choisis = (monde: Monde, m: Modele) => regle({ garage: { ...etat.garage, [monde]: m } });
export const regleTenue = (v: Partial<Tenue>) => regle({ tenue: { ...etat.tenue, ...v } });
/** Le monde où l'on se trouve : la combinaison peut suivre la couleur des phares de son engin. */
let ici: Monde = 'lune'; export const surMonde = (m: string) => { if (m === 'lune' || m === 'mars') ici = m; };
/** La couleur des diodes du scaphandre, une fois résolue. */
export const diode = () => (vu.tenue.led === 'phares' ? nuance(LUEURS, vu.engins[vu.garage[ici]].phares).c : nuance(LUEURS, vu.tenue.led).c);
export const ecoute = (f: () => void) => { oreilles.add(f); return () => { oreilles.delete(f); }; };
export const useAtelier = () => useSyncExternalStore(ecoute, atelier);
export const useReel = () => useSyncExternalStore(ecoute, reel);
