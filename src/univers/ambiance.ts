import { AL } from '../lib/astres';
import type { Place } from '../lib/music';
import { start, type Lieu } from './lieux';

/** Tours par seconde des pulsars dont la rotation est mesurée. */
const TOURS: Record<string, number> = { vela: 11.19, crabepulsar: 29.6, lgm: 0.748, lgm1: 16.94, psrj0437: 173.7, j0740: 346.5, geminga: 4.22, doublepulsar: 44.05, rxj1856: 0.142, veuvenoire: 622.1, j1719: 172.7, j0952: 707.3, toupie: 716.4, sgr1935: 0.309, magnetar: 0.132, hercx1: 0.806 };
/** Rythme audible : le vrai, monté ou descendu d'octave en octave jusqu'à ce que l'on puisse compter les battements. */
export const rythme = (id: string) => { let f = TOURS[id] ?? 2; while (f > 12) f /= 2; while (f < 0.7) f *= 2; return f; };

/** L'ambiance d'un astre quand on en est proche. */
function pres(l: Lieu): Place {
  const mere = l.orbe?.[0] ?? l.moon?.[0]; const v = l.vol?.sorte;
  if (l.forme === 'trou') return 'abime'; if (l.pulsar) return 'pulsar'; if (l.forme === 'etoile') return 'etoile';
  if (l.id === 'jupiter' || mere === 'jupiter') return 'jupiter'; if (l.id === 'saturne' || mere === 'saturne') return 'saturne';
  if (l.id === 'terre' || (l.forme === 'engin' && mere === 'terre')) return 'orbiteterre';
  if (l.forme === 'galaxie' || l.forme === 'fond' || v === 'disque' || v === 'ellip') return 'cosmos'; if (l.forme === 'image') return v === 'boule' || v === 'champ' ? 'amas' : 'nebuleuse';
  return l.forme === 'planete' || l.forme === 'monde' ? 'planete' : 'vide';
}
/** Ce que l'on entend à une distance `D` d'un astre : son ambiance, sa force de 0 à 1, et la variante. `avant` évite d'hésiter à la limite. */
export function entendre(l: Lieu, D: number, avant: string): { place: Place; force: number; graine: number } {
  const k = D / start(l); const p = pres(l); if (k > (avant === p ? 34 : 24)) return { place: D > 6e4 * AL ? 'cosmos' : 'vide', force: 1, graine: 0 };
  let g = 0; for (const c of l.id) g = (g * 31 + c.charCodeAt(0)) % 997; return { place: p, force: Math.min(1, (1.5 / k) ** 0.6), graine: p === 'pulsar' ? rythme(l.id) : p === 'planete' || p === 'nebuleuse' || p === 'amas' ? g / 997 : 0 };
}
