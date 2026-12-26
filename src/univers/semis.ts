import { teinte } from '../lib/etoiles';

/**
 * Le semis du ciel : tous les nuages de points du moteur, calculés sans three ni page web.
 * Le même code tourne dans un fil à part (`semis.worker.ts`) ou, à défaut, sur le fil principal : l'image est la même.
 */
export type V = [number, number, number];
const D2 = Math.PI / 180;
export const EPS = 23.4392911 * D2;
/** Repère galactique : x vers le centre, y dans le sens de rotation, z vers le nord. */
export const G = [[-0.0548755604, 0.4941094279, -0.867666149], [-0.8734370902, -0.44482963, -0.1980763734], [-0.4838350155, 0.7469822445, 0.4559837762]];
/** Écliptique → repère de l'écran : le nord en haut. */
export const ecl = (x: number, y: number, z: number): V => [x, z, -y];
const CE = Math.cos(EPS); const SE = Math.sin(EPS);
/** Équatorial → repère de l'écran. */
export const equ = (x: number, y: number, z: number): V => ecl(x, CE * y + SE * z, CE * z - SE * y);
export const axe = (i: number): V => equ(G[0][i], G[1][i], G[2][i]);
export const sky = (ra: number, de: number, d: number): V => equ(d * Math.cos(de) * Math.cos(ra), d * Math.cos(de) * Math.sin(ra), d * Math.sin(de));

type Tableau = Float32Array | Int16Array | Uint8Array;
/** Un nuage de points prêt pour la carte graphique : nom de l'attribut, valeurs, composantes. Les entiers sont ramenés entre 0 et 1, ou −1 et 1. */
export interface Semis { n: number; a: Record<string, [Tableau, number]> }
/** Tirage au sort toujours identique pour une même graine. */
const tirage = (graine: number) => { let q = graine; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; };
const lis = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`semis ${r.status}`); return r.arrayBuffer(); };

/** Un ciel plausible loin du Soleil : même nombre d'étoiles par éclat que le nôtre, serrées vers le plan de la galaxie. */
function lointain({ n }: { n: number }): Semis {
  const rnd = tirage(71); const [p, m, c] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3)]; const X = [axe(0), axe(1), axe(2)];
  for (let i = 0; i < n; i++) {
    const b = rnd() < 0.62 ? (rnd() + rnd() + rnd() - 1.5) * 0.42 : Math.asin(rnd() * 2 - 1); const l = rnd() * Math.PI * 2; const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
    for (let j = 0; j < 3; j++) p[i * 3 + j] = g[0] * X[0][j] + g[1] * X[1][j] + g[2] * X[2][j];
    m[i] = 7.4 + Math.log10(Math.max(1e-5, rnd())) / 0.48; c.set(teinte(-0.25 + rnd() ** 0.8 * 1.9).map((x) => (x / 255) ** 1.9), i * 3);
  }
  return { n, a: { position: [p, 3], aM: [m, 1], aC: [c, 3] } };
}
/** Le fond du ciel entre les galaxies : couleurs et formes tirées au sort comme dans les champs profonds de Hubble. */
function champs({ n }: { n: number }): Semis {
  const rnd = tirage(113); const [p, m, c, a] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3), new Float32Array(n * 4)];
  for (let i = 0; i < n; i++) {
    const z = rnd() * 2 - 1; const f = rnd() * 6.2832; const k = Math.sqrt(1 - z * z); p.set([k * Math.cos(f), z, k * Math.sin(f)], i * 3); m[i] = rnd();
    const t = rnd(); const spirale = t < 0.62; const col = t < 0.42 ? [0.62, 0.78, 1] : t < 0.62 ? [0.95, 0.9, 0.86] : t < 0.88 ? [1, 0.8, 0.56] : [1, 0.52, 0.34]; c.set(col.map((x) => x * (0.75 + rnd() * 0.35)), i * 3);
    const g = rnd() * 6.2832; a.set([Math.cos(g), Math.sin(g), spirale ? 0.2 + 0.8 * rnd() : 0.6 + 0.4 * rnd(), spirale ? (rnd() < 0.5 ? 1 : -1) : 0], i * 4);
  }
  return { n, a: { position: [p, 3], aM: [m, 1], aC: [c, 3], aF: [a, 4] } };
}
/** Côté de la carte de la Voie lactée, en années-lumière et en points. Distance du Soleil au centre. */
export const CARTE_AL = 135_000; export const CARTE_PX = 256; export const SOLEIL_AL = 26_700;
/** Du plan de la galaxie, vu du Soleil, vers le repère de l'écran. */
export const plan = (x: number, y: number, z: number) => equ(G[0][0] * x + G[0][1] * y + G[0][2] * z, G[1][0] * x + G[1][1] * y + G[1][2] * z, G[2][0] * x + G[2][1] * y + G[2][2] * z);
/** Modèle de la Voie lactée : barre centrale, quatre bras, disque mince. `px` : la carte de la NASA, d'où chaque point est tiré selon sa lumière. */
function lait({ lots, px }: { lots: [number, boolean][]; px: Uint8ClampedArray | null }): Semis[] {
  const rnd = tirage(7); const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd());
  const P = Math.tan(12.8 * D2); const M = CARTE_AL; const K = CARTE_PX;
  return lots.map(([n, cloud]) => {
    const [p, s, c, l] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3), new Float32Array(n)];
    for (let i = 0; i < n; i++) {
      const k = rnd(); let x: number, y: number, z: number, col: V, lum = cloud ? 0.02 : 0.2, size = cloud ? 2600 + rnd() * 2600 : 90 + rnd() * 150;
      if (px) {
        let i4 = 0; let b = 0; let a = 0; let e = 0;
        for (let t = 0; t < 60; t++) { a = rnd(); e = rnd(); i4 = (Math.floor(e * K) * K + Math.floor(a * K)) * 4; b = (px[i4] + px[i4 + 1] + px[i4 + 2]) / 765; if (Math.hypot(a - 0.5, e - 0.5) < 0.47 && rnd() < b ** 1.7 * 1.6) break; }
        x = (0.5 - e) * M; y = (0.5 - a) * M; const R = Math.hypot(x, y); z = gauss() * (cloud ? 420 : i % 3 ? 480 : 1300) + gauss() * 2300 * Math.exp(-((R / 6500) ** 2));
        const mx = Math.max(px[i4], px[i4 + 1], px[i4 + 2], 1); col = [(px[i4] / mx) ** 1.7, (px[i4 + 1] / mx) ** 1.7, (px[i4 + 2] / mx) ** 1.7]; lum *= 0.5 + b;
        if (cloud) size = 1300 + rnd() * 1900;
      } else if (k < (cloud ? 0.26 : 0.2)) { const a = gauss() * 6200; const b = gauss() * 2500; const t = 27 * D2; x = a * Math.cos(t) - b * Math.sin(t); y = a * Math.sin(t) + b * Math.cos(t); z = gauss() * 1700; col = [1, 0.78, 0.5]; lum *= cloud ? 1.5 : 1.2; }
      else {
        const R = 9000 + (-Math.log(1 - rnd() * 0.965)) * 11_500; const arm = k > (cloud ? 0.4 : 0.44);
        let th = rnd() * 6.2832; if (arm) th = Math.log(R / 33_000) / P + Math.floor(rnd() * 4) * 1.5708 + (gauss() * 1500) / R + gauss() * 0.07;
        x = R * Math.cos(th); y = -R * Math.sin(th); z = gauss() * (arm ? 260 : 620) * (1 + R / 60_000);
        const h = rnd(); col = arm ? (h > 0.9 ? [1, 0.42, 0.55] : [0.62, 0.76, 1]) : [1, 0.86, 0.68]; lum *= arm ? 1 : 0.62; if (R > 48_000) lum *= 0.5; if (arm && !cloud && h > 0.97) size *= 2.2;
      }
      // Le Soleil est en (−26 700, 0) vu du centre : on recentre sur lui.
      p.set(plan(x + SOLEIL_AL, y, z), i * 3); s[i] = size; c.set(col, i * 3); l[i] = lum;
    }
    return { n, a: { position: [p, 3], aS: [s, 1], aC: [c, 3], aL: [l, 1] } };
  });
}
/** Un lieu de la liste, à remettre à sa place exacte dans le catalogue : direction (radians), distance et position (années-lumière). */
export interface Repere0 { ra: number; de: number; d: number; q: V; /** Seulement parmi les étoiles les plus brillantes. */ tete: boolean }
/** Étoiles d'Hipparcos, huit octets chacune. Placées en trois dimensions : leur parallaxe est la vraie. `suite` : fichier d'extension, où l'on exige la même distance. */
async function catalogue({ url, reperes, suite }: { url: string; reperes: Repere0[]; suite: boolean }): Promise<Semis> {
  const v = new DataView(await lis(url)); const n = Math.floor(v.byteLength / 8); const [p, m, c] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3)]; const [ra, de, dd, mv] = [new Float32Array(n), new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  // Une couleur par valeur de l'octet B−V : 256 calculs au lieu d'un par étoile.
  const tons = Array.from({ length: 256 }, (_, i) => teinte(i / 80 - 0.5).map((x) => (x / 255) ** 1.9));
  for (let i = 0, o = 0; i < n; i++, o += 8) { ra[i] = (v.getUint16(o, true) / 65535) * 2 * Math.PI; de[i] = ((v.getInt16(o + 2, true) / 32767) * Math.PI) / 2; dd[i] = 10 ** ((v.getUint16(o + 4, true) / 65535) * 5); mv[i] = v.getUint8(o + 6) / 14 - 2; p.set(sky(ra[i], de[i], dd[i]), i * 3); m[i] = mv[i] - 5 * Math.log10(dd[i] / 32.6156); c.set(tons[v.getUint8(o + 7)], i * 3); }
  const pres = suite ? 6e-4 : 0.004;
  for (const r of reperes) { const cd = Math.cos(r.de); for (let i = 0, fin = r.tete && !suite ? Math.min(n, 1600) : n; i < fin; i++) if (Math.abs(de[i] - r.de) < pres && Math.abs(ra[i] - r.ra) * cd < pres && (!suite || Math.abs(Math.log(dd[i] / r.d)) < 0.3)) { p.set(r.q, i * 3); m[i] = mv[i] - 5 * Math.log10(r.d / 32.6156); break; } }
  return { n, a: { position: [p, 3], aM: [m, 1], aC: [c, 3] } };
}
/** Les vraies galaxies, sept octets chacune, en millions d'années-lumière. */
async function galaxies({ url }: { url: string }): Promise<Semis> {
  const v = new DataView(await lis(url)); const n = Math.floor(v.byteLength / 7); const [p, m, c] = [new Float32Array(n * 3), new Float32Array(n), new Float32Array(n * 3)]; const f = 3.26156 / 90;
  for (let i = 0; i < n; i++) { const o = i * 7; p.set(equ(v.getInt16(o, true) * f, v.getInt16(o + 2, true) * f, v.getInt16(o + 4, true) * f), i * 3); m[i] = v.getUint8(o + 6) / 255; const h = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1; c.set(h > 0.55 ? [1, 0.8 + h * 0.1, 0.62] : [0.68, 0.8, 1], i * 3); }
  return { n, a: { position: [p, 3], aL: [m, 1], aC: [c, 3] } };
}
/** Densité la plus forte du tirage de `profondeur`, par rapport à un ciel uniforme. Le nuanceur s'en sert pour rejeter les points en trop. */
export const DENSE = 3.2;
/**
 * Champ profond de la galaxie : les étoiles trop faibles pour le catalogue, posées à l'infini en coordonnées galactiques.
 * Deux tiers sont tirées près du plan. Le rang de chacune, comparé à la clarté de la carte de Gaia dans le nuanceur, rétablit la vraie répartition :
 * serrées dans la bande, rares derrière les poussières. Douze octets par étoile.
 */
function profondeur({ n }: { n: number }): Semis {
  const rnd = tirage(307); const [d, c] = [new Int16Array(n * 4), new Uint8Array(n * 4)]; const S = 0.19; const N0 = 1 / (S * Math.sqrt(2 * Math.PI));
  const tons = Array.from({ length: 64 }, (_, i) => teinte(-0.25 + (i / 63) * 1.9).map((x) => 255 * (x / 255) ** 1.9));
  for (let i = 0; i < n; i++) {
    let b = rnd() < 0.35 ? Math.asin(rnd() * 2 - 1) : Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(6.2832 * rnd()) * S; b = Math.max(-1.55, Math.min(1.55, b)); const l = rnd() * 2 * Math.PI; const k = Math.cos(b);
    const q = 0.35 + (0.65 * 2 * N0 * Math.exp(-(b * b) / (2 * S * S))) / k;
    d[i * 4] = 32767 * k * Math.cos(l); d[i * 4 + 1] = 32767 * k * Math.sin(l); d[i * 4 + 2] = 32767 * Math.sin(b); d[i * 4 + 3] = 32767 * Math.min(1, (rnd() * q) / DENSE);
    // Chaque magnitude de plus, presque trois fois plus d'étoiles : de 8 à 13,5.
    const m = Math.max(8, 13.5 + Math.log10(Math.max(1e-6, rnd())) / 0.42); const t = tons[Math.floor(rnd() ** 0.8 * 63.99)]; c[i * 4] = t[0]; c[i * 4 + 1] = t[1]; c[i * 4 + 2] = t[2]; c[i * 4 + 3] = ((m - 8) / 5.5) * 255;
  }
  return { n, a: { aD: [d, 4], aC: [c, 4] } };
}
export const FAIRE = { lointain, champs, lait, catalogue, galaxies, profondeur };
export type Quoi = keyof typeof FAIRE;
export type Fait<Q extends Quoi> = Awaited<ReturnType<(typeof FAIRE)[Q]>>;
/** Les mémoires à transmettre sans copie. */
export const buffers = (r: Semis | Semis[]) => (Array.isArray(r) ? r : [r]).flatMap((s) => Object.values(s.a).map(([t]) => t.buffer as ArrayBuffer));
