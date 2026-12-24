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
  { name: L('Orbite terrestre et Lune', 'Earth orbit and the Moon'), text: L('De la Station spatiale aux astéroïdes qui nous frôlent.', 'From the Space Station to the asteroids that skim past us.'), need: 0, photo: 'leverterre' },
  { name: L('Le Système solaire interne', 'The inner Solar System'), text: L('Le Soleil, les mondes de roche et la ceinture d’astéroïdes.', 'The Sun, the rocky worlds and the asteroid belt.'), need: 2, photo: 'sdo' },
  { name: L('Les planètes géantes', 'The giant planets'), text: L('Quatre planètes immenses et leurs dizaines de lunes.', 'Four huge planets and their dozens of moons.'), need: 6, photo: 'jupiter' },
  { name: L('Au-delà de Neptune', 'Beyond Neptune'), text: L('La ceinture de Kuiper, les comètes et la limite du Système solaire.', 'The Kuiper belt, comets and the edge of the Solar System.'), need: 10, photo: 'pluton' },
  { name: L('Les étoiles proches', 'Nearby stars'), text: L('Des naines rouges voisines aux supergéantes près d’exploser.', 'From red dwarfs next door to supergiants about to explode.'), need: 15, photo: 'pleiades' },
  { name: L('Les exoplanètes', 'Exoplanets'), text: L('Des planètes confirmées autour d’autres soleils : plus de 6 000 à ce jour.', 'Confirmed planets around other suns: over 6,000 so far.'), need: 20, photo: 'hoth' },
  { name: L('Nébuleuses et amas', 'Nebulae and clusters'), text: L('Où les étoiles naissent, et ce qu’elles laissent.', 'Where stars are born, and what they leave behind.'), need: 26, photo: 'carene' },
  { name: L('Trous noirs et étoiles mortes', 'Black holes and dead stars'), text: L('Les objets les plus denses et les plus violents que l’on connaisse.', 'The densest and most violent objects we know.'), need: 32, photo: 'm87' },
  { name: L('Galaxies et cosmologie', 'Galaxies and cosmology'), text: L('Jusqu’à la plus vieille lumière qu’on puisse voir.', 'All the way to the oldest light we can see.'), need: 38, photo: 'webbdeep' },
] as const;
export const zoneOf = (z: number) => ASTRES.filter((a) => a.zone === z);

export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9*]+/gi, ' ').trim().toLowerCase();
export const byName = (q: string) => ASTRES.find((a) => a.both.some((n) => fold(n) === fold(q)));
