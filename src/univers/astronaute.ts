import * as T from 'three';
import { atelier, diode, ecoute, type Tenue } from '../lib/atelier';
import type { P3 } from './maquettes';
import { lumiere, peins, tissu } from './parure';
import { antenne, avant, bassin, bras, casque, clef, cuisse, GABARITS, halos, hanche, OS, pied, reperes, sangles, tibia, tronc } from './scaphandre';
import { altitude, type Terrain } from './terrain';

/** La personne en scaphandre que l'on dirige à pied : quinze pièces articulées. Une unité vaut un mètre, les pieds à zéro, le visage vers +z. */
const HANCHE = OS.cuisse + OS.tibia + OS.semelle; const [GENOU, COUDE] = [OS.cuisse, OS.bras];
/** Les pièces, dans l'ordre où la pose les place : buste, cuisses, tibias, bras, avant-bras, casque, antenne, bassin, pieds, sangles. À droite d'abord. */
const FORMES: ((q: Tenue) => T.BufferGeometry)[] = [tronc, (q) => cuisse(-1, q), (q) => cuisse(1, q), (q) => tibia(-1, q), (q) => tibia(1, q), (q) => bras(-1, q), (q) => bras(1, q), (q) => avant(-1, q), (q) => avant(1, q), casque, antenne, bassin, pied, pied, sangles]; const TIGE = 10;
export interface Pose { x: number; y: number; z: number; /** Vers où regarde le corps, 0 vers +z. */ cap: number; /** Où en est le pas, en radians. */ pas: number; /** Vitesse au sol, en m/s. */ v: number; /** De 0 (au sol) à 1 (en l'air). */ air: number; vu: boolean }
type Lueur = ReturnType<Terrain['lueur']>;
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
  private a = { t: 0, y: 0, v: 0, cap: 0, vy: 0, air: 0, av: 0, co: 0, elan: 0, vire: 0, amorti: 0, tombe: true, vol: 0, bat: false }; private tige = [0, 0, 0, 0];
  /** Quelque chose bouge encore, même à l'arrêt : il faut redessiner. */
  get vif() { const { a, tige } = this; return a.amorti > 0.01 || (this.t.antenne !== 'aucune' && Math.hypot(...tige) > 0.012) || (this.t.balise && performance.now() % 1500 < 160 !== a.bat); }
  private ressent(p: Pose) {
    const { a, tige } = this; const now = performance.now(); const dt = Math.min(0.05, (now - a.t) / 1000); a.t = now; if (dt < 0.001) return; const f = (r: number) => 1 - Math.exp(-dt * r); const m = this.s.m; const [s, c] = [Math.sin(p.cap), Math.cos(p.cap)]; const g = 1 - p.air;
    const pente = (x: number, z: number) => Math.atan((altitude(m, p.x + x * 0.6, p.z + z * 0.6) - altitude(m, p.x - x * 0.6, p.z - z * 0.6)) / 1.2); a.av += (Math.max(-0.6, Math.min(0.6, pente(s, c))) * g - a.av) * f(6); a.co += (Math.max(-0.6, Math.min(0.6, pente(c, -s))) * g - a.co) * f(6);
    const pousse = Math.max(-14, Math.min(14, (p.v - a.v) / dt)); a.elan += (pousse - a.elan) * f(9); const dc = p.cap - a.cap; a.vire += (Math.max(-5, Math.min(5, Math.atan2(Math.sin(dc), Math.cos(dc)) / dt)) - a.vire) * f(8);
    // L'instant où les pieds touchent : le corps quitte l'état « en l'air », et la vitesse de chute donne la force de l'amorti.
    if (p.air > a.air + 1e-4) { if (a.tombe) a.vol = 0; a.tombe = false; a.vy = (p.y - a.y) / dt; } else if (p.air < a.air - 1e-4 && !a.tombe) { a.tombe = true; a.amorti = Math.min(1, 0.25 + Math.abs(Math.max(-4, a.vy)) * 0.22); } else if (p.air > 0.9) a.vy = (p.y - a.y) / dt;
    a.vol += dt; a.amorti *= Math.exp(-dt * 6.5); const heurt = a.tombe && a.amorti > 0.2 ? a.amorti * 3 : 0;
    // L'antenne : une tige souple, qui balance après chaque à-coup.
    for (const [i, but] of [[0, -a.elan * 0.022 + a.av * -0.2], [1, a.vire * p.v * 0.006]] as const) { tige[i + 2] += (-(tige[i] - but) * 95 - tige[i + 2] * 2.6 + heurt * (i ? 0.4 : 1)) * dt; tige[i] = Math.max(-0.4, Math.min(0.4, tige[i] + tige[i + 2] * dt)); }
    a.y = p.y; a.v = p.v; a.cap = p.cap; a.air = p.air;
  }
  place(p: Pose) {
    this.ressent(p); const Q = this.a; const plie = 0.7 * Q.amorti; const leger = Math.max(0, Math.min(1, (5 - this.s.m.g) / 3.4)); const incline = Q.av * 0.4 + Math.max(-0.12, Math.min(0.16, Q.elan * 0.014)); const cote = -Q.co * 0.4 - Q.vire * Math.min(1, p.v / 8) * 0.02;
    if (p.vu !== this.vus) { this.vus = p.vu; this.m.forEach((m, i) => this.s.montre(m, p.vu && (i !== TIGE || this.t.antenne !== 'aucune'))); }
    const k = Math.min(1, p.v / 5) * (1 - p.air); const court = Math.min(1, Math.max(0, p.v - 5) / 10) * (1 - p.air); const A = 0.52 * k + 0.32 * court; const { air } = p; const s = Math.sin(p.pas); const c = Math.cos(p.pas);
    // Le bassin descend quand les jambes s'écartent, et le buste se penche dans l'effort.
    const bas = HANCHE - (1 - Math.cos(A * Math.abs(s))) * 0.8 - 0.012 + (court * 0.09 + leger * (0.045 * k + 0.13 * court)) * Math.abs(c) - air * 0.02 - (1 - Math.cos(plie)) * 0.92;
    const G = GABARITS[this.t.coupe]; const { r } = this; const hx = hanche(G);
    const b0 = this.mets(11, null, [p.x, p.y + bas, p.z], 0.05 + 0.07 * k + 0.17 * court + air * 0.1 + incline + 0.32 * Q.amorti, p.cap + s * 0.06 * k, c * 0.025 * k + cote); const t = this.mets(0, b0, [0, OS.taille, 0], 0);
    for (const [n, d] of [[0, -1], [1, 1]] as const) {
      const f = d * s; const lever = Math.max(0, -d * c); const cu = this.mets(1 + n, b0, [d * hx, -0.02, 0], -f * A - 0.05 * k - 0.16 * court - air * (0.42 + d * 0.16) - incline - 0.32 * Q.amorti - plie, 0, d * 0.035 - cote); const ti = this.mets(3 + n, cu, [0, -GENOU, 0], 0.06 + lever * (0.75 * k + 0.75 * court) + Math.max(0, -f) * 0.25 * k + air * (0.75 + d * 0.2) + plie * 2); this.mets(12 + n, ti, [0, -OS.tibia, 0], 0);
      const b = this.mets(5 + n, t, [d * r.epaule[0], r.epaule[1], 0], f * A * 0.85 - 0.12 - air * 0.45 - 0.35 * Q.amorti, 0, d * (0.2 + 0.05 * k + air * 0.5 + 0.3 * Q.amorti)); this.mets(7 + n, b, [0, -COUDE, 0], -0.32 - 0.25 * k - 0.6 * court - Math.max(0, -f) * 0.3 * k - air * 0.35, 0, -d * 0.1);
    }
    this.mets(9, t, r.cou, -incline * 0.6 - 0.1 * court + 0.022 * k * Math.sin(p.pas * 2) + 0.14 * Q.amorti, Math.max(-0.3, Math.min(0.3, Q.vire * 0.09)), -cote * 0.5); this.mets(TIGE, t, r.antenne, -0.05 + this.tige[0], 0, this.tige[1]); this.mets(14, t, r.sangle, this.tige[0] * 0.8, 0, this.tige[1] * 0.8);
    this.eclaire(p, t);
  }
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
