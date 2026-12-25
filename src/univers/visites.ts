import raw from '../data/visites.txt?raw';
import { L } from '../lib/i18n';
import { dayOf } from '../lib/orbites';
import { SITES, type Site } from './sites';

/** Un moment réel à rejouer : début et fin en jours J2000, point de vue, secondes écoulées par seconde, et distance en rayons du monde regardé. */
export interface Moment { a: number; b: number; vue: string; v: number; d?: number }
export interface Etape { lieu: string; quand?: Moment; site?: Site; /** On se pose au sol. */ sol?: boolean; dit: string }
export interface Visite { id: string; name: string; dit: string; tete: string; pas: Etape[] }
/** Visites guidées : une histoire racontée de lieu en lieu. */
export const VISITES: Visite[] = [];
for (const x of raw.trim().split(/\r?\n/)) {
  if (!x || x[0] === '#') continue;
  const c = x.replace(/^> /, '').split('|');
  if (x[0] === '>') { VISITES.push({ id: c[0], name: L(c[1], c[2]), dit: L(c[3], c[4]), tete: c[5], pas: [] }); continue; }
  // Étape datée : lieu@début/fin@vue@vitesse@distance.
  const [ou, dates, vue, v, d] = c[0].split('@'); if (dates) { const [a, b] = dates.split('/').map((t) => dayOf(new Date(`${t}Z`))); VISITES[VISITES.length - 1].pas.push({ lieu: ou, quand: { a, b, vue, v: +v, d: d ? +d : undefined }, dit: L(c[1], c[2]) }); continue; }
  const sol = c[0].startsWith('sol:'); const lieu = c[0].split(':')[sol ? 1 : 0];
  VISITES[VISITES.length - 1].pas.push({ lieu, sol, site: !sol && c[0].includes(':') ? SITES.find((s) => s.k === c[0]) : undefined, dit: L(c[1], c[2]) });
}
