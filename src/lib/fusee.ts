import { carburant } from './base';
import { L } from './i18n';
import { eclats, onResult, read, spend, unlock, write, type ResultInput } from './storage';

/** La fusée : sept pièces, douze niveaux chacune. La puissance totale ouvre les régions de l'Univers. */
export type PartId = 'capsule' | 'reservoir' | 'moteur' | 'boosters' | 'ailerons' | 'guidage' | 'pas';
export const PARTS: { id: PartId; name: string; one: string; text: string }[] = [
  { id: 'capsule', name: L('Capsule', 'Capsule'), one: L('un panneau de capsule', 'a capsule panel'), text: L('Celle d’Apollo était protégée par une résine alvéolée, remplie à la main, trou par trou. Il y en avait 370 000.', 'Apollo’s heat shield was a honeycomb filled by hand, one cell at a time. There were 370,000 of them.') },
  { id: 'reservoir', name: L('Réservoir', 'Tank'), one: L('une tôle de réservoir', 'a tank sheet'), text: L('Une fusée au décollage, c’est environ 90 % de carburant. Moteurs, équipage et satellites se partagent le reste.', 'At lift-off a rocket is about 90% fuel. Engines, crew and satellites share what is left.') },
  { id: 'moteur', name: L('Moteur', 'Engine'), one: L('une tuyère de moteur', 'an engine nozzle'), text: L('Les cinq moteurs de Saturn V développaient autant de puissance que 85 barrages Hoover.', 'Saturn V’s five engines put out as much power as 85 Hoover Dams.') },
  { id: 'boosters', name: L('Propulseurs', 'Boosters'), one: L('un cylindre de propulseur', 'a booster segment'), text: L('Un propulseur à poudre ne s’éteint pas. Une fois allumé, il faut partir.', 'A solid booster cannot be switched off. Once it is lit, you are going.') },
  { id: 'ailerons', name: L('Ailerons', 'Fins'), one: L('une plaque d’aileron', 'a fin plate'), text: L('Beaucoup de fusées modernes n’en ont plus : leurs moteurs pivotent pour les garder droites, comme un balai sur la paume.', 'Many modern rockets have none: their engines swivel to keep them upright, like a broom balanced on a palm.') },
  { id: 'guidage', name: L('Ordinateur de bord', 'Flight computer'), one: L('une carte électronique', 'a circuit board'), text: L('Celui d’Apollo avait 4 ko de mémoire vive. Son programme était tissé à la main : un fil dans l’anneau pour un 1, à côté pour un 0.', 'Apollo’s had 4 kB of working memory. Its program was woven by hand: a wire through the ring for a 1, around it for a 0.') },
  { id: 'pas', name: L('Pas de tir', 'Launch pad'), one: L('une poutre de pas de tir', 'a launch pad beam'), text: L('Un million de litres d’eau se déversent au décollage. Ils n’éteignent rien : ils étouffent le bruit, assez fort pour briser la fusée.', 'A million litres of water pour out at lift-off. They put nothing out: they smother the noise, which is loud enough to break the rocket.') },
];
export const MAX = 12;
/** Au-delà de ce niveau, une pièce gagne aussi un peu de charge utile. */
export const FORT = 8;
const NEED = [1, 1, 2, 2, 3, 3, 4, 4, 4, 5, 5, 6];
export const PLEIN = PARTS.length * MAX;
/** Les sauvegardes d'avant n'avaient que cinq pièces : on complète. */
const sept = (l: number[]) => PARTS.map((_, i) => l[i] ?? 0);
export const lv = (): number[] => sept(read<number[]>('fusee', []));
export const pieces = (): number[] => sept(read<number[]>('pieces', [1, 0, 1, 0, 0]));
/** Génération de la fusée : zéro pour la première. Les régions déjà ouvertes le restent. */
export const gen = (): number => read('gen', 0);
export const GEN_BONUS = 0.15;
export const mark = (n = gen()) => ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(9, n)];
export function nextGen(): boolean {
  if (power() < PLEIN) return false;
  write('pmax', record());
  write('gen', gen() + 1);
  write('fusee', PARTS.map(() => 0));
  unlock('gen2');
  return true;
}
export const power = () => lv().reduce((a, b) => a + b, 0);
/** La plus grande puissance jamais atteinte : un lanceur ouvert le reste, même après une nouvelle génération. */
export const record = () => Math.max(power(), read('pmax', 0), gen() ? 40 : 0);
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
  if (w >= PLEIN) unlock('p84');
  return true;
}
/**
 * Les techniques : chacune demande des pièces déjà bien montées, parfois une autre technique, et change vraiment les vols.
 * `charge` : charge utile gagnée. `loin` : seulement au-delà de l'orbite basse.
 */
export interface Technique { id: string; name: string; text: string; effet: string; prix: number; faut: Partial<Record<PartId, number>>; apres?: string; charge?: number; loin?: boolean }
const pc = (n: number) => L(`+${n} % de charge utile`, `+${n}% payload`);
export const TECHNIQUES: Technique[] = [
  { id: 'boucle', name: L('Guidage en boucle fermée', 'Closed-loop guidance'), prix: 120, faut: { guidage: 4 }, effet: L('Pilote automatique plus précis : meilleure note de vol', 'More precise autopilot: better flight rating'), text: L('La fusée ne suit plus une trajectoire écrite d’avance. Elle recalcule sa route plusieurs fois par seconde, d’après sa position réelle.', 'The rocket no longer follows a path written in advance. It works out its route again several times a second from where it really is.') },
  { id: 'froid', name: L('Carburant surrefroidi', 'Chilled propellant'), prix: 140, faut: { reservoir: 5 }, charge: 0.04, effet: pc(4), text: L('Plus froid, l’oxygène liquide prend moins de place : on en met davantage dans le même réservoir. Falcon 9 le refroidit à −207 °C.', 'Colder liquid oxygen takes up less room, so more fits in the same tank. Falcon 9 chills it to −207 °C.') },
  { id: 'sauvetage', name: L('Tour de sauvetage', 'Escape tower'), prix: 160, faut: { capsule: 6 }, effet: L('Un lanceur perdu rapporte quand même 20 éclats', 'A lost launcher still earns 20 sparks'), text: L('En octobre 2018, une Soyouz s’est brisée à 50 km d’altitude. Le système de secours a arraché la capsule : les deux passagers sont rentrés indemnes.', 'In October 2018 a Soyuz broke up 50 km high. The escape system tore the capsule away: both passengers came home unharmed.') },
  { id: 'segments', name: L('Propulseurs allongés', 'Longer boosters'), prix: 200, faut: { boosters: 7 }, charge: 0.04, effet: pc(4), text: L('Une fusée à poudre s’allonge comme un train : un wagon de plus. SLS empile cinq segments là où la navette en avait quatre.', 'A solid rocket grows like a train, one more wagon at a time. SLS stacks five segments where the Shuttle had four.') },
  { id: 'rallumage', name: L('Moteur rallumable', 'Restartable engine'), prix: 200, faut: { moteur: 6, guidage: 6 }, apres: 'boucle', effet: L('Une coupure trop tôt ne coûte plus de points', 'Cutting off too early no longer costs points'), text: L('En apesanteur, le carburant flotte loin des tuyaux. De petites fusées le tassent au fond avant chaque rallumage.', 'In weightlessness fuel floats away from the pipes. Small thrusters settle it at the bottom before each restart.') },
  { id: 'etagee', name: L('Combustion étagée', 'Staged combustion'), prix: 260, faut: { moteur: 8 }, apres: 'froid', charge: 0.05, effet: pc(5), text: L('Les gaz qui font tourner les pompes repartent dans la chambre au lieu d’être jetés dehors. Rien ne se perd, mais les pressions sont énormes.', 'The gas that drives the pumps goes back into the chamber instead of being dumped. Nothing is wasted, but the pressures are enormous.') },
  { id: 'cadence', name: L('Deuxième pas de tir', 'Second launch pad'), prix: 280, faut: { pas: 8 }, effet: L('Une pièce de plus à chaque mission réussie', 'One more part for every mission flown'), text: L('Pour Apollo, la NASA a construit deux pas de tir jumeaux. Une fusée pouvait se préparer pendant que l’autre partait.', 'For Apollo, NASA built twin launch pads. One rocket could be made ready while the other left.') },
  { id: 'alliage', name: L('Réservoir en aluminium-lithium', 'Aluminium-lithium tank'), prix: 320, faut: { reservoir: 9 }, apres: 'froid', charge: 0.05, effet: pc(5), text: L('Un alliage plus léger et plus solide. Le réservoir de la navette y a gagné plus de trois tonnes, assez pour bâtir la Station.', 'A lighter, stronger alloy. It took over three tonnes off the Shuttle’s tank, enough to make building the Station possible.') },
  { id: 'retour', name: L('Premier étage réutilisable', 'Reusable first stage'), prix: 380, faut: { ailerons: 8, guidage: 8 }, apres: 'rallumage', effet: L('+25 % d’éclats à chaque mission', '+25% sparks for every mission'), text: L('Le 21 décembre 2015, un premier étage de Falcon 9 est revenu se poser debout, dix minutes après l’avoir quittée. Aujourd’hui, c’est presque la routine.', 'On 21 December 2015 a Falcon 9 first stage came back and landed upright, ten minutes after leaving. Today it is almost routine.') },
  { id: 'plein', name: L('Ravitaillement en orbite', 'Refuelling in orbit'), prix: 480, faut: { capsule: 10, pas: 10 }, apres: 'alliage', charge: 0.12, loin: true, effet: L('+12 % de charge utile au-delà de l’orbite basse', '+12% payload beyond low orbit'), text: L('Quitter la Terre vide presque tout. Refaire le plein là-haut change la suite du voyage : c’est le pari de Starship pour la Lune.', 'Leaving Earth empties almost everything. Filling up again in orbit changes the rest of the trip: that is Starship’s bet for the Moon.') },
];
export const TECHNIQUE = Object.fromEntries(TECHNIQUES.map((t) => [t.id, t]));
export const acquises = (): string[] => read('tech', []);
export const possede = (id: string) => acquises().includes(id);
const niveau = (id: PartId) => lv()[PARTS.findIndex((p) => p.id === id)];
/** Ce qui manque encore avant de pouvoir l'acheter, en clair. Vide : c'est possible, éclats mis à part. */
export const manque = (t: Technique): string[] => [...(t.apres && !possede(t.apres) ? [TECHNIQUE[t.apres].name] : []), ...(Object.entries(t.faut) as [PartId, number][]).filter(([p, n]) => niveau(p) < n).map(([p, n]) => L(`${PARTS.find((x) => x.id === p)!.name} niveau ${n}`, `${PARTS.find((x) => x.id === p)!.name} level ${n}`))];
export const peutTech = (t: Technique) => !possede(t.id) && !manque(t).length && eclats() >= t.prix;
export function acquiert(t: Technique): boolean {
  if (!peutTech(t) || !spend(t.prix)) return false;
  write('tech', [...acquises(), t.id]);
  unlock('tech1');
  if (acquises().length >= TECHNIQUES.length) unlock('techall');
  return true;
}
/** Part de charge utile gagnée à l'atelier : 0,5 % par niveau au-delà du huitième, plus les techniques, plus le carburant fait dans les bases pour les vols lointains. */
export const bonusCharge = (loin: boolean) => lv().reduce((a, n) => a + Math.max(0, n - FORT) * 0.005, 0) + TECHNIQUES.reduce((a, t) => a + (t.charge && possede(t.id) && (loin || !t.loin) ? t.charge : 0), 0) + (loin ? carburant() : 0);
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
/** Des pièces d'une seule sorte, tant que la fusée en a besoin. Ensuite, celles qui manquent. */
export function uneSorte(i: number, n: number): number[] {
  const got: number[] = [];
  for (let k = 0; k < n; k++) { if (lack(i) <= 0) { got.push(...givePieces(1)); continue; } const p = pieces(); p[i]++; write('pieces', p); got.push(i); }
  return got;
}
/** Une victoire rapporte une pièce, un défi du jour gagné en rapporte deux. */
export let lastPieces: number[] = [];
onResult((r: ResultInput) => { lastPieces = r.won ? givePieces(r.daily ? 2 : 1) : []; });
export const pieceText = (l: number[]) => l.map((i) => PARTS[i].one).join(L(' et ', ' and '));

/** Altitude atteinte, en km : de la troposphère au bord du Système solaire. */
export const altitude = (skill: number) => Math.round(12 * 10 ** (0.1 + Math.min(1, power() / 40) * 9.35 * (0.72 + 0.28 * skill)));
export const MARKS: [number, string][] = [
  [12, L('l’altitude des avions de ligne', 'airliner altitude')], [39, L('le saut de Felix Baumgartner', 'Felix Baumgartner’s jump')], [100, L('la frontière de l’espace', 'the edge of space')], [410, L('la Station spatiale', 'the Space Station')], [540, 'Hubble'], [20_200, L('les satellites GPS', 'the GPS satellites')], [35_786, L('l’orbite des satellites de télévision', 'the orbit of TV satellites')], [384_400, L('la Lune', 'the Moon')], [1_500_000, L('le télescope James-Webb', 'the James Webb telescope')],
  [41_000_000, L('Vénus au plus près', 'Venus at its closest')], [55_000_000, L('Mars au plus près', 'Mars at its closest')], [590_000_000, 'Jupiter'], [1_200_000_000, L('Saturne', 'Saturn')], [4_300_000_000, 'Neptune'], [21_400_000_000, 'Voyager 2'], [25_600_000_000, L('Voyager 1, l’objet humain le plus lointain', 'Voyager 1, the farthest human-made object')],
];
