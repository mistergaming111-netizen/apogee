import { ou, sideral, vers, type Lieu } from './soir';
import { lire, type Elements } from './sgp4';
import { len, type V3 } from './orbites';

/** La Station spatiale en vrai : ses éléments d'orbite publics, sa position à tout instant et ses passages au-dessus d'une ville. */
const R = Math.PI / 180; const A = 6378.137; const E2 = 0.00669438;
/** Derniers éléments connus à la sortie du jeu : ils servent si le réseau manque, avec une précision qui baisse au fil des semaines. */
const SECOURS: [string, string] = ['1 25544U 98067A   26359.18679360  .00006108  00000+0  11495-3 0  9992', '2 25544  51.6324  74.7365 0006737 165.0456 195.0733 15.49986500601366'];
let cours: Promise<{ e: Elements; direct: boolean }> | null = null;
/** Aucune position ni aucun choix du joueur ne part : la requête est la même pour tout le monde. */
export function station() {
  const prend = async (u: string, f: (s: string) => [string, string]) => { const c = new AbortController(); const m = window.setTimeout(() => c.abort(), 7000); try { const r = await fetch(u, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw new Error(String(r.status)); const [a, b] = f(await r.text()); return lire(a, b); } finally { window.clearTimeout(m); } };
  return (cours ??= (async () => {
    const cle = 'ap:tle'; try { const s = JSON.parse(sessionStorage.getItem(cle) ?? 'null') as [string, string] | null; if (s) return { e: lire(s[0], s[1]), direct: true }; } catch { /* rien en mémoire */ }
    const garde = (a: string, b: string): [string, string] => { try { sessionStorage.setItem(cle, JSON.stringify([a, b])); } catch { /* mémoire pleine */ } return [a, b]; };
    try { return { e: await prend('https://api.wheretheiss.at/v1/satellites/25544/tles', (s) => { const j = JSON.parse(s) as { line1: string; line2: string }; return garde(j.line1, j.line2); }), direct: true }; } catch { /* on essaie l'autre source */ }
    try { return { e: await prend('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=tle', (s) => { const l = s.trim().split(/\r?\n/); return garde(l[1], l[2]); }), direct: true }; } catch { cours = null; return { e: lire(...SECOURS), direct: false }; }
  })());
}
/** Point de la Terre survolé, altitude et vitesse. */
export function survol(e: Elements, t: number) { const { r, v } = e.pos(t); const g = sideral(t); const lon = ((((Math.atan2(r[1], r[0]) - g) / R + 540) % 360) + 360) % 360 - 180; const p = Math.hypot(r[0], r[1]); let la = Math.atan2(r[2], p); let N = A; for (let i = 0; i < 5; i++) { N = A / Math.sqrt(1 - E2 * Math.sin(la) ** 2); la = Math.atan2(r[2] + E2 * N * Math.sin(la), p); } return { lat: la / R, lon, alt: p / Math.cos(la) - N, kms: len(v), r }; }
/** La station est-elle au soleil, ou dans l'ombre de la Terre ? */
export function auSoleil(r: V3, t: number) { const s = vers('soleil', t); const k = len(s); const d = (r[0] * s[0] + r[1] * s[1] + r[2] * s[2]) / k; return d > 0 || Math.sqrt(Math.max(0, len(r) ** 2 - d * d)) > 6378 + d * 0.0047; }
/** Direction de la station vue d'un lieu : vecteur (est, haut, sud), hauteur, azimut et distance. */
export function vise(e: Elements, t: number, l: Lieu) { const { r } = e.pos(t); const g = sideral(t) + l.lon * R; const [sp, cp, sh, ch] = [Math.sin(l.lat * R), Math.cos(l.lat * R), Math.sin(g), Math.cos(g)]; const N = A / Math.sqrt(1 - E2 * sp * sp); const d = [r[0] - N * cp * ch, r[1] - N * cp * sh, r[2] - N * (1 - E2) * sp]; const [E, H, S] = [-sh * d[0] + ch * d[1], cp * ch * d[0] + cp * sh * d[1] + sp * d[2], sp * ch * d[0] + sp * sh * d[1] - cp * d[2]]; const k = Math.hypot(E, H, S); return { u: [E / k, H / k, S / k] as V3, haut: Math.asin(H / k) / R, az: (Math.atan2(E, -S) / R + 360) % 360, km: k, jour: auSoleil(r, t) }; }
export interface Passage { a: number; b: number; haut: number; tHaut: number; azA: number; azB: number; /** Visible à l'œil nu : ciel sombre et station au soleil. */ vu: boolean; vuA: number; vuB: number }
/** Les passages à plus de dix degrés au-dessus de l'horizon. */
export function passages(e: Elements, l: Lieu, debut: number, jours: number): Passage[] {
  const out: Passage[] = []; const h = (t: number) => vise(e, t, l).haut - 10; const fin = debut + jours * 864e5; let t = debut; let x = h(t); if (x > 0) { while (h(t) > 0) t -= 20_000; x = -1; }
  while (t < fin) { const pas = x < -25 ? 120_000 : 20_000; const y = h(t + pas); if (x < 0 && y >= 0) { const net = (i: number, j: number) => { const s = h(i) < 0; for (let k = 0; k < 14; k++) { const m = (i + j) / 2; if (h(m) < 0 === s) i = m; else j = m; } return (i + j) / 2; }; const a = net(t, t + pas); let b = t + pas; while (h(b) >= 0) b += 15_000; b = net(b - 15_000, b); let [m, tm] = [-1, a]; let [va, vb] = [0, 0]; for (let q = a; q <= b; q += 5000) { const v = vise(e, q, l); if (v.haut > m) [m, tm] = [v.haut, q]; if (v.jour && ou('soleil', q, l).haut < -5) { va ||= q; vb = q; } } out.push({ a, b, haut: m, tHaut: tm, azA: vise(e, a, l).az, azB: vise(e, b, l).az, vu: vb - va > 20_000, vuA: va, vuB: vb }); t = b + 60_000; x = h(t); continue; } t += pas; x = y; }
  return out;
}
