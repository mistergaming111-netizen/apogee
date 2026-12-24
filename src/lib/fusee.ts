import { L } from './i18n';
import { eclats, onResult, read, spend, unlock, write, type ResultInput } from './storage';

/** La fusée : cinq pièces, huit niveaux chacune. La puissance totale ouvre les régions de l'Univers. */
export type PartId = 'capsule' | 'reservoir' | 'moteur' | 'boosters' | 'ailerons';
export const PARTS: { id: PartId; name: string; one: string; text: string }[] = [
  { id: 'capsule', name: L('Capsule', 'Capsule'), one: L('un panneau de capsule', 'a capsule panel'), text: L('Celle d’Apollo était protégée par une résine alvéolée, remplie à la main, trou par trou. Il y en avait 370 000.', 'Apollo’s heat shield was a honeycomb filled by hand, one cell at a time. There were 370,000 of them.') },
  { id: 'reservoir', name: L('Réservoir', 'Tank'), one: L('une tôle de réservoir', 'a tank sheet'), text: L('Une fusée au décollage, c’est environ 90 % de carburant. Moteurs, équipage et satellites se partagent le reste.', 'At lift-off a rocket is about 90% fuel. Engines, crew and satellites share what is left.') },
  { id: 'moteur', name: L('Moteur', 'Engine'), one: L('une tuyère de moteur', 'an engine nozzle'), text: L('Les cinq moteurs de Saturn V développaient autant de puissance que 85 barrages Hoover.', 'Saturn V’s five engines put out as much power as 85 Hoover Dams.') },
  { id: 'boosters', name: L('Propulseurs', 'Boosters'), one: L('un cylindre de propulseur', 'a booster segment'), text: L('Un propulseur à poudre ne s’éteint pas. Une fois allumé, il faut partir.', 'A solid booster cannot be switched off. Once it is lit, you are going.') },
  { id: 'ailerons', name: L('Ailerons', 'Fins'), one: L('une plaque d’aileron', 'a fin plate'), text: L('Beaucoup de fusées modernes n’en ont plus : leurs moteurs pivotent pour les garder droites, comme un balai sur la paume.', 'Many modern rockets have none: their engines swivel to keep them upright, like a broom balanced on a palm.') },
];
export const MAX = 8;
const NEED = [1, 1, 2, 2, 3, 3, 4, 4];
export const lv = (): number[] => read('fusee', [0, 0, 0, 0, 0]);
export const pieces = (): number[] => read('pieces', [1, 0, 1, 0, 0]);
/** Génération de la fusée : zéro pour la première. Les régions déjà ouvertes le restent. */
export const gen = (): number => read('gen', 0);
export const GEN_BONUS = 0.15;
export const mark = (n = gen()) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(9, n)];
export function nextGen(): boolean {
  if (power() < PARTS.length * MAX) return false;
  write('gen', gen() + 1);
  write('fusee', [0, 0, 0, 0, 0]);
  unlock('gen2');
  return true;
}
export const power = () => lv().reduce((a, b) => a + b, 0);
export const cost = (level: number) => ({ parts: NEED[level] ?? 0, eclats: 15 + level * 15 });
export const canUp = (i: number) => lv()[i] < MAX && pieces()[i] >= cost(lv()[i]).parts && eclats() >= cost(lv()[i]).eclats;
export const upgrades = () => PARTS.filter((_, i) => canUp(i)).length;
export function upgrade(i: number): boolean {
  const l = lv();
  const c = cost(l[i]);
  if (!canUp(i) || !spend(c.eclats)) return false;
  const p = pieces();
  p[i] -= c.parts;
  l[i]++;
  write('pieces', p);
  write('fusee', l);
  unlock('part1');
  const w = power();
  if (w >= 10) unlock('p10');
  if (w >= 25) unlock('p25');
  if (w >= 40) unlock('p40');
  return true;
}
/** Pièces encore nécessaires pour finir la fusée. */
const lack = (i: number) => NEED.slice(lv()[i]).reduce((a, b) => a + b, 0) - pieces()[i];
/** Tire des pièces au sort, en favorisant celles qui manquent le plus. Fusée finie : des éclats à la place. */
export function givePieces(n: number): number[] {
  const got: number[] = [];
  for (let k = 0; k < n; k++) {
    const p = pieces();
    const w = PARTS.map((_, i) => (lack(i) <= 0 ? 0 : 1 + 4 / (1 + p[i] + lv()[i])));
    let x = Math.random() * w.reduce((a, b) => a + b, 0);
    if (!x) { write('eclats', eclats() + 25); continue; }
    const i = Math.max(0, w.findIndex((v) => (x -= v) < 0));
    p[i]++;
    write('pieces', p);
    got.push(i);
  }
  return got;
}
/** Une victoire rapporte une pièce, un défi du jour gagné en rapporte deux. */
export let lastPieces: number[] = [];
onResult((r: ResultInput) => { lastPieces = r.won ? givePieces(r.daily ? 2 : 1) : []; });
export const pieceText = (l: number[]) => l.map((i) => PARTS[i].one).join(L(' et ', ' and '));

/** Altitude atteinte, en km : de la troposphère au bord du Système solaire. */
export const altitude = (skill: number) => Math.round(12 * 10 ** (0.1 + (power() / 40) * 9.35 * (0.72 + 0.28 * skill)));
export const MARKS: [number, string][] = [
  [12, L('l’altitude des avions de ligne', 'airliner altitude')], [39, L('le saut de Felix Baumgartner', 'Felix Baumgartner’s jump')], [100, L('la frontière de l’espace', 'the edge of space')], [410, L('la Station spatiale', 'the Space Station')], [540, 'Hubble'], [20_200, L('les satellites GPS', 'the GPS satellites')], [35_786, L('l’orbite des satellites de télévision', 'the orbit of TV satellites')], [384_400, L('la Lune', 'the Moon')], [1_500_000, L('le télescope James-Webb', 'the James Webb telescope')],
  [41_000_000, L('Vénus au plus près', 'Venus at its closest')], [55_000_000, L('Mars au plus près', 'Mars at its closest')], [590_000_000, 'Jupiter'], [1_200_000_000, L('Saturne', 'Saturn')], [4_300_000_000, 'Neptune'], [21_400_000_000, 'Voyager 2'], [25_600_000_000, L('Voyager 1, l’objet humain le plus lointain', 'Voyager 1, the farthest human-made object')],
];
