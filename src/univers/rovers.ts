import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { L } from '../lib/i18n';
import { Atelier, type P3 } from './maquettes';
import { caisseCuriosity, caisseJeep } from './poses';
import { crateres, altitude, type Terrain } from './terrain';
import { VERRE } from './parure';
import type { Relief } from './terrains';

/** Les engins qu'on conduit, en pièces détachées, et les lieux à rejoindre. Une unité vaut un mètre. */
const [OR, BLANC, SOMBRE, ALU] = ['#d9a441', '#dfe2e6', '#2c2f36', '#b9bec6'];
const H = Math.PI / 2; const TOILE = '#e6e5e0';
const alea = (g: number) => { let s = g * 9973 + 17; return () => { s = (Math.imul(s, 48271) >>> 0) % 2147483647; return s / 2147483647; }; };
/** Eugene Cernan au volant : combinaison A7LB, bandes rouges du commandant, visière dorée, sac de survie et ses tuyaux. */
function pilote(a: Atelier) {
  const x = 0.36; const R = '#b8202c'; const V = (p: P3) => new T.Vector3(...p);
  /** Un membre : la toile gonflée se resserre aux articulations et fait des bourrelets. */
  const os = (p: P3, q: P3, r: number, bande = -1, fin = r * 0.9) => {
    const [u, w] = [V(p), V(q)]; const d = w.clone().sub(u); const L = d.length(); const pts = Array.from({ length: 15 }, (_, i) => { const t = i / 14; const k = r + (fin - r) * t; return new T.Vector2(k * (0.9 + 0.12 * Math.sin(Math.PI * t) + 0.022 * Math.sin(t * 24)), (t - 0.5) * L); }); const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())); const m = u.clone().add(w).multiplyScalar(0.5).toArray() as P3;
    a.add(new T.LatheGeometry(pts, 26), TOILE, m, [e.x, e.y, e.z], 0); a.add(new T.SphereGeometry(r * 0.95, 20, 14), TOILE, p, [0, 0, 0], 0).add(new T.SphereGeometry(fin * 0.95, 20, 14), TOILE, q, [0, 0, 0], 0);
    if (bande >= 0) { const k = r + (fin - r) * bande; a.cyl(k * 1.045, k * 1.045, 0.055, R, u.clone().lerp(w, bande).toArray() as P3, [e.x, e.y, e.z], 0, 26); }
  };
  // Buste, hanches, et le sac de survie avec son réservoir d'oxygène de secours.
  a.add(new T.CapsuleGeometry(0.232, 0.28, 10, 32), TOILE, [x, 1.2, -0.13], [-0.12, 0, 0], 0).add(new T.CapsuleGeometry(0.205, 0.12, 8, 28), TOILE, [x, 0.98, -0.1], [0.3, 0, H], 0);
  a.box([0.5, 0.64, 0.25], '#d6d5cf', [x, 1.29, -0.45], [-0.12, 0, 0], 0, 0.3).box([0.47, 0.2, 0.24], '#d6d5cf', [x, 1.735, -0.49], [-0.12, 0, 0], 0, 0.34).box([0.505, 0.012, 0.255], '#9b9b97', [x, 1.61, -0.482], [-0.12, 0, 0], 0).box([0.2, 0.3, 0.012], '#cbcac4', [x - 0.09, 1.28, -0.585], [-0.12, 0, 0], 0).box([0.12, 0.1, 0.014], ALU, [x + 0.14, 1.42, -0.605], [-0.12, 0, 0], 0.3);
  for (const s of [-1, 1]) a.box([0.045, 0.66, 0.012], '#b9b8b2', [x + s * 0.17, 1.29, -0.582], [-0.12, 0, 0], 0).bar([x + s * 0.17, 1.55, -0.3], [x + s * 0.13, 1.44, 0.1], 0.018, '#b9b8b2'); a.bar([x + 0.2, 1.82, -0.52], [x + 0.2, 2.1, -0.56], 0.004, SOMBRE);
  // Boîtier de commande sur la poitrine, connecteurs rouges et bleus, tuyaux d'eau et d'oxygène.
  a.box([0.25, 0.15, 0.13], '#d6d5cf', [x, 1.29, 0.14], [-0.12, 0, 0], 0, 0.25).box([0.17, 0.05, 0.02], SOMBRE, [x, 1.375, 0.13], [-0.5, 0, 0], 0.6); for (const [dx, y, c] of [[-0.13, 1.14, R], [-0.05, 1.12, '#2d57a8'], [0.05, 1.12, '#2d57a8'], [0.13, 1.14, R]] as const) { a.cyl(0.026, 0.026, 0.04, c, [x + dx, y, 0.115], [H, 0, 0], 0.4, 16); const s = Math.sign(dx); a.tuyau([[x + dx, y, 0.13], [x + dx + s * 0.09, y + 0.02, 0.14], [x + s * 0.27, y + 0.06, -0.04], [x + s * 0.25, y + 0.1, -0.34]], 0.017, '#b7b8b6'); }
  // Casque : coque blanche, visière dorée, pare-soleil relevé, bande rouge.
  a.add(new T.SphereGeometry(0.172, 36, 26), '#e9e9e6', [x, 1.68, -0.16], [0, 0, 0], 0.3).add(new T.SphereGeometry(0.163, 36, 24, Math.PI * 0.07, Math.PI * 0.86, 0.62, 1.38), '#f0bb45', [x, 1.678, -0.135], [0, 0, 0], 1).add(new T.TorusGeometry(0.158, 0.012, 10, 40, Math.PI), '#dfe2e6', [x, 1.735, -0.1], [-1.15, 0, 0], 0.3).box([0.055, 0.012, 0.3], R, [x, 1.852, -0.17], [0.05, 0, 0], 0).cyl(0.145, 0.165, 0.06, ALU, [x, 1.53, -0.15], [-0.08, 0, 0], 0.5, 36).cyl(0.15, 0.15, 0.022, R, [x, 1.495, -0.147], [-0.08, 0, 0], 0.2, 36); for (const s of [-1, 1]) a.cyl(0.04, 0.04, 0.02, ALU, [x + s * 0.168, 1.685, -0.15], [0, 0, H], 0.4, 20);
  for (const s of [-1, 1]) {
    const g: P3 = [x + (s > 0 ? 0.24 : -0.27), 1.05, 0.38];
    os([x + s * 0.12, 0.94, -0.02], [x + s * 0.13, 0.99, 0.5], 0.112, 0.45); os([x + s * 0.13, 0.99, 0.5], [x + s * 0.13, 0.62, 0.72], 0.098); a.box([0.14, 0.13, 0.2], TOILE, [x + s * 0.13, 0.6, 0.76], [0.1, 0, 0], 0, 0.4).box([0.15, 0.09, 0.35], '#6d7076', [x + s * 0.13, 0.55, 0.81], [0, 0, 0], 0, 0.35).box([0.156, 0.028, 0.36], '#4a4d53', [x + s * 0.13, 0.512, 0.81], [0, 0, 0], 0, 0.2); a.box([0.13, 0.12, 0.015], '#c9c8c2', [x + s * 0.13, 1.085, 0.25], [H - 0.08, 0, 0], 0);
    os([x + s * 0.25, 1.43, -0.13], [x + s * 0.32, 1.12, 0.06], 0.09, 0.42); os([x + s * 0.32, 1.12, 0.06], [g[0], 1.05, 0.33], 0.077, -1, 0.062); a.cyl(0.066, 0.066, 0.03, s > 0 ? '#2d57a8' : R, [g[0], 1.052, 0.325], [H, 0, 0], 0.4, 20).add(new T.SphereGeometry(0.058, 20, 14), '#5b5e64', g, [0, 0, 0], 0); for (let k = 0; k < 4; k++) a.tuyau([[g[0] - 0.036 + k * 0.024, 1.07, 0.41], [g[0] - 0.036 + k * 0.024, 1.065, 0.455], [g[0] - 0.034 + k * 0.022, 1.03, 0.462]], 0.0125, '#5b5e64', 0);
    a.box([0.012, 0.075, 0.115], s > 0 ? '#e8e6e2' : '#2a4a8c', [x + s * 0.335, 1.36, -0.09], [0, 0, s * 0.22], 0); if (s > 0) for (let k = 0; k < 4; k++) a.box([0.014, 0.009, 0.115], '#a3202e', [x + 0.337 + 0.004 * k, 1.334 + k * 0.018, -0.09], [0, 0, 0.22], 0);
  }
}
/** Deux projecteurs ajoutés à l'avant : les vrais engins n'en ont pas. */
export const PHARES: Record<string, P3[]> = { lune: [[-0.36, 0.56, 1.6], [0.36, 0.56, 1.6]], mars: [[-0.56, 0.78, 0.9], [0.56, 0.78, 0.9]] };
const phares = (a: Atelier, id: string) => { for (const [x, y, z] of PHARES[id]) a.cyl(0.062, 0.05, 0.1, '#3a3d44', [x, y, z - 0.05], [H, 0, 0], 0.4, 24).cyl(0.05, 0.05, 0.012, VERRE, [x, y, z + 0.003], [H, 0, 0], 1, 24).box([0.03, 0.07, 0.03], '#3a3d44', [x, y - 0.06, z - 0.06]); };
export interface Pieces { caisse: T.BufferGeometry; /** La personne au volant, quand l'engin en porte une. */ pilote?: T.BufferGeometry; roue: T.BufferGeometry; /** L'œil du conducteur. */ oeil: P3; large: number }
export function pieces(id: string): Pieces {
  const [c, r] = [new Atelier(), new Atelier()];
  if (id === 'mars') {
    caisseCuriosity(c, false); phares(c, id);
    // Les roues de Curiosity : jante fine, crampons, cinq lames souples en titane.
    r.cyl(0.25, 0.25, 0.4, '#8a8e95', [0, 0, 0], [0, 0, H], 0.4, 48).cyl(0.215, 0.215, 0.41, '#2b2d32', [0, 0, 0], [0, 0, H], 0.1, 40).cyl(0.07, 0.07, 0.43, ALU, [0, 0, 0], [0, 0, H], 0.6, 20);
    for (let i = 0; i < 24; i++) { const w = (i / 24) * Math.PI * 2; r.box([0.4, 0.016, 0.018], '#5f636a', [0, Math.cos(w) * 0.254, Math.sin(w) * 0.254], [w, 0, 0]); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const w = (i / 5) * Math.PI * 2; r.box([0.014, 0.17, 0.045], ALU, [s * 0.208, Math.cos(w) * 0.13, Math.sin(w) * 0.13], [w + 0.35, 0, 0], 0.5); }
    return { caisse: c.end(), roue: r.end(), oeil: [0.42, 2.08, 0.8], large: 0.4 };
  }
  caisseJeep(c, false); phares(c, id); const h = new Atelier(); pilote(h);
  // Maille d'acier zingué, chevrons de titane, moyeu.
  r.add(new T.TorusGeometry(0.325, 0.082, 12, 40), '#7b7f86', [0, 0, 0], [0, H, 0], 0.4).cyl(0.4, 0.4, 0.15, '#6f737a', [0, 0, 0], [0, 0, H], 0.35, 40).cyl(0.31, 0.31, 0.19, '#a9adb4', [0, 0, 0], [0, 0, H], 0.5, 32).cyl(0.13, 0.13, 0.23, '#c9ccd1', [0, 0, 0], [0, 0, H], 0.6, 20);
  for (let i = 0; i < 22; i++) { const w = (i / 22) * Math.PI * 2; for (const s of [-1, 1]) r.box([0.105, 0.012, 0.028], '#c3c6cb', [s * 0.047, Math.cos(w) * 0.407, Math.sin(w) * 0.407], [w, s * 0.5, 0], 0.5); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const w = (i / 6) * Math.PI * 2; r.box([0.012, 0.17, 0.035], '#5c6067', [s * 0.1, Math.cos(w) * 0.21, Math.sin(w) * 0.21], [w, 0, 0]); }
  return { caisse: c.end(), pilote: h.end(), roue: r.end(), oeil: [0.36, 1.72, 0.06], large: 0.23 };
}
/** Un rocher taillé par des plans, puis usé. */
export function roc(a: Atelier, r: number, at: P3, col: string, g: number, plat = 0.75, rot: P3 = [0, 0, 0], fin = r > 1 ? 26 : r > 0.4 ? 13 : 6) {
  const al = alea(g); const b = new T.IcosahedronGeometry(1, fin); const p = b.attributes.position as T.BufferAttribute; const v = new T.Vector3(); const plans = Array.from({ length: 19 }, () => ({ d: new T.Vector3(al() - 0.5, al() - 0.5, al() - 0.5).normalize(), h: 0.5 + al() * 0.4 }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let k = 1; for (const q of plans) { const c = v.dot(q.d); if (c > 0.05) k = Math.min(k, q.h / c); } k *= 1 + Math.sin(v.x * 5 + v.y * 3 + g) * 0.022 + Math.sin(v.z * 11 - v.x * 7) * 0.014 + Math.sin(v.y * 19 + v.z * 15) * 0.012 + Math.sin(v.x * 31 + g) * Math.sin(v.z * 27 + v.y * 9) * 0.006 + Math.sin(v.y * 47 + v.x * 21) * Math.sin(v.z * 53 - g) * 0.004; v.multiplyScalar(k * r); p.setXYZ(i, v.x, v.y * plat, v.z); }
  b.deleteAttribute('normal'); b.deleteAttribute('uv'); const u = mergeVertices(b, 1e-4 * r); u.computeVertexNormals(); u.setAttribute('uv', new T.BufferAttribute(new Float32Array(u.attributes.position.count * 2), 2)); a.add(u, col, at, rot, 0.05); (a.g[a.g.length - 1].attributes.aM.array as Float32Array).fill(6);
}
/** Une butte en strates : couches dures qui dépassent, couches tendres creusées, le tout fissuré. */
function falaise(a: Atelier, R: number, haut: number, g: number) {
  const al = alea(g); const N = 180; const couches: { y: number; e: number; sort: number; c: string }[] = []; for (let y = -0.5; y < haut; ) { const e = 0.09 + al() ** 2 * 0.42; couches.push({ y, e: Math.min(e, haut - y), sort: (al() - 0.45) * 0.34, c: ['#a87552', '#9a6847', '#b5835f', '#8c5d40', '#a06d4a'][Math.floor(al() * 5)] }); y += e; }
  const bord = (w: number, y: number) => { const k = Math.max(0, y) / haut; return (R * (1 + 0.24 * Math.sin(w * 2 + 0.6) + 0.13 * Math.sin(w * 3 + g) + 0.07 * Math.sin(w * 7 + 1.7)) * (1 - 0.3 * k - 0.16 * k ** 5)) - 0.22 * Math.max(0, Math.sin(w * 13 + Math.sin(y * 1.3) * 0.5)) ** 9 * (1 + k) + Math.sin(w * 29 + y * 3) * 0.025 + Math.sin(w * 53 - y * 7) * 0.014; };
  for (const { y, e, sort, c } of couches) {
    const p: number[] = []; const ix: number[] = []; const rangs = 5; for (let k = 0; k <= rangs; k++) for (let n = 0; n <= N; n++) { const w = (n / N) * Math.PI * 2; const t = k / rangs; const h = y + e * t + Math.sin(w * 2 + 1) * 0.12 + Math.sin(w * 5) * 0.03; const r = bord(w, y + e * t) + sort * Math.sin(Math.min(1, t * 1.15) * Math.PI) ** 0.5 * (0.7 + 0.3 * Math.sin(w * 9 + y * 11)); p.push(Math.cos(w) * r, h, Math.sin(w) * r); if (k < rangs && n < N) { const o = k * (N + 1) + n; ix.push(o, o + N + 1, o + 1, o + 1, o + N + 1, o + N + 2); } }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); b.setIndex(ix); b.computeVertexNormals(); a.add(b, c, [0, 0, 0], [0, 0, 0], 0.03);
  }
  const p = [0, haut + 0.25, 0]; const ix: number[] = []; for (let n = 0; n <= N; n++) { const w = (n / N) * Math.PI * 2; const r = bord(w, haut) * 1.02; p.push(Math.cos(w) * r, haut + Math.sin(w * 2 + 1) * 0.12 + Math.sin(w * 5) * 0.03, Math.sin(w) * r); if (n < N) ix.push(0, n + 2, n + 1); }
  const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); b.setIndex(ix); b.computeVertexNormals(); a.add(b, '#ab7a56', [0, 0, 0], [0, 0, 0], 0.03);
}
/** Les blocs qu'un impact a éparpillés dans un cratère et sur ses bords. */
export function eboulis(m: Relief, c: { x: number; z: number; r: number }, n: number) {
  const a = new Atelier(); const al = alea(Math.round(Math.abs(c.x) + Math.abs(c.z)) + 5); const y0 = altitude(m, c.x, c.z, 1); const blocs: { x: number; z: number; r: number; haut: number }[] = [];
  for (let i = 0; i < n; i++) { const w = al() * 6.283; const d = c.r * (0.15 + 1.35 * al() ** 0.7); const r = 0.55 + 3.4 * al() ** 3.2; const [x, z] = [Math.cos(w) * d, Math.sin(w) * d]; const plat = 0.6 + al() * 0.3; roc(a, r, [x, altitude(m, c.x + x, c.z + z, 1) - y0 + r * 0.22, z], ['#8f8b84', '#99958d', '#86827b'][i % 3], 200 + i, plat, [al() * 0.5, al() * 6, al() * 0.5], r > 2 ? 13 : r > 1 ? 9 : 6); blocs.push({ x: c.x + x, z: c.z + z, r: r * 0.8, haut: r * plat * 0.9 }); }
  return { geo: a.end(), y0, blocs };
}
const boue = (a: Atelier, n: number, R: number, r: number, cols: string[], g: number) => { const al = alea(g); for (let i = 0; i < n; i++) { const w = al() * 6.283; const d = Math.sqrt(al()) * R; roc(a, r * (0.35 + al() * 0.9), [Math.cos(w) * d, -r * 0.12, Math.sin(w) * d], cols[Math.floor(al() * cols.length)], g + i, 0.35, [0, al() * 6, 0]); } };
export interface Lieu { nom: string; dit: string; /** Distance à parcourir depuis l'étape d'avant, en mètres. */ loin: number; /** Au bord d'un vrai cratère du terrain, de ce rayon au moins. */ bord?: number; r: number; faire?: (a: Atelier) => void }
export const LIEUX: Record<string, Lieu[]> = {
  lune: [
    { nom: L('Station d’expériences', 'Experiment station'), loin: 190, r: 3, dit: L('Apollo 17 a laissé ici cinq instruments, alimentés par une pile au plutonium. Pour mesurer la chaleur qui monte de la Lune, il a fallu forer deux trous de deux mètres et demi à la main.', 'Apollo 17 left five instruments here, powered by a plutonium battery. To measure the heat rising from the Moon, two holes two and a half metres deep had to be drilled by hand.'), faire: (a) => {
      a.box([0.62, 0.5, 0.62], BLANC, [0, 0.27, 0]).box([0.66, 0.03, 0.66], ALU, [0, 0.54, 0], [0, 0, 0], 0.5).bar([0, 0.55, 0], [0, 1.25, 0], 0.012, ALU).cyl(0.05, 0.05, 0.42, OR, [0, 1.42, 0], [0.5, 0, 0], 0.6);
      a.cyl(0.13, 0.13, 0.44, SOMBRE, [2.4, 0.26, 0.6], [0, 0, 0], 0.2, 20); for (let i = 0; i < 8; i++) a.box([0.13, 0.42, 0.012], '#3a3d44', [2.4 + Math.cos(i * 0.785) * 0.18, 0.26, 0.6 + Math.sin(i * 0.785) * 0.18], [0, -i * 0.785, 0]);
      for (const [x, z] of [[-2.3, 1.2], [-1.1, -2.4], [1.6, -2.1]] as const) a.box([0.28, 0.24, 0.28], OR, [x, 0.14, z], [0, x, 0], 0.6).bar([0, 0.06, 0], [x, 0.04, z], 0.011, '#d8d4c4'); a.bar([0, 0.06, 0], [2.4, 0.05, 0.6], 0.011, '#d8d4c4').bar([-2.9, 0, -0.6], [-2.9, 0.75, -0.6], 0.02, ALU).bar([-2.9, 0.04, -0.6], [0, 0.05, 0], 0.009, '#d8d4c4');
    } },
    { nom: L('Cratère Camelot', 'Camelot crater'), loin: 330, bord: 34, r: 2.6, dit: L('Le vrai Camelot fait 650 mètres de large. Les blocs du bord viennent du sous-sol : l’impact les a remontés, ce qui évite aux géologues de creuser.', 'The real Camelot is 650 metres wide. The blocks on its rim come from below: the impact dug them up, saving geologists the trouble.'), faire: (a) => { roc(a, 1.5, [0, 0.55, 0], '#8d8a84', 11, 0.7); roc(a, 0.8, [2.1, 0.25, 0.7], '#98948d', 12, 0.7); roc(a, 0.6, [-1.7, 0.2, 1.3], '#85827c', 13, 0.8); roc(a, 0.45, [1.2, 0.12, -1.6], '#8f8b84', 14, 0.7); } },
    { nom: L('Cratère Shorty', 'Shorty crater'), loin: 260, bord: 7, r: 0, dit: L('« Il y a du sol orange ! » Le 12 décembre 1972, le géologue Harrison Schmitt tombe sur des billes de verre crachées par un volcan il y a plus de 3,5 milliards d’années.', '“There is orange soil!” On 12 December 1972, geologist Harrison Schmitt found glass beads thrown out by a volcano more than 3.5 billion years ago.'), faire: (a) => { boue(a, 46, 1.35, 0.34, ['#b9713a', '#c47b3f', '#a8622f', '#94765c'], 21); a.bar([1.1, 0, 0.4], [1.1, 0.62, 0.4], 0.012, ALU).bar([1.1, 0.42, 0.4], [1.38, 0, 0.55], 0.01, ALU).bar([1.1, 0.42, 0.4], [0.86, 0, 0.62], 0.01, ALU).bar([1.1, 0.42, 0.4], [1.12, 0, 0.08], 0.01, ALU).box([0.1, 0.16, 0.012], BLANC, [1.1, 0.24, 0.42]); } },
    { nom: L('Le rocher fendu', 'The split boulder'), loin: 340, r: 5.2, dit: L('Ce rocher a dévalé 500 mètres de montagne avant de se briser en cinq morceaux. Sa trace est encore visible depuis l’orbite : sans vent ni pluie, rien ne l’efface.', 'This boulder rolled 500 metres down a mountain before breaking into five pieces. Its trail is still visible from orbit: with no wind or rain, nothing wipes it away.'), faire: (a) => { roc(a, 3.4, [-1.9, 1.7, 0.2], '#8c8881', 31, 0.86, [0.1, 0.4, 0.12]); roc(a, 2.7, [2.4, 1.35, -0.5], '#948f87', 32, 0.9, [0, 1.2, -0.16]); roc(a, 1.7, [0.7, 0.7, 2.9], '#87837c', 33, 0.8); roc(a, 1.2, [-3.6, 0.45, 2.7], '#918d86', 34, 0.8); roc(a, 0.9, [3.9, 0.35, 2.3], '#8a867f', 35, 0.8); } },
    { nom: L('Retour au module', 'Back to the module'), loin: 0, r: 0, dit: L('Eugene Cernan a garé la jeep à 150 mètres du module, la caméra tournée vers lui, pour filmer le décollage. Elle y est toujours. Record de vitesse : 18 km/h.', 'Eugene Cernan parked the rover 150 metres from the module, its camera pointed back to film the liftoff. It is still there. Speed record: 18 km/h.') },
  ],
  mars: [
    { nom: 'Rocknest', loin: 90, r: 0, dit: L('Première pelletée de Curiosity, en octobre 2012. Chauffé dans le laboratoire du rover, ce sable a libéré de la vapeur : il contient environ 2 % d’eau.', 'Curiosity’s first scoop, in October 2012. Heated in the rover’s laboratory, this sand gave off steam: it holds about 2% water.'), faire: (a) => { boue(a, 14, 1.6, 0.42, ['#a06a48', '#94603f', '#ab7450'], 41); for (let i = 0; i < 4; i++) a.add(new T.SphereGeometry(0.1, 16, 8), '#5d3a28', [-0.45 + i * 0.28, 0.03, 0.9], [0, 0, 0], 0).box([0.12, 0.02, 0.18], '#4d2f20', [-0.45 + i * 0.28, 0.07, 0.95]); } },
    { nom: L('Baie de Yellowknife', 'Yellowknife Bay'), loin: 120, r: 0, dit: L('Le premier trou foré sur une autre planète, en février 2013 : 6,4 cm de profondeur. Sous la rouille, la roche est grise. C’est la boue d’un ancien lac d’eau douce, où des microbes auraient pu vivre.', 'The first hole ever drilled on another planet, in February 2013: 6.4 cm deep. Under the rust the rock is grey. It is mud from an ancient freshwater lake where microbes could have lived.'), faire: (a) => { const al = alea(51); for (let i = 0; i < 9; i++) roc(a, 0.75 + al() * 0.45, [(i % 3) * 1.25 - 1.25 + al() * 0.3, -0.02, Math.floor(i / 3) * 1.2 - 1.2 + al() * 0.3], ['#b08a6c', '#a88165', '#b99477'][i % 3], 52 + i, 0.16, [0, al() * 6, 0]); a.cyl(0.14, 0.17, 0.02, '#a3a5a4', [0.1, 0.15, 0.1], [0, 0, 0], 0, 28).cyl(0.035, 0.035, 0.03, '#17120f', [0.1, 0.155, 0.1], [0, 0, 0], 0, 20).cyl(0.09, 0.11, 0.018, '#a3a5a4', [0.62, 0.15, 0.25], [0, 0, 0], 0, 28).cyl(0.03, 0.03, 0.03, '#17120f', [0.62, 0.155, 0.25], [0, 0, 0], 0, 20); } },
    { nom: 'Mont Mercou', loin: 130, r: 4.6, dit: L('Une falaise de six mètres en strates, photographiée en mars 2021. Chaque couche est un dépôt : plus on monte, plus on remonte vers une Mars qui s’assèche.', 'A six-metre layered cliff, photographed in March 2021. Every layer is a deposit: the higher you go, the closer you get to a drying Mars.'), faire: (a) => { falaise(a, 4.1, 6, 61); roc(a, 0.9, [3.9, 0.3, 1.6], '#a87552', 90, 0.6); roc(a, 0.7, [-3.4, 0.2, 2.6], '#9a6847', 91, 0.6); } },
    { nom: L('Cristaux de soufre', 'Sulphur crystals'), loin: 110, r: 0, dit: L('Le 30 mai 2024, Curiosity roule sur une pierre et la casse. Dedans : des cristaux jaunes de soufre pur, qu’on n’avait jamais vus sur Mars. Personne n’explique encore ce qu’ils font là.', 'On 30 May 2024 Curiosity drove over a stone and cracked it open. Inside were yellow crystals of pure sulphur, never seen on Mars before. Nobody can yet explain what they are doing there.'), faire: (a) => { const al = alea(71); roc(a, 0.5, [-0.5, 0.1, 0.1], '#c9b39a', 72, 0.6); roc(a, 0.42, [0.45, 0.08, -0.1], '#c2aa90', 73, 0.6); for (let i = 0; i < 34; i++) { const w = al() * 6.28; const d = Math.sqrt(al()) * 0.55; a.add(new T.OctahedronGeometry(0.035 + al() * 0.075), ['#d8c04a', '#e3d06a', '#c7aa38'][i % 3], [Math.cos(w) * d, 0.04 + al() * 0.09, Math.sin(w) * d], [al() * 3, al() * 3, al() * 3], 0.8); } } },
  ],
};
export interface Etape extends Lieu { x: number; z: number; /** Où s'arrêter, et jusqu'à quelle distance ça compte. */ ax: number; az: number; pres: number }
/** Choisit les lieux sur le terrain : plats, accessibles, et au bord d'un vrai cratère quand il en faut un. */
export function itineraire(id: string, m: Relief, x0: number, z0: number, t: Terrain): Etape[] {
  const out: Etape[] = []; let [x, z] = [x0, z0]; let cap = Math.atan2(m.col[0], m.col[1]) + 0.5; const h = (a: number, b: number) => altitude(m, a, b, 1.5); const pente = (a: number, b: number, d: number) => Math.hypot(h(a + d, b) - h(a - d, b), h(a, b + d) - h(a, b - d)) / (2 * d);
  for (const l of LIEUX[id]) {
    if (!l.loin) { const p = { x: x0, z: z0 }; out.push({ ...l, ...p, ax: x0, az: z0, pres: 16 }); continue; }
    let best = -1e9; let [bx, bz] = [x, z]; const cands: [number, number, number][] = [];
    if (l.bord) for (const c of [...crateres(m, x, z, l.loin * 2.2), ...crateres(m, x, z, l.loin * 1.4, 83, 65)]) if (c.r > l.bord && c.r < l.bord * 5 && c.d > c.r + 60) { const w = Math.atan2(x - c.x, z - c.z); for (const e of [-0.7, -0.35, 0, 0.35, 0.7]) cands.push([c.x + Math.sin(w + e) * c.r * 1.22, c.z + Math.cos(w + e) * c.r * 1.22, 3]); }
    for (let i = 0; i < 60; i++) { const w = cap + (((i * 0.618) % 1) - 0.5) * 2.4; const d = l.loin * (0.8 + 0.4 * ((i * 0.37) % 1)); cands.push([x + Math.sin(w) * d, z + Math.cos(w) * d, 0]); }
    for (const [a, b, plus] of cands) { const d = Math.hypot(a - x, b - z); let raide = 0; for (let k = 1; k < 9; k++) raide = Math.max(raide, pente(x + ((a - x) * k) / 9, z + ((b - z) * k) / 9, 6)); const pres = Math.min(...out.map((e) => Math.hypot(e.x - a, e.z - b)), Math.hypot(a - x0, b - z0)); const note = plus - Math.abs(d - l.loin) / 90 - pente(a, b, Math.max(2, l.r)) * 9 - Math.max(0, raide - 0.2) * 12 - (pres < 70 ? 4 : 0); if (note > best) { best = note; [bx, bz] = [a, b]; } }
    const w = Math.atan2(x - bx, z - bz); const d = l.r + 5; out.push({ ...l, x: bx, z: bz, ax: bx + Math.sin(w) * d, az: bz + Math.cos(w) * d, pres: l.r + 9 }); cap = Math.atan2(bx - x, bz - z) + (out.length % 2 ? 1.25 : 0.9); [x, z] = [bx, bz];
    if (l.faire) { const a = new Atelier(); l.faire(a); t.objet(a.end(), bx, bz, w, Math.max(0.8, l.r * 0.7), l.r); }
  }
  return out;
}
