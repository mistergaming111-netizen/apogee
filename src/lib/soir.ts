import { AU_KM, dayOf, len, lune, state, sub, type BodyId, type V3 } from './orbites';

/** Le ciel vu d'un point de la Terre : hauteur et direction des astres, heures de lever et de coucher. */
const R = Math.PI / 180; const OB = 23.4392911 * R; const rot = ([x, y, z]: V3): V3 => [x, y * Math.cos(OB) - z * Math.sin(OB), y * Math.sin(OB) + z * Math.cos(OB)];
export interface Lieu { lat: number; lon: number }
/** Temps sidéral de Greenwich, en radians. */
export const sideral = (t: number) => { const d = dayOf(t); return ((((280.46061837 + 360.98564736629 * d) % 360) + 360) % 360) * R; };
/** Même angle, ramené à l'équinoxe de 2000 des catalogues d'étoiles. */
export const sid0 = (t: number) => sideral(t) - 0.0128 * R * (dayOf(t) / 365.25);
export type Astre0 = BodyId | 'soleil' | 'lune';
/** Direction et distance (km) d'un astre vu du centre de la Terre, dans le repère de l'équateur. */
export function vers(id: Astre0, t: number): V3 { const d = dayOf(t) + 0.0008; if (id === 'lune') return rot(lune(d)); const e = state('terre', d).r; const p = id === 'soleil' ? ([0, 0, 0] as V3) : state(id, d).r; let v = sub(p, e); if (id !== 'soleil') v = sub(state(id, d - len(v) * 0.0057755).r, e); return rot(v.map((x) => x * AU_KM) as V3); }
/** Matrice qui passe de l'équateur au ciel du lieu : est, haut, sud. */
export function repere(t: number, l: Lieu, sid = sid0(t)) { const h = sid + l.lon * R; const [sh, ch, sp, cp] = [Math.sin(h), Math.cos(h), Math.sin(l.lat * R), Math.cos(l.lat * R)]; return [[-sh, ch, 0], [cp * ch, cp * sh, sp], [sp * ch, sp * sh, -cp]] as [V3, V3, V3]; }
export const tourne = (m: [V3, V3, V3], v: V3): V3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3;
/** Où est l'astre dans le ciel : vecteur unitaire (est, haut, sud), hauteur et azimut en degrés. */
export function ou(id: Astre0, t: number, l: Lieu) { const v = tourne(repere(t, l), vers(id, t)); if (id === 'lune') v[1] -= 6371; const k = len(v); const u = v.map((x) => x / k) as V3; return { u, km: k, haut: Math.asin(u[1]) / R, az: azimut(u) }; }
export const azimut = (u: V3) => (Math.atan2(u[0], -u[2]) / R + 360) % 360;
export const vecteur = (ra: number, de: number): V3 => [Math.cos(de * R) * Math.cos(ra * R), Math.cos(de * R) * Math.sin(ra * R), Math.sin(de * R)];
/** Les moments où un astre franchit une hauteur, entre deux instants. */
export function franchit(id: Astre0, l: Lieu, a: number, b: number, seuil: number) { const out: { t: number; monte: boolean }[] = []; const f = (t: number) => ou(id, t, l).haut - seuil; const pas = 10 * 60_000; let x = f(a); for (let t = a; t < b; t += pas) { const y = f(t + pas); if (x < 0 !== y < 0) { let [i, j] = [t, t + pas]; for (let k = 0; k < 12; k++) { const m = (i + j) / 2; if (f(m) < 0 === x < 0) i = m; else j = m; } out.push({ t: (i + j) / 2, monte: y > 0 }); } x = y; } return out; }
/** Part éclairée d'une planète ou de la Lune, et éclat apparent. */
export function eclat(id: Astre0, t: number) {
  const v = vers(id, t); const s = vers('soleil', t); const w = sub(s, v); const [d, r] = [len(v), len(w)]; const i = Math.acos(Math.max(-1, Math.min(1, -(v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / d / r))); const g = i / R; const part = (1 + Math.cos(i)) / 2; const q = 5 * Math.log10((d / AU_KM) * (r / AU_KM));
  const m = id === 'soleil' ? -26.7 : id === 'lune' ? -12.7 + 0.026 * g + 4e-9 * g ** 4 : id === 'mercure' ? -0.6 + q + 0.0498 * g - 0.000488 * g * g + 3.02e-6 * g ** 3 : id === 'venus' ? -4.47 + q + 0.0103 * g + 5.7e-5 * g * g + 1.3e-7 * g ** 3 : id === 'mars' ? -1.52 + q + 0.016 * g : id === 'jupiter' ? -9.4 + q + 0.005 * g : id === 'saturne' ? -9.3 + q + 0.04 * g : id === 'uranus' ? -7.19 + q : -6.87 + q; return { part, m, d };
}
/** Décalage horaire d'un fuseau, en millisecondes. */
export function decalage(tz: string, t: number) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(t).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(t / 1000) * 1000; }
/** Le midi qui précède, à l'heure du lieu : une nuit va de midi à midi. */
export function midi(tz: string, t: number) { const k = decalage(tz, t); const loc = t + k; const j = Math.floor((loc - 43_200_000) / 86_400_000) * 86_400_000 + 43_200_000; return j - decalage(tz, j - k); }
/** Pluies d'étoiles filantes : nom français, nom anglais, mois, jour, nombre par heure, radiant. */
export const PLUIES: [string, string, number, number, number, string][] = [['Quadrantides', 'Quadrantids', 1, 3, 110, 'Boo'], ['Lyrides', 'Lyrids', 4, 22, 18, 'Lyr'], ['Êta aquarides', 'Eta Aquariids', 5, 6, 50, 'Aqr'], ['Perséides', 'Perseids', 8, 12, 100, 'Per'], ['Orionides', 'Orionids', 10, 21, 20, 'Ori'], ['Léonides', 'Leonids', 11, 17, 15, 'Leo'], ['Géminides', 'Geminids', 12, 14, 150, 'Gem'], ['Ursides', 'Ursids', 12, 22, 10, 'UMi']];
export function pluie(t: number) { const an = new Date(t).getUTCFullYear(); return PLUIES.flatMap((p) => [an, an + 1].map((y) => ({ p, t: Date.UTC(y, p[2] - 1, p[3], 22) }))).filter((x) => x.t > t - 36e5 * 20).sort((a, b) => a.t - b.t)[0]; }
