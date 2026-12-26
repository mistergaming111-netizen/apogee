import raw from '../data/exoplanetes.txt?raw';
import { ASTRE } from '../lib/astres';
import { L } from '../lib/i18n';
import { AU_KM } from '../lib/orbites';

/** Les systèmes planétaires des autres étoiles, d'après l'archive des exoplanètes de la NASA. */
export type Genre = 'roche' | 'terre' | 'gaz' | 'brume' | 'lave' | 'glace';
export interface Planete {
  id: string; name: string; sys: string;
  /** Orbite : demi-grand axe en km, période en jours, instant d'un passage devant l'étoile (jours depuis J2000) s'il est connu. */
  a: number; p: number; t0: number | null; phase: number;
  /** Excentricité, et angle du point le plus proche de l'étoile dans le plan de l'orbite (radians, zéro vers la Terre). */
  e: number; w: number;
  /** Rayon en km. */
  r: number;
  t: number | null; y: number;
  /** Lumière reçue, Terre = 1. */
  flux: number | null;
  zone: boolean;
  genre: Genre; tons: [string, string, string]; seed: number;
}
export interface Systeme {
  id: string; star: string; name: string; both: [string, string]; ra: number; de: number; d: number;
  /** Rayon en km, température en kelvins, luminosité (Soleil = 1). */
  r: number; t: number; lum: number | null;
  /** Inclinaison mesurée de l'orbite, 90° quand on la voit par la tranche. */
  incl: number;
  /** Bords de la zone habitable, en km. */
  zone: [number, number] | null;
  planets: Planete[]; far: number; say: string;
}
const RT = 6371; const RS = 695_700;
/** Zone habitable : effet de serre maximal et emballé, Kopparapu et al. 2014. Valable de 2 600 à 7 200 K. */
const edge = (k: number[], t: number) => { const x = Math.max(2600, Math.min(7200, t)) - 5780; return k[0] + k[1] * x + k[2] * x ** 2 + k[3] * x ** 3 + k[4] * x ** 4; };
const IN = [1.107, 1.332e-4, 1.58e-8, -8.308e-12, -1.931e-15]; const OUT = [0.356, 6.171e-5, 1.698e-9, -3.198e-12, -5.575e-16];
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
/** Quelques mondes dont on connaît la couleur ou la matière. */
const PEINTE: Record<string, [Genre, [string, string, string]]> = {
  'ltt9779-b': ['gaz', ['#c9d0d6', '#8b95a1', '#f6f8fa']], 'gj504-b': ['gaz', ['#8c3a5e', '#4c1c36', '#c0708f']], 'gj367-b': ['lave', ['#40393a', '#17130f', '#ff7a2a']],
  'kepler138-c': ['brume', ['#7fa9c4', '#4d7898', '#cfe2ea']], 'kepler138-d': ['brume', ['#8cb8b8', '#558588', '#d6e8e4']],
  'coconuts2-b': ['gaz', ['#5c3a52', '#2e1c2e', '#8a6078']], diamant: ['glace', ['#c3cfd8', '#6d7f90', '#f4f8fb']],
  'coton-b': ['brume', ['#f3d3c4', '#d79c8c', '#fbe9de']], 'coton-c': ['brume', ['#eccfd6', '#c795a6', '#f8e6ea']], anneaux: ['gaz', ['#c9a57c', '#8f6b4c', '#ecd6b4']],
};
/** Aspect probable selon la taille et la température. Personne n'a encore vu ces mondes de près. */
function aspect(id: string, re: number, t: number | null): [Genre, [string, string, string]] {
  const art = ASTRE[id]?.art.split(' ') ?? []; const c = art.slice(1).filter((x) => x.startsWith('#'));
  const G: Record<string, Genre> = { crater: 'roche', earthlike: 'terre', bands: 'gaz', haze: 'brume', lava: 'lave', sunsets: 'gaz', egg: 'gaz', diamond: 'glace' };
  const k = t ?? 300; const s = hash(id) % 3;
  // TrES-2 b renvoie moins de 1 % de la lumière : on ne voit presque que sa propre chaleur.
  if (id === 'noire') return ['gaz', ['#231a20', '#0f0b10', '#33242a']];
  if (PEINTE[id]) return PEINTE[id];
  const g: Genre = G[art[0]] ?? (id === 'lhs1140-b' ? 'glace' : re > 5.5 ? 'gaz' : re > 1.75 ? 'brume' : k > 1300 ? 'lave' : k < 205 ? 'glace' : k < 262 ? 'terre' : 'roche');
  const pal: Record<Genre, [string, string, string][]> = {
    roche: [['#a08468', '#4a382c', '#c9ab88'], ['#8f8a86', '#3d3a3a', '#b9b2a8'], ['#b0714a', '#53281a', '#d9a27a']],
    terre: [['#1c4560', '#6e5a44', '#dfe6ea'], ['#1d3f63', '#6b4a3a', '#dfe6ea'], ['#1b4a57', '#5d5a42', '#dfe6ea']],
    gaz: k > 900 ? [['#c9673c', '#7a2f22', '#f0b27a'], ['#8f4a5c', '#4a2030', '#d99a8a'], ['#b8542e', '#5c2018', '#eda25e']] : k > 250 ? [['#cbb898', '#94785a', '#ece0c8'], ['#b7a98f', '#7f8a92', '#e4dcc9'], ['#d2b48a', '#9a6b48', '#f0e2c6']] : [['#8fb3c4', '#5c7f98', '#c9dde4'], ['#c9b48f', '#8d6f52', '#e9dcc0'], ['#9fb8b8', '#6b8890', '#d5e2dd']],
    brume: k > 500 ? [['#a9a0b8', '#6f6684', '#cfc6d6'], ['#b89f8c', '#7d6656', '#d9c8b8'], ['#8fa3b8', '#5a6d86', '#c2cfdb']] : [['#7fa9c4', '#4d7898', '#b8d3e0'], ['#8cb8b8', '#558588', '#c4dedb'], ['#93a7cc', '#5b6f9c', '#c5d0e6']],
    lave: [['#3a2622', '#120b0a', '#ff7a2a'], ['#33282a', '#0f0b0d', '#ff8a3a'], ['#3a2622', '#120b0a', '#ff6a20']],
    glace: [['#d5e2ea', '#8ea6b6', '#f5fafc'], ['#c9d3dc', '#7f8fa3', '#f0f4f8'], ['#dcd9d2', '#a08f86', '#f8f6f2']],
  };
  const p = pal[g][s];
  // Les vignettes donnent leurs couleurs aux géantes ; les mondes rocheux gardent des teintes de roche, d'eau et de glace.
  return [g, g !== 'gaz' && g !== 'brume' ? p : c.length >= 2 ? [c[0], c[1], c[2] ?? p[2]] : p];
}
const SAY: Record<string, string> = {
  proximab: L('Le système le plus proche du nôtre. À la vitesse de Voyager 1, le voyage prendrait plus de 70 000 ans.', 'The nearest system to ours. At Voyager 1’s speed the trip would take over 70,000 years.'),
  trappist: L('Sept planètes rocheuses, toutes plus près de leur étoile que Mercure du Soleil. L’orbite de la dernière est six fois plus petite que celle de Mercure.', 'Seven rocky planets, all closer to their star than Mercury is to the Sun. The outermost orbit is six times smaller than Mercury’s.'),
  cancri: L('Cinq planètes, dont un monde brûlant qui boucle son année en 18 heures et une géante aussi loin que Jupiter.', 'Five planets, from a scorched world with an 18-hour year to a giant as far out as Jupiter.'),
  pegase: L('En 1995, cette géante collée à son étoile a prouvé que les autres soleils aussi ont des planètes.', 'In 1995, this giant hugging its star proved that other suns have planets too.'),
  verre: L('Un « Jupiter chaud » : une géante gazeuse qui fait le tour de son étoile en deux jours.', 'A “hot Jupiter”: a gas giant that circles its star in two days.'),
  toi700: L('Quatre planètes, dont deux de taille terrestre à la bonne distance pour de l’eau liquide.', 'Four planets, two of them Earth-sized and at the right distance for liquid water.'),
  hd110067: L('Six planètes réglées comme une horloge : chacune suit sa voisine au rythme de 3 pour 2 ou de 4 pour 3, et rien ne l’a cassé depuis des milliards d’années.', 'Six planets running like clockwork: each keeps a 3-to-2 or 4-to-3 beat with its neighbour, unbroken for billions of years.'),
  k218: L('K2-18 b se tient au bord chaud de la zone habitable. James Webb y a détecté du méthane et du dioxyde de carbone.', 'K2-18 b sits at the warm edge of the habitable zone. James Webb has detected methane and carbon dioxide there.'),
  hr8799: L('Le premier système à plusieurs planètes photographié directement. Ces géantes, encore brûlantes de leur naissance, brillent toutes seules.', 'The first multi-planet system ever photographed directly. These giants still glow with the heat of their birth.'),
  tatooine: L('Deux soleils qui dansent l’un autour de l’autre en 41 jours, et une planète qui tourne autour des deux.', 'Two suns dancing around each other in 41 days, and a planet circling them both.'),
  kepler186: L('Cinq planètes de taille voisine de la Terre. La dernière, Kepler-186 f, est la seule dans la zone habitable.', 'Five planets close to Earth’s size. The outermost, Kepler-186 f, is the only one in the habitable zone.'),
  fer: L('L’année y dure moins de deux jours. L’étoile remplit une bonne partie du ciel.', 'A year here lasts under two days. The star fills a good part of the sky.'),
  kelt: L('L’étoile est 1,6 fois plus chaude que le Soleil, et sa planète tourne à trois rayons d’elle à peine.', 'The star is 1.6 times hotter than the Sun, and its planet orbits barely three stellar radii away.'),
  noire: L('Une géante plus noire que du charbon, à moins de sept rayons de son étoile.', 'A giant blacker than coal, less than seven stellar radii from its star.'),
  glouton: L('La planète est si près que son étoile l’étire et l’avale peu à peu.', 'The planet is so close that its star is stretching it and slowly swallowing it.'),
  kepler452: L('Une étoile proche du Soleil et une année de 385 jours. La planète est plus grosse que la Terre, peut-être rocheuse.', 'A Sun-like star and a 385-day year. The planet is bigger than Earth, and may be rocky.'),
  poltergeist: L('Trois planètes autour d’une étoile morte, un pulsar de 20 km qui tourne 160 fois par seconde. Ce sont les premières exoplanètes confirmées, en 1992.', 'Three planets around a dead star, a 20 km pulsar spinning 160 times a second. In 1992 they became the first confirmed exoplanets.'),
  kepler90: L('Huit planètes, autant que chez nous. Mais les huit tiendraient à l’intérieur de l’orbite de la Terre.', 'Eight planets, as many as ours. Yet all eight would fit inside Earth’s orbit.'),
  'barnard-s': L('La deuxième étoile la plus proche après le trio d’Alpha du Centaure. On lui a cherché des planètes pendant un siècle. Les quatre qu’elle possède, plus petites que la Terre, n’ont été confirmées qu’en 2025.', 'The second nearest star after the Alpha Centauri trio. People hunted for its planets for a century. Its four, all smaller than Earth, were only confirmed in 2025.'),
  'epseri-s': L('Une étoile jeune, à dix années-lumière, avec une géante sur une orbite de sept ans et des ceintures de débris.', 'A young star ten light-years away, with a giant on a seven-year orbit and belts of debris.'),
  teegarden: L('Une naine rouge si faible qu’on ne l’a remarquée qu’en 2003, à douze années-lumière. Teegarden b reçoit presque autant de lumière que la Terre.', 'A red dwarf so faint that it went unnoticed until 2003, twelve light-years away. Teegarden b gets nearly as much light as Earth.'),
  gj876: L('Trois de ses planètes tournent au même rythme : quand la dernière fait un tour, les autres en font deux et quatre, comme les lunes de Jupiter.', 'Three of its planets keep time together: for each lap of the outermost, the others make two and four, like Jupiter’s moons.'),
  gj581: L('En 2010, on a cru y voir une planète idéale pour la vie, Gliese 581 g. C’était l’activité de l’étoile. Les trois planètes d’ici, elles, sont bien là.', 'In 2010 it seemed to host a planet ideal for life, Gliese 581 g. It was the star’s own activity. The three planets here are real.'),
  ltt1445: L('Trois naines rouges tournent ensemble. Depuis ces planètes, deux autres soleils rouges brillent dans le ciel.', 'Three red dwarfs orbit together. From these planets, two more red suns shine in the sky.'),
  aumic: L('Une étoile de 20 millions d’années à peine : elle s’est allumée bien après les dinosaures. Ses planètes sont encore en train de se former.', 'A star barely 20 million years old: it lit up long after the dinosaurs. Its planets are still settling.'),
  gj1214: L('Un monde enveloppé de vapeur et de brume, plus petit que Neptune. Il pourrait être en grande partie fait d’eau.', 'A world wrapped in steam and haze, smaller than Neptune. Much of it could be water.'),
  lhs1140: L('LHS 1140 b est l’une des meilleures cibles de James Webb : peut-être un monde de glace avec un océan au centre de sa face éclairée.', 'LHS 1140 b is one of James Webb’s best targets: maybe an ice world with an ocean at the centre of its sunlit side.'),
  kepler444: L('Cinq petites planètes nées il y a 11 milliards d’années. Elles avaient déjà plus de six milliards d’années quand la Terre s’est formée.', 'Five small planets born 11 billion years ago. They were already over six billion years old when Earth formed.'),
  hd209458: L('La première planète vue en train de passer devant son étoile, en 1999, et la première dont on ait détecté l’atmosphère. Elle s’évapore lentement.', 'The first planet seen crossing its star, in 1999, and the first whose atmosphere was detected. It is slowly evaporating.'),
  toi178: L('Six planètes, dont cinq suivent un même rythme parfait : pendant que la dernière fait 3 tours, les autres en font 4, 6, 9 et 18.', 'Six planets, five of them in perfect rhythm: while the outermost makes 3 laps, the others make 4, 6, 9 and 18.'),
  wasp18: L('Une géante de dix fois la masse de Jupiter, avec une année de 23 heures.', 'A giant ten times Jupiter’s mass, with a 23-hour year.'),
  wasp39: L('En 2022, James Webb y a trouvé du dioxyde de carbone : une première pour une planète d’un autre soleil.', 'In 2022 James Webb found carbon dioxide here, a first for a planet of another sun.'),
  wasp121: L('Des vents de fer et de titane y soufflent d’une face à l’autre. La nuit, il pourrait pleuvoir du rubis liquide.', 'Winds carrying iron and titanium blow from one side to the other. At night it may rain liquid ruby.'),
  kepler22: L('La première planète que Kepler a trouvée dans la zone habitable d’une étoile proche du Soleil. Deux fois la taille de la Terre, et une année de 290 jours.', 'The first planet Kepler found in the habitable zone of a Sun-like star. Twice the size of Earth, with a 290-day year.'),
  kepler62: L('Cinq planètes, dont deux un peu plus grandes que la Terre, à la bonne distance ou presque pour de l’eau liquide.', 'Five planets, two of them a little larger than Earth and at or near the right distance for liquid water.'),
  kepler442: L('Souvent citée parmi les planètes connues les plus accueillantes sur le papier : à peine plus grande que la Terre, autour d’une étoile calme.', 'Often listed among the most welcoming known planets on paper: barely larger than Earth, around a quiet star.'),
  kepler11: L('Six planètes serrées : cinq d’entre elles tiendraient à l’intérieur de l’orbite de Mercure.', 'Six planets packed tight: five of them would fit inside Mercury’s orbit.'),
  grandhuit: L('Une orbite de comète : la planète frôle son étoile à 4,7 millions de kilomètres, puis repart presque aussi loin que la Terre l’est du Soleil. Accélère le temps pour la voir plonger.', 'A comet’s orbit: the planet skims its star at 4.7 million kilometres, then swings back out almost as far as Earth is from the Sun. Speed up time to watch it dive.'),
  coton: L('Trois planètes barbe à papa, presque aussi grosses que Jupiter ou Saturne et des dizaines de fois plus légères.', 'Three candyfloss planets, close to Jupiter or Saturn in size and dozens of times lighter.'),
  diamant: L('L’étoile est un pulsar qui tourne 173 fois par seconde. L’orbite entière de sa planète tiendrait à l’intérieur du Soleil, et une année y dure 2 heures et 11 minutes.', 'The star is a pulsar spinning 173 times a second. Its planet’s whole orbit would fit inside the Sun, and a year lasts 2 hours and 11 minutes.'),
  'betapic-s': L('Une étoile d’une vingtaine de millions d’années, encore entourée des débris de sa naissance. On a photographié la planète b assez souvent pour la voir avancer sur son orbite.', 'A star some twenty million years old, still ringed by the debris of its birth. Planet b has been photographed often enough to see it move along its orbit.'),
  wd1856: L('Une étoile morte à peine plus grande que la Terre, et une géante sept fois plus large qu’elle, qui en fait le tour en 34 heures. Elle a survécu à la mort de son soleil.', 'A dead star barely larger than Earth, and a giant seven times its width circling it every 34 hours. The planet outlived its sun.'),
  k2141: L('Un monde collé à son étoile, avec une année de moins de 7 heures. D’après les calculs, il y pleut des roches sur un océan de magma.', 'A world hugging its star, with a year of under 7 hours. Models suggest it rains rock onto a magma ocean.'),
  gj436: L('La planète s’évapore : elle traîne derrière elle un nuage d’hydrogène bien plus large que son étoile.', 'The planet is evaporating: it trails a cloud of hydrogen far larger than its star.'),
  wasp107: L('WASP-107 b fait presque la taille de Jupiter pour un dixième de sa masse. James Webb y a trouvé des nuages de sable.', 'WASP-107 b is nearly Jupiter’s size with a tenth of its mass. James Webb found clouds of sand there.'),
  wasp17: L('La planète tourne à l’envers de son étoile. En 2023, James Webb a repéré de minuscules cristaux de quartz dans ses nuages.', 'The planet orbits backwards compared with its star’s spin. In 2023 James Webb spotted tiny quartz crystals in its clouds.'),
  wasp43: L('Une année de 19 heures et demie. James Webb a dressé la carte de ses températures : environ 1 250 °C côté jour, 600 °C côté nuit.', 'A year of nineteen and a half hours. James Webb mapped its temperatures: about 1,250 °C by day, 600 °C by night.'),
  wasp69: L('L’étoile souffle l’air de sa planète et l’étire en une queue d’hélium longue d’au moins 560 000 kilomètres.', 'The star blows its planet’s air away into a helium tail at least 560,000 kilometres long.'),
  l9859: L('Cinq petites planètes toutes proches. La première ne pèse que la moitié de Vénus, et la cinquième, trouvée en 2025, est dans la zone habitable.', 'Five small planets close to home. The first weighs only half as much as Venus, and the fifth, found in 2025, is in the habitable zone.'),
  wolf1061: L('À 14 années-lumière, trois planètes autour d’une naine rouge calme. La deuxième est au bord chaud de la zone habitable.', 'Fourteen light-years away, three planets around a quiet red dwarf. The second sits at the warm edge of the habitable zone.'),
  'ross128-s': L('L’une des naines rouges les plus calmes du voisinage. Sa planète, à 11 années-lumière, reçoit un peu plus de lumière que la Terre.', 'One of the calmest red dwarfs nearby. Its planet, 11 light-years away, gets slightly more light than Earth.'),
  'tauceti-s': L('L’étoile solitaire la plus proche qui ressemble au Soleil. Ses planètes sont si difficiles à détecter que leur existence est encore discutée.', 'The nearest single star that resembles the Sun. Its planets are so hard to detect that their existence is still debated.'),
  hd20782: L('L’une des orbites les plus étirées que l’on connaisse : la planète s’éloigne à 2,7 fois la distance Terre-Soleil, puis revient frôler son étoile quarante fois plus près.', 'One of the most stretched orbits known: the planet drifts out to 2.7 times the Earth–Sun distance, then comes back forty times closer to its star.'),
  upsand: L('Visible à l’œil nu depuis la Terre. En 1999, c’est devenu le premier système à plusieurs planètes trouvé autour d’une étoile comme le Soleil.', 'Visible to the naked eye from Earth. In 1999 it became the first multi-planet system found around a Sun-like star.'),
  kepler10: L('Kepler-10 b, annoncée en 2011, a été la première planète rocheuse découverte par le télescope Kepler. Sa surface est sans doute en fusion.', 'Kepler-10 b, announced in 2011, was the first rocky planet found by the Kepler telescope. Its surface is probably molten.'),
  kepler37: L('La première planète d’ici est à peine plus grosse que notre Lune. À sa découverte, en 2013, aucune exoplanète connue n’était aussi petite.', 'The first planet here is barely larger than our Moon. When it was found, in 2013, no known exoplanet was as small.'),
  kepler138: L('Deux jumelles, c et d, trop légères pour n’être faites que de roche : elles seraient en grande partie couvertes d’eau.', 'Twins c and d are too light to be made of rock alone: much of them may be water.'),
  kepler1649: L('Kepler-1649 c a presque la taille de la Terre et reçoit les trois quarts de sa lumière. Un programme l’avait écartée par erreur ; des humains l’ont retrouvée en 2020.', 'Kepler-1649 c is almost Earth’s size and gets three quarters of its light. Software had wrongly discarded it; people found it again in 2020.'),
  kepler36: L('Deux planètes qui se croisent tous les 97 jours. Vue de la plus petite, la grosse paraît alors plus de deux fois plus large que notre Lune.', 'Two planets that pass each other every 97 days. Seen from the smaller one, the big one then looks over twice as wide as our Moon.'),
  ltt9779: L('Le plus grand miroir connu : ses nuages chargés de métal renvoient 80 % de la lumière de l’étoile.', 'The largest known mirror: its metal-laden clouds reflect 80% of the star’s light.'),
  gj367: L('La première planète est une boule presque entièrement en fer, plus petite que la Terre et près de deux fois plus dense. Son année dure moins de 8 heures.', 'The first planet is a ball of nearly pure iron, smaller than Earth and almost twice as dense. Its year lasts under 8 hours.'),
  gj504: L('Une géante encore tiède de sa naissance, photographiée en 2013. Vue de près, elle aurait une teinte magenta sombre.', 'A giant still warm from its birth, photographed in 2013. Up close it would glow a dull magenta.'),
  hd219134: L('À 21 années-lumière, six planètes autour d’une étoile visible à l’œil nu. Les deux premières, rocheuses, passent juste devant elle.', 'Twenty-one light-years away, six planets around a star visible to the naked eye. The first two, both rocky, cross right in front of it.'),
  lp890: L('Une étoile à peine plus grosse que Jupiter et deux mondes un peu plus grands que la Terre. La seconde planète reçoit presque autant de lumière que nous.', 'A star barely larger than Jupiter and two worlds slightly bigger than Earth. The second planet gets almost as much light as we do.'),
  toi715: L('Une planète une fois et demie plus large que la Terre, dans la zone habitable d’une vieille naine rouge. Une année y dure 19 jours.', 'A planet one and a half times as wide as Earth, in the habitable zone of an old red dwarf. A year there lasts 19 days.'),
  coconuts2: L('La planète est 7 500 fois plus loin de son étoile que la Terre du Soleil. Une seule année y dure 1,1 million d’années.', 'The planet is 7,500 times farther from its star than Earth is from the Sun. One year there lasts 1.1 million of ours.'),
  vir61: L('Une étoile presque jumelle du Soleil, visible à l’œil nu dans la Vierge, avec trois planètes plus près d’elle que Vénus ne l’est du Soleil.', 'A near twin of the Sun, visible to the naked eye in Virgo, with three planets closer in than Venus is to our Sun.'),
  anneaux: L('En 2007, l’étoile a clignoté pendant 56 jours. L’explication proposée : une planète aux anneaux larges de 180 millions de kilomètres. On ne l’a jamais revue, et l’orbite montrée ici est supposée.', 'In 2007 the star flickered for 56 days. The proposed cause: a planet with rings 180 million kilometres across. It has never been seen again, and the orbit shown here is assumed.'),
  hoth: L('L’étoile est trop faible pour être vue d’ici. On connaît ce monde grâce à sa gravité, qui a courbé la lumière d’une autre étoile en 2005.', 'The star is too faint to see from here. We know this world through its gravity, which bent another star’s light in 2005.'),
  gj1002: L('Deux planètes de la taille de la Terre autour d’une petite naine rouge calme, à moins de 16 années-lumière. Toutes deux sont dans la zone habitable.', 'Two Earth-mass planets around a small, quiet red dwarf less than 16 light-years away. Both lie in the habitable zone.'),
  gj1132: L('La première planète est l’une des rocheuses les plus proches que l’on puisse étudier. James Webb y cherche encore une atmosphère.', 'The first planet is one of the nearest rocky worlds we can study. James Webb is still looking for an atmosphere there.'),
  gj486: L('Une planète un tiers plus grosse que la Terre, chaude comme un four à pizza. De la vapeur d’eau a été captée ici, mais elle vient peut-être de l’étoile.', 'A planet a third larger than Earth, hot as a pizza oven. Water vapour was picked up here, but it may come from the star.'),
  gj12: L('Une planète de la taille de la Terre, trouvée en 2024 à 40 années-lumière. Son étoile est l’une des plus calmes de son genre.', 'An Earth-sized planet found in 2024, 40 light-years away. Its star is one of the quietest of its kind.'),
  hatp7: L('La planète passe au-dessus des pôles de son étoile, ou presque, au lieu de suivre son équateur.', 'The planet travels nearly over its star’s poles instead of following its equator.'),
  hatp11: L('Une planète de la taille de Neptune sur une orbite très penchée. En 2021, Hubble y a vu le premier signe d’un champ magnétique autour d’une exoplanète.', 'A Neptune-sized planet on a steeply tilted orbit. In 2021 it gave the first sign of a magnetic field around an exoplanet.'),
  hd20794: L('Une étoile proche du Soleil, visible à l’œil nu. Sa dernière planète traverse la zone habitable, puis en ressort, à chaque tour.', 'A Sun-like star visible to the naked eye. Its outer planet moves in and out of the habitable zone on every lap.'),
  k2138: L('Des amateurs ont trouvé ce système en 2017 en triant des données sur Internet. Cinq de ses planètes avancent au rythme de 3 pour 2.', 'Volunteers found this system in 2017 by sorting data online. Five of its planets keep a 3-to-2 beat.'),
  k23: L('Trois planètes un peu plus grandes que la Terre. La dernière est au bord chaud de la zone habitable.', 'Three planets a little larger than Earth. The outermost is at the warm edge of the habitable zone.'),
  kepler20: L('Six planètes, petites et grosses en alternance. Toutes tiendraient à l’intérieur de l’orbite de Mercure.', 'Six planets, small and large by turns. All of them would fit inside Mercury’s orbit.'),
  kepler78: L('Une seule planète, à trois rayons de son étoile. Elle finira avalée d’ici trois milliards d’années.', 'A single planet, three stellar radii from its star. It will be swallowed within three billion years.'),
  lhs3844: L('Une planète sans air, noire comme du basalte, qui fait le tour de son étoile en 11 heures.', 'An airless planet, dark as basalt, that circles its star in 11 hours.'),
  ltt3780: L('Une petite planète rocheuse et brûlante, puis une autre deux fois plus grosse, enveloppée de gaz : deux mondes nés ensemble et très différents.', 'A small, scorched, rocky planet, then another nearly twice as large and wrapped in gas: two worlds born together and very different.'),
  speculoos3: L('Une étoile à peine plus grosse que Jupiter. Sa planète a la taille de la Terre et une année de 17 heures.', 'A star barely larger than Jupiter. Its planet is the size of Earth, with a 17-hour year.'),
  toi561: L('L’étoile a dix milliards d’années, deux fois l’âge du Soleil. Sa première planète est peu dense, et James Webb lui a trouvé une atmosphère épaisse.', 'The star is ten billion years old, twice the Sun’s age. Its first planet is light for its size, and James Webb found signs of a thick atmosphere.'),
  wasp96: L('En juillet 2022, cette planète a donné l’une des premières mesures de James Webb : la trace nette de vapeur d’eau.', 'In July 2022 this planet gave one of James Webb’s first measurements: the clear mark of water vapour.'),
  wasp103: L('La planète est si près de son étoile que la gravité l’a déformée en ballon de rugby.', 'The planet is so close to its star that gravity has pulled it into a rugby ball.'),
  wasp193: L('Une géante plus grosse que Jupiter, sept fois plus légère. Elle a la densité d’une barbe à papa.', 'A giant larger than Jupiter and seven times lighter. It has the density of candyfloss.'),
  toi2109: L('Une géante qui boucle son année en 16 heures, la plus courte connue pour une planète de ce type.', 'A giant with a 16-hour year, the shortest known for a planet of its type.'),
  toi1452: L('Un monde peu dense pour sa taille : un tiers de sa masse pourrait être de l’eau. Un second soleil rouge brille non loin.', 'A world light for its size: up to a third of its mass could be water. A second red sun shines not far away.'),
  eri51: L('Une étoile jeune et chaude, visible à l’œil nu. Sa planète, photographiée en 2014, ressemble à Jupiter bébé.', 'A young, hot star visible to the naked eye. Its planet, photographed in 2014, looks like an infant Jupiter.'),
  aflep: L('Une jumelle du Soleil âgée de 24 millions d’années. On a photographié sa planète, l’une des plus légères vues en image.', 'A twin of the Sun, 24 million years old. Its planet has been photographed, one of the lightest ever caught in a picture.'),
};
/** Autour d'un pulsar. */
export const MORTS = new Set(['poltergeist', 'diamant']);
export const SYSTEMES: Systeme[] = [];
let cur: Systeme | null = null; let tilt: number[] = [];
const close = () => { if (!cur) return; cur.incl = tilt.length ? tilt.reduce((a, b) => a + b, 0) / tilt.length : 90; cur.far = Math.max(...cur.planets.map((p) => p.a * (1 + p.e))); };
for (const line of raw.split(/\r?\n/)) {
  if (!line || line[0] === '#') continue;
  const c = line.trim().split('|');
  if (line[0] !== ' ') {
    close(); tilt = [];
    const both = (c[2].includes('/') ? c[2].split('/') : [c[2], c[2]]) as [string, string];
    // Un pulsar fait une dizaine de kilomètres de rayon ; pour OGLE, on prend une naine rouge typique de sa masse.
    const dead = MORTS.has(c[0]); const t = c[7] ? +c[7] : dead ? 30_000 : 3200;
    const lum = c[8] ? +c[8] : null;
    cur = { id: c[0], star: c[1], name: L(both[0], both[1]), both, ra: +c[3], de: +c[4], d: +c[5], r: c[6] ? +c[6] * RS : dead ? 10 : 0.23 * RS, t, lum, incl: 90, zone: lum ? [Math.sqrt(lum / edge(IN, t)) * AU_KM, Math.sqrt(lum / edge(OUT, t)) * AU_KM] : null, planets: [], far: 0, say: SAY[c[0]] };
    SYSTEMES.push(cur);
  } else {
    const s = cur!; const a = +c[2] * AU_KM; const re = +c[4]; const t = c[5] ? +c[5] : null; const own = ASTRE[c[0]];
    if (c[6]) tilt.push(+c[6]);
    const [genre, tons] = aspect(c[0], re, t);
    if (own) s.d = own.d;
    s.planets.push({ id: c[0], name: own?.name ?? c[1], sys: s.id, a, p: +c[3], t0: c[7] ? +c[7] : null, phase: (hash(c[0]) % 628) / 100, e: c[9] ? +c[9] : 0, w: c[10] ? ((+c[10] - 90) * Math.PI) / 180 : 0, r: own?.r ?? re * RT, t, y: +c[8], flux: s.lum ? s.lum / (+c[2]) ** 2 : null, zone: !!s.zone && a >= s.zone[0] && a <= s.zone[1], genre, tons, seed: (hash(c[0]) % 97) / 3 });
  }
}
close();
export const SYS: Record<string, Systeme> = Object.fromEntries(SYSTEMES.map((s) => [s.id, s]));
export const PLANETE: Record<string, Planete> = Object.fromEntries(SYSTEMES.flatMap((s) => s.planets.map((p) => [p.id, p])));
/** Anomalie moyenne quand la planète passe devant son étoile. */
const devant = (p: Planete) => { const E = 2 * Math.atan(Math.sqrt((1 - p.e) / (1 + p.e)) * Math.tan(-p.w / 2)); return E - p.e * Math.sin(E); };
/** Où est la planète un jour donné : angle (zéro quand elle passe devant l'étoile) et distance à l'étoile. Loi de Kepler. */
export function orbite(p: Planete, day: number): [number, number] {
  const m = p.t0 === null ? p.phase + ((day / p.p) % 1) * 2 * Math.PI : (((day - p.t0) / p.p) % 1) * 2 * Math.PI;
  if (!p.e) return [m, p.a];
  let M = (m + (p.t0 === null ? 0 : devant(p))) % (2 * Math.PI); if (M > Math.PI) M -= 2 * Math.PI; else if (M < -Math.PI) M += 2 * Math.PI;
  let E = p.e > 0.7 ? Math.sign(M || 1) * Math.PI * Math.min(1, Math.cbrt(Math.abs(M) / Math.PI)) : M; for (let i = 0; i < 30; i++) { const d = (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-9) break; }
  return [2 * Math.atan2(Math.sqrt(1 + p.e) * Math.sin(E / 2), Math.sqrt(1 - p.e) * Math.cos(E / 2)) + p.w, p.a * (1 - p.e * Math.cos(E))];
}
/** Kepler-16 B, la seconde étoile (Doyle et al. 2011) : écart entre les deux, période, part de la masse. */
export const DUO = { id: 'e-tatooine-b', sys: 'tatooine', gap: 0.22431 * AU_KM, p: 41.07922, k: 0.20255 / (0.6897 + 0.20255), r: 0.22623 * RS, t: 3300, w: 0.045 };
/** Largeur de l'étoile dans le ciel de la planète, comparée à notre Soleil. */
export const soleilVu = (s: Systeme, p: Planete) => s.r / p.a / (RS / AU_KM);
/** Ces planètes ne passent pas devant leur étoile : leur taille est estimée, pas mesurée. */
const FLOU = new Set(['proximab', 'pegase', 'hr8799', 'poltergeist', 'hoth', 'barnard-s', 'epseri-s', 'teegarden', 'gj876', 'gj581', 'diamant', 'betapic-s', 'wolf1061', 'ross128-s', 'tauceti-s', 'hd20782', 'upsand', 'gj504', 'coconuts2', 'vir61', 'anneaux']); const FLOUES = new Set(['cancri-b', 'cancri-c', 'cancri-f', 'cancri-d', 'k218-c', 'aumic-e', 'wasp107-c', 'gj367-c', 'gj367-d', 'l9859-e', 'l9859-f', 'hd219134-f', 'hd219134-d', 'hd219134-g', 'hd219134-h', 'kepler10-d', 'coton-e']);
export const estimee = (p: Planete) => FLOU.has(p.sys) || FLOUES.has(p.id);

