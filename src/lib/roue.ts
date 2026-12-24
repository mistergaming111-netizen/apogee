import { givePieces } from './fusee';
import { L } from './i18n';
import { todayKey } from './random';
import { addEclats, days, MAX_JOKERS, read, unlock, write } from './storage';

/** Roue du jour : huit planètes, des chances différentes et affichées. */
export const LOTS: { name: string; short: string; w: number; astre: string; give: () => void }[] = [
  { name: L('1 200 éclats et 8 pièces, le gros lot', '1,200 sparks and 8 parts, the jackpot'), short: L('Gros lot', 'Jackpot'), astre: 'saturne', w: 2, give: () => (addEclats(1200), givePieces(8), unlock('jackpot')) },
  { name: L('60 éclats', '60 sparks'), short: '60', astre: 'mercure', w: 24, give: () => addEclats(60) },
  { name: L('2 pièces de fusée', '2 rocket parts'), short: L('2 pièces', '2 parts'), astre: 'mars', w: 17, give: () => givePieces(2) },
  { name: L('110 éclats', '110 sparks'), short: '110', astre: 'neptune', w: 19, give: () => addEclats(110) },
  { name: L('5 pièces de fusée', '5 rocket parts'), short: L('5 pièces', '5 parts'), astre: 'terre', w: 7, give: () => givePieces(5) },
  { name: L('80 éclats', '80 sparks'), short: '80', astre: 'venus', w: 18, give: () => addEclats(80) },
  { name: L('Un joker de série, ou 150 éclats si tu en as déjà deux', 'A streak joker, or 150 sparks if you already have two'), short: 'Joker', astre: 'jupiter', w: 6, give: () => { const d = days(); if (d.jokers >= MAX_JOKERS) addEclats(150); else write('days', { ...d, jokers: d.jokers + 1 }); } },
  { name: L('250 éclats', '250 sparks'), short: '250', astre: 'uranus', w: 7, give: () => addEclats(250) },
];
export const spinsLeft = () => (read('wheel', '') === todayKey() ? 0 : 1);
/** Tire un lot. Le tour du jour est consommé et le lot donné tout de suite. */
export function spin(): number | null {
  if (!spinsLeft()) return null;
  write('wheel', todayKey());
  let x = Math.random() * LOTS.reduce((n, s) => n + s.w, 0);
  const i = Math.max(0, LOTS.findIndex((s) => (x -= s.w) < 0));
  LOTS[i].give();
  return i;
}
