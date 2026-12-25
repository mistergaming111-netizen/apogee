/**
 * Mécanique céleste réelle.
 * Positions des planètes : éléments képlériens approchés du JPL (E. M. Standish, valables de 1800 à 2050).
 * Trajets : problème de Lambert, résolu par variables universelles.
 * Unités : unité astronomique, jour. Repère : écliptique J2000, Soleil au centre.
 */
export type V3 = [number, number, number];
export type BodyId = 'mercure' | 'venus' | 'terre' | 'mars' | 'jupiter' | 'saturne' | 'uranus' | 'neptune' | 'pluton' | 'bennu' | 'ceres';
export const AU_KM = 149_597_870.7;
/** Constante gravitationnelle du Soleil, en UA³/jour². */
export const MU = 0.0002959122082855911;
/** 1 UA par jour, en km/s. */
export const AUD = AU_KM / 86_400;
const R = Math.PI / 180;
/** a, e, i, longitude moyenne, longitude du périhélie, nœud ascendant ; puis leur variation par siècle. */
const EL: Record<BodyId, [number, number, number, number, number, number, number, number, number, number, number, number]> = {
  mercure: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
  terre: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturne: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  pluton: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482],
  // Petits corps : éléments osculateurs, ramenés à l'époque J2000.
  bennu: [1.126391, 0.203745, 6.03494, 9.5, 68.2843, 2.06087, 0, 0, 0, 30113.8, 0, 0],
  ceres: [2.7675, 0.0758, 10.593, 153.92, 153.76, 80.33, 0, 0, 0, 7819.2, 0, 0],
};
export const BODIES = Object.keys(EL) as BodyId[];
/** Jours écoulés depuis J2000. */
export const dayOf = (t: number | Date) => +t / 86_400_000 - 10_957.5;
export const dateOf = (d: number) => new Date((d + 10_957.5) * 86_400_000);
export function kepler(M: number, e: number) {
  // Une comète très allongée fait dérailler le calcul près du Soleil : on part alors de l'autre bout de l'orbite.
  let E = e > 0.85 ? (M < 0 ? -Math.PI : Math.PI) : M + e * Math.sin(M);
  for (let i = 0; i < 40; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-10) break; }
  return E;
}
const elements = (id: BodyId, d: number) => { const k = EL[id]; const T = d / 36_525; return [0, 1, 2, 3, 4, 5].map((i) => k[i] + k[i + 6] * T) as [number, number, number, number, number, number]; };
/** Position et vitesse d'un corps autour du Soleil. */
export function state(id: BodyId, d: number): { r: V3; v: V3 } {
  const [a, e, I, L, w, N] = elements(id, d);
  const M = ((((L - w) % 360) + 540) % 360 - 180) * R;
  const E = kepler(M, e);
  const b = a * Math.sqrt(1 - e * e);
  const n = Math.sqrt(MU / a ** 3);
  const k = n / (1 - e * Math.cos(E));
  const rot = rotator((w - N) * R, N * R, I * R);
  return { r: rot(a * (Math.cos(E) - e), b * Math.sin(E)), v: rot(-a * Math.sin(E) * k, b * Math.cos(E) * k) };
}
function rotator(o: number, N: number, I: number) {
  const [co, so, cn, sn, ci, si] = [Math.cos(o), Math.sin(o), Math.cos(N), Math.sin(N), Math.cos(I), Math.sin(I)];
  return (x: number, y: number): V3 => [(co * cn - so * sn * ci) * x + (-so * cn - co * sn * ci) * y, (co * sn + so * cn * ci) * x + (-so * sn + co * cn * ci) * y, so * si * x + co * si * y];
}
/** L'orbite entière, en points réguliers. */
export function orbit(id: BodyId, d: number, n = 180): V3[] {
  const [a, e, I, , w, N] = elements(id, d);
  const rot = rotator((w - N) * R, N * R, I * R);
  const b = a * Math.sqrt(1 - e * e);
  return Array.from({ length: n + 1 }, (_, i) => { const E = (i / n) * 2 * Math.PI; return rot(a * (Math.cos(E) - e), b * Math.sin(E)); });
}
export const period = (id: BodyId) => 365.25 * EL[id][0] ** 1.5;
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Distance Terre–corps, en km. */
export const away = (id: BodyId, d: number) => len(sub(state(id, d).r, state('terre', d).r)) * AU_KM;

const C = (z: number) => (z > 1e-6 ? (1 - Math.cos(Math.sqrt(z))) / z : z < -1e-6 ? (Math.cosh(Math.sqrt(-z)) - 1) / -z : 0.5 - z / 24);
const S = (z: number) => (z > 1e-6 ? (Math.sqrt(z) - Math.sin(Math.sqrt(z))) / z ** 1.5 : z < -1e-6 ? (Math.sinh(Math.sqrt(-z)) - Math.sqrt(-z)) / (-z) ** 1.5 : 1 / 6 - z / 120);
/** Quelle trajectoire relie r1 à r2 en `t` jours ? Rend les vitesses de départ et d'arrivée. */
export function lambert(r1: V3, r2: V3, t: number): { v1: V3; v2: V3 } | null {
  const [a, b] = [len(r1), len(r2)];
  let th = Math.acos(Math.max(-1, Math.min(1, dot(r1, r2) / a / b)));
  if (r1[0] * r2[1] - r1[1] * r2[0] < 0) th = 2 * Math.PI - th;
  const A = Math.sin(th) * Math.sqrt((a * b) / (1 - Math.cos(th)));
  if (!A || !Number.isFinite(A)) return null;
  const y = (z: number) => a + b + (A * (z * S(z) - 1)) / Math.sqrt(C(z));
  const time = (z: number) => { const q = y(z); return q < 0 ? -1 : ((q / C(z)) ** 1.5 * S(z) + A * Math.sqrt(q)) / Math.sqrt(MU); };
  let [lo, hi] = [-80, 39.4];
  for (let i = 0; i < 52; i++) { const m = (lo + hi) / 2; if (time(m) < t) lo = m; else hi = m; }
  const z = (lo + hi) / 2;
  const q = y(z);
  if (q < 0 || Math.abs(time(z) - t) > t * 0.01) return null;
  const [f, g, dg] = [1 - q / a, A * Math.sqrt(q / MU), 1 - q / b];
  return { v1: [0, 1, 2].map((i) => (r2[i] - f * r1[i]) / g) as V3, v2: [0, 1, 2].map((i) => (dg * r2[i] - r1[i]) / g) as V3 };
}
export interface Trip { /** Départ, en jours J2000. */ d: number; /** Durée, en jours. */ t: number; /** Énergie de départ, km²/s². */ c3: number; /** Vitesse à l'arrivée, km/s. */ vinf: number; v1: V3 }
export function trip(to: BodyId, d: number, t: number): Trip | null {
  const [e, p] = [state('terre', d), state(to, d + t)];
  const s = lambert(e.r, p.r, t);
  if (!s) return null;
  return { d, t, c3: (len(sub(s.v1, e.v)) * AUD) ** 2, vinf: len(sub(s.v2, p.v)) * AUD, v1: s.v1 };
}
/** Avance un corps libre autour du Soleil (Kepler, variables universelles). */
export function fall(r0: V3, v0: V3, t: number): V3 {
  const r = len(r0);
  const vr = dot(r0, v0) / r;
  const al = 2 / r - dot(v0, v0) / MU;
  const m = Math.sqrt(MU);
  let x = m * Math.abs(al) * t;
  for (let i = 0; i < 60; i++) {
    const z = al * x * x;
    const F = ((r * vr) / m) * x * x * C(z) + (1 - al * r) * x ** 3 * S(z) + r * x - m * t;
    const D = ((r * vr) / m) * x * (1 - z * S(z)) + (1 - al * r) * x * x * C(z) + r;
    const k = F / D;
    x -= k;
    if (Math.abs(k) < 1e-9) break;
  }
  const z = al * x * x;
  const f = 1 - ((x * x) / r) * C(z);
  const g = t - (x ** 3 / m) * S(z);
  return [f * r0[0] + g * v0[0], f * r0[1] + g * v0[1], f * r0[2] + g * v0[2]];
}
/** Carte des départs : le coût de chaque couple date et durée. Rangée par durée. */
export function porkchop(to: BodyId, d0: number, span: number, t0: number, t1: number, w: number, h: number) {
  const out: (Trip | null)[] = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.push(trip(to, d0 + (span * (i + 0.5)) / w, t0 + ((t1 - t0) * (j + 0.5)) / h));
  return out;
}
/** Phase de la Lune : 0 nouvelle, 0,5 pleine. Écart d'environ un jour au plus. */
export const moonPhase = (d: number) => ((((d - 5.26) / 29.530588853) % 1) + 1) % 1;
export const moonAngle = (d: number) => ((218.316 + 13.176396 * d) % 360) * R;
/** Distance Terre–Lune, en km (termes principaux). */
export const moonAway = (d: number) => 385_001 - 20_905 * Math.cos((134.963 + 13.064993 * d) * R) - 3_699 * Math.cos((2 * (297.85 + 12.190749 * d) - (134.963 + 13.064993 * d)) * R) - 2_956 * Math.cos(2 * (297.85 + 12.190749 * d) * R);

/* ---------- La Lune, pour de vrai ---------- */
/** Termes principaux de la théorie lunaire (ELP, d'après J. Meeus) : multiples de D, M, M' et F, puis longitude (millionièmes de degré) et distance (mètres). */
const LUNE_L: [number, number, number, number, number, number][] = [[0, 0, 1, 0, 6288774, -20905355], [2, 0, -1, 0, 1274027, -3699111], [2, 0, 0, 0, 658314, -2955968], [0, 0, 2, 0, 213618, -569925], [0, 1, 0, 0, -185116, 48888], [0, 0, 0, 2, -114332, -3149], [2, 0, -2, 0, 58793, 246158], [2, -1, -1, 0, 57066, -152138], [2, 0, 1, 0, 53322, -170733], [2, -1, 0, 0, 45758, -204586], [0, 1, -1, 0, -40923, -129620], [1, 0, 0, 0, -34720, 108743], [0, 1, 1, 0, -30383, 104755], [2, 0, 0, -2, 15327, 10321], [0, 0, 1, 2, -12528, 0], [0, 0, 1, -2, 10980, 79661], [4, 0, -1, 0, 10675, -34782], [0, 0, 3, 0, 10034, -23210], [4, 0, -2, 0, 8548, -21636], [2, 1, -1, 0, -7888, 24208], [2, 1, 0, 0, -6766, 30824], [1, 0, -1, 0, -5163, -8379], [1, 1, 0, 0, 4987, -16675], [2, -1, 1, 0, 4036, -12831]];
/** Latitude, en millionièmes de degré. */
const LUNE_B: [number, number, number, number, number][] = [[0, 0, 0, 1, 5128122], [0, 0, 1, 1, 280602], [0, 0, 1, -1, 277693], [2, 0, 0, -1, 173237], [2, 0, -1, 1, 55413], [2, 0, -1, -1, 46271], [2, 0, 0, 1, 32573], [0, 0, 2, 1, 17198], [2, 0, 1, -1, 9266], [0, 0, 2, -1, 8822], [2, -1, 0, -1, 8216], [2, 0, -2, -1, 4324], [2, 0, 1, 1, 4200], [2, 1, 0, -1, -3359], [2, -1, -1, 1, 2463], [2, -1, 0, 1, 2211], [2, -1, -1, -1, 2065]];
/** Position de la Lune autour de la Terre, en km, dans le repère écliptique J2000. Précise à une centaine de kilomètres près : les éclipses tombent au bon moment et au bon endroit. */
export function lune(jour: number): V3 {
  const d = jour + 0.0008; const T = d / 36_525; const [L0, D, M, A, F] = [218.3164477 + 481267.88123421 * T - 0.0015786 * T * T, 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T, 357.5291092 + 35999.0502909 * T, 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T, 93.272095 + 483202.0175233 * T - 0.0036539 * T * T];
  const E = 1 - 0.002516 * T; const q = (m: number) => (m ? E : 1);
  let l = 3958 * Math.sin((119.75 + 131.849 * T) * R) + 1962 * Math.sin((L0 - F) * R); let b = -2235 * Math.sin(L0 * R); let r = 0;
  for (const [i, j, k, f, x, y] of LUNE_L) { const a = (i * D + j * M + k * A + f * F) * R; l += x * q(j) * Math.sin(a); r += y * q(j) * Math.cos(a); }
  for (const [i, j, k, f, x] of LUNE_B) b += x * q(j) * Math.sin((i * D + j * M + k * A + f * F) * R);
  const lon = (L0 + l / 1e6 - 1.396971 * T) * R; const lat = (b / 1e6) * R; const ray = 385_000.56 + r / 1000;
  return [ray * Math.cos(lat) * Math.cos(lon), ray * Math.cos(lat) * Math.sin(lon), ray * Math.sin(lat)];
}
export interface Eclipse { /** Instant du maximum, en jours J2000. */ d: number; sorte: 'soleil' | 'lune'; /** Distance de l'axe de l'ombre au centre de la Terre (en rayons terrestres), ou de la Lune à l'axe de l'ombre (en km). */ ecart: number; /** Totale, ou annulaire quand la Lune est trop loin pour cacher tout le Soleil. */ totale: boolean }
/** Écart entre l'axe de l'ombre et le corps éclipsé. */
const axe = (d: number, s: 'soleil' | 'lune') => { const e = state('terre', d).r.map((x) => x * AU_KM) as V3; const m = lune(d); const u = (s === 'soleil' ? [e[0] + m[0], e[1] + m[1], e[2] + m[2]] : e) as V3; const k = len(u); const w = u.map((x) => x / k) as V3; const v = (s === 'soleil' ? m.map((x) => -x) : m) as V3; const t = dot(v, w); return [Math.hypot(v[0] - w[0] * t, v[1] - w[1] * t, v[2] - w[2] * t), t, k]; };
/** Prochaine éclipse centrale de Soleil, ou totale de Lune, à partir d'un jour donné. */
export function eclipse(depuis: number, sorte: 'soleil' | 'lune', sens: 1 | -1 = 1): Eclipse | null {
  const mois = 29.530588853; let d = depuis - ((((depuis - 5.26 - (sorte === 'lune' ? mois / 2 : 0)) % mois) + mois) % mois);
  for (let i = 0; i < 80; i++, d += mois * sens) {
    let [a, b] = [d - 1, d + 1]; for (let k = 0; k < 40; k++) { const [x, y] = [a + (b - a) * 0.382, a + (b - a) * 0.618]; if (axe(x, sorte)[0] < axe(y, sorte)[0]) b = y; else a = x; } const t = (a + b) / 2; if (sens > 0 ? t < depuis : t > depuis) continue; const [ec, L1, K1] = axe(t, sorte);
    if (sorte === 'soleil') { const g = ec / 6378; if (g > 0.99) continue; const sol = L1 - Math.sqrt(1 - g * g) * 6378; return { d: t, sorte, ecart: g, totale: 1737.4 - (sol * (695_700 - 1737.4)) / K1 > 0 }; }
    const ombre = 6378 * 1.02 - (L1 * (695_700 - 6378)) / K1; if (ec + 1737.4 < ombre) return { d: t, sorte, ecart: ec, totale: true };
  }
  return null;
}
