import fousRaw from '../data/fous.txt?raw';
import gensRaw from '../data/gens.txt?raw';
import loucheRaw from '../data/louche.txt?raw';
import missionsRaw from '../data/missions.txt?raw';
import { parse } from './astres';
import { L } from './i18n';

export interface Mission { id: string; at: number; year: number; name: string; story: string }
export const MISSIONS: Mission[] = parse(missionsRaw).map((c) => {
  const [y, m] = c[0].split('.').map(Number);
  return { id: c[0] + c[1].slice(0, 6), at: y + m / 12, year: y, name: L(c[1], c[2]), story: L(c[3], c[4]) };
});
export interface Person { id: string; name: string; clue: string }
export const GENS: Person[] = parse(gensRaw).map((c) => {
  const [fr, en = fr] = c[0].split('/');
  return { id: en, name: L(fr, en), clue: L(c[1], c[2]) };
});
export interface Claim { id: string; yes: boolean; text: string; why: string }
export const FOUS: Claim[] = parse(fousRaw).map((c, i) => ({ id: `f${i}`, yes: c[0] === 'V', text: L(c[1], c[2]), why: L(c[3], c[4]) }));
export interface Guess { id: string; ask: string; n: number; min: number; max: number; unit: string; why: string }
export const LOUCHE: Guess[] = parse(loucheRaw).map((c, i) => ({ id: `l${i}`, ask: L(c[0], c[1]), n: Number(c[2]), min: Number(c[3]), max: Number(c[4]), unit: L(c[5], c[6]), why: L(c[7], c[8]) }));
