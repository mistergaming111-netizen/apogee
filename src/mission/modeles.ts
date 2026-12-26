import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Lanceur } from '../lib/lanceurs';
import { finitions, grille, metalTuyere, tuyere } from './finitions';

/**
 * Les lanceurs en volume, en mètres, à leurs vraies dimensions. Origine au bas des tuyères du premier étage, axe vers le haut.
 * Chaque morceau qui se sépare en vol est un groupe à part.
 */
export type Ergol = 'kero' | 'h2' | 'ch4' | 'poudre' | 'hydra';
/** Un jet : position au bas de la fusée, rayon de la grappe de tuyères. */
export interface Jet { x: number; y: number; z: number; r: number; ergol: Ergol }
export interface Modele3D { racine: T.Group; etages: T.Group[]; boosters: T.Group[]; coiffes: T.Group[]; charge: T.Group; /** Bas et haut de chaque étage. */ y: number[]; haut: number; large: number; jets: Jet[][]; jetsB: Jet[]; chaud: T.MeshStandardMaterial; /** Formes qui laissent la place au modèle officiel quand il arrive. */ provisoire: T.Object3D[] }

type G2 = CanvasRenderingContext2D;
const PI = Math.PI;
const hasard = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

interface Peau { /** Motifs peints : largeur et hauteur en pixels, `m` pixels par mètre. */ dessin?: (g: G2, w: number, h: number, m: number) => void; rug?: number; met?: number; sale?: number; /** Réservoirs glacés : le givre s'y pose, du bas au haut, en mètres. */ givre?: [number, number][]; /** Tôle plissée, sans réservoir pour la tenir : bas, haut, nombre de plis. */ plis?: [number, number, number][]; /** Hauteur noircie par les moteurs. */ suie?: number }
/** Une tôle peinte, enroulée autour d'un corps de diamètre `d` et de hauteur `h`. Le milieu de l'image fait face à +z. */
export function peau(c: string, d: number, h: number, { dessin, rug = 0.42, met = 0.1, sale = 0.1, givre = [], plis = [], suie = 0 }: Peau = {}) {
  const w = 1024; const H = Math.min(2048, Math.max(256, Math.round((w * h) / (PI * d))));
  const k = document.createElement('canvas'); k.width = w; k.height = H; const g = k.getContext('2d')!;
  g.fillStyle = c; g.fillRect(0, 0, w, H);
  const m = H / h;
  // Panneaux à peine différents, soudures et coulures : une fusée n'est jamais d'un blanc uni.
  for (let i = 0; i < 70; i++) { g.fillStyle = hasard(i * 3.1) > 0.5 ? `rgb(255 255 255 / ${hasard(i) * 0.05})` : `rgb(0 0 0 / ${hasard(i) * 0.05})`; g.fillRect(Math.floor(hasard(i + 0.2) * 8) * 128, hasard(i + 0.5) * H, 128, hasard(i + 0.8) * 5 * m); }
  g.fillStyle = 'rgb(0 0 0 / .16)'; for (let y = 0; y < h; y += Math.max(1.6, d * 0.6)) g.fillRect(0, y * m, w, Math.max(1, 0.035 * m));
  for (let i = 0; i < 90 * sale * 10; i++) { const x = hasard(i + 40) * w; const y = hasard(i + 41) * H; const l = (0.5 + hasard(i + 42) * 3) * m; const q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgb(60 52 44 / ${0.1 * sale * 4})`); q.addColorStop(1, 'rgb(60 52 44 / 0)'); g.fillStyle = q; g.fillRect(x, y, 1 + hasard(i + 43) * 4, l); }
  dessin?.(g, w, H, m);
  // Relief et rugosité dans la même image : rouge pour la hauteur, vert pour la rugosité.
  const k2 = document.createElement('canvas'); k2.width = w; k2.height = H; const q = k2.getContext('2d')!; q.fillStyle = `rgb(128 ${Math.round(rug * 255)} 0)`; q.fillRect(0, 0, w, H); const ton = (a: number, b: number, o: number) => `rgb(${Math.round(a)} ${Math.round(Math.min(255, b * 255))} 0 / ${o})`;
  for (let i = 0; i < 420; i++) { const x = hasard(i + 0.31) * w; const l = 20 + hasard(i + 0.4) * 170; q.fillStyle = ton(118 + hasard(i) * 20, rug * (0.7 + hasard(i + 0.6) * 0.7), 0.3); q.fillRect(x, hasard(i + 0.71) * H, l, 2 + hasard(i + 0.12) * 40); }
  const pas = Math.max(1.6, d * 0.6); for (let y = 0; y < h; y += pas) { const Y = Math.round(y * m); q.fillStyle = ton(70, rug * 1.2, 1); q.fillRect(0, Y, w, Math.max(1, 0.03 * m)); q.fillStyle = ton(176, rug * 0.8, 1); for (let x = 3; x < w; x += 9) { q.fillRect(x, Y - Math.max(2, 0.09 * m), 2, 2); q.fillRect(x, Y + Math.max(3, 0.12 * m), 2, 2); } const n = 6 + Math.floor(hasard(y) * 4); for (let c = 0; c < n; c++) { q.fillStyle = ton(84, rug * 1.15, 1); q.fillRect(Math.round((c / n + hasard(y + 0.5)) * w) % w, Y, 1.5, pas * m); } }
  for (const [a, b, n] of plis) { const [y0, y1] = [H - b * m, H - a * m]; for (let i = 0; i < n; i++) { const x = (i / n) * w; const e = w / n; const c = q.createLinearGradient(x, 0, x + e, 0); c.addColorStop(0, ton(40, rug, 1)); c.addColorStop(0.25, ton(215, rug, 1)); c.addColorStop(0.6, ton(215, rug, 1)); c.addColorStop(0.85, ton(40, rug, 1)); c.addColorStop(1, ton(40, rug, 1)); q.fillStyle = c; q.fillRect(x, y0, e, y1 - y0); g.fillStyle = 'rgb(0 0 0 / .20)'; g.fillRect(x + e * 0.82, y0, e * 0.3, y1 - y0); g.fillStyle = 'rgb(255 255 255 / .10)'; g.fillRect(x + e * 0.3, y0, e * 0.25, y1 - y0); } }
  // Givre : l'humidité de l'air gèle sur l'oxygène liquide, par plaques, et fond en coulures vers le bas.
  givre.forEach(([a, b], z) => { const [y1, y0] = [H - a * m, H - b * m]; const n = Math.round((w * (y1 - y0)) / 900); for (let i = 0; i < n; i++) { const u = hasard(i + z * 31 + 0.17); const v = hasard(i + z * 17 + 0.63); const bord = Math.min(1, Math.min(u + 0.12, 1.12 - u) * 7) * (0.55 + 0.45 * Math.sin(v * 40 + Math.sin(v * 13) * 3)); const x = v * w; const yy = y0 + u * (y1 - y0); const rr = 8 + hasard(i + 0.9) ** 2 * 46; const c = g.createRadialGradient(x, yy, 0, x, yy, rr); c.addColorStop(0, `rgb(246 250 255 / ${0.2 * bord})`); c.addColorStop(1, 'rgb(246 250 255 / 0)'); g.fillStyle = c; g.fillRect(x - rr, yy - rr, rr * 2, rr * 2); if (i % 3 === 0) { const e = q.createRadialGradient(x, yy, 0, x, yy, rr); e.addColorStop(0, ton(140 + hasard(i) * 60, 0.95, 0.4 * bord)); e.addColorStop(1, ton(140, 0.95, 0)); q.fillStyle = e; q.fillRect(x - rr, yy - rr, rr * 2, rr * 2); } } for (let i = 0; i < 60; i++) { const x = hasard(i + z * 7 + 0.27) * w; const l = (0.4 + hasard(i + 0.77) * 1.8) * m; const c = g.createLinearGradient(0, y1, 0, y1 + l); c.addColorStop(0, 'rgb(244 248 255 / .35)'); c.addColorStop(1, 'rgb(244 248 255 / 0)'); g.fillStyle = c; g.fillRect(x, y1 - 2, 2 + hasard(i) * 6, l); } });
  if (suie) { const c = g.createLinearGradient(0, H, 0, H - suie * m); c.addColorStop(0, 'rgb(22 19 17 / .62)'); c.addColorStop(0.35, 'rgb(30 26 23 / .3)'); c.addColorStop(1, 'rgb(30 26 23 / 0)'); g.fillStyle = c; g.fillRect(0, H - suie * m, w, suie * m); for (let i = 0; i < 120; i++) { const x = hasard(i + 0.53) * w; const l = (0.2 + hasard(i + 0.19) * 0.8) * suie * m; const t = g.createLinearGradient(0, H, 0, H - l); t.addColorStop(0, 'rgb(18 15 13 / .3)'); t.addColorStop(1, 'rgb(18 15 13 / 0)'); g.fillStyle = t; g.fillRect(x, H - l, 3 + hasard(i) * 16, l); } }
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const b = new T.CanvasTexture(k2); for (const x of [t, b]) { x.wrapS = T.RepeatWrapping; x.offset.x = 0.5; x.anisotropy = 8; }
  return new T.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.4, roughnessMap: b, roughness: 1, metalness: met });
}
const uni = (c: string, rug = 0.5, met = 0.1, plus: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color: c, roughness: rug, metalness: met, ...plus });
/** Lettres peintes le long du corps, de bas en haut, au milieu de l'image ou à `u` tours de là. */
export const mots = (g: G2, w: number, H: number, m: number, texte: string, haut: number, y: number, c: string, u = 0) => { for (const k of [0, 1]) { g.save(); g.translate((((0.5 + u + k) % 1) + (k && u === 0 ? 0 : 0)) * w, H - y * m); g.rotate(-PI / 2); g.fillStyle = c; g.font = `700 ${haut * m}px Arial, sans-serif`; g.textBaseline = 'middle'; g.fillText(texte, 0, 0); g.restore(); if (u !== 0) break; } };
export const bande = (g: G2, w: number, H: number, m: number, y0: number, y1: number, c: string) => { g.fillStyle = c; g.fillRect(0, H - y1 * m, w, (y1 - y0) * m); };
/** Quartiers noirs et blancs : ils servaient à voir la fusée tourner sur elle-même. */
export const damier = (g: G2, w: number, H: number, m: number, y0: number, y1: number, n = 4, dec = 0) => { g.fillStyle = '#17181b'; for (let i = 0; i < n; i += 2) g.fillRect((((i + dec) % n) * w) / n, H - y1 * m, w / n, (y1 - y0) * m); };

export const maille = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const tube = (r0: number, r1: number, y0: number, y1: number, m: T.Material, ouvert = false, seg = 56) => maille(new T.CylinderGeometry(r1, r0, y1 - y0, seg, 1, ouvert), m, 0, (y0 + y1) / 2);
const profil = (p: [number, number][], m: T.Material, seg = 56, a = 0, l = PI * 2) => maille(new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(Math.max(0.001, r), y)), seg, a, l), m);
/** Nez arrondi : ogive de rayon r, de hauteur h. */
export const ogive = (r: number, y: number, h: number, bout = 0.06): [number, number][] => Array.from({ length: 17 }, (_, i) => { const k = i / 16; return [r * Math.max(k === 1 ? 0 : bout * (1 - k), Math.sqrt(Math.max(0, 1 - k ** 1.9))), y + h * k] as [number, number]; });
const boite = (w: number, h: number, p: number, m: T.Material, x: number, y: number, z: number, ry = 0, rz = 0) => { const o = maille(new T.BoxGeometry(w, h, p), m, x, y, z); o.rotation.set(0, ry, rz); return o; };
const barre = (a: T.Vector3, b: T.Vector3, r: number) => { const d = b.clone().sub(a); const g = new T.CylinderGeometry(r, r, d.length(), 6); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; };
/** Poutre carrée en treillis, d'un seul tenant. */
export function treillis(x: number, z: number, y0: number, y1: number, w0: number, w1: number, n: number, r: number) {
  const l: T.BufferGeometry[] = []; const at = (i: number, k: number) => { const t = i / n; const w = w0 + (w1 - w0) * t; const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return new T.Vector3(x + (a * w) / 2, y0 + (y1 - y0) * t, z + (b * w) / 2); };
  for (let k = 0; k < 4; k++) { l.push(barre(at(0, k), at(n, k), r)); for (let i = 0; i < n; i++) { l.push(barre(at(i, k), at(i + 1, k + 1), r * 0.55), barre(at(i, k + 1), at(i + 1, k), r * 0.55), barre(at(i + 1, k), at(i + 1, k + 1), r * 0.6)); } }
  return mergeGeometries(l)!;
}
/** Aileron plat : quatre points dans le plan (rayon, hauteur), épaisseur e. */
function aile(pts: [number, number][], e: number, m: T.Material, angle: number) {
  const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); const g = new T.ExtrudeGeometry(s, { depth: e, bevelEnabled: true, bevelThickness: e * 0.3, bevelSize: e * 0.3, bevelSegments: 1 }); g.translate(0, 0, -e / 2);
  const o = maille(g, m); o.rotation.y = -angle; return o;
}
const NOIR = '#1d1f23';

/** Les lanceurs qui emportent un équipage dans cette mission : une tour de sauvetage à la place de la coiffe. */
const EQUIPAGE = ['freedom', 'vostok', 'iss', 'apollo', 'artemis'];
export const habite = (l: Lanceur, mission = '') => ['saturnv', 'sls'].includes(l.id) && EQUIPAGE.includes(mission);

export function modele(l: Lanceur, mission = ''): Modele3D { const M = ossature(l, mission); finitions(l, M); return M; }
function ossature(l: Lanceur, mission: string): Modele3D {
  const racine = new T.Group(); const etages = l.stages.map(() => new T.Group()); const coiffes: T.Group[] = []; const charge = new T.Group(); const boosters: T.Group[] = [];
  racine.add(...etages, charge);
  const y = [0]; l.stages.forEach((s) => y.push(y[y.length - 1] + s.h));
  const chaud = metalTuyere(true); const froid = metalTuyere(false);
  const noir = uni(NOIR, 0.62); const gris = uni('#8b9096', 0.4, 0.7); const blanc = uni('#eceded', 0.45); const or = uni('#c99b45', 0.3, 0.85); const titane = uni('#77736d', 0.38, 0.88);
  const M: Modele3D = { racine, etages, boosters, coiffes, charge, y, haut: l.height, large: l.stages[0].d, jets: l.stages.map(() => []), jetsB: [], chaud, provisoire: [] };
  const dernier = l.stages.length - 1;
  /** Tuyères d'un même étage, bouche en bas à la hauteur y0 : une seule pièce pour la carte graphique. */
  const grappe = (g: T.Group, liste: [number, number][], y0: number, r: number, h: number, m: T.Material = chaud) => { const l = liste.map(([a, b]) => tuyere(a, y0, b, r, h, liste.length < 6)); g.add(maille(mergeGeometries(l.flatMap((x) => x.bell))!, m), maille(mergeGeometries(l.flatMap((x) => x.pump))!, gris)); };
  const cloche = (g: T.Group, x: number, y0: number, z: number, r: number, h: number, m?: T.Material) => grappe(g, [[x, z]], y0, r, h, m);
  const rond = (n: number, R: number, a0 = 0): [number, number][] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * PI * 2; return [Math.cos(a) * R, Math.sin(a) * R]; });
  /** Goulotte de câbles, le long du corps. */
  const goulotte = (g: T.Group, r: number, y0: number, y1: number, a: number, m: T.Material, w = 0.28) => g.add(boite(w, y1 - y0, w * 0.7, m, Math.sin(a) * r, (y0 + y1) / 2, Math.cos(a) * r, a));
  /** Coiffe en deux moitiés, et le satellite qu'elle abrite. */
  const coiffe = (d0: number, d: number, y0: number, h: number, m: T.Material, sonde = true, cone = 0.1) => {
    const p: [number, number][] = [[d0 / 2, y0], [d / 2, y0 + h * cone], [d / 2, y0 + h * 0.52], ...ogive(d / 2, y0 + h * 0.52, h * 0.48).slice(1)];
    for (const k of [0, 1]) { const g = new T.Group(); const mm = m.clone(); mm.side = T.DoubleSide; g.add(profil(p, mm, 30, k * PI, PI)); racine.add(g); coiffes.push(g); }
    if (!sonde) return;
    // Un adaptateur, un corps sous isolant doré, des panneaux repliés, une antenne.
    const [s, b] = [Math.min(d0, d) * 0.5, y0 + 0.2]; charge.add(tube(d0 * 0.42, s * 0.55, y0, b + h * 0.06, gris)); const c = h * 0.2; charge.add(boite(s, c, s, or, 0, b + h * 0.06 + c / 2, 0));
    for (const k of [-1, 1]) charge.add(boite(s * 0.06, c * 1.05, s * 0.9, uni('#16224a', 0.18, 0.5), k * s * 0.58, b + h * 0.06 + c / 2, 0));
    const a = profil([[0.01, 0], [s * 0.24, 0.03 * s], [s * 0.42, 0.12 * s]], uni('#e8e8e6', 0.6, 0, { side: T.DoubleSide }), 30); a.position.y = b + h * 0.06 + c + 0.05 * s; charge.add(a);
  };
  /** Tour de sauvetage : un treillis et une petite fusée à poudre. */
  const tour = (r: number, y0: number, h: number, c: string) => { const g = new T.Group(); const m = uni(c, 0.5, 0.2); g.add(maille(treillis(0, 0, y0, y0 + h * 0.36, r * 1.1, r * 0.4, 4, Math.max(0.03, r * 0.035)), m)); g.add(tube(r * 0.24, r * 0.24, y0 + h * 0.36, y0 + h * 0.86, m, false, 24), profil(ogive(r * 0.24, y0 + h * 0.86, h * 0.14), m, 24)); for (const [a, b] of rond(4, r * 0.3)) { const t = tube(0.09 * r, 0.03 * r, y0 + h * 0.34, y0 + h * 0.42, gris, false, 10); t.position.x = a; t.position.z = b; g.add(t); } racine.add(g); coiffes.push(g); };
  const [s0, s1, s2] = l.stages; const R = s0.d / 2; const [e0, e1, e2] = etages; const b = l.boost;
  const jet = (i: number, r: number, ergol: Ergol) => M.jets[i].push({ x: 0, y: y[i], z: 0, r, ergol });
  const booster = (g: T.Group, x: number, z: number, r: number, ergol: Ergol, h = 0) => { g.position.set(x, h, z); racine.add(g); boosters.push(g); M.jetsB.push({ x, y: h, z, r, ergol }); M.large = Math.max(M.large, 2 * (Math.hypot(x, z) + b!.d / 2)); };

  if (l.id === 'redstone') {
    const m = peau('#e9ebec', s0.d, s0.h - 1.6, { givre: [[1, 6.6]], suie: 1.2, dessin: (g, w, H, q) => { bande(g, w, H, q, 0, 2.2, '#1b1c1f'); damier(g, w, H, q, 13.4, 15.6); mots(g, w, H, q, 'UNITED STATES', 0.62, 4.6, '#17181b'); } });
    e0.add(tube(R, R, 1.6, 17.7, m), tube(R * 0.96, R, 0.9, 1.6, noir)); cloche(e0, 0, 0, 0, 0.52, 1.5);
    for (let i = 0; i < 4; i++) e0.add(aile([[R * 0.9, 0.6], [R + 0.85, 0.1], [R + 0.85, 1.4], [R * 0.95, 3.4]], 0.1, noir, (i * PI) / 2 + PI / 4)); goulotte(e0, R, 2, 17, 1.1, blanc, 0.14); jet(0, 0.5, 'kero');
    // Capsule Mercury : tôle ondulée noire, bouclier vers le bas.
    const cap = uni('#26282c', 0.55, 0.5); const mc = new T.Group(); charge.add(tube(R, 0.94, 17.7, 18.4, gris), mc); M.provisoire.push(mc); mc.add(profil([[0.94, 18.4], [0.93, 18.6], [0.42, 20.3], [0.4, 21.1], [0.32, 21.3], [0.01, 21.3]], cap, 40)); for (let i = 0; i < 24; i++) { const a = (i / 24) * PI * 2; const o = boite(0.03, 1.78, 0.03, cap, Math.sin(a) * 0.68, 19.45, Math.cos(a) * 0.68, a); o.rotateX(-0.285); mc.add(o); }
    tour(0.62, 20.55, 5.05, '#c03a28'); return M;
  }
  if (l.id === 'electron') {
    const n = (h: number, d?: Peau['dessin']) => peau('#1a1b1e', s0.d, h, { dessin: d, rug: 0.32, met: 0.25, sale: 0.03, givre: h > 9 ? [[4.8, 10.4]] : [] });
    e0.add(tube(R, R, 0.75, 12.1, n(11.4, (g, w, H, q) => mots(g, w, H, q, 'ELECTRON', 0.62, 5.2, '#f1f2f3')))); grappe(e0, [[0, 0], ...rond(8, 0.42)], 0, 0.125, 0.75); jet(0, 0.52, 'kero'); goulotte(e0, R, 1, 12, 1.2, noir, 0.08);
    grappe(e1, [[0, 0]], y[1], 0.42, 0.9, froid); e0.add(tube(R, R, 12.1, 13, noir, true)); e1.add(tube(R, R, 13, y[2], n(1.5))); jet(1, 0.42, 'kero'); coiffe(1.2, 1.2, y[2], 3.5, n(3.5), true, 0.02); return M;
  }
  if (l.id === 'soyouz') {
    const vert = '#8f968a'; const m0 = peau('#d3d5cf', 2.95, 25, { givre: [[14, 21]], suie: 3, dessin: (g, w, H, q) => { bande(g, w, H, q, 16, 21.5, vert); bande(g, w, H, q, 21.5, 22.2, '#c56a2f'); } });
    e0.add(tube(1.02, 1.02, 1.5, 15, m0), tube(1.02, 1.47, 15, 21, m0), tube(1.47, 1.33, 21, 25.4, m0)); grappe(e0, rond(4, 0.56, PI / 4), 0, 0.38, 1.4); jet(0, 0.95, 'kero');
    // Séparation à chaud : l'étage du haut s'allume à travers ce treillis ouvert.
    e0.add(maille(treillis(0, 0, 25.4, y[1] + 0.9, 1.9, 1.9, 2, 0.06), gris)); grappe(e1, rond(4, 0.62, PI / 4), y[1], 0.32, 1, froid); e1.add(tube(1.33, 1.33, y[1] + 0.9, y[2], peau('#d3d5cf', 2.66, 5.8, { givre: [[2.4, 4.2]], dessin: (g, w, H, q) => bande(g, w, H, q, 4.4, 5.8, '#c56a2f') }))); jet(1, 0.85, 'kero');
    const mb = peau('#d3d5cf', 2.4, 19.6, { givre: [[8.4, 15]], suie: 2.4, dessin: (g, w, H, q) => { bande(g, w, H, q, 9.4, 15.6, vert); bande(g, w, H, q, 0, 1.4, '#5a5c57'); } });
    for (const [a, c] of rond(4, 1, 0)) { const g = new T.Group(); g.add(profil([[1.18, 1.4], [1.34, 2.2], [1.34, 6.5], [0.98, 11.5], [0.34, 18.6], [0.1, 19.6], [0.01, 19.6]], mb, 40)); grappe(g, rond(4, 0.56, PI / 4), 0, 0.38, 1.4); const f = aile([[1.2, 1.2], [2, 0.8], [2, 2], [1.25, 3.2]], 0.07, gris, Math.atan2(c, a)); g.add(f); g.rotation.set(c * -0.058, 0, a * 0.058); booster(g, a * 2.45, c * 2.45, 0.95, 'kero'); }
    coiffe(2.66, 4.1, y[2], l.height - y[2] - (mission === 'iss' ? 4 : 0), peau('#e6e7e3', 4.1, 11)); if (mission === 'iss' || mission === 'vostok') tour(1, l.height - 5.4, 5.6, '#dcdedc'); return M;
  }
  if (l.id === 'falcon9' || l.id === 'falconheavy') {
    const corps = (nom: string) => peau('#eeefef', 3.66, 36, { givre: [[14.5, 33.5]], suie: 7, dessin: (g, w, H, q) => { if (nom) mots(g, w, H, q, nom, 1.9, 9, '#23262b'); bande(g, w, H, q, 23, 23.35, '#c9ccd0'); } });
    const premier = (g: T.Group, nom: string, nez: boolean) => {
      g.add(tube(1.83, 1.83, 2.4, 37.2, corps(nom)), tube(1.9, 1.83, 1.05, 2.4, noir)); grappe(g, [[0, 0], ...rond(8, 1.25)], 0, 0.46, 1.25); goulotte(g, 1.83, 3, 37, 1.35, blanc, 0.22);
      if (nez) g.add(profil([[1.83, 37.2], [1.83, 39], ...ogive(1.83, 39, 5.4)], peau('#eeefef', 3.66, 7), 48)); else g.add(tube(1.83, 1.83, 37.2, 43.6, noir, true));
      // Quatre pieds repliés, quatre grilles en titane pour se diriger au retour.
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; const p = aile([[1.8, 1.2], [2.3, 1.5], [2.05, 6], [1.86, 10.4]], 0.9, noir, a); g.add(p); const f = new T.Group(); f.add(maille(grille(1.25, 1.55, 0.2, 0.21), titane));const h = nez ? 36 : 41.6; f.position.set(Math.cos(a) * 2.02, h, Math.sin(a) * 2.02); f.rotation.y = -a; g.add(f); }
    };
    premier(e0, l.id === 'falcon9' ? 'FALCON 9' : 'FALCON', false); jet(0, 1.6, 'kero'); cloche(e1, 0, 39.6, 0, 1.55, 3.7, froid); y[1] = 39.6; e1.add(tube(1.83, 1.83, 43.6, 56.4, peau('#eeefef', 3.66, 12.8, { givre: [[4.6, 11.6]] }))); jet(1, 1.5, 'kero'); y[2] = 56.4;
    if (b) for (const k of [-1, 1]) { const g = new T.Group(); premier(g, '', true); booster(g, k * 3.85, 0, 1.6, 'kero'); }
    coiffe(3.66, 5.2, 56.4, 13.6, peau('#f3f4f4', 5.2, 13)); return M;
  }
  if (l.id === 'lvm3') {
    const m = peau('#ecebe6', 4, 20, { dessin: (g, w, H, q) => { bande(g, w, H, q, 0, 2, '#3a3c40'); mots(g, w, H, q, 'LVM3', 1.4, 7, '#1c2c5c'); } });
    e0.add(tube(2, 2, 2.4, y[1], m)); grappe(e0, [[-0.95, 0], [0.95, 0]], 0.2, 0.86, 2.4); jet(0, 1.7, 'hydra'); M.jets[0][0].y = 0.2;
    cloche(e1, 0, y[1] - 2.6, 0, 1.1, 2.8, froid); e1.add(tube(2, 2, y[1], y[2], peau('#ecebe6', 4, s1.h, { givre: [[7, 10.4]], dessin: (g, w, H, q) => { bande(g, w, H, q, 4, 6.2, '#e07b2b'); bande(g, w, H, q, 1.6, 3.8, '#2c7d43'); } }))); jet(1, 1.05, 'h2');
    for (const k of [-1, 1]) { const g = new T.Group(); g.add(tube(1.6, 1.6, 2.1, 21.8, peau('#ecebe6', 3.2, 20, { dessin: (c, w, H, q) => { for (const h of [5.5, 12.4, 18.6]) bande(c, w, H, q, h, h + 0.45, '#55585d'); } })), profil([[1.6, 21.8], ...ogive(1.6, 21.8, 3.9)], blanc, 40), tube(1.95, 1.6, 1.4, 2.6, noir)); cloche(g, 0, 0, 0, 1.55, 2.4); booster(g, k * 3.75, 0, 1.6, 'poudre', -1.2); }
    coiffe(4, 5, y[2], l.height - y[2], peau('#f0efea', 5, 10)); return M;
  }
  if (l.id === 'ariane6') {
    const m = peau('#eef0ee', 5.4, 36, { givre: [[25, 33]], suie: 3, dessin: (g, w, H, q) => { mots(g, w, H, q, 'ARIANE 6', 2.6, 12, '#1d3f86'); bande(g, w, H, q, 0, 1.6, '#4b4e54'); } });
    e0.add(tube(2.7, 2.7, 3.2, y[1] + 2.6, m), tube(1.7, 2.7, 2, 3.2, noir)); cloche(e0, 0, 0, 0, 1.05, 3); jet(0, 1, 'h2'); goulotte(e0, 2.7, 4, 38, 0.9, blanc, 0.32);
    cloche(e1, 0, y[1], 0, 0.95, 2.6, froid); e1.add(tube(2.7, 2.7, y[1] + 2.6, y[2], peau('#eef0ee', 5.4, 9))); jet(1, 0.9, 'h2');
    for (const [a, c] of rond(4, 4.55, PI / 4)) { const g = new T.Group(); g.add(tube(1.7, 1.7, 2.4, 18.6, peau('#f0f1ef', 3.4, 16)), profil([[1.7, 18.6], ...ogive(1.7, 18.6, 4.2)], blanc, 40), tube(1.76, 1.7, 1.5, 2.4, noir)); cloche(g, 0, 0, 0, 1.15, 2.2); booster(g, a, c, 1.2, 'poudre'); }
    coiffe(5.4, 5.4, y[2], l.height - y[2], peau('#f2f3f1', 5.4, 10), true, 0.02); return M;
  }
  if (l.id === 'atlasv') {
    const m = peau('#b07a48', 3.81, 29, { rug: 0.36, met: 0.55, givre: [[17.4, 27]], suie: 3, plis: [[13, 14.7, 70]], dessin: (g, w, H, q) => { bande(g, w, H, q, 15.4, 17.4, '#e7e7e3'); mots(g, w, H, q, 'ATLAS V', 1.6, 5, '#f0efec'); } });
    e0.add(tube(1.9, 1.9, 2.6, 31, m), tube(1.95, 1.9, 1.7, 2.6, noir)); grappe(e0, [[-0.85, 0], [0.85, 0]], 0, 0.78, 2.4); jet(0, 1.55, 'kero'); goulotte(e0, 1.9, 3, 31, 2.6, gris, 0.24);
    // La coiffe de 5,4 m enveloppe tout l'étage du haut.
    e0.add(tube(1.9, 1.55, 31, y[1], gris, true)); cloche(e1, 0, y[1], 0, 0.75, 2.2, froid); e1.add(tube(1.52, 1.52, y[1] + 2.2, y[2] - 0.6, peau('#d9d6cb', 3.05, 9, { rug: 0.3, met: 0.4, givre: [[1, 7]] })), tube(1.52, 1.2, y[2] - 0.6, y[2], gris)); jet(1, 0.72, 'h2');
    [0.35, 1.45, 2.55, 3.75, 4.95].forEach((a) => { const g = new T.Group(); g.add(tube(0.79, 0.79, 1.6, 15.4, peau('#f1f1ee', 1.58, 14)), profil([[0.79, 15.4], ...ogive(0.79, 15.4, 2.6)], blanc, 30)); cloche(g, 0, 0, 0, 0.62, 1.6); booster(g, Math.sin(a) * 2.75, Math.cos(a) * 2.75, 0.66, 'poudre'); });
    const mc = peau('#f0f0ed', 5.4, 28); const p: [number, number][] = [[1.95, 31.4], [2.7, 33.6], [2.7, 50], ...ogive(2.7, 50, l.height - 50).slice(1)]; for (const k of [0, 1]) { const g = new T.Group(); const c = mc.clone(); c.side = T.DoubleSide; g.add(profil(p, c, 30, k * PI, PI)); racine.add(g); coiffes.push(g); }
    charge.add(tube(1.2, 0.8, y[2], y[2] + 0.9, gris), boite(1.7, 0.9, 1.7, or, 0, y[2] + 1.4, 0)); const a = profil([[0.01, 0], [0.6, 0.08], [1.05, 0.3]], uni('#ecebe7', 0.6, 0, { side: T.DoubleSide }), 32); a.position.y = y[2] + 1.9; charge.add(a); return M;
  }
  if (l.id === 'navette') {
    // Réservoir orange, deux propulseurs à poudre, et l'avion accroché sur le côté (vers +z).
    const mousse = peau('#b8662f', 8.4, 34, { rug: 0.92, met: 0, sale: 0.4 }); const dz = -3.4;
    const res = new T.Group(); res.add(profil([[0.01, 5.6], [2.6, 6.2], [4, 8.2], [4.2, 9.6], [4.2, 37], [3.9, 42], [2.8, 47], [1.2, 50.8], [0.3, 52.3], [0.01, 52.6]], mousse, 64)); for (let h = 22; h < 32; h += 0.5) { const t = maille(new T.TorusGeometry(4.21, 0.05, 6, 64), mousse, 0, h, 0); t.rotation.x = PI / 2; res.add(t); } res.position.set(0, 3.4, dz); e0.add(res); M.provisoire.push(res);
    const tuile = uni('#17181b', 0.75); const bl = peau('#eceeee', 5.4, 30, { rug: 0.6 }); const o = new T.Group();
    const coque = profil([[2.5, 0], [2.6, 3], [2.6, 21], [2.35, 25], [1.75, 28.6], [0.9, 31], [0.01, 31.9]], bl, 48); coque.scale.set(1, 1, 0.98); o.add(coque); const ventre = maille(new T.BoxGeometry(4.6, 27, 1.6), tuile, 0, 13.5, -1.75); o.add(ventre); const nez = profil([[1.8, 26.2], [1.5, 28.7], [0.8, 30.8], [0.01, 31.9]], tuile, 40); nez.position.z = -0.45; o.add(nez);
    for (const k of [-1, 1]) { const s = new T.Shape([[0, 0.4], [9.2, 1.2], [9.2, 4.2], [4.2, 9.6], [2.2, 13], [0, 22]].map(([a, c]) => new T.Vector2(k * (2.2 + a), c))); const g = new T.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.2, bevelSegments: 2 }); g.translate(0, 0, -2.1); o.add(maille(g, blanc)); const d = g.clone(); d.translate(0, 0, -0.42); o.add(maille(d, tuile)); const om = maille(new T.CapsuleGeometry(1.25, 4.6, 8, 24), blanc, k * 1.9, 3.1, 1.9); o.add(om); cloche(o, k * 1.7, -1.4, 1.9, 0.5, 1.6, froid); }
    o.add(aile([[1.6, 1], [9.6, -1.2], [9.6, 2], [3, 8.4]], 0.4, blanc, -PI / 2)); for (const x of [-0.95, 0, 0.95]) for (const h of [24.6]) { const f = boite(0.7, 0.75, 0.1, tuile, x, h, 2.05); f.rotation.x = -0.42; o.add(f); }
    const mo = new T.Group(); grappe(mo, [[0, 1.2], [-1.35, -0.9], [1.35, -0.9]], -2.4, 1.15, 3); for (const q of [o, mo]) q.position.set(0, 4.8, dz + 8.3); e0.add(o, mo); M.provisoire.push(o); M.jets[0].push({ x: 0, y: 2.4, z: dz + 8.2, r: 2, ergol: 'h2' });
    const at = new T.Group(); at.add(boite(0.5, 0.5, 2.6, gris, 1.6, 12, dz + 4.9), boite(0.5, 0.5, 2.6, gris, -1.6, 12, dz + 4.9), boite(0.4, 0.4, 2.4, gris, 0, 33, dz + 4.8)); e0.add(at); M.provisoire.push(at);
    for (const k of [-1, 1]) { const g = new T.Group(); const pr = new T.Group(); pr.add(tube(1.86, 1.86, 3, 40.5, peau('#eeefed', 3.71, 38, { dessin: (c, w, H, q) => { for (const h of [8, 16.5, 25, 33]) bande(c, w, H, q, h, h + 0.35, '#8a8d92'); } })), profil([[1.86, 40.5], ...ogive(1.86, 40.5, 5)], blanc, 44), tube(2.6, 1.86, 1.6, 3.6, blanc)); cloche(pr, 0, 0, 0, 1.85, 3); g.add(pr); M.provisoire.push(pr); booster(g, k * 6.3, dz, 1.9, 'poudre'); }
    M.large = 20; return M;
  }
  if (l.id === 'saturnv') {
    const m0 = peau('#ecece6', 10.1, 38, { givre: [[21, 34]], suie: 5, plis: [[0.2, 2.2, 108], [15.2, 21.6, 108], [33.6, 38, 108]], dessin: (g, w, H, q) => { damier(g, w, H, q, 0, 6, 8); damier(g, w, H, q, 13.5, 19, 4); damier(g, w, H, q, 31, 38, 4, 1); mots(g, w, H, q, 'USA', 3.4, 20.4, '#a3231c'); mots(g, w, H, q, 'UNITED STATES', 1.7, 7.4, '#17181b', 0.125); } });
    e0.add(tube(5.05, 5.05, 4, y[1] + 1.8, m0)); grappe(e0, [[0, 0], ...rond(4, 3.35, PI / 4)], 0, 1.82, 5.2); jet(0, 4.6, 'kero');
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; const c = profil([[2.1, 1.6], [1.7, 5], [0.7, 9.4], [0.01, 11]], blanc, 30); c.position.set(Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4); e0.add(c, aile([[5.6, 2], [8.9, 1.6], [8.9, 3.4], [5.6, 7.2]], 0.3, noir, a)); }
    grappe(e1, [[0, 0], ...rond(4, 2.6, PI / 4)], y[1] - 1.2, 1, 3, froid); e1.add(tube(5.05, 5.05, y[1] + 1.8, y[2] - 3.4, peau('#ecece6', 10.1, 20, { givre: [[4, 14]], plis: [[0.2, 3.8, 108], [14.6, 17, 108]], dessin: (g, w, H, q) => { bande(g, w, H, q, 1, 1.5, '#17181b'); mots(g, w, H, q, 'USA', 3, 6, '#a3231c', 0.25); } }))); jet(1, 3.4, 'h2');
    e1.add(tube(5.05, 3.3, y[2] - 3.4, y[2] + 1.6, peau('#ecece6', 8, 5))); cloche(e2, 0, y[2] - 1.8, 0, 1, 3, froid); e2.add(tube(3.3, 3.3, y[2] + 1.6, y[3], peau('#ecece6', 6.6, 16, { givre: [[5, 13]], dessin: (g, w, H, q) => { damier(g, w, H, q, 0.6, 5); bande(g, w, H, q, 14.4, 15.4, '#2a2c30'); } }))); jet(2, 1, 'h2');
    const t = y[3]; if (!habite(l, mission)) { coiffe(6.6, 6.6, t, l.height - t - 6, peau('#ecece6', 6.6, 20), true, 0.02); return M; }
    charge.add(tube(3.3, 1.95, t, t + 8.5, peau('#e8e8e3', 5, 8.5)), tube(1.95, 1.95, t + 8.5, t + 13.1, peau('#b9bdc2', 3.9, 4.6, { rug: 0.3, met: 0.7 })), profil([[1.95, t + 13.1], [0.55, t + 16.2], [0.4, t + 16.5], [0.01, t + 16.5]], uni('#cfd2d6', 0.35, 0.6), 44)); tour(1.4, t + 16.2, l.height - t - 16.2, '#e8e8e4'); return M;
  }
  if (l.id === 'sls' || l.id === 'sls2') {
    const deux = l.id === 'sls2'; const m0 = peau('#c1702f', 8.4, 58, { rug: 0.9, met: 0, sale: 0.35, plis: [[28.5, 34.2, 96]], dessin: (g, w, H, q) => { bande(g, w, H, q, 21, 26, '#ac6229'); bande(g, w, H, q, 47, 50.5, '#ac6229'); } });
    e0.add(tube(4.2, 4.2, 5.4, 61.5, m0), tube(4.35, 4.2, 2.4, 5.4, blanc)); grappe(e0, rond(4, 2.5, PI / 4), 0, 1.18, 3.1); jet(0, 3, 'h2'); goulotte(e0, 4.2, 6, 60, 0.5, m0, 0.45); goulotte(e0, 4.2, 6, 60, 2.4, m0, 0.45);
    const ru = s1.d / 2; e0.add(tube(4.2, ru, 61.5, y[1] + 2.4, blanc)); if (deux) grappe(e1, rond(4, 1.5, PI / 4), y[1], 0.95, 2.4, froid); else cloche(e1, 0, y[1], 0, 1.05, 2.4, froid); e1.add(tube(ru, ru, y[1] + 2.4, y[2], peau(deux ? '#c1702f' : '#e9e7e1', s1.d, s1.h - 2.4, { rug: 0.7 }))); jet(1, deux ? 2.2 : 1, 'h2');
    for (const k of [-1, 1]) { const g = new T.Group(); g.add(tube(1.86, 1.86, 3, 49, peau('#eeefed', 3.71, 46, { dessin: (c, w, H, q) => { for (const h of [8, 16.5, 25, 33.5, 42]) bande(c, w, H, q, h, h + 0.35, '#8a8d92'); if (!deux) mots(c, w, H, q, 'NASA', 2.2, 18, '#a3231c'); bande(c, w, H, q, 36.5, 37.6, '#17181b'); } })), profil([[1.86, 49], ...ogive(1.86, 49, 4.8)], blanc, 44), tube(2.6, 1.86, 1.6, 3.6, blanc)); cloche(g, 0, 0, 0, 1.85, 3); booster(g, k * 6.35, 0, 1.9, 'poudre'); }
    const t = y[2]; if (!habite(l, mission)) { coiffe(s1.d, deux ? 8.4 : 5.4, t, l.height - t, peau('#eeeeea', deux ? 8.4 : 5.4, 18), true, 0.03); return M; }
    charge.add(tube(ru, 2.6, t, t + 2.4, blanc), tube(2.55, 2.55, t + 2.4, t + 6.4, blanc), profil([[2.52, t + 6.4], [1.3, t + 9.6], [0.8, t + 10], [0.01, t + 10]], uni('#c9ccd0', 0.35, 0.5), 44)); tour(1.6, t + 9.4, l.height - t - 9.4, '#eceeee'); return M;
  }
  if (l.id === 'starship') {
    const acier = (h: number, d?: Peau['dessin']) => peau('#b7bcc2', 9, h, { rug: 0.27, met: 0.92, sale: 0.16, givre: h > 60 ? [[7, 32], [36, 58]] : [[6, 15], [17, 27]], suie: h > 60 ? 9 : 0, dessin: (g, w, H, q) => { g.fillStyle = 'rgb(0 0 0 / .13)'; for (let k = 0; k < h; k += 1.83) g.fillRect(0, k * q, w, 0.05 * q); d?.(g, w, H, q); } });
    e0.add(tube(4.5, 4.5, 1.6, 68, acier(66)), tube(4.5, 4.5, 68, 71, maille(new T.BoxGeometry(), gris).material as T.Material, true)); grappe(e0, [...rond(20, 3.95), ...rond(10, 2.5, 0.2), ...rond(3, 0.95)], 0, 0.62, 1.9); jet(0, 4.3, 'ch4');
    for (let i = 0; i < 4; i++) { const a = [0.5, 2.64, 3.64, 5.78][i]; const f = new T.Group(); f.add(maille(grille(3, 2.6, 0.45, 0.42).rotateZ(-PI / 2), titane)); f.position.set(Math.cos(a) * 5.4, 66, Math.sin(a) * 5.4); f.rotation.y = -a; e0.add(f); }
    for (const a of [1.2, 1.94, 4.34, 5.08]) e0.add(boite(1.1, 12, 0.7, gris, Math.sin(a) * 4.6, 8, Math.cos(a) * 4.6, a));
    // Le vaisseau : une face nue, l'autre couverte de 18 000 tuiles noires.
    const h1 = 51; const tu = (g: G2, w: number, H: number, q: number) => { g.fillStyle = '#16171a'; g.fillRect(0, 0, w * 0.26, H); g.fillRect(w * 0.76, 0, w * 0.24, H); g.strokeStyle = 'rgb(70 74 82 / .5)'; g.lineWidth = 1; for (let k = 0; k < H; k += 0.5 * q) { g.beginPath(); g.moveTo(0, k); g.lineTo(w * 0.26, k); g.moveTo(w * 0.76, k); g.lineTo(w, k); g.stroke(); } };
    e1.add(profil([[4.5, 72], [4.5, 107], ...ogive(4.5, 107, l.height - 107).slice(1)], acier(h1, tu), 64)); grappe(e1, [...rond(3, 2.7, 0.3), ...rond(3, 0.95)], 71, 0.95, 2.4, froid); jet(1, 3, 'ch4');
    const tn = uni('#1b1c1f', 0.7); for (const k of [-1, 1]) { e1.add(aile([[4.3, 73], [8.6, 74], [8.6, 80], [4.4, 87]], 0.5, tn, k > 0 ? -0.22 : PI + 0.22), aile([[3.6, 111], [6.6, 110.5], [6.4, 114], [3.1, 117.5]], 0.4, tn, k > 0 ? -0.3 : PI + 0.3)); }
    M.large = 12; return M;
  }
  if (l.id === 'newglenn') {
    const m = peau('#edeff1', 7, 54, { givre: [[28, 46]], suie: 5, dessin: (g, w, H, q) => { mots(g, w, H, q, 'NEW GLENN', 3, 18, '#1f56b8'); bande(g, w, H, q, 0, 2, '#2c3036'); } });
    e0.add(tube(3.5, 3.5, 3, y[1] + 2.8, m), tube(3.7, 3.5, 1.6, 3, noir)); grappe(e0, [[0, 0], ...rond(6, 2.25)], 0, 0.95, 2.6); jet(0, 3.1, 'ch4');
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + PI / 4; e0.add(aile([[3.4, 51], [6.2, 51.6], [6.2, 54], [3.4, 57]], 0.35, blanc, a)); } for (const k of [0, PI]) e0.add(aile([[3.3, 3], [6.4, 3], [5.2, 9], [3.4, 17]], 0.5, blanc, k)); for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + 0.5; e0.add(boite(0.7, 9, 0.5, noir, Math.sin(a) * 3.6, 6.6, Math.cos(a) * 3.6, a)); }
    grappe(e1, [[-1.5, 0], [1.5, 0]], y[1], 1.25, 2.8, froid); e1.add(tube(3.5, 3.5, y[1] + 2.8, y[2], peau('#edeff1', 7, s1.h - 2.8))); jet(1, 2.6, 'h2'); coiffe(7, 7, y[2], l.height - y[2], peau('#f3f5f6', 7, 22, { dessin: (g, w, H, q) => { g.fillStyle = '#1f56b8'; g.fillRect(w * 0.46, H - 13 * q, w * 0.08, 4 * q); } }), true, 0.02); return M;
  }
  if (l.id === 'energia') {
    const m = peau('#d9dbd6', 7.75, 52, { rug: 0.7, givre: [[30, 46]], suie: 4, dessin: (g, w, H, q) => { mots(g, w, H, q, 'ЭНЕРГИЯ', 2.6, 24, '#a3231c'); bande(g, w, H, q, 0, 3, '#5b5e62'); bande(g, w, H, q, 14, 17, '#c3c5be'); } });
    e0.add(profil([[3.875, 4], [3.875, 48], [3.4, 52], [2, 56.4], [0.6, 58.4], [0.01, 58.8]], m, 60)); grappe(e0, rond(4, 2.2, PI / 4), 0, 1.2, 4); jet(0, 3.1, 'h2');
    const mb = peau('#d9dbd6', 3.92, 36, { givre: [[17, 29]], suie: 4, dessin: (g, w, H, q) => { bande(g, w, H, q, 20, 24, '#6b7069'); bande(g, w, H, q, 0, 2.5, '#5b5e62'); } });
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new T.Group(); g.add(profil([[1.96, 3], [1.96, 31.5], [1.4, 35.5], [0.3, 39], [0.01, 39.5]], mb, 44)); grappe(g, rond(4, 0.95, PI / 4), 0, 0.68, 2.8); booster(g, a * 5.5, c * 2.15, 1.7, 'kero'); }
    // La charge voyage sur le côté, comme la station Polious en 1987.
    charge.add(profil([[1.2, 9], [2.05, 11], [2.05, 40], [1.6, 43.4], [0.6, 45.6], [0.01, 46]], peau('#1c1d20', 4.1, 36, { rug: 0.6 }), 44)); charge.position.z = 6.1; charge.add(boite(0.5, 0.5, 2.4, gris, 0, 14, -2.6), boite(0.5, 0.5, 2.4, gris, 0, 36, -2.6)); return M;
  }
  // Tout lanceur sans maquette dessinée à la main : ses vraies proportions, au moins.
  l.stages.forEach((s, i) => { etages[i].add(tube(s.d / 2, s.d / 2, y[i] + 1, y[i + 1], peau(l.color, s.d, s.h))); cloche(etages[i], 0, y[i], 0, s.d * 0.3, 1.4); jet(i, s.d * 0.3, 'kero'); });
  coiffe(l.stages[dernier].d, l.stages[dernier].d, y[dernier + 1], Math.max(3, l.height - y[dernier + 1]), blanc); void s2; return M;
}
/** Rend la mémoire de la carte graphique. */
export function jette(o: T.Object3D) {
  o.traverse((q) => { const m = q as T.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const k of [m.material].flat() as T.MeshStandardMaterial[]) { k.map?.dispose(); /* Le métal des tuyères est partagé : le libérer coupe le lien vers l'ancienne scène, il se renvoie seul à la suivante. */ k.bumpMap?.dispose(); k.roughnessMap?.dispose(); k.dispose(); } });
}
/** Un ciel de studio, juste pour que le métal ait quelque chose à refléter. */
export function reflets(r: T.WebGLRenderer, haut = '#9db8d6', bas = '#4a463e') {
  const s = new T.Scene(); const g = new T.SphereGeometry(10, 24, 16); const p = g.attributes.position; const c = new Float32Array(p.count * 3); const [a, b] = [new T.Color(haut), new T.Color(bas)]; const q = new T.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / 6 + 0.5)); q.copy(b).lerp(a, k); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const l = new T.Mesh(new T.BoxGeometry(2, 5, 4), new T.MeshBasicMaterial({ color: new T.Color(7, 6.6, 6) })); l.position.set(7, 4, 4); s.add(l);
  const pm = new T.PMREMGenerator(r); const t = pm.fromScene(s, 0.03).texture; pm.dispose(); g.dispose(); return t;
}
