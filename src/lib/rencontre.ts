/** La Voie lactée et Andromède : deux halos de matière noire qui s'attirent, et leurs étoiles qui suivent. Unités : 1 000 années-lumière, million d'années, milliard de Soleils. */
/** Un km/s, en milliers d'années-lumière par million d'années. */ export const KMS = 0.0033356;
/** G pour un milliard de Soleils : (km/s)² × milliers d'années-lumière, converti. */ const gm = 4.30091e-6 * 1e9 * 3.26156 * KMS * KMS;
export interface Galaxie { m: number; /** Taille du halo. */ a: number; r: number }
/** Voie lactée puis Andromède : masses proches, Andromède au disque plus large. */ export const GALAXIES: [Galaxie, Galaxie] = [{ m: 1000, a: 95, r: 52 }, { m: 1200, a: 105, r: 76 }];
export const ECART0 = 2500; export const APPROCHE = 110; export const MESURE = 57;
/** Attraction d'un halo et de son disque : accélération divisée par la distance. */
export const tire = (g: Galaxie, r: number) => { const h = r + g.a; const b = r + 4.5; return (-gm * g.m * (0.94 / (h * h) / Math.max(r, 0.4) + 0.06 / (b * b) / Math.max(r, 0.4))); };
export type V3 = [number, number, number];
export interface Duo { p: [V3, V3]; v: [V3, V3]; t: number; /** Fusionnées depuis cet instant, ou -1. */ fusion: number; /** Plus petit écart déjà atteint, et le moment. */ min: number; tMin: number; croise: number; sens: number }
export function depart(cote: number): Duo { const [a, b] = GALAXIES; const M = a.m + b.m; const [vr, vt] = [-APPROCHE * KMS, cote * KMS]; const [f, g] = [b.m / M, a.m / M]; return { p: [[-ECART0 * f, 0, 0], [ECART0 * g, 0, 0]], v: [[-vr * f, 0, -vt * f], [vr * g, 0, vt * g]], t: 0, fusion: -1, min: ECART0, tMin: 0, croise: 0, sens: -1 }; }
/** Avance les deux centres. Quand les halos se traversent, ils se freinent : c'est ce qui les fait tomber l'un sur l'autre. */
export function pas(d: Duo, dt: number) {
  const [A, B] = GALAXIES; const [p, v] = [d.p, d.v]; const r: V3 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]]; const l = Math.max(0.6, Math.hypot(...r)); const w: V3 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]]; const q = Math.hypot(...w) || 1e-9;
  // Les deux halos se recouvrent : la force d'un point ne vaut que de loin.
  const L = Math.hypot(l, 26); const kA = tire(A, L) * (l / L); const kB = tire(B, L) * (l / L); const M = A.m + B.m; const rho = ((A.m + B.m) / 2 / (2 * Math.PI)) * (100 / (L * (L + 100) ** 3)); const fr = Math.min(0.02, (4 * Math.PI * gm * gm * (A.m * B.m / M) * 2.0 * rho * 1.6) / (q * q * q + (90 * KMS) ** 3));
  for (let i = 0; i < 3; i++) { const acc = (kA + kB) * r[i] - fr * w[i]; v[1][i] += (acc * dt * A.m) / M; v[0][i] -= (acc * dt * B.m) / M; p[0][i] += v[0][i] * dt; p[1][i] += v[1][i] * dt; }
  d.t += dt; const e = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]); if (e < d.min) { d.min = e; d.tMin = d.t; } const s = Math.sign(e - l); if (s > 0 && d.sens < 0) d.croise++; d.sens = s; if (d.fusion < 0 && e < 18 && q < 260 * KMS && d.croise > 0) d.fusion = d.t;
}
/** Toute l'histoire d'un coup, pour annoncer ce qui va se passer. */
export function destin(cote: number, duree = 12_000) { const d = depart(cote); const e: number[] = []; let premier = -1; let pres = 0; while (d.t < duree) { pas(d, 2); if (Math.round(d.t) % 40 === 0) e.push(Math.hypot(...([0, 1, 2].map((i) => d.p[1][i] - d.p[0][i]) as V3))); if (premier < 0 && d.croise > 0) { premier = d.tMin; pres = d.min; } } return { e, premier: premier < 0 ? d.tMin : premier, pres: premier < 0 ? d.min : pres, fusion: d.fusion, passages: d.croise }; }
