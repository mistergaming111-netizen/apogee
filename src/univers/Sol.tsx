import { regardInverse, sens } from '../lib/regard';
import { ArrowLeft, ArrowRight, Camera, Clapperboard, FlaskConical, Gauge, EyeOff, Flashlight, Info, MapPin, Map as Plan, Pause, Play, Sunset, Warehouse, Wind, Wrench, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import * as T from 'three';
import { coupePas, pas, prepare, retombe, type Sol as Matiere } from '../lib/pas';
import { setPlace } from '../lib/music';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { allege } from '../lib/confort';
import { BASES, equipes, has, MONDES as BASES_ICI, type Monde as MondeBase } from '../lib/base';
import { useChemin } from '../lib/guide';
import { L } from '../lib/i18n';
import { lecteur, useManette, vibre } from '../lib/manette';
import type { Paysage } from '../lib/paysage';
import { preleve } from '../lib/labo';
import { addEclats, escale, read, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { atelier, useAtelier, type Vue } from '../lib/atelier';
import { Atelier, type Onglet } from '../components/Atelier';
import { allure, APPEL, Astronaute, effort, lance, vitesse } from './astronaute';
import { CONDUIT, Engin, Fondu, PORTEE, reculAtelier } from './engin3d';
import { Abri, type Lieu as Dessous } from './abri';
import { balise } from './balise';
import { batir, ECHELLE, PLAN, PROFIL, RAYON } from './base3d';
import { Emprise } from './emprise';
import { Marqueur, Propre } from './Propre';
import { Bord, BoutonRappel, BoutonsEngin, Invite, type EtatEngin, type GesteEngin } from './HudEngin';
import { Ecouter } from './Ecouter';
import * as Nom from './etiquettes';
import { Photo } from './Photo';
import { carteUrl, SURFACES } from './surfaces';
import { Reperes, type Repere } from './Reperes';
import { altitude, crateres, Terrain, type Astre3 } from './terrain';
import { MACHINES } from './poses';
import { charge, type Reel } from './reel';
import { VRAI, VRAIS } from './vrais';
import { Tiroir } from '../components/Tiroir';
import { Bobine, Film } from './film';
import { Rejeu, type Seance } from './Rejeu';
import { suisTraces } from './traces';
import { imagine, RELIEFS, type Relief } from './terrains';
import { orbite, PLANETE, soleilVu, SYS, type Planete } from './systemes';

type C = [number, number, number];
const DEG = 180 / Math.PI;
/** Notre Soleil et notre Lune, vus de la Terre, en degrés. */
const [SOLEIL, LUNE] = [0.533, 0.52];
const large = (r: number, d: number) => 2 * Math.asin(Math.min(1, r / d)) * DEG;

/** Les mondes de chez nous : distance au Soleil (UA), astre qui domine le ciel (rayon et distance en km), et ce qu'il faut savoir. */
const ICI: Record<string, { au: number; voisin?: [string, number, number]; voile?: boolean; say: string }> = {
  lune: { au: 1, voisin: ['terre', 6371, 384_400], say: L('La Terre y paraît presque quatre fois plus large que la Lune vue de chez nous. Elle ne se lève jamais et ne se couche jamais : la Lune nous montre toujours la même face.', 'Earth looks almost four times as wide as the Moon does from here. It never rises and never sets: the Moon always shows us the same face.') },
  mercure: { au: 0.387, say: L('Le Soleil y est 2,6 fois plus large. Certains jours il s’arrête dans le ciel, recule un peu, puis repart. Sans air, le ciel reste noir en plein jour.', 'The Sun is 2.6 times as wide. On some days it stops in the sky, backs up a little, then moves on. With no air, the sky stays black at noon.') },
  venus: { au: 0.723, voile: true, say: L('On ne voit jamais le Soleil depuis le sol de Vénus : les nuages couvrent tout. Il fait 465 °C, et l’air pèse autant que 900 mètres d’océan. La sonde Venera 13 y a tenu 127 minutes en 1982.', 'You never see the Sun from the ground on Venus: clouds cover everything. It is 465 °C, and the air presses like 900 metres of ocean. The Venera 13 probe lasted 127 minutes in 1982.') },
  mars: { au: 1.524, say: L('Le Soleil y est un tiers plus petit. La poussière donne au ciel une couleur ocre, et au coucher, c’est autour du Soleil que le ciel devient bleu.', 'The Sun is a third smaller. Dust turns the sky butterscotch, and at sunset it is the sky around the Sun that turns blue.') },
  phobos: { au: 1.524, voisin: ['mars', 3390, 9376], say: L('Mars y est 80 fois plus large que notre Lune. Phobos s’en rapproche de presque deux mètres par siècle : dans quelques dizaines de millions d’années, elle se brisera.', 'Mars is 80 times as wide as our Moon. Phobos creeps almost two metres closer every century: in a few tens of millions of years it will break apart.') },
  io: { au: 5.2, voisin: ['jupiter', 69_911, 421_800], say: L('Jupiter y est près de 38 fois plus large que notre Lune, et ne bouge jamais dans le ciel. Le sol jaune est du soufre, craché par plus de 400 volcans. À l’horizon, le panache de l’un d’eux monte à 300 kilomètres.', 'Jupiter is almost 38 times as wide as our Moon, and never moves in the sky. The yellow ground is sulphur, thrown out by more than 400 volcanoes. On the horizon, the plume of one of them rises 300 kilometres.') },
  europe: { au: 5.2, voisin: ['jupiter', 69_911, 671_000], say: L('Sous cette glace se cache un océan qui contient sans doute plus d’eau que tous ceux de la Terre. Jupiter y est plus de 20 fois plus large que notre Lune.', 'Beneath this ice lies an ocean that probably holds more water than all of Earth’s. Jupiter is more than 20 times as wide as our Moon.') },
  titan: { au: 9.58, voile: true, say: L('La brume orange cache Saturne et le Soleil. Il y pleut du méthane, qui coule en rivières et remplit des lacs. La sonde Huygens s’y est posée le 14 janvier 2005.', 'The orange haze hides Saturn and the Sun. It rains methane, which runs in rivers and fills lakes. The Huygens probe landed here on 14 January 2005.') },
  encelade: { au: 9.58, voisin: ['saturne', 58_232, 238_000], say: L('Saturne y est plus de 50 fois plus large que notre Lune. La lune tourne dans le plan des anneaux : vus par la tranche, ils se réduisent à un trait. À l’horizon, les geysers du pôle Sud projettent la glace d’un océan caché.', 'Saturn is more than 50 times as wide as our Moon. This moon orbits in the plane of the rings: seen edge-on, they shrink to a line. On the horizon, the south pole geysers throw out ice from a hidden ocean.') },
  miranda: { au: 19.2, voisin: ['uranus', 25_362, 129_900], say: L('Uranus y est 43 fois plus large que notre Lune. La falaise Verona Rupes mesure une vingtaine de kilomètres : avec si peu de gravité, la chute durerait une douzaine de minutes.', 'Uranus is 43 times as wide as our Moon. The Verona Rupes cliff is about 20 kilometres high: with so little gravity, the fall would last some twelve minutes.') },
  ganymede: { au: 5.2, voisin: ['jupiter', 69_911, 1_070_400], say: L('La plus grosse lune du Système solaire, plus large que Mercure. C’est aussi la seule à fabriquer son propre champ magnétique. Jupiter y est 14 fois plus large que notre Lune.', 'The biggest moon in the solar system, wider than Mercury. It is also the only one that makes its own magnetic field. Jupiter is 14 times as wide as our Moon.') },
  callisto: { au: 5.2, voisin: ['jupiter', 69_911, 1_882_700], say: L('Aucun monde connu n’est plus criblé de cratères : rien ou presque n’y a bougé depuis quatre milliards d’années. Jupiter y est huit fois plus large que notre Lune.', 'No known world is more heavily cratered: almost nothing has moved here for four billion years. Jupiter is eight times as wide as our Moon.') },
  deimos: { au: 1.524, voisin: ['mars', 3390, 23_463], say: L('Une couche de poussière a comblé ses cratères. En courant à 20 km/h, on décollerait sans jamais retomber. Mars y est 32 fois plus large que notre Lune.', 'A blanket of dust has filled its craters. Run at 20 km/h and you would take off and never come down. Mars is 32 times as wide as our Moon.') },
  mimas: { au: 9.58, voisin: ['saturne', 58_232, 185_500], say: L('Un seul cratère, Herschel, occupe un tiers de la largeur de cette lune : ses parois montent à cinq kilomètres. Saturne y est 70 fois plus large que notre Lune.', 'A single crater, Herschel, spans a third of this moon’s width: its walls rise five kilometres. Saturn is 70 times as wide as our Moon.') },
  dione: { au: 9.58, voisin: ['saturne', 58_232, 377_400], say: L('Les grandes traînées blanches vues de loin sont des falaises de glace hautes de plusieurs centaines de mètres. Saturne y est 34 fois plus large que notre Lune.', 'The long white streaks seen from afar are ice cliffs several hundred metres tall. Saturn is 34 times as wide as our Moon.') },
  japet: { au: 9.58, voisin: ['saturne', 58_232, 3_561_000], say: L('Une face noire comme du charbon, l’autre blanche comme la neige, et une crête de montagnes qui fait le tour de l’équateur. C’est la seule grande lune de Saturne d’où l’on voit ses anneaux ouverts.', 'One side black as coal, the other white as snow, and a ridge of mountains running around the equator. It is the only large moon of Saturn with an open view of the rings.') },
  titania: { au: 19.2, voisin: ['uranus', 25_362, 436_300], say: L('La plus grosse lune d’Uranus, fendue par un canyon de 1 500 kilomètres. Une seule sonde l’a vue de près : Voyager 2, en 1986. Uranus y est 13 fois plus large que notre Lune.', 'The largest moon of Uranus, split by a canyon 1,500 kilometres long. Only one probe has seen it up close: Voyager 2, in 1986. Uranus is 13 times as wide as our Moon.') },
  charon: { au: 39.5, voisin: ['pluton', 1188, 19_600], say: L('Pluton reste immobile dans le ciel, 13 fois plus large que notre Lune. Les deux mondes se montrent toujours la même face. Ici, un réseau de canyons s’étend sur plus de 1 000 kilomètres.', 'Pluto hangs motionless in the sky, 13 times as wide as our Moon. The two worlds always show each other the same face. A network of canyons here runs for more than 1,000 kilometres.') },
  ceres: { au: 2.77, say: L('Le plus gros corps de la ceinture d’astéroïdes. Son mont Ahuna, haut de quatre kilomètres, serait un volcan de glace salée. Le Soleil y est presque trois fois plus petit que chez nous.', 'The largest body in the asteroid belt. Its mountain Ahuna Mons, four kilometres high, is probably a volcano of salty ice. The Sun looks almost three times smaller than from home.') },
  vesta: { au: 2.36, say: L('Un impact a creusé ici un cratère presque aussi large que l’astéroïde. Le pic en son centre monte à une vingtaine de kilomètres : plus de deux fois l’Everest.', 'An impact dug a crater here almost as wide as the asteroid itself. The peak at its centre rises about twenty kilometres: more than twice Everest.') },
  bennu: { au: 1.126, say: L('Un tas de cailloux de 490 mètres de large. En 2020, la sonde OSIRIS-REx y a prélevé 121 grammes de roche, rapportés sur Terre en 2023. Le bras s’est enfoncé comme dans une piscine à balles.', 'A pile of rubble 490 metres wide. In 2020 the OSIRIS-REx probe collected 121 grams of rock, brought back to Earth in 2023. Its arm sank in as if into a ball pit.') },
  makemake: { au: 45.8, say: L('Un monde rouge couvert de méthane gelé, découvert en 2005. Le Soleil y éclaire 2 000 fois moins que chez nous, et une année y dure trois siècles.', 'A red world covered in frozen methane, discovered in 2005. The Sun gives 2,000 times less light than at home, and a year lasts three centuries.') },
  eris: { au: 95.5, say: L('Le Soleil n’est plus qu’une étoile très brillante : sa lumière met 13 heures à arriver. C’est la découverte d’Éris qui a coûté à Pluton son titre de planète.', 'The Sun is just a very bright star: its light takes 13 hours to get here. The discovery of Eris is what cost Pluto its title of planet.') },
  triton: { au: 30.1, voisin: ['neptune', 24_622, 354_800], say: L('En 1989, Voyager 2 y a vu des geysers d’azote monter à huit kilomètres, par −235 °C. Neptune y est 15 fois plus large que notre Lune.', 'In 1989, Voyager 2 saw nitrogen geysers rising eight kilometres here, at −235 °C. Neptune is 15 times as wide as our Moon.') },
  pluton: { au: 39.5, voisin: ['charon', 606, 19_600], say: L('Le Soleil n’est plus qu’un point, mais il éclaire encore environ 250 fois plus que la pleine Lune. Charon est sept fois plus large que notre Lune et reste au même endroit du ciel.', 'The Sun is only a point, yet it still gives about 250 times the light of a full Moon. Charon is seven times as wide as our Moon and stays in the same spot in the sky.') },
};
/** Peut-on se tenir debout là-bas ? Il faut un sol, et une étoile dont la taille est connue. */
export const solide = (id: string) => { const p = PLANETE[id]; return p ? !['gaz', 'brume'].includes(p.genre) && !['poltergeist', 'hoth', 'diamant'].includes(p.sys) : id in ICI; };

const hex = (h: string): C => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as C;
const mix = (a: C, b: C, k: number) => a.map((x, i) => x + (b[i] - x) * k) as C;
/** Couleur d'un corps chauffé à T kelvins, de 1 000 à 40 000 K. */
const chaud = (T: number): C => { const t = T / 100; const f = (x: number) => Math.max(0, Math.min(255, x)); return [f(t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332), f(t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * (t - 60) ** -0.0755), f(t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305)]; };
/** Le sol d'une planète que personne n'a vue, d'après sa taille, sa température et la couleur de son soleil. */
function terrain(p: Planete, sun: C): Paysage {
  const [a, b, c] = p.tons.map(hex); const g = p.genre; const seed = 5 + Math.round(p.seed * 7);
  if (g === 'lave') return { top: [0, 0, 0], low: [70, 26, 10], rock: mix(a, [96, 70, 62], 0.6), dark: [16, 9, 8], seed };
  if (g === 'glace') return { top: [2, 3, 7], low: mix([10, 14, 22], sun, 0.16), rock: c, dark: mix(b, [30, 40, 56], 0.4), seed };
  if (g === 'terre') return { top: mix([16, 22, 34], sun, 0.1), low: mix([60, 66, 76], sun, 0.5), rock: mix(b, [190, 170, 150], 0.3), dark: mix(b, [16, 14, 16], 0.7), seed };
  return { top: [0, 0, 0], low: [0, 0, 0], rock: mix(a, c, 0.4), dark: mix(b, [10, 8, 8], 0.4), seed };
}
const heures = (h: number) => (h < 1.5 ? L(`${num(h * 60)} minutes`, `${num(h * 60)} minutes`) : h < 48 ? L(`${num(h)} heures`, `${num(h)} hours`) : L(`${num(h / 24)} jours`, `${num(h / 24)} days`));

const temps = (s: number) => (s < 90 ? L(`${num(s, s < 10 ? 1 : 0)} s`, `${num(s, s < 10 ? 1 : 0)} s`) : L(`${num(s / 60)} minutes`, `${num(s / 60)} minutes`));

/** Ce que l'on sait du monde où l'on se tient. */
function useLieu(id: string) {
  const p = PLANETE[id]; const s = p && SYS[p.sys]; const here = ICI[id];
  const sib = useMemo(() => (p && s ? s.planets.filter((x) => x.id !== id) : []), [p, s, id]);
  const near = useMemo(() => sib.map((x) => ({ x, w: large(x.r, Math.abs(x.a - p.a)) / LUNE })).sort((a, b) => b.w - a.w)[0], [sib, p]);
  /** Jours qui passent en une seconde : la voisine la plus proche revient toutes les 45 secondes. */
  const rate = near && near.w > 0.12 ? Math.abs(1 / (1 / p.p - 1 / near.x.p)) / 45 : 0;
  return { p, s, here, sib, near, rate };
}
/** Durée d'un jour, d'un midi au suivant, en heures. Seulement là où elle est mesurée, et où le Soleil se voit depuis le sol. */
const JOUR: Record<string, number> = { lune: 708.7, mercure: 4222.6, mars: 24.66, phobos: 7.66, deimos: 30.3, io: 42.5, europe: 85.2, ganymede: 171.7, callisto: 400.5, mimas: 22.6, encelade: 32.9, dione: 65.7, japet: 1904, miranda: 33.9, titania: 209, triton: 141, pluton: 153.3, charon: 153.3, ceres: 9.07, vesta: 5.34, bennu: 4.3, makemake: 22.8, eris: 379 };
/** Le chemin du Soleil dans le ciel : un grand cercle qui passe par sa place d'arrivée, un peu penché. `h` : heure locale, midi quand il est au plus haut. */
export function course(S: T.Vector3) {
  const s0 = S.clone(); const axe = new T.Vector3(0, 1, 0).cross(s0).normalize().applyAxisAngle(s0, 0.3); const c = axe.clone().cross(s0); const haut = Math.atan2(c.y, s0.y); const h0 = 12 + (Math.abs(haut) * DEG) / 15;
  return { h0, /** Angle de la caméra quand elle vise le nord : le Soleil se couche à l'ouest. */ nord: (() => { const o = s0.clone().applyAxisAngle(axe, haut * (1 - 6 / (h0 - 12))); return Math.atan2(o.z, -o.x); })(), va: (h: number) => S.copy(s0).applyAxisAngle(axe, haut * (1 - (h - 12) / (h0 - 12))) };
}
const unJour = (h: number) => (h < 48 ? `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')}` : L(`${num(h / 24, 1)} jours terrestres`, `${num(h / 24, 1)} Earth days`));
const horloge = (h: number) => { const m = Math.round((((h % 24) + 24) % 24) * 12) * 5 % 1440; return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };
/** Teinte du limbe des voisins qui ont une atmosphère. */
const BORD: Record<string, C> = { terre: [90, 150, 255], mars: [214, 150, 110], uranus: [170, 220, 230], neptune: [110, 150, 250], jupiter: [120, 100, 80], saturne: [120, 104, 76] };
/** Direction du ciel : azimut (degrés, positif vers la gauche) et hauteur. */
const vers = (az: number, el: number) => new T.Vector3(-Math.sin(az / DEG) * Math.cos(el / DEG), Math.sin(el / DEG), -Math.cos(az / DEG) * Math.cos(el / DEG));
/** Vitesse d'un saut debout, en m/s : sur Terre, il monte à 37 cm. */
const ELAN = 2.7;
export interface Saut { haut: number; duree: number; fuite?: number }
/** Hauteur et durée d'un saut debout, en tenant compte de la gravité qui faiblit quand on monte. */
function sauter(g: number, R: number): Saut {
  const lib = Math.sqrt(2 * g * R); if (ELAN >= lib) return { haut: Infinity, duree: Infinity, fuite: lib };
  const haut = (ELAN ** 2 * R) / (2 * g * R - ELAN ** 2); let [h, v, t] = [0, ELAN, 0]; const dt = ELAN / g / 2000; while (v > 0 && t < 1e6) { v -= (g * dt) / (1 + h / R) ** 2; h += v * dt; t += dt; } return { haut, duree: 2 * t };
}
/** Le relief d'un monde et la place de son soleil dans le ciel. */
/** Remplace le relief imaginé par celui qu'ont mesuré les sondes, tourné vers le nord du ciel. */
export function plante(m: Relief, reel: Reel, n: number, regard: number) { const a = n - regard / DEG; Object.assign(m, { reel: { ...reel, nord: [Math.cos(n), Math.sin(n)] }, mont: [0, 1, 0, 1], fente: 0, crat: m.crat * 0.8, col: [-Math.sin(a), -Math.cos(a)] }); }
export function decor(id: string) {
  const p = PLANETE[id]; const s = p && SYS[p.sys]; const here = ICI[id]; const sun: C = s ? chaud(s.t) : [255, 250, 242]; const body = here?.voisin;
  const wide = s ? large(s.r, p.a) : here.voile ? 0 : SOLEIL / here.au; const bw = body ? large(body[1], body[2]) : 0;
  const S = body ? vers(98, 25) : vers(p ? 9 : 21, (p ? 13 : 20) + wide * 0.42);
  /** Ce qu'on est venu voir : la planète voisine, ou l'étoile. */
  const vue = body ? vers(-11, Math.max(17, Math.min(34, bw * 0.62 + 6))) : S; const n = Math.hypot(vue.x, vue.z);
  const m: Relief = { ...(p ? imagine(p.genre, terrain(p, sun), p.r / 6371) : RELIEFS[id]), col: [vue.x / n, vue.z / n] };
  return { m, sun, wide, body, bw, S, vue };
}
/** L'endroit où se tient la base d'un monde : le même relief et le même Soleil que sur l'écran Bases. */
export const CHEZ = 'base'; const aBase = (id: string): id is MondeBase => (BASES_ICI as readonly string[]).includes(id);
function decorBase(id: MondeBase): ReturnType<typeof decor> {
  const d = decor(id); const P = PROFIL[id]; const S = vers(...P.soleil);
  // Du mont Mouton, la Terre reste à moins de cinq degrés de l'horizon ; de ce côté de Valhalla, Jupiter est à neuf degrés.
  const vue = id === 'lune' ? vers(30, 4.6) : id === 'callisto' ? vers(7, 9) : S; return { ...d, m: { ...RELIEFS[id], ...P.relief, graine: P.graine }, wide: P.large * 2 * DEG, S, vue };
}
const lieuDe = (id: string, vrai?: string) => (vrai === CHEZ && aBase(id) ? decorBase(id) : decor(id));
/** Construit la base en vraie grandeur là où l'écran Bases la montre, et avance le visiteur devant le sas. Un site encore vide a au moins ce qu'apporte une expédition : un dôme et du courant. */
function installe(e: Terrain, id: MondeBase): Abri {
  const [X, Z] = [e.x, e.z]; const R = RAYON * ECHELLE; const H = e.terrasse(X, Z, R); const n = has(id); const niveaux = { ...n, dome: Math.max(1, n.dome ?? 0), solaire: Math.max(1, n.solaire ?? 0) };
  // Le sol nivelé garde quelques creux : chaque bâtiment se pose à la hauteur du terrain qu'il couvre.
  const N = Math.ceil(R / 2) + 1; const W = N * 2 + 1; const t = new Float32Array(W * W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) t[j * W + i] = altitude(e.m, X + (i - N) * 2, Z + (j - N) * 2) - H;
  const sol = (x: number, z: number) => { const u = Math.max(0, Math.min(W - 1.001, x / 2 + N)); const v = Math.max(0, Math.min(W - 1.001, z / 2 + N)); const [i, j] = [Math.floor(u), Math.floor(v)]; const [a, b] = [u - i, v - j]; const k = j * W + i; return (t[k] * (1 - a) + t[k + 1] * a) * (1 - b) + (t[k + W] * (1 - a) + t[k + W + 1] * a) * b; };
  const assise = (x: number, z: number, r: number) => { let q = sol(x, z); for (let i = 0; i < 8; i++) q += sol(x + Math.cos(i * 0.785) * r, z + Math.sin(i * 0.785) * r); return q / 9; };
  const g = batir(id, niveaux, equipes(id), (x, z) => { const p = Object.values(PLAN).find((k) => Math.hypot(k.x * ECHELLE - x, k.z * ECHELLE - z) < 0.1); return assise(x, z, (p?.r ?? 8) * 0.8); });
  const base = new Emprise(X, H, Z, R, sol); base.releve(g); const voisins = e.piece(g).makeTranslation(X, H, Z);
  // Le plancher du dôme passe juste au-dessus de la plus haute bosse qu'il couvre.
  let haut = -1e9; for (let j = -8; j <= 12; j++) for (let i = -8; i <= 8; i++) if (Math.hypot(i, j) < 8 || (Math.abs(i) < 3 && j > 0)) haut = Math.max(haut, sol(i, j)); const Y = H + Math.max(assise(0, 0, 6), haut - 0.17);
  const a = new Abri(e, X, Y, Z, base, voisins); base.boucle(); e.base = base; e.contact(new T.Matrix4().makeTranslation(X, Y, Z), [0, 0, 0], 9.2, 8, 0.4); e.reperes.push({ x: X, z: Z + 10, nom: BASES[id].nom });
  if (e.gare) { Object.assign(e.gare, { x: X + 11, z: Z + 21, cap: 2.5 }); Object.assign(e.gare.repere, { x: X + 11, z: Z + 21 }); }
  e.x = X + 3.2; e.z = Z + 20; e.sol = altitude(e.m, e.x, e.z); e.yaw = 0.22; return a;
}
/** La planète voisine, à sa vraie taille dans le ciel de ce monde. */
export function voisine(id: string, { body, bw, S, vue }: ReturnType<typeof decor>): Astre3[] {
  if (!body) return []; const q = SURFACES[body[0]];
  return [{ id: body[0], nom: ASTRE[body[0]].name, dir: vue, r: bw / 2 / DEG, vers: S, a: [150, 140, 130], b: [110, 100, 90], carte: q ? carteUrl(q, 1920) : undefined, ton: q ? [q.sat ?? 1, ...(q.ton ?? [1, 1, 1]).map((x) => x * (q.gain ?? 1)) as C] : undefined, bord: BORD[body[0]], anneau: body[0] === 'saturne' ? (id === 'japet' ? 0.262 : 0) : undefined, pole: body[0] === 'uranus' ? new T.Vector3(0.9, 0.3, 0.2) : new T.Vector3(0.12, 0.99, 0.05) }];
}
const prepares = new Set<string>();
/** Prépare le sol d'un monde pendant qu'on le regarde encore depuis l'espace : la première descente n'attend plus. Rend de quoi abandonner. */
export function prepareSol(id: string): () => void {
  const rien = () => undefined; if (prepares.has(id) || !solide(id) || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return rien;
  const { m, sun, wide, S } = decor(id); const c = document.createElement('canvas'); c.width = c.height = 8; let e: Terrain;
  try { e = new Terrain(c, m, { dir: S, large: wide / 2 / DEG, teinte: sun }, allege()); } catch { return rien; }
  const fin = () => { if (!e.mort) e.dispose(); }; e.prepare(() => { prepares.add(id); fin(); }); return fin;
}
/** Le monde vu du sol, en vraie 3D. Tout dans le ciel y a sa vraie taille. `mute` : sans les noms, pour jouer à deviner. `libre` : on y marche. */
/** Ce que la page demande à la vue, et l'inverse. */
export interface Geste { saute: () => void; photo?: (large: number) => HTMLCanvasElement; champ?: (k: number) => void; toile?: HTMLCanvasElement; /** Heure locale voulue, défilement du jour, et tempête de poussière. */ heure?: (h: number) => void; file?: (on: boolean) => void; tempete?: (on: boolean) => void; /** Rejoue la sortie, l'arrête, la met en pause ou saute à un moment. */ film?: (on: boolean) => void; pause?: (on: boolean) => void; va?: (k: number) => void; /** Lampe du casque, repères de la carte, et touches que l'écran traite lui-même. */ lampe?: (on: boolean) => void; ou?: () => Repere; touche?: (k: 'lampe' | 'carte' | 'atelier' | 'propre') => void; /** Tourne la caméra vers ce qu'on règle à l'atelier. */ montre?: (quoi: Vue) => void; /** Rejoint un endroit du site réel. */ rejoint?: (i: number) => void; /** L'engin que l'on conduit, s'il y en a un ici. */ engin?: GesteEngin }
export function Vue({ onAbri, id, day, cap, mute, libre, onSaut, onBouge, geste, onHeure, onPartir, onFilm, onTrajet, onEngin, vrai }: { /** On passe le sas de la base, dans un sens ou dans l'autre. */ onAbri?: (l: Dessous, cycle: boolean) => void; /** On monte, on descend, on roule. */ onEngin?: (e: EtatEngin) => void; id: string; /** Site réel dont on charge le relief. */ vrai?: string; /** Heure locale et hauteur du Soleil, en degrés, quand elles changent. */ onHeure?: (h: number, haut: number) => void; onPartir?: () => void; onFilm?: (s: Seance) => void; /** La sortie est assez longue pour être revue. */ onTrajet?: () => void; day: number; cap?: RefObject<HTMLDivElement>; mute?: boolean; libre?: boolean; onSaut?: (s: Saut) => void; onBouge?: () => void; geste?: MutableRefObject<Geste>; }) {
  const cv = useRef<HTMLDivElement>(null); const box = useRef<HTMLDivElement>(null); const pin = useRef<HTMLDivElement>(null); const hush = useRef(!!mute); const redo = useRef<() => void>(() => undefined); const saut = useRef(onSaut); saut.current = onSaut; const bouge = useRef(onBouge); bouge.current = onBouge; const dire = useRef(onHeure); dire.current = onHeure; const partir = useRef(onPartir); partir.current = onPartir; const seance = useRef(onFilm); seance.current = onFilm; const trajet = useRef(onTrajet); trajet.current = onTrajet; const surEngin = useRef(onEngin); surEngin.current = onEngin;
  const [ready, setReady] = useState(false); const [forme, setForme] = useState(true); const [fail, setFail] = useState(false);
  const { p, here, sib, rate } = useLieu(id); const passe = useRef(onAbri); passe.current = onAbri;
  useEffect(() => { hush.current = !!mute; redo.current(); }, [mute]);
  const sol = useRef<Terrain | null>(null);
  const [reel, setReel] = useState<Reel | null>(null);
  useEffect(() => { if (!vrai || vrai === CHEZ) return; let off = false; charge(vrai).then((r) => !off && setReel(r)).catch(() => !off && setFail(true)); return () => { off = true; }; }, [vrai]);
  useEffect(() => {
    const chez = vrai === CHEZ && aBase(id); if (vrai && !reel && !chez) return; const site = vrai && !chez ? VRAI[vrai] : null;
    const c = document.createElement('canvas'); c.className = `block h-full w-full cursor-grab active:cursor-grabbing ${libre ? 'touch-none' : 'touch-pan-y'}`; cv.current!.replaceChildren(c); const lieu = lieuDe(id, vrai); const { m, sun, wide, body, bw, S, vue } = lieu;
    const soleil = libre && JOUR[id] ? course(S) : null;
    if (reel) plante(m, reel, soleil?.nord ?? 0, site!.lieux[0].regard);
    let e: Terrain; const mince = allege() || !libre;
    try { e = new Terrain(c, m, { dir: S, large: wide / 2 / DEG, teinte: sun }, mince, !!libre, true, (site ? site.machines : (MACHINES[id] ?? []).map((_, i) => i)).filter((i) => !chez || i === CONDUIT[id]).map((i) => ({ ...MACHINES[id][i], ...(chez ? { piste: undefined } : {}), mobile: !!libre && i === CONDUIT[id] }))); } catch { setFail(true); return; } setReady(false); setForme(true); sol.current = e;
    const abri = chez ? installe(e, id) : null; if (import.meta.env.DEV) Object.assign(window, { $abri: abri });
    const finTraces = libre ? suisTraces(e, vrai ? `${id}-${vrai}` : id) : null;
    if (import.meta.env.DEV) (window as unknown as { $sol: Terrain }).$sol = e;
    // Le plan des orbites, un peu penché, qui passe par l'étoile.
    const cote = new T.Vector3(0, 1, 0).cross(S).normalize(); const tilt = cote.clone().applyAxisAngle(S, -0.22);
    let t = day; let jours = 0; let cote2 = 1; const matiere: Matiere = id === 'titan' ? 'boue' : (m.glace ?? 0) > 0.35 ? 'glace' : m.lave || id === 'venus' || id === 'io' ? 'roche' : m.sable ? 'sable' : 'poudre';
    const ciel = (): Astre3[] => {
      if (body) return voisine(id, lieu);
      if (!p) return [];
      const [me, ma] = orbite(p, t); const [px, py] = [Math.cos(me) * ma, Math.sin(me) * ma]; const [ux, uy] = [-Math.cos(me), -Math.sin(me)];
      /** Du plan des orbites vers notre ciel : devant soi, l'étoile. */
      const w = (x: number, y: number) => S.clone().multiplyScalar(x * ux + y * uy).addScaledVector(tilt, -x * uy + y * ux).normalize();
      return sib.map((x) => { const [q, qa] = orbite(x, t); const [X, Y] = [Math.cos(q) * qa, Math.sin(q) * qa]; const d = Math.hypot(X - px, Y - py); const dir = w(X - px, Y - py); return { d, x: { id: x.id, nom: x.name, dir, r: Math.max(0.0027, large(x.r, d) / 2 / DEG), vers: w(-X, -Y), a: hex(x.tons[0]), b: hex(x.tons[2]) } as Astre3 }; }).filter((v) => !(v.d > p.a && v.x.dir.angleTo(S) < wide / 2 / DEG)).sort((a, b) => b.d - a.d).map((v) => v.x);
    };
    let [heure, but, file, poussiere, orage, ditA] = [soleil?.h0 ?? 12, soleil?.h0 ?? 12, false, 0, false, 0];
    /** Fait avancer l'heure et la tempête. Près de l'horizon, le temps ralentit : c'est là que tout change. */
    const temps1 = (dt: number, now: number) => {
      const h = Math.asin(S.y) * DEG; if (file) but = heure + dt * (Math.abs(h + 1) < 11 ? 0.2 : 0.95); const avant = poussiere; poussiere += Math.max(-dt / 5, Math.min(dt / 7, (orage ? 1 : 0) - poussiere)); const bouge1 = Math.abs(but - heure) > 1e-4; if (!bouge1 && avant === poussiere) return false;
      if (soleil && bouge1) { heure += file ? but - heure : (but - heure) * (1 - Math.exp(-dt * 7)); if (Math.abs(but - heure) < 0.002) heure = but; soleil.va(heure); tCiel = NaN; if (now - ditA > 90 || heure === but) { ditA = now; dire.current?.(heure, Math.asin(S.y) * DEG); } }
      if (avant < 1 && poussiere === 1) e.effaceTraces(); e.eclaire(poussiere); return true;
    };
    let dans: Astre3[] = []; let geste0 = 0; let sale = true; let raf = 0; let last = 0; let dead = false; let vy = 0; let air = false; let hate = 1; const J = { x: 0, z: 0, sol: e.sol, h: 1.7, cap: Math.PI, pas: 0, v: 0, enlair: 0 }; J.x = e.x; J.z = e.z; let recul = libre ? (mince ? 5 : 6) : 0; let d = 0; const moi = libre ? new Astronaute(e) : null; const engin = e.gare ? new Engin(e, id) : null; if (engin) { engin.repere = e.gare!.repere; engin.pose(e.gare!.x, e.gare!.z, e.gare!.cap); engin.habite(false); } if (import.meta.env.DEV) Object.assign(window, { $e: engin, $j: J, $moi: moi }); const fondu = new Fondu(); let [conduit, veut, ditE, clefE, peint] = [false, false, 0, '', 0]; let adieu = false; const FOV = e.fov; let premier = 0; let vu = 0;
    const keys = new Set<string>(); let deja = false; const parti = () => { if (!deja) { deja = true; bouge.current?.(); } }; let vx = 0; let vz = 0;
    /** On vise un peu au-dessus de l'horizon, pour avoir le sol et ce qu'il y a dans le ciel. */
    const vise = here?.voile || m.R < 20 ? 0.03 : Math.max(0.04, Math.min(bw > 10 ? 0.17 : 0.24, Math.asin(vue.y) - 0.2)); let haut1 = 418.3; if (libre) { J.h = 420; e.pitch = -0.3; } else e.pitch = vise; if (abri) J.cap = e.yaw + Math.PI;
    /** Les noms du ciel : mêmes règles que dans l'espace. Le plus gros d'abord, une place libre près de l'astre, et on la garde tant qu'elle convient. */
    let noms = new Map<string, number>(); let [large0, haut0] = [0, 0]; const mesure = () => { large0 = c.clientWidth; haut0 = c.clientHeight; bas = cap?.current?.offsetHeight ?? 0; };
    const mots = () => {
      const b = box.current; if (!b) return; const [W, H] = [large0, haut0]; const vus = new Map<string, number>(); const span = (id: string) => b.querySelector<HTMLElement>(`[data-astre="${id}"]`);
      const l = b.querySelector<HTMLElement>('[data-soleil]'); /* Sous un toit, on ne nomme plus les astres. */ if (abri?.lieu) { for (const id of noms.keys()) Nom.efface(span(id)); noms = new Map(); if (l) l.style.visibility = 'hidden'; return; } if (l) { const d = (SOLEIL / DEG) * e.grain; l.style.visibility = here?.voile || (W < 600 && libre) ? 'hidden' : 'visible'; (l.firstElementChild as HTMLElement).style.cssText = `width:${d}px;height:${d}px`; }
      // Le titre, les boutons et la légende gardent leur place.
      const pris: Nom.Boite[] = libre ? [[0, 0, Math.min(W * 0.6, 420), 64], [W - 160, 0, W, 210], [0, H - bas, W, H]] : [];
      if (!hush.current) for (const a of [...dans].sort((x, y) => y.r - x.r)) {
        const n = span(a.id); const q = e.ecran(a.dir); if (!n || !q || a.dir.y < 0.02 || a.dir.angleTo(S) < wide / 2 / DEG + 0.03 || q[0] < 0 || q[0] > W || q[1] < 0) continue;
        const [w, h] = Nom.taille(n); const r = Math.min(a.r * e.grain, H * 0.3); const choix = Nom.places(q[0], q[1], r, w, h); const avant = noms.get(a.id); const nb = r > 40 ? 1 : choix.length;
        const va = (k: number) => { const p = choix[k]; if (k >= nb) return false; const z: Nom.Boite = [p.x, p.y, p.x + w, p.y + h]; return z[0] > 6 && z[2] < W - 6 && z[1] > 6 && z[3] < H - 16 && !pris.some((t) => Nom.touche(z, t, k === avant ? 0 : 5)); };
        const k = avant !== undefined && va(avant) ? avant : choix.findIndex((_, x) => va(x)); if (k < 0) continue;
        const p = choix[k]; pris.push([p.x, p.y, p.x + w, p.y + h]); vus.set(a.id, k); Nom.pose(n, p, w, h); Nom.montre(n);
      }
      for (const id of noms.keys()) if (!vus.has(id)) Nom.efface(span(id)); noms = vus;
    };
    /** La caméra tourne autour de la personne, et se rapproche d'elle quand le terrain ou une machine la gêne. */
    const cadre = () => {
      engin?.place(); if (!moi) return; if (surEngin1()) { if (!conduit) moi.place({ x: J.x, y: J.sol + J.h - 1.7, z: J.z, cap: J.cap, pas: J.pas, v: J.v, air: J.enlair, vu: true }); engin!.camera(ecart); return; } if (film) { const f = film.sujet(); moi.place({ x: f[0], y: f[1], z: f[2], cap: f[3], pas: f[4], v: f[5], air: f[6], vu: true }); film.filme(c.clientWidth / Math.max(1, c.clientHeight)); return; } const [sy, cy, sp, cp] = [Math.sin(e.yaw), Math.cos(e.yaw), Math.sin(e.pitch), Math.cos(e.pitch)]; const oeil = J.sol + J.h; let k = e.base && J.h < 12 ? Math.min(d, e.base.degage(J.x, oeil + 0.12, J.z, sy * cp, -sp, cy * cp, d)) : d; let [x, y, z, g] = [J.x, oeil, J.z, J.sol];
      const la = (r: number) => { const mont = 0.34 * Math.min(1, r / 3); x = J.x + sy * cp * r; z = J.z + cy * cp * r; y = oeil + mont - sp * r; g = altitude(m, x, z); const bas = Math.max(g, m.lac ?? -1e9, e.base?.plancher(x, z) ?? -1e9) + 0.42; const monte = bas - y; if (monte > 0) y = bas; return monte < Math.max(2.2, r * (0.45 + Math.max(0, sp))) && !(J.h < 8 && !e.base && e.plein(x, z)); };
      if (k > 0.05) { let i = 0; while (!la(k) && i++ < 14) k *= 0.82; if (i > 14) k = 0; } const dedans = k < 1.6; if (dedans) { x = J.x; z = J.z; y = oeil; g = J.sol; }
      e.x = x; e.z = z; e.sol = g; e.haut = y - g; moi.place({ x: J.x, y: J.sol + J.h - 1.7, z: J.z, cap: J.cap, pas: J.pas, v: J.v, air: J.enlair, vu: !dedans, appel: appel > 0 ? Math.sin(((APPEL - appel) / APPEL) * Math.PI * 0.6) : 0 });
    };
    // Le trajet est gardé au fil de la marche, et le film le rejoue.
    const bobine = new Bobine([3]); let film: Film | null = null; let retour = { yaw: 0, pitch: 0, fov: 66 }; let [pas0, ditF, assez] = [0, 0, false];
    const joue = (dt: number, now: number) => {
      const f = film!; const s0 = f.sujet(); const t0 = f.instant; if (f.avance(dt)) { const s = f.sujet(); const t1 = f.instant; e.jusque = t1; if (Math.abs(t1 - t0) < 0.2) { const k = Math.floor(s[4] / Math.PI + 0.5); if (k !== pas0 && s[5] > 1.2 && s[6] < 0.5) { cote2 = -cote2; pas(matiere, cote2, m.air > 0.05, Math.max(0, Math.min(1, (s[5] - 5) / 9))); nuage(s[5] > 8 ? 7 : 3, s[5] > 8 ? 0.9 : 0.4, s); } if (s0[6] > 0.5 && s[6] <= 0.5) { retombe(matiere, m.air > 0.05, 1.6); nuage(16, 1, s); } pas0 = k; } sale = true; geste0 = now; }
      if (now - ditF > 100) { ditF = now; seance.current?.({ k: f.duree ? f.p / f.duree : 1, pause: f.pause }); }
    };
    let ecart = 0; let bas = 0; let [cy0, cp0, cf0, quand, tCiel] = [9, 9, 0, 0, NaN];
    /** Les astres et leurs noms sont à l'infini : marcher ne les déplace pas. On ne les refait que si le regard tourne ou si le temps passe. */
    const image = (tout = false) => {
      const la = performance.now(); ecart = Math.min(0.05, (la - peint) / 1000); peint = la; cadre(); const rends = fondu.pose(e, ecart); eclaire(); e.heure = jours; e.decale = montre && large0 >= 640 ? 194 : 0; e.bas = Math.round(montre && large0 < 640 ? haut0 * 0.24 : bas * 0.3); if (tout || tCiel !== t) { tCiel = t; dans = ciel(); e.astres(dans, sun); } e.dessine(jours); if (engin) balise(pin.current, e, conduit || film || montre || hush.current || J.h > 40 ? null : engin.r, J); rends(); if (fondu.actif) sale = true;
      const now = performance.now(); if (tout || cy0 !== e.yaw || cp0 !== e.pitch || cf0 !== e.fov || now - quand > 120) { [cy0, cp0, cf0, quand] = [e.yaw, e.pitch, e.fov, now]; mots(); }
    };
    const nuage = (n: number, u: number, s?: number[]) => { const [X, Y, Z] = s ?? [J.x, J.sol, J.z]; if (matiere === 'glace' || matiere === 'boue') return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; const w = u * (0.4 + Math.random()); e.grainDe(jours, [X + Math.sin(a) * 0.12, Y + 0.03, Z + Math.cos(a) * 0.12], [Math.sin(a) * w + vx * 0.25, w * (0.5 + Math.random() * 0.7), Math.cos(a) * w + vz * 0.25], Math.min(3, 0.5 + (2.4 * w) / m.g), 0.05); } };
    let appel = 0; let longue = false; const saute = () => { if (film || air || appel > 0 || conduit || montre || J.h > 1.75) return; parti(); appel = moi ? APPEL : 0; if (!moi) decolle(); sale = true; }; const decolle = () => { const s = sauter(m.g, m.R * 1000); vy = ELAN; air = true; adieu = !!s.fuite; hate = adieu ? 1 : Math.max(1, s.duree / 9); coupePas(); saut.current?.(s); };
    if (geste) { geste.current.saute = saute; geste.current.photo = (w) => e.photo(w); geste.current.champ = (k) => { e.focale = k; sale = true; }; geste.current.toile = c; geste.current.heure = (h) => { file = false; but = h; }; geste.current.file = (on) => { file = on; but = heure; }; geste.current.tempete = (on) => { orage = on; };
      geste.current.film = (on) => { if (on && !film && !air && !conduit && bobine.route > 3) { keys.clear(); vx = vz = 0; retour = { yaw: e.yaw, pitch: e.pitch, fov: e.fov }; film = new Film(bobine, e, 1.05); e.jusque = film.instant; pas0 = Math.floor(film.sujet()[4] / Math.PI + 0.5); } else if (!on && film) { film = null; e.jusque = 1e9; Object.assign(e, retour); } sale = true; quand = 0; }; geste.current.pause = (on) => { if (film) film.pause = on; }; geste.current.va = (k) => { if (film) { film.va(k); e.jusque = film.instant; ditF = 0; sale = true; } };
    }
    // Une lampe de casque éclaire là où regarde la personne.
    let lampe = false; const eclaire = () => { const l = e.lampe; if (engin && (conduit || !lampe)) { engin.eclaire(ecart); if (Math.abs(engin.phares - (engin.allume ? 1 : 0)) > 0.01) sale = true; return; } l.force = lampe ? 5 : 0; if (!lampe) return; l.ton = moi?.ton ?? [0.93, 0.97, 1]; const f = film?.sujet(); const [x, y, z, a] = f ? [f[0], f[1] + 1.78, f[2], f[3]] : [J.x, J.sol + J.h + 0.08, J.z, J.cap]; const p = !f && d < 0.95 ? e.pitch - 0.05 : -0.13; Object.assign(l, { x: x + Math.sin(a) * 0.2, y, z: z + Math.cos(a) * 0.2, dx: Math.sin(a) * Math.cos(p), dy: Math.sin(p), dz: Math.cos(a) * Math.cos(p) }); };
    /** L'atelier est ouvert : la caméra se pose devant ce qu'on règle, et plus rien ne bouge. */
    let montre: Vue = ''; const surEngin1 = () => conduit || ((montre === 'engin' || montre === 'arriere') && !!engin); let avant: { loin: number; siege: boolean; recul: number; base: number } | null = null;
    if (geste) geste.current.montre = (quoi) => {
      if (quoi === montre || film) return; fondu.lance(e); keys.clear(); avant ??= { loin: engin?.loin ?? 7.4, siege: !!engin?.siege, recul, base: engin?.recul ?? 1 }; montre = quoi; const sur = quoi === 'moi' || quoi === 'dos'; const face = quoi === 'engin' || quoi === 'moi'; const large = reculAtelier(c, sur);
      if (engin) { engin.siege = quoi ? false : avant.siege; engin.oy = quoi ? (face ? 2.5 : 0.6) : 0; engin.op = quoi ? -0.12 : 0; engin.loin = sur ? 3.8 * large : quoi ? engin.recul * 0.8 * large : (avant.loin * engin.recul) / avant.base; engin.recadre(); }
      if (sur && !conduit) { recul = d = 2.9 * large; e.yaw = J.cap + (face ? 0.35 : 2.5); e.pitch = -0.04; } else { recul = d = avant.recul; e.yaw = J.cap + Math.PI; e.pitch = vise; } if (!quoi) avant = null; sale = true;
    };
    /** Monter et descendre. L'engin reste où on le laisse, et la caméra passe de l'un à l'autre en une demi-seconde. */
    const monte = () => { if (!engin || film || air || J.h > 1.75 || Math.hypot(engin.r.x - J.x, engin.r.z - J.z) > PORTEE) return; fondu.lance(e); const w = e.yaw - Math.PI - engin.r.cap; engin.oy = Math.atan2(Math.sin(w), Math.cos(w)); engin.op = 0; conduit = true; veut = false; keys.clear(); vx = vz = 0; coupePas(); moi!.retire(true); engin.habite(true); engin.demarre(); sfx.monte(); vibre(0.3, 90); parti(); };
    const descends = () => { if (!engin) return; fondu.lance(e); const [x, z] = engin.sortie(); conduit = veut = false; keys.clear(); engin.habite(false); moi!.retire(false); e.penche = 0; e.pitch = Math.max(-0.5, Math.min(0.2, e.pitch)); Object.assign(J, { x, z, h: 1.7, cap: engin.r.cap, v: 0, pas: 0, enlair: 0, sol: Math.max(altitude(m, x, z), m.lac ?? -1e9) }); vx = vz = vy = 0; e.x = x; e.z = z; e.sol = J.sol; if (recul > 0) d = recul; bobine.vide(); assez = false; sfx.descend(); vibre(0.3, 90); sale = true; quand = 0; };
    const bascule = () => { if (film || montre) return; if (conduit) veut = true; else if (vrai === 'jezero' && !engin && Math.hypot(J.x - depart[0], J.z - depart[1]) < 14) window.location.hash = '#/helico'; else monte(); }; const depart = [J.x, J.z];
    /** Aux commandes : même manche et mêmes touches qu'à pied, mais c'est l'engin qui répond. */
    const roule = (dt: number, g: ReturnType<typeof lis>, now: number) => {
      const E = engin!; const un1 = (x: number) => Math.max(-1, Math.min(1, x)); const gaz = un1((keys.has('z') || keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + (g ? g.rt - g.lt : 0)); const dir = un1((keys.has('q') || keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (g?.x ?? 0));
      if (gaz || dir) parti(); E.tenu = pts.size > 0 || !!(g && (g.rx || g.ry)); const v = E.avance(dt, jours, veut ? 0 : gaz, dir, veut || !!montre || keys.has(' ') || !!g?.tient('a'), keys.has('shift') || !!g?.tient('l3')); J.x = E.r.x; J.z = E.r.z; J.sol = altitude(m, J.x, J.z); J.v = 0; geste0 = now; sale = true; if (veut && v < 0.9) descends();
    };
    /** Raconte à l'interface où l'on en est, sans la réveiller pour rien. */
    const dis = (now: number) => {
      if (now - ditE < 120 || !surEngin.current || (!engin && vrai !== 'jezero')) return; ditE = now; const [x, z] = engin ? [engin.r.x, engin.r.z] : depart; const q = Math.hypot(x - J.x, z - J.z); const pose = J.h < 1.75 && !air && !film; const s: EtatEngin = { conduit, proche: pose && !conduit && q < (engin ? PORTEE : 14), loin: !!engin && !conduit && q > 60, kmh: conduit ? engin!.vitesse * 3.6 : 0, pente: conduit ? engin!.r.pente : 0, phares: !!engin?.allume, siege: !!engin?.siege, perdu: conduit && engin!.couche > 1.6, boost: engin?.boost ?? 1, helico: !engin };
      const c = JSON.stringify([s.conduit, s.proche, s.loin, Math.round(s.kmh * 5), Math.round(s.pente), s.phares, s.siege, s.perdu, conduit ? Math.round(s.boost * 40) : 0]); if (c === clefE) return; clefE = c; surEngin.current(s);
    };
    if (geste && engin) geste.current.engin = { bascule, siege: () => { fondu.lance(e); engin.siege = !engin.siege; engin.op = 0; sfx.click(); sale = true; }, phares: () => { engin.allume = !engin.allume; sfx.click(); sale = true; }, redresse: () => { sfx.click(); engin.redresse(); sale = true; }, rappelle: () => { if (conduit || film) return; engin.rappelle(J.x, J.z, e.yaw); engin.habite(false); sfx.scan(); sale = true; } }; else if (geste) geste.current.engin = vrai === 'jezero' ? { bascule, siege: () => undefined, phares: () => undefined, redresse: () => undefined, rappelle: () => undefined } : undefined;
    if (geste) {
      const pose0 = { x: e.x, z: e.z, nom: L('Point d’arrivée', 'Landing point') }; const trous = m.crat ? crateres(m, e.x, e.z, 900).filter((k) => k.r > 26).slice(0, 4).map((k) => ({ x: k.x, z: k.z, nom: L(`Cratère de ${num(Math.round((k.r * 2) / 10) * 10)} m`, `${num(Math.round((k.r * 2) / 10) * 10)} m crater`) })) : []; const nord = soleil?.nord ?? 0; const la = (site?.lieux ?? []).slice(1).map((q) => ({ x: q.e * Math.cos(nord) - q.n * Math.sin(nord), z: -q.e * Math.sin(nord) - q.n * Math.cos(nord), nom: q.nom }));
      geste.current.rejoint = (i) => { if (film || air) return; if (conduit) descends(); const q = i ? la[i - 1] : pose0; vx = vz = 0; J.x = q.x; J.z = q.z; e.x = q.x; e.z = q.z; J.sol = altitude(m, q.x, q.z); e.sol = J.sol; J.h = 60; haut1 = 58.3; premier = 0; e.yaw = nord - site!.lieux[i].regard / DEG; J.cap = e.yaw + Math.PI; bobine.vide(); assez = false; sale = true; quand = 0; };
      geste.current.lampe = (on) => { lampe = on; sale = true; }; geste.current.ou = () => ({ x: J.x, z: J.z, regard: e.yaw, nord, m, lieux: [...e.reperes, pose0, ...la, ...(site || chez ? [] : trous)], trajet: bobine.chemin });
    }
    const lis = lecteur();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; if (!last) last = now; const dt = Math.max(0, Math.min(0.06, (now - last) / 1000)); const vrai = now - last; last = now;
      const g = libre ? lis() : null; if (film) joue(dt, now);
      if (g && !film) {
        if (g.presse('a')) saute(); if (g.presse('x')) bascule(); if (g.presse('y') && conduit) geste?.current.engin?.siege(); if (g.presse('b')) { partir.current?.(); return; } if (g.presse('rb')) { roue2(0.7); sale = true; } if (g.presse('lb')) { roue2(1.4); sale = true; } if (g.presse('haut')) geste?.current.touche?.('lampe'); if (g.presse('bas')) geste?.current.touche?.('carte'); if (g.presse('gauche')) geste?.current.touche?.('atelier');
        if (g.rx || g.ry) { parti(); geste0 = now; const k = dt * (e.fov / FOV); if (surEngin1()) engin!.regarde(-g.rx * k * 2.6, g.ry * k * 1.7 * (regardInverse() ? -1 : 1)); else { e.yaw -= g.rx * k * 2.6; e.pitch = Math.max(-1.3, Math.min(1.45, e.pitch + g.ry * k * 1.7 * (regardInverse() ? -1 : 1))); } sale = true; }
      }
      if (conduit && !film) roule(dt, g, now); else if (engin?.roule && !film) { engin.finis(dt, jours); sale = true; }
      if (libre && !film && !conduit) {
        if (J.h > 1.7 && !air) { const k = Math.min(1, (now - (premier || (premier = now))) / 3200); const q = 1 - (1 - k) ** 3; J.h = 1.7 + haut1 * (1 - q) ** 1.6; e.pitch = -0.3 + (0.3 + vise) * q; sale = true; if (k >= 1) { J.h = 1.7; retombe(matiere, m.air > 0.05, 1.5); vibre(0.55, 160); nuage(14, 1); } }
        else if (Math.abs(recul - d) > 0.01) { d += (recul - d) * (1 - Math.exp(-dt * 7)); if (Math.abs(recul - d) <= 0.01) d = recul; sale = true; }
        if (appel > 0) { appel -= dt; sale = true; if (appel <= 0) { appel = 0; decolle(); } }
        const av = (keys.has('z') || keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0) + (g?.y ?? 0); const co = (keys.has('d') ? 1 : 0) - (keys.has('q') || keys.has('a') ? 1 : 0) + (g?.x ?? 0); const vire = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0); if (vire) { e.yaw += vire * dt * 2; sale = true; parti(); }
        const plein = Math.min(1, Math.hypot(av, co)); if (g?.presse('l3')) longue = !longue; if ((!plein && J.v < 0.3) || abri?.lieu) longue = false; const v = vitesse(longue ? 'file' : keys.has('shift') || (g && g.rt > 0.4) ? 'course' : 'marche', m.g) * plein; const [sy, cy] = [Math.sin(e.yaw), Math.cos(e.yaw)]; if (av || co) parti(); const n = Math.hypot(av, co) || 1; [vx, vz] = lance(vx, vz, ((-sy * av + cy * co) / n) * v, ((-cy * av - sy * co) / n) * v, m.g, dt, air);
        J.v = Math.hypot(vx, vz); if (J.v > 0.2 || air || vire || J.h > 1.71) geste0 = now; J.enlair += ((air ? 1 : 0) - J.enlair) * Math.min(1, dt * 7); if (J.enlair > 0.004 && J.enlair < 0.996) sale = true;
        if (d < 0.95 && !av && !co) J.cap = e.yaw + Math.PI; else if ((av || co) && J.v > 0.1) { const but = Math.atan2(vx, vz); const ecart = Math.atan2(Math.sin(but - J.cap), Math.cos(but - J.cap)); J.cap += ecart * (1 - Math.exp(-dt * 7)); }
        e.instant = bobine.instant; const pieds = Math.max(0, J.h - 1.7); if (J.v > 0.05 || plein || (J.h < 30 && e.coince(J.x, J.z, pieds))) { const avant = J.sol; const [x0, z0] = [J.x, J.z]; e.sol = J.sol; e.x = J.x; e.z = J.z; e.marche(J.x + vx * dt, J.z + vz * dt, pieds); J.x = e.x; J.z = e.z; /* contre un obstacle, on n'avance que de ce qu'il laisse */ const fait = Math.min(1, Math.hypot(J.x - x0, J.z - z0) / Math.max(1e-6, J.v * dt)); if (!air && fait < 0.98) { vx *= fait; vz *= fait; J.v *= fait; } const s1 = Math.max(e.plancher(J.x, J.z), (m.lac ?? -1e9) - 0.6); if (air) { J.h -= s1 - avant; J.sol = s1; } else { J.sol += (s1 - J.sol) * Math.min(1, dt * 14); /* en montée rapide, les pieds ne passent jamais sous le sol */ if (J.sol < s1 - 0.05) J.sol = s1 - 0.05; const av0 = J.pas; const al = allure(J.v, m.g); J.pas += (J.v * dt * Math.PI) / al.enjambee; const c1 = Math.floor(J.pas / Math.PI + 0.5); if (Math.floor(av0 / Math.PI + 0.5) !== c1) e.imprime(J.x, J.z, J.cap, c1 % 2 ? 1 : -1, al.avant); if (Math.floor(av0 / Math.PI + 0.5) !== Math.floor(J.pas / Math.PI + 0.5) && J.v > 0.3) { cote2 = c1 % 2 ? 1 : -1; const f = effort(J.v); pas(matiere, cote2, m.air > 0.05, f); nuage(3 + Math.round(4 * f), 0.4 + 0.5 * f); } } sale = true; } else { if (J.v) sale = true; vx = vz = J.v = 0; J.pas = Math.round(J.pas / Math.PI) * Math.PI; }
        if (air && adieu) { hate += dt * 3; J.h += vy * dt * hate; e.pitch += (-0.5 - e.pitch) * dt * 0.4; if (J.h > 330) { adieu = false; setReady(false); window.setTimeout(() => { if (dead) return; J.h = 1.7; e.pitch = vise; air = false; sale = true; setReady(true); }, 1100); } sale = true; } else if (air && J.h < 330 + 1e5 && hate) { const h = dt * hate; J.h += vy * h - 0.5 * m.g * h * h; vy -= (m.g * h) / (1 + J.h / (m.R * 1000)) ** 2; if (J.h <= 1.7) { J.h = 1.7; nuage(18, 1.1); air = false; retombe(matiere, m.air > 0.05, Math.abs(vy)); vibre(0.15 + Math.abs(vy) * 0.16, 130); } sale = true; }
      }
      if (abri && !film) { const [l0, c0] = [abri.lieu, abri.cycle]; const clos = abri.air; if (abri.avance(dt, J.x, J.z)) sale = true; if (moi) moi.repos = abri.lieu ? 12 : 40; if (J.h < 60 && (l0 !== abri.lieu || c0 !== abri.cycle || (clos !== abri.air && (abri.air === 0 || abri.air === 1)))) { passe.current?.(abri.lieu, abri.cycle); if (c0 !== abri.cycle) sfx.click(); } const t = abri.plafond(J.x, J.z) - 0.4; if (air && J.h > t) { J.h = Math.max(1.7, t); vy = Math.min(vy, 0); } }
      dis(now); if (libre && !film && !conduit && J.h < 60 && (J.v > 0.15 || air)) { bobine.note(dt, [J.x, J.sol + J.h - 1.7, J.z, J.cap, J.pas, J.v, J.enlair]); if (!assez && bobine.route > 12) { assez = true; trajet.current?.(); } }
      if (montre || (moi?.vif && !conduit && J.h < 60)) sale = true; if (rate) { t += (vrai > 200 ? 0.06 : vrai / 1000) * rate; sale = true; }
      const change = temps1(dt, now); if (change) sale = true;
      if (m.lac !== undefined ? !mince : m.panache) sale = true; jours += dt;
      // La finesse suit le mouvement : moins de points en marchant, image entière à l'arrêt.
      if (libre && e.regle(now, vrai, sale && now - geste0 < 250, change || !!rate || !!m.panache || (m.lac !== undefined && !mince))) sale = true;
      if (!sale || (!libre && now - vu < 45)) return; sale = false; vu = now; image(); if (e.manque) sale = true;
    };
    const net = () => { e.taille(); mesure(); image(true); };
    redo.current = () => { sale = true; quand = 0; };
    let work = window.setTimeout(function debut() { if (dead) return; if (!e.pret()) { work = window.setTimeout(debut, 30); return; } net(); setReady(true); setForme(false); raf = requestAnimationFrame(loop); }, 40);
    const ro = new ResizeObserver(() => { if (e.mort) return; e.taille(); mesure(); quand = 0; sale = true; }); ro.observe(c); if (cap?.current) ro.observe(cap.current);
    const pts = new Map<number, [number, number]>(); 
    /** Comme dans un jeu à la troisième personne : tant qu'un bouton de la souris est tenu, le curseur se fige et la vue tourne. */
    const fige = () => document.pointerLockElement === c;
    const tourner = (dx: number, dy: number) => { geste0 = performance.now(); const [kx, ky] = !libre ? [sens() / e.grain, sens() / e.grain] : [-0.0042, -0.0032].map((k) => k * (e.fov / FOV) * (regardInverse() ? -1 : 1)); if (surEngin1()) engin!.regarde(dx * kx, dy * ky); else { e.yaw += dx * kx; e.pitch = Math.max(-1.3, Math.min(1.45, e.pitch + dy * ky)); } sale = true; };
    const down = (v: PointerEvent) => { deja = false; c.setPointerCapture(v.pointerId); pts.set(v.pointerId, [v.clientX, v.clientY]); };
    const roue2 = (k: number) => { if (surEngin1()) { engin!.loin = Math.max(3.6, Math.min(24, engin!.loin * k)); return; } if (film) { e.fov = Math.max(9, Math.min(80, e.fov * k)); return; } if (recul === 0 && (k < 1 || e.fov < FOV - 0.5)) e.fov = Math.max(9, Math.min(FOV, e.fov * k)); else if (recul === 0) recul = 2.4; else { recul = Math.min(26, recul * k); if (recul < 2) recul = 0; } };
    const move = (v: PointerEvent) => { const q = pts.get(v.pointerId); if (!q) return; if (fige()) { tourner(Math.max(-160, Math.min(160, v.movementX)), Math.max(-160, Math.min(160, v.movementY))); return; } if (pts.size === 1) { const [dx, dy] = [v.clientX - q[0], v.clientY - q[1]]; if (Math.hypot(dx, dy) > 2) { parti(); if (libre && c.requestPointerLock) void Promise.resolve(c.requestPointerLock()).catch(() => undefined); } tourner(dx, dy); } pts.set(v.pointerId, [v.clientX, v.clientY]); sale = true; };
    const up = (v: PointerEvent) => { if (v.buttons) return; pts.delete(v.pointerId); if (fige()) document.exitPointerLock(); }; const verrou = () => { if (fige() && !pts.size) document.exitPointerLock(); }; const menu = (v: Event) => v.preventDefault();
    /** La molette recule derrière l'astronaute, revient dans ses yeux, puis sert de longue-vue. */
    const roue = (v: WheelEvent) => { v.preventDefault(); const k = Math.max(-200, Math.min(200, v.deltaY)) * 0.0014; if (film || surEngin1()) { roue2(Math.exp(k)); sale = true; return; } if (recul === 0 && (k < 0 || e.fov < FOV - 0.5)) e.fov = Math.max(9, Math.min(FOV, e.fov * Math.exp(k))); else if (recul === 0) recul = 2.4; else { recul = Math.min(26, recul * Math.exp(k * 1.5)); if (recul < 2) recul = 0; } sale = true; };
    const kd = (v: KeyboardEvent) => { if ((v.target as HTMLElement | null)?.closest?.('input')) return; const k = v.key.toLowerCase(); if (k === ' ') { v.preventDefault(); if (conduit) keys.add(k); else saute(); return; } if (!v.repeat && !v.ctrlKey && !v.metaKey && !v.altKey) { if (k === atelier().touche) { bascule(); return; } if (conduit && k === 'v') { geste?.current.engin?.siege(); return; } if (k === 'g' && !conduit && !montre) { longue = !longue; return; } if (k === 'r' && !conduit && engin && Math.hypot(engin.r.x - J.x, engin.r.z - J.z) > 60) { geste?.current.engin?.rappelle(); return; } } if (!v.repeat && !v.ctrlKey && !v.metaKey && !v.altKey && (k === 'l' || k === 'c' || k === 't' || k === 'h')) { geste?.current.touche?.(k === 'l' ? 'lampe' : k === 'c' ? 'carte' : k === 'h' ? 'propre' : 'atelier'); return; } if (montre) return; if (/^(arrow(up|down|left|right)|[zqsdwa]|shift)$/.test(k)) { if (k !== 'shift') v.preventDefault(); keys.add(k); } }; const ku = (v: KeyboardEvent) => keys.delete(v.key.toLowerCase()); const flou = () => keys.clear();
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    if (libre) { c.addEventListener('contextmenu', menu); document.addEventListener('pointerlockchange', verrou); c.addEventListener('wheel', roue, { passive: false }); window.addEventListener('keydown', kd); window.addEventListener('keyup', ku); window.addEventListener('blur', flou); }
    if (libre) prepare(matiere);
    return () => { dead = true; engin?.fin(); moi?.fin(); finTraces?.(); coupePas(); if (fige()) document.exitPointerLock(); document.removeEventListener('pointerlockchange', verrou); window.clearTimeout(work); cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); window.removeEventListener('blur', flou); e.dispose(); };
  }, [id, reel]); // eslint-disable-line react-hooks/exhaustive-deps
  const astres = here?.voisin ? [{ id: here.voisin[0], name: ASTRE[here.voisin[0]].name }] : sib;
  return (<>
    {libre && forme && !fail && <p className="absolute inset-0 grid place-items-center text-xl text-papier" role="status">{L('Le terrain se forme…', 'Shaping the ground…')}</p>}
    <div className={`relative h-full w-full overflow-hidden bg-black transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`} data-testid="vue" data-ready={ready || fail}>
      <div ref={cv} className="h-full w-full" />
      <div ref={box} className="pointer-events-none absolute inset-0 text-[15px] font-medium text-papier [text-shadow:0_0_4px_#000,0_0_8px_#000]">
        <span data-soleil className={`absolute flex items-center gap-2 text-sm ${libre ? 'right-6 top-20' : 'right-4 top-4'}`}>{L('La taille du Soleil vu de la Terre', 'The size of the Sun seen from Earth')}<i className="order-first block shrink-0 rounded-full border border-papier" /></span>
        {astres.map((a) => <span key={a.id} data-astre={a.id} className="ap-nom ap-nom-fond px-1.5 py-px text-[15px] text-papier" style={{ pointerEvents: 'none' }}>{a.name}</span>)}
      </div>
      {libre && <Marqueur de={pin} id={id} />}
    </div>
  </>);
}
/** Debout sur un autre monde. */
export interface Guide { nom: string; dit: string; i: number; n: number; avant: () => void; apres: () => void }
export function Sol({ id, name, day, onClose, visite, base }: { id: string; name: string; day: number; onClose: () => void; visite?: Guide; /** On se pose à côté de la base. */ base?: boolean }) {
  const cap = useRef<HTMLDivElement>(null); const geste = useRef<Geste>({ saute: () => undefined }); const [photo, setPhoto] = useState(false); const [tube, setTube] = useState(''); const [bond, setBond] = useState<Saut | null>(null); const [infos, setInfos] = useState(true);
  /** Panneau de l'heure, heure affichée, hauteur du Soleil, défilement, tempête. */
  const [montre, setMontre] = useState(false); const [quand, setQuand] = useState<[number, number]>(() => { const S = decor(id).S; return [course(S).h0, Math.asin(S.y) * DEG]; }); const [file, setFile] = useState(false); const [orage, setOrage] = useState(false); const [lu, setLu] = useState(false);
  useChemin('marche', () => geste.current.ou?.());
  useEffect(() => { const i = Number(new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('lieu')); if (!vrai || !i || !VRAI[vrai].lieux[i]) return; const t = window.setInterval(() => { if (!geste.current.rejoint) return; window.clearInterval(t); geste.current.rejoint(i); setOu(i); }, 100); return () => window.clearInterval(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [seance, setSeance] = useState<Seance | null>(null); const [assez, setAssez] = useState(false); const revoir = (on: boolean) => { geste.current.film?.(on); setSeance(on ? { k: 0, pause: false } : null); setMontre(false); if (on) { setInfos(false); setLu(true); } else unlock('film'); };
  const [propre, setPropre] = useState(false); const cache = (on: boolean) => { sfx.click(); setPropre(on); }; const [lampe, setLampe] = useState(false); const [carte, setCarte] = useState(() => read('carte', false)); const eclaire = () => { sfx.click(); geste.current.lampe?.(!lampe); setLampe(!lampe); if (!lampe) unlock('lampe'); }; const plan = () => { sfx.click(); setCarte(!carte); write('carte', !carte); }; geste.current.touche = (k) => { if (photo) return; if (k === 'propre') { if (!garage && !seance) cache(!propre); return; } if (seance || (propre && k !== 'lampe')) return; if (k === 'atelier') { ouvre(garage ? '' : bord && !bord.helico && (bord.proche || conduit) ? 'engin' : 'moi'); return; } if (k === 'carte') plan(); else if (conduit) moteur.phares(); else if (sombre) eclaire(); };
  const [vrai, setVrai] = useState(() => { const v = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('site') ?? ''; return visite ? '' : VRAI[v]?.monde === id ? v : (base || v === CHEZ) && aBase(id) ? CHEZ : ''; }); const chez = vrai === CHEZ && aBase(id) ? BASES[id] : null; const site = vrai && !chez ? VRAI[vrai] : null; const [abri, setAbri] = useState<[Dessous, boolean]>(['', false]);
  useEffect(() => { if (vrai !== CHEZ) return; const S = lieuDe(id, vrai).S; setQuand([course(S).h0, Math.asin(S.y) * DEG]); }, [id, vrai]);
  const [ou, setOu] = useState(0); const [choix, setChoix] = useState(false); const sites = VRAIS.filter((v) => v.monde === id);
  const change = (v: string) => { sfx.warp(); setChoix(false); if (v === vrai) return; setBord(null); setGarage(''); setAbri(['', false]); setVrai(v); setOu(0); setAssez(false); setLampe(false); setOrage(false); setFile(false); setMontre(false); setInfos(true); setLu(false); setPlace(id === 'mars' ? 'mars' : 'scaphandre'); const S = decor(id).S; setQuand([course(S).h0, Math.asin(S.y) * DEG]); if (v && v !== CHEZ) unlock('vrai'); };
  const [garage, setGarage] = useState<Onglet | ''>(''); const ouvre = (o: Onglet | '') => { sfx.click(); setGarage(o); setInfos(false); setMontre(false); setChoix(false); };
  const [bord, setBord] = useState<EtatEngin | null>(null); const { touche, garage: parc } = useAtelier(); const garageMars = id === 'mars' ? parc.mars : ''; const moteur: GesteEngin = { bascule: () => geste.current.engin?.bascule(), rappelle: () => geste.current.engin?.rappelle(), siege: () => geste.current.engin?.siege(), phares: () => geste.current.engin?.phares(), redresse: () => geste.current.engin?.redresse() }; const conduit = !!bord?.conduit; useEffect(() => { if (conduit) { setAssez(false); setBond(null); setMontre(false); setChoix(false); } }, [conduit]);
  const mt = useManette(); const { p, s, here, near, rate } = useLieu(id);
  const say = useMemo(() => {
    if (!p || !s) return [here.say, ...(MACHINES[id] ?? []).map((x) => x.dit)].join(' ');
    const k = soleilVu(s, p); const out: string[] = [];
    out.push(k > 1.15 ? L(`L’étoile y paraît ${num(k, k < 10 ? 1 : 0)} fois plus large que notre Soleil.`, `The star looks ${num(k, k < 10 ? 1 : 0)} times as wide as our Sun.`) : k < 0.87 ? L(`L’étoile y paraît plus petite que notre Soleil : ${num(k * 100)} % de sa largeur.`, `The star looks smaller than our Sun: ${num(k * 100)}% of its width.`) : L('L’étoile y paraît à peu près aussi large que notre Soleil.', 'The star looks about as wide as our Sun.'));
    if (near && near.w > 0.25) out.push(near.w > 0.95 ? L(`Au plus près, ${near.x.name} y est ${num(near.w, 1)} fois plus large que notre Lune.`, `At its closest, ${near.x.name} is ${num(near.w, 1)} times as wide as our Moon.`) : L(`Au plus près, ${near.x.name} y fait ${num(near.w * 100)} % de la largeur de notre Lune : on y verrait des détails à l’œil nu.`, `At its closest, ${near.x.name} is ${num(near.w * 100)}% as wide as our Moon: you could see detail with the naked eye.`));
    if (p.genre === 'lave') out.push(L('À cette température, une partie du sol est sans doute de la roche fondue.', 'At this temperature, part of the ground is probably molten rock.'));
    else if (s.t < 3700) out.push(L('Sa lumière est orangée, comme celle d’une ampoule à filament.', 'Its light is orange, like an old filament bulb.'));
    if (p.p < 40) out.push(L('Un côté de la planète fait sans doute toujours face à l’étoile : le soleil ne s’y couche jamais.', 'One side of the planet probably always faces the star: the sun never sets there.'));
    return out.join(' ');
  }, [p, s, here, near]);

  const ferme = useRef<() => boolean>(() => false); ferme.current = () => { if (propre) { cache(false); return true; } if (!garage) return false; ouvre(''); return true; };
  useEffect(() => {
    escale([id], 'sol');
    const seen = read<string[]>('sols', []);
    if (!seen.includes(id)) { const n = [...seen, id]; write('sols', n); addEclats(10); if (n.length >= 5) unlock('sol5'); if (n.length >= 20) unlock('sol20'); }
    const r = decor(id).m; setPlace(id === 'venus' || id === 'titan' || id === 'mars' ? id : id === 'io' || r.lave ? 'volcan' : (r.glace ?? 0) > 0.35 ? 'glace' : r.air > 0.05 ? 'mars' : 'scaphandre');
    const key = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (ferme.current()) return; onClose(); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); setPlace('vide'); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const souffle = (on: boolean) => { sfx.click(); setOrage(on); geste.current.tempete?.(on); setPlace(on ? 'tempete' : 'mars'); setLu(false); if (on) { setInfos(false); setMontre(false); setFile(false); geste.current.file?.(false); } };
  const [hh, haut] = quand; const sombre = (!!JOUR[id] && haut < 12) || orage || lampe; const phase = haut > 45 ? L('Le Soleil est haut : les ombres sont courtes.', 'The Sun is high: shadows are short.') : haut > 12 ? L('Le Soleil est à mi-hauteur : chaque ombre dépasse la taille de ce qui la porte.', 'The Sun is halfway up: every shadow is longer than the thing that casts it.') : haut > 1.5 ? (id === 'mars' ? L('Les ombres s’allongent, et le ciel bleuit autour du Soleil : la poussière très fine laisse passer le bleu droit devant.', 'Shadows stretch, and the sky turns blue around the Sun: the very fine dust lets blue light through straight ahead.') : L('Le Soleil rase le sol : le moindre caillou projette une longue ombre.', 'The Sun skims the ground: every pebble throws a long shadow.')) : haut > -14 && id === 'mars' ? L('Le crépuscule martien peut durer deux heures : la poussière en altitude reste éclairée.', 'Martian twilight can last two hours: dust high up stays lit.') : id === 'mars' ? L('La nuit, il fait vers −75 °C. L’air mince laisse voir la Voie lactée.', 'At night it drops to about −75 °C. The thin air shows the Milky Way.') : haut > -1 ? L('Sans air, pas de crépuscule : la nuit tombe dès que le disque a disparu.', 'With no air there is no twilight: night falls as soon as the disc is gone.') : here?.voisin ? L('Il ne reste que les étoiles et la lumière du monde voisin.', 'Only the stars and the light of the neighbouring world remain.') : L('Il ne reste que les étoiles.', 'Only the stars remain.');

  return (
    <div ref={(n) => { if (n && !n.contains(document.activeElement)) n.focus({ preventScroll: true }); }} tabIndex={-1} className="absolute inset-0 z-20 bg-black outline-none" data-testid="sol" data-id={id} {...(photo || seance || propre ? { 'data-photo': '' } : {})} role="dialog" aria-label={L(`Vue depuis le sol, ${name}`, `View from the ground, ${name}`)}>
      <div data-garde className="h-full w-full"><Vue key={vrai} vrai={vrai || undefined} id={id} day={day} cap={cap} libre mute={photo || !!seance || propre} onAbri={(l, c) => setAbri([l, c])} onEngin={setBord} onFilm={setSeance} onTrajet={() => setAssez(true)} onSaut={(b) => { setBond(b); if (b.haut > 100) unlock('bond'); if (b.fuite) unlock('fuite'); }} onBouge={() => { setInfos(false); setLu(true); }} onHeure={(h, a) => setQuand([h, a])} onPartir={() => { if (ferme.current()) return; if (photo) setPhoto(false); else { sfx.click(); onClose(); } }} geste={geste} /></div>
      {photo && <Photo nom={name} cible={() => geste.current.toile ?? null} rendre={(w) => geste.current.photo?.(w) ?? null} champ={(k) => geste.current.champ?.(k)} onClose={() => setPhoto(false)} />}
      {propre && <Propre />}
      {seance && !photo && !propre && <Rejeu nom={name} toile={() => geste.current.toile ?? null} s={seance} onPause={(v) => { geste.current.pause?.(v); setSeance((x) => x && { ...x, pause: v }); }} onVa={(k) => geste.current.va?.(k)} onPhoto={() => { geste.current.pause?.(true); setPhoto(true); }} onClose={() => revoir(false)} />}
      <h2 className="pointer-events-none absolute left-0 top-0 max-w-[calc(100%-9.5rem)] px-4 pt-4 text-2xl leading-none [text-shadow:0_1px_8px_#000] sm:px-6 sm:text-4xl">{site?.nom ?? chez?.nom ?? name}</h2>
      <div className="absolute right-3 top-3 flex flex-col-reverse items-end gap-2 sm:right-5 sm:top-4 sm:flex-row sm:items-center">
        <div className="flex gap-1">
          <button className="ap-puce" onClick={() => (sfx.click(), setPhoto(true))} data-testid="sol-photo"><Camera className="h-5 w-5" /> {L('Photo', 'Photo')}</button>
          <button className="ap-puce" onClick={() => cache(true)} title={L('Masquer l’interface pour filmer (H)', 'Hide the interface to film (H)')} data-testid="sol-propre"><EyeOff className="h-5 w-5" /> {L('Masquer', 'Hide')}</button>
        </div>
        <button className="ap-btn !px-4 !py-2 !text-base" onClick={() => (sfx.click(), onClose())} data-testid="sol-fin"><X className="h-5 w-5" /> {L('Repartir', 'Leave')}</button>
      </div>
      {carte && <Reperes ou={() => geste.current.ou?.() ?? null} className="left-4 top-[7.5rem] sm:left-6 sm:top-20" />}
      {garage && !seance && !photo && <Atelier onglet={garage} setOnglet={setGarage} engin={bord && !bord.helico ? id : ''} vue={(v) => geste.current.montre?.(v)} onClose={() => ouvre('')} />}
      {bord && !seance && !photo && !garage && (bord.proche || conduit) && <Invite touche={mt ? mt.x : touche} dit={conduit ? L('Descendre', 'Get out') : bord.helico ? L('Piloter Ingenuity', 'Fly Ingenuity') : garageMars === 'curiosity' ? L('Piloter Curiosity', 'Drive Curiosity') : L('Monter', 'Get in')} onClick={moteur.bascule} />}
      <div ref={cap} className="pointer-events-none isolate absolute inset-x-0 bottom-0 px-4 pb-4 pt-12 sm:px-6">
        <div className={`absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-transparent transition-opacity duration-500 ${infos ? '' : 'opacity-0'}`} />
        {choix && <div className="pointer-events-auto mt-3 max-w-3xl rounded bg-black/75 px-4 py-3" data-testid="sol-choix"><p className="text-base leading-snug">{!sites.length ? L('Votre base est à son emplacement réel. Le terrain imaginé, lui, montre un coin quelconque de ce monde.', 'Your base stands at its real location. The imagined ground shows any old spot on this world.') : L('Ces reliefs ont été mesurés depuis l’orbite : chaque colline est à sa place et à sa hauteur. Seuls les cailloux et le détail du sol sont imaginés.', 'These landscapes were measured from orbit: every hill is where it should be, at its real height. Only the pebbles and the finest detail are imagined.')}</p><div className="mt-2.5 flex flex-wrap gap-2">{[...sites.map((v) => [v.id, v.nom, v.court]), ...(aBase(id) ? [[CHEZ, BASES[id].nom, BASES[id].site]] : []), ['', L('Terrain imaginé', 'Imagined ground'), '']].map(([k, n, c]) => <button key={k} className={`${k === vrai ? 'ap-btn' : 'ap-ghost'} !px-4 !py-2 !text-base`} aria-pressed={k === vrai} onClick={() => change(k)} data-testid="sol-site" data-id={k}>{n}{c && <span className="opacity-70">{c}</span>}</button>)}</div></div>}
        {site && !choix && !montre && site.lieux.length > 1 && <div className="pointer-events-auto mt-2 flex flex-wrap gap-2" role="group" aria-label={L('Endroits du site', 'Places on the site')}>{site.lieux.map((q, i) => <button key={q.nom} className={`rounded px-3 py-1.5 text-base font-semibold ${i === ou ? 'bg-papier text-nuit' : 'bg-black/60 text-papier hover:bg-black/85'}`} aria-pressed={i === ou} onClick={() => { sfx.warp(); setOu(i); setInfos(true); setAssez(false); geste.current.rejoint?.(i); }} data-testid="sol-endroit">{q.nom}</button>)}</div>}
        {montre && <div className="pointer-events-auto mt-3 max-w-2xl rounded bg-black/70 px-4 py-3" data-testid="sol-jour">
          <div className="flex items-center gap-3"><button className="ap-ghost !p-2" onClick={() => { sfx.click(); setFile(!file); geste.current.file?.(!file); }} aria-label={file ? L('Arrêter le temps', 'Stop time') : L('Faire défiler le jour', 'Run the day')} data-testid="sol-file">{file ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
            <input type="range" min={0} max={24} step={0.05} value={((hh % 24) + 24) % 24} onChange={(v) => { setFile(false); const h = Number(v.target.value); setQuand(([, a]) => [h, a]); geste.current.heure?.(h); }} className="ap-range min-w-0 flex-1" style={{ '--v': `${((((hh % 24) + 24) % 24) / 24) * 100}%` } as React.CSSProperties} aria-label={L('Heure locale', 'Local time')} aria-valuetext={horloge(hh)} data-testid="sol-curseur" /><b className="w-[4.6rem] shrink-0 text-right text-lg tabular-nums">{horloge(hh)}</b></div>
          <p className="mt-1.5 text-base leading-snug">{phase} {L(`Ici, un jour dure ${unJour(JOUR[id])}.`, `Here, a day lasts ${unJour(JOUR[id])}.`)}</p></div>}
        {orage && !lu && !montre && !infos && <p className="mt-3 max-w-3xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" role="status" data-testid="sol-orage">{L('En juin 2018, une tempête a couvert toute la planète. Le Soleil a disparu et les panneaux d’Opportunity n’ont presque plus rien produit : son dernier message date du 10 juin. Curiosity, alimenté au plutonium, a continué. Malgré sa vitesse, le vent pousse à peine : l’air est cent fois plus mince que chez nous. Il suffit pourtant à effacer les traces.', 'In June 2018 a storm covered the whole planet. The Sun vanished and Opportunity’s panels made almost no power: its last message came on 10 June. Curiosity, powered by plutonium, carried on. Fast as it is, the wind barely pushes: the air is a hundred times thinner than ours. Still, it is enough to erase tracks.')}</p>}
        {infos && <p className="max-w-3xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-xl" data-testid="sol-dit">{visite?.dit ?? (site ? (ou ? site.lieux[ou].dit : `${site.dit} ${site.source}`) : chez ? L(`${chez.ou} Le dôme se visite : avancez jusqu’au sas, la porte s’ouvre toute seule.`, `${chez.ou} You can visit the dome: walk up to the airlock and the door opens by itself.`) : say)}</p>}
        {abri[0] && !photo && !seance && !propre && <p className="mt-2 w-fit rounded bg-black/70 px-3 py-1.5 text-base" role="status" data-testid="sol-abri" data-lieu={abri[0]}>{abri[0] === 'dedans' ? L('Dans le dôme : 21 °C, air respirable.', 'Inside the dome: 21 °C, breathable air.') : abri[1] ? L('Sas verrouillé, la pression s’équilibre…', 'Airlock sealed, pressure equalising…') : L('Sas : une seule porte s’ouvre à la fois.', 'Airlock: only one door opens at a time.')}</p>}
        {bond && <p className="mt-2 max-w-3xl text-lg leading-snug text-soleil [text-shadow:0_1px_6px_#000]" aria-live="polite" data-testid="sol-saut">{bond.fuite ? L(`Tu pars pour toujours : ici, il suffit de ${num(bond.fuite * 100)} cm par seconde pour ne jamais retomber.`, `You are gone for good: here, ${num(bond.fuite * 100)} cm per second is enough to never come back down.`) : bond.haut > 2000 ? L(`Ton saut t’emmène à ${num(bond.haut / 1000)} km.`, `Your jump takes you up ${num(bond.haut / 1000)} km.`) : bond.haut >= 1 ? L(`Ton saut monte à ${num(bond.haut, bond.haut < 10 ? 1 : 0)} m et dure ${temps(bond.duree)}. Sur Terre : 37 cm.`, `Your jump rises ${num(bond.haut, bond.haut < 10 ? 1 : 0)} m and lasts ${temps(bond.duree)}. On Earth: 37 cm.`) : L(`Ton saut monte à ${num(bond.haut * 100)} cm. Sur Terre : 37 cm.`, `Your jump rises ${num(bond.haut * 100)} cm. On Earth: 37 cm.`)}{bond.duree > 12 && !bond.fuite && ` ${L('Le temps est accéléré.', 'Time is sped up.')}`}</p>}
        {infos && <p className="mt-2 max-w-3xl text-[15px] leading-snug text-papier/75 sm:text-base">{mt ? `${L(`Manette : stick gauche pour marcher, stick droit pour regarder, ${mt.a} pour sauter, ${mt.rt} pour courir, clic du stick gauche pour filer par grandes foulées, ${mt.lb} et ${mt.rb} pour reculer ou approcher la caméra, ${mt.b} pour repartir.`, `Controller: left stick to walk, right stick to look, ${mt.a} to jump, ${mt.rt} to run, click the left stick for long travel strides, ${mt.lb} and ${mt.rb} to move the camera back or closer, ${mt.b} to leave.`)} ` : `${L('Garde un bouton de la souris enfoncé pour tourner la caméra. ZQSD pour marcher, Maj pour courir, G pour filer par grandes foulées sur les longs trajets, Espace pour sauter, molette pour reculer ou voir par ses yeux, C pour la carte, L pour la lampe la nuit.', 'Hold a mouse button to turn the camera. WASD to walk, Shift to run, G for long strides over long distances, Space to jump, scroll to step back or see through the visor, C for the map, L for the lamp at night.')} `}{p ? L('Les tailles dans le ciel sont calculées d’après les mesures. Le sol est imaginé : personne ne l’a encore vu.', 'Sizes in the sky are computed from measurements. The ground is imagined: nobody has seen it yet.') : site ? L('Les tailles dans le ciel sont exactes. Le relief est vrai ; les cailloux sont imaginés.', 'Sizes in the sky are exact. The landscape is real; the pebbles are imagined.') : L('Les tailles dans le ciel sont exactes. Le relief est inventé, dans le style des images des sondes.', 'Sizes in the sky are exact. The landscape is invented, in the style of spacecraft images.')}{rate > 0 && ` ${L(`Ici, une seconde dure ${heures(rate * 24)}.`, `Here, one second lasts ${heures(rate * 24)}.`)}`}</p>}
        {visite && <div className="pointer-events-auto mt-3 flex flex-wrap items-center gap-2 text-base" data-testid="sol-visite"><button className="ap-ghost !p-2" disabled={!visite.i} onClick={visite.avant} aria-label={L('Étape précédente', 'Previous stop')}><ArrowLeft className="h-5 w-5" /></button><button className="ap-btn !px-4 !py-2 !text-base" onClick={visite.apres} data-testid="sol-suivante">{visite.i < visite.n - 1 ? L('Monde suivant', 'Next world') : L('Terminer la visite', 'End the tour')} <ArrowRight className="h-5 w-5" /></button><Ecouter /><span className="ml-1 text-papier/80 [text-shadow:0_1px_4px_#000]">{L(`Étape ${visite.i + 1} sur ${visite.n}`, `Stop ${visite.i + 1} of ${visite.n}`)}</span></div>}
        {bord && conduit && <Bord id={id} etat={bord} geste={moteur} />}
        <div className="ap-dock mt-3 w-fit max-w-full" data-testid="sol-dock">
          {bord && conduit && <BoutonsEngin etat={bord} geste={moteur} />}
          {bord?.loin && <BoutonRappel id={id} geste={moteur} />}
          <button className="ap-puce" aria-pressed={carte} onClick={plan} data-testid="sol-carte"><Plan className="h-5 w-5" /> {L('Carte', 'Map')}</button>
          {JOUR[id] && <button className="ap-puce" aria-expanded={montre} onClick={() => { sfx.click(); setMontre(!montre); setInfos(false); if (montre) { setFile(false); geste.current.file?.(false); } }} data-testid="sol-heure"><Sunset className="h-5 w-5" /> {L('Heure', 'Time of day')}</button>}
          {sombre && !conduit && <button className="ap-puce" aria-pressed={lampe} onClick={eclaire} data-testid="sol-lampe"><Flashlight className="h-5 w-5" /> {L('Lampe', 'Lamp')}</button>}
          {ASTRE[id] && <button className="ap-puce" disabled={!!tube} onClick={() => { const r = preleve(id, 'sol'); if (r) sfx.click(); else { sfx.scan(); window.setTimeout(sfx.discover, 520); } setTube(r === 'plein' ? L('File du labo pleine', 'Lab queue full') : r === 'deja' ? L('Sol déjà analysé', 'Ground already analysed') : L('Échantillon envoyé au labo', 'Sample sent to the lab')); }} data-testid="sol-preleve"><FlaskConical className="h-5 w-5" /> <span aria-live="polite">{tube || L('Prélever', 'Sample')}</span></button>}
          <button className="ap-puce" aria-pressed={infos} onClick={() => { sfx.click(); setInfos(!infos); setMontre(false); setFile(false); geste.current.file?.(false); }} data-testid="sol-infos"><Info className="h-5 w-5" /> {L('Infos', 'Info')}</button>
          <button className="ap-puce" aria-pressed={!!garage} onClick={() => geste.current.touche?.('atelier')} data-testid="sol-atelier"><Wrench className="h-5 w-5" /> {L('Atelier', 'Workshop')}</button>
          <Tiroir haut id="sol-plus">
            {assez && <button className="ap-puce" onClick={() => (sfx.click(), revoir(true))} data-testid="sol-revoir"><Clapperboard className="h-5 w-5" /> {L('Revoir ma sortie', 'Watch my outing')}</button>}
            {!visite && (sites.length > 0 || aBase(id)) && <button className="ap-puce" aria-expanded={choix} onClick={() => { sfx.click(); setChoix(!choix); setInfos(false); setMontre(false); }} data-testid="sol-sites"><MapPin className="h-5 w-5" /> {L('Sites réels', 'Real sites')}</button>}
            {id === 'mars' && <button className="ap-puce" aria-pressed={orage} onClick={() => souffle(!orage)} data-testid="sol-tempete"><Wind className="h-5 w-5" /> {L('Tempête', 'Dust storm')}</button>}
            {(id === 'lune' || id === 'mars') && <a className="ap-puce" href={`#/rover?monde=${id}`} onClick={() => sfx.click()} data-testid="sol-rover"><Gauge className="h-5 w-5" /> {L('Conduire le rover', 'Drive the rover')}</a>}
            {vrai === 'jezero' && <a className="ap-puce" href="#/helico" onClick={() => sfx.click()} data-testid="sol-helico"><Gauge className="h-5 w-5" /> {L('Piloter Ingenuity', 'Fly Ingenuity')}</a>}
            {aBase(id) && !chez && !visite && <button className="ap-puce" onClick={() => change(CHEZ)} data-testid="sol-base"><Warehouse className="h-5 w-5" /> {L('Rejoindre la base', 'Go to the base')}</button>}
            {aBase(id) && (chez || visite) && <a className="ap-puce" href={`#/base?monde=${id}`} onClick={() => sfx.click()} data-testid="sol-gerer"><Warehouse className="h-5 w-5" /> {L('Gérer la base', 'Manage the base')}</a>}
          </Tiroir>
        </div>
      </div>
    </div>
  );
}
