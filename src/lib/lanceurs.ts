import { L } from './i18n';

/**
 * De vrais lanceurs, avec leurs chiffres publiés (arrondis) : masses en kg, poussées en kN, impulsions en secondes.
 * `sl` : au niveau de la mer. `vac` : dans le vide.
 */
export interface Etage { name: string; dry: number; prop: number; sl: number; vac: number; isp0: number; isp: number; n: number; /** Moteurs visibles. */ eng: number; d: number; h: number }
export interface Lanceur {
  id: string; name: string; who: string; year: number; photo: string; need: number; site: string; lat: number; height: number;
  boost?: Etage; stages: Etage[]; coiffe: number;
  /** Charge utile en orbite basse, kg. */
  leo: number;
  /** Charge utile selon l'énergie de départ : [C3 en km²/s², kg]. */
  cap: [number, number][];
  fuel: string; text: string; color: string;
  /** Le corps central ne s'allume qu'une fois les propulseurs presque vides. */
  tard?: boolean;
  /** Charge que son étage supérieur sait vraiment finir de mettre en orbite basse : le nôtre est fait pour les longs trajets. */
  basse?: number;
  /** Jamais construit : dessiné, puis abandonné. */
  projet?: boolean;
}
const st = (name: string, dry: number, prop: number, sl: number, vac: number, isp0: number, isp: number, d: number, h: number, eng = 1, n = 1): Etage => ({ name, dry, prop, sl, vac, isp0, isp, d, h, eng, n });
const [S1, S2, S3] = [L('premier étage', 'first stage'), L('deuxième étage', 'second stage'), L('troisième étage', 'third stage')];
const [BO, UP] = [L('propulseurs', 'boosters'), L('étage supérieur', 'upper stage')];
const KSC = L('Cap Canaveral, Floride', 'Cape Canaveral, Florida');
export const LANCEURS: Lanceur[] = [
  { id: 'redstone', name: 'Mercury-Redstone', who: 'NASA', year: 1961, photo: 'redstone', need: 0, site: KSC, lat: 28.5, height: 25, coiffe: 0, leo: 0, cap: [], color: '#e8ebee', fuel: L('Alcool et oxygène liquide', 'Alcohol and liquid oxygen'),
    stages: [st(S1, 4_000, 24_300, 350, 414, 215, 248, 1.78, 17.7)], text: L('Un missile adapté pour un homme. Trop faible pour l’orbite : il monte, puis retombe quinze minutes plus tard.', 'A missile adapted for a person. Too weak for orbit: it goes up and falls back fifteen minutes later.') },
  { id: 'electron', name: 'Electron', who: 'Rocket Lab', year: 2017, photo: '', need: 1, site: L('Mahia, Nouvelle-Zélande', 'Mahia, New Zealand'), lat: -39.3, height: 18, coiffe: 50, leo: 300, cap: [[-2, 40], [0, 35], [10, 20]], color: '#26282c', fuel: L('Kérosène et oxygène liquide', 'Kerosene and liquid oxygen'),
    stages: [st(S1, 950, 9_250, 190, 224, 303, 311, 1.2, 12.1, 9), st(S2, 250, 2_050, 25.8, 25.8, 343, 343, 1.2, 2.4)], text: L('Haute comme six étages, en fibre de carbone. Ses moteurs sont imprimés en 3D et leurs pompes tournent sur batterie.', 'As tall as a six-storey building, in carbon fibre. Its engines are 3D printed and their pumps run on batteries.') },
  { id: 'soyouz', name: 'Soyouz-2.1b', who: 'Roscosmos', year: 2006, photo: 'soyouz2', need: 2, site: L('Baïkonour, Kazakhstan', 'Baikonur, Kazakhstan'), lat: 45.9, height: 46, coiffe: 1_700, leo: 8_200, cap: [[-2, 2_350], [0, 2_100], [10, 1_600], [20, 1_200], [40, 600]], color: '#c9ccc2', fuel: L('Kérosène et oxygène liquide', 'Kerosene and liquid oxygen'),
    boost: st(BO, 3_784, 39_160, 838, 1_021, 263, 320, 2.68, 19.6, 4, 4), stages: [st(S1, 6_545, 90_100, 792, 990, 258, 320, 2.95, 27.1, 4), st(S3, 2_355, 25_400, 298, 298, 359, 359, 2.66, 6.7, 4)], text: L('La descendante directe de la fusée de Gagarine. Sa famille a volé plus de 1 900 fois, un record.', 'The direct descendant of Gagarin’s rocket. Its family has flown over 1,900 times, a record.') },
  { id: 'falcon9', name: 'Falcon 9', who: 'SpaceX', year: 2010, photo: 'falcon9', need: 5, site: KSC, lat: 28.5, height: 70, coiffe: 1_900, leo: 22_800, cap: [[-2, 5_600], [0, 5_200], [10, 4_020], [20, 3_000], [40, 1_400], [60, 400]], color: '#f1f3f5', fuel: L('Kérosène et oxygène liquide', 'Kerosene and liquid oxygen'),
    stages: [st(S1, 25_600, 395_700, 7_607, 8_227, 282, 311, 3.66, 42.6, 9), st(S2, 3_900, 92_670, 981, 981, 348, 348, 3.66, 13.8)], text: L('Son premier étage revient se poser debout. Certains ont volé plus de trente fois.', 'Its first stage comes back and lands upright. Some have flown more than thirty times.') },
  { id: 'lvm3', name: 'LVM3', who: 'ISRO', year: 2017, photo: '', need: 7, tard: true, site: L('Sriharikota, Inde', 'Sriharikota, India'), lat: 13.7, height: 43.5, coiffe: 2_500, leo: 8_000, cap: [[-2, 3_950], [0, 2_900], [10, 2_000], [20, 1_300], [40, 400]], color: '#ecebe6', fuel: L('Poudre, puis hydrogène liquide', 'Solid propellant, then liquid hydrogen'),
    boost: st(BO, 31_000, 205_000, 4_100, 4_450, 253, 274.5, 3.2, 25.7, 1, 2), stages: [st(S1, 9_500, 115_000, 1_530, 1_600, 278, 293, 4, 21.4, 2), st(UP, 4_300, 28_000, 200, 200, 442, 442, 4, 11.5)], text: L('Au décollage, seuls les deux propulseurs à poudre brûlent. Le corps central s’allume en vol, près de deux minutes plus tard.', 'At lift-off only the two solid boosters burn. The core lights in flight, almost two minutes later.') },
  { id: 'ariane6', name: 'Ariane 64', who: 'ArianeGroup, ESA', year: 2024, photo: 'ariane6', need: 9, site: L('Kourou, Guyane', 'Kourou, French Guiana'), lat: 5.2, height: 62, coiffe: 2_600, leo: 21_650, cap: [[-2, 8_900], [0, 8_600], [10, 6_900], [20, 5_300], [40, 3_200], [60, 1_800], [85, 700]], color: '#f4f4f2', fuel: L('Hydrogène et oxygène liquides', 'Liquid hydrogen and oxygen'),
    boost: st(BO, 11_000, 142_000, 3_400, 3_650, 255, 279, 3.4, 22, 1, 4), stages: [st(S1, 16_000, 148_000, 960, 1_370, 310, 431, 5.4, 40), st(UP, 6_500, 31_000, 180, 180, 457, 457, 5.4, 11.6)], text: L('Lancée presque à l’équateur, elle profite au mieux de l’élan de la rotation terrestre : 463 m/s gratuits.', 'Launched almost from the equator, it gets the most out of Earth’s spin: 463 m/s for free.') },
  { id: 'atlasv', name: 'Atlas V 551', who: 'United Launch Alliance', year: 2002, photo: '', need: 11, site: KSC, lat: 28.5, height: 62, coiffe: 4_000, leo: 18_850, cap: [[-2, 6_700], [0, 6_400], [10, 5_300], [20, 4_400], [31, 3_650], [40, 2_900], [60, 1_900], [85, 1_150], [110, 780], [160, 480]], color: '#b07a48', fuel: L('Kérosène, puis hydrogène', 'Kerosene, then hydrogen'),
    boost: st(BO, 4_100, 42_600, 1_500, 1_650, 255, 279, 1.58, 18, 1, 5), stages: [st(S1, 21_054, 284_089, 3_827, 4_152, 311, 338, 3.81, 32.5, 2), st(UP, 2_316, 20_830, 101.8, 101.8, 450, 450, 3.05, 12.7)], text: L('Cinq propulseurs d’un seul côté ou presque : les moteurs penchent pour compenser. Elle a lancé New Horizons, Juno et Curiosity.', 'Five boosters bunched mostly on one side: the engines tilt to make up for it. It launched New Horizons, Juno and Curiosity.') },
  { id: 'falconheavy', name: 'Falcon Heavy', who: 'SpaceX', year: 2018, photo: 'falconheavy', need: 14, site: KSC, lat: 28.5, height: 70, coiffe: 1_900, leo: 63_800, cap: [[-2, 21_000], [0, 20_000], [10, 16_800], [20, 13_500], [40, 9_600], [60, 6_900], [85, 4_900], [110, 4_000], [160, 3_000]], color: '#f1f3f5', fuel: L('Kérosène et oxygène liquide', 'Kerosene and liquid oxygen'),
    boost: st(BO, 22_500, 395_700, 7_607, 8_227, 282, 311, 3.66, 42.6, 9, 2), stages: [st(S1, 25_600, 395_700, 7_607, 8_227, 282, 311, 3.66, 42.6, 9), st(S2, 3_900, 92_670, 981, 981, 348, 348, 3.66, 13.8)], text: L('Trois premiers étages de Falcon 9 côte à côte, 27 moteurs. Son vol d’essai a envoyé une voiture au-delà de Mars.', 'Three Falcon 9 first stages side by side, 27 engines. Its test flight sent a car beyond Mars.') },
  { id: 'navette', name: L('Navette spatiale', 'Space Shuttle'), who: 'NASA', year: 1981, photo: 'navette', need: 17, site: KSC, lat: 28.5, height: 56, coiffe: 0, leo: 24_400, cap: [], color: '#d9793a', fuel: L('Poudre et hydrogène', 'Solid propellant and hydrogen'),
    boost: st(BO, 91_000, 500_000, 11_800, 12_900, 242, 269, 3.71, 45.5, 1, 2), stages: [st(L('réservoir externe', 'external tank'), 114_500, 729_500, 5_255, 6_270, 366, 452, 8.4, 56, 3)], text: L('Un avion de 78 tonnes accroché à son réservoir. Il a volé 135 fois, livré Hubble et bâti la Station. Pour aller au-delà de l’orbite basse, il fallait un étage de plus dans sa soute.', 'A 78-tonne aeroplane strapped to its fuel tank. It flew 135 times, delivered Hubble and built the Station. Going beyond low orbit took an extra stage in its cargo bay.') },
  { id: 'saturnv', name: 'Saturn V', who: 'NASA', year: 1967, photo: 'saturnv', need: 20, site: KSC, lat: 28.5, height: 111, coiffe: 4_000, leo: 140_000, cap: [[-2, 48_600], [0, 46_000], [10, 38_000], [20, 31_000], [40, 19_000], [60, 10_000], [85, 3_000]], color: '#f3f3ef', fuel: L('Kérosène, puis hydrogène', 'Kerosene, then hydrogen'),
    stages: [st(S1, 130_000, 2_160_000, 33_850, 38_850, 263, 304, 10.1, 42, 5), st(S2, 40_100, 451_600, 5_141, 5_141, 421, 421, 10.1, 24.9, 5), st(S3, 13_500, 109_000, 1_033, 1_033, 421, 421, 6.6, 17.8)], text: L('Treize vols, aucun échec grave, et tous les humains qui ont marché sur la Lune.', 'Thirteen flights, no serious failure, and every human who has walked on the Moon.') },
  { id: 'newglenn', name: 'New Glenn', who: 'Blue Origin', year: 2025, photo: '', need: 24, site: KSC, lat: 28.5, height: 98, coiffe: 7_000, leo: 45_000, cap: [[-2, 7_000], [0, 6_500], [10, 5_000], [20, 3_800], [40, 1_900], [60, 700]], color: '#edeff1', fuel: L('Méthane, puis hydrogène', 'Methane, then hydrogen'),
    stages: [st(S1, 100_000, 1_120_000, 17_100, 19_000, 310, 339, 7, 57.5, 7), st(S2, 19_000, 175_000, 1_430, 1_430, 445, 445, 7, 18.6, 2)], text: L('Sa coiffe de sept mètres avalerait un bus à deux étages debout. Le premier étage se pose en mer ; son constructeur ne publie pas toutes les masses, celles-ci sont estimées.', 'Its seven-metre fairing would swallow a double-decker bus standing on end. The first stage lands at sea; its maker does not publish every mass, so some here are estimates.') },
  { id: 'sls', name: 'SLS', who: 'NASA', year: 2022, photo: 'sls', need: 27, site: KSC, lat: 28.5, height: 98, coiffe: 3_000, leo: 95_000, cap: [[-2, 27_000], [0, 25_500], [10, 21_000], [20, 17_800], [40, 12_500], [60, 8_600], [85, 5_900], [110, 4_300], [160, 2_100]], color: '#d9793a', fuel: L('Hydrogène et oxygène liquides', 'Liquid hydrogen and oxygen'),
    boost: st(BO, 98_000, 628_000, 12_500, 13_600, 242, 269, 3.7, 54, 1, 2), stages: [st(S1, 85_300, 979_000, 7_440, 9_116, 366, 452, 8.4, 64.6, 4), st(UP, 3_700, 28_600, 110, 110, 462, 462, 5, 13.7)], text: L('La fusée des missions Artemis. Quatre moteurs hérités de la navette, dont certains avaient déjà volé.', 'The rocket of the Artemis missions. Four engines inherited from the Shuttle, some of which had already flown.') },
  { id: 'starship', name: 'Starship', who: 'SpaceX', year: 2023, photo: 'starship', need: 34, site: L('Starbase, Texas', 'Starbase, Texas'), lat: 26, height: 123, coiffe: 0, leo: 150_000, cap: [[-2, 100_000], [10, 100_000], [20, 90_000], [40, 60_000], [85, 25_000], [110, 15_000], [160, 6_000]], color: '#c3c9cf', fuel: L('Méthane et oxygène liquides', 'Liquid methane and oxygen'),
    stages: [st(S1, 275_000, 3_400_000, 73_500, 80_000, 327, 350, 9, 71, 33), st(S2, 130_000, 1_400_000, 13_000, 14_700, 340, 366, 9, 52, 6)], text: L('La plus puissante jamais construite. Au-delà de l’orbite basse, elle doit être ravitaillée dans l’espace : ses chiffres le supposent fait.', 'The most powerful ever built. Beyond low orbit it has to be refuelled in space: its figures assume that has been done.') },
  { id: 'energia', name: 'Energia', who: 'NPO Energia', year: 1987, photo: '', need: 44, site: L('Baïkonour, Kazakhstan', 'Baikonur, Kazakhstan'), lat: 45.9, height: 59, coiffe: 0, leo: 100_000, cap: [[-2, 32_000], [0, 30_000], [10, 24_500], [20, 19_500], [40, 12_000], [60, 7_000], [85, 3_200]], color: '#d9dbd6', fuel: L('Kérosène, puis hydrogène', 'Kerosene, then hydrogen'),
    boost: st(BO, 35_000, 305_000, 7_257, 7_904, 309, 337, 3.92, 39.5, 4, 4), stages: [st(S1, 85_000, 703_000, 5_800, 7_500, 353, 455, 7.75, 58.8, 4)], text: L('Deux vols, deux succès pour la fusée, puis l’URSS a disparu. En 1987, sa charge Polious s’est retournée après la séparation et a freiné au lieu d’accélérer.', 'Two flights, two successes for the rocket, then the USSR was gone. In 1987 its Polyus payload flipped round after separation and braked instead of speeding up.') },
  { id: 'sls2', name: 'SLS Block 2', who: 'NASA', year: 2026, projet: true, basse: 70_000, photo: '', need: 58, site: KSC, lat: 28.5, height: 111, coiffe: 9_000, leo: 130_000, cap: [[-2, 46_000], [0, 43_000], [10, 36_500], [20, 30_500], [40, 21_000], [60, 14_000], [85, 9_000], [110, 6_000], [160, 3_000], [300, 900]], color: '#d9793a', fuel: L('Poudre et hydrogène', 'Solid propellant and hydrogen'),
    boost: st(BO, 85_000, 655_000, 14_200, 15_600, 251, 280, 3.7, 54, 1, 2), stages: [st(S1, 85_300, 979_000, 7_600, 9_290, 366, 452, 8.4, 64.6, 4), st(UP, 14_000, 129_000, 433, 433, 460, 460, 8.4, 17.6, 4)], text: L('La version ultime de SLS, dessinée mais jamais construite : la NASA y a renoncé en 2026. Pour les destinations extrêmes, on lui ajoute deux petits étages.', 'The ultimate SLS, designed but never built: NASA gave it up in 2026. For extreme destinations two small stages are added on top.') },
];
export const LANCEUR = Object.fromEntries(LANCEURS.map((l) => [l.id, l]));
/** Charge utile maximale. `c3` nul : orbite basse. */
export function capacity(l: Lanceur, c3: number | null): number {
  if (c3 === null) return l.basse ?? l.leo;
  const t = l.cap;
  if (!t.length) return 0;
  if (c3 <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (c3 <= t[i][0]) { const [a, b] = [t[i - 1], t[i]]; const k = (c3 - a[0]) / (b[0] - a[0]); return Math.round(a[1] ** (1 - k) * b[1] ** k); }
  return 0;
}
/** Masse au décollage, sans la charge utile. */
export const liftoff = (l: Lanceur) => l.stages.reduce((a, s) => a + s.dry + s.prop, l.coiffe) + (l.boost ? l.boost.n * (l.boost.dry + l.boost.prop) : 0);
/** Poussée au décollage, en kN. */
export const thrust = (l: Lanceur) => l.stages[0].sl + (l.boost ? l.boost.n * l.boost.sl : 0);
