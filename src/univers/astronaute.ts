import * as T from 'three';
import { atelier, diode, ecoute, type Tenue } from '../lib/atelier';
import { allege } from '../lib/confort';
import type { P3 } from './maquettes';
import { lumiere, peins, tissu } from './parure';
import { antenne, avant, bassin, bras, casque, clef, cuisse, GABARITS, halos, hanche, OS, pied, plie, reperes, sangles, tibia, tronc } from './scaphandre';
import { altitude, type Terrain } from './terrain';

/** La personne en scaphandre que l'on dirige à pied : quinze pièces articulées. Une unité vaut un mètre, les pieds à zéro, le visage vers +z. */
const HANCHE = OS.cuisse + OS.tibia + OS.semelle; const [GENOU, COUDE] = [OS.cuisse, OS.bras];
/** Les pièces, dans l'ordre où la pose les place : buste, cuisses, tibias, bras, avant-bras, casque, antenne, bassin, pieds, sangles. À droite d'abord. */
const FORMES: ((q: Tenue) => T.BufferGeometry)[] = [tronc, (q) => cuisse(-1, q), (q) => cuisse(1, q), (q) => tibia(-1, q), (q) => tibia(1, q), (q) => bras(-1, q), (q) => bras(1, q), (q) => avant(-1, q), (q) => avant(1, q), casque, antenne, bassin, pied, pied, sangles]; const TIGE = 10;
export interface Pose { x: number; y: number; z: number; /** Vers où regarde le corps, 0 vers +z. */ cap: number; /** Où en est le pas, en radians. */ pas: number; /** Vitesse au sol, en m/s. */ v: number; /** De 0 (au sol) à 1 (en l'air). */ air: number; vu: boolean; /** De 0 à 1 : les jambes fléchissent avant un saut. */ appel?: number }
/** Durée de l'appel, entre la touche et le saut, en secondes. */
export const APPEL = 0.11;
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)); const lisse = (a: number, b: number, x: number) => { const k = borne((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }; const mele = (a: number, b: number, k: number) => a + (b - a) * k;
type Lueur = ReturnType<Terrain['lueur']>;
/** Une allure : longueur d'un pas, distance pendant laquelle un pied reste posé, part de course (0 en marche, 1 en course) et durée du vol entre deux appuis. */
export interface Allure { enjambee: number; portee: number; vole: number; vol: number }
/** L'allure pour une vitesse et une pesanteur. On marche jusqu'à deux mètres par seconde ; au-delà, on court, et là où l'on pèse peu chaque foulée plane plus longtemps, comme sur les films d'Apollo. */
export function allure(v: number, g: number): Allure {
  const vole = lisse(1.7, 3.2, v); const marche = 0.4 + 0.2 * v; const portee = mele(Math.min(1.12 * marche, 0.72), 0.66 + 0.16 * lisse(6, 14, v), vole);
  const enjambee = mele(marche, portee + v * borne(0.34 * Math.sqrt(3.7 / Math.max(g, 0.3)), 0.21, 0.52), vole); return { enjambee, portee, vole, vol: v > 0.1 ? Math.max(0, enjambee - portee) / v : 0 };
}
export class Astronaute {
  private m: T.Matrix4[]; private g: T.BufferGeometry[]; private q = new T.Quaternion(); private e = new T.Euler(); private un = new T.Vector3(1, 1, 1); private v = new T.Vector3(); private vus = true; private dehors = true; private forme = ''; private t: Tenue; private sourd: () => void; private r: ReturnType<typeof reperes>;
  /** Les lumières ne font qu'ajouter de l'éclat : lampes du casque, balise du dos, un bandeau par bras, la ceinture, et les jets. */
  private l: Record<'casque' | 'balise' | 'brasD' | 'brasG' | 'torse' | 'jets', Lueur>;
  /** Couleur des diodes, pour la lampe du casque. Vide sans lampes ajoutées. */
  ton: [number, number, number] | null = null;
  constructor(private s: Terrain) {
    const q = (this.t = atelier().tenue); this.r = reperes(q); this.g = FORMES.map((f) => f(q)); this.forme = clef(q); const blanc: [number, number, number] = [255, 255, 255];
    this.m = this.g.map((x, i) => s.piece(x, true, true, i === 0 || i === 9)); for (const i of [12, 13]) s.contact(this.m[i], [0, -OS.semelle, 0.05], 0.3, 0.06, s.couvert ? 0.8 : 0.5); if (s.couvert) s.contact(this.m[0], [0, 0, 0], 0.75, 1.05, 0.5);
    const h = halos(q); this.l = { casque: s.lueur(h.casque, blanc, true), balise: s.lueur(h.balise, blanc, true), brasD: s.lueur(h.bras(), blanc, true), brasG: s.lueur(h.bras(), blanc, true), torse: s.lueur(h.torse, blanc, true), jets: s.lueur(h.jets, [150, 190, 255]) };
    this.peins(); s.retire(this.m[TIGE], q.antenne === 'aucune'); this.sourd = ecoute(() => this.regle());
  }
  private peins() { const table = tissu(this.t); this.g.forEach((g) => peins(g, table)); const c = lumiere(diode()); const { jets: _, ...diodes } = this.l; Object.values(diodes).forEach((l) => l.ton(c)); this.ton = this.t.lampes ? c : null; }
  /** Change de tenue : les pièces ne se reconstruisent que si la coupe ou un module change. */
  private regle() {
    const q = atelier().tenue; if (q === this.t && !this.suitPhares) return; this.t = q; const f = clef(q);
    if (f !== this.forme) { this.forme = f; this.r = reperes(q); this.g = FORMES.map((faire, i) => { const g = faire(q); this.s.refais(this.m[i], g); return g; }); const h = halos(q); this.l.casque.refais(h.casque); this.l.balise.refais(h.balise); this.l.brasD.refais(h.bras()); this.l.brasG.refais(h.bras()); this.l.torse.refais(h.torse); this.l.jets.refais(h.jets); if (this.dehors) this.s.retire(this.m[TIGE], q.antenne === 'aucune'); }
    this.peins();
  }
  /** Les diodes suivent la couleur de l'engin : elles changent avec lui. */
  private get suitPhares() { return this.t.led === 'phares'; }
  fin() { this.sourd(); }
  /** Retire la personne et son ombre : elle est montée à bord. */
  retire(oui: boolean) { this.dehors = !oui; this.m.forEach((m, i) => this.s.retire(m, oui || (i === TIGE && this.t.antenne === 'aucune'))); this.vus = true; if (oui) Object.values(this.l).forEach((l) => l.force(0)); }
  private mets(i: number, p: T.Matrix4 | null, at: P3, rx: number, ry = 0, rz = 0) { this.m[i].compose(this.v.set(...at), this.q.setFromEuler(this.e.set(rx, ry, rz, 'YXZ')), this.un); if (p) this.m[i].premultiply(p); return this.m[i]; }
  /** Ce qui réagit au mouvement : pente, élan, réception, tête, antenne et jets. Tout se déduit de la suite des poses, donc le film le rejoue aussi. */
  private a = { t: 0, y: 0, v: 0, cap: 0, vy: 0, air: 0, av: 0, co: 0, elan: 0, vire: 0, amorti: 0, dam: 0, tombe: true, vol: 0, bat: false, dt: 0, souffle: 0, peint: 0 }; private tige = [0, 0, 0, 0]; private lien = [0, 0, 0, 0];
  /** Écart entre deux images à l'arrêt, en ms : 24 par seconde dehors. Sous un dôme, il y a bien moins à dessiner : on peut aller plus vite. */ repos = 40;
  /** Quelque chose bouge encore, même à l'arrêt : il faut redessiner. */
  get vif() {
    const { a, tige, lien } = this; const now = performance.now(); if (Math.abs(a.amorti) > 0.008 || Math.hypot(...lien) > 0.02 || (this.t.antenne !== 'aucune' && Math.hypot(...tige) > 0.012) || (this.t.balise && now % 1500 < 160 !== a.bat)) return true;
    // À l'arrêt, le corps respire : une image sur deux ou trois suffit, et aucune sur un appareil modeste.
    return this.dehors && this.vus && !allege() && now - a.peint > this.repos;
  }
  private ressent(p: Pose) {
    const { a, tige } = this; const now = performance.now(); const dt = Math.min(0.05, (now - a.t) / 1000); a.t = now; a.peint = now; if (dt < 0.001) return; a.dt = dt; a.souffle += dt; const f = (r: number) => 1 - Math.exp(-dt * r); const m = this.s.m; const [s, c] = [Math.sin(p.cap), Math.cos(p.cap)]; const g = 1 - p.air;
    const pente = (x: number, z: number) => Math.atan((altitude(m, p.x + x * 0.6, p.z + z * 0.6) - altitude(m, p.x - x * 0.6, p.z - z * 0.6)) / 1.2); a.av += (Math.max(-0.6, Math.min(0.6, pente(s, c))) * g - a.av) * f(6); a.co += (Math.max(-0.6, Math.min(0.6, pente(c, -s))) * g - a.co) * f(6);
    const pousse = Math.max(-14, Math.min(14, (p.v - a.v) / dt)); a.elan += (pousse - a.elan) * f(9); const dc = p.cap - a.cap; a.vire += (Math.max(-5, Math.min(5, Math.atan2(Math.sin(dc), Math.cos(dc)) / dt)) - a.vire) * f(8);
    // L'instant où les pieds touchent : le corps quitte l'état « en l'air », et la vitesse de chute donne la force de l'amorti.
    if (p.air > a.air + 1e-4) { if (a.tombe) a.vol = 0; a.tombe = false; a.vy = (p.y - a.y) / dt; } else if (p.air < a.air - 1e-4 && !a.tombe) { a.tombe = true; a.dam = 19 * Math.min(1, 0.25 + Math.abs(Math.max(-4, a.vy)) * 0.22); } else if (p.air > 0.9) a.vy = (p.y - a.y) / dt;
    a.vol += dt;
    // Les genoux encaissent comme un ressort freiné : ils plient en un dixième de seconde, puis se redressent sans rebond sec.
    for (let i = 0; i < 4; i++) { const h = dt / 4; a.dam += (-a.amorti * 118 - a.dam * 14.5) * h; a.amorti += a.dam * h; } const heurt = a.tombe && a.amorti > 0.2 ? a.amorti * 3 : 0;
    // L'antenne : une tige souple, qui balance après chaque à-coup.
    for (const [i, but] of [[0, -a.elan * 0.022 + a.av * -0.2], [1, a.vire * p.v * 0.006]] as const) { tige[i + 2] += (-(tige[i] - but) * 95 - tige[i + 2] * 2.6 + heurt * (i ? 0.4 : 1)) * dt; tige[i] = Math.max(-0.4, Math.min(0.4, tige[i] + tige[i + 2] * dt)); }
    // Les sangles du sac : plus lourdes et plus freinées, chaque pas les relance.
    const { lien } = this; const rythme = Math.min(1, p.v / 4) * (1 - p.air); for (const [i, but] of [[0, -a.elan * 0.03 + p.v * 0.012 + rythme * 0.16 * Math.sin(p.pas * 2) + p.air * borne(-a.vy * 0.12, -0.1, 0.5)], [1, a.vire * p.v * 0.008 + rythme * 0.1 * Math.sin(p.pas)]] as const) { lien[i + 2] += (-(lien[i] - but) * 70 - lien[i + 2] * 7 + heurt) * dt; lien[i] = borne(lien[i] + lien[i + 2] * dt, -0.7, 0.7); }
    a.y = p.y; a.v = p.v; a.cap = p.cap; a.air = p.air;
  }
  private inv = new T.Matrix4(); private but = new T.Vector3(); private sol = new T.Matrix4();
  /** Plie un membre vers un point donné dans le repère du sol, sous la personne. Rend l'écart, l'angle du haut et le pli. */
  private vise(parent: T.Matrix4, at: P3, cible: P3, l1: number, l2: number, sens: 1 | -1) { this.but.set(...cible).applyMatrix4(this.sol).applyMatrix4(this.inv.copy(parent).invert()); return plie(l1, l2, [this.but.x - at[0], this.but.y - at[1], this.but.z - at[2]], sens); }
  /**
   * Où va la cheville pendant un cycle de deux pas. `u` part de zéro quand le talon touche. À l'appui, le pied recule aussi vite que le corps avance : il ne glisse pas.
   * Rend l'avancée, la hauteur au-dessus du sol et l'angle du pied (pointe en bas si positif).
   */
  private foulee(u: number, k: number, court: number, leger: number, al: Allure): P3 {
    const cycle = 2 * al.enjambee; const { portee, vole } = al; const avant = portee * mele(0.5, 0.42, vole); const appui = portee / cycle; const arriere = avant - portee;
    if (u < appui) { const w = u / appui; const talon = -0.3 * k * (1 - lisse(0, 0.22, w)); const pointe = (0.55 + 0.25 * court) * k * lisse(0.62, 1, w); return [(avant - u * cycle) * k, 0.21 * Math.sin(pointe) + 0.09 * Math.sin(-talon), talon + pointe]; }
    const w = (u - appui) / (1 - appui); const [w2, w3] = [w * w, w * w * w]; const pente = -Math.min(1.1, cycle * (1 - appui)) * (0.28 + 0.3 * court);
    const z = (2 * w3 - 3 * w2 + 1) * arriere + (w3 - 2 * w2 + w) * pente + (3 * w2 - 2 * w3) * avant + (w3 - w2) * pente; const leve = (0.065 + (0.075 + 0.04 * leger) * vole + 0.2 * court) * Math.sin(Math.PI * w ** 0.72); const p0 = 0.55 + 0.25 * court;
    return [z * k, (leve + 0.21 * Math.sin(p0) * (1 - lisse(0, 0.5, w)) + 0.027 * lisse(0.6, 1, w)) * k, mele(p0 + 0.35 * court * Math.sin(Math.PI * Math.min(1, w * 1.6)), -0.3, lisse(0.12, 0.92, w)) * k];
  }
  place(p: Pose) {
    this.ressent(p); const Q = this.a; const { air } = p; const terre = 1 - air; const leger = borne((5 - this.s.m.g) / 3.4, 0, 1); const G = GABARITS[this.t.coupe]; const { r } = this; const hx = hanche(G);
    if (p.vu !== this.vus) { this.vus = p.vu; this.m.forEach((m, i) => this.s.montre(m, p.vu && (i !== TIGE || this.t.antenne !== 'aucune'))); }
    const al = allure(p.v, this.s.m.g); const k = lisse(0.03, 0.7, p.v) * terre; const court = lisse(6, 14, p.v); const calme = (1 - lisse(0, 0.8, p.v)) * terre; const plein = borne(p.v / 5, 0, 1);
    // En l'air : poussée jambes tendues, puis genoux groupés au sommet, puis jambes qui cherchent le sol.
    const elan = borne(Q.vy / 2.4, -1, 1); const groupe = air * (1 - Math.abs(elan) ** 1.4); const monte = air * Math.max(0, elan); const chute = air * Math.max(0, -elan); const appel = p.appel ?? 0; const flexion = Math.max(Q.amorti, appel * 0.75);
    const sw = Math.sin(p.pas); const { enjambee, portee, vole, vol } = al; const duree = portee / enjambee; const milieu = Math.PI * (0.5 + duree / 2); const charge = Math.cos(p.pas - milieu);
    // Le bassin : au plus bas quand le pied porte, au plus haut entre deux appuis. Il tourne avec la jambe qui avance et penche du côté libre.
    const souffle = Math.sin(Q.souffle * 1.55); const q0 = p.pas / Math.PI - 0.5; const q = q0 - Math.floor(q0);
    // En marche, la jambe d'appui reste presque droite et le bassin passe par-dessus, comme un pendule retourné. En course, il s'enfonce à l'appui, puis décrit une vraie parabole, plus longue quand la pesanteur est faible.
    const pendule = -0.042 * (enjambee / 0.68) ** 2 * (0.5 - 0.5 * Math.cos(2 * Math.PI * (q - duree / 2))); const arc = q < duree ? -(0.035 + 0.03 * court) * Math.sin((Math.PI * q) / duree) : 4 * Math.min(0.14, (this.s.m.g * vol * vol) / 8) * ((q - duree) / (1 - duree)) * ((1 - q) / (1 - duree));
    const envol = Math.max(0, arc) * vole * k; const rebond = mele(pendule, arc, vole) * k;
    const bas = HANCHE - 0.012 + (0.024 * (1 - vole) - 0.036 * vole - 0.03 * court) * k + rebond - 0.27 * flexion - 0.016 * calme - Math.min(0.12, Math.abs(Math.tan(Q.av)) * 0.16) * terre + calme * souffle * 0.0025; // Debout sans bouger, on porte sur une jambe, puis sur l'autre : `ap` va de -1 (droite) à 1 (gauche), et s'attarde aux deux bouts.
    const ap = calme * Math.tanh(2.4 * Math.sin(Q.souffle * 0.21 + 1.1)); const poids = ap * 0.008 + calme * Math.sin(Q.souffle * 0.43) * 0.004;
    const penche = 0.03 + 0.055 * calme + 0.05 * k * plein + 0.2 * court * terre + Q.av * 0.42 + borne(Q.elan * 0.016, -0.2, 0.15) * terre + 0.36 * flexion + groupe * 0.14 + monte * 0.04; const cote = -Q.co * 0.35 - Q.vire * Math.min(1, p.v / 8) * 0.025; const lacet = -(0.13 + 0.05 * court) * sw * k;
    this.sol.compose(this.v.set(p.x, p.y, p.z), this.q.setFromEuler(this.e.set(0, p.cap, 0, 'YXZ')), this.un);
    const b0 = this.mets(11, this.sol, [0.026 * charge * k * (1 - 0.45 * vole) + poids + 0.024 * ap, bas, -0.09 * flexion - 0.03 * k], penche * 0.55, lacet + 0.07 * ap, 0.045 * charge * k + cote * 0.6 + poids * 1.5 + 0.035 * ap);
    const t = this.mets(0, b0, [0, OS.taille, 0], penche * 0.45 + 0.02 * k * Math.sin(p.pas * 2 - 0.6) + calme * souffle * 0.007, -lacet * 1.75 - 0.04 * Math.sin(p.pas - 0.3) * k - 0.1 * ap, -0.05 * charge * k + cote * 0.4 - poids * 1.5 - 0.055 * ap);
    for (const [n, d] of [[0, -1], [1, 1]] as const) {
      const tour = (p.pas - (d > 0 ? 0.5 : 1.5) * Math.PI) / (2 * Math.PI); const u = tour - Math.floor(tour); const [fz, fy, fa] = this.foulee(u, k, court, leger, al);
      // Le pied suit la pente sous lui, et en l'air les deux jambes ne font pas la même chose.
      const sol = (fz * Math.tan(Q.av) + d * hx * Math.tan(Q.co)) * terre; const [vz, vy] = [d > 0 ? -0.1 * groupe - 0.16 * monte + 0.1 * chute : 0.2 * groupe - 0.05 * monte + 0.05 * chute, (d > 0 ? 0.17 : 0.27) * groupe - 0.02 * monte];
      const libre = calme * (1 - d * ap) * 0.5; const at: P3 = [d * hx, -0.02, 0]; const cible: P3 = [d * (hx * (1 - 0.18 * k) + 0.012 + 0.018 * calme + 0.022 * libre + 0.03 * flexion + 0.02 * groupe), OS.semelle + fy + sol + vy + envol, fz + vz + calme * (d > 0 ? 0.015 : -0.015) + 0.075 * libre];
      const [zc, xc, kc] = this.vise(b0, at, cible, OS.cuisse, OS.tibia, 1); const cu = this.membre(1 + n, b0, at, xc, zc); const ti = this.membre(3 + n, cu, [0, -GENOU, 0], kc, 0);
      this.v.set(0, -OS.tibia, 0).applyMatrix4(ti); this.but.copy(this.v); this.m[12 + n].compose(this.but, this.q.setFromEuler(this.e.set(fa - Q.av * terre + 0.5 * monte + 0.16 * groupe - 0.12 * chute, p.cap + d * (0.1 + 0.17 * calme + 0.08 * libre), Q.co * terre, 'YXZ')), this.un);
      // Le bras balance à l'opposé de la jambe du même côté, et l'avant-bras arrive un peu après lui.
      const s1 = d * Math.sin(p.pas - 0.15); const s2 = d * Math.sin(p.pas - 0.75); const ampl = (0.13 + 0.23 * plein + 0.14 * court) * k; const respire = calme * souffle * 0.012;
      const b = this.mets(5 + n, t, [d * r.epaule[0], r.epaule[1] + calme * souffle * 0.0025, 0], s1 * ampl - 0.1 - 0.07 * calme - 0.06 * d * ap - penche * 0.45 - 0.02 * court * terre + 0.45 * appel - 0.75 * monte - 0.35 * groupe - 0.25 * chute - 0.3 * Q.amorti, -d * s1 * 0.12 * k - d * 0.16 * calme, d * (0.17 - 0.035 * calme + 0.04 * k + 0.12 * monte + 0.42 * groupe + 0.55 * chute + 0.3 * Q.amorti) + respire * d);
      this.mets(7 + n, b, [0, -COUDE, 0], -0.3 - 0.22 * k * plein - 0.72 * court * terre + s2 * (0.18 + 0.1 * court) * k - 0.3 * groupe - 0.15 * chute - 0.3 * flexion - (0.2 + 0.08 * d * ap) * calme + respire, -d * 0.3 * calme, -d * 0.1);
    }
    // La tête garde le regard droit : elle rend ce que le bassin et le buste ont pris.
    this.mets(9, t, r.cou, -penche * 0.62 + 0.014 * k * Math.sin(p.pas * 2 - 1.2) + 0.1 * flexion, lacet * 0.75 + 0.04 * Math.sin(p.pas - 0.3) * k + borne(Q.vire * 0.09, -0.3, 0.3) + calme * Math.sin(Q.souffle * 0.31) * 0.05 + 0.04 * ap, -cote * 0.5); this.mets(TIGE, t, r.antenne, -0.05 + this.tige[0], 0, this.tige[1]); this.mets(14, t, r.sangle, this.lien[0] - penche * 0.6, 0, this.lien[1]);
    this.eclaire(p, t);
  }
  /** Un os de jambe : l'écart sur le côté d'abord, puis l'angle du pas. */
  private membre(i: number, p: T.Matrix4, at: P3, rx: number, rz: number) { return this.m[i].compose(this.v.set(...at), this.q.setFromEuler(this.e.set(rx, 0, rz, 'ZXY')), this.un).premultiply(p); }
  /** Allume les lumières de la tenue, et le propulseur pendant la montée d'un saut. */
  private eclaire(p: Pose, t: T.Matrix4) {
    const { lampes, balise, lumiere: led, jetpack } = this.t; const { l } = this; const Q = this.a; const now = performance.now(); Q.bat = now % 1500 < 160; const on = p.vu ? 1.3 : 0; const bat = led === 'pulse' ? 0.55 + 0.45 * Math.sin(now / 420) : 1;
    l.casque.pose.copy(this.m[9]); l.casque.force(lampes ? on : 0); l.balise.pose.copy(t).multiply(new T.Matrix4().makeTranslation(...this.r.balise)); l.balise.force(balise ? on * (Q.bat ? 1.5 : 0.08) : 0);
    l.brasD.pose.copy(this.m[5]); l.brasG.pose.copy(this.m[6]); l.torse.pose.copy(t); for (const x of [l.brasD, l.brasG]) x.force(led === 'aucun' ? 0 : on * bat); l.torse.force(led === 'contour' || led === 'pulse' ? on * bat : 0);
    const jet = p.vu && jetpack && !Q.tombe && p.air > 0.05 ? Math.max(0, 1 - Q.vol / 1.1) : 0; l.jets.pose.copy(t); l.jets.force(jet * 0.6);
    // Le gaz sort froid et s'écarte aussitôt : quelques grains brillants sous chaque tuyère.
    if (jet > 0.15 && Math.random() < 0.7) for (const j of this.r.jets) { const w = this.v.set(...j).applyMatrix4(t); this.s.grainDe(this.s.temps, [w.x, w.y - 0.05, w.z], [(Math.random() - 0.5) * 0.9, -2.2 - Math.random() * 1.6, (Math.random() - 0.5) * 0.9], 0.45, 0.035); }
  }
}
