import { RELIEFS } from '../univers/terrains';
import { AL, ASTRE, KINDS, type Astre } from './astres';
import { has, microscopes, MONDES } from './base';
import { L } from './i18n';
import { addEclats, read, spot, write } from './storage';
import { big, num } from './unites';

/* ---------- Spectres ---------- */
/** Une raie : longueur d'onde en micromètres (ou énergie en keV pour les rayons X), largeur, force. Une force négative ajoute de la lumière au lieu d'en retirer. */
export interface Raie { l: number; w: number; p: number; nom: string }
export interface Spectre { bande: 'visible' | 'infrarouge' | 'x'; raies: Raie[]; /** Température du fond lumineux, ou rien pour un fond plat. */ fond: number | null; dit: string; /** Mesure réelle publiée, ou modèle tiré de la température. */ reel: boolean }
export const BANDES = { visible: [0.38, 0.75], infrarouge: [0.55, 5], x: [1, 10] } as const;
const [EAU, GLACE, METHANE, GAZ, FER, AZOTE, SOUFRE, PYROX, ARGILE] = [L('eau', 'water'), L('glace d’eau', 'water ice'), L('méthane', 'methane'), L('gaz carbonique', 'carbon dioxide'), L('fer', 'iron'), L('glace d’azote', 'nitrogen ice'), L('dioxyde de soufre', 'sulfur dioxide'), L('pyroxène', 'pyroxene'), L('argiles hydratées', 'hydrated clays')];
const [HYDRO, HELI, CALC, SODI, TITA, OXY] = [L('hydrogène', 'hydrogen'), L('hélium', 'helium'), 'calcium', 'sodium', L('oxyde de titane', 'titanium oxide'), L('oxygène', 'oxygen')];
const R = (nom: string, w: number, p: number, ...l: number[]): Raie[] => l.map((x) => ({ l: x, w, p, nom }));
const glace = [...R(GLACE, 0.07, 0.4, 1.5), ...R(GLACE, 0.02, 0.15, 1.65), ...R(GLACE, 0.09, 0.5, 2.02), ...R(GLACE, 0.2, 0.75, 3.0)];
const methane = [...R(METHANE, 0.02, 0.3, 0.73), ...R(METHANE, 0.03, 0.55, 0.89), ...R(METHANE, 0.04, 0.5, 1.15), ...R(METHANE, 0.06, 0.65, 1.4), ...R(METHANE, 0.08, 0.75, 1.7), ...R(METHANE, 0.12, 0.85, 2.3), ...R(METHANE, 0.18, 0.9, 3.3)];
const givre = [...R(METHANE, 0.03, 0.3, 0.89), ...R(METHANE, 0.04, 0.5, 1.68), ...R(METHANE, 0.06, 0.6, 2.32), ...R(METHANE, 0.15, 0.8, 3.3)];
const roche = [...R(PYROX, 0.12, 0.28, 0.95), ...R(PYROX, 0.2, 0.22, 1.95)];
const vus = (raies: Raie[], fr: string, en: string): Spectre => ({ bande: 'infrarouge', raies, fond: null, dit: L(fr, en), reel: true });
const CORPS: Record<string, Spectre> = {
  terre: vus([...R(OXY, 0.01, 0.5, 0.76), ...R(EAU, 0.03, 0.4, 0.94), ...R(EAU, 0.03, 0.45, 1.13), ...R(EAU, 0.06, 0.9, 1.38), ...R(EAU, 0.08, 0.95, 1.87), ...R(GAZ, 0.05, 0.9, 4.3)], 'L’oxygène et la vapeur d’eau ensemble : c’est la signature d’un monde vivant.', 'Oxygen and water vapour together: that is the signature of a living world.'),
  venus: vus([...R(GAZ, 0.03, 0.35, 1.43), ...R(GAZ, 0.03, 0.4, 1.6), ...R(GAZ, 0.06, 0.7, 2.0), ...R(GAZ, 0.07, 0.85, 2.7), ...R(GAZ, 0.07, 0.95, 4.3)], 'Le gaz carbonique fait 96 % de l’air. Il efface presque tout le reste.', 'Carbon dioxide makes up 96% of the air. It hides nearly everything else.'),
  mars: vus([...R(L('oxyde de fer', 'iron oxide'), 0.09, 0.3, 0.86), ...R(GAZ, 0.03, 0.4, 2.0), ...R(GAZ, 0.06, 0.6, 2.7), ...R(GAZ, 0.05, 0.85, 4.3)], 'Le creux à gauche vient de la rouille du sol, les autres de l’air très mince.', 'The dip on the left comes from rust in the ground, the others from the very thin air.'),
  mercure: vus([], 'Presque aucun creux : ses roches contiennent très peu de fer.', 'Hardly any dips: its rocks contain very little iron.'),
  jupiter: vus([...methane, ...R('ammoniac', 0.09, 0.4, 2.0)].map((x) => (x.nom === 'ammoniac' ? { ...x, nom: L('ammoniac', 'ammonia') } : x)), 'Le méthane creuse l’infrarouge, l’ammoniac forme les nuages clairs.', 'Methane carves up the infrared, and ammonia makes the pale clouds.'),
  saturne: vus(methane, 'Mêmes gaz que Jupiter, avec un peu plus de méthane.', 'The same gases as Jupiter, with a little more methane.'),
  uranus: vus([...R(METHANE, 0.02, 0.5, 0.62), ...methane], 'Le méthane avale la lumière rouge. Voilà pourquoi la planète est bleu-vert.', 'Methane swallows red light. That is why the planet looks blue-green.'),
  neptune: vus([...R(METHANE, 0.02, 0.5, 0.62), ...methane], 'Le méthane avale la lumière rouge et laisse passer le bleu.', 'Methane swallows red light and lets the blue through.'),
  titan: vus(methane, 'Une brume épaisse de méthane. On ne voit le sol qu’entre deux creux.', 'A thick methane haze. The ground only shows between two dips.'),
  io: vus([...R(SOUFRE, 0.02, 0.15, 2.0), ...R(SOUFRE, 0.05, 0.85, 4.07)], 'Du givre de dioxyde de soufre, craché par les volcans. Pas une trace d’eau.', 'Sulfur dioxide frost, thrown out by volcanoes. Not a trace of water.'),
  lune: vus([...roche, ...R(L('eau liée aux roches', 'water bound to rock'), 0.12, 0.12, 2.9)], 'Le pyroxène, un minéral des basaltes, et une trace d’eau liée aux grains.', 'Pyroxene, a mineral found in basalt, and a trace of water bound to the grains.'),
  triton: vus([...R(METHANE, 0.04, 0.4, 1.68), ...R(AZOTE, 0.02, 0.4, 2.15), ...R(METHANE, 0.05, 0.5, 2.32)], 'De l’azote gelé, mêlé d’un peu de méthane.', 'Frozen nitrogen, mixed with a little methane.'),
  pluton: vus([...givre, ...R(AZOTE, 0.02, 0.25, 2.15)], 'De la glace d’azote et de méthane, posée sur de la glace d’eau dure comme la roche.', 'Nitrogen and methane ice, resting on water ice as hard as rock.'),
  eris: vus(givre, 'Une surface très claire, couverte de méthane gelé.', 'A very bright surface, covered in frozen methane.'), makemake: vus(givre, 'Du méthane gelé en gros grains.', 'Frozen methane in large grains.'),
  ceres: vus([...R(L('argiles à l’ammoniac', 'ammonia-bearing clays'), 0.06, 0.45, 3.06), ...R(ARGILE, 0.05, 0.4, 2.72), ...R('carbonates', 0.08, 0.25, 3.95)], 'Des argiles et des carbonates : de l’eau salée a circulé ici.', 'Clays and carbonates: salty water once flowed here.'),
  vesta: vus([...R(PYROX, 0.12, 0.5, 0.93), ...R(PYROX, 0.2, 0.4, 1.97)], 'Du pyroxène très net. Des météorites tombées sur Terre portent la même signature.', 'Very clear pyroxene. Meteorites that fell to Earth carry the same signature.'),
};
for (const i of ['europe', 'ganymede', 'encelade', 'mimas', 'tethys', 'dione', 'rhea', 'japet', 'hyperion', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'haumea', 'quaoar']) CORPS[i] = vus(glace, 'Les creux de la glace d’eau, très froide et bien cristallisée.', 'The dips of water ice, very cold and well crystallised.');
CORPS.callisto = vus([...glace.map((x) => ({ ...x, p: x.p * 0.5 })), ...R(GAZ, 0.03, 0.2, 4.26)], 'De la glace d’eau salie par de la roche sombre, et un peu de gaz carbonique.', 'Water ice dirtied by dark rock, plus a little carbon dioxide.');
CORPS.charon = vus([...glace, ...R(L('ammoniac', 'ammonia'), 0.02, 0.12, 2.21)], 'De la glace d’eau et une trace d’ammoniac.', 'Water ice and a trace of ammonia.');
for (const i of ['eros', 'gaspra', 'ida', 'itokawa', 'apophis', 'didymos', 'dinkinesh', 'junon']) CORPS[i] = vus([...R(L('olivine et pyroxène', 'olivine and pyroxene'), 0.14, 0.3, 0.98), ...R(PYROX, 0.2, 0.14, 1.95)], 'De l’olivine et du pyroxène : un astéroïde rocheux, cousin des météorites les plus courantes.', 'Olivine and pyroxene: a rocky asteroid, related to the most common meteorites.');
for (const i of ['bennu', 'ryugu', 'hygiea', 'pallas']) CORPS[i] = vus(R(ARGILE, 0.12, 0.35, 2.75), 'Très sombre, avec la marque d’argiles formées dans l’eau il y a 4,5 milliards d’années.', 'Very dark, with the mark of clays formed in water 4.5 billion years ago.');
for (const i of ['tchouri', 'halley', 'halebopp', 'encke', 'hartley2', 'hyakutake', 'neowise2020', 'borissov']) CORPS[i] = { bande: 'visible', fond: 5772, reel: true, raies: [...R('cyanogène', 0.004, -0.8, 0.3883), ...R(L('carbone double', 'diatomic carbon'), 0.006, -0.35, 0.4737), ...R(L('carbone double', 'diatomic carbon'), 0.007, -0.6, 0.5165), ...R(L('carbone double', 'diatomic carbon'), 0.006, -0.3, 0.5636)].map((x) => (x.nom === 'cyanogène' ? { ...x, nom: L('cyanogène', 'cyanogen') } : x)), dit: L('La lumière du Soleil, plus celle des gaz de la comète. Le carbone double lui donne sa couleur verte.', 'Sunlight, plus the glow of the comet’s own gases. Diatomic carbon gives it a green colour.') };
/** Les exoplanètes dont l'atmosphère a vraiment été lue, pendant leur passage devant leur étoile. */
const EXO: Record<string, Raie[]> = { 'wasp39-b': [...R(SODI, 0.02, 0.3, 0.589), ...R(EAU, 0.1, 0.35, 1.4), ...R(EAU, 0.15, 0.3, 2.8), ...R(SOUFRE, 0.05, 0.3, 4.05), ...R(GAZ, 0.09, 0.7, 4.3)], 'wasp96-b': [...R(SODI, 0.03, 0.4, 0.589), ...R(EAU, 0.1, 0.45, 1.4)], 'hd209458-b': [...R(SODI, 0.02, 0.35, 0.589), ...R(EAU, 0.1, 0.3, 1.4)], verre: [...R(SODI, 0.02, 0.35, 0.589), ...R(EAU, 0.1, 0.35, 1.4)], k218: [...R(METHANE, 0.18, 0.4, 3.3), ...R(GAZ, 0.08, 0.35, 4.3)], 'wasp107-b': [...R(HELI, 0.02, 0.4, 1.083), ...R(EAU, 0.1, 0.3, 1.4), ...R(SOUFRE, 0.05, 0.25, 4.05)], 'wasp69-b': [...R(HELI, 0.02, 0.4, 1.083), ...R(EAU, 0.1, 0.25, 1.4)], 'wasp43-b': R(EAU, 0.1, 0.35, 1.4), 'wasp17-b': R(EAU, 0.1, 0.35, 1.4), 'wasp121-b': R(EAU, 0.1, 0.25, 1.4) };
for (const [i, r] of Object.entries(EXO)) CORPS[i] = vus(r, 'Lu dans la lumière de son étoile, filtrée par l’air de la planète quand elle passe devant.', 'Read in its star’s light, filtered through the planet’s air as it passes in front.');

const balmer = (p: number) => [...R(HYDRO, 0.0025, p, 0.4102), ...R(HYDRO, 0.0028, p, 0.434), ...R(HYDRO, 0.003, p, 0.4861), ...R(HYDRO, 0.0035, p, 0.6563)];
/** Classe d'une étoile d'après sa température de surface. */
export const classe = (t: number) => (t >= 30000 ? 'O' : t >= 10000 ? 'B' : t >= 7500 ? 'A' : t >= 6000 ? 'F' : t >= 5200 ? 'G' : t >= 3700 ? 'K' : t >= 2300 ? 'M' : t >= 1300 ? 'L' : t >= 500 ? 'T' : 'Y');
const COULEUR: Record<string, string> = { O: L('bleue, très chaude', 'blue, very hot'), B: L('blanc-bleu', 'blue-white'), A: L('blanche', 'white'), F: L('blanc-jaune', 'yellow-white'), G: L('jaune, comme le Soleil', 'yellow, like the Sun'), K: 'orange', M: L('rouge', 'red'), L: L('naine brune', 'brown dwarf'), T: L('naine brune au méthane', 'methane brown dwarf'), Y: L('naine brune presque froide', 'nearly cold brown dwarf') };
function etoile(t: number): Spectre {
  const c = classe(t); const v = (raies: Raie[], fr: string, en: string): Spectre => ({ bande: 'visible', raies, fond: t, dit: L(fr, en), reel: false });
  if (t < 2300) return { bande: 'infrarouge', fond: t, reel: false, raies: [...R(EAU, 0.08, 0.6, 1.4), ...R(EAU, 0.1, 0.65, 1.9), ...R(EAU, 0.16, 0.5, 2.8), ...(t < 1300 ? [...R(METHANE, 0.08, 0.6, 1.68), ...R(METHANE, 0.18, 0.7, 3.3)] : [])], dit: L('Trop froide pour briller en lumière visible. La vapeur d’eau découpe son infrarouge.', 'Too cool to shine in visible light. Water vapour cuts up its infrared.') };
  if (c === 'O') return v([...R(L('hélium ionisé', 'ionised helium'), 0.002, 0.35, 0.4542), ...R(L('hélium ionisé', 'ionised helium'), 0.002, 0.3, 0.4686), ...R(HELI, 0.002, 0.2, 0.4471), ...balmer(0.2)], 'Si chaude que l’hélium perd un électron. Très peu d’étoiles atteignent cette classe.', 'So hot that helium loses an electron. Very few stars reach this class.');
  if (c === 'B') return v([...R(HELI, 0.0022, 0.35, 0.4026, 0.4471, 0.5876), ...balmer(0.4)], 'L’hélium se voit clairement, à côté de l’hydrogène.', 'Helium shows clearly, next to hydrogen.');
  if (c === 'A') return v([...balmer(0.7), ...R(CALC, 0.0015, 0.2, 0.3934)], 'Les raies de l’hydrogène sont à leur maximum vers 9 500 degrés.', 'Hydrogen lines are at their strongest near 9,500 degrees.');
  if (c === 'F') return v([...balmer(0.45), ...R(CALC, 0.002, 0.5, 0.3934, 0.3968), ...R(SODI, 0.0014, 0.2, 0.5893)], 'L’hydrogène faiblit, le calcium et les métaux arrivent.', 'Hydrogen fades while calcium and metals appear.');
  if (c === 'G') return v([...R(CALC, 0.003, 0.75, 0.3934, 0.3968), ...R(L('molécule CH', 'CH molecule'), 0.002, 0.35, 0.4305), ...R(HYDRO, 0.0018, 0.35, 0.4861), ...R(L('magnésium', 'magnesium'), 0.002, 0.35, 0.5175), ...R(FER, 0.001, 0.2, 0.527), ...R(SODI, 0.0016, 0.35, 0.5893), ...R(HYDRO, 0.002, 0.4, 0.6563)], 'Du calcium, du fer, du sodium : les mêmes atomes que dans une roche terrestre.', 'Calcium, iron, sodium: the same atoms as in a rock on Earth.');
  if (c === 'K') return v([...R(CALC, 0.004, 0.85, 0.3934, 0.3968), ...R(CALC, 0.002, 0.5, 0.4227), ...R(L('magnésium', 'magnesium'), 0.003, 0.5, 0.5175), ...R(SODI, 0.0025, 0.55, 0.5893), ...R(HYDRO, 0.0015, 0.2, 0.6563)], 'Les métaux dominent, l’hydrogène se voit à peine.', 'Metals dominate and hydrogen barely shows.');
  return v([...R(TITA, 0.005, 0.35, 0.4761, 0.4954, 0.5167), ...R(TITA, 0.007, 0.45, 0.5448, 0.5862, 0.6159), ...R(TITA, 0.009, 0.55, 0.6651, 0.7053), ...R(SODI, 0.002, 0.5, 0.5893)], 'Assez froide pour que des molécules survivent : l’oxyde de titane creuse de larges bandes.', 'Cool enough for molecules to survive: titanium oxide carves wide bands.');
}
const SANS_GAZ = ['cheval', 'boomerang', 'rhum', 'barnard68', 'coalsack', 'sorciere', 'v838', 'rhooph', 'cassiopeea', 'tycho', 'keplersn', 'sn1006', 'maindieu', 'g19'];
const BLAZARS = ['bllac', 'mrk421', 'oj287', 'pks2155', 'txs0506', 's50014']; const QUASARS = ['quasar', 'ton618', 'j0529', 'ngc4151', 'm77']; const REPAS = ['cygnus', 'cygx3', 'grs1915', 'v404', 'ss433'];
/** Le spectre d'un astre, ou rien quand personne n'en a publié ou qu'il n'apprendrait rien. */
export function spectre(a: Astre): Spectre | null {
  if (CORPS[a.id]) return CORPS[a.id];
  if (a.kind === 'star' && a.t) return etoile(a.t);
  if (a.id === 'siriusb') return { bande: 'visible', fond: 25000, reel: true, raies: balmer(0.55).map((x) => ({ ...x, w: x.w * 3.2 })), dit: L('Rien que de l’hydrogène, en raies très larges : la gravité écrase les atomes.', 'Nothing but hydrogen, in very wide lines: gravity crushes the atoms together.') };
  if (a.id === 'vanmaanen') return { bande: 'visible', fond: 6200, reel: true, raies: R(CALC, 0.005, 0.7, 0.3934, 0.3968), dit: L('Du calcium là où il devrait avoir coulé depuis longtemps : l’étoile avale encore des débris de planètes.', 'Calcium that should have sunk long ago: the star is still swallowing planet debris.') };
  if (QUASARS.includes(a.id)) return { bande: 'visible', fond: null, reel: true, raies: [...R(HYDRO, 0.007, -0.9, 0.4861), ...R(HYDRO, 0.007, -0.45, 0.434), ...R(OXY, 0.002, -0.7, 0.5007), ...R(HYDRO, 0.009, -1.4, 0.6563)], dit: L('Des raies très larges : le gaz tourne autour du trou noir à des milliers de kilomètres par seconde.', 'Very wide lines: the gas circles the black hole at thousands of kilometres per second.') };
  if (BLAZARS.includes(a.id)) return { bande: 'visible', fond: null, reel: true, raies: [], dit: L('Aucune raie. Le jet pointe vers nous et sa lumière noie tout le reste.', 'No lines at all. The jet points at us and its light drowns everything else.') };
  if (REPAS.includes(a.id)) return { bande: 'x', fond: null, reel: true, raies: R(FER, 0.35, -0.55, 6.4), dit: L('En rayons X, une raie du fer étirée par la gravité et la vitesse du disque.', 'In X-rays, an iron line stretched by gravity and by the speed of the disc.') };
  if (a.kind === 'nebula' && !SANS_GAZ.includes(a.id)) return { bande: 'visible', fond: null, reel: true, raies: [...R(HYDRO, 0.0016, -0.7, 0.4861), ...R(OXY, 0.0016, -0.6, 0.4959), ...R(OXY, 0.0016, -1.6, 0.5007), ...R(HELI, 0.0014, -0.25, 0.5876), ...R(L('azote', 'nitrogen'), 0.0014, -0.35, 0.6548), ...R(HYDRO, 0.0018, -2, 0.6563), ...R(L('azote', 'nitrogen'), 0.0014, -0.7, 0.6584), ...R(L('soufre', 'sulfur'), 0.0016, -0.35, 0.6724)], dit: L('Un gaz mince ne donne pas un arc-en-ciel, seulement quelques couleurs pures : le vert de l’oxygène, le rouge de l’hydrogène.', 'Thin gas makes no rainbow, only a few pure colours: the green of oxygen, the red of hydrogen.') };
  if (a.kind === 'cluster' || (a.kind === 'galaxy' && a.id !== 'df2')) { const g = a.kind === 'galaxy'; const z = g ? ((70 * a.d) / 3.2616e6) / 299792 : 0; const loin = g && a.d > 3e7 && z < 0.09; const k = loin ? 1 + z : 1; if (g && z >= 0.09) return null; return { bande: 'visible', fond: 5200, reel: false, raies: [...R(CALC, 0.0035, 0.55, 0.3934, 0.3968), ...R(L('molécule CH', 'CH molecule'), 0.0025, 0.3, 0.4305), ...R(L('magnésium', 'magnesium'), 0.0035, 0.35, 0.5175), ...R(SODI, 0.002, 0.3, 0.5893), ...(g ? R(HYDRO, 0.002, -0.4, 0.6563) : [])].map((x) => ({ ...x, l: x.l * k })), dit: loin ? L(`La lumière mêlée de ses étoiles. L’expansion de l’Univers décale chaque raie vers le rouge d’environ ${num(z * 100, 1)} %.`, `The blended light of its stars. The expansion of the Universe shifts every line towards red by about ${num(z * 100, 1)}%.`) : L('La lumière mêlée de milliers ou de milliards d’étoiles.', 'The blended light of thousands or billions of stars.') }; }
  return null;
}
/** Pourquoi il n'y a pas de spectre à montrer. */
export const muet = (a: Astre) => (a.kind === 'craft' ? L('Un engin ne brille pas : il renvoie seulement la lumière du Soleil.', 'A spacecraft does not shine: it only reflects sunlight.') : a.kind === 'exo' ? L('Personne n’a encore pu lire son atmosphère avec certitude.', 'Nobody has been able to read its atmosphere with certainty yet.') : a.kind === 'hole' ? L('Ce trou noir n’avale presque rien : il ne donne pas de spectre utile.', 'This black hole swallows almost nothing: it gives no useful spectrum.') : a.kind === 'dead' ? L('Une étoile à neutrons donne une lumière lisse, sans raie exploitable.', 'A neutron star gives smooth light, with no usable lines.') : L('Aucune raie marquante n’est connue pour cet astre.', 'No striking line is known for this body.'));
const planck = (l: number, t: number) => 1 / (l ** 5 * (Math.exp(Math.min(600, 14388 / (l * t))) - 1));
/** La courbe, entre 0 et 1, prête à dessiner. */
export function courbe(s: Spectre, n = 420): number[] {
  const [a, b] = BANDES[s.bande]; const y: number[] = []; let m = 0;
  for (let i = 0; i < n; i++) { const l = a + ((b - a) * i) / (n - 1); const f = s.fond ? planck(l, s.fond) : s.bande === 'x' ? (l / a) ** -1.1 : s.raies.some((r) => r.p < -1.5) ? 0.03 : s.raies.some((r) => r.p < 0) ? 0.35 : 1 - 0.35 * ((l - a) / (b - a)); y.push(f); if (f > m) m = f; } if (!s.fond && s.bande !== 'x') m = 1;
  const raies = y.map((f, i) => { const l = a + ((b - a) * i) / (n - 1); let k = 1; for (const r of s.raies) k *= r.p > 0 ? 1 - r.p * Math.exp(-(((l - r.l) / r.w) ** 2)) : 1; let e = 0; for (const r of s.raies) if (r.p < 0) e -= r.p * Math.exp(-(((l - r.l) / Math.max(r.w, (b - a) / n)) ** 2)); return (f / m) * k + e * (s.raies.some((q) => q.p < -1) ? 0.5 : 0.7) * (s.bande === 'x' ? 0.35 : 1); });
  const h = Math.max(...raies); return raies.map((v) => v / h);
}

/* ---------- Télémétrie ---------- */
/** Gravité mesurée, en m/s². Les autres viennent des reliefs du mode « au sol ». */
const PESE: Record<string, number> = { soleil: 274, terre: 9.81, jupiter: 24.8, saturne: 10.4, uranus: 8.87, neptune: 11.15, eris: 0.82, siriusb: 3.7e6, vela: 1.9e12 };
export const gravite = (a: Astre): number | null => PESE[a.id] ?? (a.kind === 'exo' ? null : RELIEFS[a.id]?.g ?? null);
export function duree(s: number): string {
  if (s < 1) return L(`${num(s, s < 0.01 ? 4 : 2)} seconde`, `${num(s, s < 0.01 ? 4 : 2)} seconds`); if (s < 90) return L(`${num(s, 1)} secondes`, `${num(s, 1)} seconds`); if (s < 5400) return `${num(s / 60)} minutes`; if (s < 172800) return L(`${num(s / 3600, 1)} heures`, `${num(s / 3600, 1)} hours`); if (s < 3.2e7) return L(`${num(s / 86400)} jours`, `${num(s / 86400)} days`);
  const y = s / 31557600; return L(`${big(y)}${/(million|milliard)s?$/.test(big(y)) ? ' d’années' : y < 2 ? ' an' : ' ans'}`, `${big(y)} years`);
}
export const lumiere = (a: Astre) => (a.d * AL) / 299792.458;
export function type(a: Astre): string { if (a.kind === 'star' && a.t) { const c = classe(a.t); return L(`${KINDS.star} de classe ${c}, ${COULEUR[c]}`, `Class ${c} star, ${COULEUR[c]}`); } return KINDS[a.kind]; }

/* ---------- Échantillons ---------- */
export type Prise = 'sol' | 'orbite';
export interface Tube { id: string; s: Prise; t: number; /** Fin de l'analyse. Absente tant qu'aucun laboratoire n'existe. */ fin?: number }
export interface Releve { id: string; s: Prise; t: number }
export const niveau = () => Math.max(...MONDES.map((w) => has(w).labo ?? 0));
export const place = () => 3 + niveau() + microscopes();
const MIN = 60_000; const DUREE: Record<Prise, number> = { orbite: 3 * MIN, sol: 10 * MIN }; const PAIE: Record<Prise, number> = { orbite: 15, sol: 40 };
export const attente = (s: Prise) => DUREE[s] * (1 - 0.14 * Math.max(0, niveau() - 1));
export const releves = () => read<Releve[]>('lab:releves', []);
export const fait = (id: string, s: Prise) => releves().some((r) => r.id === id && r.s === s);
/** La file, où chaque analyse commence quand la précédente finit. */
export function file(): Tube[] {
  const l = read<Tube[]>('lab:file', []); if (!niveau() || l.every((x) => x.fin)) return l;
  let fin = 0; for (const x of l) fin = x.fin = x.fin ?? Math.max(Date.now(), fin) + attente(x.s); write('lab:file', l); return l;
}
export const prets = () => read<Tube[]>('lab:file', []).filter((x) => x.fin && x.fin <= Date.now()).length;
export type Refus = 'plein' | 'deja' | 'file' | 'inconnu';
export function preleve(id: string, s: Prise): Refus | null {
  if (!ASTRE[id]) return 'inconnu'; if (fait(id, s)) return 'deja'; const l = file(); if (l.some((x) => x.id === id && x.s === s)) return 'file'; if (l.length >= place()) return 'plein';
  write('lab:file', [...l, { id, s, t: Date.now() }]); file(); return null;
}
export const jette = (id: string, s: Prise) => write('lab:file', file().filter((x) => !(x.id === id && x.s === s)));
/** Dépouille ce qui est prêt : des éclats, et l'astre entre dans l'Atlas et le Carnet. */
export function depouille(): { eclats: number; ids: string[] } {
  const l = file(); const now = Date.now(); const ok = l.filter((x) => x.fin && x.fin <= now); if (!ok.length) return { eclats: 0, ids: [] };
  write('lab:file', l.filter((x) => !ok.includes(x))); write('lab:releves', [...releves(), ...ok.map(({ id, s }) => ({ id, s, t: now }))].slice(-800)); const eclats = ok.reduce((n, x) => n + PAIE[x.s], 0); addEclats(eclats); spot(ok.map((x) => x.id)); return { eclats, ids: ok.map((x) => x.id) };
}
/** Ce que l'on sait du sol, d'après les missions qui l'ont touché ou survolé. */
const SOL: Record<string, string> = {
  terre: L('Du quartz, des feldspaths et des argiles, et de la matière vivante presque partout.', 'Quartz, feldspar and clay, and living matter almost everywhere.'), lune: L('Du basalte dans les mers, de l’anorthosite claire sur les plateaux. Les plus vieux échantillons Apollo ont plus de 4,4 milliards d’années.', 'Basalt in the maria, pale anorthosite in the highlands. The oldest Apollo samples are over 4.4 billion years old.'),
  mars: L('Du basalte rouillé, des sulfates, et des perchlorates, des sels toxiques pour nous.', 'Rusted basalt, sulfates, and perchlorates, salts that are toxic to us.'), venus: L('Un basalte proche de celui de nos fonds marins, d’après les sondes Venera.', 'Basalt close to that of our ocean floors, according to the Venera probes.'), mercure: L('Beaucoup de magnésium et de soufre, très peu de fer en surface.', 'Plenty of magnesium and sulfur, very little iron at the surface.'),
  titan: L('Des grains de matière organique et des galets de glace d’eau, vus par la sonde Huygens.', 'Grains of organic matter and pebbles of water ice, seen by the Huygens probe.'), europe: L('De la glace d’eau et des sels, dont du sel de table venu sans doute de l’océan caché.', 'Water ice and salts, including table salt that probably came from the hidden ocean.'), ganymede: L('De la glace d’eau, des roches et des sels.', 'Water ice, rock and salts.'), callisto: L('Un mélange de glace et de roche sombre, presque inchangé depuis 4 milliards d’années.', 'A mix of ice and dark rock, almost unchanged for 4 billion years.'),
  encelade: L('Une neige de glace très fine, retombée des geysers. Leurs grains contiennent des sels, des phosphates et des molécules organiques.', 'Very fine ice snow, fallen back from the geysers. Their grains contain salts, phosphates and organic molecules.'), io: L('Du soufre, du givre de dioxyde de soufre et des laves de silicates.', 'Sulfur, sulfur dioxide frost and silicate lava.'), triton: L('De la glace d’azote, de méthane et d’eau.', 'Nitrogen, methane and water ice.'), pluton: L('De la glace d’azote et de méthane, et des poussières rougeâtres appelées tholines.', 'Nitrogen and methane ice, and reddish dust called tholins.'),
  ceres: L('Des argiles et du carbonate de sodium, laissé par une saumure remontée des profondeurs.', 'Clays and sodium carbonate, left by brine that rose from below.'), vesta: L('Une roche volcanique, la même que certaines météorites tombées sur Terre.', 'Volcanic rock, the same as some meteorites that fell to Earth.'), itokawa: L('Des grains de chondrite ordinaire, rapportés par Hayabusa en 2010.', 'Grains of ordinary chondrite, returned by Hayabusa in 2010.'), eros: L('De l’olivine et du pyroxène, comme les chondrites ordinaires.', 'Olivine and pyroxene, like ordinary chondrites.'),
  ryugu: L('Des argiles, des carbonates et des acides aminés, rapportés par Hayabusa2 en 2020.', 'Clays, carbonates and amino acids, returned by Hayabusa2 in 2020.'), bennu: L('Des argiles, des phosphates et 14 des 20 acides aminés du vivant, rapportés par OSIRIS-REx en 2023.', 'Clays, phosphates and 14 of the 20 amino acids used by life, returned by OSIRIS-REx in 2023.'), tchouri: L('De la glace, beaucoup de poussière sombre riche en carbone, et de la glycine, un acide aminé.', 'Ice, plenty of dark carbon-rich dust, and glycine, an amino acid.'),
};
export function resultat(r: { id: string; s: Prise }): string { const a = ASTRE[r.id]; if (!a) return ''; if (r.s === 'sol') return SOL[r.id] ?? (RELIEFS[r.id]?.glace ? L('De la glace d’eau, dure comme la pierre à cette température, mêlée de poussière.', 'Water ice, hard as stone at this temperature, mixed with dust.') : L('Une surface broyée par les impacts. Aucune mission ne l’a encore analysée sur place.', 'A surface crushed by impacts. No mission has analysed it on the spot yet.')); const s = spectre(a); return s ? s.dit : muet(a); }
const url = (texte: string, nom: string, mime: string) => { const u = URL.createObjectURL(new Blob([texte], { type: mime })); const a = document.createElement('a'); a.href = u; a.download = nom; a.click(); window.setTimeout(() => URL.revokeObjectURL(u), 5000); };
/** Télécharge les relevés. Le fichier est fabriqué sur l'appareil, rien n'est envoyé. */
export function exporte(quoi: 'json' | 'txt') {
  const l = releves().filter((r) => ASTRE[r.id]).map((r) => { const a = ASTRE[r.id]; return { nom: a.name, type: type(a), prise: r.s === 'sol' ? L('sol', 'ground') : L('orbite', 'orbit'), date: new Date(r.t).toISOString(), rayon_km: a.r, distance_al: a.d, temperature_k: a.t, gravite_ms2: gravite(a), resultat: resultat(r) }; });
  if (quoi === 'json') url(JSON.stringify({ app: 'apogee', releves: l }, null, 2), 'apogee-labo.json', 'application/json');
  else url(l.map((x) => [`${x.nom} (${x.type}, ${x.prise})`, x.date.slice(0, 10), x.resultat].join('\n')).join('\n\n'), 'apogee-labo.txt', 'text/plain;charset=utf-8');
}
