import { MONDES } from '../lib/paysage';
import type { Reel } from './reel';

export type C = [number, number, number];
/** Ce qui fait le relief et la lumière d'un monde vu du sol. Longueurs en mètres, sauf le rayon du monde (km). */
export interface Relief {
  id: string;
  top: C; low: C; rock: C; dark: C; graine: number; R: number; /** Gravité au sol, m/s². */ g: number;
  /** Bosses de la plaine : hauteur des plus larges, et part gardée à chaque échelle plus fine. */ amp: number; pers: number;
  /** Montagnes : distance où elles commencent, où elles sont pleines, hauteur, largeur. */ mont: [number, number, number, number]; doux: number;
  /** Direction d'une vallée qui dégage la vue. */ col: [number, number];
  crat: number; fente: number; pierres: [number, number]; rond?: boolean; lave?: boolean; tache?: C; veine?: C; lac?: number; eau?: C; halo?: C;
  /** Relief mesuré par les sondes, quand on est sur un site réel. */ reel?: Reel;
  /** Zone nivelée : centre, rayon et hauteur, en mètres. */ plat?: [number, number, number, number];
  /** Panache à l'horizon : sorte, azimut, largeur et hauteur (radians). */ panache?: [number, number, number, number];
  brume: number; air: number; voile?: boolean; grain?: number; /** Rides de sable, dalles fendues et glace craquelée, de 0 à 1. */ sable?: number; dalles?: number; glace?: number;
}
type Forme = Omit<Relief, 'top' | 'low' | 'rock' | 'dark' | 'graine' | 'col' | 'id'> & Partial<Pick<Relief, 'rock' | 'dark' | 'top' | 'low'>>;
const SANS = { doux: 0.8, brume: 0, air: 0 } as const;
const F: Record<string, Forme> = {
  ganymede: { glace: 0.6, ...SANS, R: 2634, g: 1.43, amp: 38, pers: 0.44, mont: [2600, 8500, 1100, 4200], crat: 0.35, fente: 20, pierres: [0.4, 0.8], rock: [178, 168, 154], dark: [96, 86, 77], tache: [206, 202, 194], veine: [204, 200, 194], grain: 0.7 },
  callisto: { ...SANS, R: 2410, g: 1.24, amp: 46, pers: 0.45, mont: [2800, 9000, 1200, 5200], crat: 1, fente: 0, pierres: [0.6, 0.9], rock: [126, 114, 101], dark: [58, 50, 44], tache: [176, 170, 162] },
  deimos: { ...SANS, R: 6.2, g: 0.003, amp: 40, pers: 0.41, mont: [0, 1, 0, 1], crat: 0.4, fente: 0, pierres: [0.4, 1], rock: [158, 138, 119], dark: [92, 79, 68], grain: 0.5 },
  mimas: { glace: 0.6, ...SANS, R: 198, g: 0.064, amp: 44, pers: 0.45, mont: [2200, 7000, 5200, 5400], crat: 1, fente: 0, pierres: [0.4, 0.9], rock: [208, 208, 206], dark: [128, 128, 130], grain: 0.6 },
  dione: { glace: 0.8, ...SANS, R: 561, g: 0.232, amp: 38, pers: 0.44, mont: [2300, 7500, 1500, 3800], crat: 0.5, fente: 26, pierres: [0.35, 0.8], rock: [218, 218, 216], dark: [146, 146, 148], veine: [226, 232, 238], grain: 0.6 },
  japet: { ...SANS, R: 735, g: 0.223, amp: 46, pers: 0.44, mont: [2800, 9000, 9500, 9000], crat: 0.7, fente: 0, pierres: [0.45, 0.9], rock: [206, 196, 180], dark: [124, 112, 98], tache: [56, 42, 32], grain: 0.7 },
  titania: { ...SANS, R: 789, g: 0.365, amp: 42, pers: 0.44, mont: [2500, 8000, 2400, 4600], crat: 0.55, fente: 18, pierres: [0.45, 0.9], rock: [172, 163, 154], dark: [98, 90, 85], grain: 0.7 },
  charon: { glace: 0.4, ...SANS, R: 606, g: 0.288, amp: 40, pers: 0.44, mont: [2400, 7500, 3400, 4400], crat: 0.3, fente: 24, pierres: [0.4, 0.9], rock: [174, 170, 166], dark: [100, 95, 92], grain: 0.7 },
  ceres: { ...SANS, R: 470, g: 0.284, amp: 42, pers: 0.45, mont: [3000, 8000, 3800, 4400], crat: 0.7, fente: 0, pierres: [0.6, 1], rock: [116, 112, 107], dark: [60, 57, 55], tache: [150, 147, 142] },
  vesta: { ...SANS, R: 263, g: 0.25, amp: 46, pers: 0.46, mont: [2800, 9000, 8200, 8200], crat: 0.9, fente: 0, pierres: [0.6, 1], rock: [154, 145, 132], dark: [86, 79, 72] },
  bennu: { ...SANS, R: 0.245, g: 0.00006, amp: 14, pers: 0.5, mont: [0, 1, 0, 1], crat: 0, fente: 0, pierres: [2.6, 1.9], rock: [122, 117, 112], dark: [58, 55, 53], grain: 1.3 },
  makemake: { glace: 0.4, ...SANS, R: 715, g: 0.4, amp: 34, pers: 0.43, mont: [2400, 8000, 1600, 4200], crat: 0.2, fente: 9, pierres: [0.35, 0.9], rock: [212, 156, 120], dark: [138, 90, 66], tache: [226, 196, 172], veine: [120, 74, 54], grain: 0.6 },
  eris: { glace: 0.8, ...SANS, R: 1163, g: 0.82, amp: 34, pers: 0.43, mont: [2600, 8500, 1300, 4600], crat: 0.2, fente: 9, pierres: [0.3, 0.9], rock: [228, 226, 222], dark: [168, 165, 162], veine: [150, 146, 142], grain: 0.6 },
  lune: { R: 1737, g: 1.62, amp: 60, pers: 0.45, mont: [2600, 9000, 2600, 8200], doux: 0.5, crat: 0.95, fente: 0, pierres: [0.45, 0.8], brume: 0, air: 0, grain: 0.8, rock: [150, 147, 142], dark: [84, 82, 80] },
  mercure: { R: 2440, g: 3.7, amp: 58, pers: 0.45, mont: [2400, 8000, 2100, 6500], doux: 0.6, crat: 1, fente: 0, pierres: [0.5, 0.9], brume: 0, air: 0, rock: [146, 134, 122], dark: [80, 72, 66] },
  mars: { R: 3390, g: 3.71, amp: 46, pers: 0.462, mont: [1300, 5200, 1900, 4300], doux: 1.1, crat: 0.2, fente: 0, pierres: [1, 1], brume: 1 / 17_000, air: 0.62, halo: [178, 200, 232], rock: [190, 130, 90], dark: [112, 68, 46], tache: [142, 100, 76], sable: 1, dalles: 0.55 },
  venus: { R: 6052, g: 8.87, amp: 34, pers: 0.475, mont: [1500, 5200, 1100, 4600], doux: 0.8, crat: 0, fente: 0, pierres: [1.2, 0.9], brume: 1 / 4200, air: 0.9, voile: true, dalles: 1.2, rock: [168, 122, 80], dark: [82, 56, 38] },
  titan: { R: 2575, g: 1.35, amp: 30, pers: 0.43, mont: [1100, 4600, 900, 3800], doux: 0.9, crat: 0, fente: 0, pierres: [1.1, 0.55], rond: true, brume: 1 / 3000, air: 0.9, voile: true, sable: 0.8, lac: -3.2, eau: [16, 9, 4], rock: [156, 116, 74], dark: [74, 52, 34], grain: 0.6 },
  phobos: { R: 11.1, g: 0.0057, amp: 40, pers: 0.45, mont: [0, 1, 0, 1], doux: 1, crat: 1, fente: 0, pierres: [0.8, 1.2], brume: 0, air: 0, rock: [126, 114, 104], dark: [62, 56, 52] },
  io: { panache: [1, 0.36, 0.72, 0.34], R: 1821, g: 1.8, amp: 32, pers: 0.44, mont: [3800, 11000, 5200, 9000], doux: 1, crat: 0, fente: 0, pierres: [0.5, 0.8], brume: 0, air: 0, rock: [222, 188, 84], dark: [150, 92, 34], tache: [232, 226, 200], grain: 0.7 },
  europe: { glace: 1, R: 1561, g: 1.31, amp: 16, pers: 0.43, mont: [0, 1, 0, 1], doux: 1, crat: 0.03, fente: 30, pierres: [0.28, 0.8], brume: 0, air: 0, rock: [226, 228, 230], dark: [170, 168, 166], veine: [148, 96, 68], grain: 0.5 },
  encelade: { glace: 1, panache: [3, 0.34, 0.8, 0.42], R: 252, g: 0.113, amp: 30, pers: 0.44, mont: [900, 4000, 700, 2600], doux: 0.6, crat: 0.12, fente: 24, pierres: [0.45, 0.9], brume: 0, air: 0, rock: [238, 243, 248], dark: [176, 192, 208], veine: [130, 172, 196], grain: 0.5 },
  triton: { glace: 0.8, panache: [2, 0.1, 0.62, 0.17], R: 1353, g: 0.779, amp: 36, pers: 0.44, mont: [2500, 8000, 900, 3000], doux: 0.5, crat: 0, fente: 11, pierres: [0.3, 0.8], brume: 0, air: 0, rock: [226, 204, 196], dark: [142, 120, 116], tache: [184, 158, 150], veine: [104, 88, 88], grain: 0.6 },
  miranda: { R: 236, g: 0.079, amp: 40, pers: 0.44, mont: [2600, 8000, 5200, 5600], doux: 1.1, crat: 0.55, fente: 0, pierres: [0.6, 1], brume: 0, air: 0, rock: [172, 174, 176], dark: [96, 98, 102] },
  pluton: { glace: 0.5, R: 1188, g: 0.62, amp: 26, pers: 0.44, mont: [1500, 5200, 4200, 3800], doux: 1.2, crat: 0.05, fente: 7, pierres: [0.35, 0.9], brume: 1 / 160_000, air: 0.1, rock: [226, 212, 190], dark: [150, 112, 84], tache: [122, 74, 50], veine: [190, 170, 146], grain: 0.6 },
};
const NOIR: Pick<Relief, 'top' | 'low'> = { top: [0, 0, 0], low: [0, 0, 0] };
const graine = (k: string) => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export const RELIEFS: Record<string, Relief> = Object.fromEntries(Object.entries(F).map(([k, f]) => [k, { ...NOIR, ...MONDES[k], ...f, id: k, col: [0, -1], graine: (MONDES[k]?.seed ?? graine(k)) * 1013 } as Relief]));
/** Le sol d'une planète que personne n'a vue : on part de sa famille, de sa taille et de la couleur de son soleil. */
export function imagine(genre: string, p: { top: C; low: C; rock: C; dark: C; seed: number }, re: number): Relief {
  const base: Relief = { id: '', top: p.top, low: p.low, rock: p.rock, dark: p.dark, graine: 5000 + p.seed * 131, R: re * 6371, g: 9.81 * Math.max(0.35, re) ** 1.7, col: [0, -1], amp: 42, pers: 0.455, mont: [1500 + (p.seed % 5) * 300, 6000, 2200 / Math.sqrt(Math.max(0.5, re)), 4600], doux: 1, crat: 0.4, fente: 0, pierres: [0.8, 1], brume: 0, air: 0 };
  if (genre === 'lave') return { ...base, lave: true, crat: 0, amp: 30, pierres: [0.6, 1], brume: 1 / 30_000, air: 0.16, mont: [1200, 5000, 1500, 4000] };
  if (genre === 'glace') return { ...base, crat: 0.12, fente: 16, amp: 28, veine: [120, 150, 170], glace: 1, pierres: [0.4, 0.9], grain: 0.5, brume: 1 / 90_000, air: 0.12 };
  if (genre === 'terre') return { ...base, crat: 0, lac: -2.6, eau: [8, 20, 30], brume: 1 / 14_000, air: 0.55, pierres: [0.8, 0.9] };
  return base;
}
