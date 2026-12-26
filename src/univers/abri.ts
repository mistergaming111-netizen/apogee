import * as T from 'three';
import { balaie, type Emprise, type Porte } from './emprise';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Atelier, type P3 } from './maquettes';
import type { Terrain } from './terrain';

/**
 * Le dôme où l'on entre à pied, le même pour les cinq bases : coque, sas à deux portes, et la pièce à vivre.
 * Tout est en mètres. Le centre du dôme est à l'origine, et le sas sort vers +z.
 */
const [BLANC, GRIS, ALU, SOMBRE, OR, VERRE, DORE] = ['#dfe2e6', '#8b9098', '#b9bec6', '#2c2f36', '#d9a441', '#56728a', '#f0bb45'];
/** Dans la pièce, chaque matière a sa teinte : blancs chauds laqués, sol mat plus sombre, métal brossé, tissus sourds. */
const [PAROI, LAQUE, SOLP, VOUTE, VOUTE_EXT, TOILE, MATELAS] = ['#e2dcd0', '#d3cdc1', '#5b5c5c', '#e6e1d5', '#cfccc2', '#e6e5e0', '#cbcac4'];
const [ROUGE, BLEU, DRAP, NUIT, LIN, ACIER, BOIS, FEUILLE] = ['#87443b', '#4a5b69', '#653f39', '#435465', '#d8d1c1', '#9298a0', '#9c7b56', '#4f7a3a'];
const H = Math.PI / 2;
/** Dessus du plancher, rayon intérieur et extérieur, haut de la ceinture, demi-ouverture de la verrière. */
const [F, RI, RE, CEINT, VERR] = [0.25, 6.6, 7.02, 2.43, 0.36];
/** Le sas : demi-passage des portes, haut du passage, demi-largeur de la chambre, plafond, et plan des deux portes. */
const [PASSE, LINTEAU, CHAMBRE, PLAF, INT, EXT] = [0.72, 2.47, 1.15, 2.65, 6.6, 9.94];
/** Deux larges baies de part et d'autre du sas : azimut du milieu et demi-largeur, bas et haut. */
const [BAIES, DEMI, B0, B1] = [[-0.62, 0.62], 0.2, 1.15, 2.1];
/** Écoutilles vers le reste de la base. */
const ECOUTILLES = [-1.27, 1.31, 2.5, -2.35, 3.08];
/** Côté de la carte des ombres de la pièce, en mètres. */
export const CARTE = 13.6;
/** Ce que le nuanceur éclaire de l'intérieur (voir `abri` dans terrain.ts) : mêmes limites que la coque. */
export const VOLUME = { rayon: RI + 0.1, ceinture: CEINT, large: CHAMBRE + 0.05, loin: EXT - 0.01, haut: PLAF + 0.07 };

/** Une boîte inclinée vers le bas, avant d'être tournée vers son azimut. */
const penche = (s: P3, x: number) => new T.BoxGeometry(...s).rotateX(x);
const cercle = (w: number, r: number, y: number): P3 => [Math.sin(w) * r, y, Math.cos(w) * r];
/** Chiffres et lettres au pochoir, en sept segments : lisibles dans toutes les langues. */
function pochoir(a: Atelier, mot: string, x: number, y: number, z: number, h: number, c: string, /** -1 : lu depuis l'autre côté. */ sens = 1) {
  const S: Record<string, string> = { A: 'abcefg', '1': 'bc', '2': 'abged', O: 'abcdef' }; const l = h * 0.52; const e = h * 0.13; const pas = l + h * 0.28; const x0 = x - ((mot.length - 1) * pas) / 2;
  [...mot].forEach((m, i) => { const u = x0 - x + i * pas; for (const s of S[m] ?? '') { const hz = 'agd'.includes(s); const v = s === 'a' ? h / 2 : s === 'd' ? -h / 2 : hz ? 0 : 'fb'.includes(s) ? h / 4 : -h / 4; a.add(new T.BoxGeometry(hz ? l : e, hz ? e : h / 2, 0.006), c, [x + sens * (u + (hz ? 0 : 'bc'.includes(s) ? l / 2 : -l / 2)), y + v, z]); } });
}

/** Tout ce qui tient debout et bouche la vue : plancher, murs, voûte, verrière, sas et rampe. */
function coque(): T.BufferGeometry {
  const a = new Atelier(true); const mur = (r: number, w0: number, w1: number, y0: number, y1: number, c: string, sh = 0.2) => a.add(new T.CylinderGeometry(r, r, y1 - y0, Math.max(2, Math.ceil((w1 - w0) * 16)), 1, true, w0, w1 - w0), c, [0, (y0 + y1) / 2, 0], undefined, sh);
  const pan = (r: number, porte: number, y0: number, c: string) => { const f = DEMI; let w = porte; for (const b of [...BAIES.filter((q) => q > 0), ...BAIES.filter((q) => q < 0).map((q) => q + Math.PI * 2)]) { mur(r, w, b - f, y0, CEINT, c); mur(r, b - f, b + f, y0, B0, c); mur(r, b - f, b + f, B1, CEINT, c); w = b + f; } mur(r, w, Math.PI * 2 - porte, y0, CEINT, c); };
  pan(RE, 0.2, -0.3, BLANC); pan(RI, 0.17, F, PAROI);
  // Plancher en plaques vissées, plinthe et chemin central antidérapant.
  a.cyl(RI + 0.03, RI + 0.03, 0.5, SOLP, [0, F - 0.25, 0], undefined, 0.15, 72); for (const [w0, w1] of [[0.2, 6.08]]) mur(RI - 0.03, w0, w1, F, F + 0.14, SOMBRE);
  for (let i = 0; i < 9; i++) a.add(new T.BoxGeometry(1.3, 0.012, 0.42), SOMBRE, [0, F + 0.004, 6.25 - i * 0.44]); a.add(new T.RingGeometry(2.52, 2.58, 96, 1), '#b08a4c', [0, F + 0.004, 0], [-H, 0, 0], 0.1);
  // La coque gonflée : toile tendue dehors, doublure dedans, et les fuseaux qui la tiennent.
  const voute = (r: number, k: number, c: string) => { const g = new T.SphereGeometry(r, 72, 18, 0, Math.PI * 2, VERR, H - VERR); g.scale(1, k, 1); a.add(g, c, [0, CEINT, 0], undefined, 0.1); }; voute(RE, 0.72, VOUTE_EXT); voute(RI, 0.7, VOUTE);
  const arc = (r: number, k: number, w: number, e: number, c: string) => { const t = new T.TorusGeometry(r, e, 6, 22, H - VERR); t.scale(1, k, 1); t.rotateY(w); a.add(t, c, [0, CEINT, 0], undefined, 0.3); };
  for (let i = 0; i < 24; i++) { const w = (i * Math.PI) / 12; arc(RE * 1.004, 0.72, w, i % 2 ? 0.022 : 0.055, i % 2 ? '#8a8f96' : GRIS); if (i % 2 === 0) arc(RI * 0.99, 0.7, w, 0.05, ACIER); }
  for (const y of [0.33, 0.66, 0.92]) { const w = y; a.add(new T.TorusGeometry(RE * Math.cos(w) + 0.01, 0.018, 5, 72), '#cfc8b4', [0, CEINT + RE * 0.72 * Math.sin(w), 0], [H, 0, 0]); }
  // Verrière : le ciel se voit vraiment à travers.
  const [vh, vb] = [CEINT + RE * 0.72 * Math.cos(VERR), CEINT + RI * 0.7 * Math.cos(VERR)]; const [rh, rb] = [RE * Math.sin(VERR), RI * Math.sin(VERR)]; a.add(new T.CylinderGeometry(rh, rb, vh - vb, 56, 1, true), BLANC, [0, (vh + vb) / 2, 0]).add(new T.TorusGeometry(rh, 0.1, 10, 56), ALU, [0, vh, 0], [H, 0, 0], 0.4).add(new T.TorusGeometry(rb, 0.07, 10, 56), GRIS, [0, vb, 0], [H, 0, 0], 0.3).add(new T.TorusGeometry(rh * 0.52, 0.035, 6, 40), ALU, [0, vh + 0.22, 0], [H, 0, 0], 0.4).cyl(0.2, 0.24, 0.1, ALU, [0, vh + 0.31, 0], undefined, 0.4, 24);
  for (let i = 0; i < 8; i++) { const w = (i * Math.PI) / 4; a.bar(cercle(w, rh, vh), cercle(w, rh * 0.52, vh + 0.22), 0.032, ALU).bar(cercle(w, rh * 0.52, vh + 0.22), cercle(w, 0.2, vh + 0.31), 0.028, ALU); }
  // Bride boulonnée au haut de la ceinture, jupe au sol, raidisseurs, sangles et piquets d'ancrage.
  a.add(new T.TorusGeometry(RE * 1.008, 0.1, 8, 96), ALU, [0, CEINT, 0], [H, 0, 0], 0.3).add(new T.TorusGeometry(RI - 0.02, 0.07, 8, 96), GRIS, [0, CEINT, 0], [H, 0, 0], 0.3);
  for (let i = 0; i < 80; i++) { const w = (i + 0.5) * 0.07854; a.cyl(0.026, 0.026, 0.05, i % 2 ? ALU : GRIS, cercle(w, RE + 0.12, CEINT + 0.05), undefined, 0.4, 6); }
  const libre = (w: number, m: number) => Math.abs(w) > 0.22 + m && BAIES.every((b) => Math.abs(w - b) > DEMI + m);
  for (let i = 0; i < 48; i++) { const w = -Math.PI + (i + 0.5) * 0.1309; if (libre(w, 0.03)) a.box([0.09, CEINT - 0.1, 0.07], i % 3 ? BLANC : ALU, cercle(w, RE + 0.02, CEINT / 2 - 0.05), [0, w, 0]); if (libre(w, 0.05) && i % 3 === 1) { a.bar(cercle(w, RE + 0.12, CEINT - 0.08), cercle(w, RE + 0.62, 0.12), 0.02, '#cfc8b4').add(penche([0.1, 0.2, 0.07], -0.22), ROUGE, cercle(w, RE + 0.4, 1.05), [0, w, 0]).cyl(0.05, 0.07, 0.4, GRIS, cercle(w, RE + 0.64, 0.05)); } }
  // Câbles et conduites qui font le tour, coupés devant le sas.
  for (const [y, e, c] of [[0.42, 0.045, GRIS], [0.55, 0.028, SOMBRE], [0.64, 0.028, OR]] as const) { const t = new T.TorusGeometry(RE + 0.1, e, 6, 90, Math.PI * 2 - 0.48); t.rotateX(H); t.rotateY(-H - 0.24); a.add(t, c, [0, y, 0], [0, 0, 0], 0.3); }
  // Baies : embrasure, meneaux, et volets relevés prêts à tomber en cas de tempête solaire.
  for (const b of BAIES) {
    const L = 2 * 6.8 * Math.sin(DEMI); const g = new Atelier(true); const [m, h] = [(B0 + B1) / 2, B1 - B0];
    g.box([L + 0.2, 0.09, 0.74], LAQUE, [0, B0 - 0.02, 0]).box([L + 0.2, 0.09, 0.74], LAQUE, [0, B1 + 0.02, 0]); for (const s of [-1, 1]) g.box([0.1, h, 0.74], LAQUE, [(s * L) / 2, m, 0]); for (const u of [-0.17, 0.17]) g.box([0.06, h, 0.12], ALU, [u * L * 1.05, m, 0.08]);
    g.box([L + 0.34, 0.1, 0.06], ALU, [0, B0 - 0.05, 0.4]).box([L + 0.34, 0.1, 0.06], ALU, [0, B1 + 0.05, 0.4]); for (let i = 0; i < 14; i++) for (const y of [B0 - 0.05, B1 + 0.05]) g.cyl(0.016, 0.016, 0.025, GRIS, [(i / 13 - 0.5) * (L + 0.2), y, 0.44], [H, 0, 0], 0.4, 6);
    g.box([L + 0.1, 0.05, 0.42], TOILE, [0, B1 + 0.2, 0.62], [0.2, 0, 0]); for (const s of [-1, 1]) g.bar([s * L * 0.46, B1 + 0.18, 0.8], [s * L * 0.46, B1 - 0.2, 0.42], 0.014, GRIS);
    const M = new T.Matrix4().makeRotationY(b).setPosition(...cercle(b, 6.72, 0)); for (const q of g.g) { q.applyMatrix4(M); a.g.push(q); }
  }
  // Le sas : un caisson à parois épaisses, cloison et porte à chaque bout.
  const [zl, zm] = [EXT - INT - 0.12, (EXT + INT) / 2]; for (const s of [-1, 1]) a.box([0.35, PLAF + 0.55, zl], BLANC, [s * (CHAMBRE + 0.175), PLAF / 2 - 0.1, zm]); a.box([3, 0.3, zl + 0.1], BLANC, [0, PLAF + 0.15, zm]).box([2.4, 0.5, zl + 0.2], SOLP, [0, F - 0.25, zm]);
  for (const [z, e] of [[INT - 0.1, -1], [EXT + 0.09, 1]]) {
    const teinte = e < 0 ? LAQUE : BLANC; for (const s of [-1, 1]) a.box([0.78, PLAF + 0.55, 0.1], teinte, [s * (PASSE + 0.39), PLAF / 2 - 0.1, z]).box([0.07, LINTEAU - F, 0.14], SOMBRE, [s * (PASSE + 0.035), (LINTEAU + F) / 2, z]); a.box([PASSE * 2 + 0.06, PLAF + 0.18 - LINTEAU, 0.1], teinte, [0, (PLAF + 0.18 + LINTEAU) / 2, z]).box([PASSE * 2 + 0.14, 0.07, 0.14], SOMBRE, [0, LINTEAU + 0.03, z]).box([PASSE * 2, 0.03, 0.16], ALU, [0, F + 0.005, z]);
    const f = z + e * 0.06; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) a.cyl(0.018, 0.018, 0.025, ALU, [s * 1.43, 0.35 + i * 0.28, f], [H, 0, 0], 0.4, 6);
    // Clavier, bouton d'urgence, mains courantes et bandes d'alerte.
    a.box([0.18, 0.28, 0.05], SOMBRE, [1.12, 1.42, f]); for (let i = 0; i < 12; i++) a.box([0.03, 0.03, 0.02], ALU, [1.075 + (i % 3) * 0.045, 1.33 + Math.floor(i / 3) * 0.045, f + e * 0.03]); a.cyl(0.05, 0.05, 0.05, ROUGE, [1.12, 1.68, f + e * 0.02], [H, 0, 0], 0.4, 20).box([0.15, 0.15, 0.02], OR, [1.12, 1.68, f]);
    for (const x of [-0.95, 0.9]) a.bar([x, 0.75, f + e * 0.09], [x, 1.95, f + e * 0.09], 0.02, OR).bar([x, 0.8, f], [x, 0.8, f + e * 0.09], 0.015, GRIS).bar([x, 1.9, f], [x, 1.9, f + e * 0.09], 0.015, GRIS);
    for (let i = 0; i < 12; i++) a.add(new T.BoxGeometry(0.05, 0.13, 0.006), i % 2 ? SOMBRE : OR, [-0.69 + i * 0.1255, LINTEAU + 0.13, f - e * 0.005], [0, 0, -0.5]);
  }
  pochoir(a, 'A1', -1.17, 2.15, EXT + 0.145, 0.24, SOMBRE); pochoir(a, 'A1', -1.17, 2.15, INT - 0.155, 0.2, SOMBRE, -1);
  // Coins du caisson, projecteurs, caméra et tableau de raccords à gauche de la porte.
  for (const s of [-1, 1]) { a.box([0.1, PLAF + 0.5, 0.1], ALU, [s * 1.5, PLAF / 2 - 0.05, EXT + 0.05]).box([0.1, 0.1, zl], ALU, [s * 1.5, PLAF + 0.26, zm]); a.cyl(0.1, 0.13, 0.16, SOMBRE, [s * 1.15, PLAF + 0.4, EXT + 0.16], [H - 0.5, 0, 0], 0.3, 24).bar([s * 1.15, PLAF + 0.28, EXT], [s * 1.15, PLAF + 0.42, EXT + 0.08], 0.02, GRIS); for (let i = 0; i < 4; i++) a.box([0.05, 1.9, 0.09], BLANC, [s * 1.51, 1.35, INT + 0.75 + i * 0.75]); a.bar([s * 1.62, 1.15, INT + 0.8], [s * 1.62, 1.15, EXT - 0.1], 0.02, OR); for (let i = 0; i < 4; i++) a.bar([s * 1.5, 1.15, INT + 0.85 + i * 0.75], [s * 1.62, 1.15, INT + 0.85 + i * 0.75], 0.015, GRIS); }
  a.box([0.12, 0.1, 0.2], BLANC, [0, PLAF + 0.36, EXT + 0.1], [0.3, 0, 0]).cyl(0.035, 0.04, 0.08, SOMBRE, [0, PLAF + 0.33, EXT + 0.23], [H + 0.3, 0, 0], 1, 16); a.box([0.4, 0.5, 0.07], GRIS, [-1.17, 0.98, EXT + 0.16]); for (let i = 0; i < 4; i++) { const [x, y] = [-1.27 + (i % 2) * 0.2, 0.87 + Math.floor(i / 2) * 0.22]; a.cyl(0.055, 0.06, 0.08, [OR, ROUGE, BLEU, ALU][i], [x, y, EXT + 0.22], [H, 0, 0], 0.4, 18).cyl(0.03, 0.03, 0.1, SOMBRE, [x, y, EXT + 0.23], [H, 0, 0], 0.3, 12); }
  a.tuyau([[-1.27, 0.87, EXT + 0.27], [-1.3, 0.5, EXT + 0.42], [-1.55, 0.14, EXT + 0.4], [-1.95, 0.08, EXT - 0.4], [-2.1, 0.2, EXT - 1.4], [-1.95, 0.42, 7.05]], 0.032, SOMBRE).tuyau([[-1.07, 0.87, EXT + 0.27], [-1.12, 0.42, EXT + 0.5], [-1.6, 0.1, EXT + 0.55], [-2.15, 0.08, EXT - 0.3], [-2.3, 0.3, EXT - 1.5], [-2.2, 0.55, 6.85]], 0.026, OR);
  // Rampe en caillebotis, avec garde-corps.
  const [z0, z1] = [EXT + 0.14, EXT + 1.85]; const pente = Math.atan2(F + 0.05, z1 - z0); a.box([1.9, 0.07, Math.hypot(z1 - z0, F + 0.05)], GRIS, [0, (F - 0.05) / 2 - 0.035, (z0 + z1) / 2], [pente, 0, 0]); for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16; a.add(new T.BoxGeometry(1.8, 0.016, 0.03), i % 4 ? ALU : OR, [0, F - u * (F + 0.05) + 0.006, z0 + u * (z1 - z0)], [pente, 0, 0]); }
  for (const s of [-1, 1]) { const x = s * 1.02; a.bar([x, 0, z0 + 0.1], [x, F + 1.05, z0 + 0.1], 0.026, ALU).bar([x, -0.1, z1 - 0.1], [x, 0.95, z1 - 0.1], 0.026, ALU).bar([x, F + 1.05, z0 + 0.1], [x, 0.95, z1 - 0.1], 0.028, OR).bar([x, F + 0.55, z0 + 0.1], [x, 0.5, z1 - 0.1], 0.016, ALU); }
  return a.end();
}

/** Un vantail : joint, raidisseurs, hublot, poignée et bandes d'alerte. `s` : -1 à gauche, 1 à droite. */
function vantail(s: number): T.BufferGeometry {
  const a = new Atelier(true); const [w, h, y] = [PASSE + 0.01, LINTEAU - F - 0.01, (LINTEAU + F) / 2]; const x = (s * w) / 2;
  a.box([w, h, 0.05], '#c8ccd2', [x, y, 0]).box([0.025, h, 0.075], SOMBRE, [s * 0.013, y, 0]); for (const e of [-1, 1]) { const z = e * 0.032; for (const q of [-0.36, 0.02, 0.4]) a.box([w * 0.8, 0.045, 0.03], ALU, [x, y + q * h, z]); a.box([0.26, 0.42, 0.02], SOMBRE, [x, 1.78, z]).box([0.2, 0.36, 0.03], VERRE, [x, 1.78, z], undefined, 1).bar([s * 0.12, 1.12, z + e * 0.05], [s * 0.12, 1.42, z + e * 0.05], 0.017, OR).bar([s * 0.12, 1.14, z], [s * 0.12, 1.14, z + e * 0.05], 0.013, GRIS).bar([s * 0.12, 1.4, z], [s * 0.12, 1.4, z + e * 0.05], 0.013, GRIS); for (let i = 0; i < 6; i++) a.add(new T.BoxGeometry(0.055, 0.15, 0.005), i % 2 ? SOMBRE : OR, [s * (0.07 + i * 0.117), 0.42, z - e * 0.004], [0, 0, -0.5]); }
  return a.end();
}

/** L'aménagement : de quoi dormir, manger, travailler, cultiver et respirer. */
function meubles(): T.BufferGeometry {
  const a = new Atelier(true);
  /** Construit un meuble dos au mur, face au centre, puis le met à sa place. */
  const la = (w: number, r: number, f: (b: Atelier) => void) => { const b = new Atelier(true); f(b); const M = new T.Matrix4().makeRotationY(w + Math.PI).setPosition(Math.sin(w) * r, F, Math.cos(w) * r); for (const g of b.g) { g.applyMatrix4(M); a.g.push(g); } };
  const plante = (b: Atelier, x: number, y: number, z: number, k: number, n = 7) => { for (let i = 0; i < n; i++) { const w = i * 2.4 + x * 9; const g = new T.SphereGeometry(0.075 * k, 7, 5); g.scale(0.55, 0.16, 1.25); b.add(g, i % 3 ? FEUILLE : '#6d9a48', [x + Math.sin(w) * 0.05 * k, y + 0.05 * k + (i % 3) * 0.035 * k, z + Math.cos(w) * 0.05 * k], [-0.45, w, 0], 0.1); } };
  /** Pièce tournée : un profil (rayon, hauteur) qui fait le tour, avec ses chanfreins. */
  const tour = (l: [number, number][], c: string, at: P3, sh = 0.2, seg = 40) => a.add(new T.LatheGeometry(l.map(([r, y]) => new T.Vector2(r, y)), seg), c, at, undefined, sh);
  /** Platine vissée au sol : disque chanfreiné, joint noir, et ses boulons à rondelle. */
  const platine = (x: number, z: number, r: number, n: number) => { tour([[0.001, 0.03], [r * 0.55, 0.03], [r * 0.62, 0.024], [r - 0.012, 0.02], [r, 0.01], [r, -0.002]], ACIER, [x, F, z], 0.3).add(new T.TorusGeometry(r + 0.003, 0.006, 5, 40), SOMBRE, [x, F + 0.002, z], [H, 0, 0]); for (let i = 0; i < n; i++) { const w = (i / n) * Math.PI * 2 + 0.3; const [u, v] = [x + Math.sin(w) * r * 0.8, z + Math.cos(w) * r * 0.8]; a.cyl(0.02, 0.02, 0.005, ALU, [u, F + 0.025, v], undefined, 0.4, 16).cyl(0.012, 0.0135, 0.014, GRIS, [u, F + 0.033, v], undefined, 0.4, 6); } };
  // Table ronde sous la verrière, quatre tabourets vissés au sol, un repas en cours.
  tour([[0.001, 0.785], [0.78, 0.785], [0.8, 0.78], [0.812, 0.768], [0.812, 0.752], [0.795, 0.738], [0.001, 0.738]], LAQUE, [0, F, 0], 0.3, 64).add(new T.TorusGeometry(0.813, 0.012, 8, 64), SOMBRE, [0, F + 0.76, 0], [H, 0, 0]); tour([[0.2, 0.738], [0.18, 0.7], [0.085, 0.64], [0.07, 0.58], [0.07, 0.14], [0.09, 0.07], [0.15, 0.03]], ACIER, [0, F, 0], 0.4); platine(0, 0, 0.36, 8); for (let i = 0; i < 4; i++) { const w = i * H; a.bar([Math.sin(w) * 0.07, F + 0.6, Math.cos(w) * 0.07], [Math.sin(w) * 0.6, F + 0.725, Math.cos(w) * 0.6], 0.014, ACIER); }
  for (let i = 0; i < 4; i++) {
    const w = i * H + 0.785; const [x, , z] = cercle(w, 1.28, 0); const o: P3 = [x, F, z]; platine(x, z, 0.17, 5);
    // Pied à soufflet, repose-pieds, plateau embouti, puis un coussin bordé d'un passepoil et boutonné.
    tour([[0.06, 0.03], [0.045, 0.06], [0.034, 0.09], [0.034, 0.2], [0.044, 0.205], [0.044, 0.235], [0.028, 0.24], [0.028, 0.36], [0.06, 0.39], [0.15, 0.405], [0.19, 0.415], [0.196, 0.425], [0.196, 0.437], [0.185, 0.442]], ACIER, o, 0.4, 32).add(new T.TorusGeometry(0.135, 0.011, 8, 36), ACIER, [x, F + 0.17, z], [H, 0, 0], 0.4); for (let k = 0; k < 3; k++) { const u = w + k * 2.0944; a.bar([x, F + 0.17, z], [x + Math.sin(u) * 0.135, F + 0.17, z + Math.cos(u) * 0.135], 0.008, ACIER); }
    const c = i % 2 ? NUIT : DRAP; tour([[0.001, 0.487], [0.02, 0.488], [0.05, 0.499], [0.12, 0.503], [0.165, 0.497], [0.188, 0.482], [0.196, 0.464], [0.192, 0.447], [0.18, 0.441]], c, o, 0.05, 48).add(new T.TorusGeometry(0.1955, 0.0055, 6, 48), SOMBRE, [x, F + 0.463, z], [H, 0, 0]).cyl(0.012, 0.012, 0.008, SOMBRE, [x, F + 0.491, z], undefined, 0.2, 14); for (let k = 0; k < 6; k++) { const u = k * 1.0472; a.bar([x + Math.sin(u) * 0.025, F + 0.4935, z + Math.cos(u) * 0.025], [x + Math.sin(u) * 0.15, F + 0.5035, z + Math.cos(u) * 0.15], 0.0022, SOMBRE); }
    const p = cercle(w, 0.5, 0); tour([[0.001, 0.79], [0.085, 0.79], [0.1, 0.794], [0.128, 0.807], [0.131, 0.805], [0.104, 0.786]], ACIER, [p[0], F, p[2]], 0.4, 32); if (i % 2) tour([[0.001, 0.79], [0.03, 0.79], [0.034, 0.796], [0.036, 0.874], [0.033, 0.874], [0.03, 0.86], [0.001, 0.858]], [LAQUE, ROUGE, LAQUE, BLEU][i], [p[0] * 1.32, F, p[2] * 0.9], 0.3, 24);
  }
  a.box([0.24, 0.012, 0.17], SOMBRE, [0.3, F + 0.792, 0.02], [0, 0.4, 0]).cyl(0.085, 0.065, 0.12, LAQUE, [0, F + 0.846, 0], undefined, 0.2, 20); plante(a, 0, F + 0.885, 0, 1.2, 10);
  /** Banc : piétement en équerre boulonné au sol, assise en segments bordés. `l` : longueur. `haut` : dessus de l'assise. */
  const banc = (b: Atelier, l: number, haut: number, z: number, p: number, c: string, n: number) => {
    for (const x of [-l / 2 + 0.16, ...(l > 1.4 ? [0] : []), l / 2 - 0.16]) { b.box([0.05, haut - 0.14, p * 0.82], ACIER, [x, (haut - 0.14) / 2 + 0.012, z], undefined, 0.4, 0.3).box([0.17, 0.014, p * 0.9], ACIER, [x, 0.008, z], undefined, 0.4); for (const u of [-1, 1]) for (const v of [-1, 1]) b.cyl(0.017, 0.017, 0.004, ALU, [x + u * 0.057, 0.017, z + v * p * 0.34], undefined, 0.4, 14).cyl(0.0105, 0.012, 0.013, GRIS, [x + u * 0.057, 0.025, z + v * p * 0.34], undefined, 0.4, 6); }
    b.box([l, 0.05, p], ACIER, [0, haut - 0.115, z], undefined, 0.4, 0.35); const w = l / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * w - l / 2; b.add(new RoundedBoxGeometry(w - 0.008, 0.092, p + 0.012, 4, 0.032), c, [x, haut - 0.046, z], undefined, 0.05); for (const e of [-1, 1]) b.bar([x - w / 2 + 0.03, haut - 0.022, z + e * (p / 2 + 0.002)], [x + w / 2 - 0.03, haut - 0.022, z + e * (p / 2 + 0.002)], 0.0042, SOMBRE); }
  };
  // Deux couchettes superposées, avec draps, oreillers, échelle, rideau et rangements dessous.
  la(-1.8, RI - 0.05, (b) => {
    for (const x of [-1.04, 1.04]) for (const z of [0.42, 1.2]) b.bar([x, 0, z], [x, 2.05, z], 0.028, ALU); for (const y of [0.42, 1.35]) { b.box([2.12, 0.09, 0.86], LAQUE, [0, y, 0.8]).box([2, 0.13, 0.78], MATELAS, [0, y + 0.11, 0.8], undefined, 0.05, 0.4).box([1.28, 0.05, 0.82], y < 1 ? DRAP : NUIT, [0.34, y + 0.18, 0.8], undefined, 0.05, 0.4).box([0.4, 0.1, 0.55], LIN, [-0.76, y + 0.2, 0.8], [0, 0, 0.1], 0.05, 0.45).bar([-0.35, y + 0.34, 1.22], [1.02, y + 0.34, 1.22], 0.015, OR); b.box([0.16, 0.05, 0.07], GRIS, [-0.92, y + 0.62, 0.42]); }
    for (const x of [0.5, 0.86]) b.bar([x, 0, 1.26], [x, 1.5, 1.26], 0.018, ALU); for (let i = 1; i < 5; i++) b.bar([0.5, i * 0.29, 1.26], [0.86, i * 0.29, 1.26], 0.015, ALU); for (const x of [-0.68, 0, 0.68]) b.box([0.62, 0.3, 0.7], LAQUE, [x, 0.19, 0.82]).box([0.2, 0.025, 0.03], SOMBRE, [x, 0.25, 1.18]); b.bar([-1.04, 2.02, 1.2], [1.04, 2.02, 1.2], 0.014, GRIS); for (let i = 0; i < 6; i++) b.cyl(0.035, 0.045, 0.62, NUIT, [-1 + i * 0.065, 1.7, 1.2], undefined, 0.05, 8);
  });
  // Coin repas : évier, plaque, tiroirs, étagère de rations et réserve d'eau.
  la(-2.72, RI - 0.08, (b) => {
    b.box([1.9, 0.86, 0.6], LAQUE, [0, 0.45, 0.55]).box([1.96, 0.045, 0.66], '#9298a0', [0, 0.9, 0.56]).box([0.46, 0.02, 0.36], SOMBRE, [-0.52, 0.918, 0.56]).tuyau([[-0.52, 0.92, 0.34], [-0.52, 1.18, 0.34], [-0.52, 1.22, 0.44], [-0.52, 1.14, 0.52]], 0.014, ALU, 0.5); for (let i = 0; i < 2; i++) b.cyl(0.11, 0.11, 0.012, SOMBRE, [0.12 + i * 0.3, 0.927, 0.56], undefined, 0.6, 28);
    for (let i = 0; i < 4; i++) for (const y of [0.24, 0.52, 0.76]) b.box([0.45, y > 0.7 ? 0.17 : 0.26, 0.02], LAQUE, [-0.71 + i * 0.473, y, 0.86]).box([0.15, 0.018, 0.025], SOMBRE, [-0.71 + i * 0.473, y + 0.05, 0.875]);
    b.box([1.8, 0.03, 0.3], ALU, [0, 1.5, 0.44]).box([1.8, 0.03, 0.3], ALU, [0, 1.86, 0.44]); for (let i = 0; i < 13; i++) b.box([0.09 + (i % 3) * 0.018, 0.17 + (i % 4) * 0.025, 0.16], [OR, LAQUE, ROUGE, '#5f7f96', LAQUE][i % 5], [-0.82 + i * 0.137, 1.62, 0.44]); for (let i = 0; i < 8; i++) b.cyl(0.05, 0.05, 0.19, i % 2 ? ALU : LAQUE, [-0.75 + i * 0.2, 1.97, 0.44], undefined, 0.4, 16); b.box([0.42, 0.32, 0.34], SOMBRE, [0.68, 1.09, 0.5]).box([0.28, 0.22, 0.01], VERRE, [0.63, 1.09, 0.675], undefined, 1);
  });
  // Étagères de culture sous lampes roses : trois plateaux de salades et de radis.
  la(2.79, RI - 0.1, (b) => { for (const x of [-0.9, 0.9]) for (const z of [0.32, 0.86]) b.bar([x, 0, z], [x, 2, z], 0.022, ALU); for (const y of [0.35, 0.92, 1.49]) { b.box([1.76, 0.12, 0.54], LAQUE, [0, y, 0.59]).box([1.66, 0.02, 0.44], '#4a3a2c', [0, y + 0.062, 0.59]).box([1.76, 0.04, 0.3], ALU, [0, y + 0.52, 0.59]); for (let i = 0; i < 8; i++) for (const z of [0.47, 0.71]) plante(b, -0.72 + i * 0.205, y + 0.07, z, 0.8 + ((i * 7 + y * 10) % 5) * 0.12, 6); b.bar([-0.88, y - 0.03, 0.9], [0.88, y - 0.03, 0.9], 0.014, BLEU); } b.cyl(0.16, 0.16, 0.24, BLEU, [-0.6, 0.13, 0.6], undefined, 0.3, 24).tuyau([[-0.6, 0.25, 0.6], [-0.95, 0.4, 0.8], [-0.95, 1.4, 0.88], [-0.88, 1.46, 0.9]], 0.014, BLEU); });
  // Poste de travail : trois écrans, clavier, radio et fauteuil.
  la(1.95, RI - 0.1, (b) => {
    b.box([2.3, 0.045, 0.72], LAQUE, [0, 0.76, 0.72]); for (const x of [-1.05, 1.05]) b.box([0.06, 0.74, 0.62], GRIS, [x, 0.37, 0.72]); for (const [x, t] of [[-0.74, 0.32], [0, 0], [0.74, -0.32]]) b.box([0.66, 0.42, 0.035], SOMBRE, [x, 1.2, 0.5 + Math.abs(x) * 0.16], [-0.06, t, 0]).bar([x, 0.78, 0.46 + Math.abs(x) * 0.16], [x, 1.05, 0.47 + Math.abs(x) * 0.16], 0.022, ALU);
    b.box([0.46, 0.022, 0.16], SOMBRE, [0, 0.795, 0.84]); for (let i = 0; i < 40; i++) b.add(new T.BoxGeometry(0.03, 0.01, 0.026), LAQUE, [-0.18 + (i % 10) * 0.04, 0.81, 0.79 + Math.floor(i / 10) * 0.034]); b.box([0.3, 0.16, 0.22], GRIS, [0.84, 0.86, 0.74]); for (let i = 0; i < 3; i++) b.cyl(0.018, 0.018, 0.03, OR, [0.75 + i * 0.08, 0.87, 0.86], [H, 0, 0], 0.4, 12); b.cyl(0.035, 0.03, 0.09, ROUGE, [-0.7, 0.825, 0.88], undefined, 0.3, 18);
    b.box([0.46, 0.08, 0.44], SOMBRE, [0, 0.47, 1.36], undefined, 0.1, 0.4).box([0.44, 0.52, 0.07], SOMBRE, [0, 0.82, 1.6], [0.12, 0, 0], 0.1, 0.4).cyl(0.03, 0.03, 0.36, ALU, [0, 0.25, 1.36], undefined, 0.4, 14); for (let i = 0; i < 5; i++) { const w = i * 1.2566; b.bar([0, 0.08, 1.36], [Math.sin(w) * 0.28, 0.04, 1.36 + Math.cos(w) * 0.28], 0.018, GRIS); } for (const s of [-1, 1]) b.box([0.05, 0.03, 0.28], GRIS, [s * 0.26, 0.68, 1.38]);
  });
  // Vestiaire près du sas : casques, bouteilles, gants, et banc pour enfiler ses bottes.
  la(0.98, RI - 0.06, (b) => { b.box([1, 2, 0.06], LAQUE, [0, 1.05, 0.28]).box([1, 0.04, 0.42], ALU, [0, 1.72, 0.46]); for (const s of [-1, 1]) b.box([0.05, 0.44, 0.38], ACIER, [s * 0.4, 0.23, 0.52], undefined, 0.4, 0.3).box([0.16, 0.014, 0.4], ACIER, [s * 0.4, 0.008, 0.52]).cyl(0.0115, 0.013, 0.014, GRIS, [s * 0.4 + 0.05, 0.022, 0.65], undefined, 0.4, 6).cyl(0.0115, 0.013, 0.014, GRIS, [s * 0.4 - 0.05, 0.022, 0.65], undefined, 0.4, 6); /* Lattes à bords ronds, chacune tenue par deux vis. */ for (let i = 0; i < 4; i++) { b.add(new RoundedBoxGeometry(1, 0.034, 0.088, 3, 0.012), i % 2 ? BOIS : '#94724e', [0, 0.468, 0.37 + i * 0.1], undefined, 0.1); for (const s of [-1, 1]) b.cyl(0.009, 0.009, 0.004, GRIS, [s * 0.4, 0.4855, 0.37 + i * 0.1], undefined, 0.4, 12); } for (const s of [-1, 1]) { const x = s * 0.25; const g = new T.SphereGeometry(0.15, 28, 20); b.add(g, LAQUE, [x, 1.9, 0.47], undefined, 0.3).add(new T.SphereGeometry(0.153, 28, 12, 0.35, 2.44, 0.75, 1.15), DORE, [x, 1.9, 0.475], undefined, 1).add(new T.TorusGeometry(0.115, 0.018, 8, 28), ALU, [x, 1.76, 0.47], [H, 0, 0], 0.4).box([0.36, 0.62, 0.2], TOILE, [x, 1.28, 0.42], undefined, 0.05, 0.4).box([0.14, 0.1, 0.05], GRIS, [x, 1.36, 0.54]); for (const q of [-1, 1]) b.cyl(0.055, 0.045, 0.5, TOILE, [x + q * 0.2, 1.24, 0.42], [0, 0, q * 0.12], 0.05, 14).box([0.1, 0.22, 0.26], GRIS, [x + q * 0.07, 0.13, 0.52], undefined, 0.1, 0.3); } });
  // Survie : bouteilles d'oxygène, épurateur, vannes et manomètres.
  la(-0.97, RI - 0.06, (b) => { b.box([1, 1.95, 0.08], GRIS, [0, 1, 0.24]); for (let i = 0; i < 4; i++) { const x = -0.37 + i * 0.247; b.cyl(0.1, 0.1, 1.1, i % 2 ? LAQUE : BLEU, [x, 0.62, 0.42], undefined, 0.35, 24).add(new T.SphereGeometry(0.1, 24, 8, 0, 6.283, 0, H), i % 2 ? LAQUE : BLEU, [x, 1.17, 0.42], undefined, 0.35).cyl(0.025, 0.03, 0.1, ALU, [x, 1.31, 0.42], undefined, 0.4, 12).tuyau([[x, 1.34, 0.42], [x, 1.45, 0.4], [x * 0.7, 1.52, 0.34]], 0.012, OR); } for (const y of [0.35, 0.92]) b.box([1, 0.05, 0.03], ALU, [0, y, 0.53]); b.box([0.9, 0.42, 0.2], LAQUE, [0, 1.74, 0.36]); for (let i = 0; i < 3; i++) b.cyl(0.055, 0.055, 0.025, LAQUE, [-0.3 + i * 0.15, 1.78, 0.47], [H, 0, 0], 0.4, 24).add(new T.TorusGeometry(0.055, 0.009, 6, 24), SOMBRE, [-0.3 + i * 0.15, 1.78, 0.48]).box([0.006, 0.04, 0.006], ROUGE, [-0.3 + i * 0.15, 1.79, 0.485], [0, 0, 0.5 - i * 0.6]); for (let i = 0; i < 7; i++) b.box([0.2, 0.012, 0.02], SOMBRE, [0.28, 1.62 + i * 0.035, 0.465]); });
  // Écoutilles rondes vers les autres bâtiments, fermées et numérotées d'un anneau de couleur.
  ECOUTILLES.forEach((w, i) => la(w, RI - 0.02, (b) => { b.cyl(0.9, 0.93, 0.12, LAQUE, [0, 1.1, 0.06], [H, 0, 0], 0.2, 48).add(new T.TorusGeometry(0.84, 0.05, 10, 48), SOMBRE, [0, 1.1, 0.13]).cyl(0.8, 0.8, 0.09, LAQUE, [0, 1.1, 0.13], [H, 0, 0], 0.3, 48).add(new T.TorusGeometry(0.62, 0.02, 6, 48), [OR, FEUILLE, BLEU, ROUGE, ALU][i], [0, 1.1, 0.178]).add(new T.TorusGeometry(0.2, 0.02, 8, 32), OR, [0, 1.1, 0.25], undefined, 0.4).cyl(0.04, 0.05, 0.12, ALU, [0, 1.1, 0.2], [H, 0, 0], 0.4, 16); for (let k = 0; k < 12; k++) { const u = k * 0.5236; b.cyl(0.03, 0.03, 0.04, GRIS, [Math.sin(u) * 0.88, 1.1 + Math.cos(u) * 0.88, 0.13], [H, 0, 0], 0.4, 6); if (k % 4 === 0) b.bar([0, 1.1, 0.25], [Math.sin(u) * 0.2, 1.1 + Math.cos(u) * 0.2, 0.25], 0.013, ALU).box([0.12, 0.08, 0.06], GRIS, [Math.sin(u + 0.5) * 0.74, 1.1 + Math.cos(u + 0.5) * 0.74, 0.18], [0, 0, -u - 0.5]); } }));
  // Banquettes sous les baies, avec un coussin et de quoi lire.
  for (const s of BAIES) la(s, RI - 0.05, (b) => { banc(b, 1.9, 0.48, 0.42, 0.44, s > 0 ? NUIT : DRAP, 3); for (let i = 0; i < 3; i++) b.box([0.2, 0.025, 0.14], [ROUGE, OR, BLEU][i], [0.7, 0.494 + i * 0.026, 0.4], [0, i * 0.3, 0]); });
  // Au plafond : gaine d'air, bouches, chemins de câbles et luminaires.
  a.add(new T.TorusGeometry(6.02, 0.13, 10, 72), LAQUE, [0, 2.93, 0], [H, 0, 0]).add(new T.TorusGeometry(6.2, 0.03, 6, 72), OR, [0, 2.72, 0], [H, 0, 0]).add(new T.TorusGeometry(6.27, 0.03, 6, 72), SOMBRE, [0, 2.65, 0], [H, 0, 0]);
  for (let i = 0; i < 12; i++) { const w = (i + 0.5) * 0.5236; a.add(penche([0.42, 0.12, 0.05], 0.5), GRIS, cercle(w, 5.9, 2.9), [0, w, 0]); for (let k = 0; k < 4; k++) a.add(penche([0.38, 0.008, 0.02], 0.5), SOMBRE, [Math.sin(w) * 5.87, 2.862 + k * 0.026, Math.cos(w) * 5.87], [0, w, 0]); a.add(new T.TorusGeometry(6.02, 0.145, 8, 3, 0.03).rotateX(H).rotateY(w), GRIS, [0, 2.93, 0]).add(penche([1.4, 0.07, 0.22], 0.72), ACIER, cercle(w, 5.015, 5.425), [0, w, 0], 0.4); for (const u of [-0.5, 0.5]) { const [c, n] = [Math.cos(w) * u, Math.sin(w) * u]; a.bar([Math.sin(w) * 5.03 + c, 5.44, Math.cos(w) * 5.03 - n], [Math.sin(w) * 5.12 + c, 5.56, Math.cos(w) * 5.12 - n], 0.016, SOMBRE); } }
  // Dans le sas : mains courantes, brosses à poussière, ombilicaux et manomètre.
  for (const s of [-1, 1]) { const x = s * (CHAMBRE - 0.09); a.bar([x, F + 1.02, 7.05], [x, F + 1.02, 9.5], 0.02, OR); for (const z of [7.1, 8.28, 9.45]) a.bar([s * CHAMBRE, F + 1.02, z], [x, F + 1.02, z], 0.014, GRIS); for (const z of [7.4, 8.28, 9.16]) a.box([0.03, 0.62, 0.74], LAQUE, [s * (CHAMBRE - 0.012), F + 0.5, z]).box([0.03, 0.72, 0.74], LAQUE, [s * (CHAMBRE - 0.012), F + 1.55, z]); a.box([0.12, 0.05, 2.2], ALU, [s * 0.72, PLAF - 0.03, 8.28]); a.tuyau([[x, F + 1.5, 7.7], [x - s * 0.02, F + 1.1, 7.78], [x - s * 0.02, F + 1.02, 7.95], [x, F + 1.42, 8.05]], 0.022, s > 0 ? BLEU : ROUGE).cyl(0.05, 0.05, 0.08, ALU, [x + s * 0.05, F + 1.52, 7.7], [0, 0, H], 0.4, 16).box([0.05, 0.26, 0.08], BOIS, [x + s * 0.05, F + 1.5, 9.1]).box([0.04, 0.2, 0.1], SOMBRE, [x + s * 0.02, F + 1.42, 9.1]); }
  a.box([0.05, 0.3, 0.42], SOMBRE, [CHAMBRE - 0.03, F + 1.62, 8.5]); for (let i = 0; i < 17; i++) a.add(new T.BoxGeometry(2.2, 0.012, 0.03), i % 2 ? GRIS : ALU, [0, F + 0.006, 7 + i * 0.165]);
  return a.end();
}

/**
 * Ce que les meubles cachent, au sol, des douze tubes de la voûte (rouge) et du reste de la pièce (vert).
 * Les meubles deviennent des cubes de cinq centimètres, puis chaque point du sol regarde vers chaque lampe. C'est fait une fois, au chargement.
 */
function ombres(g: T.BufferGeometry): T.DataTexture {
  const [C, NY, N] = [0.05, 44, 256]; const M = Math.ceil(CARTE / C); const cube = new Uint8Array(M * M * NY); const k = (x: number, y: number, z: number) => { const j = Math.floor((y - F) / C); return j < 0 || j >= NY ? -1 : (j * M + Math.floor((z + CARTE / 2) / C)) * M + Math.floor((x + CARTE / 2) / C); };
  balaie(g, (x, y, z) => (y > F + NY * C || Math.hypot(x, z) > RI ? 0 : 0.045), (x, y, z) => { if (y > F + 0.035 && Math.hypot(x, z) < RI) { const i = k(x, y, z); if (i >= 0) cube[i] = 1; } });
  const d = new Uint8Array(N * N * 4).fill(255); const proches: P3[] = []; for (let i = 0; i < 14; i++) { const w = i * 2.4; const e = 0.25 + (0.75 * (i + 0.5)) / 14; proches.push([Math.cos(w) * Math.sqrt(1 - e * e), e, Math.sin(w) * Math.sqrt(1 - e * e)]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [x, z] = [((i + 0.5) / N - 0.5) * CARTE, ((j + 0.5) / N - 0.5) * CARTE]; if (Math.hypot(x, z) > RI + 0.05) continue; let [vu, tout] = [0, 0];
    for (let l = 0; l < 12; l++) { const w = (l + 0.5) * 0.5236; const [a, b, c] = [Math.sin(w) * 4.96 - x, 5.34 - F, Math.cos(w) * 4.96 - z]; const r = Math.hypot(a, b, c); const p = b / r / (r * r); tout += p; let libre = true; for (let t = 0.05; (b / r) * t < NY * C; t += 0.055) { const q = k(x + (a / r) * t, F + 0.02 + (b / r) * t, z + (c / r) * t); if (q >= 0 && cube[q]) { libre = false; break; } } if (libre) vu += p; }
    let ciel = 0; for (const [a, b, c] of proches) { let r = 1; for (let t = 0.04; t < 0.7; t += 0.05) { const [X, Z] = [x + a * t, z + c * t]; const q = Math.hypot(X, Z) > RI ? -2 : k(X, F + 0.02 + b * t, Z); if (q === -2 || (q >= 0 && cube[q])) { r = t / 0.7; break; } } ciel += r / proches.length; }
    const o = (j * N + i) * 4; d[o] = (vu / tout) * 255; d[o + 1] = ciel * 255;
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

/** Ce qui luit : une boîte fine par écran, tube ou voyant. */
const plaques = (l: { s: P3; p: P3; w?: number; x?: number }[]) => { const a = new Atelier(true); for (const { s, p, w, x } of l) { const g = new T.BoxGeometry(...s); if (x) g.rotateX(x); a.add(g, LAQUE, p, [0, w ?? 0, 0]); } const g = a.end(); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
/** Place un point du repère d'un meuble (dos au mur) dans celui du dôme. */
const chez = (w: number, r: number, x: number, y: number, z: number): P3 => { const t = w + Math.PI; return [Math.sin(w) * r + Math.cos(t) * x + Math.sin(t) * z, F + y, Math.cos(w) * r - Math.sin(t) * x + Math.cos(t) * z]; };

export type Lieu = '' | 'sas' | 'dedans';
type Lueur = ReturnType<Terrain['lueur']>;
const [VERT, AMBRE, CHAUD, ROSE, CYAN]: [number, number, number][] = [[80, 255, 140], [255, 150, 40], [255, 236, 208], [255, 90, 220], [90, 190, 255]];

/** Le dôme posé dans le terrain. Ses portes ne s'ouvrent jamais ensemble : l'une se verrouille, l'air passe, l'autre s'ouvre. */
export class Abri {
  /** Où se trouve le marcheur, et ce que fait le sas. */ lieu: Lieu = ''; /** Pression dans le sas, de 0 (dehors) à 1 (dedans). */ air = 0; /** L'air est en train de changer. */ cycle = false;
  private vantaux: { m: T.Matrix4; s: number; p: Porte }[] = []; private voyants: Lueur[] = []; private vers = 0; private ton = [-1, -1]; private dehors: Porte; private dedans: Porte;
  /** Pièces du dôme lui-même : elles se dessinent toujours. */ readonly siens = new Set<T.Matrix4>();
  constructor(private e: Terrain, readonly X: number, /** Hauteur de l'origine : juste au-dessus du terrain nivelé. */ readonly Y: number, readonly Z: number, base: Emprise, /** Les autres bâtiments de la base. */ readonly voisins: T.Matrix4) {
    const dy = Y - base.H; const pose = (g: T.BufferGeometry, ombre: boolean, soi: boolean) => { const p = e.piece(g, ombre, true, soi).makeTranslation(X, Y, Z); this.siens.add(p); return p; }; const c = coque(); const m = meubles(); base.releve(c, dy); base.releve(m, dy, false); pose(c, true, true); pose(m, false, false); e.abri = this; e.abrite(X, Y, Z, ombres(m));
    this.dehors = { z: EXT, x: PASSE, h: LINTEAU, ouvre: 1 }; this.dedans = { z: INT, x: PASSE, h: LINTEAU, ouvre: 0 }; base.portes.push(this.dehors, this.dedans);
    for (const p of base.portes) for (const s of [-1, 1]) this.vantaux.push({ m: pose(vantail(s), false, false), s, p });
    const lueur = (g: T.BufferGeometry, t: [number, number, number], k: number) => { const l = e.lueur(g, t, true); l.pose.makeTranslation(X, Y, Z); l.force(k); return l; };
    lueur(plaques([...Array.from({ length: 12 }, (_, i) => { const w = (i + 0.5) * 0.5236; return { s: [1.28, 0.02, 0.13] as P3, p: cercle(w, 4.985, 5.385), w, x: 0.72 }; }), ...[-0.72, 0.72].map((x) => ({ s: [0.07, 0.02, 2.1] as P3, p: [x, PLAF - 0.06, 8.28] as P3 })), ...[0.42, 1.35].map((y) => ({ s: [0.12, 0.02, 0.05] as P3, p: chez(-1.8, RI - 0.05, -0.92, y + 0.59, 0.42), w: -1.8 }))]), CHAUD, 1.5);
    lueur(plaques([0.35, 0.92, 1.49].map((y) => ({ s: [1.66, 0.015, 0.2] as P3, p: chez(2.79, RI - 0.1, 0, y + 0.495, 0.59), w: 2.79 }))), ROSE, 1.3);
    // Écrans : un fond bleu et des courbes, côté travail et dans le sas.
    lueur(plaques([[-0.74, 0.32], [0, 0], [0.74, -0.32]].flatMap(([x, t], i) => { const z = 0.522 + Math.abs(x) * 0.16; return [...Array.from({ length: 9 }, (_, k) => { const u = -0.26 + k * 0.065; return { s: [0.034, 0.05 + 0.2 * Math.abs(Math.sin(k * 1.7 + i * 2)), 0.004] as P3, p: chez(1.95, RI - 0.1, x + u * Math.cos(t), 1.17, z + 0.004 - u * Math.sin(t)), w: 1.95 + Math.PI + t }; }), ...[1.05, 1.35].map((y) => ({ s: [0.58, 0.008, 0.004] as P3, p: chez(1.95, RI - 0.1, x, y, z + 0.004), w: 1.95 + Math.PI + t }))]; })), CYAN, 0.95);
    lueur(plaques([-1, 1].map((s) => ({ s: [0.17, 0.17, 0.02] as P3, p: [s * 1.15, PLAF + 0.355, EXT + 0.245] as P3, x: 0.5 }))), CHAUD, 1.4);
    // Un voyant de chaque côté de chaque porte : vert quand on passe, ambre quand elle est verrouillée.
    for (const z of [EXT, INT]) this.voyants.push(lueur(plaques([-1, 1].map((s) => ({ s: [0.34, 0.06, 0.03] as P3, p: [0, PLAF + (z === EXT ? 0.06 : 0.03), z + (z === EXT ? 0.09 : -0.1) + s * 0.07] as P3 }))), VERT, 1.5));
    this.portes();
  }
  private portes() {
    for (const { m, s, p } of this.vantaux) { const q = p.ouvre * p.ouvre * (3 - 2 * p.ouvre); m.makeTranslation(this.X + s * q * (PASSE + 0.01), this.Y, this.Z + p.z - 0.01); }
    [this.dehors, this.dedans].forEach((p, i) => { const v = p.ouvre > 0.8 ? 1 : 0; if (v !== this.ton[i]) { this.ton[i] = v; const c = new T.Color(...((v ? VERT : AMBRE).map((k) => k / 255) as [number, number, number])).convertSRGBToLinear(); this.voyants[i].ton([c.r, c.g, c.b]); } });
  }
  /** Où est ce point : dans le sas, dans le dôme, ou dehors. */
  ou(x: number, z: number): Lieu { const [a, b] = [x - this.X, z - this.Z]; return Math.hypot(a, b) < RI && b < INT - 0.02 ? 'dedans' : Math.abs(a) < CHAMBRE + 0.1 && b >= INT - 0.02 && b < EXT ? 'sas' : ''; }
  /** Voit-on dehors ? Les deux baies, et la porte du sas quand elle n'est pas fermée. La verrière ne montre que le ciel. */
  ouverture(cam: T.PerspectiveCamera, oeil: T.Vector3): boolean {
    const trous: P3[][] = BAIES.map((b) => [-1, 1].flatMap((s) => [RI, RE].flatMap((r) => [B0, B1].map((y) => cercle(b + s * (DEMI + 0.03), r, y))))); if (this.dehors.ouvre > 0) trous.push([-1, 1].flatMap((s) => [F, LINTEAU].map((y): P3 => [s * PASSE, y, EXT])));
    const v = new T.Vector4(); return trous.some((l) => { let hors = 31; for (const [x, y, z] of l) { v.set(x + this.X - oeil.x, y + this.Y - oeil.y, z + this.Z - oeil.z, 1).applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix); hors &= (v.x < -v.w ? 1 : 0) | (v.x > v.w ? 2 : 0) | (v.y < -v.w ? 4 : 0) | (v.y > v.w ? 8 : 0) | (v.w < 0 ? 16 : 0); } return !hors; });
  }
  /** Hauteur libre au-dessus du plancher : un saut lunaire ne traverse pas la voûte. */
  plafond(x: number, z: number) { const l = this.ou(x, z); if (l === 'sas') return PLAF - F; if (!l) return Infinity; const r = Math.min(RI, Math.hypot(x - this.X, z - this.Z) + 0.3); return CEINT + 0.7 * Math.sqrt(RI * RI - r * r) - F; }
  /** Un instant de la vie du sas. Rend vrai si quelque chose a bougé. */
  avance(dt: number, x: number, z: number): boolean {
    const { dehors, dedans } = this; const [a, b] = [x - this.X, z - this.Z]; const l = this.ou(x, z); const avant = this.lieu; this.lieu = l;
    // On entre d'un côté pour sortir de l'autre. Dehors ou dans le dôme, s'approcher d'une porte appelle le sas.
    if (l === 'sas' && avant !== 'sas') this.vers = avant === 'dedans' ? 0 : 1; else if (l === '' && Math.hypot(a, b - EXT) < 5) this.vers = 0; else if (l === 'dedans' && Math.hypot(a, b - INT) < 3) this.vers = 1;
    /** Quelqu'un est dans l'embrasure : la porte attend. */ const gene = (p: Porte) => Math.abs(a) < PASSE + 0.2 && Math.abs(b - p.z) < 0.5; let bouge = false;
    const mene = (p: Porte, but: number) => { if (!but && gene(p) && p.ouvre > 0) return; const n = Math.max(0, Math.min(1, p.ouvre + Math.sign(but - p.ouvre) * Math.min(Math.abs(but - p.ouvre), dt / 0.8))); if (n !== p.ouvre) { p.ouvre = n; bouge = true; } };
    mene(dehors, this.vers === 0 && this.air <= 0 && dedans.ouvre === 0 ? 1 : 0); mene(dedans, this.vers === 1 && this.air >= 1 && dehors.ouvre === 0 ? 1 : 0);
    const clos = dehors.ouvre === 0 && dedans.ouvre === 0; this.cycle = clos && this.air !== this.vers; if (this.cycle) { this.air = this.vers ? Math.min(1, this.air + dt / 2) : Math.max(0, this.air - dt / 2); bouge = true; }
    if (bouge) this.portes(); this.e.sousAbri(x, z); return bouge || l !== avant;
  }
}
