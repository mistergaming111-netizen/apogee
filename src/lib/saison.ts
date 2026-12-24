import { givePieces } from './fusee';
import { L } from './i18n';
import { grantWare } from './look';
import { addEclats, onResult, read, unlock, write } from './storage';

/** Quatre rendez-vous du ciel dans l'année, calés sur de vraies dates. */
export type SeasonId = 'winter' | 'spring' | 'perseid' | 'dead';
export interface Season { id: SeasonId; name: string; one: string; many: string; from: [number, number]; to: [number, number]; text: string }
export const SEASONS: Season[] = [
  { id: 'winter', name: L('Nuits d’hiver', 'Winter nights'), one: L('flocon', 'snowflake'), many: L('flocons', 'snowflakes'), from: [12, 5], to: [1, 8], text: L('Orion et Sirius règnent sur les nuits les plus longues de l’année.', 'Orion and Sirius rule the longest nights of the year.') },
  { id: 'spring', name: L('Équinoxe', 'Equinox'), one: L('bourgeon', 'bud'), many: L('bourgeons', 'buds'), from: [3, 14], to: [4, 14], text: L('Le jour et la nuit durent autant, et des bourgeons poussent dans la serre de Mars.', 'Day and night are equal, and buds are opening in the Martian greenhouse.') },
  { id: 'perseid', name: L('Pluie de Perséides', 'Perseid shower'), one: L('étoile filante', 'shooting star'), many: L('étoiles filantes', 'shooting stars'), from: [7, 17], to: [8, 24], text: L('La Terre traverse la poussière de la comète Swift-Tuttle.', 'Earth is crossing the dust of Comet Swift–Tuttle.') },
  { id: 'dead', name: L('Lune de sang', 'Blood moon'), one: L('citrouille', 'pumpkin'), many: L('citrouilles', 'pumpkins'), from: [10, 15], to: [11, 3], text: L('La NASA surnomme une nébuleuse « la Citrouille ». Elle existe vraiment.', 'NASA nicknamed one nebula “the Jack-o’-lantern”. It really exists.') },
];
export function season(d = new Date()): Season | null {
  const n = (d.getMonth() + 1) * 100 + d.getDate();
  return SEASONS.find((s) => { const [a, b] = [s.from[0] * 100 + s.from[1], s.to[0] * 100 + s.to[1]]; return a <= b ? n >= a && n <= b : n >= a || n <= b; }) ?? null;
}
/** Une édition par an : celle de l'hiver porte l'année de son mois de décembre. */
const edition = (s: Season, d = new Date()) => `${s.id}${d.getFullYear() - Number(s.from[0] > s.to[0] && d.getMonth() + 1 <= s.to[0])}`;
export function seasonDays(s: Season, d = new Date()): number {
  const end = new Date(d.getFullYear() + Number(s.from[0] > s.to[0] && d.getMonth() + 1 >= s.from[0]), s.to[0] - 1, s.to[1] + 1);
  return Math.max(1, Math.ceil((end.getTime() - d.getTime()) / 86_400_000));
}
export const PRIZES: { at: number; name: string; give: (s: Season) => void }[] = [
  { at: 3, name: L('100 éclats', '100 sparks'), give: () => addEclats(100) },
  { at: 8, name: L('3 pièces de fusée', '3 rocket parts'), give: () => givePieces(3) },
  { at: 16, name: L('la peinture de la saison', 'the season’s paint job'), give: (s) => grantWare(`paint:${s.id}`) },
  { at: 28, name: L('6 pièces de fusée', '6 rocket parts'), give: () => givePieces(6) },
  { at: 45, name: L('l’affiche de la saison', 'the season’s poster'), give: (s) => grantWare(`theme:${s.id}`) },
  { at: 70, name: L('600 éclats et 10 pièces de fusée', '600 sparks and 10 rocket parts'), give: () => (addEclats(600), givePieces(10), unlock('season')) },
];
export const seasonState = (s: Season) => read(`season:${edition(s)}`, { n: 0, taken: 0 });
export const seasonReady = () => {
  const s = season();
  if (!s) return 0;
  const x = seasonState(s);
  return PRIZES.filter((p) => p.at <= x.n).length - x.taken;
};
export function takeSeason(): string | null {
  const s = season();
  if (!s || seasonReady() < 1) return null;
  const x = seasonState(s);
  write(`season:${edition(s)}`, { ...x, taken: x.taken + 1 });
  PRIZES[x.taken].give(s);
  return PRIZES[x.taken].name;
}
export const harvest = (won: boolean, daily: boolean) => (won ? 2 : 1) + Number(daily);
onResult((r) => {
  const s = season();
  if (s) write(`season:${edition(s)}`, { ...seasonState(s), n: seasonState(s).n + harvest(r.won, r.daily) });
});
export const decorOn = () => read('decor', true);
