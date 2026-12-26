import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Coupe, Tenue } from '../lib/tenues';
import { Atelier, type P3 } from './maquettes';
import { VERRE } from './parure';

/**
 * Les pièces du scaphandre, selon la coupe et les modules choisis. La même garde-robe habille la personne à pied et celle au volant.
 * Une unité vaut un mètre, +z devant, +x à gauche. Chaque pièce a son origine sur son articulation.
 */
const [TOILE, SAC, SOMBRE, ALU, ROUGE, BLEU, GANT, COQUE, DORE] = ['#e6e5e0', '#d6d5cf', '#2c2f36', '#b9bec6', '#b8202c', '#2d57a8', '#5b5e64', '#e9e9e6', '#f0bb45'];
/** Plaques rigides, et ruban de couleur. Teintes réservées : `parure.ts` les repeint. */
const [PLAQUE, RUBAN] = ['#dcdedd', '#b8212d'];
const H = Math.PI / 2;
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

/** Un membre qui descend de l'articulation : la toile gonflée fait des bourrelets et se resserre au bout. */
function membre(a: Atelier, long: number, [r, fin]: [number, number], plis: number, force: number) {
  const pts = Array.from({ length: 31 }, (_, i) => { const t = i / 30; const k = r + (fin - r) * t; return new T.Vector2(k * (0.93 + 0.1 * Math.sin(Math.PI * t) + 0.024 * force * Math.sin(t * plis * 6.283)), -t * long); }).reverse();
  a.add(new T.LatheGeometry(pts, 28), TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(r * 0.95, 22, 16), TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(fin * 0.97, 20, 14), TOILE, [0, -long, 0], [0, 0, 0], 0);
}
/** Le ruban de couleur d'un membre. `s` : côté extérieur. */
function ruban(a: Atelier, q: Tenue, [r, fin]: [number, number], long: number, a0: number, s: number) {
  const k = (t: number) => (r + (fin - r) * t) * 1.082; const cercle = (t: number, h: number) => a.cyl(k(t), k(t) * 0.995, h, RUBAN, [0, -long * t, 0], [0, 0, 0], 0, 44);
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
  if (q.dos === 'plss') a.box([0.48, 0.66, 0.21], SAC, [0, 0.33, z], t, 0, 0.3).box([0.46, 0.17, 0.2], SAC, [0, 0.76, z], t, 0, 0.34).box([0.485, 0.012, 0.214], '#9b9b97', [0, 0.665, z - 0.005], t, 0).box([0.2, 0.3, 0.012], '#cbcac4', [-0.09, 0.32, f], t, 0).box([0.12, 0.1, 0.014], ALU, [0.14, 0.46, f], t, 0.3).box([0.12, 0.06, 0.012], ROUGE, [0.14, 0.27, f], t, 0);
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
    a.add(new T.CapsuleGeometry(r, 0.3, 12, 36).scale(1.05, 1, 0.95), TOILE, [0, 0.3, 0], t, 0); sac(a, q); const z = dos(q).z;
    // Bretelles, du sac à la poitrine.
    for (const s of [-1, 1]) a.tuyau([[s * 0.17 * e, 0.62, z + 0.1], [s * 0.16 * e, 0.4 + r * 1.16, 0.02], [s * 0.14 * e, 0.5, av * 0.93], [s * 0.13 * e, 0.3, av + 0.012]], 0.019, '#b9b8b2', 0);
    // Boîtier de commande sur la poitrine, raccords et tuyaux.
    const zb = av + 0.045; if (c === 'legere') a.box([0.17, 0.1, 0.07], SAC, [0, 0.37, av + 0.02], t, 0, 0.25).box([0.12, 0.035, 0.014], SOMBRE, [0, 0.425, av + 0.03], [-0.5, 0, 0], 0.6);
    else if (c !== 'vanguard') a.box([0.25, 0.15, 0.12], SAC, [0, 0.36, zb], t, 0, 0.25).box([0.17, 0.05, 0.02], SOMBRE, [0, 0.44, zb - 0.01], [-0.5, 0, 0], 0.6);
    for (const [dx, y, k] of [[-0.13, 0.21, ROUGE], [-0.05, 0.19, BLEU], [0.05, 0.19, BLEU], [0.13, 0.21, ROUGE]] as const) { if (c === 'legere' && Math.abs(dx) < 0.1) continue; const s = Math.sign(dx); const x = dx * e; const zr = av + 0.008 - x * x * 1.6; a.cyl(0.026, 0.026, 0.04, k, [x, y, zr], [H, 0, 0], 0.4, 18).cyl(0.031, 0.031, 0.012, ALU, [x, y, zr - 0.008], [H, 0, 0], 0.5, 18).tuyau([[x, y, zr + 0.014], [x + s * 0.08, y + 0.02, zr + 0.018], [s * (r + 0.03), y + 0.06, 0.06], [s * (r + 0.015), y + 0.1, z + 0.1]], 0.0165, '#b7b8b6'); }
    // Coutures de la toile : trois filets fins.
    if (c === 'apollo') { for (const y of [0.27, 0.45]) a.add(new T.TorusGeometry(r * 1.004, 0.0035, 6, 52).scale(1.05, 0.95, 1), '#9b9b97', [0, y, 0], [H, 0, 0], 0); for (const s of [-1, 1]) a.add(new T.TorusGeometry(0.098, 0.004, 6, 34), '#9b9b97', [s * (g.ep - 0.05), g.cou - 0.115, 0], [0, H, 0], 0); }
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
  const g = GABARITS[q.coupe]; const b = g.bassin; a.add(new T.CapsuleGeometry(b, 0.13, 10, 32), TOILE, [0, 0.02, 0], [0, 0, H], 0).add(new T.CylinderGeometry(g.torse * 0.93, b * 1.02, 0.16, 36), TOILE, [0, 0.07, 0], [0, 0, 0], 0);
  a.add(tour([[g.torse * 0.93, 0.016], [g.torse * 1.0, 0.012], [g.torse * 1.0, -0.012], [g.torse * 0.93, -0.016]], 48), ALU, [0, 0.115, 0], [0, 0, 0], 0.6);
  if (q.coupe === 'lourde' || q.coupe === 'exo') for (const s of [-1, 1]) a.box([0.03, 0.15, 0.17], PLAQUE, [s * (b + 0.062), 0.0, 0], [0, 0, s * 0.12], 0.4);
  if (q.coupe !== 'legere') for (const s of [-1, 1]) a.box([0.085, 0.075, 0.035], SAC, [s * 0.12, 0.085, g.torse * 0.88], [0, s * 0.42, 0], 0, 0.3);
});
/** Une cuisse. `s` : 1 à gauche, -1 à droite. */
export const cuisse = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.cuisse; membre(a, OS.cuisse, g.cuisse, 4, g.pli); ruban(a, q, g.cuisse, OS.cuisse, 0.42, s);
  if (q.coupe === 'apollo') a.box([0.12, 0.13, 0.02], '#c9c8c2', [0, -0.2, r * 0.9], [0.03, 0, 0], 0);
  if (q.coupe === 'legere') a.box([0.055, 0.12, 0.022], SOMBRE, [s * r * 0.92, -0.17, 0], [0, H, 0], 0.2);
  if (q.coupe === 'lourde') a.add(galbe(r * 1.0, 0.24, 1.5, 0.018), PLAQUE, [0, -0.19, 0], [0, s * 0.95, 0], 0.4);
  if (q.coupe === 'exo') { a.bar([s * (r + 0.024), -0.02, 0], [s * (f + 0.034), -OS.cuisse, 0], 0.0155, ALU); pivot(a, s * (r + 0.024), 0, 0, 0.052); pivot(a, s * (f + 0.034), -OS.cuisse, 0, 0.05); a.add(tour([[r * 1.02, 0.018], [r * 1.09, 0.012], [r * 1.09, -0.012], [r * 1.02, -0.018]], 32), SOMBRE, [0, -0.22, 0], [0, 0, 0], 0.4); }
  if (q.coupe === 'vanguard') { const p = new T.Shape([[-0.05, 0.1], [0.05, 0.1], [0.062, -0.03], [0, -0.12], [-0.062, -0.03]].map(([x, y]) => new T.Vector2(x, y))); a.add(new T.ExtrudeGeometry(p, { depth: 0.014, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }), PLAQUE, [s * 0.02, -0.2, r * 0.84], [0.04, s * 0.2, 0], 0.4); }
  if (q.lumiere === 'pulse') a.add(new T.TorusGeometry(f * 1.12, 0.006, 8, 34), VERRE, [0, -OS.cuisse + 0.075, 0], [H, 0, 0], 1);
});
export const tibia = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.tibia; membre(a, OS.tibia - 0.03, g.tibia, 4, g.pli);
  if (q.coupe === 'lourde') a.add(galbe(r * 0.99, 0.25, 1.75, 0.02), PLAQUE, [0, -0.2, 0], [0.02, 0, 0], 0.4).add(new T.SphereGeometry(r * 1.05, 26, 14, 0, Math.PI * 2, 0, 0.95), PLAQUE, [0, -0.005, 0.014], [H, 0, 0], 0.4);
  else if (q.coupe === 'legere') a.cyl(f * 1.32, f * 1.2, 0.17, SOMBRE, [0, -0.27, 0], [0, 0, 0], 0.1, 32).cyl(f * 1.36, f * 1.36, 0.012, PLAQUE, [0, -0.19, 0], [0, 0, 0], 0.3, 32);
  else if (q.coupe === 'exo') { a.bar([s * (r + 0.034), 0, 0], [s * (f + 0.036), -OS.tibia + 0.04, 0], 0.0155, ALU).box([r * 1.5, 0.12, 0.03], PLAQUE, [0, -0.02, r * 0.95], [0.05, 0, 0], 0.4).add(tour([[f * 1.06, 0.03], [f * 1.2, 0.022], [f * 1.2, -0.022], [f * 1.06, -0.03]], 32), SOMBRE, [0, -0.3, 0], [0, 0, 0], 0.4); }
  else if (q.coupe === 'vanguard') { const p = new T.Shape([[-0.045, 0.07], [0, 0.12], [0.045, 0.07], [0.052, -0.06], [0.028, -0.19], [-0.028, -0.19], [-0.052, -0.06]].map(([x, y]) => new T.Vector2(x, y))); a.add(new T.ExtrudeGeometry(p, { depth: 0.016, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 1 }), PLAQUE, [0, -0.11, r * 0.78], [0.045, 0, 0], 0.4); }
  else a.box([r * 1.15, 0.1, 0.02], '#c9c8c2', [0, -0.03, r * 0.9], [0.05, 0, 0], 0);
  a.cyl(f * 1.05, f * 1.05, 0.05, TOILE, [0, -OS.tibia + 0.045, 0], [0, 0, 0], 0, 32).cyl(f * 1.09, f * 1.09, 0.014, '#9b9b97', [0, -OS.tibia + 0.066, 0], [0, 0, 0], 0, 32);
});
/** La botte, posée sur la cheville : le bout se relève et le talon décolle. */
export const pied = (q: Tenue) => piece((a) => {
  const k = GABARITS[q.coupe].tibia[1] / 0.078; const y = -OS.semelle; const w = 0.166 * (0.45 + 0.55 * k);
  a.add(new T.SphereGeometry(0.076 * k, 24, 16), TOILE, [0, 0, 0], [0, 0, 0], 0).box([w, 0.09, 0.33], '#6d7076', [0, y + 0.062, 0.055], [0, 0, 0], 0, 0.38).box([w - 0.01, 0.03, 0.34], '#4a4d53', [0, y + 0.018, 0.055], [0, 0, 0], 0, 0.2); for (let i = 0; i < 5; i++) a.box([w - 0.008, 0.012, 0.022], '#3a3d42', [0, y + 0.004, -0.07 + i * 0.062], [0, 0, 0], 0);
  if (q.coupe === 'lourde' || q.coupe === 'exo') a.box([w + 0.014, 0.05, 0.1], PLAQUE, [0, y + 0.062, 0.185], [0, 0, 0], 0.4, 0.3); if (q.coupe === 'vanguard') a.box([w * 0.7, 0.028, 0.17], PLAQUE, [0, y + 0.106, 0.12], [0.16, 0, 0], 0.4);
});
export const bras = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.bras; membre(a, OS.bras, g.bras, 3, g.pli); ruban(a, q, g.bras, OS.bras, 0.45, s);
  if (q.lumiere !== 'aucun') a.cyl(f * 1.21, f * 1.2, 0.018, VERRE, [0, -0.2, 0], [0, 0, 0], 1, 32);
  if (q.coupe !== 'exo' && q.bande !== 'laterale' && q.bande !== 'chevrons') a.box([0.012, 0.075, 0.1], s > 0 ? '#e8e6e2' : '#2a4a8c', [s * r * 0.965, -0.09, 0], [0, 0, 0], 0);
  if (q.coupe === 'exo') { a.bar([s * (r + 0.022), -0.01, 0], [s * (f + 0.024), -OS.bras, 0], 0.0145, ALU); pivot(a, s * (f + 0.024), -OS.bras, 0, 0.042); } if (q.coupe === 'lourde') a.add(galbe(r * 1.0, 0.12, 1.7, 0.014), PLAQUE, [0, -0.13, 0], [0, s * H, 0], 0.4);
});
export const avant = (s: number, q: Tenue) => piece((a) => {
  const g = GABARITS[q.coupe]; const [r, f] = g.avant; membre(a, 0.24, g.avant, 3, g.pli); a.add(tour([[f * 0.95, 0.018], [f * 1.1, 0.014], [f * 1.1, -0.014], [f * 0.95, -0.018]], 32), s > 0 ? BLEU : ROUGE, [0, -0.235, 0], [0, 0, 0], 0.5).box([0.07, 0.1, 0.095], GANT, [0, -0.295, 0.005], [0, 0, 0], 0, 0.42);
  for (let k = 0; k < 4; k++) a.tuyau([[0, -0.33, -0.034 + k * 0.024], [-s * 0.01, -0.372, -0.034 + k * 0.024], [-s * 0.035, -0.395, -0.03 + k * 0.022]], 0.0135, GANT, 0); a.tuyau([[-s * 0.02, -0.28, 0.045], [-s * 0.045, -0.32, 0.065], [-s * 0.05, -0.355, 0.06]], 0.0145, GANT, 0);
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
    const cadre = (s: number, r: number, e: number, col: string, sh: number) => a.add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 56 }, (_, i) => new T.Vector3(...bord((i / 56) * Math.PI * 2, s, r))), true), 140, e, 8, true), col, [0, 0, 0], [0, 0, 0], sh); cadre(1.02, R * 1.012, 0.0085 * k, SOMBRE, 0.4); cadre(1.09, R * 1.0, 0.007 * k, ALU, 0.7);
    // Le pare-soleil : une lame courbe au-dessus du regard, plus longue sur les casques de sortie.
    const [av, large, el] = { apollo: [0.022, 1.0, 0.8], lourde: [0.058, 1.24, 0.74], legere: [0.014, 0.9, 0.78], exo: [0.036, 1.05, 0.76], vanguard: [0.03, 1.36, 0.72] }[c]; const lame: number[] = []; const li: number[] = []; const N = 40; for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1; const az = u * large; const f = av * (1 - Math.abs(u) ** 3); const e1 = el - 0.13 * u * u; for (const [dr, dy] of [[0.0, 0.008], [f + 0.005, 0.003], [f + 0.005, -0.004], [0.0, -0.007]]) lame.push(Math.sin(az) * Math.cos(e1) * (R * 1.0 + dr), y0 + Math.sin(e1) * R + dy * k + dr * 0.12, Math.cos(az) * Math.cos(e1) * (R * 1.0 + dr) + dr * 0.35); if (i < N) for (let b = 0; b < 3; b++) { const o = i * 4 + b; li.push(o, o + 4, o + 1, o + 1, o + 4, o + 5); } }
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(lame, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((lame.length / 3) * 2), 2)); s.setIndex(li); const sec = s.toNonIndexed(); sec.computeVertexNormals(); a.add(sec, c === 'apollo' || c === 'legere' ? '#dfe2e6' : PLAQUE, [0, 0, 0], [0, 0, 0], 0.4);
    if (q.bande !== 'aucune') { const haut = vise + lh + 0.1; const tr = (x: number, w: number) => a.add(new T.TorusGeometry(R + 0.0015, 0.0045, 6, 40, 2.1 - haut).rotateZ(haut).scale(1, 1, w), RUBAN, [x, y0, 0], [0, -H, 0], 0.1); if (q.bande === 'double' || q.bande === 'chevrons') { tr(-0.024, 2.6); tr(0.024, 2.6); } else tr(0, 6); }
    for (const e of [-1, 1]) { a.add(tour([[0, 0.012], [0.032 * k, 0.012], [0.042 * k, 0.004], [0.042 * k, -0.012]], 28), c === 'vanguard' ? SOMBRE : ALU, [e * R * 0.985, y0 - 0.035, -0.045], [0, 0, -e * H], 0.6); if (q.lampes) a.box([0.045, 0.05, 0.09], SOMBRE, [e * R * 1.06, y0 + 0.08, 0.03], [0, 0, 0], 0.3).cyl(0.019, 0.019, 0.012, VERRE, [e * R * 1.06, y0 + 0.08, 0.078], [H, 0, 0], 1, 18); }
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
export interface Siege { at: P3; mains: [P3, P3]; pieds: [P3, P3]; dos: number }
/** La personne au volant, en une seule pièce : les mêmes éléments qu'à pied, figés dans la position assise. */
export function assis(q: Tenue, s: Siege) {
  const g = GABARITS[q.coupe]; const r = reperes(q); const out: T.BufferGeometry[] = []; const e = new T.Euler(); const Q = new T.Quaternion(); const un = new T.Vector3(1, 1, 1);
  const mat = (p: T.Matrix4 | null, at: P3, rx: number, rz = 0, ry = 0) => { const m = new T.Matrix4().compose(new T.Vector3(...at), Q.setFromEuler(e.set(rx, ry, rz, 'ZXY')), un); return p ? m.premultiply(p) : m; }; const pose = (k: T.BufferGeometry, m: T.Matrix4) => { out.push(k.applyMatrix4(m)); return m; };
  const vers = (m: T.Matrix4, at: P3, but: P3) => new T.Vector3(...but).applyMatrix4(m.clone().invert()).sub(new T.Vector3(...at)).toArray() as P3;
  const b = pose(bassin(q), mat(null, s.at, s.dos * 0.6)); const t = pose(tronc(q), mat(b, [0, OS.taille, 0], s.dos * 0.4)); pose(casque(q), mat(t, r.cou, -s.dos * 0.8)); pose(sangles(), mat(t, r.sangle, 0)); if (q.antenne !== 'aucune') pose(antenne(q), mat(t, r.antenne, 0));
  ([-1, 1] as const).forEach((c, i) => {
    const h: P3 = [c * hanche(g), -0.02, 0]; const [zc, xc, kc] = plie(OS.cuisse, OS.tibia, vers(b, h, s.pieds[i]), 1); const cu = pose(cuisse(c, q), mat(b, h, xc, zc)); const ti = pose(tibia(c, q), mat(cu, [0, -OS.cuisse, 0], kc)); pose(pied(q), mat(ti, [0, -OS.tibia, 0], -(s.dos * 0.6 + xc + kc)));
    const ep: P3 = [c * r.epaule[0], r.epaule[1], 0]; const [za, xa, ka] = plie(OS.bras, 0.35, vers(t, ep, s.mains[i]), -1); const br = pose(bras(c, q), mat(t, ep, xa, za)); pose(avant(c, q), mat(br, [0, -OS.bras, 0], ka));
  });
  return mergeGeometries(out)!;
}
