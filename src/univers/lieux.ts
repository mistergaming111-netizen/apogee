import raw from '../data/lieux.txt?raw';
import { AL, ASTRE, type Astre, type Kind } from '../lib/astres';
import { L } from '../lib/i18n';
import type { BodyId } from '../lib/orbites';
import { ENGINS, type Orbe } from './engins';
import { DUO, PLANETE, SYSTEMES } from './systemes';
import type { Volume } from './volumes';
import { SURFACES } from './surfaces';
import { finesse } from './nappes';

/** Les destinations de l'Univers en 3D : vraies coordonnées célestes, vraies distances, vraies tailles. */
export type Forme = 'planete' | 'monde' | 'engin' | 'disque' | 'etoile' | 'image' | 'trou' | 'galaxie' | 'fond' | 'rien';
export type Rayon = 'sys' | 'engins' | 'etoiles' | 'exo' | 'nebuleuses' | 'trous' | 'galaxies';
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
  /** Système planétaire d'une autre étoile, et place dedans : planète, étoile centrale ou seconde étoile. */
  sys?: string; role?: 'planete' | 'etoile' | 'duo';
  both: [string, string];
  /** Orbite képlérienne, ou position et vitesse d'une sonde qui quitte le Soleil. */
  orbe?: Orbe; fuite?: number[]; halo?: [number, number];
  /** Photo en relief : quantité de gaz autour, profondeur, inclinaison du disque. */
  relief?: [number, number, number];
  /** Vrai volume : on peut en faire le tour et y voler. */
  vol?: Volume;
  /** Région sans image en vol : les vraies galaxies y sont déjà dessinées une à une. */
  nue?: true;
  /** Mission à réussir pour que l'engin apparaisse. */
  mine?: string;
  /** Lieu propre à la vue 3D : genre et explication. */
  kind?: Kind | 'rest' | 'disc'; fact?: string;
  /** Étoile à neutrons : faisceaux et champ magnétique. */
  pulsar?: boolean;
}
export const RAYONS: { id: Rayon; name: string }[] = [
  { id: 'sys', name: L('Système solaire', 'Solar System') }, { id: 'engins', name: L('Sondes et stations', 'Probes and stations') }, { id: 'etoiles', name: L('Étoiles', 'Stars') }, { id: 'exo', name: L('Autres systèmes', 'Other systems') },
  { id: 'nebuleuses', name: L('Nébuleuses et amas', 'Nebulae and clusters') }, { id: 'trous', name: L('Trous noirs et étoiles mortes', 'Black holes and dead stars') }, { id: 'galaxies', name: L('Galaxies et confins', 'Galaxies and beyond') },
];
const mk = (id: string, rayon: Rayon, forme: Forme, more: Partial<Lieu> = {}): Lieu => { const a: Astre = ASTRE[id]; return { id, rayon, forme, name: a.name, r: a.r, t: a.t ?? 5000, both: a.both, ...more }; };
const sky = (id: string, rayon: Rayon, forme: Forme, ra: number, de: number, d?: number, more: Partial<Lieu> = {}) => mk(id, rayon, forme, { sky: [ra, de, d ?? ASTRE[id].d], ...more });
const O = (id: string, forme: Forme, orbe: Orbe) => mk(id, 'sys', forme, { orbe });
const BULLE: Volume = { sorte: 'bulle', bord: 0.8 };
const J = 8_544.5; // jours entre l'époque des lunes de Jupiter et J2000
const S = (id: string, ra: number, de: number, d?: number) => sky(id, 'etoiles', 'etoile', ra, de, d);
const N = (id: string, ra: number, de: number) => sky(id, 'nebuleuses', 'image', ra, de);
/** Les lieux ajoutés pour la vue 3D : positions et distances publiées, photos de Hubble, James Webb et de l'ESO. */
const PLUS: Lieu[] = raw.trim().split(/\r?\n/).filter((x) => x[0] !== '#').map((x) => {
  const [id, rayon, kind, fr, en, a, b, d, r, t, ff, fe, v] = x.split('|'); const u = r.slice(-1);
  const l: Lieu = { id, rayon: rayon as Rayon, forme: 'etoile', name: L(fr, en), both: [fr, en], r: u === 's' ? +r.slice(0, -1) * 695_700 : u === 'l' ? +r.slice(0, -1) * AL : +r, t: +t || 0, kind: kind as Lieu['kind'], fact: L(ff, fe) };
  const n = (s: string) => s.split(',').map(Number);
  if (rayon === 'sys') { l.forme = 'planete'; if (a) l.orbe = [a, ...n(b)] as unknown as Orbe; else l.fuite = n(b); return l; }
  l.sky = [+a, +b, +d]; const [s, q] = v.split(':');
  if (s === 'trou') { l.forme = 'trou'; l.hot = n(q) as [number, number]; } else if (s === 'pulsar') l.pulsar = true;
  else if (s) { l.forme = 'image'; const [incl, angle, bord, bulbe, x0, y0] = q ? n(q) : []; l.vol = s === 'disque' ? { sorte: 'disque', incl, angle, bord, bulbe, coeur: [x0, y0] } : s === 'ellip' ? { sorte: 'ellip', plat: incl ?? 1, angle: angle ?? 0, doux: bord ?? 0 } : s === 'bulle' ? BULLE : { sorte: s as Volume['sorte'] }; }
  return l;
});
/** Étoiles présentes parmi nos voisines et qui ont leur propre système. */
const HOTES = ['proxima', 'barnard', 'epseri', 'betapic', 'ross128', 'tauceti'];
export const LIEUX: Lieu[] = [
  mk('soleil', 'sys', 'etoile'),
  ...(['mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune'] as BodyId[]).map((b) => mk(b, 'sys', 'planete', { body: b })),
  mk('lune', 'sys', 'planete', { moon: ['terre', 384_400, 218.316, 13.176396] }),
  mk('ceres', 'sys', 'disque', { body: 'ceres' }), mk('bennu', 'sys', 'disque', { body: 'bennu' }), mk('pluton', 'sys', 'disque', { body: 'pluton' }),
  mk('io', 'sys', 'disque', { moon: ['jupiter', 421_800, 106.077 + 203.48895579 * J, 203.48895579] }), mk('europe', 'sys', 'disque', { moon: ['jupiter', 671_100, 175.732 + 101.374724735 * J, 101.374724735] }),
  mk('ganymede', 'sys', 'disque', { moon: ['jupiter', 1_070_400, 120.559 + 50.317609207 * J, 50.317609207] }), mk('callisto', 'sys', 'disque', { moon: ['jupiter', 1_882_700, 84.445 + 21.571071177 * J, 21.571071177] }),
  mk('titan', 'sys', 'disque', { moon: ['saturne', 1_221_870, 120, 22.5769768] }),
  mk('proxima', 'etoiles', 'etoile', { sky: [217.3935, -62.6762, ASTRE.proxima.d], sys: 'proximab', role: 'etoile' }), S('alphacen', 219.9, -60.83), S('barnard', 269.45, 4.69), S('mathusalem', 235.763, -10.934), S('luhman', 162.33, -53.32), S('sirius', 101.287, -16.716), S('vega', 279.235, 38.784), S('altair', 297.696, 8.868), S('arcturus', 213.915, 19.182), S('aldebaran', 68.98, 16.509), S('polaris', 37.95, 89.264), S('algol', 47.042, 40.956), S('mira', 34.837, -2.977), S('antares', 247.352, -26.432), S('betelgeuse', 88.793, 7.407), S('rigel', 78.634, -8.202), S('tabby', 301.564, 44.457), S('etacarinae', 161.265, -59.684), S('stephenson', 279.76, -6.08),
  // Petites lunes : éléments du JPL, 25 décembre 2026.
  O('phobos', 'disque', ['mars', 9_378, 0.0152, 25.743, 83.933, 313.667, 61.3, 1_128.8447]), O('deimos', 'disque', ['mars', 23_460, 0.0003, 24.096, 81.671, 43.617, 143.08, 285.1619]),
  O('mimas', 'disque', ['saturne', 186_036, 0.0216, 29.623, 169.729, 252.752, 29.878, 381.9945]), O('encelade', 'disque', ['saturne', 238_409, 0.0044, 28.045, 169.54, 201.134, 272.266, 262.7318]),
  O('hyperion', 'disque', ['saturne', 1_484_538, 0.0908, 27.061, 169.566, 61.061, 238.141, 16.9199]), O('japet', 'disque', ['saturne', 3_558_424, 0.0286, 16.969, 138.853, 233.665, 284.08, 4.5385]),
  O('miranda', 'disque', ['uranus', 129_871, 0.0011, 97.68, 163.18, 66.563, 185.948, 254.6907]), O('titania', 'disque', ['uranus', 436_293, 0.0016, 97.762, 167.644, 224.044, 299.816, 41.3514]),
  O('triton', 'disque', ['neptune', 354_768, 0.0001, 129.121, 222.92, 99.312, 280.638, 61.2573]), O('charon', 'disque', ['pluton', 19_596, 0.0002, 112.888, 227.393, 172.593, 93.216, 56.3625]),
  // Astéroïdes, planètes naines et comètes : mêmes sources.
  O('apophis', 'planete', ['soleil', 137_976_700, 0.1912, 3.341, 203.892, 126.682, 36.753, 1.112714]), O('vesta', 'planete', ['soleil', 353_206_300, 0.0903, 7.144, 103.699, 151.386, 135.333, 0.27167496]), O('psyche', 'planete', ['soleil', 437_664_700, 0.1358, 3.102, 149.955, 230.095, 118.819, 0.19696087]),
  O('haumea', 'planete', ['soleil', 6_449_307_000, 0.1933, 28.208, 121.785, 240.466, 224.124, 0.0034819509]), O('makemake', 'planete', ['soleil', 6_824_691_000, 0.1576, 29.023, 79.325, 297.047, 170.624, 0.0031986575]), O('eris', 'planete', ['soleil', 10_154_430_000, 0.4393, 43.978, 35.985, 150.869, 212.056, 0.001762417]),
  O('arrokoth', 'planete', ['soleil', 6_590_870_000, 0.0351, 2.452, 159.017, 188.004, 312.445, 0.0033703738]), O('sedna', 'planete', ['soleil', 80_369_380_000, 0.8582, 11.925, 144.524, 311.181, 358.582, 0.000079150973]), O('halley', 'planete', ['soleil', 2_671_794_000, 0.968, 162.2, 59.194, 112.096, 194.976, 0.013058335]), O('tchouri', 'planete', ['soleil', 517_455_700, 0.6494, 3.866, 36.283, 22.242, 287.749, 0.15320835]),
  mk('oumuamua', 'sys', 'planete', { fuite: [51.0071055, 8.0973597, 21.6123579, 0.0141459806, 0.00210365904, 0.00619034987] }),
  ...PLUS,
  // Les engins humains.
  ...ENGINS.map((e): Lieu => ({ id: e.id, rayon: 'engins', forme: 'engin', name: L(e.both[0], e.both[1]), both: e.both, r: e.r, t: 0, orbe: e.orbe, fuite: e.fuite, halo: e.halo, mine: e.mine })),
  // Les autres systèmes : chaque étoile, puis ses planètes, sur leurs orbites mesurées.
  ...SYSTEMES.flatMap((s): Lieu[] => [
    ...(HOTES.includes(s.star) ? [] : [{ id: s.star, rayon: 'exo', forme: 'etoile', name: s.name, both: s.both, r: s.r, t: s.t, sys: s.id, role: 'etoile', sky: [s.ra, s.de, s.d] } as Lieu]),
    ...(DUO.sys === s.id ? [{ id: DUO.id, rayon: 'exo', forme: 'etoile', name: 'Kepler-16 B', both: ['Kepler-16 B', 'Kepler-16 B'], r: DUO.r, t: DUO.t, sys: s.id, role: 'duo' } as Lieu] : []),
    ...s.planets.map((p): Lieu => ({ id: p.id, rayon: 'exo', forme: 'monde', name: p.name, both: [p.name, p.name], r: p.r, t: p.t ?? 300, sys: s.id, role: 'planete' })),
  ]),
  N('pleiades', 56.75, 24.117), N('orion', 83.822, -5.391), N('cheval', 85.246, -2.458), N('helice', 337.411, -20.837), N('chat', 269.639, 66.633), N('papillon', 258.435, -37.105), N('piliers', 274.7, -13.807), N('rosette', 97.95, 4.95), N('crabe', 83.633, 22.014), N('carene', 160.89, -59.87), N('omega', 201.697, -47.48),
  sky('gaia', 'trous', 'trou', 262.171, -0.581, undefined, { hot: [0, 0] }), sky('cygnus', 'trous', 'trou', 299.59, 35.202, undefined, { hot: [1.1, 1] }), sky('sgra', 'trous', 'trou', 266.417, -29.008, undefined, { hot: [0.55, 0.25] }), sky('m87', 'trous', 'trou', 187.706, 12.391, undefined, { hot: [0.9, 0.2] }), sky('quasar', 'trous', 'trou', 187.278, 2.052, 2.14e9, { hot: [1.5, 0.8] }), sky('oj287', 'trous', 'trou', 133.704, 20.109, 4e9, { hot: [1.2, 0.6] }), sky('phoenix', 'trous', 'trou', 356.183, -42.72, 7.2e9, { hot: [1, 0.4] }), sky('ton618', 'trous', 'trou', 187.104, 31.477, 1.82e10, { hot: [1.6, 0.7] }),
  sky('vela', 'trous', 'etoile', 128.836, -45.176, undefined, { pulsar: true }), sky('magnetar', 'trous', 'etoile', 272.164, -20.411, undefined, { pulsar: true }), sky('lgm', 'trous', 'etoile', 290.437, 21.884, undefined, { pulsar: true }), sky('toupie', 'trous', 'etoile', 267.0202, -24.7796, undefined, { pulsar: true }), sky('sn1987', 'trous', 'image', 83.867, -69.27),
  N('boomerang', 191.192, -54.518), N('rhum', 266.835, -28.385), sky('ss433', 'trous', 'trou', 287.957, 4.983, undefined, { hot: [1.5, 1] }),
  mk('voielactee', 'galaxies', 'galaxie', { sky: [266.417, -29.008, 26_700] }),
  ...([['magellan', 80.894, -69.756], ['andromede', 10.685, 41.269], ['cigare', 148.968, 69.68], ['tourbillon', 202.47, 47.195], ['sombrero', 189.998, -11.623], ['roue', 9.421, -33.716], ['hoag', 229.312, 21.585], ['ic1101', 227.733, 5.744]] as [string, number, number][]).map(([id, a, d]) => sky(id, 'galaxies', 'image', a, d)),
  sky('earendel', 'galaxies', 'image', 24.347, -8.463, 2.8e10, { r: 20_000 * AL }), sky('gnz11', 'galaxies', 'image', 189.106, 62.242, 3.2e10), sky('jades', 'galaxies', 'image', 53.083, -27.856, 3.38e10),
  // Notre superamas, dont nous occupons un bord, et l'amas de la Règle, au cœur du Grand Attracteur.
  sky('laniakea', 'galaxies', 'image', 243.6, -60.87, undefined, { nue: true }), sky('attracteur', 'galaxies', 'image', 243.603, -60.867, undefined, { r: 5e6 * AL }),
  mk('fond', 'galaxies', 'fond'),
];
const FACE = new Set(['tourbillon', 'roue', 'hoag', 'andromede']); const LOIN = new Set(['earendel', 'gnz11', 'jades', 'ic1101', 'laniakea', 'attracteur']);
export const rendu = (l: Lieu): [number, number, number] => l.relief ?? (l.rayon === 'galaxies' ? (LOIN.has(l.id) ? [0, 0, 0] : [0, 0.02, FACE.has(l.id) ? 0.84 : 0.4]) : ['pleiades', 'omega'].includes(l.id) ? [0.12, 0.05, 0] : l.rayon === 'trous' ? [0.35, 0.05, 0] : [0.9, 0.17, 0]);
const GAZ: Volume = { sorte: 'gaz' };
const VOL: Record<string, Volume> = { orion: GAZ, cheval: GAZ, piliers: GAZ, rosette: GAZ, crabe: GAZ, carene: GAZ, pleiades: GAZ, papillon: GAZ, helice: BULLE, chat: BULLE, omega: { sorte: 'boule' }, magellan: GAZ, cigare: GAZ, boomerang: GAZ, rhum: GAZ,
  sn1987: GAZ, ic1101: { sorte: 'champ' }, earendel: { sorte: 'champ' }, gnz11: { sorte: 'champ' }, jades: { sorte: 'champ' }, attracteur: { sorte: 'champ' },
  andromede: { sorte: 'disque', incl: 75, angle: -26, bord: 0.8, bulbe: 0.14, coeur: [0.095, 0.053] }, tourbillon: { sorte: 'disque', incl: 22, angle: 20, bord: 0.9, bulbe: 0.08 }, sombrero: { sorte: 'disque', incl: 84, angle: 0, bord: 0.85, bulbe: 0.34 }, roue: { sorte: 'disque', incl: 40, angle: 0, bord: 0.7, bulbe: 0.06 }, hoag: { sorte: 'disque', incl: 8, angle: 0, bord: 0.8, bulbe: 0.14 } };
// Les étoiles déjà connues ailleurs qui portent des planètes prennent la position et la taille mesurées de leur système.
for (const s of SYSTEMES) if (HOTES.includes(s.star) && s.star !== 'proxima') Object.assign(LIEUX.find((l) => l.id === s.star)!, { sys: s.id, role: 'etoile', sky: [s.ra, s.de, s.d], r: s.r, t: s.t });
for (const l of LIEUX) { l.vol ??= VOL[l.id]; if (l.forme === 'disque' && SURFACES[l.id]) l.forme = 'planete'; }
export const ORBITE = PLANETE;
/** Corps central d'une lune ou d'un satellite. */
export const hote = (l: Lieu) => l.moon?.[0] ?? l.orbe?.[0];
export const LIEU: Record<string, Lieu> = Object.fromEntries(LIEUX.map((l) => [l.id, l]));
/** Comètes qui se couvrent d'une queue près du Soleil, et la longueur de celle-ci. */
export const COMETES: Record<string, number> = { halley: 1, tchouri: 0.45, atlas3i: 0.8, encke: 0.35, halebopp: 1.7, neowise2020: 1, hyakutake: 1.4, hartley2: 0.3, wild2: 0.35, tempel1: 0.3, holmes: 0.3, borissov: 0.5, bernardinelli: 0.9 };
/** Corps entourés d'anneaux : on arrive d'assez loin pour les voir. */
const BAGUE: Record<string, number> = { saturne: 7, chariklo: 11, quaoar: 21, haumea: 10, anneaux: 1500 };
export const start = (l: Lieu) => (l.forme === 'trou' ? l.r * (l.id === 'gaia' ? 11 : 24) : l.forme === 'galaxie' ? 9.5e4 * AL * 1.5 : l.forme === 'fond' ? 1.35e11 * AL : BAGUE[l.id] ? l.r * BAGUE[l.id] : l.pulsar ? l.r * 13 : l.forme === 'engin' ? l.r * 2.2 : l.forme === 'image' ? l.r * 3.1 : l.r * 4.2);
export const closest = (l: Lieu) => (l.forme === 'trou' ? l.r * 6.2 : l.forme === 'engin' ? l.r * 1.25 : l.forme === 'image' ? l.r * (l.vol && !['disque', 'ellip'].includes(l.vol.sorte) ? 0.3 : 1.1) : l.forme === 'galaxie' ? 2_000 * AL : l.forme === 'fond' ? 1e10 * AL : l.forme === 'planete' && SURFACES[l.id]?.w && !SURFACES[l.id].axes && !['venus', 'jupiter', 'saturne', 'uranus', 'neptune'].includes(l.id) ? l.r * (1 + (l.id === 'terre' ? 0.065 : finesse(l.id) ? Math.min(0.22, Math.max(0.025, 3400 / finesse(l.id))) : 0.14)) : l.r * 1.25);

/** Repères affichés pendant qu'on s'éloigne, du sol terrestre à l'horizon de l'Univers. Largeur de vue en km. */
export const REPERES: [number, string][] = [
  [4e4, L('La Terre, éclairée comme elle l’est en ce moment. L’atmosphère n’est pas plus épaisse qu’une peau de pomme.', 'Earth, lit just as it is right now. The atmosphere is no thicker than an apple’s skin.')],
  [3e6, L('L’orbite de la Lune. Aucun être humain n’est jamais allé plus loin que ses environs.', 'The Moon’s orbit. No human has ever gone farther than its surroundings.')],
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
/** Rotation des trous noirs, de 0 à 1 (le maximum possible) : estimations tirées de leurs rayons X ou de leur image. Les autres sont mal connues. */
export const SPINS: Record<string, number> = { cygnus: 0.97, grs1915: 0.98, m87: 0.9, sgra: 0.9, gro1655: 0.7, v404: 0.92, a0620: 0.12, m33x7: 0.84, gaia: 0, gaiabh2: 0, gaiabh3: 0, omegatrou: 0 };
export const spinDe = (id: string) => SPINS[id] ?? 0.6;
/** Dernière orbite stable du gaz, en rayons de Schwarzschild : 3 sans rotation, à peine plus que l'horizon au maximum. */
export const bordInterne = (a: number) => { const x = Math.min(0.998, a); const z = 1 + Math.cbrt(1 - x * x) * (Math.cbrt(1 + x) + Math.cbrt(1 - x)); const y = Math.sqrt(3 * x * x + z * z); return (3 + y - Math.sqrt((3 - z) * (3 + z + 2 * y))) / 2; };
/** Ce qui entoure chaque trou noir : force des jets, part de gaz diffus, puis étoile compagne [rayon apparent en degrés vu du trou noir, température]. */
export const TROUS: Record<string, [number, number, number?, number?]> = {
  m87: [0.9, 0.75], sgra: [0, 1], m31trou: [0, 1], sombrerotrou: [0.12, 0.85], ngc4889: [0, 0.95], ngc1600: [0, 0.95], holm15: [0, 0.9], abell1201: [0, 0.9], ngc4261: [0.6, 0.5], centatrou: [0.8, 0.45], c75: [0.8, 0.3],
  quasar: [1.1, 0], cygneatrou: [1.1, 0], phoenix: [0.7, 0], oj287: [0.9, 0], s50014: [0.9, 0], c48: [0.7, 0], txs0506: [1.3, 0], j1342: [0.4, 0], boat: [1.6, 0], gw170817: [1, 0],
  c279: [1.3, 0], j0100: [0.5, 0], j0313: [0.5, 0], omegatrou: [0, 0], m60ucd1: [0, 0.9], gro1655: [1, 0, 17, 6300],
  ss433: [1.2, 0, 24, 8500], grs1915: [1, 0, 10.3, 4766], cygx3: [0.9, 0, 19, 90000], v4641: [0.7, 0, 17, 10200], v404: [0.3, 0.1, 10.6, 4700], a0620: [0, 0.4, 10, 4600], maxi: [0.5, 0, 10.4, 4000], cygnus: [0.4, 0, 25, 31000], m33x7: [0, 0, 27, 35000], vfts243: [0, 0, 16, 36000], hlx1: [0.6, 0],
  bllac: [1.3, 0], mrk421: [1.3, 0], pks2155: [1.4, 0], swiftj1644: [1.5, 0], ulasj1120: [0.6, 0],
  gaia: [0, 0, 0.19, 5850], gaiabh2: [0, 0, 0.42, 4600], gaiabh3: [0, 0, 0.08, 5200],
};
