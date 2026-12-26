import { L } from './i18n';
import { givePieces } from './fusee';
import { addEclats, read, spend, unlock, write } from './storage';

/** Deux bases, sur Mars et sur la Lune. Chacune a ses bâtiments et sa réserve, et produit même quand personne ne joue. */
export type Monde = 'mars' | 'lune';
export const MONDES: Monde[] = ['mars', 'lune'];
export type Build = 'solaire' | 'dome' | 'serre' | 'mine' | 'labo' | 'atelier' | 'antenne' | 'piste';
interface Fiche { id: Build; name: string; job: string; price: number; /** Éclats par heure et par niveau. */ gain?: number; fact: string }
const b = (id: Build, name: string, job: string, price: number, fact: string, gain?: number): Fiche => ({ id, name, job, price, fact, gain });
const N: Record<Build, string> = { dome: L('Dôme d’habitation', 'Living dome'), solaire: L('Champ solaire', 'Solar field'), serre: L('Serre', 'Greenhouse'), mine: L('Mine de glace', 'Ice mine'), labo: L('Laboratoire', 'Laboratory'), atelier: L('Atelier', 'Workshop'), antenne: L('Antenne', 'Antenna'), piste: L('Pas de tir', 'Launch pad') };
const heure = (n: number) => L(`+${n} éclats par heure`, `+${n} sparks an hour`);
export const BASES: Record<Monde, { nom: string; site: string; ou: string; plans: Fiche[] }> = {
  mars: {
    nom: L('Base Mars', 'Mars base'), site: 'Arcadia Planitia', ou: L('Arcadia Planitia, une plaine du nord où la glace affleure presque.', 'Arcadia Planitia, a northern plain where ice lies just below the ground.'),
    plans: [
      b('dome', N.dome, heure(4), 60, L('Une vraie maison martienne serait sans doute enterrée : le sol protège mieux des rayons cosmiques que n’importe quel mur.', 'A real Martian house would probably be buried: the ground blocks cosmic rays better than any wall.'), 4),
      b('solaire', N.solaire, heure(3), 40, L('Le Soleil y éclaire deux fois moins que sur Terre, et la poussière recouvre les panneaux. Le vent les nettoie parfois tout seul.', 'Sunlight there is half as strong as on Earth, and dust coats the panels. Sometimes the wind cleans them for free.'), 3),
      b('serre', N.serre, heure(6), 120, L('Des tomates et des radis ont déjà poussé dans une imitation de sol martien. Il faut d’abord en retirer un sel toxique.', 'Tomatoes and radishes have already grown in imitation Martian soil. A toxic salt has to be washed out first.'), 6),
      b('mine', N.mine, heure(9), 220, L('Fondue, toute la glace connue de Mars couvrirait la planète d’une vingtaine de mètres d’eau.', 'Melted, all the known ice on Mars would cover the planet in some twenty metres of water.'), 9),
      b('labo', N.labo, L('+12 % de production, et des analyses plus rapides', '+12% production, and faster analyses'), 180, L('En 2021, l’instrument MOXIE a fabriqué de l’oxygène respirable à partir de l’air martien.', 'In 2021 the MOXIE instrument made breathable oxygen out of Martian air.')),
      b('atelier', N.atelier, L('fabrique des pièces de fusée', 'makes rocket parts'), 200, L('Sur la Station spatiale, une imprimante 3D fabrique déjà des clés et des outils sur place.', 'On the Space Station a 3D printer already makes wrenches and tools on the spot.')),
      b('antenne', N.antenne, L('+2 h de stockage', '+2 h of storage'), 90, L('Un « allô ? » envoyé de Mars met entre 3 et 22 minutes pour arriver. La réponse met autant.', 'A “hello?” sent from Mars takes 3 to 22 minutes to arrive. The answer takes just as long.')),
      b('piste', N.piste, L('des caisses plus souvent', 'more frequent crates'), 260, L('Décoller de Mars demande deux fois moins de vitesse que depuis la Terre : la planète te retient moins.', 'Leaving Mars takes less than half the speed needed on Earth: the planet has a weaker hold on you.')),
    ],
  },
  lune: {
    nom: L('Base Lune', 'Moon base'), site: 'Mons Mouton', ou: L('Mons Mouton, une montagne plate près du pôle Sud, où le Soleil rase l’horizon.', 'Mons Mouton, a flat-topped mountain near the south pole, where the Sun skims the horizon.'),
    plans: [
      b('dome', N.dome, heure(5), 80, L('Sans air ni champ magnétique, rien n’arrête les rayons cosmiques. On prévoit de couvrir les modules de deux ou trois mètres de sol lunaire.', 'With no air and no magnetic field, nothing stops cosmic rays. The plan is to cover modules with two or three metres of lunar soil.'), 5),
      b('solaire', N.solaire, heure(5), 60, L('Sur quelques crêtes du pôle Sud, il fait jour plus de 80 % du temps. Le Soleil reste si bas que les panneaux s’y dressent à la verticale.', 'On a few ridges near the south pole it is daytime more than 80% of the time. The Sun stays so low that panels have to stand upright.'), 5),
      b('serre', N.serre, heure(6), 140, L('En 2022, une petite plante, l’arabette, a poussé dans de vrais échantillons d’Apollo. Lentement, et stressée, mais elle a poussé.', 'In 2022 a small plant, thale cress, grew in real Apollo samples. Slowly, and under stress, but it grew.'), 6),
      b('mine', N.mine, heure(10), 260, L('En 2009, la NASA a fait percuter le cratère Cabeus par un étage de fusée. Le sol soulevé contenait environ 5 % de glace d’eau.', 'In 2009 NASA crashed a rocket stage into Cabeus crater. The soil it threw up held about 5% water ice.'), 10),
      b('labo', N.labo, L('+12 % de production, et des analyses plus rapides', '+12% production, and faster analyses'), 200, L('Les missions Apollo ont rapporté 382 kg de roches. Un tube scellé en 1972 n’a été ouvert qu’en 2022, pour profiter d’instruments modernes.', 'The Apollo missions brought back 382 kg of rock. One tube sealed in 1972 was only opened in 2022, to make use of modern instruments.')),
      b('atelier', N.atelier, L('fabrique des pièces de fusée', 'makes rocket parts'), 220, L('Plus de 40 % du poids du sol lunaire est de l’oxygène, prisonnier des minéraux. En le chauffant très fort, on le libère, et il reste du métal.', 'More than 40% of the weight of lunar soil is oxygen locked in minerals. Heat it hard enough and it comes out, leaving metal behind.')),
      b('antenne', N.antenne, L('+2 h de stockage', '+2 h of storage'), 90, L('Un message met 1,3 seconde pour atteindre la Terre. Près du pôle, elle est si basse que les collines la cachent souvent : d’où les relais en orbite.', 'A message takes 1.3 seconds to reach Earth. Near the pole it sits so low that hills often hide it, which is why relays in orbit are needed.')),
      b('piste', N.piste, L('des caisses plus souvent', 'more frequent crates'), 280, L('Sans air pour la freiner, la poussière soufflée par un atterrisseur file à des centaines de mètres par seconde. Il faut un sol durci et des merlons.', 'With no air to slow it, dust blown by a lander flies off at hundreds of metres per second. You need a hardened pad and earth banks.')),
    ],
  },
};
export const plans = (w: Monde) => BASES[w].plans;
/** Les huit emplacements, communs aux deux mondes. */
export const BUILDS = BASES.mars.plans;
export const TOP = 5;
const [cle, depuis] = [(w: Monde) => (w === 'mars' ? 'base' : 'base:lune'), (w: Monde) => (w === 'mars' ? 'base:at' : 'base:lune:at')];
export const has = (w: Monde = 'mars'): Record<string, number> => read(cle(w), {});
const at = (id: Build, w: Monde) => has(w)[id] ?? 0;
export const price = (id: Build, w: Monde = 'mars') => Math.round(plans(w).find((x) => x.id === id)!.price * ([1, 2, 3.6, 6, 9.5][at(id, w)] ?? 0));
export const rate = (w: Monde = 'mars') => Math.round(plans(w).reduce((n, x) => n + (x.gain ?? 0) * at(x.id, w), 0) * (1 + at('labo', w) * 0.12));
export const hours = (w: Monde = 'mars') => 6 + at('antenne', w) * 2;
export const crew = (w: Monde = 'mars') => (at('dome', w) ? at('dome', w) * 4 + at('serre', w) * 2 : 0);
/** Heures écoulées depuis la dernière récolte, bornées par le stockage. Une horloge reculée ne donne rien, mais ne bloque rien non plus. */
const spent = (w: Monde) => { const t = read(depuis(w), 0); const now = Date.now(); if (!t || t > now + 6e4) return 0; return Math.min(hours(w), Math.max(0, (now - t) / 3_600_000)); };
/** Met la réserve à l'heure à l'ouverture de la base. */
export const reveille = (w: Monde) => { const t = read(depuis(w), 0); if (!t || t > Date.now() + 6e4) write(depuis(w), Date.now()); };
export const stock = (w: Monde = 'mars') => Math.floor(rate(w) * spent(w));
/** Pièces prêtes à l'atelier : une toutes les huit heures au premier niveau. */
export const made = (w: Monde = 'mars') => Math.floor((spent(w) / 8) * at('atelier', w));
export const full = (w: Monde = 'mars') => spent(w) >= hours(w);
const mure = (w: Monde) => stock(w) > 0 && (stock(w) >= rate(w) * hours(w) * 0.5 || made(w) > 0);
export const ready = () => MONDES.some(mure);
export function collect(w: Monde = 'mars'): { eclats: number; pieces: number[] } {
  const n = stock(w); const p = givePieces(made(w)); if (n) addEclats(n); write(depuis(w), Date.now()); return { eclats: n, pieces: p };
}
export function build(id: Build, w: Monde = 'mars'): boolean {
  if (at(id, w) >= TOP || !spend(price(id, w))) return false;
  // Ce qui était déjà produit est rentré avant que le rythme change.
  const n = stock(w); if (n) addEclats(n); const p = made(w); if (p) givePieces(p);
  const x = { ...has(w), [id]: at(id, w) + 1 }; write(cle(w), x); write(depuis(w), Date.now()); unlock('base1'); if (w === 'lune') unlock('baselune');
  if (BUILDS.every((k) => x[k.id])) unlock('baseall'); if (BUILDS.every((k) => x[k.id] >= TOP)) unlock('basemax'); if (MONDES.every((m) => BUILDS.every((k) => has(m)[k.id]))) unlock('basedeux');
  return true;
}
/** Une caisse est livrée de temps en temps près de la base. */
export const crateGap = (w: Monde = 'mars') => (75 - at('piste', w) * 10) * 1000;
export const crateAt = (w: Monde) => (w === 'mars' ? 'crate:at' : 'crate:lune:at');
export function catchCrate(w: Monde = 'mars'): number {
  const n = 12 + Math.floor(Math.random() * 14) + at('piste', w) * 3; addEclats(n); write('crates', read('crates', 0) + 1); if (read('crates', 0) >= 10) unlock('crate10'); return n;
}
