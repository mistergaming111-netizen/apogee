import { AL, ASTRE, type Astre } from '../lib/astres';
import { L } from '../lib/i18n';
import type { BodyId } from '../lib/orbites';

/** Les destinations de l'Univers en 3D : vraies coordonnées célestes, vraies distances, vraies tailles. */
export type Forme = 'planete' | 'disque' | 'etoile' | 'image' | 'trou' | 'galaxie' | 'fond' | 'rien';
export type Rayon = 'sys' | 'etoiles' | 'exo' | 'nebuleuses' | 'trous' | 'galaxies';
export interface Lieu {
  id: string; name: string; forme: Forme; rayon: Rayon;
  /** Rayon en km. */
  r: number;
  /** Ascension droite et déclinaison en degrés, distance en années-lumière. Absents dans le Système solaire. */
  sky?: [number, number, number];
  body?: BodyId;
  /** Lune : planète, demi-grand axe en km, longitude à J2000 et mouvement par jour, en degrés. */
  moon?: [BodyId, number, number, number];
  /** Trou noir : éclat du disque et teinte. */
  hot?: [number, number];
  t: number;
}
export const RAYONS: { id: Rayon; name: string }[] = [
  { id: 'sys', name: L('Système solaire', 'Solar System') }, { id: 'etoiles', name: L('Étoiles', 'Stars') }, { id: 'exo', name: L('Exoplanètes', 'Exoplanets') },
  { id: 'nebuleuses', name: L('Nébuleuses et amas', 'Nebulae and clusters') }, { id: 'trous', name: L('Trous noirs et étoiles mortes', 'Black holes and dead stars') }, { id: 'galaxies', name: L('Galaxies et confins', 'Galaxies and beyond') },
];
const mk = (id: string, rayon: Rayon, forme: Forme, more: Partial<Lieu> = {}): Lieu => { const a: Astre = ASTRE[id]; return { id, rayon, forme, name: a.name, r: a.r, t: a.t ?? 5000, ...more }; };
const sky = (id: string, rayon: Rayon, forme: Forme, ra: number, de: number, d?: number, more: Partial<Lieu> = {}) => mk(id, rayon, forme, { sky: [ra, de, d ?? ASTRE[id].d], ...more });
const J = 8_544.5; // jours entre l'époque des lunes de Jupiter et J2000
const S = (id: string, ra: number, de: number, d?: number) => sky(id, 'etoiles', 'etoile', ra, de, d);
const X = (id: string, ra: number, de: number) => sky(id, 'exo', 'image', ra, de);
const N = (id: string, ra: number, de: number) => sky(id, 'nebuleuses', 'image', ra, de);
export const LIEUX: Lieu[] = [
  mk('soleil', 'sys', 'etoile'),
  ...(['mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune'] as BodyId[]).map((b) => mk(b, 'sys', 'planete', { body: b })),
  mk('lune', 'sys', 'planete', { moon: ['terre', 384_400, 218.316, 13.176396] }),
  mk('ceres', 'sys', 'disque', { body: 'ceres' }), mk('bennu', 'sys', 'disque', { body: 'bennu' }), mk('pluton', 'sys', 'disque', { body: 'pluton' }),
  mk('io', 'sys', 'disque', { moon: ['jupiter', 421_800, 106.077 + 203.48895579 * J, 203.48895579] }), mk('europe', 'sys', 'disque', { moon: ['jupiter', 671_100, 175.732 + 101.374724735 * J, 101.374724735] }),
  mk('ganymede', 'sys', 'disque', { moon: ['jupiter', 1_070_400, 120.559 + 50.317609207 * J, 50.317609207] }), mk('callisto', 'sys', 'disque', { moon: ['jupiter', 1_882_700, 84.445 + 21.571071177 * J, 21.571071177] }),
  mk('titan', 'sys', 'disque', { moon: ['saturne', 1_221_870, 120, 22.5769768] }),
  mk('voyager', 'sys', 'image', { sky: [258.1, 12.4, (170 * 1.495978707e8) / AL] }),
  S('proxima', 217.43, -62.68), S('alphacen', 219.9, -60.83), S('barnard', 269.45, 4.69), S('luhman', 162.33, -53.32), S('sirius', 101.287, -16.716), S('vega', 279.235, 38.784), S('altair', 297.696, 8.868), S('arcturus', 213.915, 19.182), S('aldebaran', 68.98, 16.509), S('polaris', 37.95, 89.264), S('algol', 47.042, 40.956), S('mira', 34.837, -2.977), S('antares', 247.352, -26.432), S('betelgeuse', 88.793, 7.407), S('rigel', 78.634, -8.202), S('tabby', 301.564, 44.457), S('etacarinae', 161.265, -59.684), S('stephenson', 279.76, -6.08),
  X('proximab', 217.43, -62.681), X('trappist', 346.622, -5.041), X('pegase', 344.367, 20.769), X('verre', 300.182, 22.711), X('cancri', 133.149, 28.331), X('fer', 26.633, 2.7), X('noire', 286.808, 49.316), X('kelt', 307.86, 39.939), X('tatooine', 289.076, 51.757), X('kepler452', 296.004, 44.278), X('k218', 172.56, 7.588), X('glouton', 97.636, 29.672), X('kepler186', 298.653, 43.955), X('hoth', 268.578, -30.644), X('poltergeist', 195.013, 12.682),
  N('pleiades', 56.75, 24.117), N('orion', 83.822, -5.391), N('cheval', 85.246, -2.458), N('helice', 337.411, -20.837), N('chat', 269.639, 66.633), N('papillon', 258.435, -37.105), N('piliers', 274.7, -13.807), N('rosette', 97.95, 4.95), N('crabe', 83.633, 22.014), N('carene', 160.89, -59.87), N('omega', 201.697, -47.48),
  sky('gaia', 'trous', 'trou', 262.171, -0.581, undefined, { hot: [0, 0] }), sky('cygnus', 'trous', 'trou', 299.59, 35.202, undefined, { hot: [1.1, 1] }), sky('sgra', 'trous', 'trou', 266.417, -29.008, undefined, { hot: [0.55, 0.25] }), sky('m87', 'trous', 'trou', 187.706, 12.391, undefined, { hot: [0.9, 0.2] }), sky('quasar', 'trous', 'trou', 187.278, 2.052, 2.14e9, { hot: [1.5, 0.8] }), sky('oj287', 'trous', 'trou', 133.704, 20.109, 4e9, { hot: [1.2, 0.6] }), sky('phoenix', 'trous', 'trou', 356.183, -42.72, 7.2e9, { hot: [1, 0.4] }), sky('ton618', 'trous', 'trou', 187.104, 31.477, 1.82e10, { hot: [1.6, 0.7] }),
  sky('vela', 'trous', 'image', 128.836, -45.176), sky('magnetar', 'trous', 'image', 272.164, -20.411), sky('lgm', 'trous', 'image', 290.437, 21.884), sky('sn1987', 'trous', 'image', 83.867, -69.27),
  mk('voielactee', 'galaxies', 'galaxie', { sky: [266.417, -29.008, 26_700] }),
  ...([['magellan', 80.894, -69.756], ['andromede', 10.685, 41.269], ['cigare', 148.968, 69.68], ['tourbillon', 202.47, 47.195], ['sombrero', 189.998, -11.623], ['roue', 9.421, -33.716], ['hoag', 229.312, 21.585], ['ic1101', 227.733, 5.744]] as [string, number, number][]).map(([id, a, d]) => sky(id, 'galaxies', 'image', a, d)),
  sky('earendel', 'galaxies', 'image', 24.347, -8.463, 2.8e10, { r: 20_000 * AL }), sky('gnz11', 'galaxies', 'image', 189.106, 62.242, 3.2e10), sky('jades', 'galaxies', 'image', 53.083, -27.856, 3.38e10),
  mk('fond', 'galaxies', 'fond'),
];
export const LIEU: Record<string, Lieu> = Object.fromEntries(LIEUX.map((l) => [l.id, l]));
export const start = (l: Lieu) => (l.forme === 'trou' ? l.r * (l.id === 'gaia' ? 11 : 24) : l.forme === 'galaxie' ? 9.5e4 * AL * 1.5 : l.forme === 'fond' ? 1.35e11 * AL : l.id === 'saturne' ? l.r * 7 : l.forme === 'image' ? l.r * 3.1 : l.r * 4.2);
export const closest = (l: Lieu) => (l.forme === 'trou' ? l.r * 3.4 : l.forme === 'image' ? l.r * 1.1 : l.forme === 'galaxie' ? 2_000 * AL : l.forme === 'fond' ? 1e10 * AL : l.r * 1.25);

/** Repères affichés pendant qu'on s'éloigne, du sol terrestre à l'horizon de l'Univers. Largeur de vue en km. */
export const REPERES: [number, string][] = [
  [4e4, L('La Terre, éclairée comme elle l’est en ce moment. L’atmosphère n’est pas plus épaisse qu’une peau de pomme.', 'Earth, lit just as it is right now. The atmosphere is no thicker than an apple’s skin.')],
  [3e6, L('L’orbite de la Lune. Aucun être humain n’est jamais allé au-delà.', 'The Moon’s orbit. No human has ever gone beyond it.')],
  [9e8, L('Les quatre planètes rocheuses. La lumière du Soleil met huit minutes à atteindre la Terre.', 'The four rocky planets. Sunlight takes eight minutes to reach Earth.')],
  [1.4e10, L('Jusqu’à Neptune. Voyager 2 a mis douze ans pour y arriver.', 'Out to Neptune. Voyager 2 took twelve years to get there.')],
  [2e12, L('Voyager 1, l’objet le plus lointain jamais envoyé, est resté dans ce petit point.', 'Voyager 1, the farthest thing we have ever sent, is still inside that small dot.')],
  [2e14, L('Vingt années-lumière. Chaque point est une vraie étoile, à sa vraie place.', 'Twenty light-years. Every dot is a real star, in its real place.')],
  [2e16, L('Les étoiles visibles à l’œil nu tiennent presque toutes ici, dans notre banlieue.', 'Nearly every star you can see with the naked eye is here, in our suburb.')],
  [3e18, L('La Voie lactée : 100 000 années-lumière et plus de 100 milliards d’étoiles. Sa forme vient d’un modèle, car personne ne l’a vue du dehors.', 'The Milky Way: 100,000 light-years and over 100 billion stars. Its shape comes from a model, as nobody has seen it from outside.')],
  [8e19, L('Andromède, notre grande voisine. Sa lumière est partie avant les premiers humains.', 'Andromeda, our big neighbour. Its light left before the first humans.')],
  [1.2e22, L('Chaque point est maintenant une galaxie entière. Elles dessinent des filaments et des vides.', 'Every dot is now a whole galaxy. They trace out filaments and voids.')],
  [4e23, L('Au-delà de ce relevé, on compte jusqu’à deux mille milliards de galaxies, encore à cartographier.', 'Beyond this survey lie up to two trillion galaxies, still to be mapped.')],
  [9e30, L('La limite de l’Univers observable. Ces taches sont la plus vieille lumière qui existe, émise 380 000 ans après le Big Bang.', 'The edge of the observable Universe. These patches are the oldest light there is, released 380,000 years after the Big Bang.')],
];
