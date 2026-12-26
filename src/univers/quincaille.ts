import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Atelier, type P3 } from './maquettes';
import { levier, ruban3 } from './scaphandre';

/** La petite mécanique que tous les engins partagent : trains articulés, écrous, câbles, sangles, cadrans. Une unité vaut un mètre. */
const H = Math.PI / 2; const [ALU, TITANE, GRILLE, SOMBRE, GOMME, SANGLE] = ['#b9bec6', '#c9ced6', '#3a3d44', '#2c2f36', '#26282c', '#b9b8b2'];

/** Un train roulant. Le bras se cisaille entre l'articulation du châssis (`x0`) et le pivot (`x1`) : triangles et ressort suivent la roue sans se tordre. Le porte-moyeu l'accompagne et braque avec elle. */
export interface Essieu { bras: Atelier; porte: Atelier; s: number; z: number; x0: number; x1: number; /** Hauteur du moyeu telle que la pièce est dessinée. */ y: number }
/** Un atelier qui met de côté ce qui bouge avec les roues. */
export class Chassis extends Atelier { trains: Essieu[] = []; essieu(s: number, z: number, x0: number, x1: number, y: number) { const t = { bras: new Atelier(), porte: new Atelier(), s, z, x0, x1, y }; this.trains.push(t); return t; } }

/** Un écrou crénelé, sa rondelle et sa goupille, au bout d'un axe qui suit x. `s` : côté vers lequel il dépasse. */
export function ecrou(a: Atelier, [x, y, z]: P3, r: number, s: number) {
  a.cyl(r * 1.45, r * 1.5, r * 0.22, ALU, [x, y, z], [0, 0, H], 0.6, 24).cyl(r, r, r * 0.8, TITANE, [x + s * r * 0.5, y, z], [0, 0, H], 0.7, 6).cyl(r * 0.52, r * 0.52, r * 1.5, GRILLE, [x + s * r * 0.75, y, z], [0, 0, H], 0.5, 14); for (let i = 0; i < 6; i++) { const w = (i / 6) * Math.PI * 2; a.box([r * 0.34, r * 0.32, r * 0.42], TITANE, [x + s * r * 1.02, y + Math.cos(w) * r * 0.74, z + Math.sin(w) * r * 0.74], [w, 0, 0], 0.6); }
  a.bar([x + s * r * 1.08, y - r * 1.05, z], [x + s * r * 1.08, y + r * 1.05, z], r * 0.09, ALU); return a;
}
/** Un câble et ses colliers. `n` : nombre de colliers, répartis sur la longueur. */
export function gaine(a: Atelier, p: P3[], r: number, col = GOMME, n = 0) {
  a.tuyau(p, r, col, 0.1); const c = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q))); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; const [q, d] = [c.getPointAt(k), c.getTangentAt(k)]; const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); a.cyl(r * 1.5, r * 1.5, r * 1.6, ALU, q.toArray() as P3, [e.x, e.y, e.z], 0.5, 10); } return a;
}
/** Une sangle plate posée le long d'un chemin, avec sa boucle à cliquet à la fraction `boucle`. `c` : point dont elle s'écarte. */
export function sangle(a: Atelier, p: P3[], w: number, c: P3, col = SANGLE, boucle = -1) {
  a.add(ruban3(p, w, 0.0035, c, Math.max(6, p.length * 6)), col, [0, 0, 0], [0, 0, 0], 0); if (boucle < 0) return a;
  const l = new T.CatmullRomCurve3(p.map((q) => new T.Vector3(...q))); const [q, d] = [l.getPointAt(boucle), l.getTangentAt(boucle)]; const u = q.clone().sub(new T.Vector3(...c)); u.addScaledVector(d, -u.dot(d)).normalize(); const m = new T.Matrix4().makeBasis(new T.Vector3().crossVectors(u, d), u, d).setPosition(q.addScaledVector(u, 0.004)); const b = new Atelier();
  for (const s of [-1, 1]) b.box([0.004, 0.02, w * 1.7], TITANE, [s * w * 0.6, 0.008, 0], [0, 0, 0], 0.6); b.cyl(0.0075, 0.0075, w * 1.3, TITANE, [0, 0.01, w * 0.3], [0, 0, H], 0.6, 12).box([w * 1.12, 0.005, w * 1.1], GRILLE, [0, 0.02, -w * 0.25], [0.16, 0, 0], 0.4).cyl(0.005, 0.005, w * 1.3, ALU, [0, 0.008, -w * 0.62], [0, 0, H], 0.6, 10); for (const s of [-1, 1]) b.cyl(0.014, 0.014, 0.004, ALU, [s * w * 0.68, 0.01, w * 0.3], [0, 0, H], 0.6, 14); a.g.push(b.end().applyMatrix4(m)); return a;
}
/** Un cordon de soudure autour d'un tube : de petites écailles, jamais un anneau parfait. */
export function soudure(a: Atelier, at: P3, d: P3, r: number, col: string) {
  const g = new T.TorusGeometry(r * 1.04, r * 0.15, 5, 26); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const w = Math.atan2(p.getY(i), p.getX(i)); const k = 1 + 0.035 * Math.sin(w * 13) + 0.02 * Math.sin(w * 29 + 1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...d).normalize())); return a.add(g, col, at, [e.x, e.y, e.z], 0.3);
}
/** Une boîte emballée à la main dans une feuille ou une housse : faces gonflées, coins mous, plis dans la silhouette même. */
export function emballe(a: Atelier, s: P3, col: string, at: P3, rot: P3 = [0, 0, 0], amp = 0.006, g0 = 1) {
  const g = new T.BoxGeometry(s[0], s[1], s[2], ...(s.map((k) => Math.max(5, Math.min(16, Math.round(k / 0.032)))) as P3)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const m = mergeVertices(g, 1e-4); const p = m.attributes.position as T.BufferAttribute; const v = new T.Vector3(); const f = Math.min(...s) * 0.1;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const [u, w, t] = [(v.x / s[0]) * 2, (v.y / s[1]) * 2, (v.z / s[2]) * 2]; const b = (1 - u * u) * (1 - w * w) + (1 - w * w) * (1 - t * t) + (1 - u * u) * (1 - t * t); const q = v.clone().multiplyScalar(40); const n = Math.sin(q.x + 1.7 * Math.sin(q.y * 0.8 + g0) + g0) * Math.sin(q.z * 0.9 + 1.3 * Math.sin(q.x * 0.7)) + 0.6 * Math.sin(q.y * 1.9 + q.z * 1.3 + g0 * 3) * Math.sin(q.x * 2.1 - g0);
    const o = new T.Vector3(Math.sign(u) * Math.abs(u) ** 6, Math.sign(w) * Math.abs(w) ** 6, Math.sign(t) * Math.abs(t) ** 6); const l = o.length(); const coin = Math.max(0, l - 1); v.addScaledVector(o.normalize(), -coin * f + n * amp * 0.6 + b * amp * 1.1); p.setXYZ(i, v.x, v.y, v.z); }
  m.computeVertexNormals(); m.setAttribute('uv', new T.BufferAttribute(new Float32Array(p.count * 2), 2)); return a.add(m, col, at, rot, 0.6);
}
/** Un cadran à aiguille, tourné vers +z : lunette vissée, graduations, vitre. `v` : position de l'aiguille, de 0 à 1. */
export function cadran(a: Atelier, x: number, y: number, z: number, r: number, v = 0.3, fond = '#0f1013') {
  a.cyl(r, r, 0.004, fond, [x, y, z + 0.001], [H, 0, 0], 0.2, 32).add(new T.TorusGeometry(r, r * 0.11, 8, 36), GRILLE, [x, y, z + 0.003], [0, 0, 0], 0.5); const g = (w: number, q0: number, q1: number, e: number, c: string, h: number) => a.box([e, r * (q1 - q0), 0.0006], c, [x + Math.sin(w) * r * ((q0 + q1) / 2), y + Math.cos(w) * r * ((q0 + q1) / 2), z + h], [0, 0, -w], 0.3);
  for (let i = 0; i <= 20; i++) g(-2.35 + (i / 20) * 4.7, i % 5 ? 0.78 : 0.66, 0.9, r * (i % 5 ? 0.025 : 0.05), '#e7e9ec', 0.0036); g(-2.35 + v * 4.7, -0.16, 0.7, r * 0.06, '#d8762c', 0.0046); a.cyl(r * 0.1, r * 0.12, 0.003, SOMBRE, [x, y, z + 0.005], [H, 0, 0], 0.4, 14); for (let i = 0; i < 4; i++) { const w = i * H + 0.785; a.cyl(0.0024, 0.0024, 0.003, ALU, [x + Math.cos(w) * r * 1.24, y + Math.sin(w) * r * 1.24, z + 0.001], [H, 0, 0], 0.6, 6); }
  return a;
}
/** Une fenêtre à chiffres : trois rouleaux blancs derrière une vitre. */
export function compteur(a: Atelier, x: number, y: number, z: number, w: number, n = 3) {
  a.box([w, w * 0.42, 0.005], GRILLE, [x, y, z + 0.001], [0, 0, 0], 0.4).box([w * 0.88, w * 0.3, 0.001], '#0c0d10', [x, y, z + 0.004], [0, 0, 0], 0.4); const S = [0b1110111, 0b0100100, 0b1011101, 0b1101101, 0b0101110, 0b1101011]; for (let i = 0; i < n; i++) { const c = x + ((i + 0.5) / n - 0.5) * w * 0.8; const h = w * 0.2; const l = h * 0.5; const m = S[(i * 2 + n + Math.round(Math.abs(x * 90 + y * 70))) % 6]; const seg = (u: number, v: number, vert: boolean) => a.box(vert ? [h * 0.1, h * 0.42, 0.0004] : [l * 0.8, h * 0.1, 0.0004], '#f0c27a', [c + u, y + v, z + 0.0048], [0, 0, 0], 0.4); if (m & 1) seg(0, h / 2, false); if (m & 2) seg(-l / 2, h / 4, true); if (m & 4) seg(l / 2, h / 4, true); if (m & 8) seg(0, 0, false); if (m & 16) seg(-l / 2, -h / 4, true); if (m & 32) seg(l / 2, -h / 4, true); if (m & 64) seg(0, -h / 2, false); }
  return a;
}
/** Une rangée d'interrupteurs gardés, avec leurs étiquettes gravées, tournée vers +z. */
export const interrupteurs = (a: Atelier, x: number, y: number, z: number, n: number, pas: number) => { for (let i = 0; i < n; i++) { const u = x + (i - (n - 1) / 2) * pas; levier(a, u, y, z, i % 3 !== 1); a.box([pas * 0.6, 0.0022, 0.0006], '#e7e9ec', [u, y + 0.0165, z + 0.0008], [0, 0, 0], 0.2).box([pas * 0.36, 0.0022, 0.0006], '#e7e9ec', [u, y - 0.0165, z + 0.0008], [0, 0, 0], 0.2); } return a; };
/** Pose un tableau dessiné face à +z : il se tourne vers le conducteur, à l'arrière, et s'incline vers le haut. */
export const tableau = (a: Atelier, at: P3, inc: number, faire: (b: Atelier) => void) => { const b = new Atelier(); faire(b); a.g.push(b.end().rotateY(Math.PI).rotateX(inc).translate(...at)); return a; };
/** La console de bord des engins modernes : écran sous visière, cadrans, commandes gardées. */
export const bord = (a: Atelier, at: P3, inc: number, w = 0.34, h = 0.2) => tableau(a, at, inc, (b) => {
  b.box([w, h, 0.05], GRILLE, [0, 0, -0.027], [0, 0, 0], 0.3).box([w * 0.96, h * 0.94, 0.004], '#24262b', [0, 0, 0], [0, 0, 0], 0.2); const e = w * 0.4; const x = -w * 0.24; const y = h * 0.14; b.box([e, h * 0.56, 0.008], SOMBRE, [x, y, 0.003], [0, 0, 0], 0.4).box([e * 0.88, h * 0.46, 0.001], '#0d1a22', [x, y, 0.0076], [0, 0, 0], 0.9);
  // Le dos : ailettes de refroidissement, trappe vissée, deux prises.
  for (let i = 0; i < 9; i++) b.box([w * 0.5, 0.0035, 0.01], '#6b6f76', [-w * 0.18, (i / 8 - 0.5) * h * 0.7, -0.056], [0, 0, 0], 0.4); b.box([w * 0.3, h * 0.5, 0.004], '#6b6f76', [w * 0.27, h * 0.14, -0.053], [0, 0, 0], 0.4); for (const s of [-1, 1]) { for (const t of [-1, 1]) b.cyl(0.0035, 0.0035, 0.006, ALU, [w * 0.27 + s * w * 0.13, h * 0.14 + t * h * 0.21, -0.056], [H, 0, 0], 0.6, 6); b.cyl(0.011, 0.013, 0.022, ALU, [w * 0.27 + s * w * 0.07, -h * 0.3, -0.06], [H, 0, 0], 0.5, 18); }
  // L'écran : horizon, échelle et deux barres d'état, en ambre éteint.
  for (let i = 0; i < 5; i++) b.box([e * (i === 2 ? 0.6 : 0.22), 0.0014, 0.0004], i === 2 ? '#e0a452' : '#7fa7a0', [x - e * 0.08, y + (i - 2) * h * 0.075, 0.0084], [0, 0, 0.06], 0.3); for (let i = 0; i < 2; i++) b.box([0.004, h * (0.3 - i * 0.12), 0.0004], '#7fa7a0', [x + e * (0.3 + i * 0.07), y - h * (0.05 + i * 0.06), 0.0084], [0, 0, 0], 0.3); b.box([e * 1.04, 0.004, 0.026], GRILLE, [x, y + h * 0.3, 0.014], [0.2, 0, 0], 0.2);
  cadran(b, w * 0.13, y, 0.002, h * 0.2, 0.42); cadran(b, w * 0.36, y, 0.002, h * 0.2, 0.7); interrupteurs(b, 0, -h * 0.32, 0.002, Math.round(w / 0.045), w / Math.round(w / 0.045) * 0.94); for (const s of [-1, 1]) for (const t of [-1, 1]) b.cyl(0.0035, 0.0035, 0.004, ALU, [s * w * 0.46, t * h * 0.44, 0.003], [H, 0, 0], 0.6, 6);
});
/** Un vérin hydraulique : fût, tige chromée, presse-étoupe, chapes, et sa durite. */
export function verin(a: Atelier, p: P3, q: P3, r: number, course = 0.55) {
  const [u, v] = [new T.Vector3(...p), new T.Vector3(...q)]; const at = (k: number) => u.clone().lerp(v, k).toArray() as P3; const d = v.clone().sub(u).normalize(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d)); const rot: P3 = [e.x, e.y, e.z]; a.bar(p, at(course), r, GRILLE).bar(at(course * 0.9), q, r * 0.5, TITANE); for (const k of [0.03, course * 0.94, course]) a.cyl(r * 1.16, r * 1.16, r * 0.5, ALU, at(k), rot, 0.6, 20); for (const k of [p, q]) a.cyl(r * 0.85, r * 0.85, r * 1.5, ALU, k, [0, 0, H], 0.6, 18).cyl(r * 0.36, r * 0.36, r * 2.2, TITANE, k, [0, 0, H], 0.6, 12);
  const o = new T.Vector3(0, 0, -1).addScaledVector(d, d.z).normalize().multiplyScalar(r * 1.35); const D = (k: number, m: number): P3 => { const x = u.clone().lerp(v, k).addScaledVector(o, m); return x.toArray() as P3; }; a.tuyau([D(course * 0.9, 0.7), D(course * 0.8, 1.3), D(course * 0.4, 1.2), D(0.08, 1.4)], r * 0.2, GOMME, 0.1); return a;
}
