import raw from '../data/mots.txt?raw';
import { parse } from './astres';
import { getLang } from './i18n';

export interface Word { w: string; show: string; why: string }
const ALL = parse(raw).map((c) => ({ lang: c[0], w: c[1], show: c[2], why: c[3] }));
export const WORDS: Word[] = ALL.filter((c) => c.lang === getLang());
/** Retrouve un mot même si la langue a changé en cours de journée. */
export const wordOf = (w: string): Word => WORDS.find((x) => x.w === w) ?? ALL.find((x) => x.w === w) ?? WORDS[0];
export type Mark = 2 | 1 | 0;
/** 2 : bien placée, 1 : ailleurs, 0 : absente. Les lettres en double sont comptées une par une. */
export function judge(guess: string, w: string): Mark[] {
  const left = [...w];
  const out: Mark[] = [...guess].map((c, i) => { if (w[i] === c) { left[i] = ''; return 2; } return 0; });
  [...guess].forEach((c, i) => { if (out[i]) return; const j = left.indexOf(c); if (j >= 0) { out[i] = 1; left[j] = ''; } });
  return out;
}
export const KEYS = getLang() === 'fr' ? ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'] : ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
