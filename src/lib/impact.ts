/**
 * Effets d'un impact, d'après Collins, Melosh et Marcus,
 * « Earth Impact Effects Program », Meteoritics & Planetary Science 40, 2005.
 * Longueurs en mètres, énergies en joules.
 */
export interface Objet { /** Diamètre. */ taille: number; /** Vitesse d'arrivée, m/s. */ vitesse: number; /** kg/m³. */ densite: number; /** Angle avec l'horizon, degrés. */ angle: number; /** Profondeur d'eau, 0 sur terre. */ eau?: number }
export interface Effets {
  masse: number; /** À l'entrée dans l'air. */ energie: number; /** Arrivée au sol, ou libérée dans l'air. */ choc: number; vitesseSol: number; /** Altitude d'explosion, 0 si l'objet touche le sol. */ explose: number;
  cratere: { large: number; profond: number; transitoire: number; complexe: boolean } | null; feu: number; /** Rayons au sol. */ brulures: number; immeubles: number; maisons: number; vitres: number; seisme: number; /** Un tel objet tombe en moyenne tous les… ans. */ tous: number;
}
const G = 9.81; const RT = 6_371_000; const H = 8000; const CD = 2; const MT = 4.184e15;
/** Densité de l'air à une altitude. */
const air = (z: number) => Math.exp(-z / H);
/** Traverse l'atmosphère pas à pas : ralentissement, rupture, puis étalement comme une crêpe. */
function traverse({ taille: L0, vitesse, densite: r, angle }: Objet) {
  const s = Math.max(0.05, Math.sin((angle * Math.PI) / 180)); const Y = 10 ** (2.107 + 0.0624 * Math.sqrt(r)); const If = (4.07 * CD * H * Y) / (r * L0 * vitesse ** 2 * s);
  const libre = (z: number) => vitesse * Math.exp((-3 * air(z) * CD * H) / (4 * r * L0 * s));
  if (If >= 1) return { v: libre(0), z: 0, casse: false };
  const z1 = -H * (Math.log(Y / vitesse ** 2) + 1.308 - 0.314 * If - 1.303 * Math.sqrt(1 - If)); if (z1 <= 0) return { v: libre(0), z: 0, casse: false };
  const l = L0 * s * Math.sqrt(r / (CD * air(z1))); const fp = 7; const zb = Math.max(0, z1 - 2 * H * Math.log(1 + (l / (2 * H)) * Math.sqrt(fp ** 2 - 1)));
  let v = libre(z1); const n = 400; const dz = (z1 - zb) / n; for (let i = 0; i < n; i++) { const z = z1 - (i + 0.5) * dz; const etale = 1 + ((2 * H) / l) ** 2 * (Math.exp((z1 - z) / (2 * H)) - 1) ** 2; v *= Math.exp((-3 * CD * air(z) * etale * dz) / (4 * r * L0 * s)); }
  return { v, z: zb, casse: true };
}
/** Surpression à une distance au sol, en pascals. */
export function souffle(E: number, dist: number, z = 0) {
  const k = Math.cbrt(E / (MT / 1000)); const r = Math.max(1, dist) / k; const h = z / k; const sol = (x: number, rx: number) => ((75_000 * rx) / (4 * x)) * (1 + 3 * (rx / x) ** 1.3);
  if (h <= 0) return sol(r, 290); const loin = (75_000 * 290) / (4 * Math.hypot(r, h));
  const mach = h < 550 ? (550 * h) / (1.2 * (550 - h)) : Infinity; if (r >= mach) return Math.max(loin, sol(r, 289 + 0.65 * h)); return Math.max(loin, 3.14e11 * h ** -2.6 * Math.exp(-34.87 * h ** -1.73 * r));
}
function portee(E: number, z: number, p: number) { if (souffle(E, 1, z) < p) return 0; let [a, b] = [1, Math.PI * RT]; if (souffle(E, b, z) >= p) return b; for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (souffle(E, m, z) >= p) a = m; else b = m; } return a; }
export function impact(o: Objet): Effets {
  const masse = (Math.PI / 6) * o.densite * o.taille ** 3; const energie = 0.5 * masse * o.vitesse ** 2; const { v, z } = traverse(o); const reste = 0.5 * masse * v * v; const s = Math.sin((o.angle * Math.PI) / 180);
  // Dans l'air, l'objet cède toute l'énergie qu'il a perdue avant l'explosion et pendant.
  const choc = z > 0 ? energie : reste; let vs = v; let cratere: Effets['cratere'] = null;
  if (z <= 0) {
    if (o.eau) vs = v * Math.exp((-3 * 1000 * 0.877 * o.eau) / (2 * o.densite * o.taille * s));
    const D = 1.161 * Math.cbrt(o.densite / 2500) * o.taille ** 0.78 * vs ** 0.44 * G ** -0.22 * Math.cbrt(s);
    if (D > 1) { const complexe = D > 2560; const large = complexe ? ((1.17 * (D / 1000) ** 1.13) / 3.2 ** 0.13) * 1000 : 1.25 * D; cratere = { transitoire: D, large, complexe, profond: complexe ? 294 * (large / 1000) ** 0.301 : large * 0.205 }; }
  }
  const mt = choc / MT; const feu = 0.002 * Math.cbrt(choc); const brule = Math.sqrt((3e-3 * choc) / (2 * Math.PI * 0.42e6 * mt ** (1 / 6))); const horizon = RT * Math.acos(Math.max(-1, 1 - Math.min(2 * RT, feu + z) / RT)); const chaud = z > 0 || v > 15_000 ? Math.min(horizon, z > 0 ? Math.sqrt(Math.max(0, brule ** 2 - z * z)) : brule) : 0;
  return { masse, energie, choc, vitesseSol: z > 0 ? 0 : v, explose: z, cratere, feu, brulures: chaud, immeubles: portee(choc, z, 42_600), maisons: portee(choc, z, 26_800), vitres: portee(choc, z, 1000), seisme: z > 0 ? 0 : 0.67 * Math.log10(reste) - 5.87, tous: 109 * (energie / MT) ** 0.78 };
}
export const MEGATONNE = MT;
