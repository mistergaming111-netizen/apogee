import * as T from 'three';
import { Atelier, type P3 } from './maquettes';
import { caisseCuriosity } from './poses';

/** Les pièces des deux arrivées, à l'échelle : une unité vaut un mètre. Le bas des roues de Curiosity et le dessous de Huygens sont à y = 0. */
const [BLANC, OR, GRIS, NOIR, ALU, BRUN] = ['#dfe2e6', '#c08a34', '#8b9098', '#2c2f36', '#b9bec6', '#6b5240']; const H = Math.PI / 2;
const tour = (p: [number, number][], n = 64) => new T.LatheGeometry(p.map(([r, y]) => new T.Vector2(r, y)), n);
/** Une toile en corolle : disque, fente, bande. Les fuseaux se gonflent entre les suspentes. */
function toile(a: Atelier, R: number, haut: number, bande: number, bas: number, couleurs: string[], n: number) {
  for (let i = 0; i < n; i++) {
    const w0 = (i / n) * Math.PI * 2; const w1 = ((i + 1) / n) * Math.PI * 2; const col = couleurs[i % couleurs.length]; const p: number[] = []; const ix: number[] = []; const K = 9; const M = 4; let base = 0;
    const nappe = (r: (k: number) => number, y: (k: number) => number) => { for (let k = 0; k <= K; k++) for (let j = 0; j <= M; j++) { const u = j / M; const w = w0 + (w1 - w0) * u; const b = 1 + 0.045 * Math.sin(Math.PI * u) * Math.min(1, k / 3); p.push(Math.cos(w) * r(k / K) * b, y(k / K), Math.sin(w) * r(k / K) * b); } for (let k = 0; k < K; k++) for (let j = 0; j < M; j++) { const q = base + k * (M + 1) + j; ix.push(q, q + 1, q + M + 1, q + 1, q + M + 2, q + M + 1); } base = p.length / 3; };
    nappe((k) => R * (0.07 + 0.93 * Math.sin(k * H * 0.96)), (k) => haut - R * 0.34 * (1 - Math.cos(k * H)) - 0.02 * R); if (bande) nappe(() => R * 0.985, (k) => haut - R * 0.44 - bande * k);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); a.add(g, col, [0, 0, 0], [0, 0, 0], 0.05);
    const y1 = haut - R * 0.36 - (bande ? R * 0.08 + bande : 0); a.bar([Math.cos(w0) * R * 0.99, y1, Math.sin(w0) * R * 0.99], [0, bas, 0], Math.max(0.012, R * 0.0028), '#d6d5cf'); if (bande) a.bar([Math.cos(w0) * R * 0.99, haut - R * 0.35, Math.sin(w0) * R * 0.99], [Math.cos(w0) * R * 0.99, y1 + bande, Math.sin(w0) * R * 0.99], R * 0.0028, '#d6d5cf');
  }
}
export function piecesCuriosity() {
  const f = (faire: (a: Atelier) => void) => { const a = new Atelier(); faire(a); return a.end(); };
  return {
    // Bouclier de 4,5 mètres : des tuiles d'un carbone très léger, qui se consument à la place de la capsule.
    bouclier: f((a) => { a.add(tour([[0.001, -1.02], [0.35, -0.98], [0.7, -0.86], [2.1, -0.2], [2.25, -0.06], [2.2, 0.06], [2.02, 0.02], [0.6, -0.68], [0.001, -0.8]], 96), BRUN, [0, 0, 0], [0, 0, 0], 0.05); for (let i = 0; i < 16; i++) { const w = (i / 16) * Math.PI * 2; a.bar([Math.cos(w) * 0.68, -0.885, Math.sin(w) * 0.68], [Math.cos(w) * 2.1, -0.215, Math.sin(w) * 2.1], 0.012, '#4a382b'); } for (const [r, y] of [[1.1, -0.695], [1.6, -0.455]] as const) a.add(new T.TorusGeometry(r, 0.011, 6, 80), '#4a382b', [0, y, 0], [H, 0, 0], 0); }),
    coque: f((a) => { a.add(tour([[2.2, 0.07], [2.26, 0.16], [2.24, 0.3], [1.34, 1.75], [1.05, 2.55], [0.82, 3.25], [0.8, 3.42], [0.001, 3.42]], 96), '#c9a98a', [0, 0, 0], [0, 0, 0], 0.1).cyl(0.7, 0.8, 0.12, '#dfe2e6', [0, 3.46, 0], [0, 0, 0], 0.2, 48).add(new T.TorusGeometry(2.25, 0.035, 8, 90), '#8a6a50', [0, 0.17, 0], [H, 0, 0], 0.1); for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2; a.bar([Math.cos(w) * 2.245, 0.3, Math.sin(w) * 2.245], [Math.cos(w) * 1.345, 1.75, Math.sin(w) * 1.345], 0.01, '#8a6a50'); } for (let i = 0; i < 4; i++) { const w = i * H + 0.4; a.box([0.34, 0.2, 0.16], NOIR, [Math.cos(w) * 1.72, 1.2, Math.sin(w) * 1.72], [0, -w, 0.55], 0.3); } }),
    toile: f((a) => toile(a, 8, 47, 2.1, 0, ['#e8e6e0', '#e8e6e0', '#d9682f'], 40)),
    // L'étage de descente : une étoile de réservoirs et huit moteurs.
    etage: f((a) => {
      for (let i = 0; i < 6; i++) { const w = (i * Math.PI) / 3; a.add(new T.SphereGeometry(i % 3 ? 0.36 : 0.3, 32, 22), i % 3 ? ALU : OR, [Math.cos(w) * 0.82, 0.12, Math.sin(w) * 0.82], [0, 0, 0], 0.5); } a.cyl(0.42, 0.42, 0.3, OR, [0, 0.1, 0], [0, 0, 0], 0.6, 32).cyl(0.2, 0.26, 0.34, NOIR, [0, -0.14, 0], [0, 0, 0], 0.3, 28);
      const coin = (i: number, r: number, y: number): P3 => { const w = (i * Math.PI) / 4 + Math.PI / 8; return [Math.cos(w) * r, y, Math.sin(w) * r]; }; for (let i = 0; i < 8; i++) for (const y of [-0.12, 0.36]) a.bar(coin(i, 1.2, y), coin(i + 1, 1.2, y), 0.03, GRIS); for (let i = 0; i < 8; i++) a.bar(coin(i, 1.2, -0.12), coin(i, 1.2, 0.36), 0.026, GRIS).bar(coin(i, 1.2, 0.36), coin(i + 1, 1.2, -0.12), 0.018, ALU);
      for (const s of [-1, 1]) for (const z of [-1, 1]) { a.bar([s * 0.8, 0.2, z * 0.85], [s * 1.42, 0.1, z * 1.34], 0.05, GRIS).bar([s * 0.95, -0.1, z * 0.7], [s * 1.4, 0.02, z * 1.3], 0.03, GRIS); for (const d of [-0.17, 0.17]) a.add(tour([[0.05, 0.06], [0.055, 0], [0.09, -0.12], [0.125, -0.3]], 28), '#4b4f57', [s * 1.44 + d * z * -s * 0.7, 0.02, z * 1.36 + d * 0.7], [z * 0.24, 0, s * -0.24], 0.4); a.box([0.3, 0.13, 0.26], '#3a3d44', [s * 1.43, 0.1, z * 1.35], [0, s * z * 0.78, 0], 0.3); }
      a.cyl(0.24, 0.24, 0.03, BLANC, [-0.4, 0.5, 0.1], [0, 0, 0], 0.2, 32).bar([0.5, 0.36, -0.3], [0.5, 0.9, -0.3], 0.014, ALU);
    }),
    rover: f((a) => caisseCuriosity(a, true)),
    // Trois brins de nylon et le cordon électrique, longs d'un mètre : on les étire.
    cables: f((a) => { for (let i = 0; i < 3; i++) { const w = i * 2.094 + H; a.bar([Math.cos(w) * 0.42, 0, Math.sin(w) * 0.42], [0, 1, 0], 0.017, '#e8e6e0'); } a.tuyau([[0.12, 0, -0.1], [0.2, 0.3, -0.05], [0.02, 0.65, 0.06], [0, 1, 0]], 0.012, OR); }),
    feu: tour([[0.1, 0], [0.13, -0.5], [0.2, -1.4], [0.3, -2.6], [0.42, -4]], 24),
    plasma: tour([[0.02, -1.35], [0.9, -1.15], [2.0, -0.55], [2.6, 0.25], [2.7, 1.6], [2.5, 4], [2.1, 8], [1.4, 14], [0.7, 21]], 64),
  };
}
export function piecesHuygens() {
  const f = (faire: (a: Atelier) => void) => { const a = new Atelier(); faire(a); return a.end(); };
  return {
    bouclier: f((a) => { a.add(tour([[0.001, -0.66], [0.3, -0.62], [0.62, -0.46], [1.28, 0.06], [1.35, 0.17], [1.3, 0.21], [0.6, -0.36], [0.001, -0.52]], 96), '#b98d58', [0, 0, 0], [0, 0, 0], 0.05); for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2; a.bar([Math.cos(w) * 0.6, -0.475, Math.sin(w) * 0.6], [Math.cos(w) * 1.28, 0.05, Math.sin(w) * 1.28], 0.007, '#7c5c38'); } }),
    coque: f((a) => a.add(tour([[1.02, 0.1], [0.98, 0.34], [0.62, 0.66], [0.3, 0.74], [0.001, 0.75]], 64), OR, [0, 0, 0], [0, 0, 0], 0.5)),
    // La sonde : un tambour de 1,3 mètre, 36 ailettes pour la faire tourner lentement, et les prises d'air dessous.
    sonde: f((a) => {
      a.add(tour([[0.001, 0.02], [0.4, 0.03], [0.6, 0.12], [0.65, 0.2], [0.65, 0.46], [0.6, 0.5], [0.001, 0.5]], 72), OR, [0, 0, 0], [0, 0, 0], 0.55).add(new T.TorusGeometry(0.655, 0.018, 8, 72), ALU, [0, 0.33, 0], [H, 0, 0], 0.4); for (let i = 0; i < 36; i++) { const w = (i / 36) * Math.PI * 2; a.box([0.05, 0.09, 0.006], BLANC, [Math.cos(w) * 0.678, 0.2, Math.sin(w) * 0.678], [0, -w + 0.35, 0], 0.2); }
      a.cyl(0.13, 0.13, 0.1, NOIR, [0.2, 0.54, 0.1], [0, 0, 0], 0.3, 24).box([0.3, 0.1, 0.2], '#3a3d44', [-0.2, 0.54, -0.1], [0, 0, 0], 0.3).box([0.16, 0.08, 0.12], BLANC, [-0.1, 0.54, 0.25], [0, 0.4, 0], 0.2).cyl(0.045, 0.06, 0.1, NOIR, [0.12, -0.01, 0.22], [0, 0, 0], 0.4, 18).cyl(0.03, 0.03, 0.12, ALU, [-0.2, -0.02, 0.1], [0, 0, 0], 0.5, 16); for (const s of [-1, 1]) a.bar([s * 0.63, 0.4, 0.05], [s * 0.98, 0.5, 0.05], 0.008, ALU).bar([s * 0.63, 0.35, -0.05], [s * 0.94, 0.24, -0.05], 0.006, ALU); a.box([0.09, 0.12, 0.08], NOIR, [0, 0.3, 0.68], [0, 0, 0], 0.5).cyl(0.02, 0.02, 0.012, '#08090c', [0, 0.28, 0.725], [H, 0, 0], 1, 14);
      for (let i = 0; i < 3; i++) { const w = i * 2.094; a.bar([Math.cos(w) * 0.5, 0.5, Math.sin(w) * 0.5], [0, 1.6, 0], 0.006, '#d6d5cf'); } a.bar([0, 1.6, 0], [0, 3, 0], 0.01, '#d6d5cf');
    }),
    grande: f((a) => toile(a, 3.6, 17, 0.9, 3, ['#ece9e2', '#dfdcd4'], 28)),
    petite: f((a) => toile(a, 1.42, 11, 0.4, 3, ['#ece9e2', '#dfdcd4'], 20)),
  };
}
