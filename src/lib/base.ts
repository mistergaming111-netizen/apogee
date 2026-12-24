import { L } from './i18n';
import { givePieces } from './fusee';
import { addEclats, read, spend, unlock, write } from './storage';

/** La base martienne : elle produit des éclats même quand personne ne joue. */
export type Build = 'solaire' | 'dome' | 'serre' | 'mine' | 'labo' | 'atelier' | 'antenne' | 'piste';
export const BUILDS: { id: Build; name: string; job: string; fact: string; price: number }[] = [
  { id: 'dome', name: L('Dôme d’habitation', 'Living dome'), job: L('+4 éclats par heure', '+4 sparks an hour'), price: 60, fact: L('Une vraie maison martienne serait sans doute enterrée : le sol protège mieux des rayons cosmiques que n’importe quel mur.', 'A real Martian house would probably be buried: the ground blocks cosmic rays better than any wall.') },
  { id: 'solaire', name: L('Champ solaire', 'Solar field'), job: L('+3 éclats par heure', '+3 sparks an hour'), price: 40, fact: L('Le Soleil y éclaire deux fois moins que sur Terre, et la poussière recouvre les panneaux. Le vent les nettoie parfois tout seul.', 'Sunlight there is half as strong as on Earth, and dust coats the panels. Sometimes the wind cleans them for free.') },
  { id: 'serre', name: L('Serre', 'Greenhouse'), job: L('+6 éclats par heure', '+6 sparks an hour'), price: 120, fact: L('Des tomates et des radis ont déjà poussé dans une imitation de sol martien. Il faut d’abord en retirer un sel toxique.', 'Tomatoes and radishes have already grown in imitation Martian soil. A toxic salt has to be washed out first.') },
  { id: 'mine', name: L('Mine de glace', 'Ice mine'), job: L('+9 éclats par heure', '+9 sparks an hour'), price: 220, fact: L('Fondue, toute la glace connue de Mars couvrirait la planète d’une vingtaine de mètres d’eau.', 'Melted, all the known ice on Mars would cover the planet in some twenty metres of water.') },
  { id: 'labo', name: L('Laboratoire', 'Laboratory'), job: L('+12 % de production', '+12% production'), price: 180, fact: L('En 2021, l’instrument MOXIE a fabriqué de l’oxygène respirable à partir de l’air martien.', 'In 2021 the MOXIE instrument made breathable oxygen out of Martian air.') },
  { id: 'atelier', name: L('Atelier', 'Workshop'), job: L('fabrique des pièces de fusée', 'makes rocket parts'), price: 200, fact: L('Sur la Station spatiale, une imprimante 3D fabrique déjà des clés et des outils sur place.', 'On the Space Station a 3D printer already makes wrenches and tools on the spot.') },
  { id: 'antenne', name: L('Antenne', 'Antenna'), job: L('+2 h de stockage', '+2 h of storage'), price: 90, fact: L('Un « allô ? » envoyé de Mars met entre 3 et 22 minutes pour arriver. La réponse met autant.', 'A “hello?” sent from Mars takes 3 to 22 minutes to arrive. The answer takes just as long.') },
  { id: 'piste', name: L('Pas de tir', 'Launch pad'), job: L('des caisses plus souvent', 'more frequent crates'), price: 260, fact: L('Décoller de Mars demande deux fois moins de vitesse que depuis la Terre : la planète te retient moins.', 'Leaving Mars takes less than half the speed needed on Earth: the planet has a weaker hold on you.') },
];
export const TOP = 5;
export const has = (): Record<string, number> => read('base', {});
const at = (id: Build) => has()[id] ?? 0;
export const price = (id: Build) => Math.round(BUILDS.find((b) => b.id === id)!.price * ([1, 2, 3.6, 6, 9.5][at(id)] ?? 0));
export const rate = () => Math.round((at('dome') * 4 + at('solaire') * 3 + at('serre') * 6 + at('mine') * 9) * (1 + at('labo') * 0.12));
export const hours = () => 6 + at('antenne') * 2;
export const crew = () => (at('dome') ? at('dome') * 4 + at('serre') * 2 : 0);
const since = () => read('base:at', Date.now());
const spent = () => Math.min(hours(), Math.max(0, (Date.now() - since()) / 3_600_000));
export const stock = () => Math.floor(rate() * spent());
/** Pièces prêtes à l'atelier : une toutes les huit heures au premier niveau. */
export const made = () => Math.floor((spent() / 8) * at('atelier'));
export const full = () => spent() >= hours();
export const ready = () => stock() > 0 && (stock() >= rate() * hours() * 0.5 || made() > 0);
export function collect(): { eclats: number; pieces: number[] } {
  const n = stock();
  const p = givePieces(made());
  if (n) addEclats(n);
  write('base:at', Date.now());
  return { eclats: n, pieces: p };
}
export function build(id: Build): boolean {
  if (at(id) >= TOP || !spend(price(id))) return false;
  if (rate() || at('atelier')) { const n = stock(); if (n) addEclats(n); }
  const b = { ...has(), [id]: at(id) + 1 };
  write('base', b);
  write('base:at', Date.now());
  unlock('base1');
  if (BUILDS.every((x) => b[x.id])) unlock('baseall');
  if (BUILDS.every((x) => b[x.id] >= TOP)) unlock('basemax');
  return true;
}
/** Caisse larguée de temps en temps au-dessus de la base. */
export const crateGap = () => (75 - at('piste') * 10) * 1000;
export function catchCrate(): number {
  const n = 12 + Math.floor(Math.random() * 14) + at('piste') * 3;
  addEclats(n);
  write('crates', read('crates', 0) + 1);
  if (read('crates', 0) >= 10) unlock('crate10');
  return n;
}
