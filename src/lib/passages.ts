import data from '../data/passages.json';
import { AU_KM } from './orbites';
import { vers } from './soir';

/** De vrais passages d'astéroïdes près de la Terre : trajectoires calculées par le JPL de la NASA, en kilomètres, vues du centre de la Terre. */
export interface Passage { id: string; nom: string; /** Éclat propre. */ h: number; /** Diamètre mesuré en mètres, 0 s'il ne l'est pas. */ d: number; /** Vitesse au plus près, en km/s. */ v: number; t: number; /** Minutes entre deux points. */ pas: number; /** Dizaines de kilomètres. */ p: number[] }
export const PASSAGES = data as Passage[]; export const LUNE_KM = 384_400; export const RT = 6371; export const GEO = 42_164;
export const debut = (p: Passage) => p.t - (((p.p.length / 3 - 1) / 2) * p.pas) * 60_000; export const fin = (p: Passage) => p.t + (((p.p.length / 3 - 1) / 2) * p.pas) * 60_000;
/** Position à un instant, en km, par une courbe lisse qui passe par les points publiés. */
export function lieu(p: Passage, t: number): [number, number, number] {
  const n = p.p.length / 3; const x = Math.max(0, Math.min(n - 1.0001, (t - debut(p)) / (p.pas * 60_000))); const i = Math.floor(x); const f = x - i; const q = (k: number, a: number) => p.p[Math.max(0, Math.min(n - 1, k)) * 3 + a] * 10;
  return [0, 1, 2].map((a) => { const [p0, p1, p2, p3] = [q(i - 1, a), q(i, a), q(i + 1, a), q(i + 2, a)]; const [m1, m2] = [(p2 - p0) / 2, (p3 - p1) / 2]; const [f2, f3] = [f * f, f * f * f]; return (2 * f3 - 3 * f2 + 1) * p1 + (f3 - 2 * f2 + f) * m1 + (3 * f2 - 2 * f3) * p2 + (f3 - f2) * m2; }) as [number, number, number];
}
export const loin = (p: Passage, t: number) => Math.hypot(...lieu(p, t));
/** Distance au centre de la Terre au plus près. */ export const pres = (p: Passage) => loin(p, p.t);
/** Taille : mesurée, ou déduite de l'éclat entre une roche claire et une roche sombre. */
export const taille = (p: Passage): [number, number] => (p.d ? [p.d, p.d] : [0.25, 0.05].map((a) => (1329 / Math.sqrt(a)) * 10 ** (-p.h / 5) * 1000) as [number, number]);
/** Éclat vu de la Terre : 6 est la limite de l'œil nu, 10 celle des jumelles. */
export function eclat(p: Passage, t: number) {
  const a = lieu(p, t); const s = vers('soleil', t); const d = Math.hypot(...a); const b = [s[0] - a[0], s[1] - a[1], s[2] - a[2]]; const r = Math.hypot(...b); const c = -(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / d / r; const w = Math.tan(Math.acos(Math.max(-1, Math.min(1, c))) / 2);
  const phi = 0.85 * Math.exp(-3.33 * w ** 0.63) + 0.15 * Math.exp(-1.87 * w ** 1.22); return p.h + 5 * Math.log10((d * r) / AU_KM / AU_KM) - 2.5 * Math.log10(Math.max(1e-9, phi));
}
export function meilleur(p: Passage) { let m = 99; for (let t = debut(p); t <= fin(p); t += 30 * 60_000) m = Math.min(m, eclat(p, t)); return m; }
