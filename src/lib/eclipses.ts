import data from '../data/eclipses.json';
import { L } from './i18n';

/** Quatre vraies éclipses totales. Positions du Soleil et de la Lune calculées par le JPL de la NASA, minute par minute, vues de chaque ville. */
export interface Lune0 { id: string; ville: string; pays: string; lat: number; lon: number; tz: string; dit: string; /** Cap de l'ombre au sol, en degrés. */ cap: number; decor: 0 | 1 | 2 | 3 }
export const ECLIPSES: Lune0[] = [
  { id: 'burgos', ville: 'Burgos', pays: L('Espagne', 'Spain'), lat: 42.3439, lon: -3.6969, tz: 'Europe/Madrid', cap: 120, decor: 0, dit: L('Une éclipse de fin de journée : la nuit tombe une première fois, puis le Soleil se couche une heure plus tard.', 'A late-day eclipse: night falls once, then the Sun sets an hour later.') },
  { id: 'louxor', ville: L('Louxor', 'Luxor'), pays: L('Égypte', 'Egypt'), lat: 25.6872, lon: 32.6396, tz: 'Africa/Cairo', cap: 115, decor: 1, dit: L('Une des plus longues du siècle, avec le Soleil presque au-dessus de la tête.', 'One of the longest of the century, with the Sun almost overhead.') },
  { id: 'sydney', ville: 'Sydney', pays: L('Australie', 'Australia'), lat: -33.8688, lon: 151.2093, tz: 'Australia/Sydney', cap: 140, decor: 2, dit: L('En plein hiver austral : là-bas, le Soleil passe au nord.', 'In the middle of the southern winter: down there the Sun passes to the north.') },
  { id: 'paris', ville: 'Paris', pays: 'France', lat: 48.8566, lon: 2.3522, tz: 'Europe/Paris', cap: 110, decor: 3, dit: L('Un matin de septembre 2081. Paris attend une éclipse totale depuis 1724.', 'One September morning in 2081. Paris has been waiting for a total eclipse since 1724.') },
];
interface Brut { a: number; s: number[]; l: number[]; gs: number[]; gl: number[] } const D = data as Record<string, Brut>; const R = Math.PI / 180; type V3 = [number, number, number];
export const debut = (id: string) => D[id].a; export const fin = (id: string) => D[id].a + (D[id].s.length / 3 - 1) * 60_000;
/** Les vallées au bord de la Lune laissent encore passer un peu de Soleil : la totalité commence un peu plus tard qu'avec une boule lisse. */ const CREUX = 0.99957;
function astre(p: number[], x: number): { u: V3; r: number } {
  const n = p.length / 3; const i = Math.max(1, Math.min(n - 2, Math.round(x))); const f = x - i; const v = (k: number): V3 => { const [a, h] = [p[k * 3] * R, p[k * 3 + 1] * R]; return [Math.cos(h) * Math.sin(a), Math.sin(h), -Math.cos(h) * Math.cos(a)]; };
  const [a, b, c] = [v(i - 1), v(i), v(i + 1)]; const w = [0, 1, 2].map((k) => b[k] + (f * (c[k] - a[k])) / 2 + (f * f * (a[k] + c[k] - 2 * b[k])) / 2) as V3; const l = Math.hypot(...w); const d = p[i * 3 + 2] + (f * (p[(i + 1) * 3 + 2] - p[(i - 1) * 3 + 2])) / 2; return { u: w.map((q) => q / l) as V3, r: (d / 2 / 3600) * R };
}
export interface Vue { /** Directions du Soleil et de la Lune : est, haut, sud. */ s: V3; l: V3; rs: number; rl: number; /** Écart entre les centres, en rayons du Soleil. */ e: number; /** Part du disque cachée. */ cache: number; total: boolean }
export function vue(id: string, t: number): Vue {
  const x = (t - D[id].a) / 60_000; const [s, l] = [astre(D[id].s, x), astre(D[id].l, x)]; const e = Math.hypot(s.u[0] - l.u[0], s.u[1] - l.u[1], s.u[2] - l.u[2]) / s.r; const m = l.r / s.r;
  let cache = 0; if (e <= m * CREUX - 1) cache = 1; else if (e < 1 + m) { const [a, b] = [(e * e + 1 - m * m) / (2 * e), (e * e + m * m - 1) / (2 * e * m)]; const c = (q: number) => Math.acos(Math.max(-1, Math.min(1, q))); cache = Math.min(0.99999, (c(a) + m * m * c(b) - 0.5 * Math.sqrt(Math.max(0, (-e + 1 + m) * (e + 1 - m) * (e - 1 + m) * (e + 1 + m)))) / Math.PI); }
  return { s: s.u, l: l.u, rs: s.r, rl: l.r, e, cache, total: e <= m * CREUX - 1 };
}
/** Les instants où la totalité commence et finit. */
const vus: Record<string, [number, number]> = {}; export function totalite(id: string): [number, number] {
  if (vus[id]) return vus[id]; let mid = debut(id); let best = 99; for (let t = debut(id); t < fin(id); t += 20_000) { const e = vue(id, t).e; if (e < best) { best = e; mid = t; } } const cherche = (a: number, b: number) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (vue(id, m).total) b = m; else a = m; } return (a + b) / 2; }; return (vus[id] = [cherche(mid - 9e5, mid), cherche(mid + 9e5, mid)]);
}
/** Vues du centre de la Terre : direction du Soleil, et place de la Lune en km. Ces tables suivent l'horloge des astronomes, en avance de 69 secondes sur la nôtre. */
export function espace(id: string, t: number): { s: V3; l: V3 } { const d = D[id]; const n = d.gs.length / 3; const x = Math.max(0, Math.min(n - 1.001, (t + 69_200 - d.a) / 300_000)); const i = Math.max(1, Math.min(n - 2, Math.round(x))); const f = x - i; const g = (p: number[]) => [0, 1, 2].map((k) => { const [a, b, c] = [p[(i - 1) * 3 + k], p[i * 3 + k], p[(i + 1) * 3 + k]]; return b + (f * (c - a)) / 2 + (f * f * (a + c - 2 * b)) / 2; }) as V3; return { s: g(d.gs), l: g(d.gl) }; }
