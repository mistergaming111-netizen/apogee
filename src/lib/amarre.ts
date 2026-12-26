/** L'amarrage : la capsule est repérée par rapport au port, en mètres ; z est la distance qui reste. Les angles sont en radians. */
export type Axe = 'x' | 'y' | 'z' | 'lacet' | 'tangage' | 'roulis';
export type Raison = '' | 'cote' | 'vite' | 'angle' | 'chocs' | 'perdu';
export const LARGE = 0.12, VMAX = 0.2, AMAX = (5 * Math.PI) / 180;
const POUSSE = 0.06; const TOURNE = 0.014; const W = 0.00113;
export class Amarre {
  x: number; y: number; z = 42; vx: number; vy: number; vz = -0.35; a = [0, 0, 0]; w = [0, 0, 0]; gaz = 60; chocs = 0; t = 0; fini = false; perdu: Raison = ''; mot: Raison = ''; tMot = -9; dv = 0;
  constructor(readonly complet: boolean, public auto = false, hasard = Math.random) { const r = (m: number, p: number) => (hasard() < 0.5 ? -1 : 1) * (m + hasard() * p); this.x = r(2.2, 2.4); this.y = r(1.4, 1.8); this.vx = r(0, 0.05); this.vy = r(0, 0.05); if (complet) { this.a = [r(0.07, 0.08), r(0.06, 0.07), r(0.12, 0.2)]; this.w = [r(0, 0.004), r(0, 0.004), r(0, 0.006)]; } }
  get cote() { return Math.hypot(this.x, this.y); }
  /** Vitesse d'approche conseillée : on ralentit à mesure qu'on approche. */
  get conseil() { return this.z > 20 ? 0.6 : this.z > 6 ? 0.3 : 0.12; }
  get vite() { return -this.vz > this.conseil * 1.35; }
  /** Le pilote automatique : le même qui amarre les vraies capsules, en plus simple. */
  private pilote(): Record<Axe, number> { const s = (e: number, v: number, k: number, d: number) => Math.max(-1, Math.min(1, -(e * k + v * d))); const pret = this.cote < 0.08 + this.z * 0.05; const vz = pret ? -this.conseil * 0.85 : this.z > 4 ? -0.05 : 0; return { x: s(this.x, this.vx, 0.35, 4.5), y: s(this.y, this.vy, 0.35, 4.5), z: Math.max(-1, Math.min(1, (vz - this.vz) * 12)), lacet: s(this.a[0], this.w[0], 14, 60), tangage: s(this.a[1], this.w[1], 14, 60), roulis: s(this.a[2], this.w[2], 14, 60) }; }
  pas(dt: number, c: Partial<Record<Axe, number>>) {
    if (this.fini || this.perdu) return; this.t += dt; const k = this.auto ? this.pilote() : c; const g = this.gaz > 0 ? 1 : 0; const [ax, ay, az] = [(k.x ?? 0) * g, (k.y ?? 0) * g, (k.z ?? 0) * g]; this.vx += ax * POUSSE * dt; this.vy += ay * POUSSE * dt; this.vz += az * POUSSE * dt; let use = Math.abs(ax) + Math.abs(ay) + Math.abs(az);
    if (this.complet) (['lacet', 'tangage', 'roulis'] as const).forEach((n, i) => { const u = (k[n] ?? 0) * g; this.w[i] += u * TOURNE * dt; use += Math.abs(u) * 0.4; this.a[i] += this.w[i] * dt; }); this.gaz = Math.max(0, this.gaz - use * dt * (this.auto ? 0.4 : 0.9));
    // Deux objets proches n'ont pas tout à fait la même orbite : ils se décalent doucement.
    this.vz += -2 * W * this.vy * dt; this.vy += (2 * W * this.vz + 3 * W * W * this.y) * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    if (this.z > 90 || this.cote > 34 || (!this.gaz && this.z > 0.4 && (this.vz >= 0 || this.cote > 6))) { this.perdu = 'perdu'; return; } if (this.z > 0) return;
    const v = -this.vz; const an = Math.max(...this.a.map(Math.abs)); const r: Raison = this.cote > LARGE ? 'cote' : v > VMAX || Math.hypot(this.vx, this.vy) > 0.1 ? 'vite' : an > AMAX ? 'angle' : ''; this.dv = v; if (!r) { this.fini = true; this.z = 0; return; }
    this.chocs++; this.mot = r; this.tMot = this.t; this.z = 0.02; this.vz = Math.max(0.16, v * 0.55); this.vx *= 0.6; this.vy *= 0.6; if (this.complet) { this.w[0] += (Math.random() - 0.5) * 0.02 * v * 5; this.w[1] += (Math.random() - 0.5) * 0.02 * v * 5; } if (this.chocs >= 3) this.perdu = 'chocs';
  }
}
