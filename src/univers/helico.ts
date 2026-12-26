import * as T from 'three';
import { Atelier, type P3 } from './maquettes';
import { forme } from './sondes';

/** Ingenuity en pièces détachées, à l'échelle : 1,21 mètre de rotor, 49 centimètres de haut, 1,8 kilo. */
export const HAUTEURS = [0.3214, 0.4219];
/** Le modèle publié par la NASA, en trois morceaux : le corps, le rotor du bas, celui du haut. Le nôtre tient la place en attendant. */
export const officielle = () => Promise.all(['he-corps', 'he-bas', 'he-haut'].map((f) => forme(`sol/${f}`)));
const [NOIR, OR, GRIS, ALU] = ['#1c1d21', '#c08a34', '#8b9098', '#b9bec6']; const H = Math.PI / 2;
export function corps() {
  const a = new Atelier();
  // Le coffre : l'électronique et la batterie, emballées dans une couverture dorée qui garde la chaleur la nuit.
  a.box([0.136, 0.163, 0.195], OR, [0, 0.215, 0], [0, 0, 0], 0.75, 0.12).box([0.144, 0.012, 0.203], GRIS, [0, 0.3, 0], [0, 0, 0], 0.4).box([0.144, 0.01, 0.203], NOIR, [0, 0.131, 0], [0, 0, 0], 0.2);
  for (const x of [-0.071, 0.071]) for (const z of [-0.1, 0.1]) a.bar([x, 0.13, z], [x, 0.3, z], 0.004, GRIS);
  // Caméra couleur à l'avant, caméra de navigation et altimètre laser dessous.
  a.box([0.05, 0.036, 0.03], NOIR, [0, 0.17, 0.108], [0.38, 0, 0], 0.3).cyl(0.012, 0.012, 0.014, '#08090c', [0, 0.166, 0.126], [H + 0.38, 0, 0], 1, 18).cyl(0.011, 0.011, 0.014, '#08090c', [0.03, 0.124, 0.03], [0, 0, 0], 1, 16).cyl(0.009, 0.009, 0.014, '#3a3d44', [-0.03, 0.124, 0.03], [0, 0, 0], 0.8, 16);
  // Le mât creux, les plateaux qui inclinent les pales, le panneau solaire et l'antenne.
  a.cyl(0.013, 0.015, 0.21, ALU, [0, 0.395, 0], [0, 0, 0], 0.5, 18); for (const y of HAUTEURS) { a.cyl(0.036, 0.036, 0.012, GRIS, [0, y - 0.03, 0], [0, 0, 0], 0.5, 28).cyl(0.03, 0.034, 0.018, NOIR, [0, y - 0.013, 0], [0, 0, 0], 0.3, 24); for (let k = 0; k < 3; k++) { const w = k * 2.094 + y; a.bar([Math.cos(w) * 0.032, y - 0.06, Math.sin(w) * 0.032], [Math.cos(w) * 0.032, y - 0.012, Math.sin(w) * 0.032], 0.0028, ALU); } }
  a.sol(0.165, 0.425, '#24305c', [0, 0.497, 0], [0, 0, 0], 6).bar([0, 0.5, -0.1], [0, 0.575, -0.1], 0.0022, NOIR);
  // Quatre pieds de carbone, courbés, avec un ressort en haut et un petit sabot en bas.
  for (const s of [-1, 1]) for (const z of [-1, 1]) { a.tuyau([[s * 0.055, 0.302, z * 0.075], [s * 0.12, 0.268, z * 0.14], [s * 0.19, 0.17, z * 0.21], [s * 0.232, 0.012, z * 0.25]], 0.0055, NOIR, 0.35).box([0.04, 0.02, 0.04], ALU, [s * 0.062, 0.304, z * 0.08], [0, 0.7, 0], 0.4).cyl(0.012, 0.017, 0.012, NOIR, [s * 0.233, 0.006, z * 0.251], [0, 0, 0], 0.2, 14); }
  // Sous le panneau : un bout de toile de l'avion des frères Wright. Il y est vraiment, grand comme un timbre.
  a.cyl(0.004, 0.004, 0.03, '#d6cfae', [0, 0.485, 0.05], [H, 0, 0], 0, 10);
  return a.end();
}
/** Un rotor : deux pales de carbone, larges au milieu, vrillées. `sens` : les deux rotors tournent à l'envers l'un de l'autre. */
export function rotor(sens: number) {
  const a = new Atelier(); const N = 18; const R = 0.605;
  for (const cote of [0, Math.PI]) {
    const p: number[] = []; const ix: number[] = [];
    for (let i = 0; i <= N; i++) { const u = i / N; const r = 0.035 + (R - 0.035) * u; const c = 0.022 + 0.088 * Math.sin(Math.PI * Math.min(1, u * 1.12 + 0.1)) ** 0.8 * (u > 0.96 ? 0.75 : 1); const w = sens * (0.34 - 0.24 * u); const [co, si] = [Math.cos(w), Math.sin(w)]; for (const [k, e] of [[-0.4, 0], [0, 0.045], [0.6, 0], [0, -0.02]] as const) p.push(r, k * c * si + e * c * co, k * c * co * -1 + e * c * si); }
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const [q, s, t, v] = [i * 4 + k, i * 4 + ((k + 1) % 4), i * 4 + 4 + k, i * 4 + 4 + ((k + 1) % 4)]; ix.push(q, t, s, s, t, v); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); const plat = g.toNonIndexed(); plat.computeVertexNormals(); a.add(plat, NOIR, [0, 0, 0], [0, cote, 0], 0.35);
    a.box([0.05, 0.014, 0.018], GRIS, [Math.cos(cote) * 0.03, 0, 0] as P3, [0, 0, 0], 0.4);
  }
  return a.cyl(0.018, 0.018, 0.022, GRIS, [0, 0, 0], [0, 0, 0], 0.5, 20).end();
}
