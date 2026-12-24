import { MODE } from '../data/modes';
import { givePack } from './album';
import { boostLeft } from './boost';
import { lastHit } from './boss';
import { on } from './equipage';
import { gen, GEN_BONUS, givePieces, lastPieces } from './fusee';
import './medailles';
import { todayKey } from './random';
import { addEclats, onResult, rank, read, score, STEPS, unlock, write, type ModeKey } from './storage';

/* Série de victoires : chaque partie gagnée d'affilée rapporte un peu plus. */
export interface Aftermath { mode: ModeKey; won: boolean; daily: boolean; combo: number; bonus: number; pieces: number[]; pack: boolean; hit: number; weak: boolean; /** Nouveau rang atteint grâce à cette partie. */ rank: number | null }
const ears = new Set<(a: Aftermath) => void>();
export const onAftermath = (f: (a: Aftermath) => void) => (ears.add(f), () => void ears.delete(f));
export const combo = () => read('combo', 0);
/** +10 % par victoire d'affilée, plafonné à +50 %. */
export const comboRate = (n: number) => Math.min(5, Math.max(0, n - 1)) * 0.1;
onResult((r) => {
  // Le tardigrade encaisse une défaite par jour.
  const saved = !r.won && combo() > 1 && on('tardigrade') && read('tardi', '') !== todayKey();
  if (saved) write('tardi', todayKey());
  const n = r.won ? combo() + 1 : saved ? combo() : 0;
  write('combo', n);
  if (n >= 5) unlock('combo5');
  if (n >= 15) unlock('combo15');
  const g = MODE[r.mode].group;
  let rate = comboRate(n) + gen() * GEN_BONUS;
  if (on('mouches')) rate += 0.1;
  if (on('ham') && (g === 'adresse' || g === 'arcade')) rate += 0.4;
  if (on('cimon') && (g === 'astres' || g === 'histoire')) rate += 0.3;
  let bonus = r.won ? Math.round(r.points * rate) : 0;
  let pieces = lastPieces;
  if (r.won && on('belka') && r.daily) bonus += 20;
  if (r.won && on('laika') && read('firstwin', '') !== todayKey()) { bonus += 25; pieces = [...pieces, ...givePieces(1)]; }
  if (r.won) write('firstwin', todayKey());
  if (boostLeft()) bonus += r.points + bonus;
  // Un paquet de vignettes toutes les six victoires.
  const w = read('towin', 0) + Number(r.won);
  const pack = w >= (on('arabella') ? 4 : 6);
  write('towin', pack ? 0 : w);
  if (pack) givePack();
  const now = rank().i;
  const before = STEPS.filter((x) => score() - r.points >= x).length - 1;
  if (now > before) { addEclats(now * 60); givePack(); }
  if (bonus) addEclats(bonus);
  ears.forEach((f) => f({ mode: r.mode, won: r.won, daily: r.daily, combo: n, bonus, pieces, pack, hit: lastHit.n, weak: lastHit.weak, rank: now > before ? now : null }));
});
