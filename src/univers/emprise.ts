import type * as T from 'three';

/**
 * La place qu'occupe une base, relevée sur ses vrais triangles : ce qui arrête un marcheur, ce sur quoi il monte, et ce qui bouche la vue.
 * Rien n'est saisi à la main : un bâtiment de plus ou un niveau de plus a ses collisions tout de suite.
 */
const [FIN, MAILLE] = [0.1, 0.2];
/** Plus bas, on enjambe. Plus haut, on passe dessous. */
const [ENJAMBE, TETE] = [0.5, 2.1];
/** Carrure en scaphandre, et distance jusqu'où l'on connaît le mur le plus proche. */
const [CARRURE, LOIN] = [0.3, 0.7];
/** Une porte coulissante, en travers de l'axe z : `x` est sa demi-largeur, `h` le haut du passage. */
export interface Porte { z: number; x: number; h: number; /** 0 fermée, 1 ouverte. */ ouvre: number }

/** Passe sur toute la surface d'une forme, point par point. `pas` : l'écart voulu, selon le point le plus bas du triangle ; 0 pour le sauter. */
export function balaie(g: T.BufferGeometry, pas: (x: number, y: number, z: number) => number, f: (x: number, y: number, z: number) => void) {
  const p = g.attributes.position; const ix = g.index!; const v = [0, 1, 2].map(() => [0, 0, 0]); const d = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let t = 0; t < ix.count; t += 3) {
    for (let q = 0; q < 3; q++) { const i = ix.getX(t + q); v[q][0] = p.getX(i); v[q][1] = p.getY(i); v[q][2] = p.getZ(i); }
    const e = pas(v[0][0], Math.min(v[0][1], v[1][1], v[2][1]), v[0][2]); if (!e) continue;
    // On balaie depuis la pointe opposée au plus petit côté : jamais plus de points qu'il n'en faut.
    const l = [d(v[1], v[2]), d(v[2], v[0]), d(v[0], v[1])]; const o = l[0] <= l[1] && l[0] <= l[2] ? 0 : l[1] <= l[2] ? 1 : 2; const [a, b, c] = [v[o], v[(o + 1) % 3], v[(o + 2) % 3]]; const nu = Math.max(1, Math.ceil(Math.max(l[(o + 1) % 3], l[(o + 2) % 3]) / e));
    for (let i = 0; i <= nu; i++) { const u = i / nu; const nw = Math.max(1, Math.ceil((l[o] * u) / e)); for (let j = 0; j <= nw; j++) { const w = j / nw; f(a[0] + u * (b[0] - a[0] + w * (c[0] - b[0])), a[1] + u * (b[1] - a[1] + w * (c[1] - b[1])), a[2] + u * (b[2] - a[2] + w * (c[2] - b[2]))); } }
  }
}

export class Emprise {
  readonly portes: Porte[] = [];
  private readonly n: number; private fin: Uint8Array | null; private readonly mur: Float32Array; private readonly dessus: Float32Array; private readonly bas: Float32Array; private readonly haut: Float32Array; /** Dessus des meubles bas, que la caméra survole. */ private readonly table: Float32Array; private ronds: { x: number; z: number; r: number; haut: number }[] = [];
  /** `X`, `H`, `Z` : le centre de la base. `R` : son rayon. `sol` : hauteur du terrain autour du centre, par rapport à `H`. */
  constructor(readonly X: number, readonly H: number, readonly Z: number, readonly R: number, private sol: (x: number, z: number) => number) {
    const n = (this.n = Math.ceil((R * 2) / MAILLE)); this.fin = new Uint8Array((n * 2) ** 2); this.mur = new Float32Array(n * n).fill(LOIN); this.dessus = new Float32Array(n * n).fill(-1e3); this.bas = new Float32Array(n * n).fill(1e3); this.haut = new Float32Array(n * n).fill(-1e3); this.table = new Float32Array(n * n).fill(-1e3);
  }
  private k(x: number, z: number) { const i = Math.floor((x + this.R) / MAILLE); const j = Math.floor((z + this.R) / MAILLE); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
  /** Relève une forme posée à `dy` du centre. `vue` : elle bouche aussi la vue de la caméra. */
  releve(g: T.BufferGeometry, dy = 0, vue = true) {
    const { R, fin } = this; const N = this.n * 2;
    balaie(g, (x, y, z) => (y + dy - this.sol(x, z) < TETE ? 0.09 : vue ? 0.18 : 0), (x, y0, z) => {
      const k = this.k(x, z); if (k < 0) return; const y = y0 + dy; const h = y - this.sol(x, z); if (h <= ENJAMBE) { if (y > this.dessus[k]) this.dessus[k] = y; return; }
      if (h < TETE) fin![Math.min(N - 1, Math.floor((z + R) / FIN)) * N + Math.min(N - 1, Math.floor((x + R) / FIN))] = 1;
      if (vue) { if (y < this.bas[k]) this.bas[k] = y; if (y > this.haut[k]) this.haut[k] = y; } else if (h < 1.4 && y > this.table[k]) this.table[k] = y;
    });
  }
  /** Une fois tout relevé : distances aux murs, obstacles ronds pour les engins, et les fils trop fins pour gêner la caméra. */
  boucle() {
    const { n, R, mur } = this; const fin = this.fin!; const N = n * 2; const q = Math.ceil(LOIN / MAILLE); const vus = new Set<number>(); const G = 0.8; const M = Math.ceil((R * 2) / G);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!fin[j * N + i]) continue; const [x, z] = [(i + 0.5) * FIN, (j + 0.5) * FIN]; const [ci, cj] = [i >> 1, j >> 1]; vus.add(Math.floor(z / G) * M + Math.floor(x / G));
      for (let b = Math.max(0, cj - q); b <= Math.min(n - 1, cj + q); b++) for (let a = Math.max(0, ci - q); a <= Math.min(n - 1, ci + q); a++) { const e = Math.hypot((a + 0.5) * MAILLE - x, (b + 0.5) * MAILLE - z) - FIN / 2; if (e < mur[b * n + a]) mur[b * n + a] = e; }
    }
    this.fin = null; this.ronds = [...vus].map((k) => ({ x: ((k % M) + 0.5) * G - R + this.X, z: (Math.floor(k / M) + 0.5) * G - R + this.Z, r: 0.5, haut: 9 }));
    const vide: number[] = []; for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; if (this.bas[k] > 999) continue; let c = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (this.bas[k + b * n + a] < 999) c++; if (c < 3 || (c < 7 && this.haut[k] - this.bas[k] < 0.8)) vide.push(k); } for (const k of vide) { this.bas[k] = 1e3; this.haut[k] = -1e3; }
  }
  private lit(x: number, z: number) {
    const { n, mur, R } = this; const u = (x + R) / MAILLE - 0.5; const w = (z + R) / MAILLE - 0.5; const i = Math.floor(u); const j = Math.floor(w); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return LOIN; const [a, b] = [u - i, w - j]; const k = j * n + i;
    return (mur[k] * (1 - a) + mur[k + 1] * a) * (1 - b) + (mur[k + n] * (1 - a) + mur[k + n + 1] * a) * b;
  }
  /** Marche de (x0, z0) vers (x, z) par petits pas : on glisse le long des murs, on ne les traverse jamais, même en courant. */
  marche(x0: number, z0: number, x: number, z: number): [number, number] {
    let [a, b] = [x0 - this.X, z0 - this.Z]; const [dx, dz] = [x - x0, z - z0]; if (Math.max(Math.abs(a), Math.abs(b)) > this.R) return [x, z]; const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
    for (let i = 0; i < n; i++) {
      const [pa, pb] = [a, b]; a += dx / n; b += dz / n;
      for (let t = 0; t < 4; t++) { const d = this.lit(a, b); if (d >= CARRURE) break; const e = 0.08; const [gx, gz] = [this.lit(a + e, b) - this.lit(a - e, b), this.lit(a, b + e) - this.lit(a, b - e)]; const g = Math.hypot(gx, gz); if (g < 1e-4) break; a += (gx / g) * (CARRURE - d); b += (gz / g) * (CARRURE - d); }
      for (const p of this.portes) if (p.ouvre < 0.8 && Math.abs(a) < p.x + 0.1 && Math.abs(b - p.z) < CARRURE) b = p.z + (pb < p.z ? -CARRURE : CARRURE);
      // Pris entre deux murs : on ne bouge plus, plutôt que de passer au travers.
      if (this.lit(a, b) < Math.min(0.12, this.lit(pa, pb))) { a = pa; b = pb; }
    }
    return [a + this.X, b + this.Z];
  }
  /** Hauteur du plancher, de la dalle ou de la rampe sous un point, ou très bas s'il n'y a que le terrain. */
  plancher(x: number, z: number) { const k = this.k(x - this.X, z - this.Z); return k < 0 || this.dessus[k] < -900 ? -1e9 : this.H + this.dessus[k]; }
  /** Dessus d'un meuble bas, table ou caisse, que la caméra survole ; très bas s'il n'y en a pas. */
  meuble(x: number, z: number) { const k = this.k(x - this.X, z - this.Z); return k < 0 || this.table[k] < -900 ? -1e9 : this.H + this.table[k]; }
  /** Jusqu'où la caméra peut reculer depuis un point, dans une direction, sans traverser un mur. */
  degage(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number) {
    const [a, h, b] = [x - this.X, y - this.H, z - this.Z]; if (Math.max(Math.abs(a), Math.abs(b)) > this.R + max) return max;
    const plein = (r: number) => { const [u, v, w] = [a + dx * r, h + dy * r, b + dz * r]; const k = this.k(u, w); return (k >= 0 && v > this.bas[k] - 0.1 && v < this.haut[k] + 0.1) || this.portes.some((p) => p.ouvre < 0.8 && Math.abs(u) < p.x && v < p.h && (w - p.z) * (b - p.z) < 0); };
    for (let r = 0.3; r < max + 0.25; r += 0.1) if (plein(r)) { let [q, t] = [r - 0.1, r]; for (let i = 0; i < 4; i++) { const n = (q + t) / 2; if (plein(n)) t = n; else q = n; } return Math.max(0, t - 0.3); }
    return max;
  }
  /** Quelque chose de haut tient ici : ni la caméra du film ni un engin n'y ont leur place. */
  plein(x: number, z: number) { const k = this.k(x - this.X, z - this.Z); return k >= 0 && this.haut[k] > 1.2; }
  obstacles(x: number, z: number, R: number) { return Math.max(Math.abs(x - this.X), Math.abs(z - this.Z)) > this.R + R + 1 ? [] : this.ronds.filter((k) => Math.hypot(k.x - x, k.z - z) < R + k.r); }
}
