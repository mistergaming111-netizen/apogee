import raw from '../data/astres.txt?raw';
import { L } from './i18n';

export type Kind = 'planet' | 'moon' | 'craft' | 'asteroid' | 'star' | 'dwarf' | 'comet' | 'region' | 'dead' | 'exo' | 'nebula' | 'cluster' | 'hole' | 'event' | 'galaxy';
export interface Astre {
  id: string;
  kind: Kind;
  zone: number;
  name: string;
  both: [string, string];
  /** Rayon en km. */
  r: number;
  /** Distance à la Terre en années-lumière. */
  d: number;
  /** Température en kelvins. */
  t: number | null;
  /** Année de découverte ou de lancement. Absente si l'astre est connu depuis toujours. */
  y: number | null;
  art: string;
  facts: [string, string];
}
export const AL = 9.461e12;
export const UA = 1.496e8;
const UNIT: Record<string, number> = { k: 1, a: UA, l: AL, s: 695_700, j: 69_911, e: 6_371 };
const size = (s: string) => {
  const u = UNIT[s.slice(-1)];
  return u ? Number(s.slice(0, -1)) * u : Number(s);
};
const rows = (s: string) => s.split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split('|'));
export const parse = rows;

export const ASTRES: Astre[] = rows(raw).map((c) => ({
  id: c[0], kind: c[1] as Kind, zone: Number(c[2]), name: L(c[3], c[4]), both: [c[3], c[4]], r: size(c[5]), d: size(c[6]) / AL,
  t: c[7] ? Number(c[7]) : null, y: c[8] ? Number(c[8]) : null, art: c[9], facts: [L(c[10], c[11]), L(c[12], c[13])],
}));
export const ASTRE: Record<string, Astre> = Object.fromEntries(ASTRES.map((a) => [a.id, a]));

export const KINDS: Record<Kind, string> = {
  planet: L('Planète', 'Planet'), moon: 'Lune', craft: L('Engin spatial', 'Spacecraft'), asteroid: L('Astéroïde', 'Asteroid'), star: L('Étoile', 'Star'), dwarf: L('Planète naine', 'Dwarf planet'), comet: L('Comète', 'Comet'), region: L('Région', 'Region'),
  dead: L('Étoile morte', 'Dead star'), exo: L('Exoplanète', 'Exoplanet'), nebula: L('Nébuleuse', 'Nebula'), cluster: L('Amas d’étoiles', 'Star cluster'), hole: L('Trou noir', 'Black hole'), event: L('Phénomène', 'Event'), galaxy: L('Galaxie', 'Galaxy'),
};
KINDS.moon = L('Lune', 'Moon');

/** Les neuf étapes du voyage, de la plus proche à la plus lointaine. `need` : puissance de fusée nécessaire. */
export const ZONES = [
  { name: L('Au-dessus de nos têtes', 'Just overhead'), text: L('De la Terre à la Lune.', 'From the Earth to the Moon.'), need: 0, sky: ['#cf4420', '#c2561a'] },
  { name: L('Mondes de roche', 'Worlds of rock'), text: L('Le Soleil et ses planètes les plus proches.', 'The Sun and its nearest planets.'), need: 2, sky: ['#d8432f', '#b5391f'] },
  { name: L('Le pays des géantes', 'Land of giants'), text: L('Quatre planètes immenses et leurs lunes étranges.', 'Four huge planets and their strange moons.'), need: 6, sky: ['#b83246', '#d8553a'] },
  { name: L('Les confins glacés', 'The frozen edge'), text: L('Là où le Soleil n’est plus qu’une étoile.', 'Where the Sun is just another star.'), need: 10, sky: ['#0f6e73', '#1c8f8a'] },
  { name: L('Les étoiles voisines', 'Neighbouring stars'), text: L('Des voisines paisibles, et d’autres prêtes à exploser.', 'Some quiet neighbours, others ready to blow.'), need: 15, sky: ['#0c5560', '#127a78'] },
  { name: L('Les autres terres', 'Other earths'), text: L('Pluies de fer, vents de verre et planètes barbe à papa.', 'Iron rain, glass winds and candyfloss planets.'), need: 20, sky: ['#7a2458', '#a83a5c'] },
  { name: L('Nuages et pouponnières', 'Clouds and nurseries'), text: L('Où les étoiles naissent, et où elles finissent.', 'Where stars are born, and where they end.'), need: 26, sky: ['#51205e', '#7a2f6b'] },
  { name: L('Les monstres', 'The monsters'), text: L('Trous noirs, pulsars et cataclysmes. Garde tes distances.', 'Black holes, pulsars and cataclysms. Keep your distance.'), need: 32, sky: ['#2b1237', '#46204f'] },
  { name: L('Au bout de tout', 'The end of everything'), text: L('Les galaxies, le vide et la première lumière.', 'Galaxies, emptiness and the first light.'), need: 38, sky: ['#16092a', '#2b1550'] },
] as const;
export const zoneOf = (z: number) => ASTRES.filter((a) => a.zone === z);

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9*]+/gi, ' ').trim().toLowerCase();
export const byName = (q: string) => ASTRES.find((a) => a.both.some((n) => fold(n) === fold(q)));
