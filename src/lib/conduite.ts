/** La conduite d'un rover : masse, suspension, adhérence et puissance réelles. Tout est en mètres, secondes et kilos. */
export interface Fiche {
  /** Roues : x vers la gauche, z vers l'avant. */ roues: [number, number][]; rayon: number; masse: number; puissance: number;
  /** Frottement du sol, et part du poids perdue à écraser la poussière. */ mu: number; roule: number;
  /** Plus petit virage, en mètres. */ virage: number; /** Hauteur du centre de gravité. */ centre: number; /** Vitesse de pointe, si l'électronique la fixe. */ max?: number; /** Trop lent pour rebondir : l'engin épouse le sol. */ lent?: boolean; /** Raideur de la suspension, en battements par seconde. */ souple?: number;
}
export const FICHES: Record<string, Fiche> = {
  // Vraie jeep : 210 kg à vide, 490 kg de charge, quatre moteurs de 190 watts.
  lrv: { roues: [[0.92, 1.15], [-0.92, 1.15], [0.92, -1.15], [-0.92, -1.15]], rayon: 0.41, masse: 700, puissance: 760, mu: 0.6, roule: 0.115, virage: 3.1, centre: 0.75 },
  buggy: { roues: [[1.0, 1.32], [-1.0, 1.32], [1.04, -1.12], [-1.04, -1.12]], rayon: 0.43, masse: 480, puissance: 1250, mu: 0.58, roule: 0.09, virage: 2.5, centre: 0.6, souple: 1.35 },
  mule: { roues: [[1.16, 1.62], [-1.16, 1.62], [1.16, 0.02], [-1.16, 0.02], [1.16, -1.58], [-1.16, -1.58]], rayon: 0.52, masse: 1900, puissance: 3100, mu: 0.82, roule: 0.12, virage: 4.3, centre: 0.95, souple: 1.05 },
  intercepteur: { roues: [[1.04, 1.36], [-1.04, 1.36], [1.06, -1.24], [-1.06, -1.24]], rayon: 0.39, masse: 560, puissance: 2100, mu: 0.72, roule: 0.08, virage: 2.9, centre: 0.42, souple: 1.6 },
  chenille: { roues: [[0.95, 0.95], [-0.95, 0.95], [0.95, 0], [-0.95, 0], [0.95, -0.95], [-0.95, -0.95]], rayon: 0.2, masse: 1500, puissance: 1500, mu: 1.15, roule: 0.2, virage: 1.9, centre: 0.6, souple: 1.1 },
  // Le vrai roule à 4,2 cm/s : ici le temps passe soixante fois plus vite.
  curiosity: { roues: [[1.18, 1.08], [-1.18, 1.08], [1.18, 0.02], [-1.18, 0.02], [1.18, -1.05], [-1.18, -1.05]], rayon: 0.25, masse: 900, puissance: 0, mu: 0.7, roule: 0.1, virage: 1.4, centre: 0.8, max: 2.52, lent: true },
};
type Sol = (x: number, z: number) => number;
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export class Conduite {
  x = 0; z = 0; y = 0; cap = 0; /** Inclinaisons : nez vers le bas, et penché vers la droite. */ tangage = 0; roulis = 0;
  vx = 0; vz = 0; vy = 0; private wt = 0; private wr = 0; braque = 0; tours = 0; route = 0; appuis = 0; glisse = 0; /** Vitesse de choc de la dernière réception. */ choc = 0;
  /** Boost, de 0 à 1 : les moteurs donnent trois fois leur puissance. */ pousse = 0;
  roues: number[]; private avant: number[];
  constructor(public f: Fiche, readonly g: number, private sol: Sol) { this.roues = f.roues.map(() => 0); this.avant = [...this.roues]; }
  pose(x: number, z: number, cap: number) { Object.assign(this, { x, z, cap, vx: 0, vz: 0, vy: 0, wt: 0, wr: 0, tangage: 0, roulis: 0, braque: 0 }); this.colle(1); this.avant = [...this.roues]; }
  /** Change d'engin sur place : mêmes position et cap, nouvelles roues. */
  monte(f: Fiche) { const meme = f.roues === this.f.roues; this.f = f; if (!meme) { this.roues = f.roues.map(() => 0); this.pose(this.x, this.z, this.cap); } }
  /** Vitesse vers l'avant. */
  get vitesse() { return this.vx * Math.sin(this.cap) + this.vz * Math.cos(this.cap); }
  /** Pente sous les roues, en degrés. */
  get pente() { return (Math.acos(borne(Math.cos(this.tangage) * Math.cos(this.roulis), -1, 1)) * 180) / Math.PI; }
  place(i: number): [number, number] { const [a, b] = this.f.roues[i]; const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)]; return [this.x + a * c + b * s, this.z - a * s + b * c]; }
  private mesure() { this.f.roues.forEach((_, i) => { const [x, z] = this.place(i); this.roues[i] = this.sol(x, z); }); }
  /** Pose l'engin à plat sur ses roues. */
  private colle(k: number) {
    this.mesure(); const n = this.roues.length; const m = this.roues.reduce((a, b) => a + b, 0) / n; let [sx, sz, xx, zz] = [0, 0, 0, 0];
    const mz = this.f.roues.reduce((a, r) => a + r[1], 0) / n; this.f.roues.forEach(([a, b], i) => { sx += a * (this.roues[i] - m); sz += (b - mz) * (this.roues[i] - m); xx += a * a; zz += (b - mz) ** 2; });
    this.y += (m - this.y) * k; this.roulis += (Math.atan(sx / xx) - this.roulis) * k; this.tangage += (-Math.atan(sz / zz) - this.tangage) * k; this.appuis = n;
  }
  /** Avance d'un instant. `gaz` et `dir` vont de -1 à 1. */
  pas(dt: number, gaz: number, dir: number, frein: boolean) {
    const n = Math.max(1, Math.ceil(dt / 0.006)); this.choc = 0; for (let i = 0; i < n; i++) this.un(dt / n, gaz, dir, frein); this.route += Math.hypot(this.vx, this.vz) * dt;
  }
  private un(dt: number, gaz: number, dir: number, frein: boolean) {
    const { f, g } = this; const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)]; let v = this.vx * s + this.vz * c; let lat = this.vx * c - this.vz * s;
    const part = this.appuis / f.roues.length; const prise = f.mu * g * part; const montee = Math.sin(-this.tangage); const cote = Math.sin(this.roulis);
    this.braque += (dir / (1 + (v / 4.2) ** 2) - this.braque) * Math.min(1, dt * 5);
    if (f.lent) {
      const raide = Math.max(0, 1 - Math.max(0, montee * Math.sign(gaz || 1) - 0.18 * (f.mu / 0.7)) / (0.35 * (f.mu / 0.7))); v += (gaz * f.max! * (1 + 0.8 * this.pousse) * raide - v) * Math.min(1, dt * (frein ? 6 : 2.2)); lat = 0; const tour = gaz || Math.abs(v) > 0.2 ? v / (f.virage * 1.6) : 0.55; this.cap += tour * this.braque * dt;
    } else {
      let a = 0; const sens = Math.sign(v) || 0;
      if (frein || (gaz && sens && Math.sign(gaz) !== sens && Math.abs(v) > 0.3)) a = -sens * prise * 0.95; else if (gaz && !(gaz < 0 && v < -1.6)) a = gaz * Math.min(prise * 0.9, (f.puissance * 0.92 * (1 + 2 * this.pousse)) / f.masse / Math.max(0.4, Math.abs(v))) * (part > 0.2 ? 1 : 0); else if (!gaz) a = -sens * 0.22 * part;
      a -= sens * f.roule * g * part; const lourd = -g * montee * part; const v0 = v; v += (a + lourd) * dt;
      // À l'arrêt, le frottement retient l'engin tant que la pente n'est pas trop forte.
      if (!gaz && Math.sign(v) !== Math.sign(v0) && Math.abs(lourd) < prise) v = 0; if (!gaz && !v0 && Math.abs(lourd) < prise) v = 0;
      const reste = Math.sqrt(Math.max(0, prise ** 2 - Math.min(prise, Math.abs(a)) ** 2)); const tire = -g * cote * part * dt; const freine = reste * dt; lat += tire; this.glisse = Math.max(0, Math.abs(lat) - freine); lat = Math.abs(lat) <= freine ? 0 : lat - Math.sign(lat) * freine;
      this.cap += (v / f.virage) * this.braque * 0.62 * dt * part;
    }
    const [x0, z0] = [this.x, this.z]; this.vx = v * s + lat * c; this.vz = v * c - lat * s; this.x = x0 + this.vx * dt; this.z = z0 + this.vz * dt; this.tours += (v / f.rayon) * dt;
    if (f.lent) { this.colle(Math.min(1, dt * 12)); return; }
    // Suspension : un ressort et un amortisseur par roue ; le reste est de la gravité.
    this.mesure(); const w2 = (2 * Math.PI * (f.souple ?? 1.25)) ** 2; const k = (f.masse * w2) / f.roues.length; const am = 2 * 0.42 * Math.sqrt(w2) * (f.masse / f.roues.length); const repos = g / w2; let [F, Mt, Mr, app] = [0, 0, 0, 0];
    f.roues.forEach(([a, b], i) => { const h = this.y - b * Math.sin(this.tangage) + a * Math.sin(this.roulis); const vh = this.vy - b * this.wt + a * this.wr; const vs = (this.roues[i] - this.avant[i]) / dt; const e = this.roues[i] - h + repos; if (e <= 0) return; app++; const dur = Math.max(0, e - 0.16); const q = Math.max(0, k * e + k * 9 * dur - am * (vh - borne(vs, -6, 6)) * (dur ? 1.6 : 1)); if (vh - vs < -0.8) this.choc = Math.max(this.choc, vs - vh); F += q; Mt -= q * b; Mr += q * a; });
    this.avant = [...this.roues]; this.appuis = app; const [It, Ir] = [f.masse * 0.95, f.masse * 0.62]; this.vy += (F / f.masse - g) * dt; this.wt += (Mt / It) * dt; this.wr += (Mr / Ir) * dt; if (!app) { this.wt *= 1 - dt * 0.15; this.wr *= 1 - dt * 0.15; }
    this.y += this.vy * dt; this.tangage = borne(this.tangage + this.wt * dt, -1.5, 1.5); this.roulis = borne(this.roulis + this.wr * dt, -1.5, 1.5);
  }
  /** Repousse l'engin hors d'un obstacle rond. Rend la vitesse du choc. */
  bute(x: number, z: number, r: number) { const [dx, dz] = [this.x - x, this.z - z]; const d = Math.hypot(dx, dz) || 1; if (d >= r) return 0; const [nx, nz] = [dx / d, dz / d]; this.x = x + nx * r; this.z = z + nz * r; const vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= vn * nx * 1.15; this.vz -= vn * nz * 1.15; } return Math.max(0, -vn); }
}
