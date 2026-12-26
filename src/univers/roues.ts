import * as T from 'three';
import type { Atelier, P3 } from './maquettes';
import { ecrou } from './quincaille';

/** Pièces de train roulant partagées par la jeep posée (poses.ts) et le parc d'engins (flotte.ts). Une unité vaut un mètre, l'axe de la roue suit x. */
const H = Math.PI / 2; const [TITANE, GRILLE, ALU] = ['#c9ced6', '#3a3d44', '#b9bec6'];
const tour = (l: [number, number][]) => l.map(([x, y]) => new T.Vector2(x, y));
class Helice extends T.Curve<T.Vector3> { constructor(private r: number, private h: number, private n: number) { super(); } getPoint(t: number, o = new T.Vector3()) { const w = t * this.n * Math.PI * 2; return o.set(Math.cos(w) * this.r, (t - 0.5) * this.h, Math.sin(w) * this.r); } }
/** Combiné : tige chromée, corps, coupelles, et ressort enroulé autour. */
export function ressort(a: Atelier, p: P3, q: P3, r: number, col: string, tours = 7) {
  const [u, v] = [new T.Vector3(...p), new T.Vector3(...q)]; const d = v.clone().sub(u); const l = d.length(); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); const en = (k: number) => u.clone().lerp(v, k).toArray() as P3; const rot: P3 = [e.x, e.y, e.z];
  a.add(new T.TubeGeometry(new Helice(r, l * 0.66, tours), tours * 14, r * 0.17, 6), col, en(0.5), rot, 0.4).bar(p, q, r * 0.32, TITANE).cyl(r * 0.6, r * 0.6, l * 0.42, GRILLE, en(0.28), rot, 0.4, 16);
  for (const k of [0.15, 0.85]) a.cyl(r * 1.22, r * 1.22, r * 0.16, ALU, en(k), rot, 0.5, 20); for (const k of [p, q]) a.add(new T.SphereGeometry(r * 0.5, 12, 8), GRILLE, k, [0, 0, 0], 0.3); return a;
}
/** Une couronne de têtes de vis, à la distance `x` du centre de la roue. */
export const visserie = (a: Atelier, n: number, r: number, x: number, d: number, col = TITANE, dec = 0) => { for (let i = 0; i < n; i++) { const w = (i / n + dec) * Math.PI * 2; a.cyl(d, d, d * 1.5, col, [x, Math.cos(w) * r, Math.sin(w) * r], [0, 0, H], 0.6, 6); } };
/**
 * La roue de la jeep lunaire : une enveloppe en fil d'acier zingué tissé, des chevrons de titane rivetés dessus, un arceau de butée en titane à l'intérieur, et un disque d'aluminium repoussé.
 * `k` : largeur relative ; `lug` : épaisseur des chevrons.
 */
export function roueMaille(a: Atelier, R: number, k = 1, lug = 0.012, plus = 0) {
  const W = 0.114 * k; const b = R - lug; const ri = 0.292; const n = 16; const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const w = (i / n) * Math.PI; pts.push([ri + (b - ri) * Math.sin(w) ** 0.62, -Math.cos(w) * W * (1 - 0.1 * Math.sin(w) ** 6)]); }
  // La trame : le tour de roue dans l'éclat, la largeur dans la partie décimale de la matière. Voir `maille` dans matieres.ts.
  const g = new T.LatheGeometry(tour(pts), 72); const uv = (g.toNonIndexed().attributes.uv as T.BufferAttribute).clone(); a.add(g, '#8f949b', [0, 0, 0], [0, 0, H], 0.4); const m = a.g[a.g.length - 1]; const [c, t] = [m.attributes.aC as T.BufferAttribute, m.attributes.aM as T.BufferAttribute]; for (let i = 0; i < uv.count; i++) { c.setW(i, uv.getX(i) * 124); t.setX(i, 14 + 0.9 * uv.getY(i)); }
  // Chevrons : une seule tôle pliée en V, à arêtes vives, tenue par quatre rivets.
  const nb = 28; const l = 0.021 + plus * 0.004; const d = 0.034; const w = W * 0.86; const forme = new T.Shape([[-w, -d - l], [0, d - l], [w, -d - l], [w * 0.97, -d + l], [0, d + l], [-w * 0.97, -d + l]].map(([x, y]) => new T.Vector2(x, y)));
  for (let i = 0; i < nb; i++) { const q = (i / nb) * Math.PI * 2; const v = new T.ExtrudeGeometry(forme, { depth: lug * 0.8, bevelSize: 0.0016, bevelThickness: 0.0016, bevelOffset: -0.0016, bevelSegments: 1 }).translate(0, 0, b - 0.001); const p = v.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j) / W; p.setZ(j, p.getZ(j) - 0.016 * Math.abs(x) ** 3); } v.computeVertexNormals(); a.add(v, '#c3c6cb', [0, 0, 0], [q, 0, 0], 0.5); for (const [x, y] of [[-0.72, -0.021], [0.72, -0.021], [-0.24, 0.013], [0.24, 0.013]]) { const s = new T.SphereGeometry(0.0046, 6, 3, 0, Math.PI * 2, 0, H).rotateX(H).translate(x * W, y, b + lug - 0.002 - 0.016 * Math.abs(x) ** 3); a.add(s, ALU, [0, 0, 0], [q, 0, 0], 0.6); } }
  // Arceau de butée : il limite l'écrasement de la maille, et se devine au travers.
  a.add(new T.CylinderGeometry(0.335, 0.335, 0.07 * k, 48, 1, true), '#8a8178', [0, 0, 0], [0, 0, H], 0.4); for (let i = 0; i < 18; i++) { const q = (i / 18) * Math.PI * 2; a.bar([0, Math.cos(q) * 0.285, Math.sin(q) * 0.285], [0, Math.cos(q + 0.1) * 0.335, Math.sin(q + 0.1) * 0.335], 0.005, ALU); }
  // Disque repoussé, le même des deux côtés : bord roulé, gorge, cône, puis le moyeu et ses vis.
  for (const s of [-1, 1]) { const x = (h: number) => s * h * W; const f = tour([[0.302, x(0.86)], [0.31, x(0.97)], [0.302, x(1.05)], [0.292, x(1.0)], [0.286, x(0.86)], [0.268, x(0.78)], [0.25, x(0.80)], [0.236, x(0.74)], [0.17, x(0.62)], [0.128, x(0.66)], [0.12, x(0.72)], [0.098, x(0.74)], [0.092, x(0.98)], [0.084, x(1.04)], [0.05, x(1.06)], [0.046, x(1.16)], [0.0001, x(1.2)]]); a.add(new T.LatheGeometry(f, 56), '#a9adb4', [0, 0, 0], [0, 0, H], 0.5); visserie(a, 32, 0.278, s * W * 0.84, 0.0044, ALU); visserie(a, 10, 0.109, s * W * 0.76, 0.0075); visserie(a, 6, 0.066, s * W * 1.08, 0.006, GRILLE, 0.08); ecrou(a, [s * W * 1.2, 0, 0], 0.026, s); }
}
/** Frein à disque : le disque percé, l'étrier à deux pistons et sa durite. `s` : côté, `x` : place du disque sur l'axe. */
export function frein(a: Atelier, s: number, x: number, y: number, z: number, r = 0.125) {
  const d = new T.Shape().absarc(0, 0, r, 0, Math.PI * 2, false); const c = new T.Path().absarc(0, 0, r * 0.52, 0, Math.PI * 2, true); d.holes.push(c); for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2; const q = r * (i % 2 ? 0.86 : 0.7); d.holes.push(new T.Path().absarc(Math.cos(w) * q, Math.sin(w) * q, r * 0.045, 0, Math.PI * 2, true)); }
  a.add(new T.ExtrudeGeometry(d, { depth: 0.008, bevelEnabled: false, curveSegments: 20 }), '#8b9098', [x, y, z], [0, H, 0], 0.7).box([0.052, r * 0.62, r * 0.42], '#a9252a', [x + 0.004, y + r * 0.1, z - r * 0.92], [0.12, 0, 0], 0.4, 0.2);
  for (const e of [-0.17, 0.17]) a.cyl(r * 0.13, r * 0.13, 0.064, ALU, [x + 0.004, y + r * (0.1 + e), z - r * 0.92], [0, 0, H], 0.6, 14); a.tuyau([[x - s * 0.01, y + r * 0.42, z - r * 0.9], [x - s * 0.08, y + r * 0.9, z - r * 0.7], [x - s * 0.17, y + r * 0.8, z - r * 0.1]], 0.0065, '#26282c', 0.1);
}
