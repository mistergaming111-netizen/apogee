import { AL, ASTRE } from '../lib/astres';
import type { Place } from '../lib/music';
import { timbre } from '../lib/timbre';
import { start, type Lieu } from './lieux';

/** L'ambiance d'un astre quand on en est proche. */
const pres = (l: Lieu) => timbre({ id: l.id, kind: ASTRE[l.id]?.kind ?? l.kind, r: l.r, t: l.t, forme: l.forme, sorte: l.vol?.sorte, mere: l.orbe?.[0] ?? l.moon?.[0], pulsar: l.pulsar });
/** Ce que l'on entend à une distance `D` d'un astre : son ambiance, sa force de 0 à 1, et la variante. `avant` évite d'hésiter à la limite. */
export function entendre(l: Lieu, D: number, avant: string): { place: Place; force: number; graine: number } {
  const k = D / start(l); const p = pres(l); if (k > (avant === p.place ? 34 : 24)) return { place: D > 6e4 * AL ? 'cosmos' : 'vide', force: 1, graine: 0 };
  return { ...p, force: Math.min(1, (1.5 / k) ** 0.6) };
}
