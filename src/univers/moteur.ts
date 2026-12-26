import * as T from 'three';
import { srcOf } from '../components/Astro';
import { AL } from '../lib/astres';
import { GAIA } from '../lib/gaia';
import { finesse as nettete, plancher, qualite, surQualite } from '../lib/confort';
import { L as T2 } from '../lib/i18n';
import { read } from '../lib/storage';
import { teinte } from '../lib/etoiles';
import { AU_KM, dayOf, lune, orbit, state, type BodyId, kepler } from '../lib/orbites';
import { DISC, PHOTO, photoUrl, type Size } from '../lib/photos';
import { SUR, type Site } from './sites';
import * as Nom from './etiquettes';
import { bordInterne, closest, COMETES, LIEU, LIEUX, rendu, spinDe, start, TROUS, type Lieu, hote } from './lieux';
import { brumeK, Lointaines, releveF, releveV, trameF, trameV } from './lointaines';
import { ENGIN, EPOQUE } from './engins';
import { maquette, oublie } from './maquettes';
import { oublieVraies, vraie } from './sondes';
import { DUO, orbite, PLANETE, SYS, SYSTEMES, type Genre, type Systeme } from './systemes';
import * as N from './nuanceurs';
import { allege, cotes, photoRapide, RAPIDE, sourceDe } from './images';
import { bruit3D, carre, loupe, Nuage, possible, programmes } from './volumes';
import { Eclat } from './eclat';
import { Prets } from './prets';
import { suivi } from './mesure';
import type { Perf } from './perf';
import { axe, CARTE_AL, CARTE_PX, DENSE, ecl, EPS, equ, plan, sky, SOLEIL_AL, type Semis, type V } from './semis';
import { Semeur } from './semeur';
import { finesse, finesseIci, nappeU, Nappes } from './nappes';
import { carteUrl, comble, forme, graine, redresse, SURFACES } from './surfaces';

export type { V } from './semis';
const D2 = Math.PI / 180;
/** Pôle et rotation de chaque monde, valeurs de l'Union astronomique internationale. */
const POLE: Record<string, [number, number, number, number]> = {
  soleil: [286.13, 63.87, 84.176, 14.1844], mercure: [281.0097, 61.4143, 329.5469, 6.1385025], venus: [272.76, 67.16, 160.2, -1.4813688], terre: [0, 90, 190.147, 360.9856235], mars: [317.68143, 52.8865, 176.63, 350.89198226],
  pluton: [132.993, -6.163, 302.695, 56.3625225], ceres: [291.418, 66.764, 170.65, 952.1532], vesta: [309.031, 42.235, 285.39, 1617.3331], bennu: [85.65, -60.17, 140.69, 2011.1457], apophis: [250, -75, 0, 282.4], psyche: [36, -8, 0, 2059.1], haumea: [282.6, -13, 0, 2207], makemake: [180, 60, 0, 378.4], eris: [120, 40, 0, 22.8], tchouri: [69.57, 64.01, 0, 696.5], arrokoth: [317.5, -24.9, 0, 542.1], halley: [150, 20, 0, 163.6], pallas: [32, -15, 0, 1106], hygiea: [320, -35, 0, 625], eros: [11.35, 17.22, 326.07, 1639.389], itokawa: [90.53, -66.3, 0, 712.1], ryugu: [96.4, -66.4, 0, 1132], didymos: [90, -82, 0, 3823], ida: [168.76, -2.88, 274.05, 1864.628], lutetia: [52, 12, 94, 1057.752], mathilde: [40, -40, 0, 20.7], kleopatra: [73, 20, 0, 1604.6], toutatis: [55, 40, 0, 67], donaldj: [10, 60, 0, 34.4], quaoar: [258, 54.5, 0, 977], orcus: [70, 40, 0, 654], gonggong: [120, 30, 0, 386], chariklo: [151.3, 41.5, 0, 1234], chiron: [150, 30, 0, 1459], varuna: [55, -65, 0, 1363], encke: [200, 20, 0, 785], halebopp: [275, -57, 0, 764], neowise2020: [210, 35, 0, 1137], hyakutake: [205, -1, 0, 1378], hartley2: [17, 47, 0, 472], wild2: [114, -5, 0, 640], tempel1: [255.42, 64.52, 0, 212.06], phoebe: [356.9, 77.8, 178.58, 931.639], himalia: [20, 60, 0, 1110], nereide: [30, 60, 0, 751], oumuamua: [40, 30, 0, 1066], hyperion: [40, 83, 0, 27.7],
  jupiter: [268.0566, 64.4953, 284.95, 870.536], saturne: [40.589, 83.537, 38.9, 810.7939024], uranus: [257.311, -15.175, 203.81, -501.1600928], neptune: [299.36, 43.46, 253.18, 536.3128492], lune: [269.9949, 66.5392, 38.3213, 13.17635815],
};
const W = 'https://upload.wikimedia.org/wikipedia/commons/';
const TEX = (p: string) => `${W}${p.slice(0, 5)}Solarsystemscope_texture_2k_${p.slice(5)}`;
const TINT: Record<string, number> = { mercure: 0x8d8478, venus: 0xd9c190, terre: 0x35548c, lune: 0x8a8885, mars: 0xb1623c, jupiter: 0xc4a586, saturne: 0xcfb98a, uranus: 0x9fd0d8, neptune: 0x4a6fd0 };
const RIM: Record<string, V> = { terre: [0.3, 0.55, 1], venus: [0.7, 0.58, 0.32], mars: [0.4, 0.22, 0.13], uranus: [0.25, 0.42, 0.45], neptune: [0.16, 0.3, 0.62], jupiter: [0.16, 0.12, 0.09], saturne: [0.16, 0.13, 0.08], titan: [0.62, 0.36, 0.1], triton: [0.05, 0.07, 0.1], pluton: [0.08, 0.13, 0.24] };
/** Naine brune : trop légère pour s'allumer, avec des bandes de nuages comme Jupiter. */
const brune = (l: Lieu) => l.t < 1200 || (l.t < 2100 && l.r < 1.5e5);
/** Étoiles qui tournent très vite : rayon à l’équateur divisé par rayon au pôle, mesuré par interférométrie. */
const TOUPIE: Record<string, number> = { achernar: 1.35, regulus: 1.31, alderamin: 1.26, altair: 1.22, rasalhague: 1.2, vega: 1.19, denebola: 1.1 };
/** Hauteur visible de l'atmosphère, en rayons. */
const HAUT: Record<string, number> = { terre: 1.035, venus: 1.03, mars: 1.028, titan: 1.11, pluton: 1.06, triton: 1.03, jupiter: 1.012, saturne: 1.014, uranus: 1.016, neptune: 1.016 };
const PLAN = new T.PlaneGeometry(2, 2);
const BOULE = new T.SphereGeometry(1, 96, 48);
const BOULES = new Map<number, T.SphereGeometry>();
/** Phare d'une étoile à neutrons, en rayons de l'étoile : cônes de lumière et lignes de champ d'un aimant. */
const phare = (c: V) => {
  const g = new T.Group(); const u = { uC: { value: new T.Vector3(...c) }, uFade: { value: 0 } };
  for (const s of [1, -1]) { const L0 = 60; const k = new T.CylinderGeometry(7.5, 0.35, L0, 48, 24, true); k.translate(0, L0 / 2 + 0.8, 0); if (s < 0) k.rotateX(Math.PI); const p = k.attributes.position; const a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = Math.min(1, Math.abs(p.getY(i)) / L0); k.setAttribute('aF', new T.BufferAttribute(a, 1)); const m = new T.Mesh(k, new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: u, vertexShader: N.phareV, fragmentShader: N.phareF })); m.frustumCulled = false; g.add(m); }
  // Les lignes s'effacent avant de se refermer : une boucle entière, posée sur la Voie lactée, passe pour un anneau d'étoiles.
  const p: number[] = []; const f: number[] = []; for (const [R, n] of [[2.6, 10], [5.4, 14]]) for (let j = 0; j < n; j++) { const w = (j / n) * 6.2832 + R; const t0 = Math.asin(Math.sqrt(1 / R)); let q: V | null = null; for (let i = 0; i <= 96; i++) { const t = t0 + (Math.PI - 2 * t0) * (i / 96); const r = R * Math.sin(t) ** 2; const v: V = [r * Math.sin(t) * Math.cos(w), r * Math.cos(t), r * Math.sin(t) * Math.sin(w)]; if (q) { p.push(...q, ...v); const e = Math.max(0, 1 - r / 4.4) ** 1.5 * 0.9; f.push(e, e); } q = v; } }
  const l = new T.BufferGeometry(); l.setAttribute('position', new T.Float32BufferAttribute(p, 3)); l.setAttribute('normal', new T.Float32BufferAttribute(new Float32Array(p.length).fill(0.577), 3)); l.setAttribute('aF', new T.Float32BufferAttribute(f, 1)); const m = new T.LineSegments(l, new T.ShaderMaterial({ ...add, uniforms: u, vertexShader: N.phareV, fragmentShader: N.champF })); m.frustumCulled = false; g.add(m);
  g.traverse((o) => { o.renderOrder = 1200; }); return { g, u };
};
const GAL = [axe(0), axe(1), axe(2)];
/** Nuages opaques : forme, taille par rapport au lieu, graine. */
const NOIRS: Record<string, [number, number, number, number, number]> = { barnard68: [0.8, 1, 0.8, 0.95, 0.31], coalsack: [1, 0.85, 0.9, 1.5, 0.62] };
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (Math.log(x) - Math.log(a)) / (Math.log(b) - Math.log(a)))); return t * t * (3 - 2 * t); };
/** Anneaux : bord intérieur, bord extérieur, puis chaque bande [distance, demi-largeur, opacité], en rayons de l'astre. Saturne a sa photo. */
const ANNEAUX: Record<string, { de: number; a: number; ton: V; b: [number, number, number][] }> = {
  saturne: { de: 1.239, a: 2.27, ton: [1, 1, 1], b: [] },
  jupiter: { de: 1.3, a: 1.9, ton: [0.75, 0.55, 0.42], b: [[1.76, 0.045, 0.17], [1.52, 0.2, 0.035]] },
  uranus: { de: 1.6, a: 2.05, ton: [0.62, 0.66, 0.7], b: [[1.637, 0.0012, 0.3], [1.652, 0.0012, 0.3], [1.666, 0.0012, 0.3], [1.75, 0.0018, 0.45], [1.786, 0.0018, 0.45], [1.846, 0.0015, 0.35], [1.863, 0.0015, 0.4], [1.89, 0.0016, 0.42], [1.957, 0.0012, 0.15], [2.006, 0.004, 0.85]] },
  neptune: { de: 1.6, a: 2.62, ton: [0.55, 0.6, 0.72], b: [[1.692, 0.04, 0.05], [2.148, 0.004, 0.3], [2.23, 0.08, 0.05], [2.541, 0.004, 0.38]] },
  chariklo: { de: 2.9, a: 3.4, ton: [0.9, 0.86, 0.8], b: [[3.13, 0.026, 0.85], [3.24, 0.011, 0.5]] },
  haumea: { de: 2.6, a: 3.2, ton: [0.8, 0.8, 0.82], b: [[2.87, 0.045, 0.42]] },
  quaoar: { de: 4.3, a: 7.8, ton: [0.8, 0.68, 0.58], b: [[4.64, 0.02, 0.35], [7.47, 0.06, 0.4]] },
  // J1407 b : plus de trente anneaux, avec un vide à 61 millions de kilomètres (Kenworthy et Mamajek 2015).
  anneaux: { de: 280, a: 845, ton: [0.86, 0.7, 0.54], b: Array.from({ length: 37 }, (_, i): [number, number, number] => { const x = 292 + i * 15; return [x, 7.6, x > 548 && x < 592 ? 0 : 0.1 + 0.62 * (0.5 + 0.5 * Math.sin(i * 2.4 + 1.3 * Math.sin(i * 0.9)))]; }) },
};
function bandes(id: string) {
  const q = ANNEAUX[id]; const n = 4096; const d = new Uint8Array(n * 4); const pas = (q.a - q.de) / n;
  for (let i = 0; i < n; i++) { const x = q.de + (i + 0.5) * pas; let o = 0; for (const [c, w, k] of q.b) { const e = Math.abs(x - c) / Math.max(w, pas); o = Math.max(o, k * (e < 0.8 ? 1 : Math.max(0, 1 - (e - 0.8) / 0.5)) * (0.85 + 0.15 * Math.sin(x * 900) * Math.sin(x * 371))); } d.set([q.ton[0] * 255, q.ton[1] * 255, q.ton[2] * 255, o * 255], i * 4); }
  const t = new T.DataTexture(d, n, 1); t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
}
/** Couleur d'une étoile d'après sa température. */
const couleur = (t: number): [number, number, number] => (t > 9000 ? [0.72, 0.84, 1.15] : t > 6500 ? [0.95, 0.97, 1.05] : t > 5000 ? [1.1, 0.98, 0.72] : t > 3800 ? [1.15, 0.8, 0.5] : [1.15, 0.6, 0.38]);
const add = { blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true } as const;
/** Mondes gazeux, brumeux ou lissés par la glace : pas ou peu de petits cratères vus de près. */
const LISSE: Record<string, number> = { terre: 0, venus: 0, titan: 0, jupiter: 0, saturne: 0, uranus: 0, neptune: 0, io: 0.1, europe: 0.12, encelade: 0.25, triton: 0.25, pluton: 0.4, mars: 0.55, ryugu: 0.3, bennu: 0.3 };
/** Le montage d'une maquette, au même format que la sculpture d'un petit corps. */
function* montage(m: Parameters<typeof maquette>[0]): Generator<void, T.BufferGeometry> { yield; return maquette(m); }
interface Obj { l: Lieu; mesh: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; halo?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; air?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; ring?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; asked: boolean; hd?: number; vu?: number; /** Vraie forme de la sonde déjà demandée. */ vraie?: boolean; phare?: ReturnType<typeof phare>; /** Relief d'un petit corps ou maquette d'une sonde, encore en fabrication. */ brut?: ReturnType<typeof forme> }
/** Un repère par système : u pointe vers la Terre, w complète, n est l'axe des orbites. */
interface Repere { c: V; u: V; w: V; n: V }
const GENRE = { roche: 0, terre: 1, gaz: 2, brume: 3, lave: 4, glace: 5 } as const;
const AIRS: Partial<Record<Genre, V>> = { terre: [0.3, 0.52, 0.85], gaz: [0.3, 0.24, 0.18], brume: [0.32, 0.4, 0.5] };
const rgb = (h: string): V => { const n = parseInt(h.slice(1), 16); return [((n >> 16) / 255) ** 1.35, (((n >> 8) & 255) / 255) ** 1.35, ((n & 255) / 255) ** 1.35]; };
const chaleur = (t: number, r: number): V => teinte(t > 12_000 ? -0.3 : t > 9000 ? -0.05 : t > 7000 ? 0.25 : t > 6200 ? 0.44 : t > 5400 ? 0.62 : t > 4100 ? 1.2 : t > 2500 ? 1.75 : r > 1e7 ? 2.2 : 1.9).map((x) => (x / 255) ** 1.25) as V;
const rang = (g: T.BufferGeometry, n: number) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = i / n; g.setAttribute('aI', new T.BufferAttribute(a, 1)); };
/** Rang du point de l'orbite le plus proche de l'astre. */
const tete = (o: T.LineLoop, x: number, y: number, z: number) => {
  const p = o.geometry.attributes.position as T.BufferAttribute; const n = p.count; const d = (i: number) => (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2 + (p.getZ(i) - z) ** 2;
  let k = (o.userData.k as number | undefined) ?? -1; if (k < 0) { let m = Infinity; for (let i = 0; i < n; i++) { const e = d(i); if (e < m) { m = e; k = i; } } }
  for (let s = 0; s < 40; s++) { const e = d(k); const a = (k + 1) % n; const b = (k + n - 1) % n; if (d(a) < e) k = a; else if (d(b) < e) k = b; else break; }
  o.userData.k = k; const a = Math.sqrt(d((k + 1) % n)); const b = Math.sqrt(d((k + n - 1) % n)); return (((k + (b - a) / (2 * Math.max(1e-12, (a + b) / 2))) / n) % 1 + 1) % 1;
};
/** Écarts des lunes de Jupiter à un mouvement régulier, en degrés : elles se tirent les unes les autres. */
const galilee = (id: string, d: number) => { const s = (x: number) => Math.sin(x * D2); const [l1, l2, l3] = [106.077 + 203.48895579 * (d + 8544.5), 175.732 + 101.374724735 * (d + 8544.5), 120.559 + 50.317609207 * (d + 8544.5)]; return 0.698 + (id === 'io' ? 0.473 * s(2 * (l1 - l2)) : id === 'europe' ? 1.065 * s(2 * (l2 - l3)) : id === 'ganymede' ? 0.165 * s(331.18 + 50.310482 * d) : id === 'callisto' ? 0.843 * s(87.45 + 21.569231 * d) : -0.698); };
/** Du repère équatorial de three à celui de l'écran, et retour. */
const ECRAN = new T.Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1); const ECRAN_1 = ECRAN.clone().invert(); const TOUR = new T.Matrix4();
const PROV = new T.Vector3(); const PROV2 = new T.Vector3(); const REGARD = new T.Vector3();
export interface Etat { focus: string; D: number; day: number; earth: number; wide: number; flying: boolean; /** Vitesse de pilotage, en km par seconde. */ v: number; pilote: boolean; /** Astre dont l'ombre recouvre entièrement celui que l'on regarde. */ cache: string;
  /** Pilotage : vitesse manche à fond, astre verrouillé, distance qui l'en sépare, cap tenu, et avancée du transit de 0 à 1 (−1 : aucun). */
  croisiere: number; cible: string; ecart: number; aligne: boolean; transit: number; /** La première image est affichée. */ pret: boolean }

/**
 * L'espace entier dans un seul repère : à chaque image, tout est recentré sur la cible et divisé par la distance de la caméra.
 * On passe ainsi d'un astéroïde à l'Univers observable sans perdre de précision.
 */
const COMBLE = /(Miranda_map|Ariel_map_JPL|Umbriel_map|Titania_map|Oberon_map|Triton_map|Cpmap_cyl)/;
export class Moteur {
  D: number; day = dayOf(Date.now()); speed = 1; yaw = 0.6; pitch = 0.32; focus: Lieu;
  labels = new Map<string, HTMLElement>();
  /** Épingles posées sur le monde que l'on regarde. */
  pins = new Map<string, HTMLElement>(); site: Site | null = null; private suit = false; private lampe = 0; onSite: (s: Site | null) => void = () => undefined;
  /** Amène la caméra au-dessus d'un site et l'y garde pendant que le monde tourne. */
  /** Vénus sans ses nuages : la surface vue par le radar de Magellan. */
  radar = false; private enRadar = false; private sousT: T.Texture | null = null; private nuagesT: T.Texture | null = null; private sousAsk = false; private depuis = 0; private dit2 = '';
  /** Où en est la vue radar : des nuages, en route, ou la surface. `panne` si les images ne viennent pas. */
  onRadar: (e: 'nuages' | 'attente' | 'surface' | 'panne') => void = () => undefined;
  /** Altitude minimale : plus basse là où des images très fines existent. */
  private bas(l = this.focus, s0 = this.suit ? this.site : null) {
    if (l.id === 'venus' && this.radar) return l.r * 1.045; const n = l.forme === 'planete' ? finesse(l.id) : 0; if (!n) return closest(l);
    const s = s0?.monde === l.id ? s0.v : null; const c = s ? [Math.atan2(-s[2], s[0]) * 57.29578, Math.asin(s[1]) * 57.29578] : this.nappes?.centre; const f = c ? finesseIci(l.id, c[0], c[1]) : 0;
    return f > n ? l.r * (1 + Math.max(0.003, 3400 / f)) : closest(l);
  }
  /** L'altitude où l'on descend pour voir un site en entier, ou zéro si sa taille ne compte pas. */
  private descente(s: Site) { const l = LIEU[s.monde]; const r = l.r; const large = this.cam.aspect < 1; const km = s.km ?? (s.monde === 'terre' ? 420 : 0); return km ? Math.max(this.bas(l, s), Math.min(r * (large ? 4.4 : 2.9), r + km * (large ? 3.2 : 2.05))) : 0; }
  private prochain: { lieu: string; site?: Site } | null = null;
  /** La prochaine étape d'une visite : ses images arrivent pendant qu'on lit celle-ci. */
  annoncer(lieu: string, site?: Site) { this.prochain = LIEU[lieu] ? { lieu, site } : null; }
  private prepare() {
    const p = this.prochain; if (!p || this.fly || this.vol || this.held || this.duel || this.libre || (this.nappes && !this.nappes.calme)) return; this.prochain = null;
    const o = this.objs.get(p.lieu); if (o && p.lieu !== this.focus.id) { this.ask(o); o.vu = performance.now(); } const s = p.site; if (!s) return; if (s.monde === 'venus') this.sous();
    (this.nappes ??= new Nappes(this.r, this.mince)).annonce(s.monde, Math.atan2(-s.v[2], s.v[0]) * 57.29578, Math.asin(s.v[1]) * 57.29578, (this.descente(s) || closest(LIEU[s.monde]) * 1.4) / LIEU[s.monde].r - 1, Math.tan((this.cam.fov * D2) / 2), this.cam.aspect, this.cv.clientHeight * this.ratio, performance.now());
  }
  viser(s: Site | null) { this.site = s; this.suit = !!s; if (s?.monde === 'venus') this.radar = true; this.onSite(s); if (s) { if (this.libre) this.piloter(false); this.vy = this.vp = 0; const r = this.focus.r; const large = this.cam.aspect < 1; this.vol = this.descente(s); if (!this.vol) this.want = Math.min(this.want, r * (large ? 4.4 : 2.9));
    const u = this.objs.get(s.monde)?.mesh?.material; if (this.focus.id === s.monde && u instanceof T.ShaderMaterial && u.uniforms.uTex) (this.nappes ??= new Nappes(this.r, this.mince)).prevoir(s.monde, Math.atan2(-s.v[2], s.v[0]) * 57.29578, Math.asin(s.v[1]) * 57.29578, (this.vol || this.want) / r - 1, Math.tan((this.cam.fov * D2) / 2), this.cam.aspect, this.cv.clientHeight * this.ratio, 1 / u.uniforms.uTex.value, performance.now()); } }
  /** Distance à laquelle un site remplit bien la vue. On y descend une fois au-dessus, jamais en rasant le sol. */
  private vol = 0;
  /** Hauteur prise par les commandes en bas : aucun nom ne s'y affiche. */
  pied = 0;
  private leve = 0;
  onState: (e: Etat) => void = () => undefined;
  onArrive: (id: string) => void = () => undefined;
  private want: number; private vy = 0; private vp = 0;
  private r: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(46, 1, 0.01, 1e12);
  private sky = new T.Group(); private objs = new Map<string, Obj>(); private lines: { o: T.LineLoop; b: BodyId; u: Record<string, T.IUniform> }[] = [];
  private stars?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private milky: T.Points<T.BufferGeometry, T.ShaderMaterial>[] = []; private gal?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private dots: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private ciel?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; private carte?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private cmb?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>;
  private eclat?: Eclat; private prets: Prets; /** Rien n'a encore été montré : la vue se prépare. */ private noir = true;
  private nappes?: Nappes;
  private hole: { scene: T.Scene; m: T.ShaderMaterial; rt: T.WebGLRenderTarget; copy: T.Scene; cube: T.WebGLCubeRenderTarget; cc: T.CubeCamera; made: string; pret: string; face: number; lui: string; cap: number } | null = null;
  private fixed = new Map<string, V>(); private pos = new Map<string, V>(); private clock = 0; private last = 0; private raf = 0; private n = 0; private ratio: number; private fin: number; private trouK = 1; private dead = false; private hole01 = 0;
  private fly: { a: V; from: Lieu; d0: number; d1: number; bump: number; qa: T.Quaternion; qb: T.Quaternion; cum: number[]; t: number; T: number; y0: number; y1: number; p0: number; p1: number } | null = null;
  private shift: V = [0, 0, 0];
  /** Vol libre : position de la caméra par rapport au lieu visé, vitesse, et ce que demandent les commandes. */
  private libre: { c: V; v: V } | null = null;
  /** Comparaison : quelques lieux alignés dans le vide, posés sur la même ligne, à la même échelle. */
  private duel: Map<string, V> | null = null; private avant = ''; private ombres = new Map<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>();
  get compare() { return !!this.duel; }
  /** Côte à côte, ou emboîtés : tous posés au même point, les petits devant les grands. */
  private emboite = false; private tout = false; private tient = false; private de = new Map<string, V>(); private glisse = 1; private rang = new Map<string, number>();
  /** Recule pour voir tous les objets comparés d'un coup. */
  ensemble() { if (!this.duel) return; const a = this.here(); this.tout = true; const b = this.vise(); this.shift = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; this.tient = true; this.go([...this.duel.keys()].pop()!); this.tient = false; }
  /** Aligne ces lieux du plus petit au plus grand. Sans liste, on revient d'où l'on vient. */
  comparer(ids: string[] | null, vers?: string, emboite = false) {
    const cache = () => { for (const o of this.objs.values()) { o.mesh.visible = false; if (o.halo) o.halo.visible = false; if (o.air) o.air.visible = false; if (o.ring) o.ring.visible = false; if (o.phare) o.phare.g.visible = false; } this.ombres.forEach((m) => (m.visible = false)); };
    if (!ids) { if (!this.duel) return; this.duel = null; this.tout = false; cache(); this.resize(); this.fly = null; this.focus = LIEU[this.avant] ?? LIEU.terre; this.shift = [0, 0, 0]; this.pos.clear(); this.base = this.frame(this.focus); this.face(this.focus); this.D = start(this.focus) * 2.4; this.want = start(this.focus); return; }
    const neuf = !this.duel; if (neuf) { this.avant = this.focus.id; this.libre = null; this.fly = null; cache(); }
    const old = this.duel ? this.here() : null; this.de = new Map([...(this.duel?.keys() ?? [])].map((k) => [k, this.at(LIEU[k])])); this.glisse = neuf ? 1 : 0; this.tout = false; this.emboite = emboite; const list = ids.map((i) => LIEU[i]).filter(Boolean).sort((a, b) => a.r - b.r); const m = new Map<string, V>(); let x = 0; let p = 0;
    for (const l of list) { const w = l.r * (l.forme === 'trou' ? 1.9 : ANNEAUX[l.id] && l.id !== 'jupiter' ? ANNEAUX[l.id].a : 1); if (p) x += p * 1.12 + w * 1.12; m.set(l.id, [emboite ? 0 : x, l.r, 0]); p = w; }
    this.rang = new Map(list.map((l, i) => [l.id, list.length - i]));
    this.ombres.forEach((o, k) => { if (!m.has(k)) o.visible = false; }); for (const [k, o] of this.objs) if (this.duel?.has(k) && !m.has(k)) { o.mesh.visible = false; if (o.halo) o.halo.visible = false; if (o.air) o.air.visible = false; if (o.ring) o.ring.visible = false; if (o.phare) o.phare.g.visible = false; }
    this.duel = m; this.resize(); this.base = new T.Quaternion(); if (this.hole) this.hole.made = '';
    const to = LIEU[vers ?? list[list.length - 1].id]; if (neuf) { this.focus = to; this.shift = [0, 0, 0]; this.D = to.r * 9; this.want = to.r * 4.6; this.yaw = Math.PI / 2 + 0.35; this.pitch = 0.1; this.go(to.id); } else { if (!m.has(this.focus.id)) this.focus = to; this.pos.clear(); this.glisse = 1; const b = this.vise(); this.glisse = 0; this.pos.clear(); this.shift = old ? [old[0] - b[0], old[1] - b[1], old[2] - b[2]] : [0, 0, 0]; this.go(to.id); }
  }
  readonly manche = { x: 0, y: 0, z: 0, k: 1, /** Levier de vitesse, en puissances de dix. */ cran: 0 };
  private nuages = new Map<string, Nuage>(); private toile?: T.Mesh<T.BufferGeometry, T.ShaderMaterial>; private vrt?: T.WebGLRenderTarget; private mince = qualite() === 'leger' || window.matchMedia('(pointer: coarse)').matches;
  private flown = new Set<string>(); private sats: { l: Lieu; u: Record<string, T.IUniform>; o: T.LineLoop }[] = [];
  private rep = new Map<string, Repere>(); private base = new T.Quaternion();
  private tours = new Map<string, { o: T.LineLoop; u: Record<string, T.IUniform> }[]>(); private zones = new Map<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>();
  private sourd: () => void;
  constructor(private cv: HTMLCanvasElement, at: string) {
    this.focus = LIEU[at] ?? LIEU.terre;
    this.D = this.want = start(this.focus) * 1.6;
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = T.LinearSRGBColorSpace;
    this.r.autoClear = true; this.prets = new Prets(this.r, this.cam);
    this.fin = nettete(2); this.sourd = surQualite(() => { this.fin = nettete(2); this.ratio = Math.min(this.fin, Math.max(plancher(0.8), this.ratio)); this.plafond = 0; this.resize(); });
    // Sur un très grand écran, on part d'une finesse raisonnable, puis le régulateur monte si la machine suit.
    this.ratio = Math.min(this.fin, Math.max(plancher(1), Math.sqrt(2.6e6 / Math.max(1, cv.clientWidth * cv.clientHeight))));
    for (const l of LIEUX) if (l.sky) { const [a, d, k] = l.sky; this.fixed.set(l.id, sky(a * D2, d * D2, k * AL)); }
    for (const s of SYSTEMES) this.rep.set(s.id, this.repere(s));
    for (const s of SYSTEMES) if (s.id === DUO.sys) this.fixed.delete(s.star); else this.fixed.set(s.star, this.rep.get(s.id)!.c);
    this.base = this.frame(this.focus);
    this.flown = new Set(Object.keys(read<Record<string, unknown>>('mis', {})));
    this.fixed.set('soleil', [0, 0, 0]); this.fixed.set('fond', [0, 0, 0]);
    for (const l of LIEUX) this.make(l);
    this.face(this.focus);
    const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => this.makeMilky(im); im.onerror = () => this.makeMilky(null); im.src = `${W}thumb/8/82/Milky_Way_Galaxy.jpg/${window.innerWidth > 900 ? 1920 : 960}px-Milky_Way_Galaxy.jpg`;
    this.tex(GAIA(window.innerWidth > 900 ? 3840 : 1920), (t) => {
      const u = { uMap: { value: t }, uFade: { value: 0 }, uA: { value: new T.Vector3(...axe(0)) }, uB: { value: new T.Vector3(...axe(1)) }, uC: { value: new T.Vector3(...axe(2)) } };
      t.wrapS = T.RepeatWrapping;
      this.ciel = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: u, vertexShader: N.cielV, fragmentShader: N.cielF })); this.ciel.frustumCulled = false; this.ciel.renderOrder = -5; this.sky.add(this.ciel); this.neuf(); this.tisse();
    });
    this.scene.add(this.sky);
    this.r.initTexture(bruit3D());
    this.chrono = this.r.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
    if (Eclat.possible(this.r)) this.eclat = new Eclat(this.r, 4);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(LIEUX.length * 3), 3)); g.setAttribute('aC', new T.BufferAttribute(new Float32Array(LIEUX.length * 3), 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e30);
    this.dots = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uPx: { value: 1 } }, vertexShader: 'attribute vec3 aC;uniform float uPx;varying vec3 vC;varying float vA;void main(){vC=aC;vA=length(aC)>0.?1.:0.;gl_PointSize=(length(aC)>2.?12.:5.)*uPx;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: N.pointF }));
    this.dots.frustumCulled = false; this.dots.renderOrder = 6; this.scene.add(this.dots);
    for (const b of ['mercure', 'venus', 'terre', 'mars', 'ceres', 'jupiter', 'saturne', 'uranus', 'neptune', 'pluton'] as BodyId[]) {
      const pts = orbit(b, this.day, 360); const a = new Float32Array(pts.length * 3); pts.forEach((p, i) => a.set(ecl(p[0], p[1], p[2]), i * 3));
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.BufferAttribute(a, 3));
      rang(ge, pts.length); const u = { uOff: { value: new T.Vector3() }, uK: { value: 1 }, uC: { value: new T.Color(b === 'terre' ? 0x5c8ae0 : TINT[b] ?? 0x8893a5) }, uFade: { value: 0 }, uTete: { value: 0 } };
      const o = new T.LineLoop(ge, new T.ShaderMaterial({ ...add, uniforms: u, vertexShader: N.traitV, fragmentShader: N.traitF })); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o); this.lines.push({ o, b, u });
    }
    for (const l of LIEUX) if (hote(l) && !(l.mine && !this.flown.has(l.mine))) this.boucle(l);
    void this.load();
    suivi(this.r, 'univers', () => ({ 'GPU ms': this.chrono ? this.gpu.toFixed(1) : '?', 'CPU ms': this.cpu.toFixed(1), finesse: `${this.ratio.toFixed(2)} × ${this.trouK.toFixed(2)}`, 'pas nuage': this.gazeux?.vu ? this.gazeux.pas : 0, 'pas trou noir': this.hole01 > 0 && this.hole ? Math.round(230 * this.hole.m.uniforms.uPas.value) : 0, soin: this.soin.toFixed(2), semis: this.semeur.ailleurs ? 'fil à part' : 'fil principal' }), (p) => { if (this.dead) return false; this.perf = p; return true; });
    this.resize();
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    const t0 = this.last; const essai = () => { if (this.dead) return; if (this.noir && performance.now() - t0 < 12_000) window.setTimeout(essai, 100); else this.chauffe(); }; window.setTimeout(essai, 300);
  }
  /* ---------- Fabrication ---------- */
  private bruts: Obj[] = [];
  /** Sculpte les petits corps par petits bouts, celui que l'on vise d'abord. Tous d'un coup, la page restait noire deux secondes. */
  private sculpte(ms: number) {
    const t = performance.now(); while (this.bruts.length && performance.now() - t < ms) { const i = Math.max(0, this.bruts.findIndex((o) => o.l === this.focus)); const o = this.bruts[i]; const p = o.brut!.next(); if (p.done) { o.mesh.geometry = p.value; o.brut = undefined; this.bruts.splice(i, 1); } }
  }
  /** De près, la maquette laisse la place à la vraie forme de l'engin. */
  private detaille(o: Obj) { o.vraie = true; void vraie(o.l.id).then((g) => { if (!g || this.dead) return; const i = this.bruts.indexOf(o); if (i >= 0) this.bruts.splice(i, 1); o.brut = undefined; o.mesh.geometry = g; }); }
  private lointaines() { const [, , C] = GAL; const l = new Lointaines(C, (x) => this.at(x), this.mince); this.scene.add(l.noms); this.sky.add(l.voile); return l; }
  /** Prépare d'avance tous les programmes graphiques, une fois la première image affichée : aucun premier voyage n'attendra. */
  private chauffe() {
    const essais: T.Object3D[] = [];
    for (const m of [...programmes(this.mince), new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: N.trouV, fragmentShader: N.trouF }), new T.ShaderMaterial({ ...add, vertexShader: N.trouV, fragmentShader: N.voileF }), new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: N.trouV, fragmentShader: N.copieF })]) { const q = new T.Mesh(PLAN, m); q.frustumCulled = false; essais.push(q); }
    const reste: T.Object3D[] = []; this.scene.traverse((o) => { if ((o as T.Mesh).material) reste.push(o); });
    this.prets.davance(essais, reste, this.eclat ? T.HalfFloatType : T.UnsignedByteType, () => this.dead);
  }
  /** Charge une image. Wikimedia refuse parfois quand on en demande trop d'un coup : on insiste, de plus en plus lentement. */
  private file: { t: T.Texture; on: (t: T.Texture) => void; mo: number; tot?: boolean }[] = [];
  /** Une seule image par passage va sur la carte graphique, et les très grandes attendent la fin du vol. */
  private pose1() { if (!this.file.length) return; const libre = !(this.fly || this.held); const p = this.file.findIndex((f) => f.tot && (f.mo < 3 || libre)); const i = p >= 0 ? p : this.file.findIndex((f) => f.mo < 3 || libre); if (i < 0) return; const [f] = this.file.splice(i, 1); f.on(f.t); this.r.initTexture(f.t); allege(f.t); }
  private tex(url: string, on: (t: T.Texture) => void, n = 0) {
    const tot = this.presse;
    if (RAPIDE && !url.includes('Io_from_Galileo') && !COMBLE.test(url)) {
      photoRapide(url).then((t) => { if (this.dead) return t.dispose(); t.colorSpace = T.NoColorSpace; t.anisotropy = 16; const [w, h] = cotes(t); this.file.push({ t, on, mo: (w * h) / 1e6, tot }); }, () => { if (!this.dead && n < 5) window.setTimeout(() => { if (!this.dead) this.tex(n ? `${url}${url.includes('?') ? '&' : '?'}r=${n}` : url, on, n + 1); }, 1500 * 2 ** n); });
      return;
    }
    new T.TextureLoader().setCrossOrigin('anonymous').load(url, (t) => { if (this.dead) return t.dispose(); t.colorSpace = T.NoColorSpace; t.anisotropy = 16; if (url.includes('Io_from_Galileo')) t.image = redresse(t.image as HTMLImageElement); else if (COMBLE.test(url)) t.image = comble(t.image as HTMLImageElement, url.includes('Cpmap') ? 9 : 26, url.includes('Cpmap')); const im = t.image as HTMLImageElement; const pret = () => { if (this.dead) t.dispose(); else this.file.push({ t, on, mo: (im.width * im.height) / 1e6, tot }); }; if (im.decode) im.decode().then(pret, pret); else pret(); }, undefined, () => { if (!this.dead && n < 5) window.setTimeout(() => { if (!this.dead) this.tex(n ? `${url}${url.includes('?') ? '&' : '?'}r=${n}` : url, on, n + 1); }, 1500 * 2 ** n); });
  }
  private make(l: Lieu) {
    if (l.forme === 'galaxie' || l.forme === 'rien') return;
    const sphere = (seg = 64) => { let g = BOULES.get(seg); if (!g) { g = new T.SphereGeometry(1, seg, seg / 2); BOULES.set(seg, g); } return g; };
    if (l.forme === 'fond') { const m = new T.Mesh(sphere(64), new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: { uMap: { value: null }, uFade: { value: 0 } }, vertexShader: 'varying vec3 vN;void main(){vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: N.fondF })); m.renderOrder = -2; m.visible = false; m.frustumCulled = false; this.scene.add(m); this.cmb = m; return; }
    if (l.forme === 'trou') return;
    const o: Partial<Obj> = { l, asked: false };
    if (l.forme === 'planete') {
      const q = SURFACES[l.id] ?? { map: '', w: 0 }; const bosse = !!q.axes; if (bosse) { o.brut = forme(l.id, this.mince ? 96 : 144); this.bruts.push(o as Obj); }
      o.mesh = new T.Mesh(sphere(this.mince ? 96 : 160), new T.ShaderMaterial({ depthTest: bosse, depthWrite: bosse, transparent: true, defines: { uProc: q.roche ? '1.' : '0.' }, uniforms: { uRo: { value: new T.Vector4(graine(l.id) % 89, ...(q.roche ?? [0, 0, 0])) }, uRel: { value: q.relief ?? 0 }, uSat: { value: q.sat ?? 1 }, uGain: { value: q.gain ?? 1 }, uTon: { value: new T.Vector3(...(q.ton ?? [1, 1, 1])) }, uDec: { value: q.dec ?? 0 }, uFill: { value: 0 }, ...nappeU(), uTex: { value: 1 / 1920 }, uRoc: { value: LISSE[l.id] ?? 1 }, uMap: { value: null }, uNight: { value: null }, uCloud: { value: null }, uSun: { value: new T.Vector3(1, 0, 0) }, uRim: { value: new T.Vector3(...(RIM[l.id] ?? [0, 0, 0])) }, uTint: { value: new T.Color(TINT[l.id] ?? 0x7d766e) }, uEarth: { value: 0 }, uReady: { value: 0 }, uT: { value: 0 }, uRing: { value: l.id === 'saturne' ? 1 : 0 }, uNb: { value: 0 }, uSA: { value: 0 }, uOcc: { value: [0, 1, 2, 3].map(() => new T.Vector4()) }, uBra: { value: new T.Vector3(...(l.id === 'lune' ? [0.42, 0.105, 0.032] : hote(l) && hote(l) !== 'soleil' ? [0.15, 0.155, 0.17] : [0, 0, 0])) }, uR: { value: 1 }, uC: { value: new T.Vector3() }, uPole: { value: new T.Vector3(0, 1, 0) } }, vertexShader: N.planeteV, fragmentShader: N.planeteF }));
      if (HAUT[l.id]) { o.air = new T.Mesh(BOULE, new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: { uSun: o.mesh.material.uniforms.uSun, uRim: o.mesh.material.uniforms.uRim, uC: o.mesh.material.uniforms.uC, uR: o.mesh.material.uniforms.uR, uTop: { value: HAUT[l.id] } }, vertexShader: N.planeteV, fragmentShader: N.airF })); this.scene.add(o.air); }
      const an = ANNEAUX[l.id]; if (an) { o.ring = new T.Mesh(new T.RingGeometry(an.de * 0.97, an.a * 1.015, 200, 1), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uB: { value: new T.Vector2(an.de, an.a) }, uMap: { value: an.b.length ? bandes(l.id) : null }, uPole: o.mesh.material.uniforms.uPole, uSun: o.mesh.material.uniforms.uSun, uC: o.mesh.material.uniforms.uC, uR: o.mesh.material.uniforms.uR, uReady: { value: an.b.length ? 1 : 0 } }, vertexShader: N.anneauV, fragmentShader: N.anneauF })); this.scene.add(o.ring); }
    } else if (l.forme === 'engin') {
      if (l.mine && !this.flown.has(l.mine)) return;
      // Les maquettes de sondes se montent une par image, avant les astéroïdes : toutes d'un coup, l'ouverture se figeait un tiers de seconde.
      o.brut = montage(ENGIN[l.id].model); this.bruts.unshift(o as Obj);
      o.mesh = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { uOmbre: { value: null }, uOM: { value: new T.Matrix4() }, uMo: { value: new T.Matrix4() }, uOk: { value: 0 }, uSun: { value: new T.Vector3(1, 0, 0) }, uDown: { value: new T.Vector3(0, -1, 0) }, uGlow: { value: new T.Vector3() }, uLit: { value: 1 }, uAmb: { value: l.halo && l.halo[0] > 0 ? 0.95 : l.halo || l.orbe?.[0] === 'soleil' ? 0.62 : l.fuite ? 0.26 : 0.42 } }, vertexShader: N.enginV, fragmentShader: N.enginF }));
    } else if (l.forme === 'monde') {
      const p = PLANETE[l.id]; const s = SYS[p.sys]; const k = chaleur(s.t, s.r); const [a, b, d] = p.tons.map(rgb);
      const air = AIRS[p.genre]; const t = p.t ?? 300;
      const an = ANNEAUX[l.id]; if (an) { o.ring = new T.Mesh(new T.RingGeometry(an.de * 0.97, an.a * 1.015, 200, 1), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uB: { value: new T.Vector2(an.de, an.a) }, uMap: { value: bandes(l.id) }, uPole: { value: new T.Vector3(0, 1, 0) }, uSun: { value: new T.Vector3(1, 0, 0) }, uC: { value: new T.Vector3() }, uR: { value: 1 }, uReady: { value: 1 } }, vertexShader: N.anneauV, fragmentShader: N.anneauF })); o.ring.frustumCulled = false; this.scene.add(o.ring); }
      o.mesh = new T.Mesh(BOULE, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, defines: { uKind: `${GENRE[p.genre]}.` }, uniforms: { uSeed: { value: p.seed }, uHot: { value: l.id === 'noire' ? 0.13 : l.id === 'ltt9779-b' ? 0.08 : p.genre === 'gaz' ? Math.max(0, Math.min(1, (t - 850) / 1700)) : 0 }, uIce: { value: Math.max(0.35, Math.min(1.7, (t - 165) / 72)) }, uT: { value: 0 }, uW2: { value: 0 }, uA: { value: new T.Vector3(...a) }, uB: { value: new T.Vector3(...b) }, uD: { value: new T.Vector3(...d) }, uSun: { value: new T.Vector3(1, 0, 0) }, uS2: { value: new T.Vector3(1, 0, 0) }, uLight: { value: new T.Vector3(0.62 + 0.38 * k[0], 0.62 + 0.38 * k[1], 0.62 + 0.38 * k[2]) }, uRim: { value: new T.Vector3(...((air ?? [0, 0, 0]).map((x) => x * 0.8) as V)) } }, vertexShader: N.mondeV, fragmentShader: N.mondeF }));
      if (air) { o.air = new T.Mesh(BOULE, new T.ShaderMaterial({ ...add, side: T.BackSide, uniforms: { uSun: o.mesh.material.uniforms.uSun, uRim: { value: new T.Vector3(...air) }, uC: { value: new T.Vector3() }, uR: { value: 1 }, uTop: { value: p.genre === 'terre' ? 1.035 : 1.026 } }, vertexShader: N.planeteV, fragmentShader: N.airF })); o.air.visible = false; o.air.frustumCulled = false; this.scene.add(o.air); }
    } else if (l.forme === 'etoile') {
      let c = l.rayon === 'exo' ? chaleur(l.t, l.r) : (teinte(l.t > 12_000 ? -0.3 : l.t > 9000 ? -0.05 : l.t > 7000 ? 0.25 : l.t > 6200 ? 0.44 : l.t > 5400 ? 0.62 : l.t > 4100 ? 1.2 : l.t > 2500 ? 1.75 : 2.2).map((x) => (x / 255) ** 1.25) as V);
      const plat = TOUPIE[l.id] ?? 1; const cool = l.t < 4200 && l.r > 1e7 ? 1 : 0; const blanche = l.r < 2e4 && !l.pulsar; if (l.t < 1200) c = [0.24, 0.085, 0.075]; else if (brune(l)) c = [0.86, 0.36, 0.17]; else if (l.t < 2700 && cool) c = [1.25, 0.24, 0.05]; else if (l.t > 6200 && l.t <= 7400 && !blanche) c = [1.05, 0.985, 0.82]; else if (blanche) c = c.map((x) => 0.35 + x * 0.75) as V;
      o.mesh = new T.Mesh(sphere(64), new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uMap: { value: null }, uCarte: { value: 0 }, uChaud: { value: cool ? 0 : Math.max(0, Math.min(0.72, (l.t - 5900) / 4300)) }, uJaune: { value: cool || brune(l) ? 0 : Math.max(0, Math.min(1, (7000 - l.t) / 1150)) * Math.max(0.35, Math.min(1, (l.t - 2500) / 2200)) }, uC: { value: new T.Vector3(...c) }, uT: { value: 0 }, uCool: { value: cool }, uLisse: { value: blanche ? 1 : 0 }, uNaine: { value: brune(l) ? 1 : 0 }, uPlat: { value: plat - 1 } }, vertexShader: N.soleilV, fragmentShader: N.soleilF }));
      if (plat > 1) o.mesh.quaternion.setFromAxisAngle(new T.Vector3(0.35, 0, 0.94), 0.42);
      o.halo = new T.Mesh(PLAN, new T.ShaderMaterial({ ...add, uniforms: { uC: { value: new T.Vector3(c[0], c[1] * 0.86, c[2] * 0.68) }, uI: { value: 0.5 }, uE: { value: 0.2 }, uS: { value: 1 }, uX: { value: new T.Vector3(1, 0, 0) }, uY: { value: new T.Vector3(0, 1, 0) }, uCour: { value: 0 }, uT: { value: 0 }, uPl: { value: new T.Vector4(...new T.Vector3(0, 1, 0).applyQuaternion(o.mesh.quaternion).toArray(), 1 / plat) } }, vertexShader: N.quadV, fragmentShader: N.haloF })); o.halo.frustumCulled = false; this.scene.add(o.halo);
      if (l.pulsar) o.phare = phare([0.45, 0.68, 1]);
    } else if (l.forme === 'disque') {
      // Une lune cabossée n'est pas un disque : on la découpe sur le noir de sa photo.
      const p = PHOTO[l.id]; const cut = !DISC[l.id]; const d = DISC[l.id] ?? [0.5, 0.5, 0.5 * Math.max(1, p.h / p.w)];
      o.mesh = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, uniforms: { uMap: { value: null }, uFade: { value: p.w / p.h }, uCut: { value: cut ? 1 : 0 }, uD: { value: new T.Vector3(d[0], d[1], d[2]) }, uS: { value: 1 } }, vertexShader: N.quadV, fragmentShader: N.disqueF }));
    } else o.mesh = new T.Mesh(PLAN, new T.ShaderMaterial({ ...add, uniforms: { uMap: { value: null }, uFade: { value: 0 }, uAsp: { value: new T.Vector2(1, 1) }, uS: { value: 1 }, uRond: { value: 0 }, uLod: { value: 4 }, uSeed: { value: (l.id.charCodeAt(0) * 7 + l.id.charCodeAt(1) * 3 + l.id.length) % 41 }, uGaz: { value: rendu(l)[0] }, uRelief: { value: rendu(l)[1] }, uPlat: { value: rendu(l)[2] }, uT: { value: 0 }, uVue: { value: new T.Vector2() }, uBg: { value: new T.Vector3() }, uTourne: { value: carre(l) } }, vertexShader: N.quadV, fragmentShader: N.imageF }));
    o.mesh!.frustumCulled = false; o.mesh!.visible = false;
    this.scene.add(o.mesh!);
    this.objs.set(l.id, o as Obj);
  }
  /** Les textures n'arrivent que lorsqu'on s'approche. */
  private ask(o: Obj) { if (o.asked) return; this.presse = o.l === this.focus; this.demande(o); this.presse = false; }
  /** Ce que l'on regarde passe devant les photos du lointain. */
  private presse = false;
  private demande(o: Obj) {
    o.asked = true;
    const u = o.mesh.material.uniforms; if (o.l.forme === 'planete' && SURFACES[o.l.id]?.roche) { u.uReady.value = 1; return; }
    if (o.l.forme === 'planete') {
      const q = SURFACES[o.l.id]; if (q && !q.roche) this.tex(carteUrl(q, 1920), (t) => { t.wrapS = T.RepeatWrapping; t.anisotropy = 16; if (o.l.id === 'venus' && this.enRadar) { this.nuagesT = t; return; } (u.uMap.value as T.Texture | null)?.dispose(); u.uMap.value = t; u.uReady.value = 1; });
      if (o.l.id === 'terre') { const k = this.mince ? 1920 : 3840; this.tex(`${W}thumb/b/b3/Solarsystemscope_texture_8k_earth_nightmap.jpg/${k}px-Solarsystemscope_texture_8k_earth_nightmap.jpg`, (n) => { n.wrapS = T.RepeatWrapping; u.uNight.value = n; if (u.uCloud.value) u.uEarth.value = 1; }); this.tex(`${W}thumb/7/7a/Solarsystemscope_texture_8k_earth_clouds.jpg/${k}px-Solarsystemscope_texture_8k_earth_clouds.jpg`, (c) => { c.wrapS = T.RepeatWrapping; u.uCloud.value = c; if (u.uNight.value) u.uEarth.value = 1; }); }
      if (o.ring && o.l.id === 'saturne') { const q = o.ring.material.uniforms; this.tex(TEX('7/7d/saturn_ring_alpha.png'), (t) => { q.uMap.value = t; q.uReady.value = 1; }); }
    } else if (o.l.forme === 'etoile') { if (u.uCool.value < 0.5) { const on = (t: T.Texture) => { u.uMap.value = t; u.uCarte.value = 1; }; if (this.peau) on(this.peau); else this.tex(`${W}thumb/a/a4/Solarsystemscope_texture_8k_sun.jpg/${this.mince ? 1920 : 3840}px-Solarsystemscope_texture_8k_sun.jpg`, (t) => { t.wrapS = T.RepeatWrapping; this.peau = t; on(t); }); }
    } else if (o.l.forme === 'disque') this.tex(photoUrl(o.l.id, 960), (t) => { (u.uMap.value as T.Texture | null)?.dispose(); u.uMap.value = t; });
    else if (o.l.forme === 'image' && !PHOTO[o.l.id]) this.surNoir(o);
    else if (o.l.forme === 'image') this.tex(srcOf(o.l.id, 960), (t) => this.pose(o, t));
  }
  /** Les images des lieux quittés depuis longtemps sont rendues à la carte graphique. Elles reviennent du cache du navigateur si l'on y retourne. */
  private menage() {
    const l: [number, number, Obj][] = []; let total = 0; const now = performance.now();
    for (const o of this.objs.values()) {
      if (o.l.forme === 'etoile' || o.l.forme === 'engin' || o.l.forme === 'monde') continue;
      const i = (o.mesh.material.uniforms.uMap?.value as T.Texture | null)?.image as { width: number; height: number } | undefined; if (!i) continue;
      const mo = (i.width * i.height * 5.33) / 1e6; total += mo;
      if (o.l !== this.focus && o.l.id !== 'terre' && !this.nuages.has(o.l.id) && now - (o.vu ?? 0) > 9000) l.push([o.vu ?? 0, mo, o]);
    }
    l.sort((a, b) => a[0] - b[0]);
    for (const [, mo, o] of l) { if (total < (this.mince ? 220 : 700)) break; const u = o.mesh.material.uniforms; (u.uMap.value as T.Texture).dispose(); u.uMap.value = null; if (o.l.id === 'venus') { u.uSat.value = u.uGain.value = 1; (u.uTon.value as T.Vector3).set(1, 1, 1); this.enRadar = false; this.nuagesT?.dispose(); this.nuagesT = null; } if (u.uReady) u.uReady.value = 0; if (u.uTex) u.uTex.value = 1 / 1920; o.asked = false; o.hd = undefined; o.mesh.visible = false; total -= mo; }
  }
  /** La photo, son cadrage, et la teinte de son fond de ciel, qu'on retire pour qu'elle se fonde dans le noir. */
  /** Un dessin à fond transparent est posé sur du noir : le nuanceur additionne les couleurs sans lire la transparence. */
  private surNoir(o: Obj) {
    const i = new Image(); i.onload = () => { if (this.dead) return; const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); if (!g) return; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; this.pose(o, t); }; i.src = srcOf(o.l.id);
  }
  private pose(o: Obj, t: T.Texture) {
    const u = o.mesh.material.uniforms; const [L0, H0] = cotes(t); const a = L0 / H0;
    u.uAsp.value.set(Math.min(1, a), Math.min(1, 1 / a)).multiplyScalar(1.25); u.uLod.value = Math.max(0, Math.log2(Math.max(L0, H0) / 26));
    try {
      const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(sourceDe(t)?.mini ?? (t.image as HTMLImageElement), 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data;
      const bord: V[] = []; for (let k = 0; k < 576; k++) { const [x, y] = [k % 24, Math.floor(k / 24)]; if (x < 2 || y < 2 || x > 21 || y > 21) bord.push([d[k * 4], d[k * 4 + 1], d[k * 4 + 2]]); }
      bord.sort((p, q) => p[0] + p[1] + p[2] - q[0] - q[1] - q[2]); const m = bord[Math.floor(bord.length * 0.3)]; u.uBg.value.set(...m.map((x) => Math.min(0.22, (x / 255) * 0.92))); 
    } catch { /* Image d'un autre domaine : on garde son fond. */ }
    const old = u.uMap.value as T.Texture | null; u.uMap.value = t; old?.dispose();
  }
  /** Demande une seule fois la carte radar de Vénus. */
  private sous() { if (this.sousAsk) return; this.sousAsk = true; const [w, h] = this.mince ? [2048, 1024] : [3840, 1920]; this.tex(`https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/venus/venus_simp_cyl.map&service=WMS&version=1.1.1&request=GetMap&layers=MAGELLAN_color&styles=&srs=EPSG:4326&bbox=-180,-90,180,90&width=${w}&height=${h}&format=image/jpeg`, (t) => { t.wrapS = T.RepeatWrapping; t.anisotropy = 16; this.sousT = t; }); }
  /** On traverse les nuages de Vénus : la vue se voile, puis la surface apparaît. */
  private perce(o: Obj) {
    const u = o.mesh.material.uniforms; const veut = this.radar && !this.duel && o.l === this.focus; if (!u.uMap.value) return;
    if (veut) this.sous();
    if (veut && !this.enRadar) { this.depuis ||= performance.now(); if (!this.sousT && performance.now() - this.depuis > 20_000) { this.radar = this.sousAsk = false; this.depuis = 0; this.dit2 = 'panne'; this.onRadar('panne'); return; } } else this.depuis = 0;
    const e = !veut ? 'nuages' : this.enRadar ? 'surface' : 'attente'; if (e !== this.dit2 && !(e === 'nuages' && this.dit2 === 'panne')) { this.dit2 = e; this.onRadar(e); }
    if (veut !== this.enRadar && (!veut || this.sousT)) {
      u.uReady.value = Math.max(0, u.uReady.value - this.e1 / 26); if (u.uReady.value > 0) return;
      if (veut) this.nuagesT = u.uMap.value as T.Texture; const t = veut ? this.sousT : this.nuagesT; u.uMap.value = t; this.enRadar = veut; u.uTex.value = 1 / ((t?.image as { width: number } | undefined)?.width ?? 1920); if (!veut) this.nuagesT = null;
      // Le radar ne voit pas les couleurs : un ambre sobre, celui des photos des sondes Venera.
      u.uSat.value = veut ? 0.22 : 1; u.uGain.value = veut ? 0.82 : 1; (u.uTon.value as T.Vector3).set(...((veut ? [1.16, 0.84, 0.54] : [1, 1, 1]) as V));
    } else if (u.uReady.value < 1) u.uReady.value = Math.min(1, u.uReady.value + this.e1 / 34);
  }
  private peau?: T.Texture;
  /** Tout près, on passe à la très haute définition. */
  private affine(o: Obj, px: number) {
    const q = SURFACES[o.l.id];
    if (o.l.forme === 'planete') { const u = o.mesh.material.uniforms; if (o.hd || !q || !u.uMap.value || q.w <= 1920 || px * this.ratio < 260 || this.mince) return; if (o.l.id === 'venus' && this.enRadar) return; o.hd = 3840; this.tex(carteUrl(q, 3840), (t) => { t.wrapS = T.RepeatWrapping; t.anisotropy = 16; if (o.l.id === 'venus' && this.enRadar) { this.nuagesT?.dispose(); this.nuagesT = t; return; } (u.uMap.value as T.Texture | null)?.dispose(); u.uMap.value = t; u.uReady.value = 1; u.uTex.value = 1 / Math.min(q.w, 3840); }); return; }
    const p = PHOTO[o.l.id]; if (!p || !o.mesh.material.uniforms.uMap.value) return;
    const besoin = px * 2 * this.ratio; const now = o.hd ?? 960; const w = now < 1920 && besoin > 760 && p.w > 960 ? 1920 : now < 3840 && besoin > 1900 && p.w > 1920 && window.innerWidth > 640 ? 3840 : 0;
    if (!w || w === now) return; o.hd = w;
    this.tex(photoUrl(o.l.id, w as Size), (t) => { if (o.l.forme === 'image') this.pose(o, t); else { const u = o.mesh.material.uniforms; (u.uMap.value as T.Texture | null)?.dispose(); u.uMap.value = t; } });
  
  }
  private points({ n, a }: Semis, vert: string, frag: string, u: Record<string, T.IUniform> = {}) {
    const g = new T.BufferGeometry();
    for (const [k, [t, s]] of Object.entries(a)) g.setAttribute(k, new T.BufferAttribute(t, s, !(t instanceof Float32Array)));
    g.setDrawRange(0, n);
    const p = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uOff: { value: new T.Vector3() }, uCam: { value: new T.Vector3() }, uK: { value: 1 }, uPx: { value: 1 }, uFade: { value: 0 }, uH: { value: 800 }, ...u }, vertexShader: vert, fragmentShader: frag }));
    p.frustumCulled = false; this.sky.add(p); return p;
  }
  /** Notre galaxie en volume, vue de l'extérieur ou en s'éloignant dans le disque. */
  private voie?: Nuage; /** Galaxies lointaines : voile entre les galaxies du relevé, puis halos et disques de celles qui ont un nom. */ private trame?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private loin?: Lointaines;
  private noyau?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private hotes = new Map<string, string>();
  /** Étoiles serrées autour d'un trou noir géant, tirées au sort à toutes les distances. */
  private coeur() {
    let q = 53; const rnd = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; const n = this.mince ? 9000 : 24_000; const [p, s, c] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3)];
    for (let i = 0; i < n; i++) { const r = 10 ** (-3.2 + rnd() * 7.9); const z = rnd() * 2 - 1; const a = rnd() * 6.2832; const k = Math.sqrt(1 - z * z); p.set([r * k * Math.cos(a), r * z * 0.8, r * k * Math.sin(a)], i * 3); s[i] = 0.45 + 0.5 * rnd() + (rnd() < 0.05 ? 1.6 * rnd() : 0); c.set(teinte(rnd() < 0.12 ? -0.1 : 0.55 + rnd() * 1.2).map((x) => (x / 255) ** 1.5), i * 3); }
    const o = this.points({ n, a: { position: [p, 3], aS: [s, 1], aC: [c, 3] } }, N.noyauV, N.pointF); o.visible = false; return o;
  }
  /** La galaxie qui entoure un trou noir géant, si elle est dans la liste. */
  private hote(l: Lieu): Lieu | undefined {
    if (l.forme !== 'trou' || l.r < 3e5) return undefined; let id = this.hotes.get(l.id);
    if (id === undefined) { const p = this.at(l); let best = 1e99; id = ''; for (const g of LIEUX) if (g.rayon === 'galaxies' && g.forme === 'image' && g.vol && g.vol.sorte !== 'champ') { const q = this.at(g); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < g.r * 0.4 && g.r < best) { best = g.r; id = g.id; } } this.hotes.set(l.id, id); }
    return id ? LIEU[id] : undefined;
  }
  private voieK = 0;
  /** 1 quand on voit la galaxie de l'intérieur. */
  private dedans = 0;
  private noirs = new Map<string, T.Mesh<T.BufferGeometry, T.ShaderMaterial>>();
  /** Les nuages de poussière cachent les étoiles derrière eux. */
  private sombre(l: Lieu, v: T.Vector3, px: number, away: number) {
    let m = this.noirs.get(l.id); const k = NOIRS[l.id]; const s = (l.r / this.D) * k[3]; const fade = Math.min(1, Math.max(0, (px - 3) / 12)) * Math.max(0, Math.min(1, (away / s - 1.05) / 0.5)) * (l === this.focus ? 1 : 0.38 + 0.62 * Math.min(1, px / 320));
    if (this.duel || fade < 0.01) { if (m) m.visible = false; return; }
    if (!m) { m = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uS: { value: 1 }, uBruit: { value: bruit3D() }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uForme: { value: new T.Vector3(k[0], k[1], k[2]) }, uFade: { value: 1 }, uGraine: { value: k[4] } }, vertexShader: N.quadV, fragmentShader: N.sombreF })); m.frustumCulled = false; m.renderOrder = 4; this.scene.add(m); this.noirs.set(l.id, m); }
    const u = m.material.uniforms; const e = this.cam.matrixWorld.elements; m.visible = true; m.position.copy(v); u.uS.value = s; u.uFade.value = fade; u.uX.value.set(e[0], e[1], e[2]); u.uY.value.set(e[4], e[5], e[6]); u.uZ.value.set(e[8], e[9], e[10]);
  }
  /* ---------- Le ciel, par plans ---------- */
  /**
   * Trois plans, du plus proche au plus lointain :
   * - `stars` et `suites` : 118 000 vraies étoiles en trois dimensions. Leur place à l'écran vient de la position de la caméra : la parallaxe est la vraie.
   * - `gal` : 43 000 vraies galaxies, en trois dimensions aussi, mais si loin que rien ne bouge avant des millions d'années-lumière.
   * - `ciel`, `fonds`, `lointain`, `profond` : à l'infini. Ils ne connaissent que la rotation du regard, et la carte de Gaia et ses étoiles tournent d'un bloc.
   */
  private suites: T.Points<T.BufferGeometry, T.ShaderMaterial>[] = []; private fonds?: T.Points<T.BufferGeometry, T.ShaderMaterial>; private semis0?: Semis;
  private lointain?: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private profond?: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private semeur = new Semeur();
  /** Le ciel gardé en mémoire autour d'un trou noir est à refaire : il vient de gagner des étoiles. */
  private neuf() { if (this.hole) this.hole.made = ''; }
  /** Les étoiles trop faibles pour le catalogue attendent la carte de Gaia, qui dit où elles se serrent. */
  private tisse() {
    if (!this.semis0 || !this.ciel || this.fonds) return; const c = this.ciel.material.uniforms;
    this.fonds = this.points(this.semis0, N.fondsV, N.pointF, { uMap: c.uMap, uA: c.uA, uB: c.uB, uC: c.uC, uDense: { value: DENSE } }); this.semis0 = undefined; this.fonds.visible = false; this.fonds.renderOrder = -4; this.neuf();
  }
  private async load() {
    // Dans un fil à part, une adresse relative partirait du dossier du script : on donne l'adresse complète.
    const { semeur } = this; const url = (n: string) => new URL(`data/${n}`, document.baseURI).href; const rien = () => undefined;
    void semeur.fais('lointain', { n: this.mince ? 4500 : 9000 }).then((s) => { if (this.dead) return; this.lointain = this.points(s, N.lointainV, N.pointF); this.lointain.visible = false; }, rien);
    void semeur.fais('champs', { n: this.mince ? 1300 : 2600 }).then((s) => { if (this.dead) return; this.profond = this.points(s, N.profondV, N.profondF); this.profond.visible = false; }, rien);
    void semeur.fais('galaxies', { url: url('galaxies.bin') }).then((s) => { if (!this.dead) { this.gal = this.points(s, releveV, releveF); this.trame = new T.Points(this.gal.geometry, new T.ShaderMaterial({ ...add, uniforms: T.UniformsUtils.clone(this.gal.material.uniforms), vertexShader: trameV, fragmentShader: trameF })); this.trame.frustumCulled = false; this.trame.renderOrder = -2; this.trame.visible = false; this.sky.add(this.trame); } }, rien);
    this.tex(srcOf('fond', 1920), (t) => { if (this.cmb) this.cmb.material.uniforms.uMap.value = t; });
    // Les étoiles de la liste prennent leur place exacte dans le catalogue.
    const reperes = LIEUX.filter((l) => (l.rayon === 'etoiles' || l.role === 'etoile') && l.sky).map((l) => { const q = this.fixed.get(l.id) ?? this.rep.get(l.sys!)!.c; return { ra: l.sky![0] * D2, de: l.sky![1] * D2, d: l.sky![2], q: [q[0] / AL, q[1] / AL, q[2] / AL] as V, tete: !l.sys }; });
    const pose = (s: Semis) => { const p = this.points(s, N.etoilesV, N.pointF); p.visible = false; this.neuf(); return p; };
    try { const s = await semeur.fais('catalogue', { url: url('etoiles.bin'), reperes, suite: false }); if (this.dead) return; this.stars = pose(s); } catch { return; /* Sans réseau, le reste fonctionne. */ }
    // Le reste du ciel arrive après la première image, un fichier à la fois. Rien de plus quand la connexion est comptée.
    const econome = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    while (this.noir && !this.dead) await new Promise((f) => window.setTimeout(f, 200));
    if (this.dead) return; try { this.semis0 = await semeur.fais('profondeur', { n: this.mince ? 60_000 : 240_000 }); if (this.dead) return; this.tisse(); } catch { /* idem */ }
    if (econome) return;
    for (const n of this.mince ? ['etoiles-1.bin'] : ['etoiles-1.bin', 'etoiles-2.bin']) { try { const s = await semeur.fais('catalogue', { url: url(n), reperes, suite: true }); if (this.dead) return; this.suites.push(pose(s)); } catch { return; } }
  }
  /** La Voie lactée vue de l'extérieur : ses 61 000 points sont tirés dans un fil à part, d'après la carte de la NASA. */
  private makeMilky(im: HTMLImageElement | null) {
    if (this.dead) return;
    const K = CARTE_PX; let px: Uint8ClampedArray | null = null;
    if (im) { try { const c = document.createElement('canvas'); c.width = c.height = K; const g = c.getContext('2d')!; g.drawImage(im, 0, 0, K, K); px = g.getImageData(0, 0, K, K).data; } catch { px = null; } }
    void this.semeur.fais('lait', { lots: [[9000, true], [52_000, false]], px }).then((l) => { if (!this.dead) this.milky = l.map((s) => this.points(s, N.lacteeV, N.nuageF)); }, () => undefined);
    if (im && px) {
      const M = CARTE_AL; const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true;
      const g = new T.PlaneGeometry(1, 1, 24, 24); const uv = g.attributes.uv; const p = g.attributes.position;
      for (let i = 0; i < uv.count; i++) p.setXYZ(i, ...plan(SOLEIL_AL + (uv.getY(i) - 0.5) * M, (0.5 - uv.getX(i)) * M, 0));
      g.setAttribute('aU', uv);
      // Le même volume que les autres galaxies : disque épais, poussière et étoiles, d'après la carte de la NASA.
      const [A, B, C] = GAL; this.voie = new Nuage({ ...LIEU.voielactee, r: (M / 2 / 1.15) * AL }, { sorte: 'disque', incl: 0, angle: 0, bord: 0.76, bulbe: 0.075, coeur: [0, 0] }, t, new T.Vector2(1, 1), new T.Vector3(0.02, 0.02, 0.03), new T.Vector3(...C), this.mince);
      this.voie.oriente([-B[0], -B[1], -B[2]], A, C); this.voie.vu = 0; 
      this.carte = new T.Mesh(g, new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: { uMap: { value: t }, uOff: { value: new T.Vector3() }, uK: { value: 1 }, uFade: { value: 0 }, uC: { value: new T.Vector3(...axe(2)) } }, vertexShader: N.carteV, fragmentShader: N.carteF })); this.carte.frustumCulled = false; this.carte.renderOrder = -1; this.sky.add(this.carte);
    }
    if (this.hole) this.hole.made = '';
  }
  /* ---------- Positions ---------- */
  /** Ce qui est loin et invisible n'est recalculé qu'une image sur vingt-quatre : bien moins de mémoire jetée, donc moins d'à-coups. */
  private froid = new Uint8Array(LIEUX.length); private mobiles: number[] = [];
  private avancePos() {
    if (this.duel || Math.abs(this.speed) > 700 || this.fenetre) { this.pos.clear(); return; }
    if (!this.mobiles.length) LIEUX.forEach((l, i) => { if (!this.fixed.has(l.id)) this.mobiles.push(i); });
    for (const i of this.mobiles) if (!this.froid[i] || (this.n + i) % 24 === 0) this.pos.delete(LIEUX[i].id);
  }
  private at(l: Lieu): V {
    if (this.duel) { const q = this.duel.get(l.id); const o = this.glisse < 1 ? this.de.get(l.id) : undefined; if (q && o) { const e = this.glisse ** 2 * (3 - 2 * this.glisse); return [o[0] + (q[0] - o[0]) * e, o[1] + (q[1] - o[1]) * e, 0]; } if (q) return q; }
    const f = this.fixed.get(l.id);
    if (f) return f;
    const c = this.pos.get(l.id);
    if (c) return c;
    let v: V;
    if (l.role) v = this.tourne(l);
    else if (l.body) { const r = state(l.body, this.day).r; v = ecl(r[0] * AU_KM, r[1] * AU_KM, r[2] * AU_KM); }
    else if (l.fuite) { const q = l.fuite; const t = this.day - EPOQUE; v = ecl((q[0] + q[3] * t) * AU_KM, (q[1] + q[4] * t) * AU_KM, (q[2] + q[5] * t) * AU_KM); }
    // James-Webb : autour du point L2, à 1,5 million de kilomètres derrière la Terre.
    else if (l.halo) { const e = this.at(LIEU.terre); const k = Math.hypot(...e); const w = ((this.day + l.halo[1]) / 180) * 2 * Math.PI; const [x, z] = [(e[0] / k) * l.halo[0], (e[2] / k) * l.halo[0]]; v = [e[0] + x * 1.5e6 - z * 7e5 * Math.cos(w), e[1] + 4.5e5 * Math.sin(w), e[2] + z * 1.5e6 + x * 7e5 * Math.cos(w)]; }
    else { const p = this.at(LIEU[hote(l)!]); const q = this.tourner(l, this.day); v = [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; }
    this.pos.set(l.id, v);
    return v;
  }
  /** Corps qui peuvent cacher le Soleil à un monde : la planète qu'il suit, et ses propres lunes. */
  private voisins = new Map<string, Lieu[]>(); private cache = '';
  private ombrage(l: Lieu, u: Record<string, T.IUniform>, p: V, sun: V, f: V) {
    u.uNb.value = 0; if (l === this.focus) this.cache = ''; if (this.duel || this.lampe > 0.01) return; let v = this.voisins.get(l.id);
    if (!v) { v = LIEUX.filter((x) => x !== l && (x.forme === 'planete' || x.forme === 'disque') && x.r > Math.max(90, l.r * 0.004) && (hote(x) === l.id || hote(l) === x.id)); this.voisins.set(l.id, v); }
    if (!v.length) return; const s: V = [sun[0] - p[0], sun[1] - p[1], sun[2] - p[2]]; const k = Math.hypot(...s); const sa = LIEU.soleil.r / k; u.uSA.value = sa; let n = 0;
    for (const x of v) {
      const q = this.at(x); const e: V = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const t = (e[0] * s[0] + e[1] * s[1] + e[2] * s[2]) / k; if (t <= 0) continue;
      const d = Math.sqrt(Math.max(0, e[0] ** 2 + e[1] ** 2 + e[2] ** 2 - t * t)); if (d > l.r + x.r + t * sa) continue; const { D } = this;
      if (l === this.focus && d < x.r - l.r - t * sa) this.cache = x.id;
      (u.uOcc.value as T.Vector4[])[n++].set((q[0] - f[0]) / D, (q[1] - f[1]) / D, (q[2] - f[2]) / D, x.r / D); if (n > 3) break;
    }
    u.uNb.value = n;
  }
  /** Rendez-vous du ciel : le temps tourne en boucle entre deux instants. */
  fenetre: [number, number] | null = null; private cap: V | null = null;
  /** Rejoue un moment réel. Vue : `ombre` face à l'ombre qui passe, `soleil` côté jour, `terre` comme vu de chez nous, `lever` la Terre au-dessus de l'horizon lunaire. */
  moment(id: string, debut: number, fin: number, vue: string, d?: number) {
    this.day = (debut + fin) / 2; this.pos.clear(); const l = LIEU[id]; const p = this.at(l); const e = this.at(LIEU.terre); const u = (a: V) => { const k = Math.hypot(...a); return new T.Vector3(a[0] / k, a[1] / k, a[2] / k); };
    let q = vue === 'terre' ? u([e[0] - p[0], e[1] - p[1], e[2] - p[2]]) : u([-p[0], -p[1], -p[2]]); let dist = d ? d * l.r : undefined; const Y = new T.Vector3(0, 1, 0);
    if (vue === 'ombre') { const m = this.at(LIEU.lune); const s = u(m); const w: V = [m[0] - e[0], m[1] - e[1], m[2] - e[2]]; const t = w[0] * s.x + w[1] * s.y + w[2] * s.z; q = new T.Vector3(w[0] - s.x * t, w[1] - s.y * t, w[2] - s.z * t).divideScalar(l.r); q.addScaledVector(s, -Math.sqrt(Math.max(0.02, 1 - q.lengthSq()))).normalize(); q.applyAxisAngle(Y, 0.3); dist ??= l.r * 3; }
    if (vue === 'soleil') q.applyAxisAngle(Y, 0.42);
    if (vue === 'contre') q.negate().applyAxisAngle(Y, 0.12);
    if (vue === 'lever') { q = u([p[0] - e[0], p[1] - e[1], p[2] - e[2]]); const c = Y.clone().cross(q).normalize(); q.applyAxisAngle(c, -0.25); dist = l.r * 5; }
    this.cap = [q.x, q.y, q.z]; this.go(id, dist); this.cap = null; this.fenetre = [debut, fin]; this.day = debut; this.pos.clear();
  }
  /** Position d'une lune ou d'un satellite par rapport au corps central, en km. */
  private tourner(l: Lieu, day: number): V {
    if (l.orbe) {
      const [, a, e, i, om, w, m, n, dn, eq] = l.orbe; const t = day - EPOQUE; const M = (((m + n * t) % 360) + 360) % 360; const E = kepler(M * D2, e);
      const [x, y] = [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)]; const [cw, sw, ci, si, O] = [Math.cos(w * D2), Math.sin(w * D2), Math.cos(i * D2), Math.sin(i * D2), (om + (dn ?? 0) * t) * D2]; const [p, q] = [x * cw - y * sw, x * sw + y * cw]; const [co, so] = [Math.cos(O), Math.sin(O)];
      return (eq ? equ : ecl)(p * co - q * ci * so, p * so + q * ci * co, q * si);
    }
    if (l.id === 'lune') return ecl(...lune(day));
    { const [b, a, l0, n] = l.moon!; const p: V = [0, 0, 0]; const w = ((l0 + n * day + (b === 'jupiter' ? galilee(l.id, day) : 0)) % 360) * D2; let q = ecl(Math.cos(w) * a, Math.sin(w) * a, 0); if (b === 'jupiter') q = new T.Vector3(...q).applyQuaternion(this.equateur ??= new T.Quaternion().setFromUnitVectors(new T.Vector3(...ecl(0, 0, 1)), new T.Vector3(0, 1, 0).applyMatrix4(this.spin('jupiter', false)).normalize())).toArray() as V; if (b === 'saturne') { const t = new T.Vector3(Math.cos(w) * a, 0, -Math.sin(w) * a).applyMatrix4(this.spin('saturne', false)); q = [t.x, t.y, t.z]; } return [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; }
  }
  private equateur?: T.Quaternion;
  private boucle(l: Lieu) {
    const a = l.orbe?.[1] ?? l.moon![1]; const per = 360 / Math.abs(l.orbe?.[7] ?? l.moon![3]); const e = l.orbe?.[2] ?? 0; const N0 = e > 0.5 ? 900 : 256; const p = new Float32Array(N0 * 3);
    // Une comète tourne très serré près du Soleil : on y met plus de points.
    for (let i = 0; i < N0; i++) { const s = (i / N0) * 2 - 1; const E = e > 0.5 ? Math.PI * Math.sign(s) * Math.abs(s) ** (e > 0.9 ? 3 : 1.6) : (i / N0) * 2 * Math.PI; const t = ((E - e * Math.sin(E)) / (2 * Math.PI)) * per; const day = l.orbe ? EPOQUE + t - ((l.orbe[6] / 360) * per) : this.day + t; p.set(this.tourner(l, day).map((x) => x / a), i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); rang(g, N0); const u = { uOff: { value: new T.Vector3() }, uK: { value: 1 }, uC: { value: new T.Color(l.forme === 'engin' ? 0xb98a4a : 0x7f8ca3) }, uFade: { value: 0 }, uTete: { value: 0 } };
    const o = new T.LineLoop(g, new T.ShaderMaterial({ ...add, uniforms: u, vertexShader: N.traitV, fragmentShader: N.traitF })); o.frustumCulled = false; o.renderOrder = 2; o.visible = false; this.scene.add(o); this.sats.push({ l, u, o });
  }
  /** Le plan des orbites garde l'inclinaison mesurée. Son orientation sur le ciel est inconnue : on choisit la plus lisible. */
  private repere(s: Systeme): Repere {
    const c = sky(s.ra * D2, s.de * D2, s.d * AL); const e = new T.Vector3(...c).normalize().negate();
    const up = new T.Vector3(0, 1, 0).addScaledVector(e, -e.y).normalize(); const i = s.incl * D2;
    const n = up.multiplyScalar(Math.sin(i)).addScaledVector(e, Math.cos(i)).normalize();
    const u = e.clone().addScaledVector(n, -e.dot(n)).normalize(); const w = new T.Vector3().crossVectors(n, u);
    return { c, u: u.toArray() as V, w: w.toArray() as V, n: n.toArray() as V };
  }
  /** La caméra prend le plan des orbites pour horizon quand elle est dans un système. */
  private frame(l: Lieu) {
    if (this.duel) return new T.Quaternion();
    // À bord d'un satellite, le « haut » est l'opposé de l'astre dont il fait le tour ; le Soleil sert d'astre au loin.
    if (l.forme === 'engin' && !l.fuite) { const p = this.at(l); const h = l.halo ? [0, 0, 0] : this.at(LIEU[l.orbe![0]]); const y = new T.Vector3(p[0] - h[0], p[1] - h[1], p[2] - h[2]).normalize(); const x = new T.Vector3(0, 1, 0).cross(y).normalize(); if (x.lengthSq() < 0.5) x.set(1, 0, 0); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, new T.Vector3().crossVectors(x, y))); } const r = l.sys ? this.rep.get(l.sys) : undefined; const q = new T.Quaternion(); return r ? q.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...r.u), new T.Vector3(...r.n), new T.Vector3(...r.w).negate())) : q; }
  /** Angle d'une planète : zéro quand elle passe entre son étoile et nous. */
  private tourne(l: Lieu): V {
    const { c, u, w } = this.rep.get(l.sys!)!; let a: number; let r: number;
    if (l.role === 'planete') [a, r] = orbite(PLANETE[l.id], this.day);
    else if (l.sys === DUO.sys) { a = ((this.day / DUO.p) % 1) * 2 * Math.PI + (l.role === 'duo' ? Math.PI : 0); r = DUO.gap * (l.role === 'duo' ? 1 - DUO.k : DUO.k); }
    else return c;
    const [x, y] = [Math.cos(a) * r, Math.sin(a) * r]; return [c[0] + u[0] * x + w[0] * y, c[1] + u[1] * x + w[1] * y, c[2] + u[2] * x + w[2] * y];
  }
  /** Orbites et zone habitable, dessinées à la première visite. */
  private trace(s: Systeme) {
    const { u, w, n } = this.rep.get(s.id)!; const out: { o: T.LineLoop; u: Record<string, T.IUniform> }[] = [];
    const ring = (a: number, col: number, e = 0, w0 = 0) => { const [cw, sw, b] = [Math.cos(w0), Math.sin(w0), Math.sqrt(1 - e * e)];
      const p = new Float32Array(361 * 3); for (let i = 0; i <= 360; i++) { const [X, Y] = [(Math.cos(i * D2) - e) * a, Math.sin(i * D2) * a * b]; const [x, y] = [X * cw - Y * sw, X * sw + Y * cw]; p.set([u[0] * x + w[0] * y, u[1] * x + w[1] * y, u[2] * x + w[2] * y], i * 3); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); rang(g, 361); const q = { uOff: { value: new T.Vector3() }, uK: { value: 1 }, uC: { value: new T.Color(col) }, uFade: { value: 0 }, uTete: { value: -1 } };
      const o = new T.LineLoop(g, new T.ShaderMaterial({ ...add, uniforms: q, vertexShader: N.traitV, fragmentShader: N.traitF })); o.frustumCulled = false; o.renderOrder = 2; this.scene.add(o); out.push({ o, u: q });
    };
    for (const p of s.planets) ring(p.a / s.far, p.zone ? 0x7fe0b4 : 0x9fb0cc, p.e, p.w);
    if (s.id === DUO.sys) { ring((DUO.gap * DUO.k) / s.far, 0x8a6a44); ring((DUO.gap * (1 - DUO.k)) / s.far, 0x8a4a34); }
    this.tours.set(s.id, out);
    if (s.zone) {
      const m = new T.Mesh(new T.RingGeometry((s.zone[0] / s.zone[1]) * 0.99, 1.005, 128, 1), new T.ShaderMaterial({ ...add, side: T.DoubleSide, uniforms: { uIn: { value: s.zone[0] / s.zone[1] }, uFade: { value: 0 } }, vertexShader: N.anneauV, fragmentShader: N.zoneF }));
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...n)); m.frustumCulled = false; m.renderOrder = 1; this.scene.add(m); this.zones.set(s.id, m);
    }
  }
  /** Une lune montre toujours la même face à sa planète. */
  private face0(l: Lieu, p: V) { const h = hote(l) ?? 'soleil'; const c = this.at(LIEU[h]); const x = new T.Vector3(c[0] - p[0], c[1] - p[1], c[2] - p[2]).normalize(); const y = POLE[h] ? new T.Vector3(0, 1, 0).applyMatrix4(this.spin(h, false)) : new T.Vector3(0, 1, 0); const z = new T.Vector3().crossVectors(x, y).normalize(); y.crossVectors(z, x); return new T.Matrix4().makeBasis(x, y, z); }
  private nuit: { rt: T.WebGLRenderTarget; cam: T.OrthographicCamera; scene: T.Scene; m: T.Mesh<T.BufferGeometry, T.ShaderMaterial> } | null = null;
  /** L'engin vu du Soleil : ce que le Soleil ne voit pas est à l'ombre. */
  private ombre(m: T.Mesh<T.BufferGeometry, T.ShaderMaterial>, sun: T.Vector3) {
    if (!this.nuit) { const cam = new T.OrthographicCamera(-2.1, 2.1, 2.1, -2.1, 0.1, 16); const k = new T.Mesh<T.BufferGeometry, T.ShaderMaterial>(m.geometry, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: N.ombreV, fragmentShader: N.profF })); k.frustumCulled = false; const scene = new T.Scene(); scene.add(k); this.nuit = { rt: new T.WebGLRenderTarget(1400, 1400, { type: T.FloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), cam, scene, m: k }; }
    const { rt, cam, scene, m: k } = this.nuit; const u = m.material.uniforms; const s = sun.clone().applyQuaternion(m.quaternion.clone().invert()); k.geometry = m.geometry; cam.up.set(0, Math.abs(s.y) > 0.9 ? 0 : 1, Math.abs(s.y) > 0.9 ? 1 : 0); cam.position.copy(s).multiplyScalar(8); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    const old = this.r.getRenderTarget(); const c = new T.Color(); this.r.getClearColor(c); const a = this.r.getClearAlpha(); this.r.setRenderTarget(rt); this.r.setClearColor(0xffffff, 1); this.r.clear(); const manque = this.prets.rend(scene, cam); this.r.setRenderTarget(old); this.r.setClearColor(c, a);
    u.uOmbre.value = rt.texture; u.uOM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.uOk.value = manque ? 0 : 1;
  }
  /** Dans la ligne de comparaison, chacun tourne doucement sur lui-même, pôle en haut. */
  private pose0(l: Lieu) { const m = new T.Matrix4().makeRotationY(this.clock * 0.09 + (l.id.charCodeAt(0) % 7)); return new T.Matrix4().makeRotationX(l.id === 'saturne' ? 0.32 : 0.12).multiply(m); }
  private axes = new Map<string, T.Matrix4>();
  /** L'axe de chaque astre ne change pas : seule sa rotation propre est recalculée. */
  private spin(id: string, turn = true) {
    const [a, d, w0, w1] = POLE[id]; let q = this.axes.get(id);
    if (!q) { q = ECRAN.clone().multiply(new T.Matrix4().makeRotationX(-EPS)).multiply(new T.Matrix4().makeRotationZ((a + 90) * D2)).multiply(new T.Matrix4().makeRotationX((90 - d) * D2)); this.axes.set(id, q); }
    return new T.Matrix4().multiplyMatrices(q, TOUR.makeRotationZ(turn ? ((w0 + w1 * this.day) % 360) * D2 : 0)).multiply(ECRAN_1);
  }
  /* ---------- Commandes ---------- */
  /** Tourne autour du lieu. L'élan, en radians par seconde, est mesuré pendant le geste : il est le même sur tous les écrans. */
  private tire: [number, number] = [0, 0];
  drag(dx: number, dy: number, regard = -1) {
    // En orbite, la surface suit la main ; en vol libre, c'est le regard qui tourne.
    if (this.libre) { dx *= -Math.sign(regard); dy *= -Math.sign(regard); if (!this.transit && Math.abs(dx) + Math.abs(dy) > 1.5) this.aligne = false; }
    this.suit = false; this.vol = 0; const pres = this.focus.forme === 'planete' && !this.libre ? Math.min(1, (this.D / this.focus.r - 1) * (260 / this.cv.clientHeight)) : 1; const [a, b] = [(dx * 0.0052 * pres) / (pres < 1 ? Math.max(0.2, Math.cos(this.pitch)) : 1), dy * 0.0046 * pres]; this.yaw += a; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + b));
    if (this.held) { this.tire[0] += a; this.tire[1] += b; } else { this.vy = a * 60; this.vp = b * 60; }
  }
  /** Part à parcourir pour un fondu réglé à 60 images par seconde, quelle que soit la cadence réelle. */
  private e1 = 1; private lisse(a: number) { return 1 - (1 - a) ** this.e1; }
  zoom(k: number) { if (this.libre) { this.levier(this.manche.cran - Math.log10(k)); return; } const r = this.focus.r; const sol = this.focus.forme === 'planete' ? r * (0.985 + 0.0125 * Math.max(0, Math.min(1, (1.06 - this.want / r) / 0.05))) * Math.max(0, Math.min(1, (2.6 - this.want / r) / 1.2)) : 0; this.setD(sol + (this.want - sol) * k); }
  get pilote() { return !!this.libre; }
  /** Quitte l'orbite : la caméra vole librement, dans la direction du regard. */
  piloter(on: boolean) {
    this.cible = null; this.aligne = false; this.transit = null; if (!on) { if (this.libre) this.go(this.focus.id); return; }
    if (this.libre) return; if (this.fly) { this.fly.t = 1; this.D = Math.exp(this.fly.d1); this.fly = null; }
    const h = this.here(); const b = this.at(this.focus); const d = this.dir(); this.libre = { c: [h[0] - b[0] + d.x * this.D, h[1] - b[1] + d.y * this.D, h[2] - b[2] + d.z * this.D], v: [0, 0, 0] };
  }
  private dir(to = new T.Vector3()) { return to.set(Math.cos(this.pitch) * Math.cos(this.yaw), Math.sin(this.pitch), Math.cos(this.pitch) * Math.sin(this.yaw)).applyQuaternion(this.base); }
  private get dur() { return ['planete', 'monde', 'etoile', 'disque', 'trou', 'engin'].includes(this.focus.forme); }
  /** Vitesse de croisière : lente près d'une surface, immense entre les étoiles. */
  private allure() { const l = this.libre!; const k = Math.hypot(...l.c); const r = this.focus.forme === 'galaxie' ? 5e4 * AL : this.focus.r; return (this.dur ? Math.max(k - r * 0.99, r * 0.03) : Math.max(k, r * 0.3)) * 0.55 * Math.min(12, this.manche.k * 10 ** this.manche.cran); }
  /** Règle la vitesse de croisière : du centième de l'allure normale à dix fois plus. */
  levier(c: number) { this.manche.cran = Math.max(-2, Math.min(1, c)); this.etat = ''; }
  /** Astre verrouillé en vol libre. `aligne` : le regard se tourne doucement vers lui et l'y garde. */
  cible: Lieu | null = null; aligne = false; private proches: { l: Lieu; x: number; y: number }[] = [];
  /** Verrouille un astre, ou celui dont le nom est le plus près du centre de l'écran. */
  verrouille(id?: string | null) {
    if (!this.libre || this.transit) return; if (id === null) { this.cible = null; this.aligne = false; return; }
    const [x, y] = [this.cv.clientWidth / 2, this.cv.clientHeight / 2]; const l = id ? LIEU[id] : [...this.proches].filter((s) => s.l !== this.cible).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]?.l; if (l && l.forme !== 'fond') { this.cible = l; this.aligne = true; }
  }
  /** De la caméra à un lieu, en km. On soustrait d'abord les deux grandes positions : l'écart garde toute sa précision, même à des milliards d'années-lumière. */
  private ecartVers(l: Lieu): V { const [a, b, c] = [this.at(l), this.at(this.focus), this.libre!.c]; return [a[0] - b[0] - c[0], a[1] - b[1] - c[1], a[2] - b[2] - c[2]]; }
  /** Tourne doucement le regard vers une direction. Rend l'angle qui reste, en radians. */
  private pivote(p: V, dt: number, force: number) {
    const w = new T.Vector3(-p[0], -p[1], -p[2]).normalize().applyQuaternion(this.base.clone().invert()); const y = Math.atan2(w.z, w.x) - this.yaw; const a = Math.atan2(Math.sin(y), Math.cos(y)); const b = Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, w.y))))) - this.pitch; const reste = Math.hypot(a * Math.cos(this.pitch), b);
    if (!this.held) { const e = Math.min(1 - Math.exp(-dt * force), (dt * 1.7) / Math.max(1e-6, reste)); this.yaw += a * e; this.pitch += b * e; this.vy = this.vp = 0; } return reste;
  }
  /** Transit rapide : on accélère jusqu'à mi-chemin, puis on freine jusqu'à l'arrivée. Chaque moitié est comptée depuis l'astre le plus proche, pour rester exacte. */
  private transit: { de: Lieu; vers: Lieu; c0: V; u: V; fin: number; d0: number; d1: number; la: number; lb: number; T: number; t: number; lache: boolean; bord: [number, number, number, number, number] } | null = null;
  private filant = 0; private file3 = 0;
  partir() {
    const l = this.libre; const c = this.cible; if (!l || !c || this.transit) return false; const p = this.ecartVers(c); const L0 = Math.hypot(...p); const fin = Math.max(start(c), closest(c) * 1.05); if (L0 < fin * 1.25) return false;
    const u = p.map((x) => -x / L0) as V; const L = L0 - fin; const r = this.focus.r; const k = Math.hypot(...l.c); let d0 = Math.max(this.dur ? k - r * 0.98 : k, r * 0.05) * 0.4; let d1 = fin * 0.5; const V0 = (L + d0 + d1) / 2; d0 = Math.min(d0, V0 * 0.98); d1 = Math.min(d1, V0 * 0.98); const v = (L + d0 + d1) / 2; const [la, lb] = [Math.log(v / d0), Math.log(v / d1)];
    // Si l'astre que l'on quitte est sur la ligne droite, on le contourne.
    const x0 = l.c[0] * u[0] + l.c[1] * u[1] + l.c[2] * u[2]; const q = l.c.map((x, i) => x - u[i] * x0) as V; const b = Math.hypot(...q); const bord: [number, number, number, number, number] = this.dur && x0 > 0 && b < r * 1.6 ? [...(b > r * 1e-3 ? (q.map((x) => x / b) as V) : (() => { const w = new T.Vector3(...u).cross(new T.Vector3(0, 1, 0.1)).normalize(); return [w.x, w.y, w.z] as V; })()), r * 1.9 - b, x0] : [0, 0, 0, 0, 1];
    this.transit = { de: this.focus, vers: c, c0: [...l.c], u, fin, d0, d1, la, lb, T: Math.max(3.2, Math.min(8.5, 3 + 0.13 * (la + lb))), t: 0, lache: !(this.manche.x || this.manche.y || this.manche.z), bord }; l.v = [0, 0, 0]; this.aligne = true; return true;
  }
  /** Coupe le transit : on s'arrête là où l'on est, et on reprend la main. */
  annule() { if (!this.transit || !this.libre) return; this.transit = null; this.libre.v = [0, 0, 0]; }
  private file2(dt: number) {
    const s = this.transit!; const l = this.libre!; const m = this.manche; const main = !!(m.x || m.y || m.z); if (!main) s.lache = true; else if (s.lache) { this.annule(); return; }
    // On ne part qu'une fois le cap pris.
    const reste = this.pivote(this.ecartVers(s.vers), dt, 3.4); s.t = Math.min(1, s.t + (dt / s.T) * (s.t > 0.12 ? 1 : 1 - step(0.05, 0.3, Math.max(1e-4, reste)))); const e = s.t * s.t * (3 - 2 * s.t) * (s.la + s.lb);
    { const pas = Math.min(1, s.t + 1e-3); const w = (q: number) => { const z = q * q * (3 - 2 * q) * (s.la + s.lb); return z < s.la ? s.d0 * Math.exp(z) : 2 * s.d0 * Math.exp(s.la) - s.d1 * Math.exp(s.la + s.lb - z); }; this.file3 = Math.abs(w(pas) - w(s.t)) / (1e-3 * s.T); }
    if (e < s.la) { const x = s.d0 * (Math.exp(e) - 1); const y = (x / s.bord[4]) ** 2; const h = s.bord[3] * y * Math.exp(1 - Math.min(700, y)); this.focus = s.de; l.c = [0, 1, 2].map((i) => s.c0[i] - s.u[i] * x + s.bord[i] * h) as V; }
    else { const x = s.fin + s.d1 * (Math.exp(s.la + s.lb - e) - 1); if (this.focus !== s.vers) { this.focus = s.vers; if (this.hole) this.hole.made = ''; } l.c = s.u.map((q) => q * x) as V; }
    if (s.t >= 1) { this.transit = null; this.cible = null; this.aligne = false; this.onArrive(s.vers.id); }
  }
  /** Freinage assisté : la vitesse d'approche ne dépasse jamais ce qui permet de s'arrêter devant l'astre. */
  private freine(p: V, arret: number, mini: number, dt: number) {
    const v = this.libre!.v; const k = Math.hypot(...p) || 1; const n = Math.hypot(...v); const vr = (v[0] * p[0] + v[1] * p[1] + v[2] * p[2]) / k; if (vr <= 0) return; const cote = k * Math.sqrt(Math.max(0, 1 - (vr / n) ** 2)); if (cote > Math.max(arret * 1.2, k * 0.35)) return;
    const max = Math.max(k - arret, mini) * 1.8; if (vr > max) { const q = 1 - (1 - max / vr) * (1 - Math.exp(-dt * 14)); this.libre!.v = [v[0] * q, v[1] * q, v[2] * q]; }
  }
  private vole(dt: number) {
    const l = this.libre!; const but = this.transit ? 1 - Math.max(1 - step(0.02, 0.24, Math.max(1e-4, this.transit.t)), step(0.76, 0.99, this.transit.t)) : 0; this.filant += (but - this.filant) * (1 - Math.exp(-dt * 7)); if (this.filant < 0.002) this.filant = 0;
    if (this.transit) { this.file2(dt); this.recale(); return; }
    if (this.cible && this.aligne) this.pivote(this.ecartVers(this.cible), dt, 2.4);
    const d = this.dir(); const up = new T.Vector3(0, 1, 0).applyQuaternion(this.base); const w = d.clone().negate(); const x = new T.Vector3().crossVectors(w, up).normalize(); const y = new T.Vector3().crossVectors(x, w);
    const m = this.manche; const a = this.allure(); const g = w.multiplyScalar(m.z).addScaledVector(x, m.x).addScaledVector(y, m.y); if (g.lengthSq() > 1) g.normalize(); g.multiplyScalar(a);
    // On relâche : le vaisseau s'arrête vite, au lieu de glisser au-delà de ce qu'on regardait.
    const e = 1 - Math.exp(-dt * (g.lengthSq() ? 3.2 : 5.5)); l.v = [l.v[0] + (g.x - l.v[0]) * e, l.v[1] + (g.y - l.v[1]) * e, l.v[2] + (g.z - l.v[2]) * e];
    { const r = this.focus.r; this.freine([-l.c[0], -l.c[1], -l.c[2]], this.dur ? r * 1.02 : 0, r * (this.dur ? 0.02 : 0.35), dt); if (this.cible && this.cible !== this.focus) { const p = this.ecartVers(this.cible); const a = start(this.cible) * 0.9; if (Math.hypot(...p) > a * 1.02) this.freine(p, a, a * 0.03, dt); } }
    l.c = [l.c[0] + l.v[0] * dt, l.c[1] + l.v[1] * dt, l.c[2] + l.v[2] * dt];
    if (!g.lengthSq() && Math.hypot(...l.v) < a * 0.012) l.v = [0, 0, 0];
    const r = this.focus.r; let k = Math.hypot(...l.c); const min = r * (this.focus.forme === 'trou' ? 1.35 : this.focus.forme === 'engin' ? 1.2 : 1.012); if (this.dur && k < min) { l.c = l.c.map((q) => (q / k) * min) as V; k = min; }
    this.D = this.want = Math.max(k, r * 0.12);
    // Le lieu le plus proche devient la référence : on peut passer d'un monde à l'autre à la main.
    if (this.n % 10 === 0) {
      const b = this.at(this.focus); const c: V = [b[0] + l.c[0], b[1] + l.c[1], b[2] + l.c[2]]; let best = k * 0.75; let to: Lieu | null = null; const hors = Math.hypot(...c) > 3e5 * AL;
      for (const q of LIEUX) { if (q === this.focus || q.forme === 'fond' || q.forme === 'rien' || (q.mine && !this.flown.has(q.mine)) || (q.forme === 'galaxie' && !hors)) continue; const p = this.at(q); const s = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]); if (s < best && (q.forme !== 'engin' || s < start(q) * 6)) { best = s; to = q; } }
      // Un engin croisé de près ne retient pas : dès qu'on s'en éloigne, son monde redevient la référence.
      if (!to && this.focus.forme === 'engin' && this.focus.orbe && k > start(this.focus) * 9) to = LIEU[this.focus.orbe[0]] ?? null;
      if (to) { const p = this.at(to); l.c = [c[0] - p[0], c[1] - p[1], c[2] - p[2]]; this.focus = to; if (this.hole) this.hole.made = ''; this.D = this.want = Math.max(Math.hypot(...l.c), to.r * 0.12); if (this.D < start(to) * 1.6) this.onArrive(to.id); }
    }
    this.recale();
  }
  /** Origine flottante : la position reste comptée depuis l'astre de référence, le reste de la scène s'y rapporte. */
  private recale() { const l = this.libre!; this.D = this.want = Math.max(Math.hypot(...l.c), this.focus.r * 0.12); const q = this.dir(REGARD); const s = this.shift; for (let i = 0; i < 3; i++) s[i] = l.c[i] - q.getComponent(i) * this.D; }
  setD(d: number) { if (this.fly || this.libre) return; this.vol = 0; this.want = Math.max(this.bas(), Math.min(1.9e11 * AL, d)); }
  get target() { return this.want; }
  /** Angle d'arrivée : du côté éclairé, avec un peu de nuit pour le relief. */
  private view(l: Lieu, d = 0): [number, number] | null {
    if (this.duel) return [Math.PI / 2 + 0.12, 0.1];
    if (this.cap) { const [x, y, z] = this.cap; return [Math.atan2(z, x), Math.asin(Math.max(-0.999, Math.min(0.999, y)))]; }
    if (l.role === 'planete') { const p = this.at(l); const { c, u, w } = this.rep.get(l.sys!)!; const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const a = Math.atan2(q[0] * w[0] + q[1] * w[1] + q[2] * w[2], q[0] * u[0] + q[1] * u[1] + q[2] * u[2]); return [Math.PI - a + 0.75, 0.2]; }
    if (l.forme === 'engin' && !l.fuite) return [l.halo ? 1.05 : 0.95, l.halo ? (l.halo[0] < 0 ? -0.34 : 0.3) : l.orbe![0] === 'soleil' ? -0.38 : l.orbe![0] === 'terre' ? 0.42 : 1.12];
    const p = this.at(l);
    // Nébuleuses et galaxies : on arrive du côté de la Terre, là d'où la photo a été prise.
    if (l.forme === 'image') return [Math.atan2(-p[2], -p[0]) + 0.03, Math.max(-1.45, Math.min(1.45, Math.asin(-p[1] / Math.hypot(...p))))];
    // Le Groupe local : on se place pour qu'Andromède soit dans le cadre, à gauche et un peu en retrait.
    if (l.forme === 'galaxie' && d > 1e6 * AL && d < 2e7 * AL) { const q = this.at(LIEU.andromede); const g = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const k = Math.hypot(...g); const t = 0.3; let [best, yaw] = [9, 0]; for (let i = 0; i < 180; i++) { const y = (i / 180) * 2 * Math.PI; const fuite = (g[0] * Math.cos(t) * Math.cos(y) + g[1] * Math.sin(t) + g[2] * Math.cos(t) * Math.sin(y)) / k; const droite = (g[0] * Math.sin(y) - g[2] * Math.cos(y)) / k; const e = Math.abs(fuite + 0.55) + (droite > 0 ? 1 : 0); if (e < best) [best, yaw] = [e, y]; } return [yaw, t]; }
    if (l.forme === 'galaxie') { const [A, , C] = GAL; const v = [0, 1, 2].map((i) => C[i] * 0.72 - A[i] * 0.69); const k = Math.hypot(...v); return [Math.atan2(v[2], v[0]), Math.asin(v[1] / k)]; }
    // Trou noir ou étoile de la galaxie : on arrive avec la Voie lactée en arrière-plan.
    if ((l.forme === 'trou' || l.forme === 'etoile') && !l.sys && l.id !== 'soleil') { const [A, B, C] = GAL; const dot = (a: V, b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const g = [A, B, C].map((a) => dot(a, p) / AL); if (Math.abs(g[2]) < 4e3 && Math.hypot(26_700 - g[0], g[1]) < 5e4) { const h = Math.hypot(26_700 - g[0], g[1]) || 1; const [cx, cy] = [(26_700 - g[0]) / h, -g[1] / h]; const t = l.forme === 'trou' ? 0.16 : 0.12; let [best, yaw] = [-1, 0]; for (let i = 0; i < 72; i++) { const y = (i / 72) * 2 * Math.PI; const w = [-Math.cos(t) * Math.cos(y), -Math.sin(t), -Math.cos(t) * Math.sin(y)]; const s = Math.exp(-((dot(C, w) / 0.26) ** 2)) * (1.25 + dot(A, w) * cx + dot(B, w) * cy); if (s > best) [best, yaw] = [s, y]; } return [yaw, t]; } }
    if (l.forme !== 'planete' && !hote(l) && !l.fuite) return null;
    // Monde à anneaux : on arrive du côté éclairé, avec les anneaux ouverts d'une vingtaine de degrés.
    if (ANNEAUX[l.id] && POLE[l.id]) { const n = new T.Vector3(0, 1, 0).applyMatrix4(this.spin(l.id)); const yaw = Math.atan2(-p[2], -p[0]) + 0.8; const c = Math.sign(-(n.x * p[0] + n.y * p[1] + n.z * p[2])) || 1; let [best, pitch] = [9, 0.2]; for (let t = -0.9; t <= 0.9; t += 0.02) { const o = c * (n.x * Math.cos(t) * Math.cos(yaw) + n.y * Math.sin(t) + n.z * Math.cos(t) * Math.sin(yaw)); const e = Math.abs(o - 0.36) + 0.12 * Math.abs(t); if (e < best) [best, pitch] = [e, t]; } return [yaw, pitch]; }
    return [Math.atan2(-p[2], -p[0]) + 0.8, l.id === 'saturne' ? 0.42 : 0.2]; 
  }
  private face(l: Lieu) { const v = this.view(l); if (v) [this.yaw, this.pitch] = v; }
  /** Tout un système d'un coup d'œil, vu de trois quarts. */
  systeme(id: string) { const s = SYS[id]; if (!s) return; this.go(s.star, s.far * (this.cam.aspect < 1 ? 3.6 : 2.5), 1, 0.62); }
  go(id: string, d?: number, slow = 1, pitch?: number) {
    const l = LIEU[id];
    if (!l) return; if (id !== 'venus') this.radar = false;
    // Un satellite en orbite basse passe la moitié de son temps dans la nuit : on le rejoint au prochain passage au-dessus du jour.
    if (l.orbe && l.orbe[0] !== 'soleil' && 360 / l.orbe[7] < 0.4 && id !== this.focus.id) { const h = LIEU[l.orbe[0]]; const per = 360 / l.orbe[7]; const d0 = this.day; let best = -2; let when = d0; for (let i = 0; i < 24; i++) { this.day = d0 + (i / 24) * per; this.pos.clear(); const [p, c] = [this.at(l), this.at(h)]; const w = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const s = -(w[0] * c[0] + w[1] * c[1] + w[2] * c[2]) / (Math.hypot(...w) * Math.hypot(...c)); if (s > best) { best = s; when = this.day; } if (s > 0.6) break; } this.day = when; this.pos.clear(); }
    if (this.tout && !this.tient) { const a = this.here(); this.tout = false; const b = this.vise(); this.shift = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    const a = this.here();
    const b = this.duel?.get(l.id) ?? this.at(l); const cd = this.duel ? this.cadre(l) : null;
    const gap = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const [d0, d1] = [Math.log(this.D), Math.log(d ?? cd?.d ?? start(l))];
    const bump = gap > 0 ? Math.max(0, Math.log(gap * 1.25) - Math.max(d0, d1)) : 0;
    // Le déplacement se fait surtout quand on est haut : la vitesse apparente reste constante.
    const cum = [0];
    for (let i = 1; i <= 200; i++) { const t = (i - 0.5) / 200; cum.push(cum[i - 1] + Math.exp(this.log(t, d0, d1, bump) - Math.max(d0, d1) - bump)); }
    for (let i = 0; i <= 200; i++) cum[i] /= cum[200];
    const v = this.view(l, d) ?? [this.yaw, l.forme === 'galaxie' ? this.pitch : Math.max(-0.35, Math.min(l.forme === 'trou' ? 0.24 : 0.35, this.pitch))];
    const turn = Math.atan2(Math.sin(v[0] - this.yaw), Math.cos(v[0] - this.yaw));
    this.vy = this.vp = 0;
    this.fly = { qa: this.base.clone(), qb: this.frame(l), y0: this.yaw, y1: this.yaw + turn, p0: this.pitch, p1: pitch ?? v[1], a, from: this.focus, d0, d1, bump, cum, t: 0, T: slow * Math.min(9, 2.2 + (Math.abs(d1 - d0) + bump * 2) * 0.13) };
    this.focus = l; this.libre = null; this.cible = null; this.aligne = false; this.transit = null;
    if (this.hole) this.hole.made = '';
  }
  private vise(): V { const b = this.duel?.get(this.focus.id) ?? this.at(this.focus); if (!this.duel) return b; const { c } = this.cadre(this.focus); return [b[0] + c[0], b[1] + c[1], b[2]]; }
  private log(t: number, d0: number, d1: number, bump: number) { const e = t * t * (3 - 2 * t); return d0 + (d1 - d0) * e + bump * Math.sin(Math.PI * t) ** 1.2; }
  /** Où se trouve un lieu en ce moment, en km. */
  ou(id: string): V { return this.at(LIEU[id]); }
  /** Comparaison : le lieu choisi et ses voisins plus petits tiennent dans l'image. */
  private cadre(l: Lieu): { c: V; d: number } {
    const q = this.duel?.get(l.id); if (!q) return { c: [0, 0, 0], d: this.D }; const asp = this.cam.aspect; const tan = Math.tan((this.cam.fov * D2) / 2); const w = (x: Lieu) => x.r * (x.forme === 'trou' ? 1.9 : x.id === 'saturne' ? 2.3 : 1.05);
    
    // La scène se place entre le titre et les commandes du bas, quelle que soit leur hauteur.
    const H = this.cv.clientHeight || 1; const sous = Math.min(this.pied || H * 0.25, H * 0.46); const haut = Math.min(118, H * 0.16); const place = H / Math.max(H * 0.36, H - sous - haut); const bas = (sous - haut) / H;
    const d0 = Math.max((w(l) * 2.5) / (2 * tan * asp), (l.r * (l.forme === 'trou' ? 5.4 : 2.25) * place) / (2 * tan)); let d = d0; let left = q[0] - w(l); const right = q[0] + w(l);
    if (this.emboite) { const g = this.tout ? LIEU[[...this.duel!.keys()].pop()!] : l; const e = Math.max((w(g) * 2.5) / (2 * tan * asp), (g.r * (g.forme === 'trou' ? 5.4 : 2.1) * place) / (2 * tan)); return { c: [0, g.r - q[1] - tan * e * bas, 0], d: e }; }
    if (this.tout) { const k = [...this.duel!]; const g = LIEU[k[k.length - 1][0]]; const [x0, x1] = [k[0][1][0] - w(LIEU[k[0][0]]), k[k.length - 1][1][0] + w(g)]; const e = Math.max(((x1 - x0) * 1.12) / (2 * tan * asp), (g.r * (g.forme === 'trou' ? 5.4 : 2.1) * place) / (2 * tan)); return { c: [(x0 + x1) / 2 - q[0], g.r - q[1] - tan * e * bas, 0], d: e }; }
    for (const [k, p] of [...this.duel!].reverse()) { if (p[0] >= q[0]) continue; const e = p[0] - w(LIEU[k]); const n = Math.max(d0, ((right - e) * 1.16) / (2 * tan * asp)); if (n > d0 * 2.3) break; d = n; left = e; }
    return { c: [(left + right) / 2 - q[0], -tan * d * bas, 0], d };
  }
  /** Point visé, en km. */
  private here(): V { const b = this.vise(); return [b[0] + this.shift[0], b[1] + this.shift[1], b[2] + this.shift[2]]; }
  resize = () => { const w = this.cv.clientWidth || 1; const h = this.cv.clientHeight || 1; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.cam.aspect = w / h; if (this.cam.view) this.cam.setViewOffset(w, h, 0, this.leve, w, h); this.cam.fov = (this.duel ? (w < h ? 44 : 28) : w < h ? 62 : 46) * this.focale; this.cam.updateProjectionMatrix(); this.eclat?.taille(Math.round(w * this.ratio), Math.round(h * this.ratio)); { const k = Math.min(this.ratio, Math.sqrt(1.5e6 / (w * h))) * this.trouK * (this.mince ? 0.6 : 1); this.vrt?.setSize(Math.round(w * k), Math.round(h * k)); } this.hole?.rt.setSize(Math.round(w * this.ratio * this.trouK), Math.round(h * this.ratio * this.trouK)); };
  /** En veille pendant qu'une autre scène 3D est au premier plan. */
  dort = false;
  /** Bord droit des liens du haut, en pixels. */
  tete = 0;
  private focale = 1;
  /** Réglages du mode photo : largeur du champ et débord des zones très lumineuses. Un vaut le réglage normal. */
  objectif(k: number) { this.focale = k; this.resize(); }
  debord(k: number) { if (this.eclat) this.eclat.force = k; }
  /** Une image de la vue actuelle, recalculée à la largeur demandée. */
  photo(large: number): HTMLCanvasElement {
    const [r0, k0, s0] = [this.ratio, this.trouK, this.soin]; const w = this.cv.clientWidth || 1; const h = this.cv.clientHeight || 1; const max = Math.min(8192, this.r.capabilities.maxTextureSize);
    this.ratio = Math.max(r0, Math.min(large / w, max / Math.max(w, h))); this.trouK = this.soin = 1; this.resize(); this.draw();
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; c.getContext('2d')!.drawImage(this.cv, 0, 0); this.ratio = r0; this.trouK = k0; this.soin = s0; this.resize(); this.draw(); return c;
  }
  dispose() { this.dead = true; this.semeur.fin(); this.perf?.dispose(); this.sourd(); this.nappes?.dispose(); this.voie?.dispose(); this.nuages.forEach((n) => n.dispose()); this.nuit?.rt.dispose(); this.vrt?.dispose(); this.eclat?.dispose(); this.peau?.dispose(); cancelAnimationFrame(this.raf); this.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); const k = m.material as T.ShaderMaterial | undefined; if (k?.uniforms) { for (const u of Object.values(k.uniforms)) (u.value as T.Texture | null)?.isTexture && (u.value as T.Texture).dispose(); k.dispose(); } }); this.hole?.rt.dispose(); this.hole?.cube.dispose();
    for (const s of [this.hole?.scene, this.hole?.copy, this.nuit?.scene]) s?.traverse((o) => ((o as T.Mesh).material as T.Material | undefined)?.dispose());
    // Les formes partagées entre deux visites se libèrent aussi : chacune retiendrait l'ancien moteur entier. Elles se recréent seules.
    [PLAN, BOULE, ...BOULES.values()].forEach((g) => g.dispose()); oublie(); oublieVraies(); bruit3D().dispose(); this.r.dispose();
    // La carte graphique est rendue tout de suite, sans attendre le ramasse-miettes. Pas si la même toile resert aussitôt, après une panne de la carte.
    const { r } = this; window.setTimeout(() => { if (!r.domElement.isConnected) r.forceContextLoss(); }, 0);
  }
  /* ---------- Boucle ---------- */
  /** Durée moyenne d'une image, et dernières décisions du régulateur. */
  private ms = 16; private pas = 0; private monte = 0; private plafond = 0; private bouge = 0;
  /**
   * Règle la finesse pour rester fluide. En mouvement on vise 50 images par seconde ou mieux ; à l'arrêt, on affine.
   * Si une remontée fait ralentir, on n'essaie plus pendant vingt secondes.
   */
  /** Part des pas de calcul gardée par les nuages et les trous noirs, et part des étoiles de fond. */
  private soin = 1; private dense = 1; private perf: Perf | null = null;
  /**
   * Avant de toucher à la finesse de l'image, on allège ce qui se calcule pas à pas : en mouvement l'œil n'y voit rien, et à l'arrêt tout revient en une seconde.
   * Les étoiles de fond ne s'éclaircissent qu'en dernier, quand la finesse est déjà au plus bas.
   */
  private dose(now: number) {
    const lourd = this.hole01 > 0 || !!this.gazeux; const cout = this.chrono ? this.gpu : this.ms * 0.8; const vise = this.ecran < 10 ? 10.5 : 14; const bouge = now - this.bouge < 220;
    const but = !lourd ? 1 : Math.max(0.6, Math.min(1, (bouge && cout > vise * 0.55 ? 0.72 : 1) * Math.min(1, (vise * 1.1) / Math.max(1, cout)))); this.soin += (but - this.soin) * this.lisse(but < this.soin ? 0.12 : 0.035); if (Math.abs(but - this.soin) < 0.004) this.soin = but;
    const bas = this.ratio <= plancher(0.8) + 0.01 && cout > vise * 1.05; this.dense = Math.max(0.35, Math.min(1, this.dense + (bas ? -0.004 : cout < vise * 0.8 ? 0.002 : 0) * this.e1));
  }
  private regule(ms: number, now: number) {
    if (this.fly || this.held || this.libre || Math.abs(this.want / this.D - 1) > 0.01 || Math.abs(this.vy) + Math.abs(this.vp) > 0.12) this.bouge = now; const calme = now - this.bouge > 700;
    const lourd = this.hole01 > 0 || !!this.gazeux; const P = this.ecran;
    // Cadence : un multiple du rythme de l'écran, pour des images espacées régulièrement. Au plus 120 par seconde en mouvement, 60 au repos.
    const cout = this.chrono ? Math.max(this.gpu, this.cpu) : 0; const but = Math.max(calme && Math.abs(this.speed) < 4000 ? 13 : 6, cout * 1.08); this.rythme = P * Math.max(1, Math.ceil(but / P - 0.15));
    if (this.chrono) {
      if (this.lus < 6) return; const vise = calme ? (P < 10 ? 15.5 : 14.5) : P < 10 ? 10.5 : 13.5;
      if (this.gpu > vise * 1.12) {
        const k = Math.max(0.72, Math.min(0.94, Math.sqrt(vise / this.gpu)));
        if (lourd && this.trouK > 0.5) this.trouK = Math.max(0.5, this.trouK * k); else if (this.ratio > plancher(0.8)) this.ratio = Math.max(plancher(0.8), this.ratio * k); else if (lourd && this.trouK > 0.36) this.trouK = Math.max(0.36, this.trouK * k); else return;
        this.lus = 0; this.gpu *= k * k; this.resize();
      } else if (this.gpu < vise * 0.72 && this.lus > 12 && (this.ratio < this.fin || this.trouK < 1)) {
        const k = Math.min(1.25, Math.sqrt((vise * 0.95) / Math.max(1, this.gpu)));
        if (this.ratio < this.fin) this.ratio = Math.min(this.fin, this.ratio * k); else this.trouK = Math.min(1, this.trouK * k);
        this.lus = 0; this.gpu *= k * k; this.resize();
      }
      return;
    }
    if (ms > 160 || ms < 1) return; this.ms += (Math.min(ms, 60) - this.ms) * 0.08; if (++this.pas < 24) return;
    if (this.ms > (calme ? 27 : 20.5)) {
      if (now - this.monte < 2500) this.plafond = now + 20_000;
      if (lourd && this.trouK > 0.5) this.trouK *= 0.84; else if (this.ratio > plancher(0.8)) this.ratio = Math.max(plancher(0.8), this.ratio * 0.88); else if (lourd && this.trouK > 0.36) this.trouK *= 0.84; else return;
      this.pas = 0; this.ms = 17; this.resize();
    } else if (this.ms < 18.2 && this.pas > 80 && now > this.plafond && (this.ratio < this.fin || this.trouK < 1)) {
      if (this.ratio < this.fin) this.ratio = Math.min(this.fin, this.ratio / 0.88); else this.trouK = Math.min(1, this.trouK / 0.84);
      this.pas = 0; this.monte = now; this.resize();
    }
  }
  /** Rythme de l'écran, en ms : le bas de la fourchette des derniers écarts entre deux images. */
  private ecran = 16.7; private ecarts: number[] = []; private vu0 = 0; private rythme = 0;
  /** Temps réel de calcul, mesuré par la carte graphique elle-même quand le navigateur le permet. */
  private chrono: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null; private sonde: WebGLQuery | null = null; private gpu = 4; private cpu = 2; private lus = 0;
  private releve() {
    const g = this.r.getContext() as WebGL2RenderingContext; const q = this.sonde; if (!q || !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE)) return;
    const t = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; g.deleteQuery(q); this.sonde = null; if (g.getParameter(this.chrono!.GPU_DISJOINT_EXT) || t <= 0) return;
    this.gpu += (Math.min(60, t) - this.gpu) * 0.22; this.lus++;
  }
  private loop = (now: number) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden || this.dort) { this.last = this.vu0 = now; return; }
    { const e = now - this.vu0; this.vu0 = now; if (e > 2 && e < 40 && this.ecarts.push(e) >= 60) { const p = this.ecarts.sort((a, b) => a - b)[12]; this.ecarts = []; this.ecran += (p - this.ecran) * (p < this.ecran ? 1 : 0.25); } }
    if (now - this.last < this.rythme - this.ecran * 0.5) return;
    const dt = Math.max(0, Math.min(0.06, (now - this.last) / 1000)); this.e1 = dt * 60; const debut = performance.now(); if (this.sonde) this.releve();
    this.regule(now - this.last, now); this.dose(now); this.pose1(); if (this.bruts.length) this.sculpte(this.bruts.some((o) => o.l === this.focus) ? 6 : 2); if (this.voie?.avance(3)) { this.voie.points!.visible = false; this.scene.add(this.voie.points!); }
    this.last = now;
    this.clock += dt;
    this.day += (dt * this.speed) / 86_400; if (this.fenetre && (this.fly ? this.day > this.fenetre[0] + (this.fenetre[1] - this.fenetre[0]) * 0.12 : this.day > this.fenetre[1])) this.day = this.fenetre[0];
    if (this.glisse < 1) this.glisse = Math.min(1, this.glisse + dt / 1.1);
    this.avancePos();
    // Près d'une planète, la caméra tourne avec elle : son étoile reste en place dans le ciel.
    if (this.focus.role === 'planete' && !this.libre && !this.duel) { const pl = PLANETE[this.focus.id]; const pas = (dt * this.speed) / 86_400; let a = (pas / pl.p) * 2 * Math.PI; if (pl.e) { a = orbite(pl, this.day)[0] - orbite(pl, this.day - pas)[0]; a = Math.atan2(Math.sin(a), Math.cos(a)); } if (this.fly) this.fly.y1 -= a; else this.yaw -= a; }
    if (this.focus.forme === 'engin' && !this.libre && !this.duel) { const q = this.frame(this.focus); if (this.fly) this.fly.qb = q; else this.base.copy(q); }
    if (this.libre) this.vole(dt);
    else if (this.fly) {
      const f = this.fly; f.t = Math.min(1, f.t + dt / f.T);
      this.D = Math.exp(this.log(f.t, f.d0, f.d1, f.bump));
      const i = f.t * 200; const k = Math.floor(i); const s = f.t >= 1 ? 1 : f.cum[k] + (f.cum[Math.min(200, k + 1)] - f.cum[k]) * (i - k);
      const b = this.vise(); this.shift = s >= 1 ? [0, 0, 0] : [(f.a[0] - b[0]) * (1 - s), (f.a[1] - b[1]) * (1 - s), (f.a[2] - b[2]) * (1 - s)];
      this.want = this.D; this.base.slerpQuaternions(f.qa, f.qb, f.t * f.t * (3 - 2 * f.t));
      if (!this.held) { const e = f.t * f.t * (3 - 2 * f.t); this.yaw = f.y0 + (f.y1 - f.y0) * e; this.pitch = f.p0 + (f.p1 - f.p0) * e; }
      if (f.t >= 1) { this.fly = null; this.shift = [0, 0, 0]; this.onArrive(this.focus.id); }
    } else {
      // Hors des zones photographiées de très près, on reprend doucement de la hauteur.
      const r = this.focus.r; if (!this.libre && !this.duel && this.focus.forme === 'planete' && this.want < r * 1.05) { const b = this.bas(); if (this.want < b) this.want = r + (this.want - r) * Math.pow((b - r) / Math.max(1e-6 * r, this.want - r), Math.min(1, dt * 1.6)); }
      this.D *= Math.exp(Math.log(this.want / this.D) * Math.min(1, dt * 7));
    }
    if (this.held && dt > 0) { const e = 1 - Math.exp(-dt * 26); this.vy += (this.tire[0] / dt - this.vy) * e; this.vp += (this.tire[1] / dt - this.vp) * e; this.tire = [0, 0]; }
    if (!this.held && !this.fly) { this.yaw += this.vy * dt; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + this.vp * dt)); const k = Math.exp(-dt * 5); this.vy *= k; this.vp *= k; if (!this.libre && !this.duel && !this.suit) this.yaw += dt * 0.006 * (this.focus.forme === 'planete' ? Math.min(1, (this.D / this.focus.r - 1) / 1.6) : 1); }
    if (this.site && this.site.monde !== this.focus.id) this.viser(null);
    if (this.suit && this.site && !this.libre && !this.duel && !this.fly) {
      const o = this.objs.get(this.focus.id); if (o) {
        const w = new T.Vector3(...this.site.v).applyQuaternion(o.mesh.quaternion).applyQuaternion(this.base.clone().invert()); const e = Math.min(1, dt * 3.4); const bas = Math.min(1, (this.D / this.focus.r - 1) / 1.5); const k = step(0.12, 0.6, bas); /* De près, le lieu se place au-dessus et à droite de sa fiche. */ const cote = this.cam.aspect > 1 ? 0.1 : 0; const y = Math.atan2(w.z, w.x) + (cote + (0.12 - cote) * k) * bas; const p = Math.max(-1.45, Math.min(1.45, Math.asin(Math.max(-1, Math.min(1, w.y))) + (-0.17 + ((w.y > 0.75 ? -0.2 : 0.16) + 0.17) * k) * bas));
        let a = (y - this.yaw) % (2 * Math.PI); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; this.yaw += a * e; this.pitch += (p - this.pitch) * e;
        if (this.vol) { const ecart = Math.hypot(a * Math.cos(this.pitch), p - this.pitch); this.want = Math.max(this.vol, this.focus.r * (1 + ecart * 1.1)); if (ecart < 0.012) { this.want = this.vol; this.vol = 0; } }
      }
    }
    const g = this.r.getContext() as WebGL2RenderingContext; const pese = this.chrono && !this.sonde && this.n % 3 === 0; if (pese) { this.sonde = g.createQuery(); if (this.sonde) g.beginQuery(this.chrono!.TIME_ELAPSED_EXT, this.sonde); }
    this.perf?.debut(); this.draw(); this.perf?.fin(now);
    if (pese && this.sonde) g.endQuery(this.chrono!.TIME_ELAPSED_EXT);
    this.cpu += (Math.min(40, performance.now() - debut) - this.cpu) * 0.1;
    if (this.prochain && this.n % 30 === 0) this.prepare();
    this.n++; if (this.focus.forme !== 'planete') this.cache = ''; const etat = `${this.focus.id}${!!this.fly}${!!this.libre}${this.cache}${this.cible?.id ?? ''}${this.aligne}${this.noir}${this.transit ? Math.round(this.transit.t * 50) : ''}`;
    // L'interface n'est prévenue que si quelque chose a changé à l'écran, et pas plus de huit fois par seconde.
    if (now - this.dit > 125 || etat !== this.etat) { this.dit = now; const e = this.at(LIEU.terre); const h = this.here(); const s: Etat = { focus: this.focus.id, D: this.D, day: this.day, earth: Math.hypot(h[0] - e[0], h[1] - e[1], h[2] - e[2]), wide: (this.focus.forme === 'planete' ? this.D - this.focus.r * Math.max(0, Math.min(1, (2.5 - this.D / this.focus.r) / 1.2)) : this.D) * 2 * Math.tan((this.cam.fov * D2) / 2) * this.cam.aspect, flying: !!this.fly, pilote: !!this.libre, cache: this.cache, v: this.transit ? this.file3 : this.libre ? Math.hypot(...this.libre.v) : 0, croisiere: this.libre ? this.allure() : 0, cible: this.cible?.id ?? '', ecart: this.cible && this.libre ? Math.hypot(...this.ecartVers(this.cible)) : 0, aligne: this.aligne, transit: this.transit ? this.transit.t : -1, pret: !this.noir }; const v = this.envoye; const pres = (a: number, b: number) => Math.abs(a - b) <= Math.abs(b) * 4e-4;
      if (etat !== this.etat || !v || !pres(s.D, v.D) || !pres(s.wide, v.wide) || !pres(s.earth, v.earth) || !pres(s.v, v.v) || !pres(s.croisiere, v.croisiere) || !pres(s.ecart, v.ecart) || Math.floor(s.day * (this.fenetre ? 720 : 24)) !== Math.floor(v.day * (this.fenetre ? 720 : 24))) { this.etat = etat; this.envoye = s; this.onState(s); } }
  };
  private dit = 0; private etat = ''; private envoye: Etat | null = null;
  held = false;
  private layer(p: T.Points<T.BufferGeometry, T.ShaderMaterial>, f: V, unit: number, dir: T.Vector3, fade: number, h = this.cv.clientHeight / 0.85) {
    const u = p.material.uniforms; p.visible = fade > 0.004; if (!p.visible) return;
    u.uOff.value.set(-f[0] / unit, -f[1] / unit, -f[2] / unit); u.uK.value = unit / this.D; u.uCam.value.copy(dir).multiplyScalar(this.D / unit); u.uPx.value = this.ratio; u.uFade.value = fade; u.uH.value = h;
  }
  private draw() {
    const { D, cam } = this;
    const f = this.here();
    const dir = this.dir();
    cam.up.set(0, 1, 0).applyQuaternion(this.base); cam.position.copy(dir); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    // Au ras d'un sol, le plan de coupe doit rester devant lui.
    { const pres = this.focus.forme === 'planete' ? Math.max(5e-4, Math.min(0.01, (1 - this.focus.r / D) * 0.45)) : 0.01; if (Math.abs(cam.near - pres) > pres * 0.02) { cam.near = pres; cam.updateProjectionMatrix(); } }
    const H = this.cv.clientHeight; const Wd = this.cv.clientWidth;
    // Sur téléphone, on remonte l'image des autres systèmes au-dessus de leur description.
    const duel = this.duel; if (duel) { for (const s of [this.stars, ...this.suites, this.fonds, this.lointain, this.profond, this.noyau, ...this.milky, this.gal, this.trame, this.carte, this.cmb]) if (s) s.visible = false; if (this.ciel) { this.ciel.visible = true; this.ciel.material.uniforms.uFade.value = 0.42; } for (const { o } of this.lines) o.visible = false; for (const { o } of this.sats) o.visible = false; this.tours.forEach((t) => t.forEach(({ o }) => (o.visible = false))); this.zones.forEach((z) => (z.visible = false)); }
    const haut = !duel && this.cv.clientWidth < 640 ? Math.max(0, Math.min(H * 0.2, (this.pied - 90) * 0.42)) : 0;
    if (Math.abs(haut - this.leve) > 0.4) { this.leve += (haut - this.leve) * this.lisse(0.1); cam.setViewOffset(this.cv.clientWidth, this.cv.clientHeight, 0, this.leve, this.cv.clientWidth, this.cv.clientHeight); }
    const tan = Math.tan((cam.fov * D2) / 2);
    const out = Math.hypot(...f) / AL; const d = D / AL;
    if (!duel) {
    { const k = (1 - step(3e4, 3e5, d)) * (1 - step(3e4, 3e5, out)); const pose = Math.min(4.5, 1.5 * Math.log10(1 + d / 8)); if (this.stars) this.layer(this.stars, f, AL, dir, k, pose);
      // Le reste du catalogue s'arrête à une magnitude vue de la Terre : de loin, il ferait une boule autour du Soleil. Il s'efface avant.
      const l = (1 - step(1200, 7000, Math.max(1, d))) * (1 - step(1500, 7000, Math.max(1, out))); for (const s of this.suites) this.layer(s, f, AL, dir, k * l, pose * 0.6); }
    { const l = this.focus; const on = l.forme === 'trou' && l.r > 3e5 && l.id !== 'sgra' && !this.fly; if (on && !this.noyau) this.noyau = this.coeur(); if (this.noyau) { const k = on ? 1 - step(1.2e4, 5e4, d) : 0; this.noyau.visible = k > 0.01; const p = this.at(l); const u = this.noyau.material.uniforms; u.uOff.value.set((p[0] - f[0]) / AL, (p[1] - f[1]) / AL, (p[2] - f[2]) / AL); u.uK.value = AL / D; u.uPx.value = this.ratio; u.uFade.value += (k - u.uFade.value) * this.lisse(0.08); } }
    if (this.lointain) { const k = (1 - step(300, 6e3, Math.max(1, d))) * step(700, 3500, Math.max(1, out)) * (1 - step(2.5e5, 8e5, Math.max(1, out))); const q = this.lointain; q.visible = k > 0.01; q.material.uniforms.uFade.value = k; q.material.uniforms.uPx.value = this.ratio; }
    if (this.profond) { const k = step(2.5e5, 9e5, Math.max(1, Math.max(out, d))) * step(2e3, 2e4, Math.max(1, d)) * (1 - step(3e8, 3e9, Math.max(1, d))); const q = this.profond; q.visible = k > 0.01; q.material.uniforms.uFade.value = k; q.material.uniforms.uPx.value = this.ratio; }
    const inside = Math.max(d, 1);
    // Près du Soleil, la vraie photo du ciel ; dehors, la carte en relief.
    // Dans le disque de la galaxie, la photo tourne pour que sa partie brillante reste du côté du vrai centre.
    let near = 0; this.dedans = 0;
    if (this.ciel) {
      const [A, B, C] = GAL; const g = [A, B, C].map((a) => (a[0] * (f[0] + dir.x * D) + a[1] * (f[1] + dir.y * D) + a[2] * (f[2] + dir.z * D)) / AL); const vx = 26_700 - g[0]; const vy = -g[1];
      near = (1 - step(900, 9e3, d)) * (1 - step(1500, 7e3, Math.max(1, Math.abs(g[2])))) * (1 - step(4e4, 6e4, Math.max(1, Math.hypot(vx, vy))));
      this.dedans = near; const a = Math.atan2(vy, vx); const [c, s] = [Math.cos(a), Math.sin(a)]; const u = this.ciel.material.uniforms; if (near > 0.01) { u.uA.value.set(c * A[0] + s * B[0], c * A[1] + s * B[1], c * A[2] + s * B[2]); u.uB.value.set(c * B[0] - s * A[0], c * B[1] - s * A[1], c * B[2] - s * A[2]); }
    }
    if (this.ciel) { this.ciel.visible = near > 0.01; this.ciel.material.uniforms.uFade.value = near * 0.72; }
    if (this.fonds) { const q = this.fonds; q.visible = near > 0.01; q.material.uniforms.uFade.value = near; q.material.uniforms.uPx.value = this.ratio; q.geometry.setDrawRange(0, Math.round((q.geometry.attributes.aD as T.BufferAttribute).count * this.dense)); }
    const away = (1 - step(4e6, 6e7, Math.max(d, out * 0.4))) * step(4e3, 5e4, inside);
    if (this.carte) { const u = this.carte.material.uniforms; this.carte.visible = away > 0.01; u.uOff.value.set(-f[0] / AL, -f[1] / AL, -f[2] / AL); u.uK.value = AL / D; u.uFade.value = away * (1 - (this.voie?.vu ?? 0)); }
    this.milky.forEach((m, i) => this.layer(m, f, AL, dir, (1 - near) * (0.42 + 0.58 * step(2e3, 4e4, inside)) * (1 - step(4e6, 6e7, Math.max(d, out * 0.4))) * (i ? 1 : 0.9) * (1 - (this.voie?.vu ?? 0))));
    this.voieK = (1 - near) * step(1500, 6e3, inside) * (1 - step(4e6, 3e7, Math.max(d, out * 0.4)));
    if (this.gal) this.layer(this.gal, f, 1e6 * AL, dir, Math.max(step(2e5, 6e6, d), out > 1e6 ? 0.28 : 0) * (1 - 0.9 * step(3e9, 5e10, d)));
    if (this.trame) this.layer(this.trame, f, 1e6 * AL, dir, step(6e7, 6e8, d) * (1 - step(6e9, 4e10, d)));
    this.loin ??= this.lointaines(); this.layer(this.loin.voile, f, 1e6 * AL, dir, brumeK(Math.max(d, 1)));
    for (const { b, u } of this.lines) { const au = AU_KM; u.uOff.value.set(-f[0] / au, -f[1] / au, -f[2] / au); u.uK.value = au / D; u.uFade.value = 0.95 * step(4e6, 6e7, D) * (1 - step(6e10, 9e11, D)) * (b === 'ceres' || b === 'pluton' ? 0.45 : 1); }
    for (const { o, u, b } of this.lines) { o.visible = u.uFade.value > 0.01 && out < 0.05; if (o.visible) { const p = this.at(LIEU[b]); u.uTete.value = tete(o, p[0] / AU_KM, p[1] / AU_KM, p[2] / AU_KM); } }
    const chez = hote(this.focus) ?? this.focus.id;
    for (const { l, u, o } of this.sats) {
      const h = hote(l)!; const a = l.orbe?.[1] ?? l.moon![1]; const k = h === 'soleil' ? (out < 0.05 ? step(4e6, 6e7, D) * (1 - step(Math.max(6e9, a * 5), Math.max(4e10, a * 30), D)) * (l.forme === 'engin' ? 1 : l === this.focus ? 1.3 : 0.55) : 0) : h === chez ? step(a * 0.12, a * 0.7, D) * (1 - step(a * 14, a * 70, D)) : 0;
      o.visible = k > 0.01; if (!o.visible) continue; const p = this.at(LIEU[h]); u.uOff.value.set((p[0] - f[0]) / a, (p[1] - f[1]) / a, (p[2] - f[2]) / a); u.uK.value = a / D; u.uFade.value = k * (l === this.focus ? 1 : 0.75); { const q = this.at(l); u.uTete.value = tete(o, (q[0] - p[0]) / a, (q[1] - p[1]) / a, (q[2] - p[2]) / a); }
    }
    if (this.cmb) { const k = step(1.2e10, 6e10, d); this.cmb.visible = k > 0.01 && !!this.cmb.material.uniforms.uMap.value; const R = (4.65e10 * AL) / D; this.cmb.scale.setScalar(R); this.cmb.position.set(-f[0] / D, -f[1] / D, -f[2] / D); this.cmb.material.uniforms.uFade.value = k * 0.62; }
    // Orbites du système où l'on se trouve.
    const ici = this.focus.sys; if (ici && !this.tours.has(ici)) this.trace(SYS[ici]);
    for (const [id, list] of this.tours) {
      const s = SYS[id]; const c = this.rep.get(id)!.c; const k = id === ici ? step(s.planets[0].a * 0.12, s.planets[0].a * 0.9, D) * (1 - step(s.far * 40, s.far * 400, D)) : 0;
      for (const [i, { o, u }] of list.entries()) { const pl = s.planets[i]; if (k > 0.01 && pl) { const q = this.at(LIEU[pl.id]); u.uTete.value = tete(o, (q[0] - c[0]) / s.far, (q[1] - c[1]) / s.far, (q[2] - c[2]) / s.far); } o.visible = k > 0.01; u.uOff.value.set((c[0] - f[0]) / s.far, (c[1] - f[1]) / s.far, (c[2] - f[2]) / s.far); u.uK.value = s.far / D; u.uFade.value = k * 0.85; }
      const z = this.zones.get(id); if (z) { z.visible = k > 0.01 && s.zone![0] < s.far * 6; z.position.set((c[0] - f[0]) / D, (c[1] - f[1]) / D, (c[2] - f[2]) / D); z.scale.setScalar(s.zone![1] / D); z.material.uniforms.uFade.value = k; }
    }
    }
    // Mondes, étoiles et images.
    const v = new T.Vector3(); const sun = duel ? ([-7e28, 6e28, 9e28] as V) : this.at(LIEU.soleil); const here = duel ? undefined : this.focus.sys;
    const dp = this.dots.geometry.attributes.position as T.BufferAttribute; const dc = this.dots.geometry.attributes.aC as T.BufferAttribute;
    this.gazeux = null; if (this.focus.forme !== 'planete' && this.focus.forme !== 'engin') this.nappes?.quitte();
    // Les étoiles d'un volume ne se montrent que si on s'en occupe pendant cette image.
    for (const n of this.nuages.values()) if (n.points) n.points.visible = false;
    const spots: { l: Lieu; x: number; y: number; px: number; w: number; far: number }[] = [];
    let q0 = false; const ici0 = this.vise(); const sh = this.shift;
    LIEUX.forEach((l, i) => {
      if ((l.mine && !this.flown.has(l.mine)) || (duel && !duel.has(l.id))) return dc.setXYZ(i, 0, 0, 0);
      // Les deux grandes positions se retranchent avant tout le reste : pas de tremblement, même très loin de la Terre.
      const p = this.at(l); const rx = p[0] - ici0[0] - sh[0]; const ry = p[1] - ici0[1] - sh[1]; const rz = p[2] - ici0[2] - sh[2]; const rel = Math.sqrt(rx * rx + ry * ry + rz * rz);
      v.set(rx / D, ry / D, rz / D);
      const away = v.distanceTo(cam.position); const px = ((l.r / D / away / tan) * H) / 2; this.froid[i] = px < 0.4 && rel > D * 6 && l !== this.focus ? 1 : 0;
      const o = this.objs.get(l.id);
      dc.setXYZ(i, 0, 0, 0);
      if (o) {
        const solid = l.forme !== 'image';
        const show = px > (solid ? 0.9 : 2.5);
        if (px > 6 || (l === this.focus && (!this.fly || this.fly.t > 0.35))) { this.ask(o); o.vu = performance.now(); }
        if ((l === this.focus || (this.focus.forme === 'engin' && this.focus.orbe?.[0] === l.id)) && !this.fly && (l.forme === 'image' || l.forme === 'disque' || l.forme === 'planete')) this.affine(o, px);
        if (l.forme === 'engin' && !o.vraie && (l === this.focus || px > 24)) this.detaille(o);
        const ready = !o.brut && (l.forme === 'planete' || l.forme === 'monde' || l.forme === 'engin' || l.forme === 'etoile' || !!o.mesh.material.uniforms.uMap.value);
        o.mesh.visible = show && ready;
        const order = duel && this.emboite ? 400 + this.rang.get(l.id)! * 4 : 10 + Math.max(0, 1000 - Math.log(away + 1e-9) * 20);
        if (o.halo) { const hs = Math.max((l.r / D) * 7, (away * tan * (l.id === 'soleil' ? 34 : 22) * 2) / H); o.halo.visible = duel ? px > 2 : l.id === 'soleil' ? out < 0.4 && d < 0.05 : px > 0.7 || l === this.focus || (!!here && l.sys === here && D < SYS[here].far * 300); o.halo.position.copy(v); o.halo.material.uniforms.uS.value = hs; { const hu = o.halo.material.uniforms, e = this.cam.matrixWorld.elements; hu.uE.value = Math.min(0.9, l.r / D / hs); hu.uCour.value = l.t && !brune(l) && l.r > 2e4 && !duel ? Math.min(1, Math.max(0, (px - 14) / 40)) : 0; hu.uT.value = this.clock; hu.uX.value.set(e[0], e[1], e[2]); hu.uY.value.set(e[4], e[5], e[6]); } o.halo.renderOrder = order - 1; }
        // Des anneaux mille fois plus larges que leur planète se voient bien avant elle.
        if (l.id === 'anneaux' && o.ring) { const k = px * 840; o.ring.visible = k > 1.5; if (o.ring.visible) { const R = this.rep.get(l.sys!)!; const c = R.c; const x = new T.Vector3(...R.u); const y = new T.Vector3(...R.n).applyAxisAngle(x, 0.42); const z = new T.Vector3().crossVectors(x, y); o.ring.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)); o.ring.position.copy(v); o.ring.scale.setScalar(l.r / D); o.ring.renderOrder = order + 0.5; const w = o.ring.material.uniforms; w.uPole.value.copy(y); w.uSun.value.set(c[0] - p[0], c[1] - p[1], c[2] - p[2]).normalize(); w.uC.value.copy(v); w.uR.value = l.r / D; } }
        if (o.mesh.visible) {
          const u = o.mesh.material.uniforms; const s = l.r / D;
          o.mesh.position.copy(v); o.mesh.renderOrder = order;
          if (l.forme === 'planete') {
            u.uSun.value.set(sun[0] - p[0], sun[1] - p[1], sun[2] - p[2]).normalize(); if (l === this.focus && !duel) { const sv = u.uSun.value as T.Vector3; const nuit = this.site && new T.Vector3(...this.site.v).applyQuaternion(o.mesh.quaternion).dot(sv) < 0.32; this.lampe += ((nuit ? 1 : 0) - this.lampe) * this.lisse(0.06); if (this.lampe > 0.01) { const c = new T.Vector3(...this.dir().toArray()).applyAxisAngle(new T.Vector3(0, 1, 0), 0.75); sv.lerp(c, this.lampe).normalize(); } } u.uT.value = this.clock; u.uC.value.copy(v); u.uR.value = s;
            this.ombrage(l, u, p, sun, f);
            if (l.id === 'venus') this.perce(o);
            // Au-dessus d'un lieu de la Terre, les nuages s'écartent.
            if (l.id === 'terre') { const but = this.site?.monde === 'terre' && !duel ? 0.12 : 1; u.uNu.value += (but - u.uNu.value) * this.lisse(0.05); }
            const m = duel ? this.pose0(l) : POLE[l.id] ? this.spin(l.id) : this.face0(l, p); o.mesh.quaternion.setFromRotationMatrix(m); o.mesh.scale.setScalar(s); u.uPole.value.set(0, 1, 0).applyMatrix4(m);
            if (!duel && !q0 && (l === this.focus || (this.focus.forme === 'engin' && this.focus.orbe?.[0] === l.id))) { q0 = true; if (px > 200 && (l.id !== 'venus' || this.enRadar) && !(this.fly && this.fly.t < 0.93)) { const i = o.mesh.quaternion.clone().invert(); (this.nappes ??= new Nappes(this.r, this.mince)).suit(l.id, u, cam.position.clone().sub(v).divideScalar(s).applyQuaternion(i), cam.getWorldDirection(new T.Vector3()).applyQuaternion(i), tan, cam.aspect, H * this.ratio, 1 / u.uTex.value, performance.now(), !this.vol); this.nappes.avance(this.e1 / 60, performance.now()); } else this.nappes?.quitte(); }
            if (o.air) { o.air.visible = px > 8; o.air.position.copy(v); o.air.quaternion.copy(o.mesh.quaternion); o.air.scale.setScalar(s * HAUT[l.id] * 1.002); o.air.renderOrder = order - 0.5; }
            if (o.ring) { o.ring.visible = true; o.ring.position.copy(v); o.ring.scale.setScalar(s); o.ring.quaternion.copy(o.mesh.quaternion).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2)); o.ring.renderOrder = order + 0.5; }
          } else if (l.forme === 'engin') {
            const S0 = (duel ? u.uSun.value.set(sun[0], sun[1], sun[2]) : u.uSun.value.set(-p[0], -p[1], -p[2])).normalize() as T.Vector3; o.mesh.scale.setScalar(s);
            if (duel) { o.mesh.quaternion.setFromRotationMatrix(this.pose0(l)); u.uLit.value = 1; u.uGlow.value.set(0.05, 0.05, 0.05); }
            else if (l.fuite) o.mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), S0);
            else {
              o.mesh.quaternion.copy(this.frame(l)); const h = l.halo ? 'soleil' : l.orbe![0]; const c = this.at(LIEU[h]); const w = new T.Vector3(c[0] - p[0], c[1] - p[1], c[2] - p[2]); const k = w.length(); w.divideScalar(k); u.uDown.value.copy(w);
              if (h !== 'soleil') { const R = LIEU[h].r; const al = w.dot(S0); const lit = al > 0 && k * Math.sqrt(Math.max(0, 1 - al * al)) < R ? 0 : 1; u.uLit.value += (lit - u.uLit.value) * this.lisse(0.08); const t = new T.Color(TINT[h] ?? 0x8a8885); const g = Math.max(0, -al) * Math.min(1, (R / k) ** 2 * 1.6) * 0.75; u.uGlow.value.set(t.r + 0.12, t.g + 0.12, t.b + 0.12).multiplyScalar(g + 0.02); }
            }
            u.uMo.value.makeRotationFromQuaternion(o.mesh.quaternion); if (l === this.focus && px > 40) this.ombre(o.mesh, u.uSun.value as T.Vector3); else u.uOk.value = 0;
          } else if (l.forme === 'monde') {
            const R = this.rep.get(l.sys!)!; const h = duel ? sun : l.sys === DUO.sys ? this.at(LIEU['e-tatooine']) : R.c;
            const x = new T.Vector3(h[0] - p[0], h[1] - p[1], h[2] - p[2]).normalize(); const y = new T.Vector3(...R.n); const z = new T.Vector3().crossVectors(x, y).normalize(); y.crossVectors(z, x);
            o.mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); u.uSun.value.copy(x); u.uT.value = this.clock;
            // La marée étire les géantes les plus proches de leur étoile.
            if (l.id === 'glouton') o.mesh.scale.set(s * 1.32, s * 0.94, s * 0.94); else o.mesh.scale.setScalar(s);
            if (l.sys === DUO.sys && !duel) { const b = this.at(LIEU[DUO.id]); u.uS2.value.set(b[0] - p[0], b[1] - p[1], b[2] - p[2]).normalize(); u.uW2.value = DUO.w * 3; }
            if (o.air) { o.air.visible = px > 8; o.air.position.copy(v); o.air.quaternion.copy(o.mesh.quaternion); { const w = o.air.material.uniforms; w.uC.value.copy(v); w.uR.value = s; o.air.scale.copy(o.mesh.scale).multiplyScalar((w.uTop.value as number) * 1.002); } o.air.renderOrder = order - 0.5; }
          } else if (l.forme === 'etoile') { u.uT.value = this.clock; o.mesh.scale.set(s, s / (TOUPIE[l.id] ?? 1), s);
            if (o.phare) { const g = o.phare.g; if (!g.parent) this.scene.add(g); g.visible = px > 1.5; g.position.copy(v); g.scale.setScalar(s); const w = this.clock * 1.9; g.quaternion.setFromAxisAngle(new T.Vector3(0.18, 0.98, 0.05).normalize(), w).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0.72)); o.phare.u.uFade.value = Math.min(1, (px - 1.5) / 12); } }
          else { u.uS.value = s * (l.forme === 'image' ? 1.15 * 1.7 * loupe(l) : 1); if (l.forme === 'image' && duel) u.uVue.value.set(0, 0); else if (l.forme === 'image') { const n = new T.Vector3(sun[0] - p[0], sun[1] - p[1], sun[2] - p[2]).normalize(); const E = cam.matrixWorld.elements; u.uT.value = this.clock; u.uVue.value.set(-(n.x * E[0] + n.y * E[1] + n.z * E[2]) + Math.sin(this.clock * 0.21) * 0.05, -(n.x * E[4] + n.y * E[5] + n.z * E[6]) + Math.cos(this.clock * 0.17) * 0.035); }
          if (l.vol?.sorte === 'champ') u.uRond.value = duel ? 0 : l === this.focus ? 1 - step(60, 300, Math.max(1, px)) : 1;
          if (l.forme === 'image' && duel) u.uFade.value = Math.min(1, (px - 2.5) / 14); else if (l.nue) u.uFade.value = 0; else if (l.forme === 'image') u.uFade.value = (1 - this.brume(l, o, p, f, px, tan)) * Math.min(1, (px - 2.5) / 14) * 1.05 * (l === this.focus ? 1 : (this.focus.forme === 'image' && Math.hypot(p[0] - f[0], p[1] - f[1], p[2] - f[2]) < (l.r + this.focus.r) * 0.75 && l.r > this.focus.r * 0.12 ? 0 : 1) * (1 - step(3e2, 2e4, Math.max(1, rel / D))) * (1 - step(H * 0.35, H * 1.1, Math.max(1, px))) * (this.focus.forme === 'image' && l.vol?.sorte === 'ellip' && l.r < this.focus.r * 0.2 ? 0.3 : l.vol?.sorte === 'ellip' && px < 140 ? 0.85 : l.rayon === 'nebuleuses' ? (0.9 - 0.48 * step(60, 170, Math.max(1, px))) * (/* Une nébuleuse voisine reste un décor discret : sa photo en fausses couleurs ne doit pas voler la vue. */ this.focus.rayon === 'nebuleuses' ? 0.34 : 1) : px < 40 ? 1.7 : px < 140 ? 1.7 - ((px - 40) / 100) * 1.1 : 0.6)); }
        } else { if (o.phare) o.phare.g.visible = false; if (o.air) o.air.visible = false; if (o.ring && l.id !== 'anneaux') o.ring.visible = false; }
        if (!o.mesh.visible && solid && l.rayon === 'sys' && (l.body || l.fuite || (l.orbe?.[0] === 'soleil' && D < Math.max(6e9, l.orbe[1] * 8))) && D < (l.body ? 4e10 : 3e11) && out < 0.1) { const c = new T.Color(TINT[l.id] ?? 0xbfb8ae); dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, c.r + 0.25, c.g + 0.25, c.b + 0.25); }
      }
      if (NOIRS[l.id]) this.sombre(l, v, px, away);
      if (COMETES[l.id]) this.queue(l, p, v, D, tan);
      // Une galaxie n'est jamais un point qui saute : son disque et son halo grandissent avec elle, puis la photo ou le volume prend le relais en fondu.
      if (!duel && this.loin?.a(l)) { const lait = l.id === 'voielactee'; const [x, y, z] = lait ? [-f[0] / D, -f[1] / D, -f[2] / D] : [v.x, v.y, v.z]; const k = lait ? Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) : away; this.loin.met(l, x, y, z, lait ? (((5e4 * AL) / D / k / tan) * H) / 2 : px, H, lait ? 1 : rel / D, Math.max(out, d), lait ? !!this.carte : !!o?.mesh.visible, this.focus.forme === 'image' && l !== this.focus && rel < this.focus.r * 2 ? 0 : 1); }
      if (!duel && l.forme === 'etoile' && !l.pulsar && px < 1.2 && l !== this.focus && D < 3e3 * AL && D > 0.3 * AL && rel < D * 2.6 && l.id !== 'soleil') { const [r, g, b] = couleur(l.t); dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, r, g, b); }
      if (l.forme === 'monde' && here === l.sys && px < 1.4 && D < SYS[l.sys!].far * 60) { const c = rgb(PLANETE[l.id].tons[0]); dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, c[0] * 0.8 + 1.3, c[1] * 0.8 + 1.3, c[2] * 0.8 + 1.3); }
      if (l.forme === 'engin' && px < 2 && l !== this.focus && rel < D * 2.6 && rel > D * 0.045) { dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, 1, 0.82, 0.5); }
      const chezNous = !duel && !!l.sky && out < 1.5e5 && l.rayon !== 'galaxies' && d > 2.5e5;
      if (!duel && l.id === 'soleil' && d > 3e3 && d < 2.5e5) { dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, 1, 0.95, 0.6); }
      if (!duel && l.forme === 'trou' && rel < D * 6 && this.hote(l) !== this.focus && (l !== this.focus || D > l.r * 900)) { dp.setXYZ(i, v.x, v.y, v.z); dc.setXYZ(i, 1, 0.75, 0.45); }
      if (duel && l.forme === 'trou') { let m = this.ombres.get(l.id); if (!m) { m = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, premultipliedAlpha: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uS: { value: 1 }, uT: { value: 0 } }, vertexShader: N.quadV, fragmentShader: N.ombreF })); m.frustumCulled = false; this.scene.add(m); this.ombres.set(l.id, m); } m.visible = px > 0.6; m.position.copy(v); m.material.uniforms.uS.value = (l.r / D) * 3.4; m.renderOrder = this.emboite ? 400 + this.rang.get(l.id)! * 4 : 10 + Math.max(0, 1000 - Math.log(away + 1e-9) * 20); dc.setXYZ(i, 0, 0, 0); }
      // Étiquettes : seulement ce qui a un sens à cette échelle.
      if (!duel && l.id === 'voielactee' && d > 2.5e5) v.set(-f[0] / D, -f[1] / D, -f[2] / D);
      if (l.forme !== 'fond' && !chezNous && ((duel && px > 1.2 && rel < D * 9) || l === this.focus || (l.id === 'voielactee' && d > 2.5e5 && out < 1e9) || (rel < D * 2.6 && rel > D * 0.045 && !(l.id === 'soleil' && d > 3) && !((l.role === 'planete' || l.role === 'duo') && D > SYS[l.sys!].far * 25)) || (l.id === 'soleil' && d > 3 && d < 2.5e5))) {
        const q = PROV.copy(v).project(cam);
        if (q.z < 1 && Math.abs(q.x) < 1.02 && Math.abs(q.y) < 1.02 && PROV2.copy(v).sub(cam.position).dot(dir) < 0) spots.push({ l, x: (q.x * 0.5 + 0.5) * Wd, y: (0.5 - q.y * 0.5) * H, px, far: away, w: this.duel ? l.r : l === this.focus ? 1e40 : l.id === 'voielactee' ? 1e39 : l.id === 'soleil' ? 1e38 : l.body && l.forme === 'planete' ? 1e7 : l.role === 'planete' ? 1e6 + l.r : l.r });
      }
    });
    this.loin?.montre(!duel && Math.max(out, d) > 1.4e5, this.ratio);
    dp.needsUpdate = true; dc.needsUpdate = true; this.dots.material.uniforms.uPx.value = this.ratio;
    this.proches = spots; if (this.n % 2 === 0) this.epingles(this.tags(spots, Wd, H), Wd, H, cam);
    if (this.n % 240 === 0) this.menage();
    if (this.voie && !duel) {
      const n = this.voie; const autre = this.gazeux as Nuage | null; const libre = (!autre || autre.vu < 0.02) && (n.vu > 0 || this.nuagePret(n)); const but = libre ? this.voieK : 0; n.vu += (but - n.vu) * this.lisse(0.12); if (Math.abs(but - n.vu) < 0.01) n.vu = but; const g = 26_700 * AL; const p: V = [GAL[0][0] * g, GAL[0][1] * g, GAL[0][2] * g];
      if (n.points) { const q = n.points; q.visible = n.vu > 0; const w = q.material.uniforms; w.uOff.value.set((p[0] - f[0]) / D, (p[1] - f[1]) / D, (p[2] - f[2]) / D); w.uK.value = n.u / D; w.uPx.value = this.ratio; w.uFade.value = n.vu; w.uG.value = (H / 900) * (0.4663 / tan); }
      if (libre && n.vu > 0) { const c = cam.position; n.regle(new T.Vector3(c.x * D + f[0] - p[0], c.y * D + f[1] - p[1], c.z * D + f[2] - p[2]), cam.matrixWorld, tan, cam.aspect, this.clock, n.vu * (0.5 + 0.5 * step(6e3, 5e4, d))); n.mat.uniforms.uPas.value = this.soin; this.gazeux = n; }
    } else if (this.voie?.points) this.voie.points.visible = false;
    this.vapeur();
    // Trou noir.
    const l = this.focus; const oeil = new T.Vector3(dir.x * D + this.shift[0], dir.y * D + this.shift[1], dir.z * D + this.shift[2]).divideScalar(l.r); const rs = oeil.length();
    if (l.forme === 'trou' && !duel && rs < 900 && (this.libre || Math.hypot(...this.shift) < D * 0.02)) this.warp(l, oeil, tan, out); else this.fond(cam);
    if (!this.libre) this.filant *= 1 - this.lisse(0.12); if (this.eclat?.prete(this.prets)) this.eclat.rend(this.filant < 0.002 ? 0 : this.filant); else if (this.eclat) return; if (this.noir && !this.manque) this.noir = false;
  }
  /** Objets de la dernière image qui attendent encore leur programme. */
  private manque = 0;
  /** L'espace ordinaire, sans lumière déviée. */
  private fond(cam: T.PerspectiveCamera) { this.hole01 = 0; this.r.setRenderTarget(this.eclat?.scene ?? null); this.manque = this.prets.rend(this.scene, cam); }
  /** Un volume ne remplace sa photo que lorsqu'il peut être dessiné. */
  private nuagePret(n: Nuage) { this.voiler(); let ok = this.prets.pret(this.toile!); for (const o of n.scene.children) if (!this.prets.pret(o)) ok = false; return ok; }
  /** Volume du lieu visé : renvoie la part de la photo plate qu'il remplace. */
  private brume(l: Lieu, o: Obj, p: V, f: V, px: number, tan: number) {
    if (!l.vol || this.duel || !possible(l)) return 0; let n = this.nuages.get(l.id); const u = o.mesh.material.uniforms;
    if (!n) {
      if ((l !== this.focus && (l !== this.hote(this.focus) || this.D < l.r * 0.02)) || px < 40 || (this.fly && this.fly.t < 0.72)) return 0;
      for (const [k, x] of this.nuages) { if (x.points) this.scene.remove(x.points); x.dispose(); this.nuages.delete(k); }
      const s = this.at(LIEU.soleil); n = new Nuage(l, l.vol, u.uMap.value, u.uAsp.value, u.uBg.value, new T.Vector3(s[0] - p[0], s[1] - p[1], s[2] - p[2]), this.mince); this.nuages.set(l.id, n); if (n.points) this.scene.add(n.points);
    }
    if (n.avance(this.fly || this.held ? 2 : 4)) this.scene.add(n.points!);
    n.eclos = n.points && this.prets.pret(n.points) ? Math.min(1, n.eclos + 0.03 * this.e1) : 0;
    const dedans = l === this.focus ? 1 : step(0.03, 2.2, this.D / l.r) * 0.96 + 0.04;
    if (n.mat.uniforms.uMap.value !== u.uMap.value) n.photo = u.uMap.value;
    const seuil = l === this.focus || l === this.hote(this.focus) ? 26 : 130; n.vu += ((px > seuil && (n.vu > 0 || this.nuagePret(n)) ? 1 : 0) - n.vu) * this.lisse(0.06); if (n.vu < 0.01 && px <= seuil) n.vu = 0; if (n.vu > 0.985) n.vu = 1;
    const { D } = this; const H = this.cv.clientHeight; const q = n.points;
    if (q) { q.visible = n.vu > 0; const w = q.material.uniforms; w.uOff.value.set((p[0] - f[0]) / D, (p[1] - f[1]) / D, (p[2] - f[2]) / D); w.uK.value = n.u / D; w.uPx.value = this.ratio; w.uFade.value = n.vu * n.eclos; w.uG.value = (H / 900) * (0.4663 / tan); }
    if (n.plein) { const c = this.cam.position; n.regle(new T.Vector3(c.x * D + f[0] - p[0], c.y * D + f[1] - p[1], c.z * D + f[2] - p[2]), this.cam.matrixWorld, tan, this.cam.aspect, this.clock, n.vu * dedans); n.mat.uniforms.uPas.value = this.soin * (0.62 + 0.38 * step(90, 380, Math.max(1, px))); this.gazeux = n; }
    { const c = this.cam.position; const k = n.devant(new T.Vector3(c.x * D + f[0] - p[0], c.y * D + f[1] - p[1], c.z * D + f[2] - p[2])); if (k) { if (n.vol.sorte === 'champ') { if (q) q.material.uniforms.uFade.value = n.vu * n.eclos * (1 - k); } else { n.mat.uniforms.uFade.value = n.vu * (1 - k); if (q) q.material.uniforms.uFade.value = n.vu * n.eclos * (1 - k * 0.7); } } const la = n.vol.sorte === 'champ' ? n.eclos : 1; return 1 - (1 - n.vu * la * (1 - k)) * (n.vol.sorte === 'ellip' ? 0.72 : 1); }
  }
  private gazeux: Nuage | null = null;
  private voiler() {
    if (!this.toile) { this.vrt = new T.WebGLRenderTarget(8, 8, { depthBuffer: false, type: this.eclat ? T.HalfFloatType : T.UnsignedByteType }); this.toile = new T.Mesh(PLAN, new T.ShaderMaterial({ ...add, uniforms: { uMap: { value: this.vrt.texture }, uPas: { value: new T.Vector2() }, uFlou: { value: 0 } }, vertexShader: N.trouV, fragmentShader: N.voileF })); this.toile.frustumCulled = false; this.toile.renderOrder = 5; this.scene.add(this.toile); this.resize(); }
  }
  /** Le gaz est calculé à part, puis posé sous les étoiles. */
  private vapeur() {
    const n = this.gazeux; if (this.toile) this.toile.visible = !!n && n.vu > 0; if (!n || !n.vu) return;
    this.voiler();
    { const w = this.toile!.material.uniforms; const o = n.mat.uniforms; w.uPas.value.set(1 / this.vrt!.width, 1 / this.vrt!.height); w.uFlou.value = n.vol.sorte === 'disque' ? 1 - step(0.4, 1.4, Math.max(0.01, (o.uCam.value as T.Vector3).length() / o.uBord.value)) : Math.max(o.uDans.value as number, 0.6); }
    this.r.setRenderTarget(this.vrt!); this.prets.rend(n.scene, this.cam); this.r.setRenderTarget(null);
  }
  /** Effets que l'on peut couper pour comprendre l'image d'un trou noir. `spin` : null garde la valeur mesurée. */
  optique: { courbe: boolean; vitesse: boolean; spin: number | null } = { courbe: true, vitesse: true, spin: null }; private tour0 = 0;
  private warp(l: Lieu, dir: T.Vector3, tan: number, out: number) {
    if (!this.hole) {
      const cube = new T.WebGLCubeRenderTarget(2048); const rt = new T.WebGLRenderTarget(8, 8, { depthBuffer: false, type: this.eclat ? T.HalfFloatType : T.UnsignedByteType });
      const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uCam: { value: new T.Vector3() }, uX: { value: new T.Vector3() }, uY: { value: new T.Vector3() }, uZ: { value: new T.Vector3() }, uF: { value: new T.Vector2() }, uT: { value: 0 }, uHot: { value: 1 }, uBlue: { value: 0 }, uReal: { value: 1 }, uFade: { value: 1 }, uDense: { value: 0 }, uPx: { value: 0.001 }, uPole: { value: new T.Vector3(...axe(2)) }, uSky: { value: cube.texture }, uJet: { value: 0 }, uBrume: { value: 0 }, uAstre: { value: new T.Vector4() }, uTeinte: { value: new T.Vector3() }, uCourbe: { value: 1 }, uDop: { value: 1 }, uSpin: { value: 0 }, uIn: { value: 3 }, uHor: { value: 1.005 }, uNoeud: { value: 0 }, uPas: { value: 1 } }, vertexShader: N.trouV, fragmentShader: N.trouF });
      const s = new T.Scene(); const q = new T.Mesh(PLAN, m); q.frustumCulled = false; s.add(q);
      const c = new T.Scene(); const w = new T.Mesh(PLAN, new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uMap: { value: rt.texture } }, vertexShader: N.trouV, fragmentShader: N.copieF })); w.frustumCulled = false; c.add(w);
      this.hole = { scene: s, m, rt, copy: c, cube, cc: new T.CubeCamera(0.01, 1e12, cube), made: '', pret: '', face: 6, lui: '', cap: 0 };
      this.resize();
    }
    const h = this.hole; const u = h.m.uniforms;
    { const [jet, brume, deg = 0, t = 0] = TROUS[l.id] ?? [0, 0];
      // La compagne tourne lentement autour du trou noir ; à l'arrivée, elle est derrière, un peu sur le côté.
      if (h.lui !== l.id) { h.lui = l.id; const vu = this.view(l); h.cap = (vu ? vu[0] + Math.PI : Math.atan2(-dir.z, -dir.x)) + (deg > 20 ? 0.56 : deg > 3 ? 0.42 : 0.07) - this.clock * 0.006; const c = teinte(t > 12_000 ? -0.3 : t > 9000 ? -0.05 : t > 7000 ? 0.25 : t > 6200 ? 0.44 : t > 5400 ? 0.62 : 1.65).map((x) => (x / 255) ** 1.25); u.uTeinte.value.set(c[0], c[1], c[2]); u.uJet.value = jet; u.uBrume.value = brume; }
      const a = h.cap + this.clock * 0.006; const y = deg > 3 ? 0.13 : -0.13; const k = Math.hypot(1, y); u.uAstre.value.set(Math.cos(a) / k, y / k, Math.sin(a) / k, deg * D2); }
    u.uReal.value = this.dedans > 0.5 ? 1 : 0; u.uDense.value = l.id === 'sgra' ? 1 : out < 2e5 ? 0.4 : 0.55; u.uPx.value = (2 * tan) / (h.rt.height || 800);
    if (u.uReal.value && h.made !== l.id && this.stars) { h.made = l.id; h.face = 0; }
    if (u.uReal.value && h.face < 6 && this.stars) {
      // Le vrai ciel, vu de cet endroit, gardé en mémoire pour être dévié ensuite : une face du cube par image, pour ne jamais bloquer l'arrivée.
      const hide = this.scene.children.filter((o) => o !== this.sky && o.visible); hide.forEach((o) => (o.visible = false));
      if (this.carte) this.carte.visible = false;
      const lait = this.milky.map((m) => m.visible); this.milky.forEach((m) => (m.visible = false));
      for (const s of [this.stars, ...this.suites]) { const q = s.material.uniforms; q.uCam.value.set(0, 0, 0); q.uPx.value = 1.6; q.uH.value = 0; } for (const s of [this.lointain, this.fonds]) if (s) s.material.uniforms.uPx.value = 1.6;
      if (h.cc.coordinateSystem !== this.r.coordinateSystem) { h.cc.coordinateSystem = this.r.coordinateSystem; h.cc.updateCoordinateSystem(); } h.cc.position.set(0, 0, 0); h.cc.updateMatrixWorld();
      this.r.setRenderTarget(h.cube, h.face); if (!this.prets.rend(this.scene, h.cc.children[h.face] as T.PerspectiveCamera) && ++h.face === 6) h.pret = l.id; hide.forEach((o) => (o.visible = true)); this.milky.forEach((m, i) => (m.visible = lait[i]));
    }
    const [bon, bonne] = [h.scene, h.copy].map((q) => this.prets.pret(q.children[0]));
    if (!bon || !bonne || (u.uReal.value && h.pret !== l.id && this.stars)) { this.fond(this.cam); return; }
    this.manque = 0; this.hole01 = Math.min(1, this.hole01 + 0.03);
    const e = this.cam.matrixWorld.elements;
    u.uX.value.set(e[0], e[1], e[2]); u.uY.value.set(e[4], e[5], e[6]); u.uZ.value.set(e[8], e[9], e[10]); u.uF.value.set(tan * this.cam.aspect, tan);
    // De loin, le disque ne couvre que quelques dizaines de pixels : la moitié des pas suffit. La courbure et l'ombre restent justes.
    { const px = ((l.r / this.D) * this.cv.clientHeight * this.ratio * this.trouK) / (2 * tan); u.uPas.value = this.soin * (0.6 + 0.4 * step(6, 36, Math.max(1, px))); }
    u.uCam.value.copy(dir); u.uT.value = this.clock; u.uHot.value = l.hot![0]; u.uBlue.value = l.hot![1]; u.uFade.value = 0.25 + 0.75 * this.hole01;
    { const o = this.optique; const vers = o.spin ?? spinDe(l.id); this.tour0 += (vers - this.tour0) * 0.12; const a = Math.abs(this.tour0 - vers) < 0.002 ? vers : this.tour0; const s = a * 0.5; const g = u.uCourbe.value + ((o.courbe ? 1 : 0) - u.uCourbe.value) * 0.1; u.uCourbe.value = Math.abs(g - (o.courbe ? 1 : 0)) < 0.004 ? (o.courbe ? 1 : 0) : g; u.uDop.value += ((o.vitesse ? 1 : 0) - u.uDop.value) * 0.12; u.uSpin.value = s; u.uIn.value = bordInterne(a); u.uNoeud.value = ((0.955 * this.clock) / (u.uIn.value * 1.55) ** 1.5) % (Math.PI * 2); u.uHor.value = (0.5 + Math.sqrt(0.25 - s * s)) * 1.005; }
    this.r.setRenderTarget(h.rt); this.r.render(h.scene, this.cam); this.r.setRenderTarget(this.eclat?.scene ?? null); this.r.render(h.copy, this.cam);
  }
  /** Place les noms sans qu'ils se chevauchent, les plus importants d'abord. */
  private cometes = new Map<string, T.Points<T.BufferGeometry, T.ShaderMaterial>>();
  /** Près du Soleil, la glace des comètes s'évapore : la queue s'allonge, puis disparaît quand la comète repart. */
  private queue(l: Lieu, p: V, v: T.Vector3, D: number, tan: number) {
    const r = Math.hypot(...p) / AU_KM; const k = Math.max(0, Math.min(1, (3.4 - r) / 2.6)) ** 1.3 * COMETES[l.id]; const L0 = (6.5e7 * k) / D; let c = this.cometes.get(l.id);
    if (this.duel || k < 0.01 || L0 < 0.012 || L0 < v.length() * 0.004) { if (c) c.visible = false; return; }
    if (!c) {
      const n = this.mince ? 3200 : 6500; const a = new Float32Array(n * 4); const q = new Float32Array(n); const g = new T.BufferGeometry(); const nor = () => (Math.random() + Math.random() + Math.random() - 1.5) * 0.9;
      for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random(), nor(), Math.random() * 2 - 1], i * 4); q[i] = i % 10 < 1 ? 2 : i % 10 < 6 ? 1 : 0; }
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new T.BufferAttribute(a, 4)); g.setAttribute('aK', new T.BufferAttribute(q, 1));
      c = new T.Points(g, new T.ShaderMaterial({ ...add, uniforms: { uO: { value: new T.Vector3() }, uAnti: { value: new T.Vector3() }, uBack: { value: new T.Vector3() }, uL: { value: 1 }, uT: { value: 0 }, uPx: { value: 1 }, uF: { value: 1 } }, vertexShader: N.cometeV, fragmentShader: N.cometeF })); c.frustumCulled = false; c.renderOrder = 5; this.scene.add(c); this.cometes.set(l.id, c);
    }
    const u = c.material.uniforms; c.visible = true; u.uO.value.copy(v); u.uAnti.value.set(...p).normalize(); let b: V; if (l.orbe) { const [x, y] = [this.tourner(l, this.day - 0.2), this.tourner(l, this.day + 0.2)]; b = [x[0] - y[0], x[1] - y[1], x[2] - y[2]]; } else b = ecl(-l.fuite![3], -l.fuite![4], -l.fuite![5]);
    u.uBack.value.set(...b).normalize(); u.uL.value = L0; u.uT.value = this.clock; u.uPx.value = (this.cv.clientHeight * this.ratio) / (2 * tan); u.uF.value = Math.min(1, 0.55 / L0) ** 0.85 * Math.min(1, (L0 - 0.012) / 0.05) * (0.35 + 0.65 * k) * (1 - step(4, 40, L0) * 0.92);
  }
  /** Jour du passage le plus proche dans le temps au plus près du Soleil, à venir si c'est dans moins d'un siècle et demi. */
  passage(id: string) { const o = LIEU[id].orbe; if (!o) return 0; const [, , , , , , m, n] = o; const k = ((m % 360) + 360) % 360; const suite = (360 - k) / n; return EPOQUE + (suite < 55_000 ? suite : -k / n); }
  /** Noms affichés, avec la place choisie parmi celles de `places` ; puis ceux qui s'effacent, suivis le temps du fondu. */
  private noms = new Map<string, number>(); private partants = new Map<string, { i: number; fin: number }>();
  private tags(list: { l: Lieu; x: number; y: number; px: number; w: number; far: number }[], W0: number, H: number) {
    const taken: Nom.Boite[] = [[0, 0, Math.min(W0 * 0.72, 640), W0 < 640 ? 150 : 128], [0, 84, Math.min(W0, this.tete), W0 < 640 ? 150 : 134], [W0 - 330, 0, W0, 72]]; if (W0 >= 768 && !this.duel && !this.libre) taken.push([W0 - 190, H / 2 - 178, W0, H / 2 + 130]);
    const now = performance.now(); const vus = new Map<string, number>(); const emboite = !!this.duel && this.emboite;
    // La cible d'abord, puis l'astre dont elle dépend, puis les plus grands. Un nom déjà affiché garde un léger avantage, pour ne pas clignoter.
    const parent = hote(this.focus) ?? (this.focus.sys && SYS[this.focus.sys]?.star); const poids = (s: { l: Lieu; w: number }) => (!this.duel && s.l.id === parent ? 5e38 : s.w * (this.noms.has(s.l.id) ? 1.2 : 1));
    list.sort((a, b) => poids(b) - poids(a));
    const big = list.find((s) => s.l === this.focus && ['planete', 'monde', 'engin', 'etoile', 'disque'].includes(s.l.forme));
    const l0 = list.find((s) => s.l.forme === 'planete' && s.px > 60);
    for (const s of list) {
      const el = this.labels.get(s.l.id); if (!el) continue; const id = s.l.id;
      const muet = (s.px > H * 0.42 && !emboite) || ((s.l === this.focus && (s.px > 46 || s.l.forme === 'trou' || (s.l.forme === 'galaxie' && s.px > 14))) && !this.duel)
        || (l0 && s.l.forme === 'engin' && s.far > l0.far && Math.hypot(s.x - l0.x, s.y - l0.y) < l0.px)
        || (big && !emboite && s !== big && s.far > big.far && Math.hypot(s.x - big.x, s.y - big.y) < big.px);
      const avant = this.noms.get(id); const part = this.partants.get(id); if (muet && avant === undefined && !part) continue;
      if (id === 'soleil') { const t = !this.duel && this.D > 2e3 * AL ? T2('Tu es ici', 'You are here') : s.l.name; if (el.textContent !== t) el.textContent = t; }
      const [w, h] = Nom.taille(el); const k = id === 'saturne' ? 1.3 : this.duel && s.l.forme === 'trou' ? 2.4 : 1.06;
      const choix = emboite ? [{ x: s.x - w / 2, y: s.y - s.px * (s.l.forme === 'trou' ? 2.4 : 1.02) - 27 }] : Nom.places(s.x, s.y, Math.min(H * 0.36, s.px * k), w, h);
      // Un nom ne quitte son dessous que près d'un petit objet. Une fois placé, il y reste tant que la place est libre.
      const nb = this.duel || s.px > 40 ? 1 : choix.length; const marge = avant === undefined ? 5 : 1;
      const libre = (i: number) => { const p = choix[i]; if (!p || i >= nb) return false; const b: Nom.Boite = [p.x, p.y, p.x + w, p.y + h]; if (b[0] < -8 || b[2] > W0 + 8 || p.y < 4 || p.y > H - 20 - this.pied) return false; return !taken.some((t) => Nom.touche(b, t, marge)); };
      // De préférence hors du disque de la cible ; sinon dessous, comme pour une lune qui passe devant sa planète.
      const horsDisque = (i: number) => { const p = choix[i]; return !big || s === big || Math.hypot(big.x - Math.max(p.x, Math.min(big.x, p.x + w)), big.y - Math.max(p.y, Math.min(big.y, p.y + h))) > big.px; };
      let i = -1; if (!muet && vus.size < Nom.MAX_NOMS && (!part || s.l === this.focus)) { if (avant !== undefined && libre(avant)) i = avant; else { i = choix.findIndex((_, j) => libre(j) && horsDisque(j)); if (i < 0 && libre(0)) i = 0; } }
      if (i < 0) { const p = choix[avant ?? part?.i ?? 0]; if (p && (avant !== undefined || part)) Nom.pose(el, p, w, h); continue; }
      const p = choix[i]; taken.push([p.x, p.y, p.x + w, p.y + h]); vus.set(id, i); this.partants.delete(id); Nom.pose(el, p, w, h); Nom.montre(el);
    }
    for (const [id, i] of this.noms) if (!vus.has(id)) { Nom.efface(this.labels.get(id)); this.partants.set(id, { i, fin: now + Nom.REPOS }); }
    for (const [id, p] of this.partants) if (now > p.fin) this.partants.delete(id);
    this.noms = vus; return taken;
  }
  /** Épingles affichées : vrai si le nom est passé à gauche du point. */
  private montre = new Map<string, boolean>(); private repos = new Map<string, number>();
  /** Les sites tournés vers nous, sans qu'aucun nom n'en couvre un autre. */
  private epingles(taken: Nom.Boite[], W0: number, H: number, cam: T.PerspectiveCamera) {
    const l = this.focus; const list = SUR[l.id]; const o = this.objs.get(l.id); const vus = new Map<string, boolean>(); const now = performance.now();
    if (list && o?.mesh.visible && !this.duel && !this.fly && this.D < l.r * 9 && this.D > l.r * (finesse(l.id) ? 1.01 : 1.3)) {
      const c = o.mesh.position; const s = l.r / this.D; const q = o.mesh.quaternion; const eye = cam.position; // Le site choisi d'abord, puis les épingles déjà là : sinon le quota les ferait clignoter pendant que l'astre tourne.
      const quota = W0 < 640 ? Nom.MAX_PINS_ETROIT : Nom.MAX_PINS; let autres = 0; const reste = list.filter((x) => x !== this.site); const ordre = [...(this.site ? [this.site] : []), ...reste.filter((x) => this.montre.has(x.k)), ...reste.filter((x) => !this.montre.has(x.k))];
      for (const x of ordre) {
        if (x !== this.site && autres >= quota) break; if (x !== this.site && now < (this.repos.get(x.k) ?? 0)) continue;
        const el = this.pins.get(x.k); if (!el) continue; const n = new T.Vector3(...x.v).applyQuaternion(q); const p = n.clone().multiplyScalar(s).add(c); const g = eye.clone().sub(p).normalize().dot(n); if (g < (this.montre.has(x.k) ? 0.1 : 0.16)) continue;
        const e = p.project(cam); const X = (e.x * 0.5 + 0.5) * W0; const Y = (0.5 - e.y * 0.5) * H; const [w, h] = Nom.taille(el); if (X < 8 || X > W0 - 8 || Y < 60 || Y > H - 30 - this.pied) continue;
        // À droite du point, sinon à gauche. Une épingle affichée garde son côté tant qu'il est libre.
        const avant = this.montre.get(x.k); const marge = avant === undefined ? 4 : 0; const cote = (g: boolean): Nom.Boite => (g ? [X + 6 - w, Y - h / 2, X + 6, Y + h / 2] : [X - 6, Y - h / 2, X - 6 + w, Y + h / 2]);
        const libre = (g: boolean) => { const b = cote(g); return b[0] > 4 && b[2] < W0 - 4 && (x === this.site || !taken.some((t) => Nom.touche(b, t, marge))); };
        const inv = libre(avant ?? false) ? avant ?? false : !(avant ?? false); if (!libre(inv)) continue;
        const b = cote(inv); taken.push(b); vus.set(x.k, inv); if (x !== this.site) autres++; el.style.transform = `translate(${b[0].toFixed(1)}px,${b[1].toFixed(1)}px)`; el.style.flexDirection = inv ? 'row-reverse' : ''; el.style.setProperty('--o', Math.min(1, (g - 0.08) * 5).toFixed(2)); Nom.montre(el); el.dataset.on = x === this.site ? '1' : '';
      }
    }
    for (const k of this.montre.keys()) if (!vus.has(k)) { Nom.efface(this.pins.get(k)); this.repos.set(k, now + Nom.REPOS); } this.montre = vus;
  }
}
