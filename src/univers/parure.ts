import * as T from 'three';
import { diode, nuance, RUBANS, TOILES, VISIERES, type Tenue } from '../lib/atelier';

/** Repeint une maquette sans la reconstruire : chaque sommet garde sa teinte d'origine, et on remplace celles que la table nomme. */
export interface Peinture { c: string; /** Matière, voir maquettes.ts. */ m?: number; /** Éclat. */ s?: number }
interface Origine { c: Float32Array; m: Float32Array; cle: Uint32Array }
const vues = new WeakMap<T.BufferGeometry, Origine>();
const lis = (h: string) => parseInt(h.slice(1), 16);
export function peins(g: T.BufferGeometry, table: Record<string, Peinture>) {
  const [ac, am] = [g.attributes.aC as T.BufferAttribute, g.attributes.aM as T.BufferAttribute]; let o = vues.get(g);
  if (!o) { const c = (ac.array as Float32Array).slice(); const cle = new Uint32Array(ac.count); for (let i = 0; i < cle.length; i++) cle[i] = (Math.round(c[i * 4] * 255) << 16) | (Math.round(c[i * 4 + 1] * 255) << 8) | Math.round(c[i * 4 + 2] * 255); vues.set(g, (o = { c, m: (am.array as Float32Array).slice(), cle })); }
  const t = new Map(Object.entries(table).map(([k, p]) => { const h = lis(p.c); return [lis(k), { r: (h >> 16) / 255, g: ((h >> 8) & 255) / 255, b: (h & 255) / 255, m: p.m, s: p.s }]; })); const [C, M] = [ac.array as Float32Array, am.array as Float32Array]; C.set(o.c); M.set(o.m);
  for (let i = 0; i < o.cle.length; i++) { const p = t.get(o.cle[i]); if (!p) continue; C[i * 4] = p.r; C[i * 4 + 1] = p.g; C[i * 4 + 2] = p.b; if (p.s !== undefined) C[i * 4 + 3] = p.s; if (p.m !== undefined) M[i] = p.m; }
  ac.needsUpdate = am.needsUpdate = true;
}
/** Une couleur en lumière linéaire, pour les lampes. */
export const lumiere = (h: string): [number, number, number] => { const v = lis(h); return [v >> 16, (v >> 8) & 255, v & 255].map((x) => (x / 255) ** 2.2) as [number, number, number]; };
/** Les parties que chaque réglage repeint, par teinte d'origine. */
export const PARTIES: Record<string, { caisse: string[]; chassis: string[] }> = {
  lune: { caisse: ['#b9682c', '#8d4c1e', '#d6d5cf', '#dfe2e6'], chassis: ['#aeb3bb', '#a4a9b1', '#9a9fa7'] },
  mars: { caisse: ['#dfe2e6', '#c4c8ce', '#d7dadf', '#e7e9ec'], chassis: ['#a9aeb6', '#b4b9c1', '#8d929a'] },
};
export const VERRE = '#fdfefe';
/** Repeint une combinaison : la toile, puis le sac, le casque et les poches. La même table sert à pied et au volant. */
export function tissu(t: Tenue): Record<string, Peinture> {
  const out: Record<string, Peinture> = { [VERRE]: { c: diode() } }; const [a, b, v] = [nuance(TOILES, t.toile).c, nuance(TOILES, t.second).c, nuance(VISIERES, t.visiere)];
  if (a) out['#e6e5e0'] = { c: a }; if (b) for (const h of ['#d6d5cf', '#cbcac4', '#c9c8c2', '#b9b8b2', '#e9e9e6', '#dfe2e6', '#dcdedd']) out[h] = { c: b };
  const r = nuance(RUBANS, t.ruban).c; if (r) out['#b8212d'] = { c: r }; out['#f0bb45'] = { c: v.c, m: v.m, s: 1 }; return out;
}
