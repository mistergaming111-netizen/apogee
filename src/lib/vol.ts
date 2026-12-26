import type { Etage, Lanceur } from './lanceurs';

/**
 * Montée en orbite : un vrai problème à deux dimensions.
 * Gravité en 1/r², atmosphère exponentielle, traînée, poussée qui grandit avec l'altitude, étages largués un par un.
 */
export const RT = 6_371_000;
export const GM = 3.986004418e14;
const G0 = 9.80665;
export interface Vol {
  l: Lanceur; load: number; t: number;
  /** Rayon, angle parcouru, vitesses verticale et horizontale. */
  r: number; th: number; vr: number; vt: number;
  /** Assiette, en radians au-dessus de l'horizon. */
  pitch: number;
  stage: number; prop: number; bprop: number; boost: boolean; coiffe: boolean;
  /** Moteurs : allumés, à sec, ou coupés pour de bon. */
  on: boolean; dry: boolean; cut: boolean;
  throttle: number; acc: number; q: number; qmax: number; heat: number;
  end: '' | 'crash' | 'rupture' | 'orbite' | 'espace' | 'retombe';
  log: { t: number; key: string }[];
}
export function newVol(l: Lanceur, load: number): Vol {
  return { l, load, t: 0, r: RT, th: 0, vr: 0, vt: 465 * Math.cos((l.lat * Math.PI) / 180), pitch: Math.PI / 2, stage: 0, prop: l.stages[0].prop, bprop: l.boost?.prop ?? 0, boost: !!l.boost, coiffe: l.coiffe > 0, on: true, dry: false, cut: false, throttle: 1, acc: 0, q: 0, qmax: 0, heat: 0, end: '', log: [{ t: 0, key: 'go' }] };
}
export const spin = (v: Vol) => 465 * Math.cos((v.l.lat * Math.PI) / 180);
export const alt = (v: Vol) => v.r - RT;
/** Vitesse par rapport au sol, celle qu'annoncent les directs. */
export const ground = (v: Vol) => Math.hypot(v.vr, v.vt - spin(v) * (v.r / RT));
export const rho = (h: number) => 1.225 * Math.exp(-h / (h < 11_000 ? 8_600 : h < 25_000 ? 7_400 : 7_000));
export function mass(v: Vol) {
  let m = v.load + (v.coiffe ? v.l.coiffe : 0) + v.prop + v.l.stages[v.stage].dry;
  for (let i = v.stage + 1; i < v.l.stages.length; i++) m += v.l.stages[i].dry + v.l.stages[i].prop;
  if (v.boost && v.l.boost) m += v.l.boost.n * (v.l.boost.dry + v.bprop);
  return m;
}
/** Points le plus haut et le plus bas de l'orbite actuelle, en mètres au-dessus du sol. */
export function orbite(v: Vol) {
  const e = (v.vr ** 2 + v.vt ** 2) / 2 - GM / v.r;
  const h = v.r * v.vt;
  const ec = Math.sqrt(Math.max(0, 1 + (2 * e * h * h) / GM ** 2));
  const p = (h * h) / GM;
  return { peri: p / (1 + ec) - RT, apo: ec < 1 ? p / (1 - ec) - RT : Infinity, ec };
}
/** Assiette conseillée : basculement progressif dans l'air, puis guidage vers l'altitude visée. */
export function guide(v: Vol, target: number, sub = false): number {
  const h = alt(v);
  const D = Math.PI / 180;
  if (sub) return (90 - Math.min(52, Math.max(0, (v.t - 14) * 0.62))) * D;
  if (h < 700 && v.t < 25) return Math.PI / 2;
  const twr = (v.l.stages[0].sl + (v.l.boost ? v.l.boost.n * v.l.boost.sl : 0)) * 1000 / G0 / (massAt0(v));
  // Un lanceur surpuissant se couche plus vite, sinon il monte bien au-delà de l'orbite visée.
  const shape = 90 - (v.l.id === 'falconheavy' ? 87 : 76) * Math.min(1, Math.max(0, h - 500) / 72_000) ** (v.l.id === 'falconheavy' ? 0.36 : twr > 1.45 ? 0.5 : 0.44);
  if (h < 58_000) return shape * D;
  const s = v.l.stages[v.stage];
  const a = Math.max(3, Math.min(v.stage ? 3 * G0 : 4 * G0, (s.vac * 1000 * s.n) / mass(v)));
  const vo = Math.sqrt(GM / (RT + target));
  // Durée de combustion restante, avec la masse qui diminue.
  const need = Math.max(20, vo - v.vt);
  if (v.stage < v.l.stages.length - 1) target += marge(v.l, v.load, target);
  const ve = s.isp * G0;
  const tgo = Math.max(12, (ve / a) * (1 - Math.exp(-need / ve)) * 1.03);
  const av = (6 * (target - h)) / tgo ** 2 - (4 * v.vr) / tgo;
  const up = av + GM / v.r ** 2 - v.vt ** 2 / v.r;
  const g = Math.asin(Math.max(-0.35, Math.min(0.85, up / a)));
  const k = Math.min(1, (h - 58_000) / 22_000);
  return shape * D * (1 - k) + g * k;
}
/**
 * Un étage supérieur peu puissant met longtemps à finir : il lui faut de la hauteur d'avance, sinon il retombe dans l'air.
 * On vole donc la montée plusieurs fois à l'avance, et on garde la marge qui donne l'orbite la plus ronde.
 */
const marges = new Map<string, number>();
function marge(l: Lanceur, load: number, target: number): number {
  const cle = `${l.id}|${load}|${target}`;
  const deja = marges.get(cle);
  if (deja !== undefined) return deja;
  let [mieux, choix] = [Infinity, 0];
  for (const m of [0, 25_000, 50_000, 80_000, 120_000, 170_000, 230_000, 300_000, 400_000, 520_000]) {
    marges.set(cle, m);
    const v = newVol(l, load);
    let o = orbite(v);
    for (let i = 0; i < 8_000 && !v.end; i++) {
      v.pitch = guide(v, target);
      step(v, 0.2);
      if (mustSeparate(v)) separate(v);
      if (v.coiffe && alt(v) > 110_000) dropCoiffe(v);
      if (i % 5 === 0) { o = orbite(v); if (o.peri > target - 15_000 || (v.dry && v.stage === l.stages.length - 1)) break; }
    }
    const ecart = v.end || o.peri < 140_000 ? 1e12 - o.peri : o.apo - o.peri;
    if (ecart < mieux) { mieux = ecart; choix = m; }
    if (ecart < 90_000) break;
  }
  marges.set(cle, choix);
  return choix;
}
const mem = new WeakMap<Lanceur, number>();
function massAt0(v: Vol) {
  let m = mem.get(v.l);
  if (!m) { m = v.l.stages.reduce((a, s) => a + s.dry + s.prop, v.load) + (v.l.boost ? v.l.boost.n * (v.l.boost.dry + v.l.boost.prop) : 0); mem.set(v.l, m); }
  return m;
}
const push = (s: Etage, h: number) => { const k = Math.min(1, rho(h) / 1.225); return { F: (s.vac + (s.sl - s.vac) * k) * 1000 * s.n, I: s.isp + (s.isp0 - s.isp) * k }; };
/** Fait avancer la fusée de `dt` secondes. Les séparations sont décidées dehors. */
export function step(v: Vol, dt: number) {
  if (v.end) return;
  const h = alt(v);
  const m = mass(v);
  let F = 0;
  if (v.on && !v.cut) {
    const s = v.l.stages[v.stage];
    const p = push(s, h);
    const attend = !!v.l.tard && v.boost && !!v.l.boost && v.bprop > v.l.boost.prop * 0.06;
    // Au-delà de 4 g, ou de 3 g pour un étage supérieur, les moteurs réduisent.
    let bf = 0;
    if (v.boost && v.l.boost && v.bprop > 0) { const b = push(v.l.boost, h); bf = b.F; v.bprop = Math.max(0, v.bprop - (b.F / v.l.boost.n / (b.I * G0)) * dt); }
    v.throttle = Math.max(v.stage ? 0.12 : 0.35, Math.min(1, ((v.stage ? 3 : 4) * G0 * m - bf) / p.F));
    // Un cœur à carburant liquide se ménage tant que ses propulseurs jumeaux poussent.
    if (v.boost && v.l.id === 'falconheavy' && v.t > 25) v.throttle = Math.min(v.throttle, 0.55);
    const f = attend ? 0 : p.F * v.throttle;
    const use = (f / (p.I * G0)) * dt;
    if (v.prop > use) { v.prop -= use; F = f + bf; } else { v.prop = 0; v.on = false; v.dry = true; F = bf; }
  }
  const air = v.vt - spin(v) * (v.r / RT);
  const sp = Math.hypot(v.vr, air);
  const ro = rho(h);
  v.q = 0.5 * ro * sp * sp;
  v.qmax = Math.max(v.qmax, v.q);
  const d = Math.max(v.l.stages[0].d, v.l.boost ? v.l.boost.d * 1.6 : 0);
  const mach = sp / 300;
  const cd = mach < 0.8 ? 0.25 : mach < 1.3 ? 0.5 : 0.28;
  const D = v.q * cd * Math.PI * (d / 2) ** 2;
  const ax = (F * Math.cos(v.pitch) - (sp ? (D * air) / sp : 0)) / m;
  const ay = (F * Math.sin(v.pitch) - (sp ? (D * v.vr) / sp : 0)) / m;
  v.acc = Math.hypot(ax, ay) / G0;
  v.vr += (ay - GM / v.r ** 2 + v.vt ** 2 / v.r) * dt;
  v.vt += (ax - (v.vr * v.vt) / v.r) * dt;
  v.r += v.vr * dt;
  v.th += (v.vt / v.r) * dt;
  v.t += dt;
  if (v.r < RT) { if (v.t < 3) { v.r = RT; v.vr = Math.max(0, v.vr); } else { v.r = RT; v.end = 'crash'; } }
  // Trop de travers dans l'air dense : la fusée se casse en deux.
  const slip = sp > 60 ? Math.abs(Math.atan2(v.vr, air) - v.pitch) : 0;
  v.heat = Math.min(2, (v.q * slip) / 6_500);
  if (v.heat > 1.6 && v.t > 20) v.end = 'rupture';
}
/** Largue ce qui est vide. Rend le nom de ce qui part. */
export function separate(v: Vol): 'boost' | 'stage' | null {
  if (v.boost && v.bprop <= 0) { v.boost = false; v.log.push({ t: v.t, key: 'boost' }); return 'boost'; }
  if (v.dry && v.stage < v.l.stages.length - 1) { v.stage++; v.prop = v.l.stages[v.stage].prop; v.dry = false; v.on = true; v.log.push({ t: v.t, key: 'stage' }); return 'stage'; }
  return null;
}
export const mustSeparate = (v: Vol) => (v.boost && v.bprop <= 0) || (v.dry && v.stage < v.l.stages.length - 1);
export function dropCoiffe(v: Vol) { v.coiffe = false; v.log.push({ t: v.t, key: 'coiffe' }); }
