import * as T from 'three';
import { Atelier, type P3 } from './maquettes';

/** La Station spatiale en mètres : x vers bâbord, y vers le ciel, z vers l'avant. Les dimensions et la place des modules sont les vraies ; les petits équipements sont simplifiés. */
const [BLANC, CLAIR, GRIS, ALU, SOMBRE, OR, CELL, DOS, RAMPE, ISO] = ['#dfe2e6', '#c9ccd0', '#8b9098', '#b9bec6', '#2c2f36', '#d9a441', '#1d2a52', '#a06a34', '#c8a24a', '#cbcac4'];
const H = Math.PI / 2; const Z3: P3 = [0, 0, 0];
/** Le nuanceur règle ses motifs sur un engin d'une unité : on dessine donc à un quart de la taille, et la scène remet l'échelle. */
export const ECH = 4;
export const reduit = (a: Atelier) => a.end().scale(1 / ECH, 1 / ECH, 1 / ECH);
/** Boîte simple : douze triangles, pour tout ce qui est petit ou nombreux. */
const b = (a: Atelier, s: P3, c: string, at: P3, rot: P3 = Z3, sh = 0.2) => a.add(new T.BoxGeometry(...s), c, at, rot, sh);
/** Une rampe jaune, avec ses pieds : c'est par elles qu'on se déplace dehors. */
export function rampe(a: Atelier, p: P3, q: P3, n: P3) {
  const d = new T.Vector3(...q).sub(new T.Vector3(...p)); const w = new T.Vector3(...n).normalize().multiplyScalar(0.085); const P = new T.Vector3(...p); const h = (v: T.Vector3) => v.toArray() as P3; const m = Math.max(1, Math.round(d.length() / 0.7));
  a.bar(h(P.clone().add(w)), h(P.clone().add(d).add(w)), 0.017, RAMPE); for (let i = 0; i <= m; i++) { const o = P.clone().addScaledVector(d, i / m); a.bar(h(o), h(o.clone().add(w)), 0.02, RAMPE); }
}
/** Un module sous pression, le long d'un axe : fût, cônes aux deux bouts, cerclages, rampes. */
function module(a: Atelier, axe: 'x' | 'y' | 'z', c: P3, l: number, r: number, col = BLANC, bout = 0.72, rails = 4) {
  const rot: P3 = axe === 'x' ? [0, 0, -H] : axe === 'z' ? [H, 0, 0] : Z3; const k = l / 2; const e = Math.min(0.55, l * 0.1); const V = (y: number, rr: number) => new T.Vector2(rr, y);
  a.add(new T.LatheGeometry([V(-k, r * bout * 0.9), V(-k, r * bout), V(-k + e, r), V(-k + e + 0.01, r), V(0, r), V(k - e - 0.01, r), V(k - e, r), V(k, r * bout), V(k, r * bout * 0.9)], 56), col, c, rot, 0.28);
  for (const t of [-k + e, k - e, ...(l > 7 ? [-l * 0.16, l * 0.16] : [])]) { const p: P3 = [...c]; p['xyz'.indexOf(axe)] += t; a.add(new T.TorusGeometry(r, 0.055, 6, 56), CLAIR, p, axe === 'x' ? [0, H, 0] : axe === 'y' ? [H, 0, 0] : Z3, 0.3); }
  for (const s of [-1, 1]) { const p: P3 = [...c]; p['xyz'.indexOf(axe)] += s * (k + 0.12); a.cyl(r * bout * 0.86, r * bout * 0.86, 0.3, GRIS, p, rot, 0.4, 40); }
  for (let i = 0; i < rails; i++) { const w = (i / rails) * 2 * Math.PI + H / 2; const [u, v] = [Math.cos(w), Math.sin(w)]; const n: P3 = axe === 'x' ? [0, u, v] : axe === 'y' ? [u, 0, v] : [u, v, 0]; const at = (t: number): P3 => { const p: P3 = [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r]; p['xyz'.indexOf(axe)] += t; return p; }; rampe(a, at(-l * 0.36), at(-l * 0.06), n); rampe(a, at(l * 0.06), at(l * 0.36), n); }
}
/** Un tronçon de la poutre : longerons, montants, croisillons, et des coffres blancs entre les deux. */
function poutre(a: Atelier, x0: number, x1: number, y: number, h: number, d: number, pas = 2.2) {
  const n = Math.max(1, Math.round((x1 - x0) / pas)); const k = (i: number) => x0 + ((x1 - x0) * i) / n; const S = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [y + (u * h) / 2, (v * d) / 2]);
  S.forEach(([yy, zz], i) => { a.bar([x0, yy, zz], [x1, yy, zz], 0.085, ALU); const [y2, z2] = S[(i + 1) % 4]; for (let j = 0; j <= n; j++) { a.bar([k(j), yy, zz], [k(j), y2, z2], 0.06, ALU); if (j < n && !(i === 3 && x1 < 0 && x0 > -21)) a.bar(j % 2 ? [k(j), yy, zz] : [k(j), y2, z2], j % 2 ? [k(j + 1), y2, z2] : [k(j + 1), yy, zz], 0.045, GRIS); } });
}
function aile(a: Atelier, x: number, y: number, s: number, inc: number) {
  // Deux nappes de cellules de part et d'autre d'un mât dépliant ; tout tourne ensemble pour suivre le Soleil.
  const g = new Atelier(); const L0 = 33; const n = 21; g.box([1.1, 0.5, 0.9], CLAIR, [0, 0, 0.6]).box([11.6, 0.14, 0.3], ALU, [0, 0, 1.4]).box([11.6, 0.12, 0.26], ALU, [0, 0, 1.6 + L0]);
  for (let i = 0; i < 14; i++) { const z = 1.4 + (i / 14) * L0; const f = L0 / 14; for (const u of [-0.32, 0.32]) { g.bar([u, 0, z], [-u, 0, z + f], 0.022, ALU); g.bar([u, 0, z], [u, 0, z + f], 0.03, ALU); } }
  for (const u of [-1, 1]) for (let i = 0; i < n; i++) { const z = 1.55 + ((i + 0.5) / n) * L0; const p = (i % 2 ? 1 : -1) * 0.018; const w = (L0 / n) * 0.985; b(g, [4.55, 0.012, w], CELL, [u * 3.05, 0.012, z], [p, 0, 0], 0.75); b(g, [4.55, 0.012, w], DOS, [u * 3.05, -0.012, z], [p, 0, 0], 0.25); }
  // Les nouveaux panneaux déroulables, posés par-dessus depuis 2021.
  for (const u of [-1, 1]) { b(g, [2.7, 0.02, 17.5], '#141d3d', [u * 3, 0.95, 11], [-0.05, 0, 0], 0.8); g.bar([u * 1.55, 0.5, 2.2], [u * 1.55, 1.4, 19.8], 0.05, ALU).bar([u * 4.45, 0.5, 2.2], [u * 4.45, 1.4, 19.8], 0.05, ALU); }
  const m = new T.Matrix4().makeTranslation(x, y, 0).multiply(new T.Matrix4().makeRotationX(inc)).multiply(new T.Matrix4().makeRotationY(s < 0 ? Math.PI : 0)); for (const q of g.g) { q.applyMatrix4(m); a.g.push(q); }
}
function radiateur(a: Atelier, x: number, y: number, z: number, l: number, w: number, dy: number, dz: number) {
  const n = 8; const rot: P3 = [Math.atan2(-dy, dz), 0, 0]; for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * l; b(a, [w, 0.06, (l / n) * 0.96], '#e6e8ea', [x, y + dy * t, z + dz * t], rot, 0.35); }
  for (const s of [-1, 1]) a.bar([x + s * w * 0.3, y - 0.09, z], [x + s * w * 0.3, y + dy * l - 0.09, z + dz * l], 0.05, ALU);
}
/** Panneau solaire plat des vaisseaux et des modules russes. */
const plat = (a: Atelier, w: number, d: number, at: P3) => { b(a, [w, 0.05, d], ALU, at); const n = Math.max(2, Math.round(w / 1.1)); for (let i = 0; i < n; i++) b(a, [(w / n) * 0.95, 0.07, d * 0.95], CELL, [at[0] + ((i + 0.5) / n - 0.5) * w, at[1], at[2]], Z3, 0.7); };
/** Un vaisseau Soyouz ou Progress, tourné vers le bas ou l'arrière. */
function soyouz(a: Atelier, p: P3, d: 'y' | 'z') { const g = new Atelier(); g.add(new T.SphereGeometry(1.1, 28, 20), '#6f7566', [0, -1.3, 0], Z3, 0.1).add(new T.LatheGeometry([[0.6, -2.2], [0.75, -2.3], [1.08, -3.6], [1.09, -4.4], [1.09, -4.41], [1.12, -6.6], [1.35, -7]].map(([r, y]) => new T.Vector2(r, y)), 32), '#7d8272', Z3, Z3, 0.1); plat(g, 3.9, 1.4, [3.2, -5.4, 0]); plat(g, 3.9, 1.4, [-3.2, -5.4, 0]); const m = new T.Matrix4().makeTranslation(...p).multiply(new T.Matrix4().makeRotationX(d === 'z' ? H : 0)); for (const q of g.g) { q.applyMatrix4(m); a.g.push(q); } }
/** Endroits utiles, en mètres dans le repère de la Station. */
export const PORT: P3 = [0, 0, 13.75]; export const POMPE: P3 = [-12.6, 4.6, 2.35]; export const RECHANGE: P3 = [-18.4, 4.6, 2.35]; export const DEPOT: P3 = [-9.6, 4.6, 2.35];
let cache: T.BufferGeometry | null = null;
export function iss3d() {
  if (cache) return cache; const a = new Atelier(); const Y = 4.6;
  // L'axe des modules, de l'arrière russe à l'avant américain.
  module(a, 'z', [0, 0, 0], 8.4, 2.14); module(a, 'z', [0, 0, 7.9], 6.6, 2.2); module(a, 'z', [0, 0, -7.4], 5.5, 2.15);
  a.cyl(0.95, 1.35, 1.9, SOMBRE, [0, 0, -11.3], [H, 0, 0], 0.2, 40); module(a, 'z', [0, 0, -18.4], 12, 2.05, ISO, 0.5, 6); module(a, 'z', [0, 0, -31], 9.4, 2.07, ISO, 0.6, 6); a.cyl(1.45, 1.05, 4, ISO, [0, 0, -25.6], [H, 0, 0], 0.15, 40);
  for (const s of [-1, 1]) { plat(a, 9.6, 2.9, [s * 7.8, 0, -33]); module(a, 'x', [s * 6.2, 0, 8], s > 0 ? 11 : 6.8, 2.2, BLANC, 0.72); }
  a.box([5, 2.4, 5], CLAIR, [14.6, -0.7, 8]).box([5.6, 0.5, 5.4], ALU, [14.6, -2, 8]); for (let i = 0; i < 4; i++) a.box([1, 1.3, 1.6], i % 2 ? OR : BLANC, [13 + (i % 2) * 3.2, 1.1, 6.8 + (i > 1 ? 2.4 : 0)]); module(a, 'y', [6.4, 4.3, 8], 3.9, 2.1, BLANC, 0.8, 4);
  // Tranquility et sa coupole, Leonardo, puis le sas Quest à tribord.
  module(a, 'x', [6, 0, -7.4], 6.7, 2.2); a.cyl(1.48, 1.15, 0.9, CLAIR, [6.6, -2.6, -7.4], Z3, 0.3, 6).cyl(0.72, 0.9, 0.25, SOMBRE, [6.6, -3.15, -7.4], Z3, 0.6, 6); for (let i = 0; i < 6; i++) { const w = (i / 6) * 2 * Math.PI + 0.52; b(a, [0.62, 0.55, 0.04], '#0f1624', [6.6 + Math.sin(w) * 1.16, -2.62, -7.4 + Math.cos(w) * 1.16], [-0.35, w, 0], 0.9); } module(a, 'z', [6.8, 0, -2.2], 0.1, 1.5, BLANC, 1, 0);
  module(a, 'x', [-4.7, 0, -7.4], 3.4, 2); a.cyl(1.05, 1.05, 3, BLANC, [-7.9, 0, -7.4], [0, 0, H], 0.25, 40).cyl(1.12, 1.12, 0.12, ALU, [-9.4, 0, -7.4], [0, 0, H], 0.4, 40).cyl(0.62, 0.62, 0.1, SOMBRE, [-8.3, -1.05, -7.4], Z3, 0.3, 32).add(new T.TorusGeometry(0.66, 0.05, 8, 40), RAMPE, [-8.3, -1.09, -7.4], [H, 0, 0]);
  for (const [y, z] of [[1.75, -6.2], [1.75, -8.6], [-1.75, -6.2], [-1.75, -8.6]] as const) a.add(new T.SphereGeometry(0.46, 24, 16), ISO, [-4.6, y, z], Z3, 0.2);
  // Côté russe : Poisk au-dessus, Rassvet, Nauka et Pritchal au-dessous, et des vaisseaux amarrés.
  module(a, 'y', [0, 3.7, -25.6], 4, 1.25, '#9aa088', 0.6, 4); module(a, 'y', [0, -4.4, -15], 5, 1.2, ISO, 0.6, 4); module(a, 'y', [0, -7.6, -25.6], 11.5, 2.05, ISO, 0.6, 6); plat(a, 11, 2.6, [7.6, -9.6, -25.6]); plat(a, 11, 2.6, [-7.6, -9.6, -25.6]); a.add(new T.SphereGeometry(1.65, 32, 22), ISO, [0, -15, -25.6]); soyouz(a, [0, -7, -15], 'y'); soyouz(a, [0, 0, -36], 'z');
  // L'avant : adaptateur, anneau d'amarrage, et la cible en croix.
  a.cyl(0.98, 1.6, 1.7, SOMBRE, [0, 0, 12.15], [H, 0, 0], 0.2, 48).cyl(0.86, 0.96, 0.55, CLAIR, [0, 0, 13.25], [H, 0, 0], 0.35, 48).add(new T.TorusGeometry(0.72, 0.075, 12, 64), ALU, [0, 0, 13.6], Z3, 0.5).add(new T.TorusGeometry(0.9, 0.05, 10, 64), GRIS, [0, 0, 13.52], Z3, 0.4).cyl(0.62, 0.62, 0.04, '#3a3e45', [0, 0, 13.36], [H, 0, 0], 0.2, 48);
  for (let i = 0; i < 3; i++) { const w = i * 2.0944 + H; a.add(new T.BoxGeometry(0.42, 0.05, 0.24), ALU, [Math.cos(w) * 0.6, Math.sin(w) * 0.6, 13.7], [0, 0, w + H], 0.5); } for (let i = 0; i < 12; i++) { const w = (i / 12) * 2 * Math.PI; b(a, [0.09, 0.09, 0.12], SOMBRE, [Math.cos(w) * 0.9, Math.sin(w) * 0.9, 13.56], [0, 0, w]); }
  b(a, [0.4, 0.4, 0.02], '#15171b', [0, 0, 13.55]); for (const [w, h] of [[0.34, 0.035], [0.035, 0.34]]) b(a, [w, h, 0.02], '#f3f3ee', [0, 0, 13.56]); b(a, [0.02, 0.02, 0.2], GRIS, [0, 0, 13.65]); for (const [w, h] of [[0.12, 0.028], [0.028, 0.12]]) b(a, [w, h, 0.015], '#e8622c', [0, 0, 13.75]);
  // La grande poutre, d'un bout à l'autre.
  for (const [x0, x1] of [[-6.7, 6.7], [6.9, 20.3], [-20.3, -6.9], [20.5, 34], [-34, -20.5]]) poutre(a, x0, x1, Y, 3.3, 3.9); for (const s of [-1, 1]) { poutre(a, Math.min(s * 34, s * 52), Math.max(s * 34, s * 52), Y, 2.4, 2.4, 2.6); a.cyl(1.75, 1.75, 0.5, CLAIR, [s * 20.4, Y, 0], [0, 0, H], 0.4, 48); }
  a.box([10.5, 2.5, 3], ISO, [0, Y, 0], Z3, 0.15); for (const [u, v] of [[-2, 1.3], [2, 1.3], [-2, -1.3], [2, -1.3]]) a.bar([u, 1.9, v], [u, 3.1, v], 0.12, ALU);
  // Coffres d'équipement le long de la poutre : tirage fixe, la Station est la même pour tous.
  let g0 = 7; const al = () => ((g0 = (g0 * 16807) % 2147483647) / 2147483647); for (let x = -33; x < 33; x += 1.75) { if (Math.abs(x) < 5.5) continue; const pris = x < -7.5 && x > -20.2; for (const s of pris ? [-1] : [-1, 1]) { const w = 0.9 + al() * 0.6; const h = 0.8 + al() * 1.1; a.box([w, h, 0.7], al() < 0.24 ? OR : al() < 0.6 ? BLANC : ISO, [x, Y + (al() - 0.5) * 1.1, s * 1.5]); } if (al() < 0.55) a.box([1.1, 0.5, 1.3 + al()], al() < 0.5 ? BLANC : ALU, [x, Y + 1.3, (al() - 0.5) * 1.2]); }
  // Le fond de S1 derrière les pompes, ses tuyaux, et les rampes que suit l'astronaute.
  a.box([13, 2.5, 0.12], ISO, [-13.6, Y, 1.62], Z3, 0.15); for (const y of [3.05, 3.2, 6.02, 6.17]) a.tuyau([[-7, y, 1.86], [-10, y + 0.03, 1.9], [-13, y - 0.02, 1.86], [-16, y + 0.03, 1.9], [-20, y, 1.86]], 0.045, ISO, 0.2);
  for (const p of [POMPE, RECHANGE, DEPOT]) { b(a, [1.75, 0.09, 0.5], ALU, [p[0], p[1] - 0.93, 1.9]); b(a, [1.75, 0.09, 0.5], ALU, [p[0], p[1] + 0.93, 1.9]); for (const s of [-1, 1]) b(a, [0.07, 1.8, 0.4], ALU, [p[0] + s * 0.86, p[1], 1.85]); }
  for (let x = -20; x < -6.4; x += 1.72) { rampe(a, [x, 6.32, 1.98], [x + 1.4, 6.32, 1.98], [0, 0.2, 1]); rampe(a, [x, 2.88, 1.98], [x + 1.4, 2.88, 1.98], [0, -0.2, 1]); } for (let x = -6; x < 6; x += 1.72) { rampe(a, [x, 6.28, 1.4], [x + 1.4, 6.28, 1.4], [0, 1, 0]); rampe(a, [x, 6.28, -1.4], [x + 1.4, 6.28, -1.4], [0, 1, 0]); }
  rampe(a, [-9, -0.9, -6.75], [-7, -0.9, -6.75], [0, -0.6, 0.8]); rampe(a, [-8.6, 0.6, -6.55], [-6.6, 0.6, -6.55], [0, 0.4, 0.9]); rampe(a, [-6, 1.75, -6.3], [-4, 1.75, -6.3], [0, 0.8, 0.5]); for (const y of [2.6, 3.7, 4.8]) rampe(a, [-4.5, y, -1.95], [-4.5, y + 0.9, -1.95], [0, 0, -1]); a.bar([-4.5, 1.6, -5.6], [-4.5, 3, -2], 0.05, ALU); rampe(a, [-4.4, 6.28, -1.2], [-4.4, 6.28, 1.2], [0, 1, 0]);
  // Radiateurs de la Station, puis ses huit ailes solaires.
  for (const s of [-1, 1]) { for (const k of [-1, 0, 1]) radiateur(a, s * (13.6 + k * 3.7), Y + 0.2, -2.4, 22.5, 3.3, -0.2, -0.98); for (const x of [32, 49]) radiateur(a, s * x, Y - 1.3, 0, 13, 3.3, -0.97, 0.24); for (const [x, u] of [[37, 0.5], [50.5, 0.5]] as const) for (const q of [-1, 1]) aile(a, s * x, Y, q, u); }
  // Le grand bras robot, plié au repos, et les antennes.
  a.bar([-2.4, 1.6, 2.6], [-3.6, 5.6, 6.8], 0.18, ISO).bar([-3.6, 5.6, 6.8], [-2, 9.6, 1], 0.18, ISO).box([0.6, 0.6, 0.6], ISO, [-3.6, 5.6, 6.8]).box([0.5, 0.5, 1.1], ISO, [-2, 9.6, 0.8]); a.dish(0.95, 0.24, [2.4, 8.6, 0.4]).bar([2.4, 6.2, 0], [2.4, 8.6, 0.4], 0.07, ALU);
  cache = reduit(a); return cache;
}
/** La pompe à ammoniac, avec ses quatre prises, ses cinq câbles et ses boulons. L'origine est au centre, la face vers +z. */
export const VANNES: P3[] = [[-0.52, 0.5, 0.47], [-0.18, 0.5, 0.47], [0.18, 0.5, 0.47], [0.52, 0.5, 0.47]]; export const PRISES: P3[] = [-0.5, -0.25, 0, 0.25, 0.5].map((x) => [x, 0.12, 0.47]); export const BOULONS: P3[] = [[-0.66, 0.72, 0.42], [0.66, 0.72, 0.42], [-0.66, -0.72, 0.42], [0.66, -0.72, 0.42]];
export function pompe(neuve: boolean) {
  const a = new Atelier(); a.box([1.5, 1.6, 0.8], neuve ? '#cfcdc6' : '#b4ae9d', [0, 0, 0], Z3, 0.2, 0.08).box([1.34, 1.42, 0.06], CLAIR, [0, 0, 0.4], Z3, 0.25); b(a, [1.0, 0.3, 0.03], '#23272e', [0, -0.42, 0.435]); b(a, [0.5, 0.05, 0.035], neuve ? '#d9a441' : '#8b9098', [-0.2, -0.36, 0.44]); b(a, [0.72, 0.035, 0.035], '#b9bec6', [-0.09, -0.48, 0.44]);
  for (const [x, y, z] of VANNES) a.cyl(0.075, 0.09, 0.1, ALU, [x, y, z - 0.03], [H, 0, 0], 0.5, 20); for (const [x, y, z] of PRISES) a.cyl(0.045, 0.05, 0.08, '#7a6a3c', [x, y, z - 0.04], [H, 0, 0], 0.4, 16); for (const [x, y, z] of BOULONS) a.cyl(0.075, 0.075, 0.03, ALU, [x, y, z - 0.03], [H, 0, 0], 0.4, 20).cyl(0.032, 0.032, 0.05, '#4a4e56', [x, y, z], [H, 0, 0], 0.5, 6);
  for (const s of [-1, 1]) rampe(a, [s * 0.79, -0.4, 0.1], [s * 0.79, 0.4, 0.1], [s, 0, 0]); return reduit(a);
}
/** Conduite d'ammoniac, poignée levée ou baissée, et câble électrique. */
export const conduite = () => { const a = new Atelier(); a.cyl(0.062, 0.062, 0.16, '#8f949c', [0, 0, 0.08], [H, 0, 0], 0.5, 20).tuyau([[0, 0, 0.15], [0, 0.05, 0.24], [0, 0.3, 0.26], [0.03, 0.6, 0.05], [0.03, 0.9, -0.3]], 0.036, ISO); b(a, [0.03, 0.17, 0.03], RAMPE, [0, 0.07, 0.17]); return reduit(a); };
export const cable = () => { const a = new Atelier(); a.cyl(0.04, 0.045, 0.1, SOMBRE, [0, 0, 0.05], [H, 0, 0], 0.3, 16).tuyau([[0, 0, 0.09], [0.01, -0.03, 0.15], [0.02, -0.22, 0.14], [0.02, -0.62, 0.02], [0.02, -1.05, -0.3]], 0.016, '#e8e6e0'); return reduit(a); };
/** Visseuse des sorties, et mains gantées vues de l'intérieur du casque. */
export const visseuse = () => { const a = new Atelier(); a.box([0.075, 0.1, 0.24], '#d9d7d0', [0, 0, 0]).cyl(0.018, 0.018, 0.22, ALU, [0, 0, -0.22], [H, 0, 0], 0.6, 12).box([0.055, 0.17, 0.07], SOMBRE, [0, -0.12, 0.04], [0.2, 0, 0]).box([0.05, 0.035, 0.02], '#2f6b3c', [0, 0.055, 0.06]); return reduit(a); };
export const gant = (s: number) => { const a = new Atelier(); const c = '#e6e5e0'; const g = '#5b5e64'; a.cyl(0.062, 0.1, 0.62, c, [0, 0, 0.4], [H, 0, 0], 0, 28).cyl(0.1, 0.125, 0.55, c, [0, 0, 0.97], [H, 0, 0], 0, 28).cyl(0.125, 0.14, 1, c, [0, 0, 1.74], [H, 0, 0], 0, 28).cyl(0.07, 0.07, 0.035, s > 0 ? '#2d57a8' : '#b8202c', [0, 0, 0.1], [H, 0, 0], 0.4, 28).box([0.1, 0.055, 0.12], c, [0, 0, 0.01], Z3, 0, 0.4); for (let i = 0; i < 4; i++) { const x = -0.039 + i * 0.026; a.tuyau([[x, 0.008, -0.04], [x, 0.012, -0.085], [x, -0.018, -0.115], [x, -0.05, -0.1], [x, -0.058, -0.07]], 0.0125, c, 0).add(new T.SphereGeometry(0.0135, 10, 8), g, [x, -0.056, -0.07], Z3, 0); } a.tuyau([[-s * 0.05, -0.005, 0.02], [-s * 0.075, -0.02, -0.02], [-s * 0.06, -0.045, -0.06]], 0.015, c, 0); return reduit(a); };
/** La capsule Dragon, nez ouvert vers -z, anneau d'amarrage à l'origine. */
export function dragon() {
  const a = new Atelier(); const V = (r: number, y: number) => new T.Vector2(r, y); a.add(new T.LatheGeometry([V(0.8, 0), V(0.95, -0.15), V(1.15, -0.5), V(1.3, -0.7), V(1.98, -3.6), V(2, -4.1), V(1.94, -4.3)], 64), BLANC, Z3, [-H, 0, 0], 0.3).cyl(1.85, 1.85, 3.6, '#e2e4e7', [0, 0, 6.1], [H, 0, 0], 0.3, 56).add(new T.TorusGeometry(0.72, 0.07, 10, 56), ALU, Z3, Z3, 0.5);
  for (let i = 0; i < 4; i++) { const w = i * H + H / 2; b(a, [0.06, 0.9, 1.2], CLAIR, [Math.cos(w) * 2.2, Math.sin(w) * 2.2, 7.1], [0, 0, w - H]); a.box([0.5, 0.34, 1.1], CLAIR, [Math.cos(w) * 1.72, Math.sin(w) * 1.72, 2.9], [0.22 * Math.sin(w), -0.22 * Math.cos(w), w], 0.3); } for (const x of [-0.42, 0.42]) a.box([0.42, 0.06, 0.55], '#10151f', [x, 1.5, 2.05], [-0.23, 0, 0], 0.9, 0.3);
  a.add(new T.SphereGeometry(1.0, 32, 12, 0, 2 * Math.PI, 0, 1.25), BLANC, [0, 1.75, 0.2], [1.9, 0, 0], 0.3); b(a, [3.5, 0.03, 3.3], CELL, [0, -1.87, 6.1], Z3, 0.7); return reduit(a);
}
/** Ce qu'on voit de sa propre capsule par la caméra du nez : l'anneau et ses pétales. */
export const nez = () => { const a = new Atelier(); a.add(new T.TorusGeometry(0.72, 0.03, 12, 72), ALU, Z3, Z3, 0.5); for (let i = 0; i < 3; i++) { const w = i * 2.0944 - H; b(a, [0.36, 0.03, 0.2], ALU, [Math.cos(w) * 0.66, Math.sin(w) * 0.66, -0.12], [0, 0, w + H], 0.5); } return reduit(a); };
