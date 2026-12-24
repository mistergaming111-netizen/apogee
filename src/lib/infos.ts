import { ASTRE, ASTRES } from './astres';
import { FOUS, MISSIONS } from './histoire';
import { dailyRng, pick } from './random';

/** L'info du jour : la même pour tout le monde, puis autant d'autres qu'on veut. */
export interface Info { text: string; astre?: string; title: string }
const ALL: Info[] = [
  ...ASTRES.flatMap((a) => a.facts.map((f) => ({ text: f, astre: a.id, title: a.name }))),
  ...MISSIONS.map((m) => ({ text: m.story, title: `${m.name}, ${m.year}` })),
  ...FOUS.filter((f) => f.yes).map((f) => ({ text: f.why, title: f.text })),
];
export const dailyInfo = () => pick(ALL, dailyRng('info'));
export const otherInfo = (not: Info) => { let x = not; while (x === not) x = pick(ALL); return x; };
export const infoArt = (i: Info) => (i.astre ? ASTRE[i.astre] : null);
