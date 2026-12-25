/** Le problème à N corps, sans raccourci : chaque astre attire tous les autres. Distances en unités astronomiques, masses en Soleils, temps en années. */
export type Sorte = 'etoile' | 'gaz' | 'roche' | 'trou';
export interface Corps { id: number; nom: string; sorte: Sorte; m: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; /** Rayon réel. */ r: number; ne: number }
export const GRAV = 4 * Math.PI ** 2; const UA = 149_597_870.7;
/** km/s dans une unité astronomique par an. */
export const KMS = UA / 31_557_600;
export const rayon = (s: Sorte, m: number) => (s === 'trou' ? 2.953 * m : s === 'etoile' ? 695_700 * m ** (m < 1 ? 0.8 : 0.57) : s === 'gaz' ? 71_492 * Math.min(1.1, Math.max(0.35, (m / 9.55e-4) ** 0.35)) : 6371 * (m / 3.003e-6) ** 0.27) / UA;
export interface Fait { quoi: 'fusion' | 'dechire' | 'ejecte'; a: Corps; b?: Corps; x: number; y: number; z: number }
/** Poussières : elles sentent la gravité mais ne pèsent rien. */
export interface Nuee { n: number; p: Float64Array; v: Float64Array; vie: Uint8Array }
export const nuee = (max: number): Nuee => ({ n: 0, p: new Float64Array(max * 3), v: new Float64Array(max * 3), vie: new Uint8Array(max) });
const DOUX = 1e-8;
function forces(l: Corps[], a: Float64Array) {
  a.fill(0, 0, l.length * 3); let court = 1e9;
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
    const [p, q] = [l[i], l[j]]; const [dx, dy, dz] = [q.x - p.x, q.y - p.y, q.z - p.z]; const d2 = dx * dx + dy * dy + dz * dz + DOUX; const d = Math.sqrt(d2); const k = GRAV / (d2 * d);
    a[i * 3] += k * q.m * dx; a[i * 3 + 1] += k * q.m * dy; a[i * 3 + 2] += k * q.m * dz; a[j * 3] -= k * p.m * dx; a[j * 3 + 1] -= k * p.m * dy; a[j * 3 + 2] -= k * p.m * dz; court = Math.min(court, (d2 * d) / (GRAV * (p.m + q.m)));
  }
  return Math.sqrt(court);
}
const A = new Float64Array(3 * 64); const B = new Float64Array(3 * 64);
/** Avance d'une durée. Le pas se raccourcit tout seul quand deux astres se frôlent. Renvoie la durée vraiment calculée. */
export function avance(l: Corps[], duree: number, max = 900, vu?: (dt: number) => void, faits?: Fait[]) {
  let reste = duree; let n = 0; if (!l.length) { vu?.(duree); return duree; } let c = forces(l, A);
  while (reste > 1e-12 && n++ < max) {
    const dt = Math.min(reste, Math.max(1e-7, c * 0.022), 0.05);
    l.forEach((p, i) => { p.vx += (A[i * 3] * dt) / 2; p.vy += (A[i * 3 + 1] * dt) / 2; p.vz += (A[i * 3 + 2] * dt) / 2; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; });
    c = forces(l, B); A.set(B); l.forEach((p, i) => { p.vx += (A[i * 3] * dt) / 2; p.vy += (A[i * 3 + 1] * dt) / 2; p.vz += (A[i * 3 + 2] * dt) / 2; });
    vu?.(dt); reste -= dt; if (chocs(l, faits)) c = forces(l, A);
  }
  return duree - reste;
}
/** Deux astres se touchent, ou l'un passe si près de l'autre que les marées le déchirent. */
function chocs(l: Corps[], faits?: Fait[]) {
  let eu = false;
  for (let i = 0; i < l.length; i++) for (let j = l.length - 1; j > i; j--) {
    const [p, q] = l[i].m >= l[j].m ? [l[i], l[j]] : [l[j], l[i]]; const d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); const maree = q.sorte === 'trou' ? 0 : q.r * Math.cbrt((2 * p.m) / q.m); const touche = d < p.r + q.r; const dechire = p.sorte === 'trou' ? d < maree : (q.sorte === 'gaz' || q.sorte === 'roche') && d < maree * 0.9; if (!touche && !dechire) continue;
    faits?.push({ quoi: touche && p.sorte !== 'trou' ? 'fusion' : dechire ? 'dechire' : 'fusion', a: { ...p }, b: { ...q }, x: q.x, y: q.y, z: q.z }); const m = p.m + q.m; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz'] as const) p[k] = (p[k] * p.m + q[k] * q.m) / m; if (p.sorte === 'etoile' && q.sorte === 'trou') p.sorte = 'trou'; p.m = m; p.r = rayon(p.sorte, m); l.splice(l.indexOf(q), 1); eu = true;
  }
  return eu;
}
/** Les poussières, avec un pas simple. */
export function souffle(l: Corps[], s: Nuee, dt: number) {
  const { p, v, vie } = s; for (let i = 0; i < s.n; i++) { if (!vie[i]) continue; const k = i * 3; let [ax, ay, az] = [0, 0, 0]; for (const c of l) { const [dx, dy, dz] = [c.x - p[k], c.y - p[k + 1], c.z - p[k + 2]]; const d2 = dx * dx + dy * dy + dz * dz; const d = Math.sqrt(d2); if (d < c.r * 1.5) { vie[i] = 0; break; } const f = (GRAV * c.m) / ((d2 + 2e-5) * Math.sqrt(d2 + 2e-5)); ax += f * dx; ay += f * dy; az += f * dz; } v[k] += ax * dt; v[k + 1] += ay * dt; v[k + 2] += az * dt; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; }
}
export const energie = (l: Corps[]) => { let e = 0; l.forEach((p, i) => { e += (p.m * (p.vx ** 2 + p.vy ** 2 + p.vz ** 2)) / 2; for (let j = i + 1; j < l.length; j++) e -= (GRAV * p.m * l[j].m) / Math.hypot(p.x - l[j].x, p.y - l[j].y, p.z - l[j].z); }); return e; };
export function centre(l: Corps[]) { let m = 0; const c = [0, 0, 0, 0, 0, 0]; for (const p of l) { m += p.m; [p.x, p.y, p.z, p.vx, p.vy, p.vz].forEach((v, i) => (c[i] += v * p.m)); } return { m, c: c.map((v) => v / (m || 1)) }; }
/** L'astre qui retient le plus fortement un point, et la vitesse d'une orbite ronde autour de lui. */
export function maitre(l: Corps[], x: number, z: number) { let [b, f] = [null as Corps | null, 0]; for (const c of l) { const g = c.m / Math.max(1e-6, (c.x - x) ** 2 + (c.z - z) ** 2 + c.y ** 2); if (g > f) [b, f] = [c, g]; } if (!b) return null; const [dx, dz] = [x - b.x, z - b.z]; const d = Math.hypot(dx, dz) || 1e-6; const dedans = l.filter((c) => c !== b && Math.hypot(c.x - b!.x, c.z - b!.z) < d * 0.6).reduce((s, c) => s + c.m, 0); const v = Math.sqrt((GRAV * (b.m + dedans)) / d); return { b, d, vx: b.vx + (v * dz) / d, vz: b.vz - (v * dx) / d }; }
/** Ce que l'astre fait autour de son maître : période en années et allongement, ou libre. */
export function orbite(l: Corps[], p: Corps) { const autres = l.filter((c) => c !== p && c.m > p.m * 0.2); let best: { b: Corps; T: number; e: number; a: number } | null = null; let lien = 0; for (const b of autres) { const [x, y, z, u, v, w] = [p.x - b.x, p.y - b.y, p.z - b.z, p.vx - b.vx, p.vy - b.vy, p.vz - b.vz]; const d = Math.hypot(x, y, z); const mu = GRAV * (b.m + p.m); const E = (u * u + v * v + w * w) / 2 - mu / d; if (E >= 0 || mu / d < lien) continue; lien = mu / d; const a = -mu / (2 * E); const h2 = (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2; best = { b, a, T: Math.sqrt(a ** 3 / (b.m + p.m)), e: Math.sqrt(Math.max(0, 1 - h2 / (mu * a))) }; } return best; }
