import { L } from './i18n';
import { givePieces, uneSorte } from './fusee';
import { hashString } from './random';
import { num } from './unites';
import { addEclats, read, spend, unlock, write } from './storage';

/** Cinq bases sur cinq mondes. Chacune a ses bâtiments et sa réserve, et produit même quand personne ne joue. */
export type Monde = 'mars' | 'lune' | 'mercure' | 'callisto' | 'titan';
export const MONDES: Monde[] = ['mars', 'lune', 'mercure', 'callisto', 'titan'];
export type Build = 'solaire' | 'dome' | 'serre' | 'mine' | 'labo' | 'atelier' | 'antenne' | 'piste';
interface Fiche { id: Build; name: string; job: string; price: number; /** Éclats par heure et par niveau. */ gain?: number; fact: string }
const b = (id: Build, name: string, job: string, price: number, fact: string, gain?: number): Fiche => ({ id, name, job, price, fact, gain });
const N: Record<Build, string> = { dome: L('Dôme d’habitation', 'Living dome'), solaire: L('Champ solaire', 'Solar field'), serre: L('Serre', 'Greenhouse'), mine: L('Mine de glace', 'Ice mine'), labo: L('Laboratoire', 'Laboratory'), atelier: L('Atelier', 'Workshop'), antenne: L('Antenne', 'Antenna'), piste: L('Pas de tir', 'Launch pad') };
const heure = (n: number) => L(`+${n} éclats par heure`, `+${n} sparks an hour`);
const REACTEUR = L('Réacteur nucléaire', 'Nuclear reactor');
interface Base { nom: string; site: string; ou: string; plans: Fiche[]; /** Ce que le lieu donne plus ou moins bien que Mars. */ force: Partial<Record<Build, number>>; /** Base à fonder : son prix, et le pas de tir d'où part l'expédition. */ fonde?: { prix: number; de: Monde; niveau: number } }
export const BASES: Record<Monde, Base> = {
  mars: {
    nom: L('Base Mars', 'Mars base'), site: 'Arcadia Planitia', ou: L('Arcadia Planitia, une plaine du nord où la glace affleure presque.', 'Arcadia Planitia, a northern plain where ice lies just below the ground.'), force: {},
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
    nom: L('Base Lune', 'Moon base'), site: 'Mons Mouton', ou: L('Mons Mouton, une montagne plate près du pôle Sud, où le Soleil rase l’horizon.', 'Mons Mouton, a flat-topped mountain near the south pole, where the Sun skims the horizon.'), force: { solaire: 1.2, mine: 0.8, serre: 0.8 },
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
  mercure: {
    nom: L('Base Mercure', 'Mercury base'), site: 'Prokofiev', ou: L('Au bord du cratère Prokofiev, près du pôle Nord. Son fond, toujours à l’ombre, garde de la glace.', 'On the rim of Prokofiev crater, near the north pole. Its floor, always in shadow, holds ice.'), force: { solaire: 2, mine: 0.6, serre: 0.6 }, fonde: { prix: 400, de: 'lune', niveau: 2 },
    plans: [
      b('dome', N.dome, heure(6), 110, L('À l’équateur, il fait 430 °C à midi et −180 °C la nuit. Près du pôle, le Soleil rase l’horizon et le sol chauffe bien moins.', 'At the equator it is 430 °C at noon and −180 °C at night. Near the pole the Sun skims the horizon and the ground heats up far less.'), 6),
      b('solaire', N.solaire, heure(9), 90, L('Le Soleil y éclaire près de sept fois plus que sur Terre. La sonde BepiColombo doit même incliner ses panneaux pour ne pas les griller.', 'Sunlight there is nearly seven times stronger than on Earth. The BepiColombo probe even has to tilt its panels so they do not burn.'), 9),
      b('serre', N.serre, heure(6), 200, L('Entre deux levers de Soleil, il se passe 176 jours terrestres. Aucune plante ne tiendrait une nuit pareille : il faut des lampes.', 'There are 176 Earth days between two sunrises. No plant would survive such a night, so lamps are needed.'), 6),
      b('mine', N.mine, heure(12), 340, L('La sonde MESSENGER a confirmé la glace d’eau au fond de Prokofiev, un cratère de 112 kilomètres que le Soleil n’atteint jamais en entier.', 'The MESSENGER probe confirmed water ice on the floor of Prokofiev, a 112-kilometre crater that the Sun never fully reaches.'), 12),
      b('labo', N.labo, '', 280, L('Mercure est presque une boule de fer : son noyau occupe environ 85 % de son rayon. Personne ne sait encore bien pourquoi.', 'Mercury is almost a ball of iron: its core takes up about 85% of its radius. Nobody is quite sure why.')),
      b('atelier', N.atelier, '', 300, L('Avec un simple miroir, un four solaire y fondrait la roche : la lumière est déjà près de sept fois plus forte que chez nous.', 'With a simple mirror, a solar furnace could melt rock there: the light is already nearly seven times stronger than at home.')),
      b('antenne', N.antenne, '', 140, L('Quand Mercure passe derrière le Soleil, plus aucun message ne passe pendant plusieurs jours. La base doit savoir se débrouiller seule.', 'When Mercury goes behind the Sun, no message gets through for several days. The base has to manage on its own.')),
      b('piste', N.piste, '', 380, L('Aucune sonde ne s’est encore posée sur Mercure. MESSENGER s’y est écrasée le 30 avril 2015, à court de carburant.', 'No probe has landed on Mercury yet. MESSENGER crashed there on 30 April 2015, out of fuel.')),
    ],
  },
  callisto: {
    nom: L('Base Callisto', 'Callisto base'), site: 'Valhalla', ou: L('Sur les anneaux de Valhalla, une cible géante gravée dans la glace. Jupiter reste toujours au même endroit, bas sur l’horizon.', 'On the rings of Valhalla, a giant bullseye carved in the ice. Jupiter always hangs in the same spot, low on the horizon.'), force: { solaire: 0.8, mine: 1.6, serre: 0.7 }, fonde: { prix: 700, de: 'mars', niveau: 3 },
    plans: [
      b('dome', N.dome, heure(8), 160, L('En 2003, une étude de la NASA a choisi Callisto pour un équipage de trois personnes, pendant au moins 30 jours : la lune reste hors des pires radiations de Jupiter.', 'In 2003 a NASA study picked Callisto for a crew of three, for at least 30 days: the moon stays clear of Jupiter’s worst radiation.'), 8),
      b('solaire', REACTEUR, heure(8), 150, L('Le Soleil y éclaire 27 fois moins que chez nous. En mars 2018, la NASA a testé un petit réacteur pensé pour ce genre d’endroit : 28 heures d’affilée.', 'Sunlight there is 27 times weaker than at home. In March 2018 NASA tested a small reactor meant for places like this: 28 hours in a row.'), 8),
      b('serre', N.serre, heure(9), 260, L('La nuit y dure plus de huit jours, et même à midi il fait sombre. Tout pousse sous des lampes, avec le courant du réacteur.', 'Night lasts more than eight days, and even noon is dim. Everything grows under lamps, on power from the reactor.'), 9),
      b('mine', N.mine, heure(16), 420, L('Callisto est faite d’environ autant de glace que de roche. L’eau est partout : il suffit de chauffer.', 'Callisto is made of about as much ice as rock. Water is everywhere: you just have to add heat.'), 16),
      b('labo', N.labo, '', 380, L('Sa surface n’a presque pas bougé depuis quatre milliards d’années. La sonde Galileo y a repéré les signes d’un océan salé, loin sous la glace.', 'Its surface has barely changed in four billion years. The Galileo probe found signs of a salty ocean, far beneath the ice.')),
      b('atelier', N.atelier, '', 400, L('Il y fait environ −140 °C. À ce froid, l’acier ordinaire casse comme du verre : il faut d’autres alliages.', 'It is about −140 °C there. In that cold, ordinary steel snaps like glass, so other alloys are needed.')),
      b('antenne', N.antenne, '', 190, L('Un message met entre 33 et 54 minutes pour atteindre la Terre, selon la place des planètes.', 'A message takes 33 to 54 minutes to reach Earth, depending on where the planets are.')),
      b('piste', N.piste, '', 500, L('Le projet de la NASA prévoyait une usine qui changeait la glace en carburant, pour ne pas apporter celui du retour.', 'NASA’s plan included a plant turning ice into fuel, so the return trip’s fuel would not have to be carried.')),
    ],
  },
  titan: {
    nom: L('Base Titan', 'Titan base'), site: 'Ligeia Mare', ou: L('Au sud de la mer de Ligeia, un lac de méthane, sous une brume orange qui ne se lève jamais.', 'South of Ligeia Mare, a sea of methane, under an orange haze that never lifts.'), force: { mine: 1.6, serre: 0.8 }, fonde: { prix: 900, de: 'callisto', niveau: 2 },
    plans: [
      b('dome', N.dome, heure(9), 200, L('L’air y pèse une fois et demie celui de la Terre. Dehors, pas besoin de combinaison gonflée : un masque à oxygène et beaucoup de chauffage suffiraient.', 'The air presses one and a half times as hard as on Earth. Outside you would need no pressure suit: an oxygen mask and plenty of heating would do.'), 9),
      b('solaire', REACTEUR, heure(9), 190, L('La brume et la distance éteignent le Soleil. Dragonfly, le drone que la NASA prépare pour Titan, vivra lui aussi sur une pile nucléaire.', 'Haze and distance dim the Sun. Dragonfly, the drone NASA is preparing for Titan, will also live on a nuclear battery.'), 9),
      b('serre', N.serre, heure(10), 320, L('À midi, il y fait sombre comme au crépuscule. Mais l’air est surtout de l’azote, dont les plantes ont besoin.', 'Noon is as dim as dusk. But the air is mostly nitrogen, which plants need.'), 10),
      b('mine', N.mine, heure(17), 500, L('À −180 °C, la glace est dure comme de la pierre. Les galets photographiés par Huygens en 2005 en sont sans doute faits.', 'At −180 °C, ice is as hard as stone. The pebbles photographed by Huygens in 2005 are probably made of it.'), 17),
      b('labo', N.labo, '', 460, L('Des molécules organiques tombent du ciel depuis très longtemps. C’est un peu la chimie de la Terre d’avant la vie, gardée au congélateur.', 'Organic molecules have been falling from the sky for ages. It is a little like Earth’s chemistry before life, kept in a freezer.')),
      b('atelier', N.atelier, '', 480, L('Titan a des centaines de fois plus d’hydrocarbures liquides que tout le pétrole et le gaz connus sur Terre : de quoi faire du plastique sans fin.', 'Titan has hundreds of times more liquid hydrocarbons than all the known oil and gas on Earth: enough to make plastic forever.')),
      b('antenne', N.antenne, '', 230, L('Un message met plus d’une heure pour atteindre la Terre. Un « allô ? » et sa réponse prennent une demi-matinée.', 'A message takes more than an hour to reach Earth. A “hello?” and its answer use up half a morning.')),
      b('piste', N.piste, '', 600, L('L’air y est quatre fois plus dense que chez nous et on y pèse sept fois moins : c’est l’endroit rêvé pour voler.', 'The air is four times denser than ours and you weigh seven times less: it is the perfect place to fly.')),
    ],
  },
};
export const plans = (w: Monde) => BASES[w].plans;
/** Les huit emplacements, communs à tous les mondes. */
export const BUILDS = BASES.mars.plans;
export const TOP = 5;
const [cle, depuis] = [(w: Monde) => (w === 'mars' ? 'base' : `base:${w}`), (w: Monde) => (w === 'mars' ? 'base:at' : `base:${w}:at`)];
export const has = (w: Monde = 'mars'): Record<string, number> => read(cle(w), {});
const at = (id: Build, w: Monde) => has(w)[id] ?? 0;
/** Bâtiments debout, toutes bases confondues. */
export const debout = () => MONDES.reduce((q, w) => q + Object.keys(has(w)).length, 0);
const prixDe = (id: Build, w: Monde) => plans(w).find((x) => x.id === id)!.price;
export const price = (id: Build, w: Monde = 'mars') => Math.round(prixDe(id, w) * ([1, 2, 3.6, 6, 9.5][at(id, w)] ?? 0));

/* ---------- Fonder une base ---------- */
export const fondee = (w: Monde) => !BASES[w].fonde || Object.keys(has(w)).length > 0;
/** Le pas de tir d'où part l'expédition est-il prêt ? */
export const partir = (w: Monde) => { const f = BASES[w].fonde; return !f || at('piste', f.de) >= f.niveau; };
export function fonde(w: Monde): boolean {
  const f = BASES[w].fonde; if (!f || fondee(w) || !partir(w) || !spend(f.prix)) return false;
  // L'expédition arrive avec de quoi vivre : un premier dôme et de l'énergie.
  write(cle(w), { dome: 1, solaire: 1 }); write(depuis(w), Date.now()); unlock('basefonde'); if (MONDES.every(fondee)) unlock('basecinq'); return true;
}

/* ---------- Équipements : un par bâtiment, à partir du niveau 3 ---------- */
export interface Equipement { nom: string; effet: string }
export const DES = 3;
export const EQUIP: Record<Build, Equipement> = {
  dome: { nom: L('Abri enterré', 'Buried shelter'), effet: L('4 lits de plus, et une éruption solaire n’arrête plus le travail', '4 more beds, and a solar flare no longer stops work') },
  solaire: { nom: L('Batteries', 'Batteries'), effet: L('20 % d’énergie en plus, et une baisse de courant ne gêne plus', '20% more power, and a power drop no longer matters') },
  serre: { nom: L('Lampes à LED', 'LED lamps'), effet: L('30 % de repas en plus', '30% more meals') },
  mine: { nom: L('Usine à carburant', 'Fuel plant'), effet: L('2 % de charge utile en plus pour tes missions lointaines', '2% more payload on your distant missions') },
  labo: { nom: L('Microscope électronique', 'Electron microscope'), effet: L('une place de plus dans la file du laboratoire', 'one more place in the lab queue') },
  atelier: { nom: L('Robot réparateur', 'Repair robot'), effet: L('les incidents durent deux fois moins longtemps', 'incidents last half as long') },
  antenne: { nom: L('Relais en orbite', 'Orbital relay'), effet: L('4 h de stockage en plus, et la météo annoncée un jour avant', '4 more hours of storage, and a one-day weather forecast') },
  piste: { nom: L('Cargo lourd', 'Heavy cargo ship'), effet: L('chaque caisse rapporte deux fois plus', 'each crate is worth twice as much') },
};
const cleEq = (w: Monde) => `base:eq:${w}`;
export const equipes = (w: Monde): string[] => read(cleEq(w), []);
export const equipe = (id: Build, w: Monde) => equipes(w).includes(id);
export const prixEquip = (id: Build, w: Monde) => Math.round((prixDe(id, w) * 2.5) / 5) * 5;
/** Combien de bases ont cet équipement. */
const combien = (id: Build) => MONDES.filter((w) => equipe(id, w)).length;
/** Charge utile gagnée par les missions lointaines grâce au carburant fait sur place. */
export const carburant = () => combien('mine') * 0.02;
export const microscopes = () => combien('labo');

/* ---------- Ce que la base produit et consomme ---------- */
/** Kilowatts pris par niveau. */
const CONSO: Record<Build, number> = { dome: 2, solaire: 0, serre: 2, mine: 3, labo: 1, atelier: 2, antenne: 1, piste: 1 };
/** Bâtiments où il faut quelqu'un, un poste par niveau. Deux postes sont tenus par des robots. */
const POSTES: Build[] = ['serre', 'mine', 'labo', 'atelier'];
const TERRE = 4;
const donne = (id: Build, n: number, w: Monde, eq: boolean) => { const f = BASES[w].force[id] ?? 1; return id === 'solaire' ? Math.round(12 * n * f * (eq ? 1.2 : 1)) : id === 'dome' ? n * 4 + (eq ? 4 : 0) : Math.floor(4 * n * f * (eq ? 1.3 : 1)); };
export interface Bilan { kw: number; conso: number; lits: number; repas: number; eau: number; crew: number; postes: number; /** Part de la production vraiment obtenue, de 0,25 à 1. */ k: number; /** Le bâtiment à agrandir pour aller plus vite. */ manque: Build | null; brut: number }
/** L'état d'une base. `n` permet d'essayer un niveau avant de payer. */
export function bilan(w: Monde, n: Record<string, number> = has(w)): Bilan {
  const v = (id: Build) => n[id] ?? 0; const r = recu(w);
  const kw = TERRE + donne('solaire', v('solaire'), w, equipe('solaire', w)); const conso = BUILDS.reduce((q, b2) => q + CONSO[b2.id] * v(b2.id), 0);
  const lits = donne('dome', v('dome'), w, equipe('dome', w) && v('dome') > 0); const repas = TERRE + donne('serre', v('serre'), w, equipe('serre', w)) + r.repas; const eau = TERRE + donne('mine', v('mine'), w, false) + r.eau;
  const crew2 = Math.min(lits, repas, eau); const postes = Math.max(0, POSTES.reduce((q, id) => q + v(id), 0) - 2);
  const [ke, kb] = [conso ? Math.min(1, kw / conso) : 1, postes ? Math.min(1, crew2 / postes) : 1]; const k = Math.max(0.25, Math.min(ke, kb));
  const manque: Build | null = ke >= 1 && kb >= 1 ? null : ke <= kb ? 'solaire' : crew2 === lits ? 'dome' : crew2 === repas ? 'serre' : 'mine';
  const brut = plans(w).reduce((q, x) => q + (x.gain ?? 0) * v(x.id), 0) * (1 + v('labo') * 0.12);
  return { kw, conso, lits, repas, eau, crew: crew2, postes, k, manque, brut };
}
export const rate = (w: Monde = 'mars', n?: Record<string, number>) => { const x = bilan(w, n); return Math.round(x.brut * x.k); };
export const hours = (w: Monde = 'mars') => 6 + at('antenne', w) * 2 + (equipe('antenne', w) ? 4 : 0);
export const crew = (w: Monde = 'mars') => bilan(w).crew;
/** Ce que le niveau suivant change vraiment, en chiffres : avant, après. */
export function gain(id: Build, w: Monde): { quoi: string; de: string; a: string }[] {
  const n = at(id, w); if (n >= TOP) return []; const x = has(w); const y = { ...x, [id]: n + 1 }; const [p, q] = [bilan(w, x), bilan(w, y)]; const l: { quoi: string; de: string; a: string }[] = [];
  const met = (quoi: string, a: number, c: number, u = '') => l.push({ quoi, de: `${a}${u}`, a: `${c}${u}` });
  if (id === 'solaire') met(L('Énergie', 'Power'), p.kw, q.kw, ' kW'); if (id === 'dome') met(L('Lits', 'Beds'), p.lits, q.lits); if (id === 'serre') met(L('Repas pour', 'Meals for'), p.repas, q.repas); if (id === 'mine') met(L('Eau pour', 'Water for'), p.eau, q.eau);
  if (id === 'labo') met(L('Bonus de production', 'Production bonus'), n * 12, n * 12 + 12, L(' %', '%')); if (id === 'atelier') { const d = (k: number) => (k ? L(`une toutes les ${num(8 / k, 1)} h`, `one every ${num(8 / k, 1)} h`) : L('aucune', 'none')); l.push({ quoi: L('Pièces de fusée', 'Rocket parts'), de: d(n), a: d(n + 1) }); }
  if (id === 'antenne') met(L('Stockage', 'Storage'), hours(w), hours(w) + 2, ' h'); if (id === 'piste') met(L('Une caisse toutes les', 'A crate every'), crateGap(w) / 1000, crateGap(w) / 1000 - 10, ' s');
  const [a, c] = [rate(w, x), rate(w, y)]; if (a !== c) met(L('Éclats par heure', 'Sparks an hour'), a, c); return l;
}
export const besoin = (id: Build) => [CONSO[id] ? `${CONSO[id]} kW` : '', POSTES.includes(id) ? L('une personne', 'one person') : ''].filter(Boolean).join(L(' et ', ' and '));

/* ---------- Lignes de ravitaillement ---------- */
export const LIGNE = 2;
export const lignes = (): Partial<Record<Monde, Monde>> => read('base:lignes', {});
/** Ce qu'une base produit en trop : de quoi nourrir et abreuver d'autres équipages. */
export const surplus = (w: Monde) => { const n = has(w); const lits = donne('dome', n.dome ?? 0, w, equipe('dome', w) && !!n.dome); return { repas: Math.max(0, TERRE + donne('serre', n.serre ?? 0, w, equipe('serre', w)) - lits), eau: Math.max(0, TERRE + donne('mine', n.mine ?? 0, w, false) - lits) }; };
export const peutEnvoyer = (w: Monde) => at('piste', w) >= LIGNE;
function recu(w: Monde) { const l = lignes(); let [repas, eau] = [0, 0]; for (const de of MONDES) if (l[de] === w && de !== w && peutEnvoyer(de)) { const s = surplus(de); repas += s.repas; eau += s.eau; } return { repas, eau }; }
export function relie(de: Monde, vers: Monde | null) {
  if (de === vers || !peutEnvoyer(de)) return; rentreLes(de); if (vers) rentre(vers); const l = { ...lignes() }; if (vers) l[de] = vers; else delete l[de]; write('base:lignes', l); if (vers && surplus(de).repas + surplus(de).eau > 0) unlock('baseligne');
}

/* ---------- Incidents ---------- */
interface Alea { nom: string; texte: string; /** L'équipement qui protège. */ pare: Build }
export const ALEAS: Record<Monde, Alea> = {
  mars: { nom: L('Tempête de poussière', 'Dust storm'), texte: L('Le ciel s’assombrit et les panneaux ne donnent presque plus rien. En 2018, une tempête comme celle-ci a fait taire le rover Opportunity.', 'The sky darkens and the panels give almost nothing. In 2018 a storm like this silenced the Opportunity rover.'), pare: 'solaire' },
  lune: { nom: L('Éruption solaire', 'Solar flare'), texte: L('Des particules arrivent du Soleil, et rien ne les arrête ici. Tout le monde rentre à l’abri.', 'Particles are streaming in from the Sun, and nothing stops them here. Everyone takes shelter.'), pare: 'dome' },
  mercure: { nom: L('Éruption solaire', 'Solar flare'), texte: L('Si près du Soleil, l’alerte ne laisse que quelques minutes. Le travail s’arrête dehors.', 'This close to the Sun, the warning gives only minutes. Outside work stops.'), pare: 'dome' },
  callisto: { nom: L('Baisse du réacteur', 'Reactor dip'), texte: L('Un radiateur givré : le réacteur tourne au ralenti le temps de le dégager.', 'A radiator has iced over: the reactor runs slow until it is cleared.'), pare: 'solaire' },
  titan: { nom: L('Pluie de méthane', 'Methane rain'), texte: L('De grosses gouttes tombent au ralenti et noient les chemins. Les véhicules restent garés, sauf si l’on a pu tout rentrer à temps.', 'Large drops fall in slow motion and flood the tracks. Vehicles stay parked, unless everything could be brought in beforehand.'), pare: 'antenne' },
};
const [HEURE, JOUR] = [3_600_000, 86_400_000]; const PERTE = 0.5;
/** L'incident d'un jour donné, toujours le même pour une base et un jour. */
function alea(w: Monde, jour: number): [number, number] | null { const h = hashString(`alea-${w}-${jour}`); if (h % 100 >= 55) return null; const s = jour * JOUR + (h % 17) * HEURE; const e = s + (3 + ((h >>> 8) % 4)) * HEURE * (equipe('atelier', w) ? 0.5 : 1); const stop = read(`base:stop:${w}`, 0); return [s, stop > s && stop < e ? stop : e]; }
const pare = (w: Monde) => equipe(ALEAS[w].pare, w);
/** L'incident en cours, ou le prochain si un relais en orbite le voit venir. */
export function incident(w: Monde): { debut: number; fin: number; actif: boolean; pare: boolean } | null {
  if (!fondee(w) || !rate(w)) return null; const now = Date.now(); const j = Math.floor(now / JOUR);
  for (const d of [j - 1, j, j + 1]) { const a = alea(w, d); if (!a || a[1] <= now) continue; const actif = a[0] <= now; if (!actif && (!equipe('antenne', w) || a[0] - now > JOUR)) continue; return { debut: a[0], fin: a[1], actif, pare: pare(w) }; } return null;
}
export const SECOURS = 4;
/** Une équipe de quatre sort réparer : l'incident s'arrête tout de suite. */
export function repare(w: Monde): boolean { const i = incident(w); if (!i?.actif || i.pare || crew(w) < SECOURS) return false; write(`base:stop:${w}`, Date.now()); unlock('basepanne'); return true; }

/* ---------- Réserve et récolte ---------- */
/** Heures écoulées depuis la dernière récolte, bornées par le stockage. Une horloge reculée ne donne rien, mais ne bloque rien non plus. */
const spent = (w: Monde) => { const t = read(depuis(w), 0); const now = Date.now(); if (!t || t > now + 6e4) return 0; return Math.min(hours(w), Math.max(0, (now - t) / HEURE)); };
/** Heures de travail perdues à cause des incidents, sur la même période. */
function perdu(w: Monde): number { const h = spent(w); if (!h || pare(w)) return 0; const a = read(depuis(w), 0); const b2 = a + h * HEURE; let q = 0; for (let j = Math.floor(a / JOUR) - 1; j <= Math.floor(b2 / JOUR); j++) { const x = alea(w, j); if (x) q += Math.max(0, Math.min(b2, x[1]) - Math.max(a, x[0])); } return (q / HEURE) * PERTE; }
/** Met la réserve à l'heure à l'ouverture de la base. */
export const reveille = (w: Monde) => { const t = read(depuis(w), 0); if (!t || t > Date.now() + 6e4) write(depuis(w), Date.now()); };
export const stock = (w: Monde = 'mars') => Math.floor(rate(w) * Math.max(0, spent(w) - perdu(w)));
/** Pièces prêtes à l'atelier : une toutes les huit heures au premier niveau. */
export const made = (w: Monde = 'mars') => Math.floor((spent(w) / 8) * at('atelier', w));
export const full = (w: Monde = 'mars') => spent(w) >= hours(w);
const mure = (w: Monde) => stock(w) > 0 && (stock(w) >= rate(w) * hours(w) * 0.5 || made(w) > 0);
export const ready = () => MONDES.some(mure);
/** La pièce que l'atelier fabrique : au choix dès son niveau 2, sinon selon ce qui manque. */
export const CHOIX = 2;
export const sorte = (w: Monde) => (at('atelier', w) >= CHOIX ? read<number>(`base:sorte:${w}`, -1) : -1);
export const fabrique = (w: Monde, i: number) => write(`base:sorte:${w}`, i);
const pieces = (w: Monde) => { const n = made(w); const i = sorte(w); return !n ? [] : i < 0 ? givePieces(n) : uneSorte(i, n); };
export function collect(w: Monde = 'mars'): { eclats: number; pieces: number[] } {
  const n = stock(w); const p = pieces(w); if (n) addEclats(n); write(depuis(w), Date.now()); return { eclats: n, pieces: p };
}
/** Ce qui était déjà produit est rentré avant que le rythme change. */
function rentre(w: Monde) { if (rate(w) || made(w)) collect(w); }
/** Une base et celle qu'elle ravitaille : les seules dont le rythme change. */
const rentreLes = (w: Monde) => { rentre(w); const v = lignes()[w]; if (v) rentre(v); };
export function build(id: Build, w: Monde = 'mars'): boolean {
  if (at(id, w) >= TOP || !fondee(w) || !spend(price(id, w))) return false;
  rentreLes(w);
  const x = { ...has(w), [id]: at(id, w) + 1 }; write(cle(w), x); write(depuis(w), Date.now()); unlock('base1'); if (w === 'lune') unlock('baselune');
  const huit = (m: Monde) => BUILDS.every((k) => has(m)[k.id]);
  if (huit(w)) unlock('baseall'); if (BUILDS.every((k) => x[k.id] >= TOP)) unlock('basemax'); if (huit('mars') && huit('lune')) unlock('basedeux'); if (MONDES.every(huit)) unlock('base40');
  return true;
}
export function installe(id: Build, w: Monde): boolean {
  if (at(id, w) < DES || equipe(id, w) || !spend(prixEquip(id, w))) return false;
  rentreLes(w); write(cleEq(w), [...equipes(w), id]); unlock('baseequip'); if (equipes(w).length >= BUILDS.length) unlock('baseequip8'); return true;
}

/* ---------- Objectifs ---------- */
export interface Jalon { id: string; nom: string; prix: number; fait: (w: Monde) => boolean }
/** Cinq étapes par base, à toucher une seule fois. */
export const JALONS: Jalon[] = [
  { id: 'huit', nom: L('Loger, nourrir et abreuver 8 personnes', 'House, feed and water 8 people'), prix: 60, fait: (w) => crew(w) >= 8 },
  { id: 'plein', nom: L('Faire tourner six bâtiments à plein régime', 'Run six buildings at full speed'), prix: 100, fait: (w) => Object.keys(has(w)).length >= 6 && bilan(w).k >= 1 },
  { id: 'ligne', nom: L('Envoyer des vivres ou de l’eau à une autre base', 'Send food or water to another base'), prix: 120, fait: (w) => { const v = lignes()[w]; const s = surplus(w); return !!v && fondee(v) && peutEnvoyer(w) && s.repas + s.eau > 0; } },
  { id: 'trois', nom: L('Installer trois équipements', 'Install three pieces of equipment'), prix: 150, fait: (w) => equipes(w).length >= 3 },
  { id: 'ville', nom: L('Faire vivre 20 personnes', 'Keep 20 people alive'), prix: 250, fait: (w) => crew(w) >= 20 },
];
const touches = (): string[] => read('base:jalons', []);
export const touche = (j: Jalon, w: Monde) => touches().includes(`${w}:${j.id}`);
export function empoche(j: Jalon, w: Monde): boolean { if (touche(j, w) || !j.fait(w)) return false; write('base:jalons', [...touches(), `${w}:${j.id}`]); addEclats(j.prix); return true; }

/** Une caisse est livrée de temps en temps près de la base. */
export const crateGap = (w: Monde = 'mars') => (75 - at('piste', w) * 10) * 1000;
export const crateAt = (w: Monde) => (w === 'mars' ? 'crate:at' : `crate:${w}:at`);
export function catchCrate(w: Monde = 'mars'): number {
  const n = (12 + Math.floor(Math.random() * 14) + at('piste', w) * 3) * (equipe('piste', w) ? 2 : 1); addEclats(n); write('crates', read('crates', 0) + 1); if (read('crates', 0) >= 10) unlock('crate10'); return n;
}
