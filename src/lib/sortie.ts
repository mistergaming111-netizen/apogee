/** Une sortie dans l'espace : l'itinéraire le long des rampes, le vol libre au bout du filin, et le remplacement d'une pompe. Mètres et secondes, dans le repère de la Station. */
export type V = [number, number, number];
export type Tache = 'aller' | 'conduites' | 'cables' | 'boulons' | 'tirer' | 'ranger' | 'chercher' | 'boulons2' | 'tirer2' | 'porter' | 'pousser' | 'serrer' | 'cables2' | 'conduites2' | 'test' | 'rentrer' | 'fini';
export const SUITE: Tache[] = ['aller', 'conduites', 'cables', 'boulons', 'tirer', 'ranger', 'chercher', 'boulons2', 'tirer2', 'porter', 'pousser', 'serrer', 'cables2', 'conduites2', 'test', 'rentrer', 'fini'];
/** Combien de points à traiter, et combien de temps tenir chacun. */
export const POINTS: Partial<Record<Tache, [number, number]>> = { conduites: [4, 1.1], cables: [5, 0.35], boulons: [4, 1.3], boulons2: [4, 0.8], serrer: [4, 1.5], cables2: [5, 0.35], conduites2: [4, 1.1], test: [1, 0.4] };
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const len = (a: V) => Math.hypot(...a); const mix = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const NOEUDS: V[] = [[-8.3, -2.5, -7], [-8.7, -1.5, -5.4], [-7.8, 1.3, -4.9], [-5.3, 3.2, -4.3], [-4.6, 4.7, -3], [-4.5, 6.4, -2.7], [-4.6, 7.25, -1.1], [-5.2, 7.25, 1.5], [-7.1, 6.4, 3.2], [-9.6, 4.85, 3.6], [-12.6, 4.75, 3.6], [-15.5, 4.75, 3.6], [-18.4, 4.75, 3.6]];
/** L'itinéraire, adouci aux angles, avec la longueur parcourue à chaque point. */
export const ROUTE = (() => { const pts: V[] = []; const P = (i: number) => NOEUDS[Math.max(0, Math.min(NOEUDS.length - 1, i))]; for (let i = 0; i < NOEUDS.length - 1; i++) for (let j = 0; j < 12; j++) { const t = j / 12; const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; pts.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as V); } pts.push(P(99)); const l = [0]; for (let i = 1; i < pts.length; i++) l.push(l[i - 1] + len(sub(pts[i], pts[i - 1]))); return { pts, l, L: l[l.length - 1] }; })();
export function surRoute(s: number): V { const { pts, l } = ROUTE; let i = 1; while (i < l.length - 1 && l[i] < s) i++; return mix(pts[i - 1], pts[i], Math.max(0, Math.min(1, (s - l[i - 1]) / (l[i] - l[i - 1])))); }
const pres = (p: V) => { let [d, s] = [1e9, 0]; ROUTE.pts.forEach((q, i) => { const k = len(sub(p, q)); if (k < d) { d = k; s = ROUTE.l[i]; } }); return { d, s }; };
const lieu = (x: number) => { let s = 0; let d = 9; ROUTE.pts.forEach((p, i) => { if (p[2] > 3.4 && Math.abs(p[0] - x) < d) { d = Math.abs(p[0] - x); s = ROUTE.l[i]; } }); return s; };
export const OU = { sas: 0, depot: lieu(-9.6), pompe: lieu(-12.6), rechange: lieu(-18.4) };
/** Ce contre quoi on peut se cogner : des cylindres, et la poutre. */
const FUTS: [V, V, number][] = [[[0, 0, -10], [0, 0, 13], 2.2], [[0, 0, -36], [0, 0, -12], 2.1], [[-9.4, 0, -7.4], [9, 0, -7.4], 1.6], [[-9.5, 0, 8], [11.7, 0, 8], 2.2], [[6.4, 0, 8], [6.4, 6, 8], 2.1], [[0, -13, -25.6], [0, 5, -25.6], 1.9]];
/** Réserve du SAFER : à peu près trois mètres par seconde en tout. */
export const RESERVE = 3; export const FILIN = 24;
export class Sortie {
  s = 0; v = 0; p: V = surRoute(0); vl: V = [0, 0, 0]; libre = false; gaz = RESERVE; ancre: V = [0, 0, 0]; loin = 0; tache: Tache = 'aller'; fait: number[] = []; /** Point tenu, et progression. */ tient = -1; k = 0; t = 0; fautes = 0; chocs = 0;
  /** La pompe que l'on sort ou que l'on rentre : distance et vitesse. */ d = 0; vd = 0; /** Un mot sur le dernier geste. */ mot: '' | 'fort' | 'trop' | 'tot' | 'choc' | 'filin' = ''; tMot = -9;
  private dis(m: Sortie['mot']) { this.mot = m; this.tMot = this.t; }
  get but() { const t = this.tache; return t === 'aller' || t === 'porter' ? OU.pompe : t === 'ranger' ? OU.depot : t === 'chercher' ? OU.rechange : t === 'rentrer' ? OU.sas : -1; }
  get charge() { return this.tache === 'ranger' || this.tache === 'porter'; }
  suivante() { this.tache = SUITE[SUITE.indexOf(this.tache) + 1]; this.fait = []; this.tient = -1; this.k = 0; if (this.tache === 'tirer' || this.tache === 'tirer2') { this.d = 0; this.vd = 0; } if (this.tache === 'pousser') { this.d = 0.95; this.vd = 0; } }
  lache(dir: V) { if (this.libre || this.charge || POINTS[this.tache] || this.but < 0) return false; this.libre = true; this.ancre = [...this.p]; this.loin = 0; const n = len(dir) || 1; this.vl = [(dir[0] / n) * 0.35, (dir[1] / n) * 0.35, (dir[2] / n) * 0.35]; return true; }
  get attrape() { return this.libre && this.t > 0 && pres(this.p).d < 1.5 && len(this.vl) < 0.9; }
  reprend() { if (!this.attrape) return false; const { s } = pres(this.p); this.libre = false; this.s = s; this.v = 0; return true; }
  /** Accroche ou relâche un point ; au serrage, il faut lâcher la visseuse au bon moment. */
  prend(i: number) { if (!POINTS[this.tache] || this.fait.includes(i)) return; this.tient = i; this.k = 0; }
  pose() { const i = this.tient; if (i < 0) return; this.tient = -1; if (this.tache === 'serrer') { if (this.k >= 0.78 && this.k <= 1) this.valide(i); else if (this.k > 0.15) { this.fautes++; this.dis('tot'); } } this.k = 0; }
  private valide(i: number) { this.fait.push(i); this.tient = -1; this.k = 0; if (this.fait.length >= POINTS[this.tache]![0]) this.suivante(); }
  /** `mv` : le long de la rampe, de -1 à 1. `jet` : poussée du SAFER. `effort` : +1 tire vers soi, -1 repousse. */
  pas(dt: number, mv: number, jet: V, effort: number) {
    this.t += dt;
    if (this.libre) {
      const n = len(jet); if (n > 0.01 && this.gaz > 0) { const a = 0.16 * Math.min(1, n); const u = Math.min(this.gaz, a * dt); this.gaz -= u; for (let i = 0; i < 3; i++) this.vl[i] += (jet[i] / n) * u; }
      // Près de la Station, l'orbite elle-même dévie très lentement ce qui flotte.
      const w = 0.00113; this.vl[2] += -2 * w * this.vl[1] * dt; this.vl[1] += (2 * w * this.vl[2] + 3 * w * w * this.p[1]) * dt; for (let i = 0; i < 3; i++) this.p[i] += this.vl[i] * dt;
      const f = sub(this.p, this.ancre); const L = len(f); this.loin = Math.max(this.loin, L); if (L > FILIN) { const r = (this.vl[0] * f[0] + this.vl[1] * f[1] + this.vl[2] * f[2]) / L; if (r > -0.25) { for (let i = 0; i < 3; i++) this.vl[i] -= (f[i] / L) * (r + 0.3); this.dis('filin'); } }
      const cogne = (o: V, r: number) => { const e = sub(this.p, o); const q = len(e) || 1; if (q >= r) return; const n2: V = [e[0] / q, e[1] / q, e[2] / q]; const vn = this.vl[0] * n2[0] + this.vl[1] * n2[1] + this.vl[2] * n2[2]; for (let i = 0; i < 3; i++) { this.p[i] = o[i] + n2[i] * r; if (vn < 0) this.vl[i] -= n2[i] * vn * 1.3; } if (vn < -0.2) { this.chocs++; this.dis('choc'); } };
      for (const [a, b, r] of FUTS) { const ab = sub(b, a); const k = Math.max(0, Math.min(1, ((this.p[0] - a[0]) * ab[0] + (this.p[1] - a[1]) * ab[1] + (this.p[2] - a[2]) * ab[2]) / (len(ab) ** 2))); cogne(mix(a, b, k), r + 0.55); } cogne([Math.max(-52, Math.min(52, this.p[0])), Math.max(3.5, Math.min(5.7, this.p[1])), Math.max(-1.4, Math.min(1.4, this.p[2]))], 1.15);
      return;
    }
    const but = this.but; if (but >= 0) { const vm = this.charge ? 0.55 : 1.15; const c = mv * vm; this.v += (c - this.v) * (1 - Math.exp(-dt * (this.charge ? 0.9 : 3.5))); if (this.charge && Math.abs(but - this.s) < 0.5) this.v *= Math.exp(-dt * 2); this.s = Math.max(0, Math.min(ROUTE.L, this.s + this.v * dt)); if (this.s === 0 || this.s === ROUTE.L) this.v = 0; if (Math.abs(this.s - but) < 0.28 && Math.abs(this.v) < 0.75) { if (this.tache === 'rentrer') { if (this.s < 0.3) this.suivante(); } else this.suivante(); } }
    else { this.v = 0; const c = this.tache.startsWith('chercher') || ['boulons2', 'tirer2'].includes(this.tache) ? OU.rechange : OU.pompe; this.s += (c - this.s) * (1 - Math.exp(-dt * 2.5)); }
    this.p = surRoute(this.s);
    if (this.tient >= 0) { const [, dur] = POINTS[this.tache]!; this.k += dt / dur; if (this.tache === 'serrer') { if (this.k > 1.12) { this.fautes++; this.dis('trop'); this.tient = -1; this.k = 0; } } else if (this.k >= 1) this.valide(this.tient); }
    const sort = this.tache === 'tirer' || this.tache === 'tirer2'; if (sort || this.tache === 'pousser') {
      // Elle ne pèse rien, mais sa masse reste : ce qu'on lance, il faut le retenir.
      this.vd += effort * 0.13 * dt; this.d += this.vd * dt; if (sort) { if (this.d < 0) { this.d = 0; this.vd = Math.max(0, this.vd); } if (this.d >= 0.95) { if (this.vd > 0.22) { this.fautes++; this.dis('fort'); this.vd = -this.vd * 0.35; this.d = 0.94; } else { this.d = 0.95; this.vd = 0; this.suivante(); } } }
      else { if (this.d > 1) { this.d = 1; this.vd = Math.min(0, this.vd); } if (this.d <= 0) { if (this.vd < -0.16) { this.fautes++; this.dis('fort'); this.vd = -this.vd * 0.45; this.d = 0.01; } else { this.d = 0; this.vd = 0; this.suivante(); } } }
    }
  }
}
