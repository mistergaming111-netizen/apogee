import { type Terrain } from './terrain';

/** Ce qui rend les mouvements continus : toutes les formules sont exactes en fonction du temps, donc le ressenti est le même à 30, 60 ou 144 images par seconde. */
type P3 = [number, number, number];
export const part = (dt: number, l: number) => 1 - Math.exp(-dt * l);
/** Poursuite d'un but qui avance de `avant` à `but` pendant l'image : l'écart ne dépend pas de la durée de l'image. */
export const poursuit = (c: number, avant: number, but: number, l: number, dt: number) => { if (dt < 1e-5) return c; const lag = (but - avant) / dt / l; return but - lag + (c - avant + lag) * Math.exp(-dt * l); };
/** Ressort sans rebond : part doucement et arrive doucement. `w` règle sa vivacité. Rend la position et la vitesse. */
export const ressort = (x: number, v: number, but: number, w: number, dt: number): [number, number] => { const e = Math.exp(-w * dt); const d = x - but; const t = (v + w * d) * dt; return [but + (d + t) * e, (v - w * t) * e]; };
/** Le long d'un obstacle, on garde la vitesse réellement faite : le mur mange ce qui pousse contre lui, pas ce qui glisse. */
export function longe(vx: number, vz: number, fx: number, fz: number, dt: number): [number, number] { if (dt < 1e-5 || Math.hypot(fx, fz) >= Math.hypot(vx, vz) * 0.98) return [vx, vz]; const k = part(dt, 60); return [vx + (fx - vx) * k, vz + (fz - vz) * k]; }

/** Ce qui retient la caméra entre la personne et sa place idéale. Elle se rapproche avant de toucher, repart lentement, et passe au-dessus des bosses. */
export class Suivi {
  /** Distance à laquelle elle se trouve vraiment. */ k = 0; private manque = 0; private leve = 0; private neuf = true; private a: P3 = [0, 0, 0]; private vu: P3 = [0, 0, 0]; private casque = true;
  recadre() { this.neuf = true; }
  /** Un point suivi qui traîne un peu, surtout en hauteur : les cailloux ne secouent plus l'image. */
  ancre(x: number, y: number, z: number, dt: number, plan = 14, haut = 6): P3 {
    const { a, vu } = this; const p: P3 = [x, y, z]; if (this.neuf || Math.hypot(x - vu[0], z - vu[2]) > 3) { this.neuf = true; this.a = [...p]; } else p.forEach((t, i) => { a[i] = poursuit(a[i], vu[i], t, i === 1 ? haut : plan, dt); });
    this.a[1] = Math.max(y - 0.6, Math.min(y + 0.6, this.a[1])); this.vu = p; return [...this.a];
  }
  /** De `p`, là où l'on regarde, vers `c`, la place voulue : rend la place permise. */
  place(e: Terrain, p: P3, c: P3, dt: number, base = true): P3 {
    const [dx, dy, dz] = [c[0] - p[0], c[1] - p[1], c[2] - p[2]]; const d = Math.hypot(dx, dy, dz); if (d < 0.05) { this.k = this.manque = this.leve = 0; this.neuf = false; return p; }
    const [ux, uy, uz] = [dx / d, dy / d, dz / d]; const [dur, libre]  = e.degageVue(p, [ux, uy, uz], d, base); let doux = libre;
    const monte = (r: number) => { let n = -1e9; for (const t of [0.4, 0.55, 0.7, 0.85, 1]) { const q = r * t; const [x, z] = [p[0] + ux * q, p[2] + uz * q]; n = Math.max(n, (Math.max(t === 1 ? e.fond(x, z) + 0.42 : e.plancher(x, z) + 0.15, (base && e.base ? e.base.meuble(x, z) : -1e9) + 0.45) - p[1] - uy * q) / t); } return n; };
    // Une bosse se franchit par-dessus ; une vraie pente oblige à se rapprocher.
    for (let i = 0; i < 9 && monte(doux) > Math.max(2.2, doux * (0.45 + Math.max(0, -uy))); i++) doux *= 0.85;
    const veut = d - doux; this.manque = this.neuf ? veut : this.manque + (veut - this.manque) * part(dt, veut > this.manque ? 40 : 3.5);
    const k = (this.k = Math.max(0, Math.min(d - this.manque, dur))); this.manque = d - k;
    const bas = monte(k); const but = Math.max(0, bas); this.leve = this.neuf ? but : this.leve + (but - this.leve) * part(dt, but > this.leve ? 12 : 4);
    const [x, z] = [p[0] + ux * k, p[2] + uz * k]; const y = p[1] + uy * k; this.leve = Math.max(this.leve, e.fond(x, z) + 0.2 - y, 0); this.neuf = false; return [x, y + this.leve * Math.min(1, k / 0.8), z];
  }
  /** Trop près, on voit par ses yeux : le corps s'efface, et ne clignote pas à la limite. */
  get dedans() { return (this.casque = this.k < (this.casque ? 1.2 : 0.95)); }
  /** La caméra de quelqu'un à pied, à la distance `d` derrière l'épaule. Place le terrain et rend vrai si l'on est dans le casque. */
  pied(e: Terrain, x: number, oeil: number, z: number, yaw: number, pitch: number, d: number, dt: number, base = true): boolean {
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)]; const a = this.ancre(x, oeil, z, dt); const w = Math.min(1, d / 2.5); const p: P3 = [x + (a[0] - x) * w, oeil + (a[1] - oeil) * w, z + (a[2] - z) * w];
    const [cx, y, cz] = this.place(e, p, [p[0] + sy * cp * d, p[1] + 0.34 * Math.min(1, d / 3) - sp * d, p[2] + cy * cp * d], dt, base); e.vise(cx, y, cz); return this.dedans;
  }
}
