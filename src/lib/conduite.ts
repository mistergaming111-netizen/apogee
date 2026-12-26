/** La conduite d'un rover : masse, suspension, adhérence et puissance réelles. Tout est en mètres, secondes et kilos. */
export interface Fiche {
  /** Roues : x vers la gauche, z vers l'avant. */ roues: [number, number][]; rayon: number; masse: number; /** En watts. */ puissance: number; /** Vitesse que le moteur ne dépasse pas, en m/s. */ pointe: number;
  /** Prise en avançant : crampons compris, elle peut dépasser 1. */ traction: number; /** Prise de côté. */ mu: number; /** Part du poids perdue à écraser la poussière. */ roule: number;
  /** Plus petit virage, en mètres. */ virage: number; /** Vitesse où le braquage tombe de moitié. */ stable: number; /** Vivacité du volant, et de la caisse qui le suit, par seconde. */ volant: number; vif: number; /** Prise de côté gardée au freinage : basse, l'arrière part. */ garde: number; /** Les roues arrière braquent aussi. */ quatre?: boolean; /** Chenilles : pivote sur place, en radians par seconde. */ pivot?: number;
  /** Hauteur du centre de gravité. */ centre: number; /** Raideur de la suspension, en battements par seconde, et part d'amortissement. */ souple: number; amorti: number; /** Redressement en vol : faible, un gros saut se paie. */ aplomb: number; /** Plus haute pierre franchie, en mètres. */ franchit: number;
  /** Vitesse de pointe, si l'électronique la fixe. */ max?: number; /** Trop lent pour rebondir : l'engin épouse le sol. */ lent?: boolean;
}
export const FICHES: Record<string, Fiche> = {
  // Vraie jeep : 210 kg à vide, 490 kg de charge, quatre roues directrices. Ses quatre moteurs de 190 watts sont doublés ici, pour la reprise.
  lrv: { roues: [[0.92, 1.15], [-0.92, 1.15], [0.92, -1.15], [-0.92, -1.15]], rayon: 0.41, masse: 700, puissance: 1520, pointe: 6, traction: 0.95, mu: 0.95, roule: 0.115, virage: 3.1, stable: 5.2, volant: 3.4, vif: 7, garde: 0.75, quatre: true, centre: 0.75, souple: 1.3, amorti: 0.55, aplomb: 2.4, franchit: 0.36 },
  buggy: { roues: [[1.0, 1.32], [-1.0, 1.32], [1.04, -1.12], [-1.04, -1.12]], rayon: 0.43, masse: 480, puissance: 4400, pointe: 12.5, traction: 1.2, mu: 1.1, roule: 0.09, virage: 2.4, stable: 7.5, volant: 5, vif: 11, garde: 0.5, centre: 0.7, souple: 1.45, amorti: 0.42, aplomb: 1.3, franchit: 0.4 },
  mule: { roues: [[1.16, 1.62], [-1.16, 1.62], [1.16, 0.02], [-1.16, 0.02], [1.16, -1.58], [-1.16, -1.58]], rayon: 0.52, masse: 1900, puissance: 11000, pointe: 7.6, traction: 1.5, mu: 1.1, roule: 0.12, virage: 4.4, stable: 5.5, volant: 2.3, vif: 4.5, garde: 0.85, quatre: true, centre: 0.95, souple: 1.05, amorti: 0.75, aplomb: 2.6, franchit: 0.52 },
  intercepteur: { roues: [[1.04, 1.36], [-1.04, 1.36], [1.06, -1.24], [-1.06, -1.24]], rayon: 0.39, masse: 560, puissance: 10500, pointe: 16.7, traction: 1.6, mu: 1.25, roule: 0.08, virage: 3.2, stable: 10.5, volant: 4.6, vif: 13, garde: 0.8, centre: 0.42, souple: 1.75, amorti: 0.7, aplomb: 2.8, franchit: 0.32 },
  chenille: { roues: [[0.95, 0.95], [-0.95, 0.95], [0.95, 0], [-0.95, 0], [0.95, -0.95], [-0.95, -0.95]], rayon: 0.2, masse: 1500, puissance: 6500, pointe: 3.2, traction: 1.9, mu: 1.9, roule: 0.16, virage: 1.9, stable: 6, volant: 3, vif: 5, garde: 1, pivot: 0.75, centre: 0.6, souple: 1.1, amorti: 1, aplomb: 3, franchit: 0.55 },
  // Le vrai roule à 4,2 cm/s : ici le temps passe soixante fois plus vite.
  curiosity: { roues: [[1.18, 1.08], [-1.18, 1.08], [1.18, 0.02], [-1.18, 0.02], [1.18, -1.05], [-1.18, -1.05]], rayon: 0.25, masse: 900, puissance: 0, pointe: 2.52, traction: 0.7, mu: 0.7, roule: 0.1, virage: 1.4, stable: 4.2, volant: 4, vif: 6, garde: 1, quatre: true, centre: 0.8, souple: 1.25, amorti: 0.5, aplomb: 2, franchit: 0.36, max: 2.52, lent: true },
};
type Sol = (x: number, z: number) => number;
const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x)); const vers = (x: number, but: number, k: number) => x + (but - x) * k;
export class Conduite {
  x = 0; z = 0; y = 0; cap = 0; /** Inclinaisons : nez vers le bas, et penché vers la droite. */ tangage = 0; roulis = 0;
  vx = 0; vz = 0; vy = 0; private wt = 0; private wr = 0; braque = 0; tours = 0; route = 0; appuis = 0; glisse = 0; /** Vitesse de choc de la dernière réception. */ choc = 0; /** Vitesse de lacet, en radians par seconde. */ private lacet = 0;
  /** Boost, de 0 à 1, et ce qu'il ajoute : 1 pour les tuyères de série. */ pousse = 0; force = 1;
  roues: number[]; private avant: number[];
  constructor(public f: Fiche, readonly g: number, private sol: Sol) { this.roues = f.roues.map(() => 0); this.avant = [...this.roues]; }
  pose(x: number, z: number, cap: number) { Object.assign(this, { x, z, cap, vx: 0, vz: 0, vy: 0, wt: 0, wr: 0, tangage: 0, roulis: 0, braque: 0, lacet: 0 }); this.colle(1); this.avant = [...this.roues]; }
  /** Change d'engin sur place : mêmes position et cap, nouvelles roues. */
  monte(f: Fiche) { const meme = f.roues === this.f.roues; this.f = f; if (!meme) { this.roues = f.roues.map(() => 0); this.pose(this.x, this.z, this.cap); } }
  /** Vitesse vers l'avant. */
  get vitesse() { return this.vx * Math.sin(this.cap) + this.vz * Math.cos(this.cap); }
  /** Pente sous les roues, en degrés. */
  get pente() { return (Math.acos(borne(Math.cos(this.tangage) * Math.cos(this.roulis), -1, 1)) * 180) / Math.PI; }
  place(i: number): [number, number] { const [a, b] = this.f.roues[i]; const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)]; return [this.x + a * c + b * s, this.z - a * s + b * c]; }
  private mesure() { this.f.roues.forEach((_, i) => { const [x, z] = this.place(i); this.roues[i] = this.sol(x, z); }); }
  /** Tangage et roulis du plan qui passe au mieux sous les roues. */
  private pentes(): [number, number] {
    const n = this.roues.length; const m = this.roues.reduce((a, b) => a + b, 0) / n; let [sx, sz, xx, zz] = [0, 0, 0, 0]; const mz = this.f.roues.reduce((a, r) => a + r[1], 0) / n;
    this.f.roues.forEach(([a, b], i) => { sx += a * (this.roues[i] - m); sz += (b - mz) * (this.roues[i] - m); xx += a * a; zz += (b - mz) ** 2; }); return [-Math.atan(sz / zz), Math.atan(sx / xx)];
  }
  /** Pose l'engin à plat sur ses roues. */
  private colle(k: number) { this.mesure(); const n = this.roues.length; const [t, r] = this.pentes(); this.y += (this.roues.reduce((a, b) => a + b, 0) / n - this.y) * k; this.roulis += (r - this.roulis) * k; this.tangage += (t - this.tangage) * k; this.appuis = n; }
  /** Avance d'un instant. `gaz` et `dir` vont de -1 à 1. */
  pas(dt: number, gaz: number, dir: number, frein: boolean) {
    const n = Math.max(1, Math.ceil(dt / 0.006)); this.choc = 0; for (let i = 0; i < n; i++) this.un(dt / n, gaz, dir, frein); this.route += Math.hypot(this.vx, this.vz) * dt;
  }
  /** Le volant : il part doucement vers sa cible, revient plus vite au centre, et braque moins à grande vitesse. */
  private tourne(dt: number, dir: number, v: number) { const { f } = this; const but = dir / (1 + (v / f.stable) ** 2); const rend = Math.abs(but) < Math.abs(this.braque) || but * this.braque < 0; const d = (but - this.braque) * f.volant * (rend ? 2.6 : 2); const m = f.volant * (rend ? 1.3 : 0.9); this.braque += borne(d, -m, m) * dt; }
  private un(dt: number, gaz: number, dir: number, frein: boolean) {
    const { f, g } = this; const [s, c] = [Math.sin(this.cap), Math.cos(this.cap)]; let v = this.vx * s + this.vz * c; let lat = this.vx * c - this.vz * s; this.tourne(dt, dir, v);
    const part = this.appuis / f.roues.length; const montee = Math.sin(-this.tangage); const cote = Math.sin(this.roulis); let [av, tl] = [0, 0];
    if (f.lent) {
      const raide = Math.max(0, 1 - Math.max(0, montee * Math.sign(gaz || 1) - 0.18 * (f.mu / 0.7)) / (0.35 * (f.mu / 0.7))); v += (gaz * f.max! * (1 + 0.8 * this.pousse * this.force) * raide - v) * Math.min(1, dt * (frein ? 6 : 2.2)); lat = 0; const tour = gaz || Math.abs(v) > 0.2 ? v / (f.virage * 1.6) : 0.55; this.cap += tour * this.braque * dt;
    } else {
      const prise = f.traction * g * part; const sens = Math.sign(v) || 0; const vite = Math.abs(v); const arret = frein || (gaz !== 0 && sens !== 0 && Math.sign(gaz) !== sens && vite > 0.4);
      // Moteur : le couple plafonne à l'arrêt, la puissance limite ensuite, et l'effort s'efface en approchant de la pointe.
      if (arret) av = -sens * prise * 0.8 * Math.min(1, vite / 0.25); else if (gaz) {
        const plein = 1 + 1.6 * this.pousse * this.force; const pointe = (gaz < 0 ? Math.min(3, f.pointe * 0.45) : f.pointe) * (1 + 0.35 * this.pousse * this.force); const reste = 1 - Math.min(1, vite / pointe) ** 5; const moteur = (f.puissance * 0.92 * plein) / f.masse / Math.max(0.9, vite);
        // En côte, le moteur donne ce qu'il faut en plus pour porter le poids, tant que les crampons tiennent.
        av = gaz * Math.min(prise * 0.94, (moteur * reste) + Math.max(0, montee * Math.sign(gaz)) * g * 0.75 * reste);
      } else av = -sens * 0.2 * part * Math.min(1, vite / 0.3);
      av -= sens * f.roule * g * part * Math.min(1, vite / 0.12); const lourd = -g * montee * part; const v0 = v; v += (av + lourd) * dt;
      // À l'arrêt, le frottement retient l'engin tant que la pente n'est pas trop forte.
      if (!gaz && Math.abs(lourd) < prise * 0.95 && (Math.sign(v) !== Math.sign(v0) || Math.abs(v) < 0.02)) v = 0;
      // De côté, la prise monte avec le glissement puis plafonne : ça dérape sans jamais bloquer net, et ça se rattrape tout seul.
      const libre = Math.max(0.35, Math.sqrt(Math.max(0, 1 - 0.75 * Math.min(1, Math.abs(av) / Math.max(0.01, prise)) ** 2))) * (arret && vite > 2 ? f.garde : 1); const flanc = f.mu * g * part * libre; const tire = -g * cote * part;
      if (Math.abs(lat) < 0.22 && Math.abs(lat) * 16 < flanc && Math.abs(tire) < flanc * 0.85) { tl = -lat * 16; lat *= Math.exp(-dt * 16); } else { tl = -flanc * Math.tanh(lat / 0.3); const avant = lat; lat += (tire + tl) * dt; if (Math.sign(lat) !== Math.sign(avant) && Math.abs(tire) < flanc) lat = 0; } this.glisse = Math.max(0, Math.abs(lat) - 0.3);
      // La caisse suit le volant avec son inertie, et jamais plus vite que ce que les roues peuvent tenir.
      const max = (f.mu * g * (0.95 + 0.6 * (1 - f.garde))) / Math.max(1, vite); let but = (v / f.virage) * this.braque * 0.7; if (f.pivot) but += this.braque * f.pivot * Math.max(0, 1 - vite / 2.5) * (v < -0.1 ? -1 : 1); but = f.pivot ? but : borne(but, -max, max);
      this.lacet = vers(this.lacet, but * part, Math.min(1, dt * f.vif * (0.25 + 0.75 * part))); this.cap += this.lacet * dt;
    }
    const [x0, z0] = [this.x, this.z]; this.vx = v * s + lat * c; this.vz = v * c - lat * s; this.x = x0 + this.vx * dt; this.z = z0 + this.vz * dt; this.tours += (v / f.rayon) * dt;
    if (f.lent) { this.colle(Math.min(1, dt * 12)); return; }
    // Suspension : un ressort et un amortisseur par roue ; le reste est de la gravité.
    this.mesure(); const nr = f.roues.length; const w2 = (2 * Math.PI * f.souple) ** 2; const k = (f.masse * w2) / nr; const am = 2 * f.amorti * Math.sqrt(w2) * (f.masse / nr); const repos = g / w2; let [F, Mt, Mr, app] = [0, 0, 0, 0];
    f.roues.forEach(([a, b], i) => {
      const h = this.y - b * Math.sin(this.tangage) + a * Math.sin(this.roulis); const vh = this.vy - b * this.wt + a * this.wr; const vs = borne((this.roues[i] - this.avant[i]) / dt, -5, 5); const e = this.roues[i] - h + repos; if (e <= 0) return; app++;
      // Au-delà de seize centimètres, la butée durcit peu à peu. La détente freine plus que la compression : pas de rebond sec.
      const dur = Math.max(0, e - 0.16); const vit = vh - vs; /* Choc rapide : le clapet s'ouvre, une petite pierre ne lance pas l'engin. */ const mou = vit < -0.9 ? -0.9 + (vit + 0.9) * 0.22 : vit; const q = Math.max(0, k * e + k * 9 * dur - am * mou * (dur ? 1.6 : vit > 0 ? 1.25 : 0.85)); if (vh - vs < -0.8) this.choc = Math.max(this.choc, vs - vh); F += q; Mt -= q * b; Mr += q * a;
    });
    this.avant = [...this.roues]; this.appuis = app; const [It, Ir] = [f.masse * (nr > 4 ? 1.5 : 0.95), f.masse * 0.62];
    // Transfert de charge : l'engin se cabre un peu à l'accélération, plonge au freinage et penche en virage.
    if (app) { Mt -= f.masse * av * f.centre * 0.6; Mr += f.masse * borne(v * this.lacet, -f.mu * g, f.mu * g) * f.centre * 0.7; }
    this.vy += (F / f.masse - g) * dt; this.wt += (Mt / It) * dt; this.wr += (Mr / Ir) * dt;
    // En vol, l'assiette rejoint doucement la pente qui arrive dessous : on retombe sur ses roues, sauf très gros saut mal pris.
    if (app < nr / 2) { const [pt, pr] = this.pentes(); const q = f.aplomb * (1 - app / nr); this.wt += (borne(pt - this.tangage, -0.7, 0.7) * q - this.wt * q * 2.4) * dt; this.wr += (borne(pr - this.roulis, -0.7, 0.7) * q - this.wr * q * 2.4) * dt; }
    const calme = Math.exp(-dt * 1.2); this.wt *= calme; this.wr *= calme;
    this.y += this.vy * dt; this.tangage = borne(this.tangage + this.wt * dt, -1.5, 1.5); this.roulis = borne(this.roulis + this.wr * dt, -1.5, 1.5);
  }
  /** Repousse l'engin hors d'un obstacle rond. Rend la vitesse du choc. */
  bute(x: number, z: number, r: number) { const [dx, dz] = [this.x - x, this.z - z]; const d = Math.hypot(dx, dz) || 1; if (d >= r) return 0; const [nx, nz] = [dx / d, dz / d]; this.x = x + nx * r; this.z = z + nz * r; const vn = this.vx * nx + this.vz * nz; if (vn < 0) { this.vx -= vn * nx * 1.15; this.vz -= vn * nz * 1.15; } return Math.max(0, -vn); }
}
