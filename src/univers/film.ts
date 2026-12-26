import type { Terrain } from './terrain';
import { altitude } from './terrain';

/** Revoir sa sortie : la bobine garde le trajet, le film le rejoue avec une caméra qui choisit ses plans. */
const PAS = 0.1; const MAX = 6000;
/** Le trajet, dix fois par seconde. Les arrêts ne sont pas gardés. Les trois premières valeurs d'une ligne sont x, y (au sol) et z. `angles` : colonnes à interpoler par le plus court chemin. */
export class Bobine {
  private l: number[][] = []; private acc = 0; private debut = 0; route = 0;
  constructor(private angles: number[]) {}
  /** Tout le trajet gardé, du plus ancien au plus récent. */
  get chemin() { return this.l; }
  /** Secondes de mouvement enregistrées depuis l'arrivée. */
  get fin() { return this.debut + Math.max(0, this.l.length - 1) * PAS; }
  get tete() { return this.debut; }
  get instant() { return this.fin + this.acc; }
  /** Oublie le trajet : on vient de sauter ailleurs. */
  vide() { this.debut = this.fin; this.l = []; this.route = 0; }
  note(dt: number, s: number[]) {
    this.acc += dt; if (this.l.length && this.acc < PAS) return; this.acc = Math.min(PAS, Math.max(0, this.acc - PAS)); const a = this.l[this.l.length - 1]; if (a) this.route += Math.hypot(s[0] - a[0], s[2] - a[2]);
    this.l.push(s); if (this.l.length > MAX) { this.l.splice(0, 600); this.debut += 600 * PAS; }
  }
  lire(t: number): number[] {
    const q = Math.max(0, Math.min(this.l.length - 1, (t - this.debut) / PAS)); const i = Math.floor(q); const [a, b] = [this.l[i], this.l[Math.min(i + 1, this.l.length - 1)]]; const k = q - i;
    return a.map((x, c) => { let d = b[c] - x; if (this.angles.includes(c)) d = Math.atan2(Math.sin(d), Math.cos(d)); return x + d * k; });
  }
  /** Position adoucie : la caméra ne tremble pas à chaque caillou. */
  doux(t: number, r = 0.6): [number, number, number] { const p: [number, number, number] = [0, 0, 0]; for (let i = -3; i <= 3; i++) { const s = this.lire(t + (i / 3) * r); for (let c = 0; c < 3; c++) p[c] += s[c] / 7; } return p; }
}
type Genre = 'bord' | 'suit' | 'grue' | 'loin' | 'ras';
interface Plan { t0: number; t1: number; genre: Genre; cote: number; leve: number; dir: [number, number] }
const ORDRE: Genre[] = ['bord', 'suit', 'loin', 'grue', 'ras'];
const CHAMP: Record<Genre, number> = { bord: 52, suit: 50, grue: 58, loin: 30, ras: 60 };
const doux1 = (x: number) => x * x * (3 - 2 * x);
export class Film {
  /** Temps écoulé dans le film, en secondes. */
  p = 0; pause = false; neuf = true; readonly duree: number; private plans: Plan[] = []; private long = 0;
  /** `taille` : 1 pour une personne, environ 2 pour un rover. */
  constructor(private b: Bobine, private e: Terrain, private taille: number) {
    // Une sortie courte se revoit en entier. Une longue devient neuf extraits, là où il se passe le plus de choses.
    const [d, f] = [b.tete, b.fin]; const tout = f - d; const plan = 5.4; const n = Math.max(1, Math.round(Math.min(tout, 48) / plan));
    for (let i = 0; i < n; i++) {
      let t0 = d + (tout * i) / n; let t1 = d + (tout * (i + 1)) / n;
      if (tout > 48) { const large = tout / n - plan; let [mieux, note] = [0, -1]; for (let k = 0; k <= 8; k++) { const a = t0 + (large * k) / 8; let s = 0; for (let q = 0; q < 6; q++) { const [u, v] = [b.lire(a + (q * plan) / 6), b.lire(a + ((q + 1) * plan) / 6)]; s += Math.hypot(v[0] - u[0], v[2] - u[2]) + Math.abs(v[1] - u[1]) * 3; } if (s > note) [mieux, note] = [a, s]; } t0 = mieux; t1 = mieux + plan; }
      this.plans.push(this.cadre(t0, t1, i, n));
    }
    this.duree = this.plans.reduce((s, q) => s + q.t1 - q.t0, 0);
  }
  private cadre(t0: number, t1: number, i: number, n: number): Plan {
    const [a, c] = [this.b.lire(t0), this.b.lire(t1)]; const [dx, dz] = [c[0] - a[0], c[2] - a[2]]; const k = Math.hypot(dx, dz); const cap = a[3]; const dir: [number, number] = k > 0.8 ? [dx / k, dz / k] : [Math.sin(cap), Math.cos(cap)];
    // Le dernier plan s'élève et montre le paysage. Une scène que le relief cache change de côté, puis de genre.
    const voulu: Genre = i === n - 1 && n > 1 ? 'grue' : ORDRE[i % ORDRE.length]; const cote = i % 2 ? -1 : 1; let mieux: Plan | null = null;
    for (const [genre, s] of [[voulu, cote], [voulu, -cote], ['suit', cote], ['grue', -cote]] as [Genre, number][]) { const q: Plan = { t0, t1, genre, cote: s, leve: 0, dir }; q.leve = this.degage(q); if (!mieux || q.leve < mieux.leve) mieux = q; if (q.leve < 1.2) return q; }
    return mieux!;
  }
  /** De combien il faut monter la caméra pour que rien ne la cache ni ne la touche, sur tout le plan. */
  private degage(q: Plan) {
    const m = this.e.m; let leve = 0;
    for (let i = 0; i <= 6; i++) {
      const [x, y, z] = this.pose(q, i / 6); const [sx, sy, sz] = this.b.doux(q.t0 + ((q.t1 - q.t0) * i) / 6); const v = sy + this.taille; if (this.e.plein(x, z)) leve = Math.max(leve, 5); for (const r of this.e.rochers(x, z, 0.5)) leve = Math.max(leve, r.haut + altitude(m, r.x, r.z) + 0.3 - y);
      for (let k = 0; k < 7; k++) { const u = k / 8; const h = altitude(m, x + (sx - x) * u, z + (sz - z) * u, 0.5) + 0.3; leve = Math.max(leve, (h - (y + (v - y) * u)) / (1 - u)); }
    }
    return Math.min(14, leve);
  }
  private pose(q: Plan, u: number): [number, number, number] {
    const E = this.taille; const { dir: [dx, dz], cote } = q; const [px, pz] = [dz * cote, -dx * cote]; const t = q.t0 + (q.t1 - q.t0) * u; const la = (p: number[], av: number, co: number, h: number): [number, number, number] => { const [x, z] = [p[0] + (dx * av + px * co) * E, p[2] + (dz * av + pz * co) * E]; return [x, Math.max(altitude(this.e.m, x, z, 1), p[1] - 1.5 * E) + h * E, z]; };
    if (q.genre === 'bord') return la(this.b.doux((q.t0 + q.t1) / 2), 1.4, 5.1, 0.85); if (q.genre === 'loin') return la(this.b.doux(q.t1), 8, 2, 1.05); const p = this.b.doux(t);
    if (q.genre === 'suit') return la(p, 1.6 - 2.8 * doux1(u), 4.3, 0.85); if (q.genre === 'ras') return la(p, 3.4, 2.3, 0.42); return la(p, -(3.6 + 6.5 * doux1(u)), 1.9, 1.2 + 3.1 * doux1(u));
  }
  private ou(): [Plan, number] { let s = this.p; for (const q of this.plans) { const d = q.t1 - q.t0; if (s < d || q === this.plans[this.plans.length - 1]) return [q, Math.min(1, s / Math.max(d, 1e-6))]; s -= d; } return [this.plans[0], 0]; }
  /** Instant du trajet montré en ce moment. */
  get instant() { const [q, u] = this.ou(); return q.t0 + (q.t1 - q.t0) * u; }
  get fini() { return this.p >= this.duree; }
  avance(dt: number) { if (this.pause || this.fini) return false; this.p = Math.min(this.duree, this.p + dt); this.neuf = true; return true; }
  va(k: number) { this.p = this.duree * Math.max(0, Math.min(1, k)); this.neuf = true; }
  sujet() { return this.b.lire(this.instant); }
  /** Place la caméra du film. À l'arrêt sur image, on ne la touche plus : on peut recadrer à la main. */
  filme(aspect: number) {
    if (!this.neuf) return; this.neuf = false; const [q, u] = this.ou(); const e = this.e; const [x, y0, z] = this.pose(q, u); const g = altitude(e.m, x, z); const y = Math.max(y0 + q.leve, g + 0.3); const [sx, sy, sz] = this.b.doux(this.instant, 0.35); const [dx, dz] = [sx - x, sz - z]; const vise = sy + this.taille * (q.genre === 'grue' ? 1.45 : 0.95); this.long = Math.hypot(dx, dz);
    e.x = x; e.z = z; e.sol = g; e.haut = y - g; e.yaw = Math.atan2(-dx, -dz); e.pitch = Math.atan2(vise - y, Math.max(0.5, this.long)); e.penche = 0; e.fov = CHAMP[q.genre] * (aspect < 1 ? 1.15 : 1);
  }
}
