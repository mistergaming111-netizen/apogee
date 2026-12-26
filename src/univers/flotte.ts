import * as T from 'three';
import { GARDE, type Kit, type Modele, type ReglageEngin } from '../lib/engins';
import { FICHES } from '../lib/conduite';
import { etatGreffes, greffe, type Objet } from './greffes';
import { Atelier, type P3 } from './maquettes';
import { VERRE, type Peinture } from './parure';
import { caisseCuriosity, caisseJeep } from './poses';
import { gaine } from './quincaille';
import { frein, ressort, roueMaille, visserie } from './roues';
import { Chassis, type Essieu } from './quincaille';
import type { Siege } from './scaphandre';

/**
 * Le parc d'engins en pièces détachées. Une unité vaut un mètre, +z devant, +x à gauche, y = 0 sous les roues.
 * La caisse ne fait qu'une pièce : châssis, carrosserie et organes. Les niveaux et le kit changent sa forme, la peinture non.
 */
const [OR, SOMBRE, ALU, ACIER, GOMME, TITANE] = ['#d9a441', '#2c2f36', '#b9bec6', '#6b6f76', '#26282c', '#c9ced6'];
/** Teintes repeintes par les réglages : carrosserie laquée, coque en carbone, tubes du châssis. */
const [CAR, CARB, CHA] = ['#c8cbd0', '#30343a', '#9298a0'];
const [NOIR, GRILLE, TOILE, HOUSSE] = ['#1d1e22', '#3a3d44', '#4a4d53', '#d6d5cf'];
const H = Math.PI / 2;
type V2 = [number, number];
/** Un flanc découpé dans une plaque épaisse, arêtes chanfreinées. Le contour se donne en (z, y) ; `w` est la largeur. */
function prof(a: Atelier, pts: V2[], w: number, col: string, x = 0, b = 0.012, s = 0.4) {
  const e = Math.max(0.002, w - 2 * b); const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v))), { depth: e, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -e / 2); return a.add(g, col, [x, 0, 0], [0, -H, 0], s);
}
/** Une tôle à plat, découpée en (x, z). */
function tole(a: Atelier, pts: V2[], y: number, e: number, col: string, s = 0.4, b = 0.004) {
  const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([u, v]) => new T.Vector2(u, v))), { depth: Math.max(0.001, e - 2 * b), bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, b); return a.add(g, col, [0, y + e, 0], [H, 0, 0], s);
}
/** Un tube cintré à angles vifs, soudé à chaque coude. */
function tubes(a: Atelier, p: P3[], r: number, col: string) { for (let i = 1; i < p.length; i++) a.bar(p[i - 1], p[i], r, col); for (let i = 1; i < p.length - 1; i++) a.add(new T.SphereGeometry(r * 1.02, 10, 8), col, p[i], [0, 0, 0], 0.2); return a; }
/** Aile au-dessus d'une roue : un arc de tôle, de l'angle `a0` à `a1` comptés depuis l'avant. */
function aile(a: Atelier, x: number, y: number, z: number, r: number, w: number, a0: number, a1: number, col: string, e = 0.018) {
  const n = 18; const p: V2[] = []; for (let i = 0; i <= n; i++) { const t = a0 + ((a1 - a0) * i) / n; p.push([z + Math.cos(t) * (r + e), y + Math.sin(t) * (r + e)]); } for (let i = n; i >= 0; i--) { const t = a0 + ((a1 - a0) * i) / n; p.push([z + Math.cos(t) * r, y + Math.sin(t) * r]); } prof(a, p, w, col, x, 0.004);
  // Bords roulés, nervure centrale emboutie, et les écrous de la patte qui la tient.
  const arc = (u: number, h: number, q: number) => a.add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / 12; return new T.Vector3(u, y + Math.sin(t) * h, z + Math.cos(t) * h); })), 26, q, 8), col, [0, 0, 0], [0, 0, 0], 0.4);
  for (const s of [-1, 1]) { arc(x + (s * w) / 2, r + e * 0.5, 0.0105); arc(x + s * w * 0.2, r + e * 0.72, 0.009); }
  for (const t of [a0 + 0.12, H - 0.1, H + 0.1, a1 - 0.12]) for (const s of [-0.36, 0, 0.36]) a.cyl(0.0085, 0.0085, 0.01, TITANE, [x + s * w, y + Math.sin(t) * (r + e + 0.004), z + Math.cos(t) * (r + e + 0.004)], [H - t, 0, 0], 0.6, 6);
  // Dessous : deux arceaux de renfort, visibles quand la roue plonge.
  for (const t of [a0 + 0.35, a1 - 0.35]) a.box([w * 0.94, 0.012, 0.03], CHA, [x, y + Math.sin(t) * (r - 0.006), z + Math.cos(t) * (r - 0.006)], [H - t, 0, 0], 0.4);
  return a;
}
/** Un garde-boue en tôle pliée : plis cintrés, bords roulés, nervures embouties, bavette en gomme et équerres boulonnées. `l` : la ligne de la tôle en (z, y), de l'avant vers l'arrière ou l'inverse ; `b` : côté de la bavette, le bout de la ligne ou rien. */
function pans(a: Atelier, x: number, w: number, l: V2[], col: string, { r = 0.07, e = 0.012, bavette = 0 }: { r?: number; e?: number; bavette?: number } = {}) {
  const c: V2[] = [l[0]]; for (let i = 1; i < l.length - 1; i++) { const [p, q, s] = [l[i - 1], l[i], l[i + 1]]; const vers = (o: V2): V2 => { const d = Math.hypot(o[0] - q[0], o[1] - q[1]); const k = Math.min(r, d * 0.45) / d; return [q[0] + (o[0] - q[0]) * k, q[1] + (o[1] - q[1]) * k]; }; const [A, B] = [vers(p), vers(s)]; for (let k = 0; k <= 6; k++) { const t = k / 6; c.push([0, 1].map((n) => (1 - t) ** 2 * A[n] + 2 * t * (1 - t) * q[n] + t * t * B[n]) as V2); } } c.push(l[l.length - 1]);
  const nor = c.map((_, i): V2 => { const [p, q] = [c[Math.max(0, i - 1)], c[Math.min(c.length - 1, i + 1)]]; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); const s = q[0] > p[0] ? 1 : -1; return [(-(q[1] - p[1]) / d) * s, ((q[0] - p[0]) / d) * s]; }); const dec = (h: number) => c.map((p, i): V2 => [p[0] + nor[i][0] * h, p[1] + nor[i][1] * h]);
  prof(a, [...dec(e), ...c.slice().reverse()], w, col, x, 0.002); const fil = (u: number, h: number, q: number, seg = 8) => { const g = new T.CurvePath<T.Vector3>(); const p = dec(h).map(([z, y]) => new T.Vector3(u, y, z)); for (let i = 1; i < p.length; i++) g.add(new T.LineCurve3(p[i - 1], p[i])); a.add(new T.TubeGeometry(new T.CatmullRomCurve3(p, false, 'centripetal'), c.length * 2, q, seg), col, [0, 0, 0], [0, 0, 0], 0.4); };
  for (const s of [-1, 1]) { fil(x + (s * w) / 2, e * 0.2, 0.0095); fil(x + s * w * 0.24, e * 0.55, 0.0085, 6); }
  const m = Math.floor(c.length / 2); for (const i of [Math.round(m * 0.5), c.length - 1 - Math.round(m * 0.5)]) for (const s of [-0.4, -0.13, 0.13, 0.4]) a.cyl(0.0085, 0.0085, 0.008, TITANE, [x + s * w, dec(e + 0.002)[i][1], dec(e + 0.002)[i][0]], [Math.atan2(nor[i][0], nor[i][1]), 0, 0], 0.6, 6);
  if (bavette) { const [z, y] = c[bavette > 0 ? c.length - 1 : 0]; const [z1] = c[bavette > 0 ? c.length - 2 : 1]; const s = Math.sign(z - z1); prof(a, [[z - s * 0.012, y + 0.03], [z + s * 0.03, y - 0.17], [z + s * 0.022, y - 0.172], [z - s * 0.022, y + 0.026]], w * 0.92, GOMME, x, 0.001).box([w * 0.94, 0.022, 0.006], ALU, [x, y + 0.012, z - s * 0.002], [0, 0, 0], 0.5); for (const k of [-0.36, -0.12, 0.12, 0.36]) a.cyl(0.007, 0.007, 0.014, TITANE, [x + k * w, y + 0.012, z + s * 0.004], [H, 0, 0], 0.6, 6); }
  return a;
}
/** Triangle de suspension, porte-moyeu et moteur de roue. `s` : côté. */
function train(c: Chassis, s: number, z: number, xc: number, xr: number, yc: number, R: number, l = 0.2, h = 0.17) {
  const t = c.essieu(s, z, xc, xr, R); let a = t.bras; for (const k of [0, h]) for (const e of [-l, l]) for (const f of [-1, 1]) c.box([0.06, 0.075, 0.008], CHA, [s * (xc - 0.012), yc + k * 0.9, z + e + f * 0.032], [0, 0, 0], 0.4);
  // Cardan sous soufflet, barre de direction, câble et durite bridés au triangle.
  a.bar([s * (xc - 0.1), yc + h * 0.42, z], [s * (xr - 0.03), R, z], 0.016, ACIER); for (const [k, w] of [[0.16, 0.034], [0.86, 0.04]]) for (let i = 0; i < 5; i++) { const q = k + i * 0.018; const x = xc - 0.1 + (xr - 0.03 - xc + 0.1) * q; a.add(new T.TorusGeometry(w - Math.abs(i - 2) * 0.003 - i * 0.002, 0.007, 7, 20), GOMME, [s * x, yc + h * 0.42 + (R - yc - h * 0.42) * q, z], [0, H, 0], 0.1); }
  a.bar([s * (xc - 0.02), yc + h * 0.3, z - l * 0.62], [s * (xr - 0.01), R + 0.01, z - 0.1], 0.0105, ALU).add(new T.SphereGeometry(0.019, 14, 10), GRILLE, [s * (xr - 0.01), R + 0.01, z - 0.1], [0, 0, 0], 0.4); gaine(a, [[s * (xc - 0.02), yc + h * 0.94 + 0.03, z + l], [s * (xc + (xr - xc) * 0.4), yc + h * 0.94 + (R + h * 0.5 - yc - h * 0.94) * 0.4 + 0.03, z + l * 0.62], [s * (xr - 0.06), R + h * 0.5 + 0.035, z + l * 0.14], [s * (xr - 0.005), R + 0.09, z + 0.05]], 0.0075, GOMME, 3); gaine(a, [[s * (xc - 0.02), yc + h * 0.94 + 0.032, z + l - 0.02], [s * (xc + (xr - xc) * 0.4), yc + h * 0.94 + (R + h * 0.5 - yc - h * 0.94) * 0.4 + 0.044, z + l * 0.55], [s * (xr - 0.06), R + h * 0.5 + 0.05, z + l * 0.08], [s * (xr - 0.02), R + 0.12, z]], 0.0048, '#8b2f2a', 0);
  for (const k of [0, h]) a.add(new T.SphereGeometry(0.03, 16, 12), GRILLE, [s * (xr - 0.02), R - h / 2 + k, z], [0, 0, 0], 0.4); for (const k of [0, h]) { a.bar([s * xc, yc + k * 0.9, z - l], [s * (xr - 0.02), R - h / 2 + k, z], 0.019, CHA).bar([s * xc, yc + k * 0.9, z + l], [s * (xr - 0.02), R - h / 2 + k, z], 0.019, CHA); }
  for (const e of [-l, l]) for (const k of [0, h]) a.cyl(0.03, 0.03, 0.05, GOMME, [s * xc, yc + k * 0.9, z + e], [H, 0, 0], 0.1, 14).cyl(0.012, 0.012, 0.09, TITANE, [s * xc, yc + k * 0.9, z + e], [H, 0, 0], 0.6, 6);
  a = t.porte; a.box([0.03, 0.035, 0.12], TITANE, [s * (xr - 0.005), R + 0.01, z - 0.06], [0, 0, 0], 0.5); for (let k = 0; k < 6; k++) a.add(new T.TorusGeometry(0.116, 0.0045, 6, 36), ALU, [s * (xr + 0.012 + k * 0.015), R, z], [0, H, 0], 0.5); a.box([0.05, h + 0.09, 0.09], TITANE, [s * xr, R, z], [0, 0, 0], 0.5).cyl(0.115, 0.115, 0.1, GRILLE, [s * (xr + 0.05), R, z], [0, 0, H], 0.4, 24).cyl(0.085, 0.085, 0.12, ALU, [s * (xr + 0.05), R, z], [0, 0, H], 0.6, 24);
  frein(a, s, s * (xr - 0.05), R, z); visserie(a, 8, 0.1, s * (xr + 0.004), 0.007); return t;
}
/** Siège à armature : assise, renforts, dossier assez reculé pour le sac de survie, harnais. */
function baquet(a: Atelier, x: number, y: number, z: number) {
  prof(a, [[z - 0.5, y - 0.1], [z + 0.3, y - 0.1], [z + 0.33, y - 0.04], [z + 0.28, y - 0.02], [z - 0.44, y - 0.05], [z - 0.56, y + 0.56], [z - 0.62, y + 0.56], [z - 0.55, y - 0.04]], 0.5, CARB, x, 0.006);
  a.box([0.42, 0.045, 0.52], TOILE, [x, y - 0.035, z + 0.0], [0, 0, 0], 0, 0.3); for (const e of [-1, 1]) prof(a, [[z - 0.4, y - 0.08], [z + 0.24, y - 0.08], [z + 0.2, y + 0.06], [z - 0.36, y + 0.12]], 0.035, CARB, x + e * 0.265, 0.006).box([0.045, 0.012, 0.1], '#8f949c', [x + e * 0.13, y + 0.18, z - 0.51], [0, 0, 0], 0.3);
}
/** Volant à trois branches et petit écran. */
function poste(a: Atelier, x: number, y: number, z: number, r = 0.15) {
  a.add(new T.TorusGeometry(r, 0.014, 10, 36), SOMBRE, [x, y, z], [-0.55, 0, 0], 0.2); for (const w of [0.3, Math.PI - 0.3, -H]) a.bar([x, y, z], [x + Math.cos(w) * r, y + Math.sin(w) * r * 0.85, z + Math.sin(w) * r * 0.52], 0.009, ALU); a.bar([x, y, z], [x, y - 0.12, z + 0.26], 0.018, GRILLE);
  a.box([0.26, 0.15, 0.025], GRILLE, [x, y + 0.1, z + 0.24], [-0.5, 0, 0], 0.3).box([0.23, 0.12, 0.004], '#16202b', [x, y + 0.106, z + 0.226], [-0.5, 0, 0], 0.9);
}
/** Greffe un objet numérisé. Rend faux s'il n'est pas encore là : à l'appelant de s'en passer ou de le remplacer. */
const pose = (a: Atelier, id: Objet, at: P3, rot?: P3, k?: number) => { const g = greffe(id, at, rot, k); if (g) a.g.push(g); return !!g; };
const boulons = (a: Atelier, n: number, r: number, x: number, d = 0.012) => { for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2; a.cyl(d, d, 0.02, TITANE, [x, Math.cos(w) * r, Math.sin(w) * r], [0, 0, H], 0.6, 6); } };

/** Une ligne de rivets sur un flanc, de p à q ; `s` : côté vers lequel ils dépassent. */
const rivets = (a: Atelier, p: P3, q: P3, n: number, s: number, d = 0.0065) => { for (let i = 0; i < n; i++) { const k = i / (n - 1); a.add(new T.SphereGeometry(d, 8, 4, 0, Math.PI * 2, 0, H), ALU, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k], [0, 0, -s * H], 0.6); } };

/* ---------- Organes : leur forme suit le niveau ---------- */
/** Le bloc moteur, posé par son dessous. */
function moteur(a: Atelier, [x, y, z]: P3, n: number, k = 1) {
  const w = (0.4 + 0.1 * n) * k; const h = (0.2 + 0.045 * n) * k; const l = (0.32 + 0.06 * n) * k; const m = y + h / 2;
  prof(a, [[z - l / 2, y], [z + l / 2, y], [z + l / 2, y + h * 0.7], [z + l * 0.3, y + h], [z - l * 0.36, y + h], [z - l / 2, y + h * 0.74]], w, n > 2 ? CARB : GRILLE, x, 0.012); for (let i = 0; i < 7; i++) a.box([0.012, h * 0.22, l * 0.6], ALU, [x + (i / 6 - 0.5) * w * 0.7, y + h + h * 0.08, z - l * 0.03], [0, 0, 0], 0.5);
  if (n < 2) return; for (const s of [-1, 1]) { a.cyl(0.085 * k, 0.085 * k, l * 0.8, '#b08c4e', [x + s * (w / 2 + 0.06 * k), m, z], [H, 0, 0], 0.5, 26); for (const e of [-1, 1]) a.cyl(0.095 * k, 0.095 * k, 0.03, ALU, [x + s * (w / 2 + 0.06 * k), m, z + e * l * 0.4], [H, 0, 0], 0.6, 26); a.tuyau([[x + s * w * 0.32, y + h, z + l * 0.2], [x + s * w * 0.42, y + h * 1.35, z], [x + s * (w / 2 + 0.05 * k), m + 0.08 * k, z - l * 0.3]], 0.02 * k, TITANE, 0.6); }
  if (n < 3) return; const t = z - l * 0.5 - 0.05 * k; a.add(new T.TorusGeometry(0.12 * k, 0.026 * k, 10, 36), TITANE, [x, m + 0.03 * k, t], [0, 0, 0], 0.7).add(new T.TorusGeometry(0.088 * k, 0.008 * k, 8, 36), VERRE, [x, m + 0.03 * k, t - 0.02 * k], [0, 0, 0], 1).cyl(0.032 * k, 0.05 * k, 0.07 * k, ALU, [x, m + 0.03 * k, t], [-H, 0, 0], 0.7, 20);
  for (let i = 0; i < 12; i++) { const w2 = (i / 12) * Math.PI * 2; a.box([0.007, 0.085 * k, 0.03 * k], ALU, [x + Math.sin(w2) * 0.066 * k, m + 0.03 * k + Math.cos(w2) * 0.066 * k, t], [0, 0.5, -w2], 0.6); } for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) a.tuyau([[x + s * w * 0.28, y + h * 0.95, z + (i - 1) * l * 0.22], [x + s * w * 0.56, y + h * 1.25, z + (i - 1.3) * l * 0.2], [x + s * w * 0.42, y + h * 0.9, t + 0.05 * k]], 0.015 * k, OR, 0.8); a.box([0.008, 0.014, l * 0.6], VERRE, [x + s * (w / 2 + 0.003), y + h * 0.35, z], [0, 0, 0], 1); }
}
/** Les tuyères du boost, tournées vers l'arrière. Rend le centre de chaque sortie et son échelle. */
function tuyeres(a: Atelier, [x, y, z]: P3, n: number, ecart: number, k = 1): { ou: P3[]; k: number } {
  const e = [0.75, 1.15, 1.05][n - 1] * k; const ou: P3[] = [];
  for (const s of [-1, 1]) for (const j of n > 2 ? [-1, 1] : [0]) {
    const at: P3 = [x + s * ecart, y + j * 0.085 * k, z]; a.add(new T.LatheGeometry([[0.048, -0.06], [0.05, -0.055], [0.05, 0], [0.05, 0], [0.026, 0.035], [0.024, 0.045], [0.04, 0.085], [0.058, 0.13], [0.066, 0.165], [0.066, 0.165], [0.06, 0.165], [0.05, 0.12], [0.02, 0.05]].map(([r, h]) => new T.Vector2(r * e, h * e)), 32), n > 1 ? TITANE : ACIER, at, [-H, 0, 0], 0.6).cyl(0.055 * e, 0.055 * e, 0.03 * e, NOIR, [at[0], at[1], at[2] - 0.06 * e], [H, 0, 0], 0.1, 24);
    if (n > 2) a.add(new T.TorusGeometry(0.068 * e, 0.0075 * e, 8, 32), VERRE, [at[0], at[1], at[2] - 0.162 * e], [0, 0, 0], 1); a.box([0.05, 0.05, 0.12], GRILLE, [at[0], at[1], z + 0.06], [0, 0, 0], 0.3); ou.push([at[0], at[1], at[2] - 0.17 * e]);
  }
  if (n > 1) for (const s of [-1, 1]) { const R = (n > 2 ? 0.095 : 0.08) * k; const at: P3 = [x + s * (ecart + 0.19 * k), y + 0.03, z + 0.12]; a.add(new T.CapsuleGeometry(R, 0.24 * k, 8, 24), n > 2 ? CARB : OR, at, [H, 0, 0], 0.6); for (const d of [-0.09, 0.09]) a.add(new T.TorusGeometry(R + 0.004, 0.008, 6, 28), ALU, [at[0], at[1], at[2] + d * k], [0, 0, 0], 0.6); a.tuyau([[at[0], at[1] - R * 0.4, at[2] - 0.18 * k], [at[0] - s * 0.06, at[1] - 0.06, z - 0.02], [x + s * ecart, y, z + 0.02]], 0.011, TITANE, 0.6); }
  return { ou, k: e };
}
/** Un projecteur encastré dans son boîtier : bol, vitre et cerclage. */
const projo = (a: Atelier, [x, y, z]: P3, r: number) => a.cyl(r * 1.22, r * 0.9, r * 1.7, GRILLE, [x, y, z - r * 0.85], [H, 0, 0], 0.4, 28).add(new T.TorusGeometry(r * 1.1, r * 0.13, 8, 32), ALU, [x, y, z], [0, 0, 0], 0.7).cyl(r, r, 0.01, VERRE, [x, y, z - 0.004], [H, 0, 0], 1, 28).box([r * 0.5, r * 1.3, r * 0.5], GRILLE, [x, y - r * 1.3, z - r * 0.9]);
/** L'éclairage : un projecteur, deux, puis deux et une rampe. Rend les points lumineux. */
function eclairage(a: Atelier, [, y, z]: P3, n: number, ecart: number, r: number, rampe: [number, number, number]): P3[] {
  if (n < 2) { projo(a, [0, y, z], r * 1.1); return [[0, y, z]]; } const l: P3[] = []; for (const s of [-1, 1]) { projo(a, [s * ecart, y, z], r * (n > 2 ? 1.2 : 1)); l.push([s * ecart, y, z]); } if (n < 3) return l;
  const [ry, rz, rw] = rampe; const c = Math.round(rw / 0.075); a.box([rw * 2 + 0.05, 0.075, 0.07], NOIR, [0, ry, rz - 0.03], [0, 0, 0], 0.4, 0.12); for (const s of [-1, 1]) a.box([0.03, 0.1, 0.05], ALU, [s * (rw - 0.06), ry - 0.06, rz - 0.04], [0, 0, 0], 0.4); for (let i = 0; i < c * 2; i++) { const x = ((i + 0.5) / (c * 2) - 0.5) * rw * 2; a.box([(rw / c) * 0.82, 0.05, 0.006], VERRE, [x, ry, rz + 0.006], [0, 0, 0], 1, 0.1); if (i % 2) l.push([x - rw / c / 2, ry, rz + 0.01]); } return l;
}
interface Ancre { /** Galerie : centre, demi-largeur, longueur. */ toit: [P3, number, number]; /** Panneaux latéraux : écart, hauteur du bas, z, longueur. */ flanc: [number, number, number, number]; haut?: number }
function garnis(a: Atelier, kit: Kit, { toit: [[x, y, z], w, l], flanc: [fx, fy, fz, fl], haut = 0.34 }: Ancre) {
  if (kit === 'expedition') {
    for (const s of [-1, 1]) tubes(a, [[x + s * w, y, z - l / 2], [x + s * w, y + 0.1, z - l / 2], [x + s * w, y + 0.1, z + l / 2], [x + s * w, y, z + l / 2]], 0.013, CHA); for (const e of [-1, 1]) a.bar([x - w, y + 0.1, z + (e * l) / 2], [x + w, y + 0.1, z + (e * l) / 2], 0.013, CHA); for (let i = 0; i < 5; i++) a.box([w * 2, 0.012, 0.035], CHA, [x, y + 0.006, z + (i / 4 - 0.5) * l * 0.94], [0, 0, 0], 0.4);
    a.box([w * 0.95, 0.2, l * 0.62], HOUSSE, [x - w * 0.46, y + 0.115, z], [0, 0, 0], 0, 0.25); if (!pose(a, 'ammo_box', [x + w * 0.5, y + 0.012, z + l * 0.16], [0, H, 0]) || !pose(a, 'ammo_box', [x + w * 0.5, y + 0.012, z + l * 0.36], [0, H, 0])) a.box([w * 0.8, 0.17, l * 0.4], OR, [x + w * 0.5, y + 0.1, z + l * 0.22], [0, 0, 0], 0.6, 0.1).box([w * 0.82, 0.026, l * 0.42], ALU, [x + w * 0.5, y + 0.19, z + l * 0.22], [0, 0, 0], 0.5); for (const d of [-0.13, 0.03]) a.add(new T.CapsuleGeometry(0.066, w * 0.5, 6, 20), TITANE, [x + w * 0.5, y + 0.075, z + d * l * 1.6], [0, 0, H], 0.6); for (const d of [-0.2, 0.2]) a.box([w * 1.0, 0.008, 0.03], SOMBRE, [x - w * 0.46, y + 0.22, z + d * l], [0, 0, 0], 0);
  } else if (kit === 'radiateurs') for (const s of [-1, 1]) {
    const inc = s * 0.2; a.box([0.02, haut, fl], '#e4e6e8', [s * fx, fy + haut / 2, fz], [0, 0, -inc], 0.6, 0.1); for (let i = 0; i < 9; i++) a.box([0.008, haut * 0.94, 0.012], ALU, [s * (fx + 0.012), fy + haut / 2, fz + (i / 8 - 0.5) * fl * 0.94], [0, 0, -inc], 0.6); for (const e of [-1, 1]) a.bar([s * (fx - 0.12), fy + haut * 0.4, fz + e * fl * 0.36], [s * fx, fy + haut * 0.5, fz + e * fl * 0.36], 0.012, CHA); a.tuyau([[s * (fx - 0.1), fy + 0.02, fz - fl * 0.4], [s * (fx - 0.04), fy + 0.02, fz], [s * (fx - 0.1), fy + 0.02, fz + fl * 0.4]], 0.014, OR, 0.7);
  }
}

/* ---------- Roues ---------- */
/** `n` : niveau. Plus il monte, plus la roue est large et ses crampons hauts ; au troisième, ils sont en titane. */
function roue(id: Modele, R0: number, n: number): T.BufferGeometry {
  const r = new Atelier(); const G = GARDE[n - 1]; const R = R0 + G.rayon; const k = G.large; const cr = n > 2 ? TITANE : GOMME; const lug = 0.022 + 0.011 * (n - 1);
  const couronne = (nb: number, w: number, l: number, inc: number, x0: number, dec = 0) => { for (let i = 0; i < nb; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? dec : 0)) / nb) * Math.PI * 2; r.box([w, lug, l], cr, [s * x0, Math.cos(a) * (R - lug * 0.35), Math.sin(a) * (R - lug * 0.35)], [a, s * inc, 0], n > 2 ? 0.6 : 0.05, 0.06); } };
  /** Pneu : flancs droits, épaulement vif, bande de roulement plate. */
  const gomme = (w: number, rr: number) => { const b = R - lug * 0.8; const D = b - rr;
    // Flanc bombé : talon, deux nervures moulées, épaulement.
    const flanc = (s: number): V2[] => ([[0, 0.4], [0.03, 0.455], [0.1, 0.475], [0.1, 0.475], [0.11, 0.487], [0.15, 0.487], [0.16, 0.482], [0.16, 0.482], [0.42, 0.515], [0.6, 0.516], [0.6, 0.516], [0.61, 0.527], [0.65, 0.526], [0.66, 0.513], [0.66, 0.513], [0.84, 0.488], [0.84, 0.488], [1, 0.4]] as V2[]).map(([u, x]) => [rr + D * u, s * w * x]);
    // Barrettes d'épaulement, entre les crampons.
    for (let i = 0; i < 34; i++) for (const s of [-1, 1]) { const q = (i / 34) * Math.PI * 2; r.box([0.012, D * 0.17, 0.016], GOMME, [s * w * 0.497, Math.cos(q) * (rr + D * 0.76), Math.sin(q) * (rr + D * 0.76)], [q, 0, 0], 0.05, 0.1); } r.add(new T.LatheGeometry(([...flanc(-1), ...[-0.4, -0.13, -0.125, -0.1, -0.095, 0.095, 0.1, 0.125, 0.13, 0.4].flatMap((x, i): V2[] => { const c = i === 2 || i === 3 || i === 6 || i === 7; return [[b - (c ? 0.009 : 0), w * x], [b - (c ? 0.009 : 0), w * x]]; }), ...flanc(1).reverse()] as V2[]).map(([x, y]) => new T.Vector2(x, y)), 56), GOMME, [0, 0, 0], [0, 0, H], 0.08); };
  const jante = (w: number, rr: number, col: string) => r.add(new T.LatheGeometry(([[rr - 0.03, -w * 0.3], [rr - 0.012, -w * 0.4], [rr - 0.012, -w * 0.4], [rr + 0.012, -w * 0.43], [rr + 0.012, -w * 0.43], [rr + 0.012, -w * 0.39], [rr + 0.012, w * 0.39], [rr + 0.012, w * 0.43], [rr + 0.012, w * 0.43], [rr - 0.012, w * 0.4], [rr - 0.012, w * 0.4], [rr - 0.03, w * 0.3]] as V2[]).map(([x, y]) => new T.Vector2(x, y)), 48), col, [0, 0, 0], [0, 0, H], 0.6);
  /** Branches découpées dans une tôle. */
  const branches = (nb: number, rr: number, l0: number, l1: number, x: number, col: string) => { for (let i = 0; i < nb; i++) for (const s of [-1, 1]) { const g = new T.ExtrudeGeometry(new T.Shape([[-l0, 0.05], [l0, 0.05], [l1, rr], [-l1, rr]].map(([u, v]) => new T.Vector2(u, v))), { depth: 0.012, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 1 }).rotateY(H).rotateX((i / nb) * Math.PI * 2); r.add(g, col, [s * x - 0.006, 0, 0], [0, 0, 0], 0.6); } };
  if (id === 'curiosity') {
    // Jante fine, crampons, cinq lames souples en titane.
    r.cyl(R, R, 0.4 * k, '#8a8e95', [0, 0, 0], [0, 0, H], 0.4, 48).cyl(R - 0.035, R - 0.035, 0.41 * k, '#2b2d32', [0, 0, 0], [0, 0, H], 0.1, 40).cyl(0.07, 0.07, 0.43 * k, ALU, [0, 0, 0], [0, 0, H], 0.6, 20); for (let i = 0; i < 24; i++) { const w = (i / 24) * Math.PI * 2; r.box([0.4 * k, 0.016 + (n - 1) * 0.011, 0.018], n > 2 ? TITANE : '#5f636a', [0, Math.cos(w) * (R + 0.004), Math.sin(w) * (R + 0.004)], [w, 0, 0], n > 2 ? 0.6 : 0.2); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const w = (i / 5) * Math.PI * 2; r.box([0.014, 0.17, 0.045], ALU, [s * 0.208 * k, Math.cos(w) * 0.13, Math.sin(w) * 0.13], [w + 0.35, 0, 0], 0.5); } return r.end();
  }
  if (id === 'lrv') {
    roueMaille(r, R, k, [0.012, 0.018, 0.024][n - 1], n - 1); return r.end();
  }
  if (id === 'buggy') { const w = 0.27 * k; gomme(w, 0.235); jante(w, 0.235, ALU); branches(5, 0.225, 0.026, 0.05, w * 0.3, CHA); r.cyl(0.06, 0.06, w * 0.86, GRILLE, [0, 0, 0], [0, 0, H], 0.4, 24); couronne(20, w * 0.3, 0.05, 0.12, w * 0.33, 0.5); for (let i = 0; i < 20; i++) { const a = ((i + 0.25) / 20) * Math.PI * 2; r.box([w * 0.26, lug, 0.044], cr, [0, Math.cos(a) * (R - lug * 0.35), Math.sin(a) * (R - lug * 0.35)], [a, 0, 0], 0.1, 0.06); } boulons(r, 16, 0.24, w * 0.42, 0.007); boulons(r, 16, 0.24, -w * 0.42, 0.007); return r.end(); }
  if (id === 'mule') { const w = 0.36 * k; gomme(w, 0.27); jante(w, 0.27, ACIER); r.cyl(0.255, 0.255, 0.02, ACIER, [w * 0.2, 0, 0], [0, 0, H], 0.5, 40).cyl(0.255, 0.255, 0.02, ACIER, [-w * 0.2, 0, 0], [0, 0, H], 0.5, 40).cyl(0.1, 0.12, w * 0.8, GRILLE, [0, 0, 0], [0, 0, H], 0.4, 28); for (const s of [-1, 1]) { boulons(r, 10, 0.165, s * w * 0.24, 0.014); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; r.cyl(0.034, 0.034, 0.024, NOIR, [s * w * 0.2, Math.cos(a) * 0.218, Math.sin(a) * 0.218], [0, 0, H], 0, 16); } } couronne(17, w * 0.56, 0.055, 0.62, w * 0.235, 0.5); return r.end(); }
  // Roue sans air de l'intercepteur : la bande de roulement tient par des lames souples.
  const w = 0.3 * k; const b = R - lug * 0.8; r.add(new T.LatheGeometry(([[b - 0.03, -w / 2], [b - 0.012, -w / 2], [b, -w * 0.45], [b, -w * 0.45], [b, w * 0.45], [b, w * 0.45], [b - 0.012, w / 2], [b - 0.03, w / 2], [b - 0.03, w / 2], [b - 0.03, -w / 2]] as V2[]).map(([x, y]) => new T.Vector2(x, y)), 60), GOMME, [0, 0, 0], [0, 0, H], 0.1); r.add(new T.LatheGeometry(([[0.17, -w * 0.44], [0.185, -w * 0.44], [0.185, -w * 0.44], [0.185, w * 0.44], [0.185, w * 0.44], [0.17, w * 0.44]] as V2[]).map(([x, y]) => new T.Vector2(x, y)), 44), TITANE, [0, 0, 0], [0, 0, H], 0.7);
  const m = (0.185 + b - 0.03) / 2; const l = b - 0.03 - 0.185; for (let i = 0; i < 30; i++) for (const s of [-1, 1]) { const a = (i / 30) * Math.PI * 2; r.box([w * 0.44, l * 1.04, 0.007], GRILLE, [s * w * 0.24, Math.cos(a) * m, Math.sin(a) * m], [a + s * 0.42, 0, 0], 0.3); }
  branches(7, 0.175, 0.016, 0.03, w * 0.34, CARB); r.cyl(0.055, 0.055, w * 0.9, TITANE, [0, 0, 0], [0, 0, H], 0.7, 24); boulons(r, 7, 0.036, w * 0.46, 0.006); couronne(30, w * 0.42, 0.024, 0.3, w * 0.23, 0.5); return r.end();
}

/* ---------- Chenilles ---------- */
export interface Chenilles { g: T.BufferGeometry; /** Fait défiler les patins : chemin parcouru par la chenille de droite, puis celle de gauche. */ roule: (d: number, g: number) => void }
const VOIE = 0.95;
function chenilles(n: number): Chenilles {
  const w = [0.38, 0.46, 0.56][n - 1]; const th = 0.032; const haut = 0.024 + 0.014 * n; const base = th + haut; const y0 = 0.2 + base;
  // Le chemin : l'enveloppe des roues, comme un élastique tendu.
  const ronds: [number, number, number][] = [[-1.24, 0.56, 0.23], [-0.86, y0, 0.2], [0.86, y0, 0.2], [1.26, 0.54, 0.21]]; const pts: V2[] = []; for (const [z, y, r] of ronds) for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; pts.push([z + Math.cos(a) * (r + th / 2), y + Math.sin(a) * (r + th / 2)]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const croix = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const demi = (l: V2[]) => { const h: V2[] = []; for (const p of l) { while (h.length > 1 && croix(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; const env = [...demi(pts), ...demi([...pts].reverse())];
  const cum = [0]; for (let i = 0; i < env.length; i++) { const [a, b] = [env[i], env[(i + 1) % env.length]]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const L = cum[env.length]; const N = 46; const pas = L / N;
  const ou = (s: number): [number, number, number] => { let d = ((s % L) + L) % L; let i = 0; while (cum[i + 1] < d) i++; const [a, b] = [env[i], env[(i + 1) % env.length]]; const q = (d - cum[i]) / (cum[i + 1] - cum[i] || 1); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
  // Un patin : semelle, crampon vers le sol, dent de guidage vers les roues. L'enveloppe tourne dans le sens direct : le dehors est à droite du chemin.
  const m = new Atelier(); m.box([w, th, pas * 0.88], ACIER, [0, 0, 0], [0, 0, 0], 0.4, 0.1).box([w * 0.98, haut, 0.022], n > 2 ? TITANE : ACIER, [0, -(th + haut) / 2, 0], [0, 0, 0], 0.5, 0.06).box([0.05, 0.05, 0.035], GRILLE, [0, th / 2 + 0.022, 0], [0, 0, 0], 0.3, 0.1); if (n > 1) for (const s of [-1, 1]) m.box([0.02, haut * 0.9, pas * 0.7], n > 2 ? TITANE : ACIER, [s * w * 0.4, -(th + haut) / 2, 0], [0, 0, 0], 0.5, 0.06); const un = m.end(); const V = un.attributes.position.count; const [P, Q] = [un.attributes.position.array as Float32Array, un.attributes.normal.array as Float32Array];
  const g = new T.BufferGeometry(); const tot = V * N * 2; const [p, q] = [new T.BufferAttribute(new Float32Array(tot * 3), 3).setUsage(T.DynamicDrawUsage), new T.BufferAttribute(new Float32Array(tot * 3), 3).setUsage(T.DynamicDrawUsage)]; g.setAttribute('position', p); g.setAttribute('normal', q);
  for (const [nom, k] of [['aC', 4], ['aM', 1]] as const) { const o = un.attributes[nom].array as Float32Array; const t = new Float32Array(tot * k); for (let i = 0; i < N * 2; i++) t.set(o, i * V * k); g.setAttribute(nom, new T.BufferAttribute(t, k)); }
  const roule = (d: number, gauche: number) => {
    const [A, B] = [p.array as Float32Array, q.array as Float32Array]; let o = 0;
    for (const [x, s] of [[-VOIE, d], [VOIE, gauche]]) for (let i = 0; i < N; i++) { const [z, y, a] = ou(i * pas - (((s % pas) + pas) % pas)); const [c, e] = [Math.cos(a), Math.sin(a)]; for (let v = 0; v < V; v++, o += 3) { const [Y, Z] = [P[v * 3 + 1], P[v * 3 + 2]]; A[o] = x + P[v * 3]; A[o + 1] = y + Z * e + Y * c; A[o + 2] = z + Z * c - Y * e; const [n1, n2] = [Q[v * 3 + 1], Q[v * 3 + 2]]; B[o] = Q[v * 3]; B[o + 1] = n2 * e + n1 * c; B[o + 2] = n2 * c - n1 * e; } } p.needsUpdate = q.needsUpdate = true;
  }; roule(0, 0); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.4, 0), 2.2); return { g, roule };
}

/* ---------- Les cinq caisses ---------- */
export interface Train extends Omit<Essieu, 'bras' | 'porte'> { bras: T.BufferGeometry; porte: T.BufferGeometry }
export interface Pieces {
  caisse: T.BufferGeometry; /** Les trains roulants articulés, et de combien une roue peut remonter avant de toucher son aile. */ trains: Train[]; butee: number; /** La place du conducteur, quand l'engin en porte un. */ siege?: Siege; roue?: T.BufferGeometry; chenilles?: Chenilles; /** L'œil du conducteur. */ oeil: P3; /** Largeur des traces. */ large: number;
  /** Rayon au sol, et recul de la caméra. */ taille: number; loin: number; tuyeres: P3[]; /** Échelle des flammes. */ souffle: number; feux: P3[]; /** Teintes que chaque réglage repeint, et peinture de série. */ parties: { caisse: string[]; chassis: string[] }; serie: Record<string, Peinture>;
}
const LAQUE = { caisse: [CAR], chassis: [CHA] }; const laque = (c: string): Record<string, Peinture> => ({ [CAR]: { c, m: 12, s: 0.5 } });
const antenne = (a: Atelier, x: number, y: number, z: number, h: number) => a.cyl(0.018, 0.022, 0.05, GRILLE, [x, y + 0.025, z], [0, 0, 0], 0.3, 16).bar([x, y, z], [x - 0.02, y + h, z - 0.05], 0.0042, SOMBRE).add(new T.SphereGeometry(0.011, 10, 8), TITANE, [x - 0.02, y + h, z - 0.05], [0, 0, 0], 0.6);
type Caisse = Omit<Pieces, 'trains' | 'butee' | 'caisse' | 'roue' | 'chenilles' | 'large'>;
const FAIRE: Record<Modele, (a: Chassis, r: ReglageEngin, d: number, R: number) => Caisse> = {
  lrv(a, r, d) {
    const b = new Atelier(); caisseJeep(b, false, (s, z) => a.essieu(s, z, 0.58, 0.8, 0.41 + d)); a.g.push(b.end().translate(0, d, 0)); for (const t of a.trains) for (const p of [t.bras, t.porte]) for (const g of p.g) g.translate(0, d, 0);
    if (r.moteur > 1) moteur(a, [0, 0.36 + d, -1.72], r.moteur, 0.72); const j = tuyeres(a, [0, 0.42 + d, -1.62 - (r.moteur > 1 ? 0.2 : 0)], r.boost, r.moteur > 1 ? 0.36 : 0.24, 0.85); const feux = eclairage(a, [0, 0.4 + d, 1.62], r.lampes, 0.36, 0.055, [0.72 + d, 1.68, 0.34]);
    garnis(a, r.kit, { toit: [[0, 1.24 + d, -1.18], 0.5, 0.52], flanc: [0.72, 0.62 + d, -0.1, 0.9], haut: 0.3 });
    return { siege: { at: [0.36, 0.955 + d, -0.12], dos: -0.14, mains: [[0.085, 1.0 + d, 0.27], [0.5, 1.075 + d, 0.2]], prises: [1, 2], pieds: [[0.25, 0.625 + d, 0.59], [0.5, 0.625 + d, 0.55]] }, oeil: [0.36, 1.72 + d, 0.06], taille: 1.75, loin: 7.4, tuyeres: j.ou, souffle: j.k, feux, parties: { caisse: ['#b9682c', '#8d4c1e', '#d6d5cf', '#dfe2e6'], chassis: ['#aeb3bb', '#a4a9b1', '#9a9fa7'] }, serie: {} };
  },
  buggy(a, r, d, R) {
    const Y = d; const T1 = 0.024; const v = (x: number, y: number, z: number): P3 => [x, y + Y, z];
    // Plancher, longerons et cage : tout tient par les tubes.
    prof(a, [[-1.05, 0.4 + Y], [1.1, 0.4 + Y], [1.44, 0.52 + Y], [1.42, 0.55 + Y], [1.08, 0.435 + Y], [-1.05, 0.435 + Y]], 0.78, ALU, 0, 0.006);
    for (const s of [-1, 1]) {
      tubes(a, [v(s * 0.4, 0.46, -1.34), v(s * 0.4, 0.46, 1.1), v(s * 0.34, 0.6, 1.46)], T1, CHA); tubes(a, [v(s * 0.34, 0.66, 1.42), v(s * 0.44, 0.92, 0.86), v(s * 0.47, 1.98, 0.06), v(s * 0.47, 2.0, -0.6), v(s * 0.42, 1.12, -1.12), v(s * 0.4, 0.5, -1.36)], T1, CHA);
      tubes(a, [v(s * 0.44, 0.92, 0.86), v(s * 0.55, 0.86, 0.3), v(s * 0.55, 0.88, -0.62), v(s * 0.42, 1.12, -1.12)], T1, CHA); tubes(a, [v(s * 0.4, 0.46, -0.66), v(s * 0.55, 0.88, -0.62), v(s * 0.47, 2.0, -0.6)], T1, CHA); a.bar(v(s * 0.4, 0.46, 0.5), v(s * 0.55, 0.86, 0.3), T1 * 0.8, CHA).bar(v(s * 0.47, 1.98, 0.06), v(s * 0.55, 0.88, -0.62), T1 * 0.7, CHA);
      // Flancs laqués, rivetés sur la cage.
      prof(a, [[-0.58, 0.5 + Y], [0.5, 0.5 + Y], [0.72, 0.62 + Y], [0.62, 0.82 + Y], [0.28, 0.82 + Y], [-0.58, 0.84 + Y]], 0.022, CAR, s * 0.5, 0.005); prof(a, [[-0.46, 0.58 + Y], [-0.1, 0.58 + Y], [-0.06, 0.74 + Y], [-0.46, 0.75 + Y]], 0.012, CARB, s * 0.516, 0.003);
      rivets(a, v(s * 0.511, 0.525, -0.55), v(s * 0.511, 0.525, 0.48), 13, s); rivets(a, v(s * 0.511, 0.8, -0.55), v(s * 0.511, 0.795, 0.58), 14, s);
      const av = train(a, s, 1.32, 0.38, 0.8, 0.5 + Y, R, 0.17); const ar = train(a, s, -1.12, 0.4, 0.84, 0.48 + Y, R, 0.2);
      ressort(av.bras, v(s * 0.36, 0.98, 1.12), [s * 0.74, R + 0.06, 1.3], 0.055, '#c9a13a', 8); ressort(ar.bras, v(s * 0.42, 1.14, -1.02), [s * 0.78, R + 0.07, -1.12], 0.062, '#c9a13a', 9);
      // Les ailes sont portées par le moyeu : elles montent avec la roue.
      aile(av.porte, s * 1.0, R, 1.32, R + 0.06, 0.27, 0.75, 2.5, CAR); aile(ar.porte, s * 1.04, R, -1.12, R + 0.06, 0.3, 0.7, 2.6, CAR); for (const [p, x, z] of [[av.porte, 0.8, 1.32], [ar.porte, 0.84, -1.12]] as const) for (const e of [-1, 1]) p.bar([s * x, R + 0.1, z + e * 0.03], [s * (x + 0.07), R + 0.44, z + e * 0.2], 0.011, CHA);
    }
    for (const [x, y, z] of [[0.47, 1.98, 0.06], [0.47, 2.0, -0.6], [0.42, 1.12, -1.12], [0.44, 0.92, 0.86], [0.4, 0.46, -1.34], [0.34, 0.6, 1.46]]) a.bar(v(-x, y, z), v(x, y, z), T1, CHA); a.bar(v(-0.47, 2.0, -0.6), v(0.42, 1.12, -1.12), T1 * 0.75, CHA).bar(v(0.47, 2.0, -0.6), v(-0.42, 1.12, -1.12), T1 * 0.75, CHA);
    // Nez en coin, prise d'air, pare-chocs en tubes, sabot.
    prof(a, [[0.7, 0.5 + Y], [1.4, 0.56 + Y], [1.5, 0.64 + Y], [1.46, 0.72 + Y], [0.98, 0.95 + Y], [0.72, 0.98 + Y]], 0.6, CAR, 0, 0.02); prof(a, [[1.0, 0.944 + Y], [1.38, 0.765 + Y], [1.39, 0.78 + Y], [1.01, 0.96 + Y]], 0.3, CARB, 0, 0.003); for (let i = 0; i < 4; i++) a.box([0.26, 0.01, 0.03], NOIR, [0, 0.93 + Y - i * 0.036, 1.05 + i * 0.077], [0.44, 0, 0], 0.1);
    tubes(a, [v(-0.34, 0.6, 1.46), v(-0.3, 0.52, 1.68), v(0.3, 0.52, 1.68), v(0.34, 0.6, 1.46)], T1, TITANE); tubes(a, [v(-0.3, 0.52, 1.68), v(-0.22, 0.78, 1.62), v(0.22, 0.78, 1.62), v(0.3, 0.52, 1.68)], T1 * 0.8, TITANE); tole(a, [[-0.47, -0.62], [0.47, -0.62], [0.47, 0.08], [-0.47, 0.08]], 2.02 + Y, 0.02, CAR);
    baquet(a, 0, 0.66 + Y, -0.12); poste(a, 0, 1.04 + Y, 0.36); a.box([0.2, 0.02, 0.2], ALU, [0, 0.46 + Y, 0.72], [-0.5, 0, 0], 0.4); antenne(a, -0.44, 2.02 + Y, -0.58, 0.85);
    moteur(a, [0, 0.56 + Y, -1.06], r.moteur, 0.95); const j = tuyeres(a, [0, 0.62 + Y, -1.46], r.boost, 0.22, 1); const feux = eclairage(a, [0, 0.66 + Y, 1.7], r.lampes, 0.2, 0.062, [2.09 + Y, 0.13, 0.4]);
    // Roue de secours sanglée au dos de la cage.
    if (pose(a, 'old_tyre', [0, 1.36 + Y, -1.12], [0.535, 0, 0])) for (const e of [-1, 1]) a.bar(v(e * 0.44, 1.5, -0.9), v(e * 0.2, 1.56, -1.02), 0.014, CHA);
    garnis(a, r.kit, { toit: [[0, 2.05 + Y, -0.28], 0.44, 0.6], flanc: [0.66, 0.92 + Y, -0.5, 0.66], haut: 0.34 });
    return { siege: { at: [0, 0.74 + Y, -0.12], dos: -0.24, mains: [[-0.14, 1.06 + Y, 0.35], [0.14, 1.06 + Y, 0.35]], pieds: [[-0.12, 0.58 + Y, 0.62], [0.12, 0.58 + Y, 0.62]] }, oeil: [0, 1.52 + Y, 0.05], taille: 1.8, loin: 7.2, tuyeres: j.ou, souffle: j.k, feux, parties: LAQUE, serie: laque('#c4581f') };
  },
  mule(a, r, d, R) {
    const Y = d; const v = (x: number, y: number, z: number): P3 => [x, y + Y, z];
    // Deux longerons en caisson, traverses, bras tirés et moteurs de roue.
    for (const s of [-1, 1]) { prof(a, [[-2.15, 0.78 + Y], [1.9, 0.78 + Y], [2.02, 0.86 + Y], [2.02, 0.96 + Y], [-2.15, 0.96 + Y]], 0.1, CHA, s * 0.42, 0.01); for (let i = 0; i < 9; i++) a.cyl(0.035, 0.035, 0.012, NOIR, [s * 0.475, 0.87 + Y, -1.9 + i * 0.45], [0, 0, H], 0, 18); for (const z of [1.62, 0.02, -1.58]) { const t = train(a, s, z, 0.46, 0.92, 0.82 + Y, R, 0.24, 0.2); ressort(t.bras, v(s * 0.5, 1.12, z + 0.02), [s * 0.84, R + 0.1, z], 0.07, '#8b2f2a', 7); } }
    for (const z of [-2.0, -1.2, -0.4, 0.5, 1.3]) a.box([0.84, 0.09, 0.1], CHA, [0, 0.87 + Y, z], [0, 0, 0], 0.4);
    // Ailes continues à pans coupés, qui servent aussi de marchepied.
    for (const s of [-1, 1]) for (const z of [1.62, 0.02, -1.58]) { pans(a, s * 1.13, 0.42, [[z + 0.73, R + 0.33], [z + 0.52, R + 0.61], [z - 0.52, R + 0.61], [z - 0.73, R + 0.33]], z > 1 ? CAR : CARB, { bavette: z < -1 ? 1 : 0 }); for (const e of [-0.34, 0.34]) a.bar([s * 0.5, 0.92 + Y, z + e], [s * 0.96, R + 0.6, z + e], 0.014, CHA).box([0.1, 0.008, 0.05], CHA, [s * 0.98, R + 0.603, z + e], [0, 0, 0], 0.4); }
    // Cabine avancée : nez à pans, montants, toit, plancher.
    prof(a, [[1.28, 0.98 + Y], [2.02, 0.98 + Y], [2.2, 1.1 + Y], [2.17, 1.34 + Y], [1.86, 1.52 + Y], [1.28, 1.54 + Y]], 1.42, CAR, 0, 0.026); prof(a, [[2.19, 1.08 + Y], [2.215, 1.1 + Y], [2.19, 1.33 + Y], [2.165, 1.33 + Y]], 1.0, NOIR, 0, 0.004); for (let i = 0; i < 9; i++) a.box([0.012, 0.2, 0.02], ALU, [-0.44 + i * 0.11, 1.21 + Y, 2.2], [-0.1, 0, 0], 0.5); tole(a, [[-0.74, -0.12], [0.74, -0.12], [0.74, 1.3], [-0.74, 1.3]], 0.96 + Y, 0.03, ALU);
    for (const s of [-1, 1]) { tubes(a, [v(s * 0.7, 1.5, 1.34), v(s * 0.66, 2.64, 1.02), v(s * 0.66, 2.7, 0.0), v(s * 0.7, 0.98, -0.1)], 0.032, CHA); prof(a, [[-0.08, 1.0 + Y], [1.3, 1.0 + Y], [1.3, 1.44 + Y], [0.9, 1.44 + Y], [0.62, 1.24 + Y], [-0.02, 1.24 + Y]], 0.03, CAR, s * 0.72, 0.006); rivets(a, v(s * 0.735, 1.03, -0.04), v(s * 0.735, 1.03, 1.26), 16, s); rivets(a, v(s * 0.735, 1.21, -0.02), v(s * 0.735, 1.21, 0.56), 8, s); rivets(a, v(s * 0.736, 1.41, 0.94), v(s * 0.736, 1.41, 1.26), 5, s); rivets(a, v(s * 0.874, 1.235, -2.18), v(s * 0.874, 1.235, -0.62), 17, s); a.bar(v(s * 0.66, 2.66, 0.5), v(s * 0.72, 1.24, 0.62), 0.02, CHA).box([0.05, 0.03, 0.42], GRILLE, [s * 0.86, 0.74 + Y, 0.72], [0, 0, 0], 0.3).box([0.16, 0.012, 0.42], GRILLE, [s * 0.84, 0.72 + Y, 0.72], [0, 0, 0], 0.3); }
    prof(a, [[-0.14, 2.7 + Y], [1.02, 2.68 + Y], [1.16, 2.6 + Y], [1.17, 2.63 + Y], [1.04, 2.76 + Y], [-0.14, 2.78 + Y]], 1.44, CAR, 0, 0.008); a.box([1.34, 1.1, 0.03], CARB, [0, 1.56 + Y, -0.12], [0, 0, 0], 0.3, 0.1); a.cyl(0.1, 0.13, 0.09, GRILLE, [-0.4, 2.82 + Y, 0.2], [0, 0, 0], 0.3, 28).dish(0.17, 0.05, [-0.4, 2.98 + Y, 0.2]); antenne(a, 0.56, 2.77 + Y, 0.02, 0.8);
    baquet(a, 0.34, 1.32 + Y, 0.44); baquet(a, -0.34, 1.32 + Y, 0.44); poste(a, 0.34, 1.68 + Y, 0.94, 0.17); a.box([1.3, 0.12, 0.2], GRILLE, [0, 1.5 + Y, 1.24], [0.2, 0, 0], 0.3);
    // Capot : bosse centrale, joints de tôle, grenouillères, persiennes de flanc ; cadre de calandre et anneaux de levage.
    prof(a, [[1.32, 1.535 + Y], [1.86, 1.515 + Y], [2.1, 1.375 + Y], [2.09, 1.405 + Y], [1.87, 1.56 + Y], [1.36, 1.585 + Y]], 0.56, CAR, 0, 0.014);
    for (const s of [-1, 1]) { a.box([0.006, 0.005, 0.56], NOIR, [s * 0.52, 1.536 + Y, 1.58], [0.034, 0, 0], 0).box([0.006, 0.005, 0.35], NOIR, [s * 0.52, 1.436 + Y, 2.015], [0.525, 0, 0], 0).box([0.006, 0.006, 0.86], NOIR, [s * 0.711, 1.43 + Y, 1.72], [0, 0, 0], 0);
      for (let i = 0; i < 7; i++) a.box([0.018, 0.012, 0.3], CAR, [s * 0.713, 1.16 + i * 0.034 + Y, 1.58], [0, 0, s * 0.5], 0.4, 0.3); a.box([0.004, 0.27, 0.33], NOIR, [s * 0.711, 1.262 + Y, 1.58], [0, 0, 0], 0);
      for (const z of [1.5, 1.82]) a.box([0.014, 0.075, 0.03], CHA, [s * 0.717, 1.43 + Y, z], [0, 0, 0], 0.5).cyl(0.009, 0.009, 0.04, TITANE, [s * 0.724, 1.46 + Y, z], [H, 0, 0], 0.6, 10); rivets(a, v(s * 0.712, 1.03, 1.36), v(s * 0.712, 1.03, 1.98), 9, s);
      a.add(new T.TorusGeometry(0.032, 0.009, 8, 20), TITANE, v(s * 0.4, 1.565, 1.4), [0, 0, 0], 0.6).cyl(0.024, 0.028, 0.02, CHA, v(s * 0.4, 1.545, 1.4), [0, 0, 0], 0.4, 16); a.box([0.03, 0.29, 0.03], CHA, [s * 0.515, 1.21 + Y, 2.2], [-0.1, 0, 0], 0.4);
      // Rétroviseur, poignée montante et marchepied à trous.
      a.bar(v(s * 0.7, 1.75, 1.29), v(s * 0.95, 1.82, 1.34), 0.01, CHA).box([0.13, 0.2, 0.035], CARB, v(s * 1.0, 1.84, 1.34), [0, s * 0.2, 0], 0.3, 0.4).box([0.105, 0.17, 0.004], '#d4d8de', v(s * 1.0 - s * 0.004, 1.84, 1.321), [0, s * 0.2, 0], 0.9); a.tuyau([v(s * 0.735, 1.3, 0.72), v(s * 0.79, 1.31, 0.72), v(s * 0.79, 1.42, 0.86), v(s * 0.735, 1.42, 0.88)], 0.01, TITANE, 0.6); for (let i = 0; i < 4; i++) a.cyl(0.02, 0.02, 0.004, NOIR, [s * 0.84, 0.728 + Y, 0.57 + i * 0.1], [0, 0, 0], 0, 14); }
    for (const y of [1.075, 1.345]) a.box([1.06, 0.028, 0.03], CHA, [0, y + Y, 2.215 - (y - 1.075) * 0.1], [-0.1, 0, 0], 0.4);
    // Plateau : ridelles, fret sous couverture, réservoirs, sangles.
    tole(a, [[-0.86, -2.24], [0.86, -2.24], [0.86, -0.56], [-0.86, -0.56]], 1.17 + Y, 0.04, ALU); for (const z of [-2.0, -1.4, -0.8]) a.box([0.9, 0.2, 0.06], CHA, [0, 1.06 + Y, z], [0, 0, 0], 0.4); for (const s of [-1, 1]) { prof(a, [[-2.24, 1.2 + Y], [-0.56, 1.2 + Y], [-0.56, 1.42 + Y], [-0.66, 1.48 + Y], [-2.14, 1.48 + Y], [-2.24, 1.42 + Y]], 0.026, CAR, s * 0.86, 0.005); for (let i = 0; i < 4; i++) a.box([0.02, 0.3, 0.04], CHA, [s * 0.88, 1.34 + Y, -2.12 + i * 0.48], [0, 0, 0], 0.4); }
    prof(a, [[-2.26, 1.2 + Y], [-2.23, 1.2 + Y], [-2.23, 1.44 + Y], [-2.26, 1.44 + Y]], 1.66, CAR, 0, 0.004); a.box([0.74, 0.5, 0.7], OR, [-0.42, 1.47 + Y, -1.02], [0, 0, 0], 0.6, 0.06).box([0.76, 0.03, 0.72], ALU, [-0.42, 1.73 + Y, -1.02], [0, 0, 0], 0.5).box([0.72, 0.42, 0.62], HOUSSE, [-0.42, 1.43 + Y, -1.8], [0, 0, 0], 0, 0.2); for (const z of [-1.0, -1.36, -1.72]) a.add(new T.CapsuleGeometry(0.155, 0.4, 10, 28), z === -1.36 ? TITANE : '#dfe2e6', [0.42, 1.37 + Y, z], [0, 0, H], 0.6); for (const x of [0.28, 0.56]) a.bar(v(x, 1.53, -2.0), v(x, 1.53, -0.8), 0.012, CHA); for (const z of [-1.24, -0.82]) a.box([0.78, 0.008, 0.04], SOMBRE, [-0.42, 1.75 + Y, z], [0, 0, 0], 0).box([0.008, 0.5, 0.04], SOMBRE, [-0.04, 1.49 + Y, z], [0, 0, 0], 0);
    a.box([1.3, 0.12, 0.1], GRILLE, [0, 0.78 + Y, 2.12], [0, 0, 0], 0.3, 0.2).box([1.3, 0.1, 0.08], GRILLE, [0, 0.84 + Y, -2.26], [0, 0, 0], 0.3, 0.2); for (const s of [-1, 1]) a.add(new T.TorusGeometry(0.05, 0.014, 8, 20), TITANE, [s * 0.42, 0.78 + Y, 2.19], [0, H, 0], 0.6).box([0.14, 0.05, 0.02], '#8d1f22', [s * 0.72, 1.12 + Y, -2.27], [0, 0, 0], 0.7);
    moteur(a, [0, 0.98 + Y, -0.36], r.moteur, 0.82); const j = tuyeres(a, [0, 0.98 + Y, -2.3], r.boost, 0.3, 1.25); const feux = eclairage(a, [0, 1.42 + Y, 2.2], r.lampes, 0.56, 0.078, [2.84 + Y, 1.06, 0.62]);
    // Jerricans au flanc du plateau, deux coffres sanglés sur le fret.
    if (r.kit !== 'radiateurs') for (const z of [-0.94, -1.36]) for (const e of [-1, 1]) if (pose(a, 'metal_jerrycan', [e * 0.975, 1.12 + Y, z], [0, H, 0])) a.box([0.2, 0.02, 0.4], CHA, [e * 0.97, 1.11 + Y, z], [0, 0, 0], 0.4).box([0.19, 0.02, 0.37], SOMBRE, [e * 0.97, 1.36 + Y, z], [0, 0, 0], 0);
    for (const x of [-0.56, -0.34]) pose(a, 'ammo_box', [x, 1.635 + Y, -1.78]);
    garnis(a, r.kit, { toit: [[0, 2.79 + Y, 0.44], 0.62, 0.86], flanc: [0.98, 1.5 + Y, -1.4, 1.5], haut: 0.44 });
    return { siege: { at: [0.34, 1.4 + Y, 0.44], dos: -0.1, mains: [[0.2, 1.7 + Y, 0.93], [0.48, 1.7 + Y, 0.93]], pieds: [[0.22, 1.08 + Y, 1.12], [0.46, 1.08 + Y, 1.12]] }, oeil: [0.34, 2.2 + Y, 0.62], taille: 2.4, loin: 9.4, tuyeres: j.ou, souffle: j.k, feux, parties: LAQUE, serie: laque('#d7d9da') };
  },
  intercepteur(a, r, d, R) {
    const Y = d;
    // Coque en carbone, fond plat, lame avant.
    prof(a, [[-1.62, 0.36 + Y], [1.3, 0.3 + Y], [1.86, 0.34 + Y], [1.9, 0.4 + Y], [1.2, 0.56 + Y], [0.62, 0.6 + Y], [-0.8, 0.62 + Y], [-1.62, 0.66 + Y]], 0.84, CARB, 0, 0.014); tole(a, [[-0.86, 1.5], [0.86, 1.5], [0.7, 1.98], [0.3, 2.06], [-0.3, 2.06], [-0.7, 1.98]], 0.3 + Y, 0.022, CARB); for (const s of [-1, 1]) prof(a, [[1.5, 0.3 + Y], [1.98, 0.3 + Y], [1.94, 0.42 + Y], [1.6, 0.46 + Y]], 0.02, CAR, s * 0.85, 0.004);
    // Nez plongeant et ses deux nervures.
    prof(a, [[0.62, 0.56 + Y], [1.88, 0.38 + Y], [1.96, 0.42 + Y], [1.9, 0.48 + Y], [1.12, 0.72 + Y], [0.62, 0.84 + Y]], 0.56, CAR, 0, 0.03); for (const s of [-1, 1]) prof(a, [[0.62, 0.83 + Y], [1.14, 0.71 + Y], [1.7, 0.53 + Y], [1.7, 0.55 + Y], [1.14, 0.755 + Y], [0.62, 0.885 + Y]], 0.05, CARB, s * 0.15, 0.004); prof(a, [[0.52, 0.8 + Y], [0.68, 0.8 + Y], [0.56, 1.06 + Y], [0.52, 1.06 + Y]], 0.5, '#343943', 0, 0.006, 0.9);
    for (const s of [-1, 1]) {
      // Flancs : ponton, entrée d'air, bourrelet de cockpit.
      prof(a, [[-0.86, 0.34 + Y], [0.72, 0.34 + Y], [0.86, 0.44 + Y], [0.62, 0.66 + Y], [-0.5, 0.74 + Y], [-0.86, 0.7 + Y]], 0.34, CAR, s * 0.6, 0.026); prof(a, [[0.66, 0.4 + Y], [0.82, 0.44 + Y], [0.64, 0.6 + Y], [0.6, 0.58 + Y]], 0.24, NOIR, s * 0.62, 0.004, 0.1); prof(a, [[-0.82, 0.66 + Y], [0.6, 0.6 + Y], [0.72, 0.78 + Y], [0.3, 0.94 + Y], [-0.6, 1.08 + Y], [-0.9, 0.98 + Y]], 0.1, CARB, s * 0.36, 0.02); for (let i = 0; i < 3; i++) a.box([0.012, 0.014, 0.34], VERRE, [s * 0.775, 0.5 + Y + i * 0.045, -0.34 - i * 0.06], [0, 0, 0], 1);
      rivets(a, [s * 0.771, 0.375 + Y, -0.8], [s * 0.771, 0.375 + Y, 0.7], 19, s, 0.005); rivets(a, [s * 0.771, 0.69 + Y, -0.8], [s * 0.771, 0.635 + Y, 0.52], 17, s, 0.005);
      const av = train(a, s, 1.36, 0.38, 0.84, 0.42 + Y, R, 0.2, 0.14); const ar = train(a, s, -1.24, 0.42, 0.86, 0.44 + Y, R, 0.22, 0.14); ressort(av.bras, [s * 0.24, 0.7 + Y, 1.2], [s * 0.74, R + 0.04, 1.36], 0.042, TITANE, 8); ressort(ar.bras, [s * 0.3, 0.8 + Y, -1.2], [s * 0.78, R + 0.04, -1.24], 0.048, TITANE, 8);
      // Ailes enveloppantes, prolongées par une dérive.
      aile(a, s * 1.04, R, 1.36, R + 0.13, 0.32, 0.42, 2.72, CAR, 0.022); aile(a, s * 1.06, R, -1.24, R + 0.13, 0.34, 0.4, 2.8, CAR, 0.022); prof(a, [[-1.24, R + 0.5], [-0.86, R + 0.44], [-1.74, R + 0.32], [-1.78, R + 0.5]], 0.02, CARB, s * 1.06, 0.004); a.bar([s * 0.6, 0.6 + Y, 0.98], [s * 0.94, R + 0.36, 1.0], 0.014, CHA).bar([s * 0.5, 0.7 + Y, -0.9], [s * 0.94, R + 0.38, -0.92], 0.014, CHA);
    }
    // Capot arrière, arceau, diffuseur.
    prof(a, [[-1.7, 0.6 + Y], [-0.78, 0.62 + Y], [-0.78, 0.86 + Y], [-1.0, 0.84 + Y], [-1.66, 0.7 + Y]], 0.62, CAR, 0, 0.02); tubes(a, [[-0.36, 0.7 + Y, -0.74], [-0.33, 1.52 + Y, -0.74], [-0.2, 1.68 + Y, -0.74], [0.2, 1.68 + Y, -0.74], [0.33, 1.52 + Y, -0.74], [0.36, 0.7 + Y, -0.74]], 0.028, CHA); for (const s of [-1, 1]) a.bar([s * 0.26, 1.6 + Y, -0.74], [s * 0.26, 0.76 + Y, -1.42], 0.02, CHA); for (let i = 0; i < 5; i++) prof(a, [[-1.84, 0.32 + Y], [-1.4, 0.32 + Y], [-1.4, 0.42 + Y], [-1.84, 0.5 + Y]], 0.012, CARB, -0.36 + i * 0.18, 0.002); a.box([1.0, 0.026, 0.02], '#8d1f22', [0, 0.69 + Y, -1.71], [0, 0, 0], 0.8);
    baquet(a, 0, 0.62 + Y, -0.08); poste(a, 0, 0.98 + Y, 0.38, 0.13); antenne(a, 0.3, 1.52 + Y, -0.76, 0.6);
    moteur(a, [0, 0.74 + Y, -1.22], r.moteur, 0.82); const j = tuyeres(a, [0, 0.55 + Y, -1.72], r.boost, 0.26, 1.05); const feux = eclairage(a, [0, 0.43 + Y, 1.94], r.lampes, 0.42, 0.058, [0.36 + Y, 2.07, 0.3]);
    garnis(a, r.kit, { toit: [[0, 1.06 + Y, -1.24], 0.36, 0.5], flanc: [0.84, 0.76 + Y, -0.3, 0.8], haut: 0.3 });
    return { siege: { at: [0, 0.7 + Y, -0.08], dos: -0.34, mains: [[-0.12, 1.0 + Y, 0.37], [0.12, 1.0 + Y, 0.37]], pieds: [[-0.12, 0.72 + Y, 0.72], [0.12, 0.72 + Y, 0.72]] }, oeil: [0, 1.42 + Y, 0.06], taille: 1.95, loin: 7, tuyeres: j.ou, souffle: j.k, feux, parties: { caisse: [CAR], chassis: [CHA, CARB] }, serie: { ...laque('#23508c'), [CARB]: { c: CARB, m: 13 } } };
  },
  chenille(a, r, d) {
    const Y = d; const v = (x: number, y: number, z: number): P3 => [x, y + Y, z]; const p = r.pneus - 1; const y0 = 0.2 + 0.032 + 0.024 + 0.014 * (p + 1);
    // Trains de chenilles : longeron, barbotin denté, galets et rouleaux.
    for (const s of [-1, 1]) {
      const x = s * VOIE; prof(a, [[-1.12, 0.3], [-0.8, y0 + 0.02], [0.8, y0 + 0.02], [1.14, 0.32], [1.2, 0.5], [0.9, 0.58], [-0.9, 0.58], [-1.2, 0.52]], 0.14, CHA, x, 0.012);
      const galet = (y: number, z: number, R: number, l = 0.26) => { a.add(new T.LatheGeometry(([[0.03, -l / 2], [R * 0.7, -l / 2], [R * 0.7, -l / 2], [R * 0.75, -l * 0.42], [R * 0.95, -l / 2], [R, -l * 0.46], [R, -l * 0.46], [R, l * 0.46], [R, l * 0.46], [R * 0.95, l / 2], [R * 0.75, l * 0.42], [R * 0.7, l / 2], [R * 0.7, l / 2], [0.03, l / 2]] as V2[]).map(([q, h]) => new T.Vector2(q, h)), 36), GRILLE, [x, y, z], [0, 0, H], 0.35).cyl(R * 0.28, R * 0.32, l + 0.04, TITANE, [x, y, z], [0, 0, H], 0.6, 20); if (R > 0.1) for (const e of [-1, 1]) { for (let i = 0; i < 8; i++) { const w = (i / 8) * Math.PI * 2; a.cyl(0.009, 0.009, 0.014, TITANE, [x + e * (l / 2 + 0.004), y + Math.cos(w) * R * 0.5, z + Math.sin(w) * R * 0.5], [0, 0, H], 0.6, 6); } } };
      galet(0.56, -1.24, 0.22); galet(0.54, 1.26, 0.2); for (const z of [-0.86, -0.43, 0, 0.43, 0.86]) galet(y0, z, 0.19); for (const z of [-0.45, 0.4]) galet(0.7, z, 0.06, 0.2); for (let i = 0; i < 14; i++) { const w = (i / 14) * Math.PI * 2; a.box([0.05, 0.05, 0.03], TITANE, [x, 0.56 + Math.cos(w) * 0.225, -1.24 + Math.sin(w) * 0.225], [w, 0, 0], 0.5); }
      a.box([0.42, 0.14, 0.3], CHA, [s * 0.68, 0.5, -0.5], [0, 0, 0], 0.4).box([0.42, 0.14, 0.3], CHA, [s * 0.68, 0.5, 0.55], [0, 0, 0], 0.4);
      // Garde-boue à pans, au-dessus de la chenille.
      const h = 0.9 + Y; pans(a, x, 0.5, [[1.6, h - 0.15], [1.345, h + 0.012], [-1.365, h + 0.012], [-1.565, h - 0.13]], CAR, { r: 0.09, bavette: 1 }); for (const z of [-1.1, -0.3, 0.5, 1.2]) prof(a, [[z - 0.012, h - 0.2], [z + 0.012, h - 0.2], [z + 0.012, h], [z - 0.012, h]], 0.03, CHA, s * 0.635, 0.002).box([0.44, 0.02, 0.03], CHA, [x, h - 0.008, z], [0, 0, 0], 0.4); ressort(a, v(s * 0.6, 0.86, 1.0), [s * 0.82, 0.58, 1.0], 0.05, '#c9a13a', 6);
    }
    // Coque basse à pans coupés, pont, capot moteur.
    prof(a, [[-1.42, 0.46 + Y], [1.12, 0.46 + Y], [1.42, 0.66 + Y], [1.38, 0.9 + Y], [0.96, 1.0 + Y], [-1.42, 1.0 + Y], [-1.5, 0.92 + Y]], 1.24, CAR, 0, 0.026); prof(a, [[-1.4, 1.0 + Y], [-0.62, 1.0 + Y], [-0.62, 1.12 + Y], [-0.7, 1.16 + Y], [-1.34, 1.16 + Y], [-1.4, 1.1 + Y]], 1.0, CARB, 0, 0.014); tole(a, [[-0.6, -0.58], [0.6, -0.58], [0.6, 0.94], [-0.6, 0.94]], 1.0 + Y, 0.018, ALU); prof(a, [[1.16, 0.5 + Y], [1.46, 0.68 + Y], [1.42, 0.86 + Y], [1.44, 0.87 + Y], [1.49, 0.67 + Y], [1.17, 0.47 + Y]], 1.1, ACIER, 0, 0.004);
    // Garde-boue : tôle antidérapante boulonnée, poignées ; coque : trappes de visite, prises, chape de remorquage.
    for (const s of [-1, 1]) { const x = s * VOIE; const h = 0.924 + Y; tole(a, [[x - 0.2, -1.3], [x + 0.2, -1.3], [x + 0.2, 1.28], [x - 0.2, 1.28]], h, 0.007, '#9a9fa7', 0.4, 0.002); for (let i = 0; i < 40; i++) for (let k = 0; k < 3; k++) a.box([0.075, 0.006, 0.009], ALU, [x - 0.125 + k * 0.125, h + 0.009, -1.26 + i * 0.064], [0, (i + k) % 2 ? 0.7 : -0.7, 0], 0.6); for (const z of [-1.27, -0.6, 0, 0.6, 1.25]) for (const e of [-0.185, 0.185]) a.cyl(0.009, 0.009, 0.01, TITANE, [x + e, h + 0.011, z], [0, 0, 0], 0.6, 6);
      a.tuyau([[s * 0.56, 1.0 + Y, 0.98], [s * 0.56, 1.09 + Y, 0.96], [s * 0.56, 1.09 + Y, 0.72], [s * 0.56, 1.0 + Y, 0.7]], 0.011, TITANE, 0.6); rivets(a, v(s * 0.622, 0.96, -1.38), v(s * 0.622, 0.96, 0.92), 26, s); a.add(new T.TorusGeometry(0.045, 0.013, 8, 20), TITANE, [s * 0.4, 0.58 + Y, 1.41], [0, H, 0], 0.6); for (let i = 0; i < 6; i++) a.cyl(0.011, 0.011, 0.012, TITANE, [s * (0.12 + i * 0.075), 0.525 + Y, 1.232], [H - 0.55, 0, 0], 0.6, 6); }
    a.box([0.44, 0.014, 0.3], '#9a9fa7', [0.3, 0.975 + Y, 1.12], [0.24, 0, 0], 0.4).box([0.12, 0.02, 0.03], GRILLE, [0.3, 0.965 + Y, 1.2], [0.24, 0, 0], 0.3); for (const [x, z] of [[0.11, 1.0], [0.49, 1.0], [0.11, 1.24], [0.49, 1.24]]) a.cyl(0.009, 0.009, 0.012, TITANE, [x, 0.984 + Y - (z - 1.12) * 0.24, z], [0.24, 0, 0], 0.6, 6);
    for (let i = 0; i < 9; i++) a.box([0.86, 0.012, 0.016], ALU, [0, 1.168 + Y, -1.3 + i * 0.07], [0, 0, 0], 0.5);
    // Grille de protection des phares, câble de remorquage lové le long du pont, patins de rechange sur le nez.
    if (r.lampes === 1) { const x = 0; for (const k of [-0.05, 0.05]) a.tuyau([[x + k, 0.86 + Y, 1.43], [x + k, 0.87 + Y, 1.57], [x + k, 0.78 + Y, 1.6], [x + k, 0.69 + Y, 1.57], [x + k, 0.69 + Y, 1.45]], 0.007, TITANE, 0.5); }
    a.tuyau([v(-0.56, 1.03, 0.9), v(-0.57, 1.035, 0.3), v(-0.565, 1.035, -0.3), v(-0.57, 1.035, -0.56)], 0.014, ACIER, 0.5); for (const z of [0.7, 0.05, -0.5]) a.box([0.05, 0.03, 0.03], CHA, v(-0.566, 1.035, z), [0, 0, 0], 0.4);
    // Poste de conduite à gauche, sous arceau.
    baquet(a, 0.28, 1.22 + Y, 0.02); a.box([0.42, 0.1, 0.5], GRILLE, [0.28, 1.07 + Y, 0.0], [0, 0, 0], 0.3); a.box([0.46, 0.34, 0.08], GRILLE, [0.28, 1.36 + Y, 0.68], [0.3, 0, 0], 0.3).box([0.34, 0.16, 0.005], '#16202b', [0.28, 1.45 + Y, 0.645], [0.3, 0, 0], 0.9); for (const s of [-1, 1]) { a.bar(v(0.28 + s * 0.16, 1.02, 0.42), v(0.28 + s * 0.16, 1.44, 0.4), 0.012, ALU).add(new T.SphereGeometry(0.03, 16, 12), SOMBRE, v(0.28 + s * 0.16, 1.46, 0.4), [0, 0, 0], 0.2); const x = 0.28 + s * 0.38; tubes(a, [v(x, 1.0, 0.86), v(x, 1.9, 0.62), v(x, 2.42, 0.4), v(x, 2.44, -0.56), v(x, 1.0, -0.62)], 0.027, CHA); }
    for (const [y, z] of [[2.42, 0.4], [2.44, -0.56], [1.9, 0.62]]) a.bar(v(-0.1, y, z), v(0.66, y, z), 0.022, CHA); tole(a, [[-0.14, -0.62], [0.7, -0.62], [0.7, 0.46], [-0.14, 0.46]], 2.46 + Y, 0.026, CAR); antenne(a, 0.6, 2.48 + Y, -0.52, 0.7);
    // Le mât de forage : treillis, tête motorisée, tarière en hélice, et sa crémaillère.
    const [mx, mz] = [-0.36, 1.42]; const bas = 0.5 + Y; const top = 3.05 + Y; for (const i of [-1, 1]) for (const k of [-1, 1]) a.bar([mx + i * 0.1, bas, mz - 0.12 + k * 0.07], [mx + i * 0.1, top, mz - 0.12 + k * 0.07], 0.016, CHA); for (let i = 0; i < 12; i++) { const y = bas + (i / 12) * (top - bas); const h = (top - bas) / 12; for (const s of [-1, 1]) a.bar([mx + s * 0.1, y, mz - 0.19], [mx + s * 0.1, y + h, mz - 0.05], 0.008, CHA); a.bar([mx - 0.1, y, mz - 0.19], [mx + 0.1, y + h, mz - 0.19], 0.008, CHA).box([0.2, 0.014, 0.014], CHA, [mx, y, mz - 0.05], [0, 0, 0], 0.4); }
    a.box([0.26, 0.05, 0.24], TITANE, [mx, top + 0.02, mz - 0.1], [0, 0, 0], 0.5).box([0.24, 0.3, 0.2], GRILLE, [mx, 2.42 + Y, mz + 0.05], [0, 0, 0], 0.35, 0.1).cyl(0.075, 0.075, 0.24, '#b08c4e', [mx, 2.68 + Y, mz + 0.06], [0, 0, 0], 0.5, 24).cyl(0.05, 0.05, 0.14, TITANE, [mx, 2.2 + Y, mz + 0.08], [0, 0, 0], 0.6, 20);
    { const l = 1.62; const n = 9; const y = 0.42 + Y; a.cyl(0.026, 0.026, l, TITANE, [mx, y + l / 2 + 0.1, mz + 0.08], [0, 0, 0], 0.6, 16).cyl(0.001, 0.05, 0.11, TITANE, [mx, y + 0.05, mz + 0.08], [Math.PI, 0, 0], 0.6, 16); const pos: number[] = []; const ix: number[] = []; const N = n * 26; for (let i = 0; i <= N; i++) { const w = (i / N) * n * Math.PI * 2; const h = y + 0.1 + (i / N) * l * 0.94; for (const [q, e] of [[0.022, 0], [0.082, -0.004], [0.082, 0.006], [0.022, 0.012]]) pos.push(Math.cos(w) * q, h + e, Math.sin(w) * q); if (i < N) for (let k = 0; k < 3; k++) { const o = i * 4 + k; ix.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(ix); const f = g.toNonIndexed(); f.computeVertexNormals(); a.add(f, ACIER, [mx, 0, mz + 0.08], [0, 0, 0], 0.6); }
    for (const s of [-1, 1]) a.bar(v(mx + s * 0.16, 1.02, 0.5), [mx + s * 0.1, 2.1 + Y, mz - 0.18], 0.022, TITANE).bar(v(mx + s * 0.16, 1.02, 0.5), [mx + s * 0.13, 1.5 + Y, 0.9], 0.034, GRILLE); a.box([0.5, 0.12, 0.2], GRILLE, [mx, 0.62 + Y, mz - 0.08], [0, 0, 0], 0.35); a.box([0.34, 0.24, 0.5], HOUSSE, [-0.38, 1.13 + Y, -0.2], [0, 0, 0], 0, 0.2); for (let i = 0; i < 5; i++) a.cyl(0.035, 0.035, 0.5, i % 2 ? TITANE : OR, [-0.52 + i * 0.075, 1.3 + Y, -0.2], [H, 0, 0], 0.6, 16);
    moteur(a, [0, 1.16 + Y, -1.0], r.moteur, 0.9); const j = tuyeres(a, [0, 0.74 + Y, -1.52], r.boost, 0.32, 1.1); const feux = eclairage(a, [0.2, 0.78 + Y, 1.5], r.lampes, 0.46, 0.065, [2.53 + Y, 0.5, 0.36]);
    // Sur le garde-boue de droite : deux coffres d'outils, et un jerrican à l'arrière.
    for (const z of [0.12, 0.3]) pose(a, 'ammo_box', [-0.95, 0.924 + Y, z], [0, H, 0]); if (r.kit !== 'radiateurs' && pose(a, 'metal_jerrycan', [-0.95, 0.924 + Y, -0.95], [0, H, 0])) a.box([0.19, 0.02, 0.37], SOMBRE, [-0.95, 1.16 + Y, -0.95], [0, 0, 0], 0);
    garnis(a, r.kit, { toit: [[0.28, 2.49 + Y, -0.08], 0.38, 0.8], flanc: [0.8, 1.1 + Y, -0.7, 0.9], haut: 0.4 });
    return { siege: { at: [0.28, 1.3 + Y, 0.02], dos: -0.08, mains: [[0.12, 1.46 + Y, 0.4], [0.44, 1.46 + Y, 0.4]], pieds: [[0.18, 1.11 + Y, 0.6], [0.4, 1.11 + Y, 0.6]] }, oeil: [0.28, 2.12 + Y, 0.2], taille: 1.95, loin: 8.4, tuyeres: j.ou, souffle: j.k, feux, parties: LAQUE, serie: laque('#c48a1c') };
  },
  curiosity(a, r, d) {
    const b = new Atelier(); caisseCuriosity(b, false); a.g.push(b.end().translate(0, d, 0)); if (r.moteur > 1) moteur(a, [0, 0.62 + d, -1.62], r.moteur, 0.66); const j = tuyeres(a, [0, 0.62 + d, -1.36 - (r.moteur > 1 ? 0.42 : 0)], r.boost, 0.34, 0.8); const feux = eclairage(a, [0, 0.78 + d, 0.92], r.lampes, 0.56, 0.05, [0.62 + d, 0.98, 0.4]);
    garnis(a, r.kit, { toit: [[-0.1, 1.12 + d, -0.32], 0.42, 0.5], flanc: [0.82, 0.86 + d, -0.2, 0.8], haut: 0.3 });
    return { oeil: [0.42, 2.08 + d, 0.8], taille: 1.75, loin: 7.4, tuyeres: j.ou, souffle: j.k, feux, parties: { caisse: ['#dfe2e6', '#c4c8ce', '#d7dadf', '#e7e9ec'], chassis: ['#a9aeb6', '#b4b9c1', '#8d929a'] }, serie: {} };
  },
};
const BUTEE: Partial<Record<Modele, number>> = { mule: 0.1, intercepteur: 0.13 };
const LARGE: Record<Modele, number> = { lrv: 0.23, buggy: 0.27, mule: 0.36, intercepteur: 0.3, chenille: 0.38, curiosity: 0.4 };
/** Construit un engin dans l'état demandé. Compte quelques dizaines de millisecondes : à appeler quand la forme change, jamais à chaque image. */
export function engin(id: Modele, r: ReglageEngin): Pieces {
  const a = new Chassis(); const G = GARDE[r.pneus - 1]; const R = FICHES[id].rayon + G.rayon; const p = FAIRE[id](a, r, G.rayon + G.leve, R);
  return { ...p, caisse: a.end(), trains: a.trains.map((t) => ({ ...t, bras: t.bras.end(), porte: t.porte.end() })), butee: BUTEE[id] ?? 0.16, large: LARGE[id] * G.large, ...(id === 'chenille' ? { chenilles: chenilles(r.pneus) } : { roue: roue(id, FICHES[id].rayon, r.pneus) }) };
}
/** Ce qui décide de la forme : le reste n'est que de la peinture. */
export const formeEngin = (id: Modele, r: ReglageEngin) => [id, r.kit, r.moteur, r.boost, r.pneus, r.lampes, id === 'intercepteur' && r.kit !== 'expedition' ? 0 : etatGreffes()].join();
