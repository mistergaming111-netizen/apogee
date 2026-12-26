import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Coupe, Tenue } from '../lib/tenues';
import { Atelier, type P3 } from './maquettes';
import { VERRE } from './parure';

/**
 * Les pièces du scaphandre, selon la coupe et les modules choisis. La même garde-robe habille la personne à pied et celle au volant.
 * Une unité vaut un mètre, +z devant, +x à gauche. Chaque pièce a son origine sur son articulation.
 */
const [TOILE, SAC, SOMBRE, ALU, ROUGE, GANT, COQUE, DORE] = ['#e6e5e0', '#d6d5cf', '#2c2f36', '#b9bec6', '#b8202c', '#5b5e64', '#e9e9e6', '#f0bb45'];
/** Plaques rigides, et ruban de couleur. Teintes réservées : `parure.ts` les repeint. */
const [PLAQUE, RUBAN] = ['#dcdedd', '#b8212d']; const COUTURE = '#c4c2ba';
const H = Math.PI / 2;
/** Aluminium anodisé rouge et bleu : à droite et à gauche, comme sur les vraies combinaisons, pour ne jamais inverser un gant ou un tuyau. */
const [ANO_R, ANO_B, JOINT, LENTILLE, AMBRE] = ['#b5232e', '#2a55ad', '#26282c', '#56728a', '#e8a23a'];
/** Une vraie sangle : un ruban plat et tissé qui suit une courbe et reste plaqué sur le corps. `o` : le centre dont il s'écarte. */
export function ruban3(p: P3[], w: number, e: number, o: P3 = [0, 0.33, 0], n = p.length * 9) {
  const cv = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q))); const C = new T.Vector3(...o); const v: number[] = []; const ix: number[] = []; const [d, u, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let i = 0; i <= n; i++) { const q = cv.getPointAt(i / n); d.copy(cv.getTangentAt(i / n)); u.copy(q).sub(C); u.addScaledVector(d, -u.dot(d)).normalize(); c.crossVectors(d, u).normalize(); for (const [a, b] of [[-1, 0], [-1, 1], [1, 1], [1, 0]]) v.push(q.x + c.x * a * w * 0.5 + u.x * b * e, q.y + c.y * a * w * 0.5 + u.y * b * e, q.z + c.z * a * w * 0.5 + u.z * b * e); if (i < n) for (let k = 0; k < 4; k++) { const [m, l] = [i * 4 + k, i * 4 + ((k + 1) % 4)]; ix.push(m, l, m + 4, l, l + 4, m + 4); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); g.setIndex(ix); const x = g.toNonIndexed(); x.computeVertexNormals(); return x;
}
/** Une bague tournante : deux lèvres d'aluminium usiné, la gorge anodisée entre elles, et sa couronne de vis. */
const bague = (a: Atelier, r: number, y: number, col: string, h = 0.026, vis = 12) => { for (const s of [-1, 1]) a.add(tour([[r * 0.95, 0.004], [r * 1.045, 0.0036], [r * 1.065, 0], [r * 1.045, -0.0036], [r * 0.95, -0.004]], 44), ALU, [0, y + s * h * 0.5, 0], [0, 0, 0], 0.7); a.add(tour([[r * 0.96, h * 0.5], [r * 1.03, h * 0.42], [r * 1.03, -h * 0.42], [r * 0.96, -h * 0.5]], 44), col, [0, y, 0], [0, 0, 0], 0.6); for (let i = 0; i < vis; i++) { const w = (i / vis) * Math.PI * 2; a.cyl(0.0028, 0.0028, 0.004, ALU, [Math.sin(w) * r * 1.036, y, Math.cos(w) * r * 1.036], [H, 0, -w], 0.7, 6); } };
/** Un petit interrupteur à levier entre deux arceaux de garde. */
export const levier = (a: Atelier, x: number, y: number, z: number, haut = true) => { a.cyl(0.0056, 0.0062, 0.005, ALU, [x, y, z], [H, 0, 0], 0.6, 6).bar([x, y, z], [x, y + (haut ? 0.007 : -0.007), z + 0.0135], 0.0024, ALU).add(new T.SphereGeometry(0.0037, 8, 6), '#d4d8de', [x, y + (haut ? 0.007 : -0.007), z + 0.0135], [0, 0, 0], 0.6); for (const s of [-1, 1]) a.add(new T.TorusGeometry(0.0105, 0.0014, 6, 14, Math.PI), SOMBRE, [x + s * 0.0098, y, z], [0, H, H], 0.3); };
/** Une sangle fermée par une boucle en métal, autour d'un membre de rayon r. `w` : où se trouve la boucle. */
const boucle = (a: Atelier, r: number, y: number, w: number, h = 0.022) => { const [s, c] = [Math.sin(w), Math.cos(w)]; a.add(new T.CylinderGeometry(r, r, h, 40, 1, true), '#b9b8b2', [0, y, 0], [0, 0, 0], 0).box([h * 1.7, h * 1.35, 0.005], ALU, [s * (r + 0.002), y, c * (r + 0.002)], [0, w, 0], 0.6).box([h * 0.95, h * 0.8, 0.007], SOMBRE, [s * (r + 0.002), y, c * (r + 0.002)], [0, w, 0], 0.3).box([h * 0.7, h * 2.1, 0.004], '#b9b8b2', [s * (r + 0.004), y - h * 1.1, c * (r + 0.004)], [0.1, w, 0], 0); };
/** Une pièce de toile rembourrée : bords fondus, dessus bombé, cintrée sur le membre qui la porte. */
const gonfle = (w: number, h: number, e: number, cintre = 0.11, n = 0.34) => { const g = new T.SphereGeometry(1, 36, 22).rotateY(-Math.PI / 2); g.deleteAttribute('uv'); const f = mergeVertices(g, 1e-4); const p = f.attributes.position; const q = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const X = (q(x, n) * w) / 2; const Y = (q(y, n) * h) / 2; p.setXYZ(i, X, Y, (q(z, 0.7) * e) / 2 - (X * X) / (2 * cintre)); } f.computeVertexNormals(); f.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(p.count * 2), 2)); return f; };
/** Un genou matelassé : boudins cousus qui s'effacent vers les côtés, sans bord franc. */
const matelas = (r: number, h: number, l: number, e: number, rangs: number) => { const [A, B] = [30, 36]; const p: number[] = []; const ix: number[] = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const [u, v] = [(i / A) * 2 - 1, (j / B) * 2 - 1]; const bord = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 5)) * Math.sqrt(Math.max(0, 1 - Math.abs(v) ** 8)); const d = r - 0.003 + (0.003 + e * (0.55 + 0.45 * Math.sqrt(Math.abs(Math.sin(((v + 1) / 2) * rangs * Math.PI))))) * bord; const w = (u * l) / 2; p.push(Math.sin(w) * d, (v * h) / 2, Math.cos(w) * d); if (i < A && j < B) { const o = j * (A + 1) + i; ix.push(o, o + 1, o + A + 1, o + 1, o + A + 2, o + A + 1); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
/** Une poche à soufflet : corps, rabat, ourlet piqué et deux pressions. */
const poche = (a: Atelier, w: number, h: number, at: P3, rot: P3, col = '#c9c8c2') => { const b = new Atelier(); const plat = (t: number) => (t * w) ** 2 / 0.22; b.add(gonfle(w, h, 0.034), col, [0, 0, 0], [0, 0, 0], 0).add(gonfle(w * 1.05, h * 0.38, 0.014), col, [0, h * 0.33, 0.0145], [0.05, 0, 0], 0); const fil = (y: number, z: number, l: number) => b.add(new T.TubeGeometry(new T.CatmullRomCurve3([-0.5, -0.25, 0, 0.25, 0.5].map((t) => new T.Vector3(t * l * w, y, z - plat(t * l)))), 14, 0.0013, 5), COUTURE, [0, 0, 0], [0, 0, 0], 0); fil(h * 0.19, 0.0215, 0.92); fil(-h * 0.36, 0.0165, 0.84); for (const s of [-1, 1]) b.cyl(0.0055, 0.0055, 0.004, ALU, [s * w * 0.32, h * 0.23, 0.0225 - plat(0.32)], [H, 0, 0], 0.7, 14); a.g.push(b.end().applyMatrix4(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(1, 1, 1)))); };

/** Longueurs du squelette : cuisse, tibia jusqu'à la cheville, bras. Hauteur de la semelle sous la cheville. */
export const OS = { cuisse: 0.44, tibia: 0.41, bras: 0.29, semelle: 0.105, taille: 0.12 };
interface Gabarit { torse: number; bassin: number; cuisse: [number, number]; tibia: [number, number]; bras: [number, number]; avant: [number, number]; /** Écart des épaules. */ ep: number; /** Hauteur du col au-dessus des hanches. */ cou: number; tete: number; /** Force des bourrelets de la toile. */ pli: number }
export const GABARITS: Record<Coupe, Gabarit> = {
  apollo: { torse: 0.225, bassin: 0.192, cuisse: [0.112, 0.094], tibia: [0.096, 0.078], bras: [0.09, 0.076], avant: [0.076, 0.062], ep: 0.265, cou: 0.585, tete: 1, pli: 1 },
  lourde: { torse: 0.243, bassin: 0.204, cuisse: [0.124, 0.104], tibia: [0.105, 0.087], bras: [0.1, 0.083], avant: [0.083, 0.067], ep: 0.29, cou: 0.605, tete: 1.1, pli: 0.9 },
  legere: { torse: 0.193, bassin: 0.166, cuisse: [0.094, 0.077], tibia: [0.077, 0.063], bras: [0.074, 0.061], avant: [0.062, 0.052], ep: 0.232, cou: 0.56, tete: 0.93, pli: 0.55 },
  exo: { torse: 0.25, bassin: 0.212, cuisse: [0.13, 0.116], tibia: [0.117, 0.1], bras: [0.108, 0.096], avant: [0.095, 0.079], ep: 0.312, cou: 0.59, tete: 1.04, pli: 1.1 },
  vanguard: { torse: 0.21, bassin: 0.176, cuisse: [0.102, 0.083], tibia: [0.088, 0.069], bras: [0.082, 0.067], avant: [0.07, 0.058], ep: 0.272, cou: 0.58, tete: 0.99, pli: 0.3 },
};
/** Écart des hanches. */
export const hanche = (g: Gabarit) => g.bassin * 0.6;
const piece = (f: (a: Atelier) => void) => { const a = new Atelier(); f(a); return a.end(); };
/** Un profil tourné dont les arêtes restent vives : chaque angle est doublé, pour ne pas lisser la lumière d'une face à l'autre. */
export function tour(pts: [number, number][], seg = 40, debut = 0, long = Math.PI * 2) {
  return new T.LatheGeometry(pts.flatMap(([x, y], i) => { const v = () => new T.Vector2(Math.max(1e-4, x), y); return i && i < pts.length - 1 ? [v(), v()] : [v()]; }), seg, debut, long);
}
/** Une plaque galbée, posée à la distance `r` de l'axe : `l` radians de large, face avant biseautée. */
const galbe = (r: number, h: number, l: number, e = 0.016, b = 0.012, k = 1) => tour([[r * k, -h / 2], [(r + e) * k, -h / 2 + b], [r + e, h / 2 - b], [r, h / 2]], 26, -l / 2, l);

/** Un corps lissé entre des tranches horizontales : hauteur, demi-largeur, demi-profondeur, décalage vers l'avant. Les tranches sont des ovales un peu carrés, comme un vêtement rempli. */
function corps(a: Atelier, tr: [number, number, number, number][], n = 0.88, S = 48, N = 40, col = TOILE) {
  const c = tr.map(([y, x, z, d]) => new T.Vector4(x, z, d, y)); const lit = (t: number) => { const u = t * (c.length - 1); const i = Math.min(c.length - 2, Math.floor(u)); const f = u - i; const [p0, p1, p2, p3] = [c[Math.max(0, i - 1)], c[i], c[i + 1], c[Math.min(c.length - 1, i + 2)]]; const h = (k: 'x' | 'y' | 'z' | 'w') => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * f ** 3); return [h('x'), h('y'), h('z'), h('w')]; };
  const p: number[] = []; const ix: number[] = []; for (let j = 0; j <= N; j++) { const [x, z, d, y] = lit(j / N); for (let i = 0; i <= S; i++) { const w = (i / S) * Math.PI * 2; const [q, o] = [Math.sin(w), Math.cos(w)]; p.push(Math.sign(q) * Math.abs(q) ** n * x, y, Math.sign(o) * Math.abs(o) ** n * z + d); if (i < S && j < N) { const k = j * (S + 1) + i; ix.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return a.add(g, col, [0, 0, 0], [0, 0, 0], 0);
}
/** Ce que fait la main : relâchée, fermée sur une poignée, ou posée à plat. */
export type Prise = 0 | 1 | 2;
/** Le creux de la main fermée, dans le repère de l'avant-bras : c'est là que passe la poignée, parallèle à z. */
const CREUX = { x: 0.028, y: -0.345 };
/** Une main gantée. `s` : côté du dos de la main. Les doigts se plient vers l'intérieur, phalange par phalange ; l'index est du côté du pouce. */
function main(a: Atelier, s: number, prise: Prise) {
  const p = new Atelier(); corps(p, [[-0.252, 0.027, 0.031, 0], [-0.272, 0.025, 0.033, 0], [-0.294, 0.025, 0.04, 0.002], [-0.318, 0.0225, 0.0435, 0.002], [-0.338, 0.019, 0.0425, 0.001], [-0.352, 0.0135, 0.038, 0], [-0.358, 0.003, 0.03, 0]], 0.84, 28, 20, GANT); a.g.push(p.end().translate(s * 0.007, 0, 0));
  const plis = [[0.38, 0.52, 0.36], [0.95, 1.25, 0.9], [0.1, 0.2, 0.14]][prise];
  for (let k = 0; k < 4; k++) {
    const l = [0.8, 0.97, 1.05, 0.95][k]; let [x, y, w] = [s * 0.005, -0.346 - [0, 0.005, 0.007, 0.003][k], 0]; const z0 = -0.0325 + k * 0.0222; let z = z0;
    a.add(new T.SphereGeometry(0.0142, 14, 10), GANT, [x + s * 0.003, y, z], [0, 0, 0], 0);
    [0.038, 0.029, 0.021].forEach((d, i) => {
      // Relâchée, la main se ferme un peu plus du côté du petit doigt.
      w += plis[i] * (prise === 0 ? 1.22 - k * 0.13 : 1); const e = [0.0126, 0.0118, 0.011][i]; const [x1, y1, z1] = [x - s * Math.sin(w) * d * l, y - Math.cos(w) * d * l, z + (prise === 1 ? 0 : (k - 1.5) * 0.0011)];
      a.bar([x, y, z], [x1, y1, z1], e, GANT).add(new T.SphereGeometry(e * 1.03, 14, 10), i === 2 ? '#4a6386' : GANT, [x1, y1, z1], [0, 0, 0], 0);
      // Le pli de caoutchouc à chaque jointure.
      a.add(new T.TorusGeometry(e * 1.0, 0.0019, 5, 16).rotateX(H).rotateZ(-s * w), '#3a3d42', [x + (x1 - x) * 0.16, y + (y1 - y) * 0.16, z], [0, 0, 0], 0); [x, y, z] = [x1, y1, z1];
    });
  }
  const pouce: P3[] = prise === 1 ? [[-0.004, -0.284, 0.03], [-0.03, -0.31, 0.049], [-0.05, -0.336, 0.046], [-0.053, -0.358, 0.04]] : prise === 2 ? [[0, -0.284, 0.03], [-0.008, -0.31, 0.058], [-0.013, -0.336, 0.071], [-0.016, -0.356, 0.075]] : [[-0.002, -0.284, 0.03], [-0.018, -0.312, 0.051], [-0.028, -0.34, 0.056], [-0.036, -0.362, 0.054]];
  const q = pouce.map(([x, y, z]): P3 => [x * s, y, z]); a.add(new T.SphereGeometry(0.019, 16, 12), GANT, q[0], [0, 0, 0], 0); for (let i = 0; i < 3; i++) { const e = [0.0165, 0.0138, 0.0124][i]; a.bar(q[i], q[i + 1], e, GANT).add(new T.SphereGeometry(e * 1.02, 14, 10), i === 2 ? '#4a6386' : GANT, q[i + 1], [0, 0, 0], 0); }
  // Paume renforcée : un gousset de caoutchouc, trois bourrelets d'adhérence et la barre qui l'empêche de gonfler.
  { const m = new Atelier(); corps(m, [[-0.338, 0.003, 0.03, 0], [-0.328, 0.008, 0.036, 0], [-0.305, 0.009, 0.036, 0], [-0.287, 0.003, 0.026, 0]], 0.8, 24, 12, JOINT); a.g.push(m.end().translate(-s * 0.0155, 0, 0)); for (let i = 0; i < 3; i++) a.bar([-s * 0.0245, -0.332 + i * 0.013, -0.027], [-s * 0.0245, -0.332 + i * 0.013, 0.027], 0.0026, '#3a3d42'); }
  // Dos de la main : coque souple cousue, et la sangle de serrage avec sa boucle.
  const dosse = new Atelier(); corps(dosse, [[-0.334, 0.004, 0.02, 0], [-0.33, 0.009, 0.031, 0], [-0.31, 0.012, 0.034, 0], [-0.29, 0.011, 0.031, 0], [-0.284, 0.004, 0.022, 0]], 0.8, 24, 12, '#c9c8c2'); a.g.push(dosse.end().translate(s * 0.025, 0, 0));
  a.add(new T.TorusGeometry(1, 0.13, 6, 32).scale(0.0285, 0.0365, 0.028).rotateX(H), '#3a3d42', [s * 0.006, -0.276, 0], [0, 0, 0], 0).box([0.006, 0.016, 0.022], ALU, [s * 0.036, -0.276, 0], [0, 0, 0], 0.6);
}
const lissee = (x: number) => Math.min(1, x * 1.7);
/** Un membre qui descend de l'articulation : la toile gonflée fait des bourrelets et se resserre au bout. */
function membre(a: Atelier, long: number, [r, fin]: [number, number], plis: number, force: number, muscle = 0) {
  // Les soufflets se serrent aux deux articulations, par vagues rondes séparées de creux vifs ; au milieu, la toile est lisse et cousue.
  const N = 132; const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; const k = r + (fin - r) * t; const bout = lissee(Math.max(0, 1 - Math.min(t, 1 - t) / 0.27)); const vague = Math.abs(Math.sin(t * long * 118)) ** 0.62; return new T.Vector2(k * (0.94 + 0.09 * Math.sin(Math.PI * t) + 0.012 * force * Math.sin(t * plis * 6.283) + 0.082 * force * bout * (vague - 0.62)), -t * long); }).reverse();
  // Couture surjetée le long du membre, et deux ourlets de part et d'autre du soufflet.
  for (const w of [2.5, -0.75]) { const l: P3[] = []; for (let i = 0; i <= 14; i++) { const q = pts[Math.round((i / 14) * N)]; l.push([Math.sin(w) * (q.x + 0.0006), q.y, Math.cos(w) * (q.x + 0.0006)]); } a.tuyau(l, 0.0021, COUTURE, 0); }
  for (const t of [0.285, 0.715]) { const q = pts[Math.round((1 - t) * N)]; a.add(new T.TorusGeometry(q.x + 0.0004, 0.0022, 5, 40), COUTURE, [0, q.y, 0], [H, 0, 0], 0); }
  const g = new T.LatheGeometry(pts, 44); /* Les plis ne sont jamais des anneaux parfaits : ils montent et descendent un peu autour du membre. */ { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / long; const u = Math.atan2(p.getX(i), p.getZ(i)); const b = Math.max(0, 1 - Math.min(t, 1 - t) / 0.27) * Math.min(1, Math.min(t, 1 - t) * 14); p.setY(i, p.getY(i) + 0.0042 * b * (Math.sin(2 * u + 0.7) + 0.5 * Math.sin(5 * u + t * 30))); } g.computeVertexNormals(); } if (muscle) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = -p.getY(i) / long; p.setZ(i, p.getZ(i) * (1 + 0.05 * Math.sin(Math.PI * t)) + muscle * Math.sin(Math.PI * Math.min(1, t * 1.25))); } g.computeVertexNormals(); }
  a.add(g, TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(r * 0.995, 28, 18), TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(fin * 0.93, 20, 14), TOILE, [0, -long, 0], [0, 0, 0], 0);
  // Au-dessus de l'articulation, le soufflet continue en éventail : plié, le membre montre des plis et jamais une boule lisse.
  // Une seule peau : les plis ondulent autour du membre, s'aplatissent et se perdent vers le sommet.
  if (force > 0.4) { const d = new T.SphereGeometry(1, 56, 64, 0, Math.PI * 2, 0, H * 1.02); const p = d.attributes.position; const v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const w = Math.asin(Math.min(1, Math.max(-1, v.y))); const u = Math.atan2(v.x, v.z); const o = w + (0.05 * Math.sin(2 * u + 0.7) + 0.022 * Math.sin(5 * u + 2)) * Math.min(1, w * 3); const k = Math.abs(Math.sin(o * 11.5)) ** 0.6 - 0.62; v.multiplyScalar(r * (1.0 + 0.085 * force * k * (1 - lissee(Math.min(1, w / 1.15))) * (0.85 + 0.25 * Math.sin(u * 3 + w * 4)))); p.setXYZ(i, v.x, v.y, v.z); } d.computeVertexNormals(); a.add(d, TOILE, [0, 0, 0], [0, 0, 0], 0); }
  // Deux câbles gainés retiennent le soufflet de chaque côté.
  if (force > 0.4) for (const s of [-1, 1]) for (const [t0, t1] of [[0.02, 0.27], [0.73, 0.98]]) a.bar([s * r * 1.02 * (1 + (fin / r - 1) * t0), -t0 * long, 0], [s * r * 1.02 * (1 + (fin / r - 1) * t1), -t1 * long, 0], 0.0032, '#b9b8b2');
}
/** Le ruban de couleur d'un membre. `s` : côté extérieur. */
function ruban(a: Atelier, q: Tenue, [r, fin]: [number, number], long: number, a0: number, s: number, muscle = 0) {
  const k = (t: number) => (r + (fin - r) * t) * 1.082; const cercle = (t: number, h: number) => a.add(new T.CylinderGeometry(k(t), k(t) * 0.995, h, 44, 1, true).scale(1, 1, muscle ? 1.05 : 1), RUBAN, [0, -long * t, muscle * Math.sin(Math.PI * Math.min(1, t * 1.25))], [0, 0, 0], 0);
  if (q.bande === 'commandant') cercle(a0, 0.055);
  else if (q.bande === 'double') { cercle(a0 - 0.07, 0.022); cercle(a0 + 0.07, 0.022); }
  else if (q.bande === 'laterale') a.box([0.014, long * 0.74, 0.034], RUBAN, [s * k(0.5) * 0.98, -long * 0.5, 0], [0, 0, s * Math.atan((r - fin) / long) * -1], 0);
  else if (q.bande === 'chevrons') for (const t of [a0 - 0.1, a0 + 0.08]) {
    // Un « V » de tissu sur le côté extérieur : la pointe en bas, les branches qui remontent vers l'avant et l'arrière.
    const [N, h] = [20, 0.013]; const p: number[] = []; const ix: number[] = []; for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1; const w = u * 1.05; const y = -long * t - 0.022 + 0.05 * Math.abs(u); const R = k(t) * 1.004; for (const e of [h, -h]) p.push(Math.cos(w) * R * s, y + e, Math.sin(w) * R * s); if (i < N) { const o = i * 2; ix.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); a.add(g, RUBAN, [0, 0, 0], [0, 0, 0], 0);
  }
}
/** Une articulation mécanique : un disque, sa vis, et le bras qui la relie. */
const pivot = (a: Atelier, x: number, y: number, z: number, r: number) => { const s = Math.sign(x); a.add(tour([[0, 0.014], [r * 0.82, 0.014], [r, 0.006], [r, -0.014], [0, -0.014]], 28), SOMBRE, [x, y, z], [0, 0, -s * H], 0.4).cyl(r * 0.42, r * 0.42, 0.036, ALU, [x, y, z], [0, 0, H], 0.6, 6); };

/** Les réserves d'air portées au dos : leur épaisseur décide d'où sortent les jets et l'antenne. */
const DOS = { compact: { haut: 0.62, z: 0.04 }, plss: { haut: 0.845, z: 0.09 }, double: { haut: 0.9, z: 0.1 } };
const dos = (q: Tenue) => { const g = GABARITS[q.coupe]; return { z: -g.torse - DOS[q.dos].z, haut: DOS[q.dos].haut }; };
/** Points remarquables du buste, dans le repère de la taille. */
export function reperes(q: Tenue) {
  const g = GABARITS[q.coupe]; const d = dos(q); const y = (h: number) => h - OS.taille; const col = q.dos === 'double' ? 0.37 : 0.31;
  return { cou: [0, y(g.cou), 0] as P3, epaule: [g.ep, y(g.cou - 0.115), 0] as P3, antenne: [q.antenne === 'parabole' ? 0 : 0.17, y(d.haut), d.z - 0.02] as P3, balise: [-0.14, y(d.haut + 0.035), d.z] as P3, sangle: [0, y(0.12), d.z - 0.1] as P3, jets: [-1, 1].map((s): P3 => [s * col, y(0.08), d.z - 0.02]) };
}
function sac(a: Atelier, q: Tenue) {
  const { z, haut } = dos(q); const t: P3 = [0.02, 0, 0]; const f = z - 0.111;
  if (q.dos === 'plss') a.box([0.48, 0.66, 0.21], SAC, [0, 0.33, z], t, 0, 0.3).box([0.46, 0.17, 0.2], SAC, [0, 0.76, z], t, 0, 0.34).box([0.485, 0.012, 0.214], '#9b9b97', [0, 0.665, z - 0.005], t, 0).box([0.2, 0.3, 0.012], '#cbcac4', [-0.09, 0.32, f], t, 0).box([0.12, 0.1, 0.014], ALU, [0.14, 0.46, f], t, 0.3).box([0.12, 0.06, 0.012], ROUGE, [0.14, 0.27, f], t, 0), [0.07, 0.6].forEach((y) => { a.box([0.486, 0.024, 0.004], '#b9b8b2', [0, y, f - 0.0005], t, 0); for (const x of [-0.12, 0.12]) a.box([0.036, 0.034, 0.008], ALU, [x, y, f - 0.002], t, 0.6); }), [-0.05, 0.02, 0.09].forEach((x) => a.cyl(0.017, 0.019, 0.022, ALU, [x + 0.06, 0.035, f + 0.004], [H, 0, 0], 0.6, 20).cyl(0.01, 0.01, 0.03, SOMBRE, [x + 0.06, 0.035, f + 0.002], [H, 0, 0], 0.3, 12)), a.box([0.15, 0.035, 0.004], '#a9adb4', [-0.09, 0.4, f - 0.007], t, 0.4).tuyau([[-0.2, 0.02, z + 0.02], [-0.15, -0.035, z], [0.08, -0.04, z], [0.18, 0.02, z + 0.02]], 0.011, '#b7b8b6');
  if (q.dos === 'plss') {
    // Le sublimateur qui refroidit la combinaison : une grille à lames. Puis les vis des capots, les étiquettes, les poignées et la lame d'antenne.
    a.box([0.16, 0.088, 0.01], ALU, [-0.09, 0.76, f + 0.004], t, 0.4); for (let i = 0; i < 9; i++) a.box([0.144, 0.0036, 0.012], '#1d1e22', [-0.09, 0.725 + i * 0.0088, f - 0.002], [0.5, 0, 0], 0.2);
    for (const [cx, cy, w, h] of [[0.14, 0.46, 0.1, 0.082], [-0.09, 0.32, 0.18, 0.28], [-0.09, 0.76, 0.148, 0.078]]) for (const u of [-1, 1]) for (const v of [-1, 1]) a.cyl(0.0042, 0.0042, 0.005, ALU, [cx + (u * w) / 2, cy + (v * h) / 2, f - 0.0075], [H, 0, 0], 0.7, 6);
    for (let i = 0; i < 5; i++) a.box([0.075 - (i % 3) * 0.016, 0.0034, 0.001], SOMBRE, [0.14 - (i % 3) * 0.006, 0.486 - i * 0.012, f - 0.0076], t, 0); for (let i = 0; i < 3; i++) a.box([0.07 - i * 0.014, 0.004, 0.001], '#e8e6e2', [0.14, 0.283 - i * 0.012, f - 0.0066], t, 0);
    a.add(new T.TorusGeometry(0.045, 0.0065, 8, 26, Math.PI).scale(1, 0.62, 1), JOINT, [0.1, 0.846, z], [0, 0, 0], 0.2).cyl(0.019, 0.021, 0.026, ANO_R, [0.15, 0.735, f + 0.002], [H, 0, 0], 0.6, 8).cyl(0.03, 0.03, 0.006, ALU, [0.15, 0.735, f + 0.006], [H, 0, 0], 0.6, 28).tuyau([[0.15, 0.735, f - 0.012], [0.19, 0.72, f - 0.02], [0.215, 0.66, f - 0.006], [0.215, 0.6, f + 0.01]], 0.0065, JOINT);
    if (q.antenne === 'aucune') a.box([0.03, 0.02, 0.03], SOMBRE, [-0.17, 0.852, z], t, 0.3).bar([-0.17, 0.855, z], [-0.17, 1.16, z - 0.006], 0.0022, ALU).add(new T.SphereGeometry(0.0045, 10, 8), JOINT, [-0.17, 1.16, z - 0.006], [0, 0, 0], 0.2);
  }
  else if (q.dos === 'double') {
    // Deux réserves côte à côte sur un cadre, l'oxygène dessous et le bandeau radio au-dessus.
    for (const s of [-1, 1]) { a.box([0.255, 0.7, 0.23], SAC, [s * 0.142, 0.42, z - 0.01], t, 0, 0.26).box([0.17, 0.36, 0.014], '#cbcac4', [s * 0.142, 0.46, f - 0.022], t, 0).cyl(0.058, 0.058, 0.42, ALU, [s * 0.142, 0.03, z - 0.02], [0, 0, H], 0.6, 28).box([0.05, 0.05, 0.02], ROUGE, [s * 0.142, 0.18, f - 0.02], t, 0); for (const y of [0.2, 0.64]) a.box([0.26, 0.022, 0.24], SOMBRE, [s * 0.142, y, z - 0.012], t, 0.3); }
    a.box([0.42, 0.11, 0.17], SAC, [0, 0.845, z], t, 0, 0.3).box([0.2, 0.034, 0.012], SOMBRE, [0, 0.85, z - 0.088], t, 0.4).box([0.028, 0.72, 0.05], ALU, [0, 0.42, z - 0.1], t, 0.4);
  } else a.box([0.38, 0.5, 0.13], SAC, [0, 0.36, z], t, 0, 0.3).box([0.24, 0.12, 0.012], ALU, [0, 0.46, z - 0.07], t, 0.3).box([0.3, 0.02, 0.136], '#9b9b97', [0, 0.28, z], t, 0);
  // Le propulseur : deux colonnes de gaz froid de part et d'autre du sac, sur le modèle du SAFER de la Station.
  if (q.jetpack) for (const [x, y0] of reperes(q).jets) {
    const y = y0 + OS.taille; const s = Math.sign(x); a.box([0.12, 0.5, 0.16], SAC, [x, 0.4, z], t, 0.2, 0.3).cyl(0.043, 0.043, 0.36, ALU, [x, 0.42, z - 0.09], [0, 0, 0], 0.6, 24).cyl(0.045, 0.045, 0.02, SOMBRE, [x, 0.52, z - 0.09], [0, 0, 0], 0.3, 24).bar([s * 0.2, 0.52, z], [x, 0.52, z], 0.02, SOMBRE);
    a.add(tour([[0.02, 0.05], [0.03, 0.045], [0.052, -0.04], [0.046, -0.04], [0.024, 0.04]], 26), '#5a5e66', [x, y + 0.04, z], [0, 0, 0], 0.5);
    // Une manette au bout d'un bras, à portée de main.
    a.bar([x, 0.24, z + 0.05], [x + s * 0.02, 0.2, 0.2], 0.013, ALU).cyl(0.019, 0.022, 0.075, SOMBRE, [x + s * 0.02, 0.235, 0.2], [0.2, 0, 0], 0.2, 16);
  }
  if (q.balise) a.cyl(0.035, 0.04, 0.03, SOMBRE, [-0.14, haut + 0.01, z], [0, 0, 0], 0.3, 18).cyl(0.026, 0.03, 0.034, VERRE, [-0.14, haut + 0.038, z], [0, 0, 0], 1, 18);
  for (const s of [-1, 1]) { if (q.dos === 'plss') a.box([0.045, 0.66, 0.012], '#b9b8b2', [s * 0.2, 0.33, f + 0.002], t, 0); }
}
/** Le buste, posé sur la taille. */
export function tronc(q: Tenue) {
  const g = GABARITS[q.coupe]; const c = q.coupe; const r = g.torse; const e = r / 0.225; const t: P3 = [0.02, 0, 0]; const av = r * 0.955;
  const g0 = piece((a) => {
    const h = g.cou; // Taille cintrée, poitrine pleine, épaules qui tombent vers le col.
    corps(a, [[0.02, r * 0.85, r * 0.84, 0], [h * 0.16, r * 0.86, r * 0.88, 0.002], [h * 0.34, r * 0.93, r * 0.95, 0.002], [h * 0.52, r * 1.03, r * 0.97, 0], [h * 0.68, r * 1.09, r * 0.96, -0.002], [h * 0.8, r * 1.08, r * 0.9, -0.006], [h * 0.89, r * 0.94, r * 0.78, -0.008], [h * 0.96, r * 0.72, r * 0.66, -0.004], [h * 1.0, r * 0.56, r * 0.56, 0]]); sac(a, q); const z = dos(q).z;
    // Bretelles, du sac à la poitrine.
    for (const s of [-1, 1]) { a.add(ruban3([[s * 0.168 * e, 0.56, z + 0.09], [s * 0.166 * e, 0.572, z + 0.16], [s * 0.16 * e, 0.566, 0.03], [s * 0.148 * e, 0.505, av * 0.9], [s * 0.138 * e, 0.42, av + 0.004], [s * 0.132 * e, 0.3, av + 0.012]], 0.044, 0.005), '#b9b8b2', [0, 0, 0], [0, 0, 0], 0);
      // Sangle ventrale : elle ramène le bas du sac contre les reins, avec son réglage à échelle et son bout libre.
      a.add(ruban3([[s * 0.22, 0.13, z + 0.08], [s * (r + 0.006), 0.115, -0.04], [s * r * 0.86, 0.105, av * 0.58], [s * 0.075, 0.1, av * 0.93]], 0.03, 0.004, [0, 0.12, 0]), '#b9b8b2', [0, 0, 0], [0, 0, 0], 0).box([0.034, 0.04, 0.007], ALU, [s * 0.078, 0.1, av * 0.93 + 0.003], [0, s * 0.3, 0], 0.7).box([0.014, 0.022, 0.009], SOMBRE, [s * 0.078, 0.1, av * 0.93 + 0.003], [0, s * 0.3, 0], 0.3); }
    if (c !== 'vanguard') { for (let i = 0; i < 4; i++) a.add(new T.TorusGeometry(1, 0.052, 8, 60).scale(r * (0.838 - i * 0.004), r * (0.846 + i * 0.004), r), TOILE, [0, 0.014 + i * 0.02, 0], [H, 0, 0], 0); a.box([0.1, 0.022, 0.007], SAC, [-0.03, 0.51, av * 0.94], [-0.2, 0, 0], 0).box([0.066, 0.004, 0.009], SOMBRE, [-0.03, 0.51, av * 0.94], [-0.2, 0, 0], 0); }
    // Boîtier de commande sur la poitrine, raccords et tuyaux.
    const zb = av + 0.045; if (c === 'legere') a.box([0.17, 0.1, 0.07], SAC, [0, 0.37, av + 0.02], t, 0, 0.25).box([0.12, 0.035, 0.014], SOMBRE, [0, 0.425, av + 0.03], [-0.5, 0, 0], 0.6);
    else if (c !== 'vanguard') { for (let i = 0; i < 4; i++) a.cyl(0.0085, 0.0095, 0.016, i === 1 ? ROUGE : ALU, [-0.075 + i * 0.05, 0.44 + 0.012, zb + 0.012], [-0.5, 0, 0], 0.5, 16); const zf = zb + 0.0605;
      // Façade : l'afficheur et ses chiffres ambrés, trois leviers gardés, le sélecteur à crans, les plaques gravées et la purge.
      a.box([0.232, 0.132, 0.004], '#a9adb4', [0, 0.36, zf], t, 0.4).box([0.082, 0.03, 0.007], JOINT, [-0.062, 0.397, zf + 0.003], t, 0.3).box([0.074, 0.022, 0.008], '#101216', [-0.062, 0.397, zf + 0.0034], t, 0.9);
      for (let i = 0; i < 5; i++) if (i !== 2) for (const [dx, dy, l, v] of [[0, 0.0058, 0.0058, 0], [0, 0, 0.0058, 0], [0, -0.0058, 0.0058, 0], [0.0036, 0.0029, 0.0048, 1], [-0.0036, -0.0029, 0.0048, 1], [0.0036, -0.0029, 0.0048, 1]].slice(0, 3 + ((i * 2) % 4))) a.box(v ? [0.0013, l, 0.001] : [l, 0.0013, 0.001], AMBRE, [-0.088 + i * 0.013 + dx, 0.397 + dy, zf + 0.0078], t, 1);
      for (let i = 0; i < 3; i++) levier(a, 0.012 + i * 0.03, 0.396, zf + 0.003, i !== 1);
      a.cyl(0.0165, 0.0175, 0.004, JOINT, [0.076, 0.338, zf + 0.003], [H, 0, 0], 0.3, 28).cyl(0.011, 0.0125, 0.014, SOMBRE, [0.076, 0.338, zf + 0.009], [H, 0, 0], 0.3, 12).box([0.0024, 0.011, 0.002], '#e8e6e2', [0.076, 0.343, zf + 0.0165], t, 0.2); for (let i = 0; i < 9; i++) { const w = -2.2 + i * 0.55; a.box([0.0011, 0.0042, 0.001], SOMBRE, [0.076 + Math.sin(w) * 0.0205, 0.338 + Math.cos(w) * 0.0205, zf + 0.0024], [0, 0, -w], 0); }
      a.cyl(0.0125, 0.014, 0.012, ANO_R, [-0.088, 0.334, zf + 0.007], [H, 0, 0], 0.6, 8).cyl(0.0125, 0.014, 0.012, ANO_B, [-0.05, 0.334, zf + 0.007], [H, 0, 0], 0.6, 8).cyl(0.0052, 0.0052, 0.006, ALU, [-0.088, 0.334, zf + 0.0145], [H, 0, 0], 0.7, 6).cyl(0.0052, 0.0052, 0.006, ALU, [-0.05, 0.334, zf + 0.0145], [H, 0, 0], 0.7, 6);
      for (const [x, y, l] of [[-0.069, 0.3595, 0.05], [0.042, 0.375, 0.07], [0.012, 0.345, 0.05], [0.012, 0.338, 0.036], [0.012, 0.331, 0.044], [0.012, 0.324, 0.028]]) a.box([l, 0.0022, 0.0008], SOMBRE, [x, y, zf + 0.0024], t, 0);
      for (const s of [-1, 1]) a.box([0.012, 0.1, 0.05], '#cbcac4', [s * 0.13, 0.36, zb], t, 0, 0.2).add(new T.TorusGeometry(0.017, 0.0028, 7, 20, Math.PI), ALU, [s * 0.136, 0.36, zb], [0, 0, -s * H], 0.7); for (const [x, y] of [[-0.11, 0.415], [0.11, 0.415], [-0.11, 0.305], [0.11, 0.305]]) a.cyl(0.0042, 0.0042, 0.005, ALU, [x, y, zf + 0.002], [H, 0, 0], 0.6, 6); }
    if (c !== 'legere' && c !== 'vanguard') a.box([0.25, 0.15, 0.12], SAC, [0, 0.36, zb], t, 0, 0.25).box([0.17, 0.05, 0.02], SOMBRE, [0, 0.44, zb - 0.01], [-0.5, 0, 0], 0.6);
    for (const [dx, y, k] of [[-0.13, 0.21, ANO_R], [-0.05, 0.19, ANO_B], [0.05, 0.19, ANO_B], [0.13, 0.21, ANO_R]] as const) { if (c === 'legere' && Math.abs(dx) < 0.1) continue; const s = Math.sign(dx); const x = dx * e; const zr = av + 0.008 - x * x * 1.6; a.cyl(0.026, 0.026, 0.04, k, [x, y, zr], [H, 0, 0], 0.6, 24).cyl(0.031, 0.031, 0.012, ALU, [x, y, zr - 0.008], [H, 0, 0], 0.5, 18).tuyau([[x, y, zr + 0.014], [x + s * 0.08, y + 0.02, zr + 0.018], [s * (r + 0.034), y + 0.05, 0.05], [s * (r + 0.036), y + 0.085, z + 0.15], [s * 0.2, y + 0.1, z + 0.07]], 0.0165, '#b7b8b6'); { const cv = new T.CatmullRomCurve3([[x, y, zr + 0.014], [x + s * 0.08, y + 0.02, zr + 0.018], [s * (r + 0.034), y + 0.05, 0.05], [s * (r + 0.036), y + 0.085, z + 0.15], [s * 0.2, y + 0.1, z + 0.07]].map((p) => new T.Vector3(...(p as P3)))); for (let i = 1; i < 26; i++) { const o = cv.getPointAt(i / 26); const d = cv.getTangentAt(i / 26); const e2 = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), d)); a.add(new T.TorusGeometry(0.0163, 0.0022, 5, 14), '#a9aaa8', [o.x, o.y, o.z], [e2.x, e2.y, e2.z], 0.1); } a.cyl(0.024, 0.027, 0.03, ALU, [s * 0.212, y + 0.099, z + 0.098], [H, 0, s * 0.35], 0.6, 20); for (let i = 0; i < 6; i++) { const w = i * 1.0472; a.box([0.007, 0.007, 0.018], ALU, [x + Math.cos(w) * 0.03, y + Math.sin(w) * 0.03, zr + 0.002], [0, 0, w], 0.6); } } }
    // Harnais : boucles des bretelles, mousqueton, écusson, et la fermeture sous son rabat.
    if (c !== 'vanguard') { for (const s of [-1, 1]) a.box([0.05, 0.032, 0.008], ALU, [s * 0.137 * e, 0.455, av * 0.985 + 0.02], [-0.16, 0, 0], 0.7).box([0.03, 0.018, 0.011], SOMBRE, [s * 0.137 * e, 0.455, av * 0.985 + 0.02], [-0.16, 0, 0], 0.3).add(new T.TorusGeometry(0.013, 0.003, 6, 20), ALU, [s * 0.133 * e, 0.29, av + 0.034], [0, 0, 0], 0.7); }
    if (c === 'lourde') {
      // Plastron en deux coques, plaques de flanc et épaulières.
      for (const s of [-1, 1]) a.add(galbe(r + 0.004, 0.2, 0.62, 0.024), PLAQUE, [0, 0.47, 0], [0.02, s * 0.62, 0], 0.4).add(galbe(r * 1.02, 0.26, 0.8, 0.02), PLAQUE, [0, 0.3, 0], [0, s * H, 0], 0.4).add(new T.SphereGeometry(0.128, 30, 16, 0, Math.PI * 2, 0, 1.25).scale(1, 0.92, 1.06), PLAQUE, [s * (g.ep - 0.012), g.cou - 0.112, 0], [0, 0, -s * 0.5], 0.4).add(new T.TorusGeometry(0.12, 0.008, 8, 40).scale(1, 1.06, 1), SOMBRE, [s * (g.ep + 0.006), g.cou - 0.079, 0], [H, s * 0.5, 0], 0.4);
      a.box([0.09, 0.03, 0.03], SOMBRE, [0, 0.55, av + 0.02], t, 0.4);
    }
    if (c === 'exo') {
      // Deux arceaux de protection autour du buste, tenus par des montants, et les vérins d'épaule.
      for (const y of [0.17, 0.47]) a.add(new T.TorusGeometry(r + 0.045, 0.0155, 10, 56).scale(1.06, 0.98, 1), SOMBRE, [0, y, 0], [H, 0, 0], 0.4);
      for (const w of [0.62, -0.62, 1.75, -1.75]) { const [x, zz] = [Math.sin(w) * (r + 0.045) * 1.06, Math.cos(w) * (r + 0.045) * 0.98]; a.bar([x, 0.15, zz], [x, 0.49, zz], 0.0135, ALU).cyl(0.021, 0.021, 0.032, SOMBRE, [x, 0.47, zz], [0, 0, 0], 0.4, 12).cyl(0.021, 0.021, 0.032, SOMBRE, [x, 0.17, zz], [0, 0, 0], 0.4, 12); }
      for (const s of [-1, 1]) { pivot(a, s * (g.ep + 0.012), g.cou - 0.115 + 0.092, 0, 0.05); a.bar([s * 0.2, 0.52, -0.13], [s * g.ep, g.cou - 0.03, -0.02], 0.016, ALU).box([0.12, 0.045, 0.17], PLAQUE, [s * (g.ep - 0.02), g.cou - 0.002, 0], [0, 0, -s * 0.22], 0.4); }
    }
    if (c === 'vanguard') {
      // Plastron à arêtes : un V central, deux pectoraux inclinés, et des épaulettes anguleuses.
      const v = new T.Shape([[-0.075, 0.13], [0.075, 0.13], [0.052, 0], [0, -0.14], [-0.052, 0]].map(([x, y]) => new T.Vector2(x, y))); a.add(new T.ExtrudeGeometry(v, { depth: 0.018, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 1 }), SOMBRE, [0, 0.4, av - 0.004], [0.02, 0, 0], 0.5).box([0.052, 0.016, 0.012], VERRE, [0, 0.475, av + 0.028], t, 1);
      for (const s of [-1, 1]) {
        const p = new T.Shape([[0.07, 0.15], [0.19, 0.12], [0.205, 0.02], [0.12, -0.055], [0.055, 0.0]].map(([x, y]) => new T.Vector2(s * x, y))); a.add(new T.ExtrudeGeometry(p, { depth: 0.016, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), PLAQUE, [0, 0.4, av - 0.022], [0.02, s * 0.34, 0], 0.4);
        const d = new T.Shape([[-0.075, -0.03], [0.055, -0.075], [0.115, 0.0], [0.04, 0.062], [-0.075, 0.062]].map(([x, y]) => new T.Vector2(s * x, y))); a.add(new T.ExtrudeGeometry(d, { depth: 0.17, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), PLAQUE, [s * (g.ep - 0.01), g.cou - 0.05, -0.085], [0, 0, 0], 0.4).box([0.012, 0.012, 0.15], VERRE, [s * (g.ep + 0.088), g.cou - 0.022, 0], [0, 0, 0], 1);
      }
    }
    if (q.lumiere === 'contour' || q.lumiere === 'pulse') a.add(new T.TorusGeometry(r * 1.02, 0.007, 8, 56).scale(1.05, 0.95, 1), VERRE, [0, 0.2, 0], [H, 0, 0], 1);
    // Le col : une bride en métal, son joint et ses verrous.
    const k = g.tete; const bas = c === 'legere' ? 0.02 : 0.03; a.add(tour([[0.118 * k, 0.034], [0.146 * k, 0.034], [0.153 * k, 0.026], [0.153 * k, 0.006], [0.165 * k, 0], [0.172 * k, -bas], [0.12 * k, -bas]], 52), ALU, [0, g.cou, 0], [0, 0, 0], 0.7).cyl(0.156 * k, 0.156 * k, 0.012, RUBAN, [0, g.cou + 0.013, 0], [0, 0, 0], 0.2, 48);
    for (let i = 0; i < 8; i++) { const w = i * 0.7854 + 0.39; a.box([0.02, 0.016, 0.012], SOMBRE, [Math.sin(w) * 0.17 * k, g.cou - 0.012, Math.cos(w) * 0.17 * k], [0, w, 0], 0.4); }
  });
  g0.translate(0, -OS.taille, 0); return g0;
}
/** Le bassin, d'où partent les jambes. */
export const bassin = (q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const b = g.bassin; const w = g.torse; corps(a, [[-0.165, b * 0.12, b * 0.16, 0], [-0.15, b * 0.5, b * 0.5, 0], [-0.115, b * 0.86, b * 0.76, -0.004], [-0.06, b * 1.12, b * 0.92, -0.01], [0, b * 1.19, b * 0.98, -0.012], [0.06, b * 1.1, b * 0.98, -0.006], [0.115, w * 0.88, w * 0.87, 0], [0.15, w * 0.85, w * 0.84, 0]], 0.92, 48, 30);
  a.add(tour([[g.torse * 0.86, 0.013], [g.torse * 0.93, 0.01], [g.torse * 0.93, -0.01], [g.torse * 0.86, -0.013]], 56), ALU, [0, 0.115, 0], [0, 0, 0], 0.6);
  if (q.coupe === 'lourde' || q.coupe === 'exo') for (const s of [-1, 1]) a.box([0.03, 0.15, 0.17], PLAQUE, [s * (b + 0.062), 0.0, 0], [0, 0, s * 0.12], 0.4);
  if (q.coupe !== 'legere') for (const s of [-1, 1]) a.box([0.085, 0.075, 0.035], SAC, [s * 0.12, 0.085, g.torse * 0.88], [0, s * 0.42, 0], 0, 0.3);
});
/** Une cuisse. `s` : 1 à gauche, -1 à droite. */
export const cuisse = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.cuisse; membre(a, OS.cuisse, g.cuisse, 4, g.pli, 0.006); ruban(a, q, g.cuisse, OS.cuisse, 0.42, s, 0.006);
  if (q.coupe === 'apollo') { poche(a, 0.125, 0.15, [0, -0.225, r * 1.04], [0.04, 0, 0]); boucle(a, f * 1.11, -0.335, s * 1.2); }
  if (q.coupe === 'legere') a.box([0.055, 0.12, 0.022], SOMBRE, [s * r * 0.92, -0.17, 0], [0, H, 0], 0.2);
  if (q.coupe === 'lourde') a.add(galbe(r * 1.0, 0.24, 1.5, 0.018), PLAQUE, [0, -0.19, 0], [0, s * 0.95, 0], 0.4);
  if (q.coupe === 'exo') { a.bar([s * (r + 0.024), -0.02, 0], [s * (f + 0.034), -OS.cuisse, 0], 0.0155, ALU); pivot(a, s * (r + 0.024), 0, 0, 0.052); pivot(a, s * (f + 0.034), -OS.cuisse, 0, 0.05); a.add(tour([[r * 1.02, 0.018], [r * 1.09, 0.012], [r * 1.09, -0.012], [r * 1.02, -0.018]], 32), SOMBRE, [0, -0.22, 0], [0, 0, 0], 0.4); }
  if (q.coupe === 'vanguard') { const p = new T.Shape([[-0.05, 0.1], [0.05, 0.1], [0.062, -0.03], [0, -0.12], [-0.062, -0.03]].map(([x, y]) => new T.Vector2(x, y))); a.add(new T.ExtrudeGeometry(p, { depth: 0.014, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), PLAQUE, [s * 0.02, -0.2, r * 0.84], [0.04, s * 0.2, 0], 0.4); }
  if (q.lumiere === 'pulse') a.add(new T.TorusGeometry(f * 1.12, 0.006, 8, 34), VERRE, [0, -OS.cuisse + 0.075, 0], [H, 0, 0], 1);
});
export const tibia = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.tibia; membre(a, OS.tibia - 0.03, g.tibia, 4, g.pli, -0.014);
  if (q.coupe === 'lourde') a.add(galbe(r * 0.99, 0.25, 1.75, 0.02), PLAQUE, [0, -0.2, 0], [0.02, 0, 0], 0.4).add(new T.SphereGeometry(r * 1.05, 26, 14, 0, Math.PI * 2, 0, 0.95), PLAQUE, [0, -0.005, 0.014], [H, 0, 0], 0.4);
  else if (q.coupe === 'legere') a.cyl(f * 1.32, f * 1.2, 0.17, SOMBRE, [0, -0.27, 0], [0, 0, 0], 0.1, 32).cyl(f * 1.36, f * 1.36, 0.012, PLAQUE, [0, -0.19, 0], [0, 0, 0], 0.3, 32);
  else if (q.coupe === 'exo') { a.bar([s * (r + 0.034), 0, 0], [s * (f + 0.036), -OS.tibia + 0.04, 0], 0.0155, ALU).box([r * 1.5, 0.12, 0.03], PLAQUE, [0, -0.02, r * 0.95], [0.05, 0, 0], 0.4).add(tour([[f * 1.06, 0.03], [f * 1.2, 0.022], [f * 1.2, -0.022], [f * 1.06, -0.03]], 32), SOMBRE, [0, -0.3, 0], [0, 0, 0], 0.4); }
  else if (q.coupe === 'vanguard') { const p = new T.Shape([[-0.045, 0.07], [0, 0.12], [0.045, 0.07], [0.052, -0.06], [0.028, -0.19], [-0.028, -0.19], [-0.052, -0.06]].map(([x, y]) => new T.Vector2(x, y))); a.add(new T.ExtrudeGeometry(p, { depth: 0.016, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 1 }), PLAQUE, [0, -0.11, r * 0.78], [0.045, 0, 0], 0.4); }
  else { /* Renfort de genou matelassé. */ a.add(matelas(r * 0.995, 0.17, 2.1, 0.016, 4), '#c9c8c2', [0, -0.045, 0], [0.03, 0, 0], 0); boucle(a, f * 1.1, -0.3, s * 1.3, 0.018); }
  a.cyl(f * 1.05, f * 1.05, 0.05, TOILE, [0, -OS.tibia + 0.045, 0], [0, 0, 0], 0, 32).cyl(f * 1.09, f * 1.09, 0.014, '#9b9b97', [0, -OS.tibia + 0.066, 0], [0, 0, 0], 0, 32);
});
/** La botte, posée sur la cheville : le bout se relève et le talon décolle. */
export const pied = (q: Tenue) => piece((a) => {
  const k = GABARITS[q.coupe].tibia[1] / 0.078; const y = -OS.semelle; const w = 0.166 * (0.45 + 0.55 * k);
  a.add(new T.SphereGeometry(0.076 * k, 24, 16), TOILE, [0, 0, 0], [0, 0, 0], 0);
  // Le pied se construit en tranches, du talon à la pointe : demi-largeur et hauteur changent, le dessus reste bombé.
  const [Z0, L] = [-0.112, 0.34]; const large = (t: number) => w * 0.5 * Math.min(1, Math.sqrt(1 - (1 - Math.min(1, t / 0.2)) ** 2) * 0.86 + 0.02) * (0.86 + 0.14 * Math.sin(Math.min(1, t * 1.25) * 2.2)) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (t - 0.7) / 0.3) ** 2.4)); const haut = (t: number) => (t < 0.42 ? 0.112 : 0.112 - 0.046 * ((t - 0.42) / 0.58) ** 0.8) * (t < 0.06 ? 0.75 + 4.2 * t : 1) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - 0.86) / 0.14) ** 2));
  const coque = (col: string, y0: number, k0: number, h: (t: number) => number, n: number, sh = 0) => { const [A, B] = [34, 18]; const p: number[] = []; const ix: number[] = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const t = i / A; const u = (j / B) * Math.PI; const c = Math.cos(u); const x = Math.sign(c) * Math.abs(c) ** n; p.push(x * large(t) * k0, y0 + Math.sin(u) ** n * h(t), Z0 + (t * L - L / 2) * (1 + (k0 - 1) * 0.5) + L / 2); if (i < A && j < B) { const o = i * (B + 1) + j; ix.push(o, o + B + 1, o + 1, o + 1, o + B + 1, o + B + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); a.add(g, col, [0, 0, 0], [0, 0, 0], sh); };
  coque('#6d7076', y + 0.03, 1, haut, 0.62); coque('#4a4d53', y + 0.018, 1.07, () => 0.026, 0.3); coque('#3a3d42', y + 0.008, 1.05, () => 0.018, 0.2);
  for (let i = 0; i < 9; i++) { const t = 0.07 + i * 0.104; a.box([large(t) * 1.98, 0.014, 0.016], '#3a3d42', [0, y + 0.007, Z0 + t * L], [0, 0, 0], 0, 0.1); }
  // Surbotte : tige en toile, deux sangles à boucle sur le cou-de-pied, tirant au talon.
  a.add(new T.CylinderGeometry(0.081 * k, 0.09 * k, 0.09, 36, 1, true), '#c9c8c2', [0, y + 0.13, -0.01], [0, 0, 0], 0).add(new T.TorusGeometry(0.0815 * k, 0.005, 8, 36), COUTURE, [0, y + 0.174, -0.01], [H, 0, 0], 0);
  for (const t of [0.5, 0.66]) { const l: P3[] = []; for (let i = 0; i <= 12; i++) { const u = (i / 12) * Math.PI; const c = Math.cos(u); l.push([Math.sign(c) * Math.abs(c) ** 0.62 * (large(t) + 0.002), y + 0.03 + Math.sin(u) ** 0.62 * (haut(t) + 0.001), Z0 + t * L]); } a.tuyau(l, 0.0052, '#b9b8b2', 0).box([0.03, 0.008, 0.022], ALU, [large(t) * 0.42, y + 0.033 + haut(t) * 0.965, Z0 + t * L], [0, 0, -0.2], 0.6); } a.box([0.026, 0.07, 0.006], '#b9b8b2', [0, y + 0.13, -0.106], [0, 0, 0], 0);
  if (q.coupe === 'lourde' || q.coupe === 'exo') a.box([w + 0.014, 0.05, 0.1], PLAQUE, [0, y + 0.062, 0.185], [0, 0, 0], 0.4, 0.3); if (q.coupe === 'vanguard') a.box([w * 0.7, 0.028, 0.17], PLAQUE, [0, y + 0.106, 0.12], [0.16, 0, 0], 0.4);
});
export const bras = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.bras; membre(a, OS.bras, g.bras, 3, g.pli); ruban(a, q, g.bras, OS.bras, 0.45, s);
  if (q.coupe !== 'vanguard') bague(a, f * 1.12, -0.19, s > 0 ? ANO_B : ANO_R, 0.02);
  if (q.lumiere !== 'aucun') a.cyl(f * 1.21, f * 1.2, 0.012, VERRE, [0, -0.168, 0], [0, 0, 0], 1, 32);
  if (q.coupe !== 'exo' && q.bande !== 'laterale' && q.bande !== 'chevrons') a.add(galbe(r * 1.0, 0.07, 1.12, 0.004, 0.003, 0.985), s > 0 ? '#e8e6e2' : '#2a4a8c', [0, -0.085, 0], [0, s * H, 0], 0);
  if (q.coupe === 'exo') { a.bar([s * (r + 0.022), -0.01, 0], [s * (f + 0.024), -OS.bras, 0], 0.0145, ALU); pivot(a, s * (f + 0.024), -OS.bras, 0, 0.042); } if (q.coupe === 'lourde') a.add(galbe(r * 1.0, 0.12, 1.7, 0.014), PLAQUE, [0, -0.13, 0], [0, s * H, 0], 0.4);
});
export const avant = (s: number, q: Tenue, prise: Prise = 0) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.avant; membre(a, 0.24, g.avant, 3, g.pli); a.add(tour([[f * 0.95, 0.018], [f * 1.1, 0.014], [f * 1.1, -0.014], [f * 0.95, -0.018]], 32), s > 0 ? ANO_B : ANO_R, [0, -0.235, 0], [0, 0, 0], 0.6);
  main(a, s, prise);
  // Bride de poignet : deux bagues usinées, crans de verrouillage, puis la manchette du gant et ses renforts.
  for (const y of [-0.21, -0.262]) a.add(tour([[f * 0.96, 0.006], [f * 1.13, 0.005], [f * 1.15, 0], [f * 1.13, -0.005], [f * 0.96, -0.006]], 40), ALU, [0, y, 0], [0, 0, 0], 0.7); for (let i = 0; i < 10; i++) { const w = (i / 10) * Math.PI * 2; a.box([0.01, 0.017, 0.006], i % 5 ? ALU : SOMBRE, [Math.sin(w) * f * 1.12, -0.235, Math.cos(w) * f * 1.12], [0, w, 0], 0.6); }
  a.add(tour([[f * 0.98, 0], [f * 1.02, -0.012], [f * 0.6, -0.034]], 30), GANT, [0, -0.258, 0], [0, 0, 0], 0);
  // Le carnet de procédures porté au poignet gauche, comme sur la Lune : quelques pages reliées par une spirale.
  if (s > 0 && q.coupe === 'apollo') { a.box([0.07, 0.085, 0.012], '#d6d5cf', [0.012, -0.135, r * 0.99], [0.1, 0, 0], 0, 0.1).box([0.062, 0.076, 0.004], '#e8e6e2', [0.012, -0.136, r * 0.99 + 0.0075], [0.1, 0, 0], 0); for (let k = 0; k < 5; k++) a.box([0.044 - (k % 3) * 0.008, 0.003, 0.001], SOMBRE, [0.008, -0.112 - k * 0.012, r * 0.99 + 0.0115 - k * 0.0012], [0.1, 0, 0], 0); for (let k = 0; k < 7; k++) a.add(new T.TorusGeometry(0.0045, 0.0009, 4, 10), ALU, [-0.015 + k * 0.009, -0.094, r * 0.99 + 0.004], [0, H, 0], 0.6); boucle(a, r * 0.97, -0.16, -2.2, 0.014); }
  if (q.coupe === 'exo') a.bar([s * (r + 0.022), 0, 0], [s * (f + 0.022), -0.23, 0], 0.013, ALU).box([0.05, 0.13, 0.09], PLAQUE, [s * (r + 0.012), -0.12, 0], [0, 0, 0], 0.4); if (q.coupe === 'vanguard') a.box([0.022, 0.16, 0.085], PLAQUE, [s * r * 0.92, -0.12, 0], [0, 0, s * 0.06], 0.4, 0.3); if (q.coupe === 'lourde') a.add(galbe(r * 0.99, 0.13, 1.9, 0.014), PLAQUE, [0, -0.12, 0], [0, s * H, 0], 0.4);
});
/** Ouverture de la visière, en radians autour du centre du casque : demi-largeur, demi-hauteur, hauteur du regard, et à quel point les coins sont carrés. */
const VITRE: Record<Coupe, [number, number, number, number]> = { apollo: [1.24, 0.66, 0.05, 3.2], lourde: [1.2, 0.62, 0.02, 3.6], legere: [1.3, 0.62, 0.06, 2.7], exo: [1.12, 0.6, 0.04, 4.2], vanguard: [1.62, 0.56, 0.08, 3.4] };
/** Casque fermé : coque, visière-miroir opaque, joint autour de l'ouverture, pare-soleil. Origine sur le col. */
export function casque(q: Tenue) {
  const g = GABARITS[q.coupe]; const c = q.coupe; const k = g.tete; const R = 0.172 * k; const y0 = 0.15 * k; const [la, lh, vise, n] = VITRE[c];
  const bord = (w: number, s: number, r: number): P3 => { const [x, y] = [Math.cos(w), Math.sin(w)]; const d = s / (Math.abs(x) ** n + Math.abs(y) ** n) ** (1 / n); const az = x * d * la; const el = vise + y * d * lh; return [Math.sin(az) * Math.cos(el) * r, y0 + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r]; };
  return piece((a) => {
    a.add(new T.SphereGeometry(R, 52, 36), COQUE, [0, y0, 0], [0, 0, 0], 0.5);
    // La vitre : une calotte opaque un peu plus bombée que la coque, dont le bord plonge sous le joint.
    const [A, B] = [64, 14]; const p: number[] = []; const m: number[] = []; const ix: number[] = []; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const s = j / B; const v = bord((i / A) * Math.PI * 2, s, R * (1.012 + 0.03 * (1 - s ** 4))); p.push(...v); const d = new T.Vector3(v[0], v[1] - y0, v[2]).normalize(); m.push(d.x, d.y, d.z); if (j < B && i < A) { const o = j * (A + 1) + i; ix.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); } }
    const v = new T.BufferGeometry(); v.setAttribute('position', new T.Float32BufferAttribute(p, 3)); v.setAttribute('normal', new T.Float32BufferAttribute(m, 3)); v.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); v.setIndex(ix); a.add(v, DORE, [0, 0, 0], [0, 0, 0], 1);
    const cadre = (s: number, r: number, e: number, col: string, sh: number) => a.add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 56 }, (_, i) => new T.Vector3(...bord((i / 56) * Math.PI * 2, s, r))), true), 140, e, 8, true), col, [0, 0, 0], [0, 0, 0], sh); cadre(1.02, R * 1.012, 0.0085 * k, JOINT, 0.3); cadre(1.09, R * 1.0, 0.007 * k, ALU, 0.7); cadre(1.2, R * 0.999, 0.0045 * k, COQUE, 0.4); for (let i = 0; i < 22; i++) { const v = bord((i / 22) * Math.PI * 2 + 0.08, 1.145, R * 1.0); a.add(new T.SphereGeometry(0.0026 * k, 8, 6), ALU, v, [0, 0, 0], 0.7); }
    // Le pare-soleil : une lame courbe au-dessus du regard, plus longue sur les casques de sortie.
    const [av, large, el] = { apollo: [0.022, 1.0, 0.8], lourde: [0.058, 1.24, 0.74], legere: [0.014, 0.9, 0.78], exo: [0.036, 1.05, 0.76], vanguard: [0.03, 1.36, 0.72] }[c]; const lame: number[] = []; const li: number[] = []; const N = 40; for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1; const az = u * large; const f = av * (1 - Math.abs(u) ** 3); const e1 = el - 0.13 * u * u; for (const [dr, dy] of [[0.0, 0.008], [f + 0.005, 0.003], [f + 0.005, -0.004], [0.0, -0.007]]) lame.push(Math.sin(az) * Math.cos(e1) * (R * 1.0 + dr), y0 + Math.sin(e1) * R + dy * k + dr * 0.12, Math.cos(az) * Math.cos(e1) * (R * 1.0 + dr) + dr * 0.35); if (i < N) for (let b = 0; b < 3; b++) { const o = i * 4 + b; li.push(o, o + 4, o + 1, o + 1, o + 4, o + 5); } }
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(lame, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((lame.length / 3) * 2), 2)); s.setIndex(li); const sec = s.toNonIndexed(); sec.computeVertexNormals(); a.add(sec, c === 'apollo' || c === 'legere' ? '#dfe2e6' : PLAQUE, [0, 0, 0], [0, 0, 0], 0.4);
    if (q.bande !== 'aucune') { const haut = vise + lh + 0.1; const tr = (x: number, w: number) => a.add(new T.TorusGeometry(R + 0.0015, 0.0045, 6, 40, 2.1 - haut).rotateZ(haut).scale(1, 1, w), RUBAN, [x, y0, 0], [0, -H, 0], 0.1); if (q.bande === 'double' || q.bande === 'chevrons') { tr(-0.024, 2.6); tr(0.024, 2.6); } else tr(0, 6); }
    for (const e of [-1, 1]) { a.add(tour([[0, 0.012], [0.032 * k, 0.012], [0.042 * k, 0.004], [0.042 * k, -0.012]], 28), c === 'vanguard' ? SOMBRE : ALU, [e * R * 0.985, y0 - 0.035, -0.045], [0, 0, -e * H], 0.6).cyl(0.012 * k, 0.012 * k, 0.012, SOMBRE, [e * (R * 0.985 + 0.014), y0 - 0.035, -0.045], [0, 0, H], 0.4, 6); for (let i = 0; i < 6; i++) { const w = i * 1.0472; a.cyl(0.0026, 0.0026, 0.005, ALU, [e * (R * 0.985 + 0.0125), y0 - 0.035 + Math.sin(w) * 0.026 * k, -0.045 + Math.cos(w) * 0.026 * k], [0, 0, H], 0.7, 6); } if (q.lampes) a.box([0.045, 0.05, 0.09], SOMBRE, [e * R * 1.06, y0 + 0.08, 0.03], [0, 0, 0], 0.3).cyl(0.019, 0.019, 0.012, VERRE, [e * R * 1.06, y0 + 0.08, 0.078], [H, 0, 0], 1, 18); }
    // La petite caméra de bord, à droite du regard : son objectif, sa bague et son câble.
    { const [x, y, z] = [-R * 0.9, y0 + R * 0.62, R * 0.2]; a.box([0.03, 0.034, 0.056], SOMBRE, [x, y, z], [0, 0, 0.5], 0.3, 0.2).cyl(0.0125, 0.0125, 0.014, ALU, [x, y, z + 0.032], [H, 0, 0], 0.6, 22).cyl(0.0095, 0.0095, 0.004, LENTILLE, [x, y, z + 0.0385], [H, 0, 0], 1, 20).tuyau([[x, y, z - 0.026], [x * 1.04, y - 0.035, z - 0.06], [x * 1.13, y0 + 0.03, -0.085], [x * 1.02, y0 - 0.07, -0.085], [x * 0.84, 0.036, -0.055]], 0.003, JOINT); }
    if (c === 'exo') { a.add(new T.TorusGeometry(R + 0.03, 0.011, 8, 44, Math.PI), SOMBRE, [0, y0 - 0.02, -0.055], [0, 0, 0], 0.4); for (const e of [-1, 1]) a.bar([e * (R + 0.03), y0 - 0.02, -0.055], [e * (R + 0.012), -0.02, -0.04], 0.011, SOMBRE); }
    if (c === 'vanguard') a.add(new T.TorusGeometry(R * 1.02, 0.008, 6, 40, 1.9), PLAQUE, [0, y0, -0.004], [0, -H, 0.62], 0.4).box([0.03, 0.03, 0.17], PLAQUE, [0, y0 + R * 0.99, -0.045], [-0.26, 0, 0], 0.4);
    // Le bas du casque se visse dans la bride du buste.
    a.add(tour([[0.11 * k, 0.05], [0.143 * k, 0.046], [0.149 * k, 0.036], [0.149 * k, 0.026]], 48), COQUE, [0, 0, 0], [0, 0, 0], 0.4);
  });
}
/** L'antenne du dos : un fouet souple, ou une petite parabole sur son mât. */
export const antenne = (q: Tenue) => piece((a) => {
  if (q.antenne === 'parabole') { a.cyl(0.02, 0.024, 0.04, SOMBRE, [0, 0.02, 0], [0, 0, 0], 0.4, 18).bar([0, 0, 0], [0, 0.2, 0], 0.009, ALU).box([0.045, 0.035, 0.05], SOMBRE, [0, 0.2, 0], [0, 0, 0], 0.4).dish(0.15, 0.045, [0, 0.235, 0.03], '#bfc3ca'); return; }
  a.bar([0, 0, 0], [0, 0.98, 0], 0.0045, SOMBRE).cyl(0.012, 0.014, 0.07, ALU, [0, 0.03, 0], [0, 0, 0], 0.4, 14).add(new T.SphereGeometry(0.011, 12, 10), ROUGE, [0, 0.985, 0], [0, 0, 0], 0.3); for (const y of [0.55, 0.72]) a.bar([-0.055, y, 0], [0.055, y, 0], 0.003, SOMBRE);
});
/** Deux sangles qui pendent sous le sac : elles suivent les à-coups de la marche. */
export const sangles = () => piece((a) => { for (const [x, l] of [[-0.13, 0.17], [0.13, 0.14]]) a.box([0.026, l, 0.006], '#b9b8b2', [x, -l / 2, 0], [0, 0, 0], 0).box([0.034, 0.02, 0.012], SOMBRE, [x, -l * 0.62, 0], [0, 0, 0], 0.4).box([0.03, 0.012, 0.01], ALU, [x, -l, 0], [0, 0, 0], 0.5); });
const boules = (r: number, l: P3[]) => mergeGeometries(l.map((p) => new T.SphereGeometry(r, 14, 10).translate(...p)))!;
/** Les halos de lumière, dans le repère de la pièce qui les porte. */
export function halos(q: Tenue) {
  const g = GABARITS[q.coupe]; const k = g.tete; const x = 0.172 * k * 1.06; const anneau = (r: number) => new T.TorusGeometry(r, 0.013, 10, 34).rotateX(H);
  return { casque: boules(0.034, [-1, 1].map((s): P3 => [s * x, 0.15 * k + 0.08, 0.08])), balise: boules(0.05, [[0, 0, 0]]), bras: () => anneau(g.bras[1] * 1.23).translate(0, -0.2, 0), torse: new T.TorusGeometry(g.torse * 1.03, 0.014, 10, 56).scale(1.05, 0.95, 1).rotateX(H).translate(0, 0.2 - OS.taille, 0), jets: mergeGeometries(reperes(q).jets.map(([a, y, z]) => new T.CylinderGeometry(0.03, 0.085, 0.42, 20, 1, true).translate(a, y - 0.21, z)))! };
}
/** Ce qui décide de la forme : tant que cette clé ne change pas, un coup de peinture suffit. */
export const clef = (q: Tenue) => [q.coupe, q.bande, q.lumiere, q.dos, q.antenne, q.jetpack, q.lampes, q.balise].join();

/** Plie un membre à deux os pour que son bout atteigne `d`, compté depuis l'articulation du haut. `sens` : 1 pour un genou (il part devant), -1 pour un coude. Rend l'écart sur le côté, l'angle du haut et celui du pli, comptés autour de x. */
export function plie(l1: number, l2: number, [x, y, z]: P3, sens: 1 | -1): [number, number, number] {
  const bas = Math.hypot(x, y); const d = Math.max(Math.abs(l1 - l2) + 0.02, Math.min((l1 + l2) * 0.999, Math.hypot(bas, z))); const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))); const b = Math.PI - Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  return [Math.atan2(x, -y), -(Math.atan2(z, bas) + sens * a), sens * b];
}
/** Une place assise : où sont les hanches, où se posent les mains et les pieds (droite, puis gauche), et l'inclinaison du dossier. */
export interface Siege { at: P3; mains: [P3, P3]; pieds: [P3, P3]; dos: number; /** Ce que tient chaque main : une poignée par défaut. */ prises?: [Prise, Prise]; /** Direction de la poignée tenue, du petit doigt vers le pouce. */ axe?: P3; /** Inclinaison de la semelle : négative, la pointe monte. */ semelle?: number }
/** La personne au volant, en une seule pièce : les mêmes éléments qu'à pied, figés dans la position assise. */
export function assis(q: Tenue, s: Siege) {
  const g = GABARITS[q.coupe]; const r = reperes(q); const out: T.BufferGeometry[] = []; const e = new T.Euler(); const Q = new T.Quaternion(); const un = new T.Vector3(1, 1, 1);
  const mat = (p: T.Matrix4 | null, at: P3, rx: number, rz = 0, ry = 0) => { const m = new T.Matrix4().compose(new T.Vector3(...at), Q.setFromEuler(e.set(rx, ry, rz, 'ZXY')), un); return p ? m.premultiply(p) : m; }; const pose = (k: T.BufferGeometry, m: T.Matrix4) => { out.push(k.applyMatrix4(m)); return m; };
  const b = pose(bassin(q), mat(null, s.at, s.dos * 0.6)); const t = pose(tronc(q), mat(b, [0, OS.taille, 0], s.dos * 0.4)); pose(casque(q), mat(t, r.cou, -s.dos * 0.8)); pose(sangles(), mat(t, r.sangle, 0)); if (q.antenne !== 'aucune') pose(antenne(q), mat(t, r.antenne, 0));
  // Chaque membre se plie dans un plan choisi : les coudes tombent un peu en dehors, les genoux s'ouvrent, l'avant-bras tourne pour présenter la paume.
  const V = (p: P3) => new T.Vector3(...p); const base = (at: T.Vector3, dir: T.Vector3, z: T.Vector3) => { const y = dir.clone().negate().normalize(); const zz = z.clone().addScaledVector(y, -z.dot(y)).normalize(); return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, zz), y, zz).setPosition(at); };
  const coude = (A: T.Vector3, B: T.Vector3, l1: number, l2: number, pole: T.Vector3) => { const u = B.clone().sub(A); const d = Math.max(Math.abs(l1 - l2) + 0.02, Math.min((l1 + l2) * 0.995, u.length())); u.normalize(); const n = pole.clone().addScaledVector(u, -pole.dot(u)).normalize(); const c = (l1 * l1 + d * d - l2 * l2) / (2 * d); return A.clone().addScaledVector(u, c).addScaledVector(n, Math.sqrt(Math.max(0, l1 * l1 - c * c))); };
  ([-1, 1] as const).forEach((c, i) => {
    const A = V([c * hanche(g), -0.02, 0]).applyMatrix4(b); const P = V(s.pieds[i]); const K = coude(A, P, OS.cuisse, OS.tibia, V([c * 0.34, 1, 0.25])); const d1 = K.clone().sub(A); const d2 = P.clone().sub(K); pose(cuisse(c, q), base(A, d1, d2.clone().negate())); pose(tibia(c, q), base(K, d2, d1)); const bout = K.clone().addScaledVector(d2.normalize(), OS.tibia); pose(pied(q), mat(null, bout.toArray() as P3, s.semelle ?? -0.12, 0, c * 0.16));
    // La cible est le creux de la main : on vise le poignet qui l'y amène, en deux passes puisque la paume tourne avec l'avant-bras.
    const S = V([c * r.epaule[0], r.epaule[1], 0]).applyMatrix4(t); const M = V(s.mains[i]); const prise = s.prises?.[i] ?? 1; const axe = prise === 1 ? V(s.axe ?? [0, 1, -0.35]) : V([-c * 1, 0.25, 0.1]); const lm = -CREUX.y; const but = M.clone(); let E = S; let m = new T.Matrix4();
    for (let k = 0; k < 4; k++) { E = coude(S, but, OS.bras, lm, V([c * 0.62, -1, -0.35])); m = base(E, but.clone().sub(E), axe); but.add(M).sub(V([-c * CREUX.x, CREUX.y, 0]).applyMatrix4(m)); }
    const d = E.clone().sub(S); pose(bras(c, q), base(S, d, but.clone().sub(E))); pose(avant(c, q, prise), m);
  });
  return mergeGeometries(out)!;
}
