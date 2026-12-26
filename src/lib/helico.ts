/**
 * Le vol d'Ingenuity. L'appareil se pilote comme le vrai : on donne une vitesse, son ordinateur incline les rotors pour l'atteindre.
 * L'air de Mars ne pèse presque rien : il porte à peine, et il ne freine pas. Pour s'arrêter, il faut se pencher dans l'autre sens.
 */
export const G = 3.71; export const PLAFOND = 24; export const VMAX = 10; export const AUTONOMIE = 170; /** Régime des rotors en vol, en tours par minute. */ export const REGIME = 2537;
/** Inclinaison la plus forte que l'ordinateur accepte. */
const PENCHE = 0.42; const RAYON = 0.6;
export type Etat = 'pose' | 'lance' | 'vol' | 'casse';
export interface Obstacle { x: number; z: number; r: number; haut: number }
export class Helico {
  x = 0; z = 0; y = 0; vx = 0; vy = 0; vz = 0; cap = 0; tangage = 0; roulis = 0; /** Part du régime, de 0 à 1. */ regime = 0; tour = 0; batterie = 1; etat: Etat = 'pose'; route = 0; dansVol = 0; vols = 0; total = 0; secours = false; cause = '';
  constructor(private sol: (x: number, z: number) => number, private autour: (x: number, z: number, r: number) => Obstacle[]) {}
  pose(x: number, z: number, cap: number) { Object.assign(this, { x, z, cap, y: this.sol(x, z), vx: 0, vy: 0, vz: 0, tangage: 0, roulis: 0, regime: 0, etat: 'pose', secours: false, cause: '' }); this.assise(); }
  /** Au sol, il épouse la pente. */
  private assise() { const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)]; const f = (a: number, b: number) => this.sol(this.x + c * a + s * b, this.z - s * a + c * b); this.tangage = -Math.atan2(f(0, 0.25) - f(0, -0.25), 0.5); this.roulis = Math.atan2(f(0.24, 0) - f(-0.24, 0), 0.48); return Math.hypot(this.tangage, this.roulis); }
  get haut() { return Math.max(0, this.y - this.sol(this.x, this.z)); }
  get vitesse() { return Math.hypot(this.vx, this.vz); }
  /** Un pas de calcul. Les commandes vont de -1 à 1. Rend la force du contact quand il vient de se poser. */
  pas(dt: number, av: number, vire: number, monte: number): number {
    const vise = this.etat === 'vol' || this.etat === 'lance' ? 1 : 0; this.regime += Math.max(-dt * 0.3, Math.min(dt * 0.4, vise - this.regime)); this.tour += this.regime * dt * ((REGIME / 60) * 6.2832);
    if (this.etat === 'casse') return 0;
    if (this.etat === 'pose') { if (monte > 0.1 && this.batterie > 0.05) { this.etat = 'lance'; this.dansVol = 0; this.route = 0; } return 0; }
    if (this.etat === 'lance') { if (monte < -0.1) this.etat = 'pose'; if (this.regime >= 0.999 && monte > 0.1) { this.etat = 'vol'; this.vols++; this.vy = 0.4; } return 0; }
    this.dansVol += dt; this.batterie = Math.max(0, this.batterie - dt / AUTONOMIE); if (this.batterie <= 0.04) this.secours = true; const h = this.haut;
    this.cap += vire * dt * 1.15; const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)];
    // Près du sol il ralentit de lui-même ; batterie vide, il descend tout seul.
    const but = this.secours ? 0 : av * VMAX * Math.min(1, 0.12 + h / 5); const ex = s * but - this.vx; const ez = c * but - this.vz; const amax = G * Math.tan(PENCHE); const k = Math.min(1.25, amax / Math.max(0.01, Math.hypot(ex, ez))); const [ax, az] = [ex * k, ez * k];
    const lent = Math.max(0.45, Math.min(3, h * 0.7)); const plafond = Math.max(0, Math.min(1, (PLAFOND - h) / 3)); const vv = this.secours ? -lent : monte > 0 ? monte * 3 * plafond : monte < 0 ? monte * lent : Math.max(0, 0.9 - h) * 1.2; const ay = Math.max(-1.6, Math.min(1.5, ((h > PLAFOND ? -1 : vv) - this.vy) * 2.2));
    // L'inclinaison suit avec un petit retard : c'est elle qui crée la poussée.
    const [av0, co] = [ax * s + az * c, ax * c - az * s]; const d = 1 - Math.exp(-dt * 4.5); this.tangage += (Math.atan2(av0, G) - this.tangage) * d; this.roulis += (-Math.atan2(co, G) - this.roulis) * d; const [a, b] = [Math.tan(this.tangage) * G, -Math.tan(this.roulis) * G];
    this.vx += (s * a + c * b) * dt; this.vz += (c * a - s * b) * dt; this.vy += ay * dt; const [px, pz] = [this.x, this.z]; this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt; const l = Math.hypot(this.x - px, this.z - pz); this.route += l; this.total += l;
    const g = this.sol(this.x, this.z);
    for (const o of this.autour(this.x, this.z, RAYON)) { const top = o.haut; const dd = Math.hypot(o.x - this.x, o.z - this.z); if (this.y - g < top - 0.3 && dd < o.r + RAYON * 0.85) return this.brise('rocher'); if (dd < o.r + 0.1 && this.y - g < top - 0.12 && top > 0.25) return this.brise('rocher'); }
    // Une pente raide face à lui : les pales touchent avant les pieds.
    if (this.sol(this.x + s * RAYON, this.z + c * RAYON) > this.y + 0.34) return this.brise('pente');
    if (this.y > g) return 0;
    this.y = g; const v = this.vitesse; const choc = Math.max(0.2, -this.vy); if (v > 1.8) return this.brise('vite'); const pente = this.assise(); if (pente > 0.5) return this.brise('pente'); this.vx = this.vy = this.vz = 0; this.etat = 'pose'; return choc;
  }
  private brise(cause: string) { this.cause = cause; this.etat = 'casse'; this.vx = this.vy = this.vz = 0; this.y = Math.max(this.sol(this.x, this.z), this.y - 0.4); this.roulis += 0.5; return 9; }
}
