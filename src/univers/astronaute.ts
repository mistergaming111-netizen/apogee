import * as T from 'three';
import { Atelier, type P3 } from './maquettes';
import type { Terrain } from './terrain';

/** La personne en scaphandre que l'on dirige à pied, en neuf pièces articulées. Une unité vaut un mètre, les pieds à zéro, le visage vers +z. */
const [TOILE, SAC, SOMBRE, ALU, R, B, GANT] = ['#e6e5e0', '#d6d5cf', '#2c2f36', '#b9bec6', '#b8202c', '#2d57a8', '#5b5e64'];
const H = Math.PI / 2; const [HANCHE, GENOU, EPAULE, COUDE] = [0.96, 0.44, 0.47, 0.29];
/** Un membre qui descend de l'articulation : la toile gonflée fait des bourrelets et se resserre au bout. */
function membre(a: Atelier, long: number, r: number, fin: number, plis: number, bande = -1) {
  const pts = Array.from({ length: 27 }, (_, i) => { const t = i / 26; const k = r + (fin - r) * t; return new T.Vector2(k * (0.93 + 0.1 * Math.sin(Math.PI * t) + 0.024 * Math.sin(t * plis * 6.283)), -t * long); }).reverse();
  a.add(new T.LatheGeometry(pts, 28), TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(r * 0.95, 22, 16), TOILE, [0, 0, 0], [0, 0, 0], 0).add(new T.SphereGeometry(fin * 0.97, 20, 14), TOILE, [0, -long, 0], [0, 0, 0], 0);
  if (bande >= 0) { const k = r + (fin - r) * bande; a.cyl(k * 1.06, k * 1.05, 0.055, R, [0, -long * bande, 0], [0, 0, 0], 0, 28); }
}
function tronc() {
  const a = new Atelier(); const t: P3 = [0.02, 0, 0];
  a.add(new T.CapsuleGeometry(0.225, 0.3, 12, 36), TOILE, [0, 0.3, 0], t, 0).add(new T.CapsuleGeometry(0.192, 0.13, 10, 32), TOILE, [0, 0.03, 0], [0, 0, H], 0);
  a.add(new T.TorusGeometry(0.214, 0.018, 12, 44), ALU, [0, 0.12, 0], [H, 0, 0], 0.5);
  // Le sac de survie : oxygène, eau, radio, et la réserve de secours au-dessus.
  a.box([0.48, 0.66, 0.21], SAC, [0, 0.33, -0.31], t, 0, 0.3).box([0.46, 0.17, 0.2], SAC, [0, 0.76, -0.31], t, 0, 0.34).box([0.485, 0.012, 0.214], '#9b9b97', [0, 0.665, -0.315], t, 0).box([0.2, 0.3, 0.012], '#cbcac4', [-0.09, 0.32, -0.421], t, 0).box([0.12, 0.1, 0.014], ALU, [0.14, 0.46, -0.421], t, 0.3).box([0.12, 0.06, 0.012], R, [0.14, 0.27, -0.421], t, 0);
  for (const s of [-1, 1]) a.box([0.045, 0.66, 0.012], '#b9b8b2', [s * 0.2, 0.33, -0.419], t, 0).tuyau([[s * 0.17, 0.62, -0.2], [s * 0.16, 0.66, 0.02], [s * 0.14, 0.5, 0.2], [s * 0.13, 0.3, 0.225]], 0.02, '#b9b8b2', 0); a.bar([0.19, 0.86, -0.34], [0.19, 1.16, -0.36], 0.004, SOMBRE);
  // Boîtier de commande sur la poitrine, raccords et tuyaux.
  a.box([0.25, 0.15, 0.12], SAC, [0, 0.36, 0.26], t, 0, 0.25).box([0.17, 0.05, 0.02], SOMBRE, [0, 0.44, 0.25], [-0.5, 0, 0], 0.6); for (const [dx, y, c] of [[-0.13, 0.21, R], [-0.05, 0.19, B], [0.05, 0.19, B], [0.13, 0.21, R]] as const) { const s = Math.sign(dx); a.cyl(0.026, 0.026, 0.04, c, [dx, y, 0.222], [H, 0, 0], 0.4, 18).tuyau([[dx, y, 0.235], [dx + s * 0.08, y + 0.02, 0.24], [s * 0.255, y + 0.06, 0.06], [s * 0.24, y + 0.1, -0.2]], 0.017, '#b7b8b6'); }
  // Casque : coque blanche, visière dorée, bande rouge.
  a.add(new T.SphereGeometry(0.172, 40, 28), '#e9e9e6', [0, 0.735, 0.0], [0, 0, 0], 0.3).add(new T.SphereGeometry(0.163, 40, 26, Math.PI * 0.07, Math.PI * 0.86, 0.62, 1.38), '#f0bb45', [0, 0.733, 0.026], [0, 0, 0], 1).add(new T.TorusGeometry(0.158, 0.012, 10, 44, Math.PI), '#dfe2e6', [0, 0.79, 0.06], [-1.15, 0, 0], 0.3).box([0.055, 0.012, 0.3], R, [0, 0.907, -0.01], [0.05, 0, 0], 0).cyl(0.145, 0.168, 0.06, ALU, [0, 0.585, 0], [0, 0, 0], 0.5, 40).cyl(0.152, 0.152, 0.022, R, [0, 0.55, 0], [0, 0, 0], 0.2, 40); for (const s of [-1, 1]) a.cyl(0.04, 0.04, 0.02, ALU, [s * 0.168, 0.74, 0.01], [0, 0, H], 0.4, 22);
  return a.end();
}
function piece(f: (a: Atelier) => void) { const a = new Atelier(); f(a); return a.end(); }
const cuisse = () => piece((a) => { membre(a, GENOU, 0.112, 0.094, 4, 0.42); a.box([0.12, 0.13, 0.02], '#c9c8c2', [0, -0.2, 0.1], [0.03, 0, 0], 0); });
const tibia = () => piece((a) => { membre(a, 0.38, 0.096, 0.078, 4); a.cyl(0.0835, 0.0815, 0.115, TOILE, [0, -0.385, 0.004], [0, 0, 0], 0, 32).cyl(0.0855, 0.0855, 0.014, '#9b9b97', [0, -0.335, 0.004], [0, 0, 0], 0, 32).box([0.166, 0.09, 0.33], '#6d7076', [0, -0.445, 0.055], [0, 0, 0], 0, 0.38).box([0.156, 0.03, 0.34], '#4a4d53', [0, -0.49, 0.055], [0, 0, 0], 0, 0.2); for (let k = 0; k < 5; k++) a.box([0.158, 0.012, 0.022], '#3a3d42', [0, -0.507, -0.07 + k * 0.062], [0, 0, 0], 0); });
const bras = (s: number) => piece((a) => { membre(a, COUDE, 0.09, 0.076, 3, 0.45); a.box([0.012, 0.075, 0.1], s > 0 ? '#e8e6e2' : '#2a4a8c', [s * 0.087, -0.09, 0], [0, 0, 0], 0); });
const avant = (s: number) => piece((a) => { membre(a, 0.24, 0.076, 0.062, 3); a.cyl(0.067, 0.067, 0.03, s > 0 ? B : R, [0, -0.235, 0], [0, 0, 0], 0.4, 24).box([0.07, 0.1, 0.095], GANT, [0, -0.295, 0.005], [0, 0, 0], 0, 0.42); for (let k = 0; k < 4; k++) a.tuyau([[0, -0.33, -0.034 + k * 0.024], [-s * 0.01, -0.372, -0.034 + k * 0.024], [-s * 0.035, -0.395, -0.03 + k * 0.022]], 0.0135, GANT, 0); a.tuyau([[-s * 0.02, -0.28, 0.045], [-s * 0.045, -0.32, 0.065], [-s * 0.05, -0.355, 0.06]], 0.0145, GANT, 0); });
export interface Pose { x: number; y: number; z: number; /** Vers où regarde le corps, 0 vers +z. */ cap: number; /** Où en est le pas, en radians. */ pas: number; /** Vitesse au sol, en m/s. */ v: number; /** De 0 (au sol) à 1 (en l'air). */ air: number; vu: boolean }
export class Astronaute {
  private m: T.Matrix4[]; private q = new T.Quaternion(); private e = new T.Euler(); private un = new T.Vector3(1, 1, 1); private v = new T.Vector3(); private vus = true;
  constructor(private s: Terrain) { const g = [tronc(), cuisse(), cuisse(), tibia(), tibia(), bras(-1), bras(1), avant(-1), avant(1)]; this.m = g.map((x, i) => s.piece(x, true, true, i === 0)); for (const i of [3, 4]) s.contact(this.m[i], [0, -0.5, 0.05], 0.3, 0.06, s.couvert ? 0.8 : 0.5); if (s.couvert) s.contact(this.m[0], [0, 0, 0], 0.75, 1.05, 0.5); }
  /** Retire la personne et son ombre : elle est montée à bord. */
  retire(oui: boolean) { this.m.forEach((m) => this.s.retire(m, oui)); this.vus = true; }
  private mets(i: number, p: T.Matrix4 | null, at: P3, rx: number, ry = 0, rz = 0) { this.m[i].compose(this.v.set(...at), this.q.setFromEuler(this.e.set(rx, ry, rz, 'YXZ')), this.un); if (p) this.m[i].premultiply(p); return this.m[i]; }
  place(p: Pose) {
    if (p.vu !== this.vus) { this.vus = p.vu; this.m.forEach((m) => this.s.montre(m, p.vu)); }
    const k = Math.min(1, p.v / 5) * (1 - p.air); const court = Math.min(1, Math.max(0, p.v - 5) / 10) * (1 - p.air); const A = 0.52 * k + 0.32 * court; const { air } = p; const s = Math.sin(p.pas); const c = Math.cos(p.pas);
    // Le bassin descend quand les jambes s'écartent, et le buste se penche dans l'effort.
    const bas = HANCHE - (1 - Math.cos(A * Math.abs(s))) * 0.8 - 0.012 + court * 0.09 * Math.abs(c) - air * 0.02;
    const t = this.mets(0, null, [p.x, p.y + bas, p.z], 0.05 + 0.07 * k + 0.17 * court + air * 0.1, p.cap + s * 0.06 * k, c * 0.025 * k);
    for (const [n, d] of [[0, -1], [1, 1]] as const) {
      const f = d * s; const lever = Math.max(0, -d * c); const cu = this.mets(1 + n, t, [d * 0.115, -0.02, 0], -f * A - 0.05 * k - 0.16 * court - air * (0.42 + d * 0.16), 0, d * 0.035); this.mets(3 + n, cu, [0, -GENOU, 0], 0.06 + lever * (0.75 * k + 0.75 * court) + Math.max(0, -f) * 0.25 * k + air * (0.75 + d * 0.2));
      const b = this.mets(5 + n, t, [d * 0.265, EPAULE, 0], f * A * 0.85 - 0.12 - air * 0.45, 0, d * (0.2 + 0.05 * k + air * 0.5)); this.mets(7 + n, b, [0, -COUDE, 0], -0.32 - 0.25 * k - 0.6 * court - Math.max(0, -f) * 0.3 * k - air * 0.35, 0, -d * 0.1);
    }
  }
}
