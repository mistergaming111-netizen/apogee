import { part, poursuit, Suivi } from './suivi';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { accelere, accorde, atelier, CAISSES, diode, ecoute, EFFET, LUEURS, nuance, surMonde, type Modele, type Monde } from '../lib/atelier';
import { moteur, type SonEngin } from '../lib/moteurs';
import { Conduite, FICHES } from '../lib/conduite';
import { cogne } from '../lib/effets';
import { vibre } from '../lib/manette';
import { engin, formeEngin, type Pieces, type Train } from './flotte';
import { chargeGreffes, surGreffes } from './greffes';
import { lumiere, peins, tissu, VERRE, type Peinture } from './parure';
import { assis, clef } from './scaphandre';
import { altitude, type Terrain } from './terrain';

/** L'engin que l'on conduit : sa physique, ses pièces à l'écran, sa caméra, sa poussière et son bruit. La page Rover et la marche au sol partagent le même. */
type P3 = [number, number, number];
/** Parmi les machines posées sur un monde, celle qui se conduit. */
export const CONDUIT: Record<string, number> = { lune: 1, mars: 0 };
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const cale = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Distance à laquelle on peut monter. */
export const PORTEE = 3.9;
/** Les tuyères crachent dans l'axe : un cône creux, vif à la base. */
const flamme = (l: P3[], k: number) => mergeGeometries(l.map(([x, y, z]) => new T.CylinderGeometry(0.012, 0.052 * k, 0.75 * k, 20, 1, true).rotateX(-H).translate(x, y, z - 0.375 * k)))!;
/** Le cône de lumière que la poussière soulevée rend visible devant les deux premiers phares. */
const faisceau = (l: P3[]) => mergeGeometries(l.slice(0, 2).map(([x, y, z]) => new T.CylinderGeometry(1.15, 0.05, 5, 36, 6, true).translate(0, 2.5, 0).rotateX(Math.PI / 2 + 0.1).translate(x, y, z)))!;
const H = Math.PI / 2;
/** Atelier ouvert, il ne reste qu'une partie de l'image : de combien reculer pour que le sujet y tienne. */
export const reculAtelier = (c: HTMLElement, personne: boolean) => { const [w, h] = [c.clientWidth, Math.max(1, c.clientHeight)]; const libre = w < 640 ? w / (h * 0.46) : (w - 388) / h; return borne((personne ? 0.5 : 1.15) / Math.max(0.2, libre), 1, 2.1); };

/** Passe en douceur d'une caméra à l'autre : on retient l'ancienne, et la nouvelle prend le dessus en une demi-seconde. */
export class Fondu {
  private k = 1; private a = [0, 0, 0, 0, 0, 0];
  lance(e: Terrain) { this.a = [e.x, e.sol + e.haut, e.z, e.yaw, e.pitch, e.penche]; this.k = 0; }
  get actif() { return this.k < 1; }
  /** Place la caméra entre les deux. Rend de quoi remettre la vraie, à appeler après le dessin. */
  pose(e: Terrain, dt: number, duree = 0.5): () => void {
    if (this.k >= 1) return () => undefined; this.k = Math.min(1, this.k + dt / duree); const q = this.k * this.k * (3 - 2 * this.k); const v = { x: e.x, z: e.z, sol: e.sol, haut: e.haut, yaw: e.yaw, pitch: e.pitch, penche: e.penche };
    const [x, y, z, yaw, pitch, penche] = this.a; const m = (a: number, b: number) => a + (b - a) * q; e.x = m(x, v.x); e.z = m(z, v.z); e.sol = altitude(e.m, e.x, e.z); e.haut = Math.max(0.4, m(y, v.sol + v.haut) - e.sol); e.yaw = yaw + cale(v.yaw - yaw) * q; e.pitch = m(pitch, v.pitch); e.penche = m(penche, v.penche);
    return () => { Object.assign(e, v); };
  }
}

export class Engin {
  readonly r: Conduite; /** Regard du conducteur autour de l'engin, et distance de la caméra. */ oy = 0; op = 0; loin = 7.4; /** Vue depuis le siège. */ siege = false; /** Quelqu'un tourne la caméra : elle ne se recentre pas. */ tenu = false;
  /** Phares demandés, et leur force du moment. */ allume = false; phares = 0; /** Secondes passées retourné. */ couche = 0; /** Repère de la carte qui suit l'engin. */ repere?: { x: number; z: number };
  /** L'engin affiché, sa forme et sa peinture du moment. */ modele: Modele; private p: Pieces; private caisse!: T.Matrix4; private roues: T.Matrix4[] = []; /** Bras de suspension et porte-moyeu de chaque roue. */ private bras: T.Matrix4[] = []; private portes: T.Matrix4[] = []; private chaine: T.Matrix4 | null = null; private pilote: T.Matrix4 | null = null; private corps?: T.BufferGeometry; private forme = ''; private vu = ''; private habit = ''; private taillee = ''; private aBord = true; private defile = [0, 0, 0, 0];
  private cailloux: ReturnType<Terrain['rochers']> = []; private c = [0, 0, 0]; private suit = false; private suivi = new Suivi(); /** Cap, hauteur visée, tangage et roulis adoucis pour la caméra. */ private lisse = [0, 0, 0, 0]; private pas = 0; private secoue = 0; private son: SonEngin | null = null; private garde: { x: number; z: number; r: number } | null = null; private calme = 0; private feux: ReturnType<Terrain['lueur']>; private jets: ReturnType<Terrain['lueur']>; private rais: ReturnType<Terrain['lueur']>; /** Poussière en suspension autour de l'engin, de 0 à 1. */ private nuage = 0; private portee = 1; private sourd: () => void;
  private q = new T.Quaternion(); private qb = new T.Euler(); private v = new T.Vector3(); private un = new T.Vector3(1, 1, 1);
  constructor(private e: Terrain, readonly id: string) {
    surMonde(id); const m = (this.modele = this.voulu); const reg = atelier().engins[m]; this.p = engin(m, reg); this.forme = formeEngin(m, reg); this.r = new Conduite(accorde(FICHES[m], reg), e.m.g, (x, z) => this.sol(x, z)); this.monte();
    this.feux = e.lueur(this.halo(), [255, 255, 255], true); this.jets = e.lueur(flamme(this.p.tuyeres, this.p.souffle), [255, 255, 255]); this.rais = e.lueur(faisceau(this.p.feux), [255, 255, 255], 'faisceau'); this.loin = this.p.loin; this.regle(); const s1 = ecoute(() => this.regle()); const s2 = surGreffes(() => this.regle()); this.sourd = () => { s1(); s2(); }; void chargeGreffes();
  }
  private get voulu(): Modele { return atelier().garage[this.id as Monde]; }
  private halo() { return mergeGeometries(this.p.feux.map(([x, y, z]) => new T.SphereGeometry(0.075, 16, 12).translate(x, y, z)))!; }
  private train: Train[] = []; private m1 = new T.Matrix4();
  /** Met les pièces en scène. */
  private monte() {
    const { e, p } = this; this.caisse = e.piece(p.caisse); if (p.siege) { this.taillee = clef(atelier().tenue); this.pilote = e.piece((this.corps = assis(atelier().tenue, p.siege))); this.habit = ''; e.retire(this.pilote, !this.aBord); }
    const ou = (i: number) => { const [x, z] = this.r.f.roues[i]; return p.trains.find((t) => t.s * x > 0 && Math.abs(t.z - z) < 0.3)!; }; this.train = p.trains.length ? this.r.f.roues.map((_, i) => ou(i)) : []; this.bras = this.train.map((t) => e.piece(t.bras, true, true, false, 1, this.caisse)); this.portes = this.train.map((t) => e.piece(t.porte, true, true, false, 1, this.caisse));
    this.roues = p.roue ? this.r.f.roues.map(() => e.piece(p.roue!, true, true, false)) : []; this.chaine = p.chenilles ? e.piece(p.chenilles.g, true, true, false) : null; this.vu = '';
    e.contact(this.caisse, [0, 0, 0], p.taille * 0.88, 0.9, e.couvert ? 0.6 : 0.42); for (const r of this.roues) e.contact(r, [0, 0, 0], this.r.f.rayon * 1.2, this.r.f.rayon * 1.1, 0.5); if (this.chaine) for (const x of [-0.95, 0.95]) for (const z of [-0.6, 0.6]) e.contact(this.chaine, [x, 0, z], 0.75, 0.6, 0.45);
  }
  private demonte() { const { e } = this; for (const m of [this.caisse, this.pilote, this.chaine, ...this.roues, ...this.bras, ...this.portes]) if (m) e.enleve(m); this.pilote = this.chaine = null; this.roues = []; this.bras = []; this.portes = []; }
  /** Applique les réglages de l'atelier : modèle, niveaux, peinture, lampes et physique. Rien ne se reconstruit si seule la couleur change. */
  private regle() {
    const m = this.voulu; const r = atelier().engins[m]; const forme = formeEngin(m, r); const f = accorde(FICHES[m], r);
    if (forme !== this.forme) {
      const autre = m !== this.modele; const conduit = !!this.son; this.son?.stop(); this.son = null; this.demonte(); this.modele = m; this.forme = forme; this.p = engin(m, r); this.r.monte(f); this.monte(); this.feux.refais(this.halo()); this.rais.refais(faisceau(this.p.feux)); this.jets.refais(flamme(this.p.tuyeres, this.p.souffle)); if (autre) { this.loin *= this.p.loin / (this.loinBase || this.p.loin); this.suit = false; if (this.garde) this.garde.r = this.p.taille; this.change?.(); } if (conduit) this.demarre();
    } this.loinBase = this.p.loin; this.r.f = f; this.r.force = EFFET.pousse[r.boost - 1]; this.portee = EFFET.portee[r.lampes - 1]; const feu = nuance(LUEURS, r.phares).c; const ton = lumiere(feu); this.feux.ton(ton); this.jets.ton(ton); this.rais.ton(ton); this.ton = ton;
    const tenue = atelier().tenue; if (this.p.siege && this.pilote) { const coupe = clef(tenue); if (coupe !== this.taillee) { this.taillee = coupe; this.corps = assis(tenue, this.p.siege); this.e.refais(this.pilote, this.corps); this.habit = ''; } const habit = [tenue.toile, tenue.second, tenue.visiere, tenue.ruban, diode()].join(); if (habit !== this.habit) { this.habit = habit; peins(this.corps!, tissu(tenue)); } }
    const vu = [r.caisse, r.chassis, r.phares].join(); if (vu === this.vu) return; this.vu = vu; const neuf = m !== 'lrv' && m !== 'curiosity'; const t: Record<string, Peinture> = { ...this.p.serie, [VERRE]: { c: feu } }; for (const k of ['caisse', 'chassis'] as const) { const n = nuance(CAISSES, r[k]); if (n.c) for (const h of this.p.parties[k]) t[h] = { c: n.c, m: n.m || (neuf && k === 'caisse' ? 12 : 0), s: n.m === 3 ? 0.5 : 0.4 }; } peins(this.p.caisse, t); for (const k of this.p.trains) { peins(k.bras, t); peins(k.porte, t); } if (this.p.roue) peins(this.p.roue, t);
  }
  private loinBase = 0; /** Prévenu quand on change d'engin : le film et la carte repartent de là. */ change?: () => void;
  private ton: [number, number, number] = [1, 1, 1]; /** Énergie du boost, de 0 à 1. Vidée, elle doit remonter un peu avant de resservir. */ boost = 1; private vide = false; private repos = 0; private coup = 0;
  private turbo(dt: number, veut: boolean) {
    if (this.boost <= 0) this.vide = true; else if (this.vide && (!veut || this.boost > 0.3)) this.vide = false; const oui = veut && !this.vide; if (oui) { this.boost = Math.max(0, this.boost - dt / EFFET.boost[atelier().engins[this.modele].boost - 1]); this.repos = 0.35; } else if ((this.repos -= dt) < 0) this.boost = Math.min(1, this.boost + dt / 3.5);
    this.r.pousse += ((oui ? 1 : 0) - this.r.pousse) * (1 - Math.exp(-dt * 8));
  }
  get vitesse() { return Math.hypot(this.r.vx, this.r.vz); }
  /** Le sol sous une roue, petites pierres comprises. */
  private sol(x: number, z: number) { let h = altitude(this.e.m, x, z, 0.25); for (const k of this.cailloux) { if (k.haut > this.r.f.franchit) continue; /* Une roue enjambe la pierre : la bosse commence avant elle et n'a pas de bord. */ const R = k.r + 0.16; const d2 = ((x - k.x) ** 2 + (z - k.z) ** 2) / (R * R); if (d2 < 1) h += Math.min(k.haut, 0.42) * 0.9 * (1 - d2) ** 2; } return h; }
  /** Pose l'engin à l'arrêt, sur ses roues. */
  pose(x: number, z: number, cap: number) { this.cailloux = this.e.rochers(x, z, 3.2); this.r.pose(x, z, cap); this.couche = 0; this.suit = false; this.calme = 0; this.gare(); }
  redresse() { this.pose(this.r.x, this.r.z, this.r.cap); }
  /** Quelqu'un monte ou descend. Garé, l'engin barre la route aux marcheurs. */
  habite(oui: boolean) { this.aBord = oui; if (this.pilote) this.e.retire(this.pilote, !oui); if (!oui) { this.son?.stop(); this.son = null; this.calme = 0; this.r.pousse = 0; } this.garde ??= this.e.barre(0, 0, this.p.taille); this.suit = false; this.gare(oui); }
  private gare(conduit = this.garde ? this.garde.x > 1e8 : false) { if (this.garde) { this.garde.x = conduit ? 1e9 : this.r.x; this.garde.z = conduit ? 1e9 : this.r.z; } if (this.repere) { this.repere.x = this.r.x; this.repere.z = this.r.z; } }
  /** Encore en mouvement après la descente du conducteur. */
  get roule() { return this.calme < 1.2; }
  /** Freine tout seul jusqu'à l'arrêt complet. */
  finis(dt: number, t: number) { this.avance(dt, t, 0, 0, true); this.calme = this.vitesse < 0.03 ? this.calme + dt : 0; this.gare(false); }
  /** Où poser les pieds en descendant : à gauche d'abord, puis partout où le sol est libre et à peu près à niveau. */
  sortie(): [number, number] {
    const { r, e } = this; const [s, c] = [Math.sin(r.cap), Math.cos(r.cap)]; const h0 = altitude(e.m, r.x, r.z); const l = ([[1.17, 0], [-1.17, 0], [1.09, -0.97], [-1.09, -0.97], [0, -1.66], [0, 1.72]] as const).map(([u, w]) => [u * this.p.taille, w * this.p.taille]).map(([a, b]): [number, number] => [r.x + a * c + b * s, r.z - a * s + b * c]);
    return l.find(([x, z]) => !e.coince(x, z, 0) && !e.obstacles(x, z, 0.3).some((k) => k.haut > 1) && Math.abs(altitude(e.m, x, z) - h0) < 1.1) ?? l[0];
  }
  /** Fait revenir l'engin près de quelqu'un, sur un endroit plat, et tourné vers lui. */
  rappelle(x: number, z: number, regard: number) {
    const { m } = this.e; let best = 1e9; let [X, Z] = [x, z]; for (let i = 0; i < 28; i++) { const w = regard + Math.PI + ((i % 7) - 3) * 0.32; const d = 7 + Math.floor(i / 7) * 1.6; const [a, b] = [x + Math.sin(w) * d, z + Math.cos(w) * d]; const h = altitude(m, a, b); let s = 0; for (let k = 0; k < 6; k++) s = Math.max(s, Math.abs(altitude(m, a + Math.cos(k * 1.047) * 1.6, b + Math.sin(k * 1.047) * 1.6) - h)); if (this.e.obstacles(a, b, 2).some((k) => k.haut > 0.36)) s += 5; s += d * 0.01; if (s < best) { best = s; [X, Z] = [a, b]; } }
    this.pose(X, Z, Math.atan2(x - X, z - Z) + 0.9);
  }
  /** Met la caisse et les roues à leur place. */
  place() {
    const { r, qb, q, v } = this; qb.set(r.tangage, r.cap, r.roulis, 'YXZ'); q.setFromEuler(qb); this.caisse.compose(v.set(r.x, r.y, r.z), q, this.un); this.pilote?.copy(this.caisse);
    if (this.chaine) { this.chaine.copy(this.caisse); const d = this.defile; const [dt, dc] = [r.tours * r.f.rayon - d[2], cale(r.cap - d[3])]; if (Math.abs(dt) > 1e-5 || Math.abs(dc) > 1e-5) { d[2] = r.tours * r.f.rayon; d[3] = r.cap; d[0] += dt + dc * 0.95; d[1] += dt - dc * 0.95; this.p.chenilles!.roule(d[0], d[1]); } return; }
    // Chaque roue se pose sur le sol dans l'axe de la caisse ; le bras se cisaille pour la rejoindre, ressort compris, et le moyeu pivote avec elle.
    const c = this.caisse.elements; this.roues.forEach((pose, i) => {
      const [a, bz] = r.f.roues[i]; const t = this.train[i]; const R = r.f.rayon; const sol = r.y + c[1] * a + c[9] * bz; const dy = borne((r.roues[i] - sol) / Math.max(0.3, c[5]), -0.2, this.p.butee); const Y = R + dy; const devant = bz > 0.5 ? r.braque * 0.46 : bz < -0.5 && r.f.quatre ? -r.braque * 0.4 : 0; const { m1 } = this; const x1 = t ? t.s * t.x1 : a; const l = a - x1; const [cd, sd] = [Math.cos(devant), Math.sin(devant)];
      m1.makeRotationY(devant).setPosition(x1 + l * cd, Y, bz - l * sd); pose.multiplyMatrices(this.caisse, m1); if (t) { const k = (Y - t.y) / (t.x1 - t.x0); m1.set(1, 0, 0, 0, t.s * k, 1, 0, -k * t.x0, 0, 0, 1, 0, 0, 0, 0, 1); this.bras[i].multiplyMatrices(this.caisse, m1); m1.makeTranslation(-a, -t.y, -bz); this.portes[i].multiplyMatrices(pose, m1); } pose.multiply(m1.makeRotationX(r.tours));
    });
  }
  /** Au boost, l'image frémit ; à la réception d'un saut, elle s'enfonce puis remonte. */
  private fremit = 0; private vers = [0, 0, 0, 0];
  private secousse(dt: number) { const { e } = this; const k = this.r.pousse * Math.min(1, this.vitesse / 3); this.coup *= Math.exp(-dt * 6); /* Un frémissement continu, écrit en fonction du temps : le même à 30 ou à 144 images par seconde, sans à-coup d'une image à l'autre. */ this.fremit += dt; const w = this.fremit; if (k > 0.02) { e.pitch += (Math.sin(w * 53) + 0.6 * Math.sin(w * 87.1 + 1.3) + 0.5 * Math.sin(w * 31.7 + 4)) * 0.00062 * k; e.yaw += (Math.sin(w * 47.3 + 2) + 0.6 * Math.sin(w * 71.9 + 5)) * 0.00058 * k; } e.haut = Math.max(0.4, e.haut - this.coup); }
  camera(dt: number) { this.vise(dt); this.secousse(dt); }
  private assis = false;
  private vise(dt: number) {
    const { r, e } = this; const s = Math.sin(r.cap); const co = Math.cos(r.cap);
    if (this.siege) { const [a, h, bz] = this.p.oeil; const v = this.v; this.qb.set(r.tangage, r.cap, r.roulis, 'YXZ'); v.set(a, h, bz).applyEuler(this.qb); e.x = r.x + v.x; e.z = r.z + v.z; e.vise(e.x, r.y + v.y, e.z); const n = this.lisse; const k = this.assis ? part(dt, 9) : 1; this.assis = true; n[2] += (r.tangage - n[2]) * k; n[3] += (r.roulis - n[3]) * k; e.yaw = r.cap + Math.PI + this.oy; e.pitch = -n[2] * 0.75 - 0.09 + this.op; e.penche = n[3] * 0.6 * Math.cos(this.oy); this.suit = false; return; }
    // Caméra suiveuse : elle traîne un peu, et ne passe jamais sous le relief.
    // L'engin et son cap se suivent avec un léger retard ; la souris, elle, tourne la vue aussitôt.
    this.assis = false; const { c, vers, lisse: n, loin } = this; const cap = this.suit ? vers[3] + cale(r.cap - vers[3]) : r.cap; const but = [r.x, r.y + 1.1, r.z, cap];
    if (this.suit) { for (const i of [0, 1, 2]) c[i] = poursuit(c[i], vers[i], but[i], i === 1 ? 4 : 5.5, dt); n[0] = poursuit(n[0], vers[3], cap, 5.5, dt); n[1] = poursuit(n[1], vers[1], but[1], 9, dt); } else { c[0] = but[0]; c[1] = n[1] = but[1]; c[2] = but[2]; n[0] = cap; this.suivi.recadre(); }
    this.vers = but; this.suit = true; const w = n[0] + Math.PI + this.oy; const pit = borne(0.36 + this.op, -0.05, 1.25); const p: P3 = [r.x, n[1] + 0.15, r.z];
    const [x, y, z] = this.suivi.place(e, p, [c[0] + Math.sin(w) * loin * Math.cos(pit), c[1] + Math.sin(pit) * loin, c[2] + Math.cos(w) * loin * Math.cos(pit)], dt); e.vise(x, y, z);
    const [dx, dy, dz] = [r.x + s * 0.6 - x, p[1] - y, r.z + co * 0.6 - z]; e.yaw = Math.atan2(-dx, -dz); e.pitch = Math.atan2(dy, Math.hypot(dx, dz)) + 0.06; e.penche = 0;
  }
  /** La caméra repart de sa vraie place, sans traîner depuis l'ancienne. */
  recadre() { this.suit = false; }
  /** Glisse le regard. `dy` positif : on regarde plus haut. */
  regarde(dx: number, dy: number) { this.oy += dx; this.op = borne(this.op + (this.siege ? dy : -dy), -0.9, 1.1); }
  poussiere(v: number, t: number) {
    const { r, e } = this; const air = e.m.air > 0.05; const n = air ? (Math.random() < 0.35 ? 1 : 0) : Math.min(6, Math.round(v * 1.1 + r.glisse * 2.5 + r.pousse * 2)); if (v < 0.4) return;
    r.f.roues.forEach(([a0, b0], i) => { const h = r.y - b0 * Math.sin(r.tangage) + a0 * Math.sin(r.roulis); if (h - r.roues[i] > 0.12) return; const [x, z] = r.place(i); for (let k = 0; k < n; k++) { const a = r.cap + Math.PI + (Math.random() - 0.5) * 0.7; const u = v * (0.25 + Math.random() * 0.55); e.grainDe(t, [x + (Math.random() - 0.5) * 0.2, r.roues[i] + 0.06, z + (Math.random() - 0.5) * 0.2], [Math.sin(a) * u, air ? 0.12 + Math.random() * 0.2 : v * (0.15 + Math.random() * 0.42), Math.cos(a) * u], air ? 2.6 : 2.4, air ? 0.5 : 0.05 + Math.random() * 0.12); } });
  }
  /** Règle la lampe du terrain sur les phares. */
  eclaire(dt: number) {
    this.phares += ((this.allume ? 1 : 0) - this.phares) * (1 - Math.exp(-dt * 6)); const { r } = this; const l = this.e.lampe; l.ton = this.ton; l.force = this.phares > 0.01 ? this.phares * 9 * this.portee : 0; this.feux.pose.copy(this.caisse); this.feux.force(this.phares * 1.6); /* Sans poussière, rien ne montre un faisceau sur la Lune : il n'apparaît qu'en roulant, et retombe avec les grains. Sur Mars, l'air en garde toujours un peu. */ const air = this.e.m.air > 0.05; const but = Math.min(1, this.vitesse / 5 + r.glisse * 0.4) * (r.appuis ? 1 : 0.3); this.nuage += (but - this.nuage) * (1 - Math.exp(-dt * (but > this.nuage ? 2 : 0.8))); this.rais.pose.copy(this.caisse); this.rais.force(this.phares * ((air ? 0.05 : 0) + 0.13 * this.nuage)); this.jets.pose.copy(this.caisse); this.jets.force(r.pousse > 0.03 ? r.pousse * (0.7 + 0.35 * atelier().engins[this.modele].boost) : 0); const [s, co] = [Math.sin(r.cap), Math.cos(r.cap)]; const p = -r.tangage - 0.1; Object.assign(l, { x: r.x + s * 1.5, y: r.y + 1.15, z: r.z + co * 1.5, dx: s * Math.cos(p), dy: Math.sin(p), dz: co * Math.cos(p) });
  }
  /** Distance de caméra qui convient à cet engin. */
  get recul() { return this.p.loin; }
  /** De combien le temps est accéléré avec cet engin. */
  get rythme() { return accelere(this.modele); }
  /** Le bruit des moteurs. Ne se crée qu'une fois quelqu'un aux commandes, donc après un geste. */
  sonne(v: number, effort: number, appui: number) { (this.son ??= moteur(this.modele, atelier().engins[this.modele], this.e.m.air > 0.05)).set(v, effort, appui, this.r.pousse); }
  /** Un instant de conduite : physique, chocs, traces, poussière et bruit. Rend la vitesse. */
  avance(dt: number, t: number, gaz: number, dir: number, frein: boolean, turbo = false) {
    if (dt <= 0) return this.vitesse; const { r, e } = this; this.turbo(dt, turbo && !!gaz && !frein); this.cailloux = e.rochers(r.x, r.z, 3.2); r.pas(dt, gaz, dir, frein); const v = this.vitesse;
    for (const k of e.obstacles(r.x, r.z, 2.6)) if (k.haut > r.f.franchit && (k.x !== this.garde?.x || k.z !== this.garde.z)) { const choc = r.bute(k.x, k.z, k.r + ((k.haut > 5 ? 0.86 : 0.71) * this.p.taille)); if (choc > 1) { cogne(choc * 1.4); vibre(choc * 0.3, 180); } }
    // Le terrain se sent dans les mains : plus on roule vite, plus ça secoue.
    if ((this.secoue -= dt) < 0) { this.secoue = 0.11; if (v > 1.2 && r.appuis) vibre(Math.min(0.3, v * 0.022 + r.pousse * 0.12) * (0.5 + Math.random() * 0.8), 90); }
    if (r.choc > 0.9) this.coup = Math.max(this.coup, Math.min(0.35, r.choc * 0.07)); if (r.choc > 0.7 && r.choc <= 1.6) cogne(r.choc * 0.7); if (r.choc > 1.6) { vibre(r.choc * 0.22, 160); cogne(r.choc); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28; const u = 0.5 + Math.random() * r.choc * 0.6; e.grainDe(t, [r.x + Math.sin(a), r.y + 0.05, r.z + Math.cos(a)], [Math.sin(a) * u, u * 0.8, Math.cos(a) * u], 2.6, 0.1); } }
    /* En côte et au boost, les moteurs forcent. */ const cote = -Math.sin(r.tangage) * Math.sign(gaz); this.son?.set(v, gaz ? borne(0.6 + cote * 1.8 + r.pousse * 0.4, 0.25, 1.4) * Math.abs(gaz)  : 0, r.appuis / r.f.roues.length, r.pousse, r.glisse); this.pas += v * dt; if (this.pas > 0.62) { this.pas %= 0.62; r.f.roues.forEach((k, i) => { if (r.f.roues.length > 4 && Math.abs(k[1]) < 0.5) return; const [x, z] = r.place(i); if (r.y - r.roues[i] < 0.2) e.trace(x, z, r.cap, this.p.large); }); } this.poussiere(v, t);
    this.couche = Math.abs(r.roulis) > 1.05 || Math.abs(r.tangage) > 1.15 ? this.couche + dt : 0; if (!this.tenu && v > 0.6) { const k = Math.exp(-dt * 1.1); this.oy = cale(this.oy) * k; this.op *= k; }
    if (this.repere) { this.repere.x = r.x; this.repere.z = r.z; } return v;
  }
  /** Démarre le moteur : à appeler sur un geste du joueur. */
  demarre() { if (!this.son) this.sonne(0, 0, 1); }
  coupe() { this.son?.stop(); this.son = null; }
  fin() { this.coupe(); this.sourd(); }
}
export type { P3 };
