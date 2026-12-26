import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BUILDS, type Build, type Monde } from '../lib/base';
import { Atelier, type P3 } from './maquettes';
import type { Relief } from './terrains';

/** Les bâtiments des cinq bases. Une unité vaut un mètre, le sol nivelé est à y = 0. Chaque niveau ajoute de vrais éléments, visibles d'en haut comme de près. */
const [BLANC, GRIS, ALU, SOMBRE, OR, PANNEAU, VERRE, DORE] = ['#dfe2e6', '#8b9098', '#b9bec6', '#2c2f36', '#d9a441', '#1d2a52', '#56728a', '#f0bb45'];
const H = Math.PI / 2; const HAUT = new T.Vector3(0, 1, 0);
/** Où se trouve chaque bâtiment par rapport au centre, et son rayon. L'habitat est au milieu, le pas de tir à l'écart. */
export const PLAN: Record<Build, { x: number; z: number; r: number; haut: number }> = {
  dome: { x: 0, z: 0, r: 11, haut: 7.5 }, serre: { x: -21, z: 7, r: 10, haut: 5 }, labo: { x: 19, z: 6, r: 8, haut: 6 }, atelier: { x: 12, z: -20, r: 9, haut: 6.5 },
  solaire: { x: -20, z: -21, r: 13, haut: 4.5 }, mine: { x: -4, z: 27, r: 9, haut: 10 }, antenne: { x: 32, z: -9, r: 6, haut: 9 }, piste: { x: 27, z: 33, r: 13, haut: 12 },
};
/** Rayon nivelé autour du centre. */
export const RAYON = 50;
/** L'écran Bases regarde la maquette de loin : ses portes n'y font que 1,75 m. À pied, tout grandit d'autant, et une porte passe à 2,36 m : un scaphandre de deux mètres entre debout. */
export const ECHELLE = 1.35;
/** Ce qui distingue les cinq sites : le relief tiré, la course du Soleil, et la vue d'arrivée. Partagé par l'écran Bases et la marche au sol : c'est le même endroit. */
export const PROFIL: Record<Monde, { graine: number; relief: Partial<Relief>; soleil: [number, number]; large: number; vue: [number, number] }> = {
  mars: { graine: 4127, relief: { crat: 0.28, col: [0.35, -0.94] }, soleil: [128, 33], large: 0.0031, vue: [0.55, 0.42] },
  lune: { graine: 8831, relief: { crat: 0.95, col: [-0.5, -0.86] }, soleil: [112, 13], large: 0.00465, vue: [0.35, 0.5] },
  // Le Soleil y est 2,6 fois plus large, et bas comme à tous les pôles.
  mercure: { graine: 6143, relief: { crat: 0.9, col: [0.4, -0.92] }, soleil: [122, 16], large: 0.012, vue: [0.45, 0.46] },
  callisto: { graine: 7741, relief: { crat: 0.6, col: [0, -1], rock: [100, 90, 80], dark: [50, 43, 38], tache: [128, 122, 115] }, soleil: [104, 27], large: 0.0009, vue: [0.12, 0.2] },
  titan: { graine: 5227, relief: { col: [0.3, -0.95] }, soleil: [120, 38], large: 0, vue: [0.5, 0.42] },
};

/** Un chantier : chaque pièce est posée dans le repère du bâtiment. */
class Lot {
  constructor(private a: Atelier, private x: number, private z: number, readonly sol: string, readonly lune: boolean, readonly atome: boolean, /** Vu à pied : le dôme s'ouvre, et les portes ont leurs ferrures. */ readonly pied = false, /** Hauteur du terrain sous le bâtiment. */ private dy = 0) {}
  private at = (p: P3): P3 => [p[0] + this.x, p[1] + this.dy, p[2] + this.z];
  box(s: P3, c: string, p: P3, r?: P3, sh = 0.2) { return this.add(Math.min(...s) > 0.6 ? new RoundedBoxGeometry(...s, 1, 0.05) : new T.BoxGeometry(...s), c, p, r, sh); }
  cyl(r1: number, r2: number, h: number, c: string, p: P3, r?: P3, sh = 0.2, seg = 28) { this.a.cyl(r1, r2, h, c, this.at(p), r, sh, seg); return this; }
  bar(p: P3, q: P3, r: number, c = GRIS) { const [u, v] = [new T.Vector3(...p), new T.Vector3(...q)]; const d = v.clone().sub(u); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(HAUT, d.clone().normalize())); return this.add(new T.CylinderGeometry(r, r, d.length(), r < 0.05 ? 6 : 10, 1, true), c, u.add(v).multiplyScalar(0.5).toArray() as P3, [e.x, e.y, e.z]); }
  add(g: T.BufferGeometry, c: string, p: P3 = [0, 0, 0], r?: P3, sh = 0.2) { this.a.add(g, c, this.at(p), r, sh); return this; }
  dish(r: number, d: number, p: P3, tour: number, leve: number) {
    // La parabole est construite face à +z, puis tournée d'un bloc.
    const b = new Atelier(true); b.dish(r, d, [0, 0, 0]); const m = new T.Matrix4().compose(new T.Vector3(...this.at(p)), new T.Quaternion().setFromEuler(new T.Euler(-leve, tour, 0, 'YXZ')), new T.Vector3(1, 1, 1)); for (const g of b.g) { g.applyMatrix4(m); this.a.g.push(g); } return this;
  }
  /** Talus de sol local : il protège des radiations et du souffle des moteurs. `ouvre` : largeur du passage laissé libre, en radians. */
  talus(r: number, l: number, h: number, p: P3 = [0, 0, 0], ouvre = 0, cap = 0, tours = 56) {
    const prof = [[-1, -0.15], [-0.62, 0.34], [-0.26, 0.86], [0, 1], [0.27, 0.84], [0.64, 0.32], [1, -0.15]]; const pos: number[] = []; const ix: number[] = []; const n = prof.length;
    for (let i = 0; i <= tours; i++) { const w = cap + ouvre / 2 + (i / tours) * (Math.PI * 2 - ouvre); const bout = !ouvre ? 1 : this.pied ? T.MathUtils.smoothstep(Math.min(i, tours - i), 0, 9) : Math.min(1, Math.min(i, tours - i) / 3); const v = 1 + 0.09 * Math.sin(w * 5 + r) + 0.05 * Math.sin(w * 13 + l * 7); prof.forEach(([u, y]) => { const q = r + u * l * (0.92 + 0.08 * Math.sin(w * 7 + u)); pos.push(Math.sin(w) * q, this.pied ? (y < 0 ? -0.5 : y * h * v * bout - 0.25 * (1 - bout)) : y * h * v * (0.15 + 0.85 * bout), Math.cos(w) * q); }); if (i < tours) for (let k = 0; k < n - 1; k++) { const o = i * n + k; ix.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); this.a.add(g, this.sol, this.at(p), undefined, 0.03); (this.a.g[this.a.g.length - 1].attributes.aM.array as Float32Array).fill(6); return this;
  }
  /** Dalle de sol fritté : du régolithe fondu en plaques. */
  dalle(r: number, p: P3 = [0, 0, 0], c = this.lune ? '#6f6d6a' : '#7d5946') { return this.cyl(r, r + 0.12, 0.16, c, [p[0], p[1] + 0.05, p[2]], undefined, 0.05, 56); }
  /** Demi-cylindre couché, fermé aux deux bouts : serres, hangars, modules couverts. */
  voute(r: number, l: number, c: string, p: P3, tour = 0, k = 1, sh = 0.2) { const g = new T.CylinderGeometry(r, r, l, 28, 1, false, -H, Math.PI); g.applyMatrix4(new T.Matrix4().makeRotationX(-H)); g.scale(1, k, 1); return this.add(g, c, p, [0, tour, 0], sh); }
  /** Module pressurisé couché, sur ses pieds, avec cerclages et bouts bombés. */
  module(r: number, l: number, p: P3, tour: number, c = BLANC) {
    const [s, co] = [Math.sin(tour), Math.cos(tour)]; const P = (z: number, x = 0, y = 0): P3 => [p[0] + s * z + co * x, p[1] + y, p[2] + co * z - s * x];
    this.cyl(r, r, l, c, p, [H, 0, -tour], 0.25, 36);
    for (const e of [-1, 1]) { const g = new T.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, H); g.scale(1, 0.42, 1); g.applyMatrix4(new T.Matrix4().makeRotationX(e * H)); this.add(g, c, P((e * l) / 2), [0, tour, 0], 0.25); }
    for (const z of [-0.42, -0.14, 0.14, 0.42]) this.add(new T.TorusGeometry(r * 1.012, 0.045, 6, 40), GRIS, P(z * l), [0, tour, 0], 0.3);
    for (const z of [-0.32, 0.32]) for (const x of [-1, 1]) this.bar(P(z * l, x * r * 0.6, -r * 0.7), P(z * l, x * r * 0.95, -p[1]), 0.07, GRIS).cyl(0.22, 0.26, 0.07, GRIS, P(z * l, x * r * 0.95, 0.03 - p[1]));
    // Mains courantes, chemin de câbles et coffrets : ce qu'une équipe en scaphandre attrape et branche.
    for (const x of [-1, 1]) { const u = 0.95; const X = x * Math.sin(u) * (r + 0.09); const Y = Math.cos(u) * (r + 0.09); this.bar(P(-0.4 * l, X, Y), P(0.4 * l, X, Y), 0.018, DORE); for (const z of [-0.4, -0.2, 0, 0.2, 0.4]) this.bar(P(z * l, X, Y), P(z * l, X * 0.93, Y * 0.93), 0.012, GRIS); this.bar(P(-0.44 * l, x * (r + 0.05), -0.12), P(0.44 * l, x * (r + 0.05), -0.12), 0.035, GRIS).bar(P(-0.44 * l, x * (r + 0.045), -0.24), P(0.44 * l, x * (r + 0.045), -0.24), 0.022, SOMBRE); for (const z of [-0.24, 0.05, 0.27]) this.box([0.1, 0.3, 0.42], z ? GRIS : BLANC, P(z * l, x * (r + 0.03), 0.16), [0, tour, 0]); }
    this.box([0.5, 0.16, 0.7], ALU, P(0.1 * l, 0, r + 0.05), [0, tour, 0]).bar(P(-0.3 * l, 0, r), P(-0.3 * l, 0, r + 0.9), 0.014, ALU); return this;
  }
  /** Couloir pressurisé entre deux points. */
  couloir(p: P3, q: P3, r = 0.95) { const [a, b] = [new T.Vector3(...p), new T.Vector3(...q)]; const l = a.distanceTo(b); const tour = Math.atan2(b.x - a.x, b.z - a.z); const m = a.clone().add(b).multiplyScalar(0.5); this.cyl(r, r, l, BLANC, [m.x, m.y, m.z], [H, 0, -tour], 0.2, 24); const n = Math.max(2, Math.round(l / 1.3)); for (let i = 0; i <= n; i++) { const w = a.clone().lerp(b, i / n); this.add(new T.TorusGeometry(r * 1.03, 0.05, 6, 28), GRIS, [w.x, w.y, w.z], [0, tour, 0]); } return this; }
  /** Hublot rond posé sur une paroi, tourné vers `tour`. */
  hublot(p: P3, tour: number, r = 0.28) { return this.add(new T.TorusGeometry(r, 0.05, 8, 24), GRIS, p, [0, tour, 0], 0.3).cyl(r * 0.96, r * 0.96, 0.05, VERRE, p, [H, 0, -tour], 1, 24); }
  /** Sas : une porte carrée, son cadre, une marche et deux lampes. */
  sas(p: P3, tour: number) { const [s, c] = [Math.sin(tour), Math.cos(tour)]; const P = (z: number, x: number, y: number): P3 => [p[0] + s * z + c * x, p[1] + y, p[2] + c * z - s * x]; if (this.pied) this.ferrures(P, tour); return this.box([1.9, 2.3, 1.7], BLANC, P(0.5, 0, 1.2), [0, tour, 0]).box([1.15, 1.75, 0.08], GRIS, P(1.38, 0, 1.13), [0, tour, 0], 0.3).box([0.34, 0.34, 0.04], VERRE, P(1.43, 0, 1.55), [0, tour, 0], 1).box([1.7, 0.12, 0.9], ALU, P(1.8, 0, 0.12), [0, tour, 0]).box([0.16, 0.16, 0.1], DORE, P(1.38, 0.74, 2.2), [0, tour, 0], 1).box([0.16, 0.16, 0.1], DORE, P(1.38, -0.74, 2.2), [0, tour, 0], 1).add(new T.TorusGeometry(0.13, 0.018, 8, 24), '#b98a2e', P(1.47, 0.28, 1.05), [0, tour, 0], 0.4).box([0.05, 0.22, 0.05], ALU, P(1.44, -0.56, 0.65), [0, tour, 0]).box([0.05, 0.22, 0.05], ALU, P(1.44, -0.56, 1.6), [0, tour, 0]).bar(P(1.4, 0.8, 0.15), P(1.4, 0.8, 1.9), 0.02, DORE).bar(P(1.4, -0.8, 0.15), P(1.4, -0.8, 1.9), 0.02, DORE).bar(P(2.2, 0.8, 0.1), P(2.2, 0.8, 1.05), 0.02, ALU).bar(P(2.2, 0.8, 1.05), P(1.4, 0.8, 1.2), 0.02, ALU).bar(P(2.2, -0.8, 0.1), P(2.2, -0.8, 1.05), 0.02, ALU).bar(P(2.2, -0.8, 1.05), P(1.4, -0.8, 1.2), 0.02, ALU).box([1.5, 0.18, 0.5], GRIS, P(0.9, 0, 2.44), [0, tour, 0]); }
  /** Ce qu'on ne voit que devant la porte : joint, charnières, volant, clavier, mains courantes, marche striée et boulons. */
  private ferrures(P: (z: number, x: number, y: number) => P3, tour: number) {
    const r: P3 = [0, tour, 0]; for (const s of [-1, 1]) { this.box([0.07, 1.89, 0.1], SOMBRE, P(1.37, s * 0.62, 1.13), r).bar(P(1.52, s * 0.86, 0.55), P(1.52, s * 0.86, 1.75), 0.018, DORE); for (const y of [0.55, 1.75]) this.bar(P(1.35, s * 0.86, y), P(1.52, s * 0.86, y), 0.014, GRIS); }
    for (const y of [0.22, 2.04]) this.box([1.3, 0.07, 0.1], SOMBRE, P(1.37, 0, y), r); for (const y of [0.55, 1.13, 1.72]) this.box([0.16, 0.12, 0.09], ALU, P(1.41, -0.56, y), r).cyl(0.025, 0.025, 0.17, SOMBRE, P(1.47, -0.63, y));
    const q = P(1.5, 0.14, 0.98); this.add(new T.TorusGeometry(0.15, 0.017, 8, 28), OR, q, r, 0.4).bar(P(1.4, 0.14, 0.98), P(1.52, 0.14, 0.98), 0.026, ALU); for (let i = 0; i < 3; i++) { const w = i * 2.0944; this.bar(P(1.5, 0.14, 0.98), P(1.5, 0.14 + Math.sin(w) * 0.15, 0.98 + Math.cos(w) * 0.15), 0.011, ALU); }
    this.box([0.14, 0.2, 0.05], SOMBRE, P(1.37, 0.77, 1.5), r); for (let i = 0; i < 9; i++) this.box([0.026, 0.026, 0.02], ALU, P(1.4, 0.735 + (i % 3) * 0.036, 1.45 + Math.floor(i / 3) * 0.036), r);
    for (let i = 0; i < 7; i++) this.box([1.6, 0.018, 0.03], SOMBRE, P(1.42 + i * 0.12, 0, 0.188), r); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) this.cyl(0.02, 0.02, 0.03, ALU, P(1.36, s * 0.9, 0.3 + i * 0.27), [H, 0, -tour], 0.4, 6);
    for (const [x, y] of [[-0.42, 0.42], [0.42, 0.42], [-0.42, 1.84], [0.42, 1.84]]) this.box([0.2, 0.05, 0.03], ALU, P(1.43, x, y), r);
  }
  /** Réservoir isolé, debout sur trois pieds. */
  cuve(r: number, h: number, p: P3, c = BLANC) { this.cyl(r, r, h, c, [p[0], p[1] + h / 2 + 0.6, p[2]], undefined, 0.3, 28); for (const e of [0, 1]) { const g = new T.SphereGeometry(r, 28, 10, 0, Math.PI * 2, 0, H); g.scale(1, 0.45, 1); if (e) g.rotateX(Math.PI); this.add(g, c, [p[0], p[1] + 0.6 + (e ? 0 : h), p[2]], undefined, 0.3); } for (let i = 0; i < 3; i++) { const w = i * 2.0944; this.bar([p[0] + Math.sin(w) * r * 0.8, p[1] + 0.8, p[2] + Math.cos(w) * r * 0.8], [p[0] + Math.sin(w) * r * 1.05, p[1], p[2] + Math.cos(w) * r * 1.05], 0.06, GRIS).cyl(0.13, 0.17, 0.06, GRIS, [p[0] + Math.sin(w) * r * 1.05, p[1] + 0.02, p[2] + Math.cos(w) * r * 1.05]); }
    // Cerclages, tuyau de remplissage avec sa vanne, soupape, échelle et plaque.
    for (const k of [0.08, 0.5, 0.92]) this.add(new T.TorusGeometry(r * 1.008, 0.022, 6, 44), GRIS, [p[0], p[1] + 0.6 + h * k, p[2]], [H, 0, 0], 0.3);
    const a = 0.7; const [s, co] = [Math.sin(a), Math.cos(a)]; const R = r + 0.09; const [x, z] = [p[0] + s * R, p[2] + co * R]; this.bar([x, p[1] + 0.35, z], [x, p[1] + 0.55 + h, z], 0.035, ALU).bar([x, p[1] + 0.55 + h, z], [p[0] + s * r * 0.5, p[1] + 0.62 + h + r * 0.36, p[2] + co * r * 0.5], 0.035, ALU).box([0.2, 0.26, 0.16], SOMBRE, [x, p[1] + 0.8, z], [0, a, 0]).add(new T.TorusGeometry(0.09, 0.016, 6, 18), '#b8412e', [x + s * 0.13, p[1] + 0.82, z + co * 0.13], [0, a, 0]);
    this.cyl(0.09, 0.12, 0.22, GRIS, [p[0], p[1] + 0.7 + h + r * 0.45, p[2]], undefined, 0.4, 16); const b = -0.6; const L0 = (u: number, y: number): P3 => [p[0] + Math.sin(b) * (r + 0.1) + Math.cos(b) * u, p[1] + y, p[2] + Math.cos(b) * (r + 0.1) - Math.sin(b) * u]; for (const u of [-0.17, 0.17]) this.bar(L0(u, 0.1), L0(u, 0.7 + h), 0.016, ALU); for (let y = 0.3; y < 0.6 + h; y += 0.3) this.bar(L0(-0.17, y), L0(0.17, y), 0.012, ALU);
    return this;
  }
}

/** Un emplacement libre : quatre piquets, un ruban et le sol aplani. */
function vide(k: Lot, r: number) {
  const q = Math.min(6, r * 0.6); const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; c.forEach(([x, z], i) => { const [u, v] = c[(i + 1) % 4]; k.bar([x * q, 0, z * q], [x * q, 1.1, z * q], 0.035, '#c9772e').bar([x * q, 0.95, z * q], [u * q, 0.95, v * q], 0.012, BLANC).box([0.26, 0.16, 0.02], '#c9772e', [x * q + 0.14, 1.0, z * q]); });
}
const FAIRE: Record<Build, (k: Lot, n: number) => void> = {
  dome: (k, n) => {
    /** Un dôme gonflable : une ceinture rigide percée de hublots, une coque à fuseaux, et une verrière au sommet. */
    const dome = (r: number, x: number, z: number, vitre: boolean) => {
      k.dalle(r * 1.08, [x, 0, z]).cyl(r, r * 1.02, 1.7, BLANC, [x, 0.95, z], undefined, 0.2, 48);
      const g = new T.SphereGeometry(r, 48, 16, 0, Math.PI * 2, vitre ? 0.36 : 0, H - (vitre ? 0.36 : 0)); g.scale(1, 0.72, 1); k.add(g, k.lune ? '#c9c8c2' : '#e6e5e0', [x, 1.8, z], undefined, 0.1);
      for (let i = 0; i < 12; i++) { const w = (i * Math.PI) / 6; const t = new T.TorusGeometry(r * 1.004, 0.045, 5, 18, H - 0.36); t.rotateZ(0); t.scale(1, 0.72, 1); t.rotateY(w); k.add(t, GRIS, [x, 1.8, z]); }
      k.add(new T.TorusGeometry(r * 1.01, 0.09, 8, 64), ALU, [x, 1.8, z], [H, 0, 0], 0.3); for (let i = 0; i < 8; i++) { const w = i * 0.7854 + 0.39; k.hublot([x + Math.sin(w) * r * 1.012, 1.08, z + Math.cos(w) * r * 1.012], w); }
      if (vitre) { const v = new T.SphereGeometry(r * 0.985, 32, 6, 0, Math.PI * 2, 0, 0.37); v.scale(1, 0.72, 1); k.add(v, VERRE, [x, 1.8, z], undefined, 1).add(new T.TorusGeometry(r * Math.sin(0.36), 0.08, 8, 40), ALU, [x, 1.8 + r * 0.72 * Math.cos(0.36), z], [H, 0, 0], 0.3); }
    };
    // À pied, le dôme central est celui où l'on entre : `abri.ts` le construit en vraie grandeur, et le talus s'écarte devant le sas et les baies.
    if (k.pied) k.dalle(5.6).talus(6.9, 1.6, k.lune ? 2.6 : 1.5, [0, 0, 0], 2.1, 0); else { dome(5.2, 0, 0, true); k.sas([0, 0, 5.1], 0); k.talus(6.9, 1.6, k.lune ? 2.6 : 1.5, [0, 0, 0], 0.75, -0.375); }
    const autour: [number, number, number][] = [[2.5, 3.1, 9.2], [-2.35, 3.1, 9.2], [Math.PI * 0.98, 3.4, 9.6], [1.2, 2.5, 9.6]];
    for (let i = 0; i < n - 1; i++) { const [w, r, d] = autour[i]; const [x, z] = [Math.sin(w) * d, Math.cos(w) * d]; dome(r, x, z, i % 2 === 0); k.couloir([Math.sin(w) * 4.9, 1.1, Math.cos(w) * 4.9], [Math.sin(w) * (d - r + 0.2), 1.1, Math.cos(w) * (d - r + 0.2)]); if (k.lune) k.talus(r + 1.1, 1.1, 1.7, [x, 0, z], 1.5, w + Math.PI - 0.75, 32); }
  },
  solaire: (k, n) => {
    if (k.atome) {
      // Loin du Soleil : de petits réacteurs enterrés jusqu'au cou, chacun sous son parasol de radiateurs, derrière un merlon.
      for (let i = 0; i < n; i++) {
        const [x, z] = [[-4.6, -4.4], [4.2, -5.2], [-0.4, 1.2], [-7.6, 3.6], [6.4, 3.4]][i];
        k.dalle(1.5, [x, 0, z]).cyl(0.62, 0.72, 1.3, GRIS, [x, 0.75, z], undefined, 0.3).cyl(0.3, 0.42, 2.1, ALU, [x, 2.3, z], undefined, 0.4, 20).add(new T.TorusGeometry(0.74, 0.07, 6, 32), DORE, [x, 1.05, z], [H, 0, 0], 1).cyl(2.5, 2.5, 0.06, BLANC, [x, 3.75, z], undefined, 0.15, 48).cyl(0.5, 0.34, 0.5, GRIS, [x, 3.5, z], undefined, 0.3);
        for (let j = 0; j < 16; j++) { const w = j * 0.3927; k.box([0.05, 0.05, 1.95], ALU, [x + Math.sin(w) * 1.45, 3.8, z + Math.cos(w) * 1.45], [0, w, 0], 0.4); if (j % 4 === 0) k.bar([x + Math.sin(w) * 0.36, 2.9, z + Math.cos(w) * 0.36], [x + Math.sin(w) * 1.8, 3.7, z + Math.cos(w) * 1.8], 0.035, GRIS); }
        k.talus(2.3, 0.75, 1.15, [x, 0, z], 1, 0.9, 36).bar([x, 0.09, z + 1.4], [9.4, 0.09, 8.4], 0.05, SOMBRE);
      }
    } else if (k.lune) {
      // Le Soleil fait le tour de l'horizon : des voiles verticales montées sur mât, qui pivotent.
      for (let i = 0; i < n * 2; i++) { const x = -8 + (i % 4) * 5.2; const z = -6.5 + Math.floor(i / 4) * 6; const t = -0.65; k.cyl(0.55, 0.75, 0.3, GRIS, [x, 0.15, z]).cyl(0.07, 0.1, 7.6, ALU, [x, 3.9, z], undefined, 0.3, 14); for (const s of [-1, 1]) { const [dx, dz] = [Math.cos(t) * s * 0.98, -Math.sin(t) * s * 0.98]; k.box([1.72, 5.4, 0.05], ALU, [x + dx, 4.6, z + dz], [0, t, 0]); for (let y = 0; y < 6; y++) k.box([1.6, 0.82, 0.03], PANNEAU, [x + dx + Math.sin(t) * 0.035, 2.35 + y * 0.9, z + dz + Math.cos(t) * 0.035], [0, t, 0], 0.75); } k.box([0.5, 0.32, 0.32], BLANC, [x, 1.3, z]); const D = (u: number, y: number, e: number): P3 => [x + Math.cos(t) * u + Math.sin(t) * e, y, z - Math.sin(t) * u + Math.cos(t) * e]; for (const s of [-1, 1]) { for (const u of [0.16, 0.98, 1.8]) k.bar(D(s * u, 1.95, -0.05), D(s * u, 7.25, -0.05), 0.026, GRIS); for (let y = 0; y < 6; y++) k.bar(D(s * 0.16, 1.98 + y * 1.05, -0.05), D(s * 1.8, 1.98 + y * 1.05, -0.05), 0.02, GRIS); k.bar(D(s * 0.16, 1.98, -0.05), D(s * 1.8, 4.6, -0.05), 0.013, ALU).bar(D(s * 1.8, 4.6, -0.05), D(s * 0.16, 7.2, -0.05), 0.013, ALU).box([0.2, 0.26, 0.1], SOMBRE, D(s * 0.55, 3.2, -0.09), [0, t, 0]).bar(D(s * 0.55, 3.1, -0.1), D(0.05 * s, 1.5, -0.08), 0.014, SOMBRE); } k.cyl(0.17, 0.17, 0.4, GRIS, [x, 1.72, z], undefined, 0.4, 20).cyl(0.13, 0.13, 0.12, SOMBRE, [x, 7.74, z], undefined, 0.3, 16).bar([x, 1.2, z + 0.14], [x + 0.5, 0.05, z + 0.62], 0.018, SOMBRE).bar([x + 0.5, 0.05, z + 0.62], [x + 0.5, 0.05, z + 2.6], 0.018, SOMBRE); for (let j = 0; j < 6; j++) k.cyl(0.03, 0.03, 0.05, ALU, [x + Math.sin(j * 1.047) * 0.42, 0.32, z + Math.cos(j * 1.047) * 0.42], undefined, 0.4, 6); }
    } else {
      for (let i = 0; i < n * 2; i++) { const x = i % 2 ? 5.2 : -5.2; const z = -8.6 + Math.floor(i / 2) * 4.2; k.bar([x - 4, 1.05, z], [x + 4, 1.05, z], 0.06, ALU); for (const u of [-3.4, 0, 3.4]) k.bar([x + u, 0, z], [x + u, 1.05, z], 0.07, GRIS).cyl(0.24, 0.3, 0.1, GRIS, [x + u, 0.04, z]); k.box([8.7, 0.06, 2.3], ALU, [x, 1.2, z], [0.42, 0, 0]); for (let u = 0; u < 7; u++) for (const v of [-1, 1]) k.box([1.14, 0.03, 1.06], PANNEAU, [x - 3.69 + u * 1.23, 1.245 - v * 0.55 * Math.sin(0.42), z + v * 0.55 * Math.cos(0.42)], [0.42, 0, 0], 0.75); }
    }
    k.box([1.5, 1.3, 0.9], BLANC, [10.6, 0.65, 8.6]).box([0.9, 0.7, 0.04], GRIS, [10.6, 0.75, 9.07]).bar([10.6, 0.08, 8], [9.6, 0.08, -8.6], 0.05, SOMBRE);
  },
  serre: (k, n) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 3.55; const l = 10.5;
      if (k.lune) { k.voute(1.55, l, '#c9c8c2', [x, 0.25, 0], 0, 1.05); k.box([0.62, 0.14, l * 0.9], VERRE, [x, 1.92, 0], undefined, 1); for (const s of [-1, 1]) k.box([0.07, 0.6, l * 0.92], ALU, [x + s * 0.42, 2.1, 0], [0, 0, s * -0.5], 0.3); }
      else { k.voute(1.55, l, VERRE, [x, 0.3, 0], 0, 1.15, 1); for (let j = 0; j <= 9; j++) { const g = new T.TorusGeometry(1.57, 0.045, 5, 22, Math.PI); g.scale(1, 1.15, 1); k.add(g, ALU, [x, 0.3, -l / 2 + (j * l) / 9]); } for (const w of [0.5, 1.05, H, 2.09, 2.64]) k.bar([x + Math.cos(w) * 1.58, 0.3 + Math.sin(w) * 1.81, -l / 2], [x + Math.cos(w) * 1.58, 0.3 + Math.sin(w) * 1.81, l / 2], 0.03, ALU); k.box([2.5, 0.28, l * 0.96], '#4f6b3a', [x, 0.5, 0]); }
      k.box([3.3, 0.42, l + 0.3], GRIS, [x, 0.16, 0]); for (const e of [-1, 1]) { k.add(new T.TorusGeometry(1.5, 0.06, 6, 30, Math.PI), ALU, [x, 0.3, (e * l) / 2], undefined, 0.3).box([0.8, 0.8, 0.1], BLANC, [x, 0.95, e * (l / 2 + 0.05)]).box([0.66, 0.05, 0.05], GRIS, [x, 0.8, e * (l / 2 + 0.12)]).box([0.66, 0.05, 0.05], GRIS, [x, 0.95, e * (l / 2 + 0.12)]).box([0.66, 0.05, 0.05], GRIS, [x, 1.1, e * (l / 2 + 0.12)]); for (const u of [-1, 1]) k.bar([x + u * 1.2, 0.3, e * (l / 2 + 0.06)], [x + u * 0.35, 1.7, e * (l / 2 + 0.06)], 0.03, GRIS); }
    }
    const L0 = n * 3.55; k.box([Math.max(4.4, L0), 2.3, 2], BLANC, [0, 1.25, 6.35]).sas([0, 0, 7.1], 0); for (let i = 0; i < n; i++) k.hublot([(i - (n - 1) / 2) * 3.55 + 1.45, 1.6, 7.38], 0, 0.22); k.cuve(0.85, 1.7, [L0 / 2 + 1.7, 0, 5.4]); if (n > 2) k.cuve(0.85, 1.7, [L0 / 2 + 1.7, 0, 3.1]);
    if (k.lune) { k.talus(0.01 + L0 / 2 + 1.6, 1.5, 1.8, [0, 0, -1], 1.7, -0.85); }
  },
  mine: (k, n) => {
    // Un puits dans la glace : on descend une buse chaude, on pompe l'eau, on la garde à l'abri du froid.
    k.dalle(3.4); const h = 7.5; const pied = 1.9; for (let i = 0; i < 4; i++) { const w = i * H + H / 2; const [s, c] = [Math.sin(w), Math.cos(w)]; k.bar([s * pied * 1.35, 0.1, c * pied * 1.35], [s * 0.42, h, c * 0.42], 0.09, ALU); for (let j = 0; j < 5; j++) { const f = (y: number) => pied * 1.35 + (0.42 - pied * 1.35) * (y / h); const w2 = w + H; const y0 = 0.4 + j * 1.4; const [r0, r1] = [f(y0), f(y0 + 1.4)]; k.bar([s * r0, y0, c * r0], [Math.sin(w2) * r1, y0 + 1.4, Math.cos(w2) * r1], 0.035, GRIS).bar([s * r1, y0 + 1.4, c * r1], [Math.sin(w2) * r1, y0 + 1.4, Math.cos(w2) * r1], 0.035, GRIS); } }
    k.cyl(0.5, 0.5, 0.5, GRIS, [0, h + 0.2, 0]).cyl(0.13, 0.13, h, SOMBRE, [0, h / 2, 0], undefined, 0.4, 16).cyl(0.75, 0.9, 1.1, OR, [0, 0.7, 0], undefined, 0.6).box([1.5, 1.2, 1.1], BLANC, [2.6, 0.7, 0]);
    for (let i = 0; i < n; i++) { const w = -1.9 + i * 0.62; const [x, z] = [Math.sin(w) * 6.6, Math.cos(w) * 6.6]; k.cuve(1.15, 2.6, [x, 0, z], i % 2 ? BLANC : OR).bar([0, 0.5, 0], [x * 0.84, 0.5, z * 0.84], 0.09, BLANC); }
    // Les déblais, en tas, qui grandissent avec la mine.
    const g = new T.ConeGeometry(1.7 + n * 0.32, 1.1 + n * 0.22, 40, 6); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const v = 1 + 0.1 * Math.sin(Math.atan2(x, z) * 5 + y * 2) + 0.05 * Math.sin(x * 3.1 + z * 4.3); p.setXYZ(i, x * v, y * (1 - 0.12 * Math.max(0, y)), z * v); } g.computeVertexNormals(); k.add(g, k.lune ? k.sol : '#a5705a', [5.2, 0.5 + n * 0.08, 3.6]);
    if (n > 2) k.box([2.2, 0.5, 1.3], GRIS, [3.8, 0.75, -4.2]).box([0.9, 0.75, 1.2], BLANC, [4.4, 1.3, -4.2]).cyl(0.42, 0.42, 1.7, SOMBRE, [3, 0.42, -4.2], [H, 0, 0]).cyl(0.42, 0.42, 1.7, SOMBRE, [4.6, 0.42, -4.2], [H, 0, 0]).bar([2.8, 0.9, -4.2], [1.5, 1.7, -4.2], 0.08, GRIS).cyl(0.5, 0.5, 1.4, ALU, [1.3, 1.5, -4.2], [H, 0, 0], 0.3, 16);
  },
  labo: (k, n) => {
    k.module(1.75, 8.2, [0, 2.3, 0], 0.35); k.sas([1.1, 0, 4.6], 0.35); for (const z of [-2.6, -0.9, 0.9, 2.6]) k.hublot([0.35 * z + 1.65, 2.6, z * 0.94 - 0.6], 0.35 + H, 0.26);
    // Boîte à gants extérieure et râtelier d'échantillons.
    k.box([1.5, 1, 0.9], ALU, [-2.5, 1.2, 1.4], [0, 0.35, 0]).cyl(0.16, 0.16, 0.12, SOMBRE, [-2.9, 1.25, 1.95], [H, 0, -0.35]).cyl(0.16, 0.16, 0.12, SOMBRE, [-2.45, 1.25, 1.8], [H, 0, -0.35]); for (let i = 0; i < 8; i++) k.cyl(0.07, 0.07, 0.7, i % 3 ? ALU : OR, [-4 + (i % 4) * 0.24, 0.62, 3 + Math.floor(i / 4) * 0.3], undefined, 0.4, 12); k.box([1.2, 0.1, 0.8], GRIS, [-3.65, 0.24, 3.15]);
    if (n > 1) k.bar([4.4, 0, -2.6], [4.4, 5.2, -2.6], 0.06, ALU).bar([3.8, 5, -2.6], [5, 5, -2.6], 0.03, ALU).box([0.3, 0.2, 0.2], BLANC, [3.8, 5.15, -2.6]).cyl(0.2, 0.2, 0.16, OR, [5, 5.15, -2.6]).box([0.6, 0.8, 0.4], BLANC, [4.4, 0.9, -2.35]);
    if (n > 2) { const g = new T.SphereGeometry(1.35, 32, 14, 0, Math.PI * 2, 0, H); k.cyl(1.4, 1.45, 1.3, BLANC, [-4.4, 0.7, -3.6]).add(g, ALU, [-4.4, 1.35, -3.6], undefined, 0.4).box([0.5, 1.5, 0.5], SOMBRE, [-4.4, 2.1, -2.7], [-0.6, 0, 0]); }
    if (n > 3) k.module(1.45, 5.4, [4.2, 2, 2.4], 0.35 + H * 0.02).couloir([1.6, 2.1, 0.6], [2.9, 2.1, 1.9], 0.75);
    if (n > 4) k.voute(1.5, 3.6, '#c9c8c2', [-0.4, 0.05, -6.6], 0.35).box([1.6, 1.5, 0.1], GRIS, [0.25, 0.8, -4.85], [0, 0.35, 0]);
  },
  atelier: (k, n) => {
    // Un hangar ouvert, l'imprimante géante qui dépose du sol fondu, et les pièces déjà faites.
    k.dalle(5.6, [0, 0, 0]).voute(3.6, 7.6, ALU, [0, 0.1, -0.6], 0, 1.15, 0.3); for (let j = 0; j < 7; j++) { const g = new T.TorusGeometry(3.64, 0.08, 6, 30, Math.PI); g.scale(1, 1.15, 1); k.add(g, GRIS, [0, 0.1, -4.3 + j * 1.24]); } k.box([4.4, 3, 0.12], SOMBRE, [0, 1.6, 3.24], undefined, 0.1).box([2.05, 2.9, 0.1], BLANC, [-2.9, 1.55, 3.4]).box([0.5, 0.18, 0.12], DORE, [0, 3.35, 3.3], undefined, 1);
    for (const s of [-1, 1]) k.bar([s * 2.1, 0, 7.6], [s * 2.1, 3.9, 7.6], 0.1, OR).box([0.7, 0.14, 2.6], GRIS, [s * 2.1, 0.1, 7.6]); k.bar([-2.2, 3.9, 7.6], [2.2, 3.9, 7.6], 0.12, ALU).box([0.6, 0.6, 0.6], BLANC, [0.5, 3.7, 7.6]).cyl(0.05, 0.13, 1.6, GRIS, [0.5, 2.7, 7.6]);
    for (let j = 0; j < 2 + n * 2; j++) k.add(new T.TorusGeometry(1.15 - j * 0.03, 0.13, 6, 36), k.lune ? '#7a7773' : '#8f6650', [0, 0.22 + j * 0.19, 7.6], [H, 0, 0], 0.05);
    for (let i = 0; i < n * 2 - 1; i++) { const x = 5.6 + (i % 2) * 0.02; const z = -4.4 + Math.floor(i / 2) * 2.9; k.box([2.5, 1.25, 2.4], i % 3 === 1 ? '#a8643a' : i % 3 ? BLANC : '#5f7f96', [x, 0.7 + (i % 2) * 1.3, z]).box([0.07, 1.1, 2.2], GRIS, [x - 1.26, 0.7 + (i % 2) * 1.3, z]); }
  },
  antenne: (k, n) => {
    const r = 1.7 + n * 0.42; const y = 2.4 + r * 0.75; k.dalle(2.6).cyl(0.55, 0.95, 1.5, BLANC, [0, 0.85, 0]).cyl(0.34, 0.42, y - 1.4, ALU, [0, (y + 1.4) / 2, 0]).box([0.9, 0.7, 0.9], GRIS, [0, y - 0.1, -0.2], [0, 0.6, 0]);
    // La Terre reste au même endroit du ciel lunaire, tout près de l'horizon. Vue de Mars, elle monte et descend avec le Soleil.
    k.dish(r, r * 0.26, [Math.sin(0.6) * 0.35, y, Math.cos(0.6) * 0.35], 0.6, k.lune ? 0.12 : 0.72); k.box([1.2, 1.5, 0.8], BLANC, [-2.5, 0.8, 1.2]).box([0.8, 0.5, 0.04], SOMBRE, [-2.5, 1.05, 1.62]);
    for (let i = 0; i < n - 1; i++) { const w = 2.2 + i * 1.05; const [x, z] = [Math.sin(w) * 4.1, Math.cos(w) * 4.1]; const h = 4.6 + i * 0.7; k.bar([x, 0, z], [x, h, z], 0.05, ALU); for (let j = 0; j < 3; j++) { const q = j * 2.0944; k.bar([x, h * 0.75, z], [x + Math.sin(q) * 1.5, 0, z + Math.cos(q) * 1.5], 0.012, ALU); } if (i % 2) k.dish(0.55, 0.14, [x, h, z], 0.6 + i, 0.3); else k.box([0.28, 0.9, 0.12], BLANC, [x, h, z]); }
  },
  piste: (k, n) => {
    k.dalle(7.4).talus(10.2, 1.9, 2.2, [0, 0, 0], 1.1, -2.9); for (let i = 0; i < 12; i++) { const w = i * 0.5236; k.box([0.24, 0.2, 0.24], i % 3 ? BLANC : DORE, [Math.sin(w) * 7, 0.22, Math.cos(w) * 7], [0, w, 0], i % 3 ? 0.2 : 1); } k.add(new T.TorusGeometry(4.4, 0.13, 4, 64), BLANC, [0, 0.12, 0], [H, 0, 0], 0.05);
    if (n < 2) return;
    // L'ascenseur vers l'orbite : quatre pieds, deux réservoirs, une cabine. Il grandit avec le pas de tir.
    const e = 0.86 + n * 0.09; for (let i = 0; i < 4; i++) { const w = i * H + 0.785; const [s, c] = [Math.sin(w), Math.cos(w)]; k.bar([s * 1.5 * e, 2.5 * e, c * 1.5 * e], [s * 3.1 * e, 0.24, c * 3.1 * e], 0.12, ALU).bar([s * 1.4 * e, 1.5 * e, c * 1.4 * e], [s * 2.6 * e, 0.95 * e, c * 2.6 * e], 0.07, GRIS).cyl(0.5, 0.58, 0.12, GRIS, [s * 3.1 * e, 0.2, c * 3.1 * e]); }
    k.cyl(1.75 * e, 1.75 * e, 2.7 * e, k.lune ? OR : BLANC, [0, 2.95 * e, 0], undefined, 0.4, 40).cyl(0.42 * e, 0.85 * e, 0.9 * e, SOMBRE, [0, 1.2 * e, 0], undefined, 0.4).cyl(1.35 * e, 1.75 * e, 0.7 * e, GRIS, [0, 4.65 * e, 0], undefined, 0.3, 40).cyl(1.3 * e, 1.35 * e, 2.3 * e, BLANC, [0, 6.1 * e, 0], undefined, 0.3, 40); { const g = new T.SphereGeometry(1.3 * e, 36, 12, 0, Math.PI * 2, 0, H); g.scale(1, 0.85, 1); k.add(g, BLANC, [0, 7.25 * e, 0], undefined, 0.3); } k.box([0.95 * e, 1.5 * e, 0.08], GRIS, [0, 5.95 * e, 1.34 * e], undefined, 0.3).box([0.3, 0.4, 0.03], VERRE, [0, 6.25 * e, 1.34 * e + 0.05], undefined, 1); for (const w of [1.2, 2.3, 3.9, 5.1]) k.hublot([Math.sin(w) * 1.36 * e, 6.5 * e, Math.cos(w) * 1.36 * e], w, 0.2); { const R = 1.76 * e; const P = (w: number, q: number, y: number): P3 => [Math.sin(w) * q, y, Math.cos(w) * q]; for (const y of [1.62, 2.5, 3.4, 4.28]) k.add(new T.TorusGeometry(R, 0.03 * e, 6, 56), k.lune ? '#8a6a34' : GRIS, [0, y * e, 0], [H, 0, 0], 0.4); for (let j = 0; j < 12; j++) { const w = j * 0.5236 + 0.13; k.box([0.05, 2.66 * e, 0.03], k.lune ? '#8a6a34' : GRIS, P(w, R, 2.95 * e), [0, w, 0], 0.4); }
      for (const w of [0.55, 2.6, 4.4]) k.bar(P(w, R + 0.06, 1.7 * e), P(w, R + 0.06, 4.3 * e), 0.045, ALU).bar(P(w, R + 0.06, 4.3 * e), P(w, 1.4 * e, 4.98 * e), 0.045, ALU); for (let j = 0; j < 4; j++) { const w = j * H; const q = P(w, 1.5 * e, 5.35 * e); k.box([0.3 * e, 0.34 * e, 0.24 * e], BLANC, q, [0, w, 0]); for (const u of [-1, 1]) k.cyl(0.035, 0.1 * e, 0.2 * e, SOMBRE, [q[0] + Math.sin(w) * 0.05, q[1] + u * 0.26 * e, q[2] + Math.cos(w) * 0.05], [u > 0 ? Math.PI : 0, 0, 0], 0.4, 18); }
      for (const y of [5.05, 7.2]) k.add(new T.TorusGeometry(1.34 * e, 0.035, 6, 52), GRIS, [0, y * e, 0], [H, 0, 0], 0.3); k.cyl(0.42 * e, 0.42 * e, 0.16, GRIS, [0, 8.36 * e, 0], undefined, 0.4, 32).add(new T.TorusGeometry(0.42 * e, 0.04, 8, 36), DORE, [0, 8.44 * e, 0], [H, 0, 0], 0.5); for (let j = 0; j < 4; j++) { const w = j * H + 0.785; k.cyl(0.17 * e, 0.17 * e, 0.14, GRIS, P(w, 2.6 * e, 0.95 * e), undefined, 0.4, 18).bar(P(w, 1.74 * e, 3.9 * e), P(w, 2.3 * e, 1.35 * e), 0.05, GRIS); } k.dish(0.34 * e, 0.09, P(5.6, 1.5 * e, 7.1 * e), 5.6, 0.5); }
    for (let j = 0; j < 7; j++) k.bar([-0.25, 0.6 + j * 0.8, 1.82 * e], [0.25, 0.6 + j * 0.8, 1.82 * e], 0.025, ALU);
    if (n > 2) { k.cuve(1.3, 3, [-8.2, 0, 8.4]).cuve(1.3, 3, [-5, 0, 10.6], OR).bar([-7.2, 0.4, 7.4], [-2.4, 0.3, 2.4], 0.09, BLANC); } if (n > 3) for (let j = 0; j < 7; j++) for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) k.bar([4.4 + x, 0.2 + j * 1.3, -3.6 + z], [4.4 + x, 1.5 + j * 1.3, -3.6 + z], 0.06, '#a8643a').bar([4.4 + x, 0.2 + j * 1.3, -3.6 + z], [4.4 - z, 1.5 + j * 1.3, -3.6 + x], 0.03, GRIS); if (n > 3) k.box([3, 0.14, 0.7], ALU, [3, 6.1 * e, -2.4], [0, 0.85, 0]);
    if (n > 4) k.box([3.4, 2.2, 2.6], BLANC, [9.4, 1.15, -7.6], [0, 0.6, 0]).box([2.4, 0.6, 0.05], VERRE, [8.65, 1.6, -6.5], [0, 0.6, 0], 1);
  },
};
/** L'équipement ajouté à un bâtiment : on doit le voir sur place. */
const POSER: Record<Build, (k: Lot, n: number) => void> = {
  // Un module à moitié enterré, sous deux mètres de sol.
  dome: (k) => { k.voute(2.3, 5.4, k.sol, [-9.3, -0.25, -1.2], H + 0.15, 0.95, 0.03).voute(1.5, 6, BLANC, [-9.3, 0, -1.2], H + 0.15, 1, 0.2).box([0.08, 1.5, 1], GRIS, [-12.3, 0.8, -0.75], [0, 0.15, 0]).box([0.12, 0.14, 0.14], DORE, [-12.36, 1.75, -0.75], undefined, 1); },
  solaire: (k) => { for (let i = 0; i < 3; i++) k.box([1.7, 1.7, 1], BLANC, [12.4, 0.95, 5.6 - i * 1.6]).box([0.04, 1.2, 0.7], SOMBRE, [13.27, 1, 5.6 - i * 1.6]).box([0.05, 0.12, 0.4], '#5fd08a', [13.3, 1.65, 5.6 - i * 1.6], undefined, 1); k.box([2.2, 0.16, 5.2], GRIS, [12.4, 0.08, 4]); },
  serre: (k, n) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 3.55; for (const z of [-4.6, 0, 4.2]) k.bar([x, 1.9, z], [x, 2.75, z], 0.04, ALU); k.box([0.5, 0.14, 9.6], '#e58ad8', [x, 2.8, -0.2], undefined, 1).box([0.62, 0.08, 9.8], ALU, [x, 2.91, -0.2]); } },
  mine: (k) => { k.box([5.4, 0.2, 3], GRIS, [-3, 0.14, -7.2]); for (const x of [-4.6, -2]) k.add(new T.SphereGeometry(1.15, 32, 20), x < -3 ? BLANC : '#8fb4cc', [x, 1.75, -7.2], undefined, 0.4).bar([x - 0.7, 0.2, -7.2], [x - 0.5, 1, -7.2], 0.08, GRIS).bar([x + 0.7, 0.2, -7.2], [x + 0.5, 1, -7.2], 0.08, GRIS); k.box([1, 1.5, 1.6], ALU, [-0.6, 0.95, -7.2]).bar([-1, 1.6, -7.2], [-3.4, 2.7, -7.2], 0.07, OR).bar([-0.6, 0.5, -6.4], [0, 0.5, -0.9], 0.08, BLANC); },
  labo: (k) => { k.box([2.2, 2, 2.2], BLANC, [-6.2, 1.2, -0.2], [0, 0.35, 0]).cyl(0.42, 0.5, 1.7, ALU, [-6.2, 3, -0.2], undefined, 0.5).box([1.1, 0.55, 0.05], VERRE, [-5.82, 1.5, 0.87], [0, 0.35, 0], 1); },
  atelier: (k) => { k.box([1.5, 0.55, 2], '#c9772e', [-6.2, 0.75, 5]).box([0.36, 0.6, 2.3], SOMBRE, [-7.05, 0.36, 5]).box([0.36, 0.6, 2.3], SOMBRE, [-5.35, 0.36, 5]).cyl(0.3, 0.36, 0.5, GRIS, [-6.2, 1.25, 5.3]).bar([-6.2, 1.4, 5.3], [-6.2, 2.9, 4.8], 0.13, BLANC).bar([-6.2, 2.9, 4.8], [-6.2, 2.3, 6.4], 0.1, BLANC).box([0.3, 0.3, 0.3], GRIS, [-6.2, 2.9, 4.8]).box([0.24, 0.3, 0.24], SOMBRE, [-6.2, 2.1, 6.45]); },
  antenne: (k) => { k.cyl(1.7, 1.8, 1.3, BLANC, [4.6, 0.7, 4.2]).add((() => { const g = new T.SphereGeometry(1.75, 32, 16); return g; })(), '#d3d6da', [4.6, 2.3, 4.2], undefined, 0.15); for (let i = 0; i < 5; i++) { const g = new T.TorusGeometry(1.76, 0.03, 5, 40); g.rotateY(i * 0.628); k.add(g, GRIS, [4.6, 2.3, 4.2]); } },
  piste: (k) => { k.box([5, 0.3, 3.2], GRIS, [-13.6, 0.7, -2]); for (const x of [-15.5, -13.6, -11.7]) for (const z of [-3.5, -0.5]) k.cyl(0.5, 0.5, 0.4, SOMBRE, [x, 0.5, z], [H, 0, 0], 0.2, 20); k.cyl(1.25, 1.25, 4.2, BLANC, [-13.6, 2.15, -2], [0, 0, H], 0.3, 36); for (const x of [-15.2, -12]) k.cyl(1.28, 1.28, 0.16, OR, [x, 2.15, -2], [0, 0, H], 0.4, 36); },
};
const TERRE: Record<Monde, string> = { mars: '#ab7355', lune: '#8f8c88', mercure: '#8d8074', callisto: '#8a7f72', titan: '#8f6136' };
/** Toute la base en une seule forme : un seul objet à dessiner, une seule carte d'ombre. */
export function batir(w: Monde, niveaux: Record<string, number>, eq: string[] = [], /** À pied : hauteur du terrain autour du centre, en mètres. La base sort alors en vraie grandeur. */ pied?: (x: number, z: number) => number): T.BufferGeometry {
  const a = new Atelier(true); const lune = w !== 'mars'; const atome = w === 'callisto' || w === 'titan'; const sol = TERRE[w];
  for (const b of BUILDS) { const p = PLAN[b.id]; const n = Math.min(5, niveaux[b.id] ?? 0); const k = new Lot(a, p.x, p.z, sol, lune, atome, !!pied, pied ? pied(p.x * ECHELLE, p.z * ECHELLE) / ECHELLE : 0); if (n) { FAIRE[b.id](k, n); if (eq.includes(b.id)) POSER[b.id](k, n); } else vide(k, p.r); }
  // Les couloirs qui relient ce qui est pressurisé.
  const k = new Lot(a, 0, 0, sol, lune, atome, !!pied, pied ? pied(0, 0) / ECHELLE : 0); if (niveaux.dome && niveaux.serre) k.couloir(pied ? [-4.75, 1.1, 1.6] : [-6.4, 1.1, 2.1], [PLAN.serre.x + Math.min(5, niveaux.serre) * 1.77 - 0.2, 1.1, PLAN.serre.z + 6]); if (niveaux.dome && niveaux.labo) k.couloir(pied ? [4.85, 1.1, 1.2] : [6.4, 1.1, 1.6], [PLAN.labo.x - 1.2, 1.7, PLAN.labo.z - 2.6]);
  const g = a.end(); return pied ? g.scale(ECHELLE, ECHELLE, ECHELLE) : g;
}
/** Une caisse livrée : quatre patins, une balise. */
export function caisse(w: Monde): T.BufferGeometry { const a = new Atelier(true); a.box([1.5, 1.1, 1.5], BLANC, [0, 0.95, 0], undefined, 0.2, 0.1).box([1.54, 0.12, 1.54], '#a8643a', [0, 0.95, 0]); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) a.bar([x * 0.6, 0.5, z * 0.6], [x * 1.05, 0.05, z * 1.05], 0.05, ALU).cyl(0.18, 0.22, 0.06, GRIS, [x * 1.05, 0.04, z * 1.05]); a.bar([0.5, 1.5, 0.5], [0.5, 2.6, 0.5], 0.02, ALU).cyl(0.07, 0.07, 0.12, DORE, [0.5, 2.62, 0.5], undefined, 1); if (w === 'mars' || w === 'titan') a.add(new T.SphereGeometry(1.9, 24, 6, 0, 6.283, 0, 0.62), '#e6e5e0', [2.9, -1.2, 1.4], [0.25, 0, -0.2], 0.05); else for (const s of [-1, 1]) a.cyl(0.16, 0.28, 0.4, SOMBRE, [s * 0.45, 0.3, 0], undefined, 0.4); return a.end(); }
