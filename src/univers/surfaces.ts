import * as T from 'three';

/**
 * Les surfaces : de vraies cartes des sondes, posées sur de vraies formes.
 * Chaque carte est chargée depuis Wikimedia Commons, d'abord en moyenne définition puis en 4K quand on s'approche.
 */
export interface Surface {
  /** Chemin sur Commons, et largeur de l'original. */
  map: string; w: number;
  /** Décalage en longitude (0,5 : la carte est centrée sur la face cachée). */
  dec?: number;
  /** Relief tiré de la carte, vivacité des couleurs, teinte. */
  relief?: number; sat?: number; ton?: [number, number, number]; gain?: number;
  /** Régions jamais photographiées, comblées dans le même ton. */
  comble?: boolean;
  /** Forme mesurée : demi-axes rapportés au rayon moyen, bosses, ou deux lobes [taille, taille, écart]. */
  axes?: [number, number, number]; bosses?: number; lobes?: [number, number, number, number];
  /** Forme d'os : rayon de chaque bout, demi-écart, rayon du col. */
  os?: [number, number, number, number];
  /** Petit corps sans carte : la roche est calculée. Cratères, blocs, éclat métallique. */
  roche?: [number, number, number];
  /** Profondeur des grands cratères creusés dans la forme : 1 par défaut. */
  creux?: number;
  /** Nombre de cratères profonds serrés les uns contre les autres. */
  eponge?: number;
  /** Bourrelet de poussière autour de l'équateur : hauteur et demi-largeur, en rayons. */
  jupe?: [number, number];
  /** Surface illustrée faute de carte. */
  libre?: boolean;
}
const SSS = (p: string) => `${p.slice(0, 5)}Solarsystemscope_texture_${p.slice(5)}`;
const ROC = '9/9b/Bennu_map_by_Askaniy_(shaded).png';
/** La meilleure carte d'Io garde les surfaces (la hauteur suit le sinus de la latitude) et porte un quadrillage : on la redresse et on efface les lignes. */
export function redresse(img: HTMLImageElement) {
  const [w, h] = [img.width, img.height]; const H = w >> 1; const mk = (y: number) => { const c = document.createElement('canvas'); c.width = w; c.height = y; return [c, c.getContext('2d', { willReadFrequently: true })!] as const; };
  const [, g] = mk(h); g.drawImage(img, 0, 0); const s = g.getImageData(0, 0, w, h).data; const e = Math.ceil(w / 1100) + 1;
  // Chaque ligne, tous les 30 degrés, est remplacée par un dégradé entre ses deux bords.
  const lisse = (a: number, b: number, at: (k: number) => number) => { for (let k = 1; k <= 2 * e; k++) { const m = k / (2 * e + 1); const i = at(k); for (let j = 0; j < 3; j++) s[i + j] = s[a + j] * (1 - m) + s[b + j] * m; } };
  for (let k = 0; k < 12; k++) { const x0 = Math.round((k * w) / 12) - e; const X = (n: number) => (x0 + n + w) % w; for (let y = 0; y < h; y++) lisse((y * w + X(0)) * 4, (y * w + X(2 * e + 1)) * 4, (n) => (y * w + X(n)) * 4); }
  for (const l of [-60, -30, 0, 30, 60]) { const y0 = Math.round((0.5 - Math.sin((l * Math.PI) / 180) / 2) * h) - e; for (let x = 0; x < w; x++) lisse((y0 * w + x) * 4, ((y0 + 2 * e + 1) * w + x) * 4, (n) => ((y0 + n) * w + x) * 4); }
  const [c, o] = mk(H); const d = o.createImageData(w, H); const p = d.data;
  for (let y = 0; y < H; y++) {
    const v = Math.max(e, Math.min(h - e - 1.001, (0.5 - Math.sin((0.5 - (y + 0.5) / H) * Math.PI) / 2) * h - 0.5)); const i0 = Math.floor(v) * w * 4; const k = v - Math.floor(v); const q = y * w * 4;
    for (let x = 0; x < w * 4; x++) p[q + x] = s[i0 + x] * (1 - k) + s[i0 + w * 4 + x] * k;
  }
  o.putImageData(d, 0, 0); return c;
}
/** Les régions qu'aucune sonde n'a vues sont noires sur la carte : on les complète avec le terrain de l'autre hémisphère, fondu sur les bords. */
export function comble(img: HTMLImageElement, noir = 26, sud = false) {
  const w = Math.min(img.width, 3840); const h = Math.round((w * img.height) / img.width); const mk = (a: number, b: number) => { const c = document.createElement('canvas'); c.width = a; c.height = b; return [c, c.getContext('2d', { willReadFrequently: true })!] as const; };
  const [c, g] = mk(w, h); g.drawImage(img, 0, 0, w, h);
  const [A, B] = [360, 180]; const [p, q] = mk(A, B); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, A, B); const d = q.getImageData(0, 0, A, B); const px = d.data;
  // Distance au trou le plus proche, en deux passes, puis transparence qui monte doucement.
  const k = new Float32Array(A * B); let n = 0; const m = [0, 0, 0]; for (let i = 0; i < A * B; i++) { const l = sud && i < (A * B) / 2 ? 255 : (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3; k[i] = l < noir ? 0 : 99; if (l >= noir) { n++; for (let j = 0; j < 3; j++) m[j] += px[i * 4 + j]; } }
  // Un point sombre isolé (fond de cratère) n'est pas un trou.
  const seul = k.slice(); for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) if (!k[y * A + x]) { let s = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const Y = y + j; if (Y < 0 || Y >= B || !k[Y * A + ((x + i + A) % A)]) s++; } if (s < 26) seul[y * A + x] = 99; }
  for (let t = 0; t < 2; t++) { for (let y = 0; y < B; y++) for (let x = 0; x < A; x++) { const i = y * A + x; seul[i] = Math.min(seul[i], (seul[y * A + ((x + A - 1) % A)]) + 1, y ? seul[i - A] + 1 : 99); } for (let y = B - 1; y >= 0; y--) for (let x = A - 1; x >= 0; x--) { const i = y * A + x; seul[i] = Math.min(seul[i], seul[y * A + ((x + 1) % A)] + 1, y < B - 1 ? seul[i + A] + 1 : 99); } }
  for (let i = 0; i < A * B; i++) { const e = Math.max(0, Math.min(1, (seul[i] - 4) / 9)); px[i * 4 + 3] = Math.round(255 * e * e * (3 - 2 * e)); } q.putImageData(d, 0, 0);
  const [f, o] = mk(w, h); const voile = (s: CanvasRenderingContext2D) => { s.globalCompositeOperation = 'destination-in'; s.imageSmoothingQuality = 'high'; s.drawImage(p, 0, 0, w, h); s.globalCompositeOperation = 'source-over'; };
  voile(g);
  o.fillStyle = `rgb(${m.map((x) => Math.round(x / Math.max(1, n))).join()})`; o.fillRect(0, 0, w, h);
  for (const [s, y] of [[0.55, 0.42], [0.05, 0.36], [0.3, 0.3], [0.8, 0.25], [0.45, 0.2]]) { o.drawImage(c, s * w, -y * h); o.drawImage(c, (s - 1) * w, -y * h); }
  // Trois copies renversées et décalées : là où l'une manque, une autre la remplace.
  for (const s of [0.37, 0.71, 0.13]) { o.save(); o.translate(0, h); o.scale(1, -1); o.drawImage(c, s * w, 0); o.drawImage(c, (s - 1) * w, 0); o.restore(); }
  o.drawImage(c, 0, 0); return f;
}
const roc = (axes: [number, number, number], bosses: number, ton: [number, number, number], more: Partial<Surface> = {}): Surface => ({ map: ROC, w: 8192, relief: 0.95, axes, bosses, ton, gain: 2.6, sat: 0, libre: true, roche: [1, 0.35, 0], ...more });
export const SURFACES: Record<string, Surface> = {
  mercure: { map: SSS('2/27/8k_mercury.jpg'), w: 8192, relief: 1.1 }, venus: { map: SSS('5/57/4k_venus_atmosphere.jpg'), w: 4096 },
  terre: { map: SSS('0/04/8k_earth_daymap.jpg'), w: 8192, relief: 0.5 }, lune: { map: SSS('d/d1/8k_moon.jpg'), w: 8192, relief: 1.25, sat: 0.5 }, mars: { map: SSS('7/70/8k_mars.jpg'), w: 8192, relief: 0.7, sat: 0.7, ton: [1, 1.1, 1] },
  jupiter: { map: SSS('5/5e/8k_jupiter.jpg'), w: 4096 }, saturne: { map: SSS('1/1e/8k_saturn.jpg'), w: 4096 }, uranus: { map: SSS('9/95/2k_uranus.jpg'), w: 2048, gain: 0.8 }, neptune: { map: SSS('1/1e/2k_neptune.jpg'), w: 2048, sat: 0.42, ton: [1.02, 1.12, 1.04], gain: 1.3 },
  io: { map: 'e/e4/Io_from_Galileo_and_Voyager_missions.jpg', w: 11_445, dec: 0.5, relief: 0.35, sat: 0.7, ton: [1.14, 0.96, 0.86], gain: 0.95 }, europe: { map: '3/33/Moon_Europa_color_map.jpg', w: 19_984, dec: 0.5, relief: 0.3, sat: 0.9, ton: [1.05, 0.98, 1.02], gain: 1.03 },
  ganymede: { map: '8/81/Ganymede_map_by_Askaniy.png', w: 11_520, relief: 0.5, gain: 0.9 }, callisto: { map: 'a/a1/Callisto_map_by_Askaniy.png', w: 8192, relief: 0.8, gain: 0.72 },
  mimas: { map: '4/4f/Map_of_Mimas_colorized_2014-04_PIA18437.jpg', w: 6356, dec: 0.5, relief: 0.5, sat: 0.12 }, encelade: { map: 'a/aa/Enceladus_Color_Map.jpg', w: 15_960, dec: 0.5, relief: 0.42, sat: 0.35, gain: 1.2 },
  tethys: { map: '4/40/Tethys_Color_Map.jpg', w: 13_467, dec: 0.5, relief: 0.32, sat: 0.14, gain: 1.25 }, dione: { map: '1/18/Dione_Color_Map.jpg', w: 14_134, dec: 0.5, relief: 0.4, sat: 0.07, gain: 1.2 }, rhea: { map: '2/21/Rhea_Color_Map.jpg', w: 12_015, dec: 0.5, relief: 0.3, sat: 0.14, gain: 1.2 },
  titan: { map: 'b/bc/PIA22770-SaturnMoon-Titan-Surface-20181206.jpg', w: 5760, dec: 0.5, sat: 0, ton: [1.15, 0.72, 0.3], gain: 0.75 }, japet: { map: '5/53/Iapetus_Color_Map.jpg', w: 11_741, dec: 0.5, relief: 0.36, sat: 0.5 },
  hyperion: roc([1.33, 0.98, 0.77], 0.09, [1.15, 0.96, 0.8], { roche: [1.1, 0, 0], eponge: 80, creux: 0.6 }),
  miranda: { map: '9/91/Miranda_map.jpg', w: 5040, relief: 0.8, comble: true, sat: 0 }, ariel: { map: '7/74/Ariel_map_JPL_USGS.jpg', w: 1440, relief: 0.5, comble: true, sat: 0 }, umbriel: { map: '4/42/Umbriel_map_JPL_USGS.jpg', w: 1440, relief: 0.5, comble: true, sat: 0, gain: 0.7 }, titania: { map: '8/85/Titania_map_JPL_USGS.jpg', w: 1440, relief: 0.5, comble: true, sat: 0, ton: [1.04, 1, 0.95] }, oberon: { map: '1/1d/Oberon_map_JPL_USGS.jpg', w: 1440, relief: 0.5, comble: true, sat: 0, ton: [1.08, 0.98, 0.92] },
  triton: { map: '6/61/Triton_map_no_grid.jpg', w: 14_138, relief: 0.18, comble: true, sat: 0.45, ton: [1.1, 0.98, 0.95], gain: 0.92 }, pluton: { map: '0/08/Pluto-map-sept-16-2015_(0°_longitude).jpg', w: 8192, relief: 0.6, gain: 0.72 }, charon: { map: 'f/f8/Cpmap_cyl_PS717_HR_180.jpg', w: 5000, relief: 0.55, comble: true, sat: 0 },
  ceres: { map: '4/4c/PIA20354-Ceres-DwarfPlanet-MercatorMap-HAMO-20160322-0DegreeLongitude.jpg', w: 4000, relief: 1, sat: 0, gain: 0.95 }, vesta: { map: '6/6c/Vesta_map_for_GeoHack.png', w: 3561, dec: 0.58333, relief: 0.8, axes: [1.09, 1.065, 0.85], bosses: 0.03 },
  phobos: { map: '3/30/Phobos_map_by_Askaniy.png', w: 4096, relief: 1.1, axes: [1.17, 1.02, 0.82], bosses: 0.07, ton: [1.05, 0.98, 0.9] }, deimos: { map: '7/72/Deimos_map_by_Askaniy.png', w: 4096, relief: 0.8, axes: [1.26, 0.97, 0.82], bosses: 0.05, ton: [1.1, 0.98, 0.86] },
  bennu: { map: ROC, w: 8192, relief: 1, axes: [1.02, 1.0, 0.92], bosses: 0.035, gain: 2.4 },
  apophis: roc([1.32, 0.86, 0.84], 0.08, [1.1, 0.98, 0.84], { roche: [0.55, 0.7, 0] }), psyche: roc([1.25, 1.05, 0.77], 0.1, [1.12, 1, 0.92], { roche: [1.15, 0.12, 1], gain: 3.1 }), oumuamua: roc([2.6, 0.62, 0.5], 0.05, [1.25, 0.8, 0.64], { roche: [0.45, 0.2, 0] }),
  tchouri: roc([1, 0.92, 0.86], 0.17, [0.98, 0.96, 0.95], { roche: [0.45, 0.75, 0], os: [0.76, 0.56, 0.6, 0.44], gain: 2 }), arrokoth: roc([1, 1, 0.5], 0.035, [1.45, 0.78, 0.56], { roche: [0.5, 0.05, 0], os: [0.74, 0.58, 0.62, 0.22] }), halley: roc([1.42, 0.78, 0.76], 0.1, [0.9, 0.88, 0.88], { roche: [0.5, 0.65, 0], gain: 1.7 }),
  amalthee: roc([1.5, 0.88, 0.77], 0.1, [1.45, 0.72, 0.5]), protee: roc([1.05, 1.0, 0.95], 0.06, [0.95, 0.95, 0.98], { gain: 1.5 }), atlas3i: roc([1.2, 0.95, 0.85], 0.1, [1.05, 0.95, 0.85], { roche: [0.45, 0.55, 0], gain: 1.8 }),
  pallas: roc([1.07, 1.03, 0.9], 0.05, [0.96, 0.99, 1.04], { gain: 2.8 }), hygiea: roc([1.02, 1.01, 0.98], 0.03, [0.98, 0.98, 1], { gain: 2, creux: 0.3 }), eros: roc([2.02, 0.72, 0.68], 0.07, [1.18, 0.98, 0.8], { roche: [1, 0.5, 0], gain: 2.5, relief: 0.8 }), itokawa: roc([1, 0.85, 0.7], 0.08, [1.14, 1, 0.84], { roche: [0.25, 1.1, 0], os: [0.56, 0.66, 0.72, 0.5], gain: 3 }), ryugu: roc([1, 0.99, 0.88], 0.045, [0.95, 0.98, 1.02], { roche: [0.35, 1.1, 0], gain: 1.7 }), didymos: roc([1.04, 1.02, 0.79], 0.06, [1.06, 1, 0.92], { roche: [0.3, 1, 0] }),
  ida: roc([1.9, 0.8, 0.66], 0.13, [1.12, 1, 0.86], { gain: 2.8 }), lutetia: roc([1.22, 1.02, 0.78], 0.11, [1.02, 1, 0.97]), mathilde: roc([1.22, 0.93, 0.88], 0.15, [0.98, 0.98, 1], { roche: [1.2, 0.1, 0], gain: 1.4 }), kleopatra: roc([1, 1, 0.9], 0.06, [1.1, 1, 0.9], { roche: [0.9, 0.15, 0.7], os: [0.5, 0.48, 1.12, 0.33], gain: 2.7 }), toutatis: roc([1, 0.9, 0.85], 0.12, [1.08, 1, 0.9], { roche: [0.6, 0.7, 0], os: [0.5, 0.78, 0.6, 0.48] }), donaldj: roc([1, 0.9, 0.85], 0.07, [1.08, 1, 0.9], { os: [0.5, 0.6, 0.86, 0.34], gain: 2.2 }),
  quaoar: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [1.1, 0.78, 0.62], axes: [1.06, 1.02, 0.92] }, orcus: { map: SSS('e/ed/4k_eris_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [0.92, 0.95, 1] }, gonggong: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [0.86, 0.6, 0.5] }, varuna: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.5, ton: [1, 0.68, 0.55], axes: [1.32, 0.92, 0.84] },
  chariklo: roc([1.15, 1.06, 0.8], 0.05, [1.05, 0.96, 0.9], { gain: 1.8 }), chiron: roc([1.15, 0.98, 0.88], 0.06, [0.97, 0.98, 1], { gain: 1.8 }),
  encke: roc([1.25, 0.9, 0.88], 0.09, [0.96, 0.95, 0.95], { roche: [0.4, 0.6, 0], gain: 1.6 }), halebopp: roc([1.12, 0.96, 0.92], 0.08, [0.95, 0.96, 1], { roche: [0.4, 0.5, 0], gain: 1.7 }), neowise2020: roc([1.15, 0.95, 0.9], 0.1, [1, 0.96, 0.92], { roche: [0.4, 0.6, 0], gain: 1.7 }), hyakutake: roc([1.1, 0.97, 0.92], 0.09, [0.95, 0.97, 1], { roche: [0.4, 0.6, 0], gain: 1.7 }), hartley2: roc([1, 0.9, 0.86], 0.08, [1, 0.97, 0.95], { roche: [0.25, 0.8, 0], os: [0.48, 0.62, 0.88, 0.4], gain: 1.7 }), wild2: roc([1.2, 0.95, 0.83], 0.14, [1, 0.97, 0.94], { roche: [1.1, 0.3, 0], gain: 1.7 }), tempel1: roc([1.12, 0.95, 0.92], 0.08, [1, 0.97, 0.94], { roche: [0.7, 0.3, 0], gain: 1.7 }),
  phoebe: roc([1.03, 1.02, 0.95], 0.09, [0.98, 0.98, 1], { roche: [1.3, 0.1, 0], gain: 1.8 }), janus: roc([1.14, 1.04, 0.85], 0.07, [1, 1, 1], { gain: 3.2 }), epimethee: roc([1.12, 0.98, 0.91], 0.09, [1, 1, 1], { gain: 3.2 }), promethee: roc([1.58, 0.92, 0.69], 0.06, [1.02, 1, 0.96], { roche: [0.55, 0.05, 0], gain: 3.3 }), pandora: roc([1.28, 1, 0.78], 0.07, [1.02, 1, 0.96], { roche: [0.7, 0.05, 0], gain: 3.3 }), pan: roc([0.86, 0.8, 0.72], 0.035, [1.03, 1, 0.95], { roche: [0.2, 0.05, 0], gain: 3.1, jupe: [0.36, 0.17] }),
  himalia: roc([1.2, 0.94, 0.9], 0.08, [1.02, 0.97, 0.92], { gain: 1.6 }), nereide: roc([1.03, 1, 0.97], 0.05, [0.98, 1, 1.02], { gain: 2.2 }), puck: roc([1.01, 1, 0.98], 0.04, [0.97, 0.99, 1.02], { gain: 1.7 }), nix: roc([1.32, 0.9, 0.86], 0.08, [1.08, 1, 0.94], { gain: 3.4 }), hydre: roc([1.38, 0.95, 0.77], 0.09, [1, 1, 1.02], { gain: 3.5 }),
  junon: roc([1.18, 1.02, 0.83], 0.08, [1.12, 1, 0.88], { gain: 3 }), interamnia: roc([1.06, 1.05, 0.9], 0.035, [0.97, 0.98, 1], { gain: 1.8, creux: 0.35 }), gaspra: roc([1.49, 0.86, 0.73], 0.12, [1.1, 1, 0.88], { roche: [0.9, 0.15, 0], gain: 2.9 }), steins: roc([1.18, 1.03, 0.85], 0.07, [1.05, 1, 0.93], { roche: [1, 0.35, 0], gain: 3.4, jupe: [0.1, 0.4] }),
  dinkinesh: roc([1.05, 1.02, 0.92], 0.06, [1.08, 1, 0.9], { roche: [0.35, 0.9, 0], gain: 2.7, jupe: [0.1, 0.18] }), phaethon: roc([1.08, 1.04, 0.86], 0.05, [0.9, 0.98, 1.08], { roche: [0.5, 0.7, 0], gain: 2.1 }), icare: roc([1.1, 1.02, 0.9], 0.07, [1.08, 1, 0.9], { roche: [0.3, 0.9, 0], gain: 2.7 }), cruithne: roc([1.4, 0.92, 0.8], 0.1, [1.08, 0.98, 0.88], { roche: [0.5, 0.7, 0] }),
  kamooalewa: roc([1.25, 0.95, 0.82], 0.09, [1.18, 1, 0.82], { roche: [0.15, 1.2, 0], gain: 2.6 }), yr4: roc([1.1, 1.05, 0.72], 0.09, [1.1, 1, 0.86], { roche: [0.15, 1.2, 0], gain: 2.6 }), hektor: roc([1, 0.8, 0.78], 0.07, [1.22, 0.92, 0.76], { roche: [0.8, 0.2, 0], os: [0.68, 0.72, 0.74, 0.46], gain: 1.6 }),
  patrocle: roc([1.12, 1, 0.87], 0.06, [1.05, 0.98, 0.92], { roche: [1.2, 0.1, 0], gain: 1.7 }), eurybate: roc([1.1, 0.98, 0.92], 0.07, [0.98, 0.99, 1], { gain: 1.7 }), holmes: roc([1.12, 0.96, 0.9], 0.09, [0.98, 0.97, 0.95], { roche: [0.4, 0.6, 0], gain: 1.7 }), borissov: roc([1.15, 0.95, 0.88], 0.1, [1.06, 0.97, 0.88], { roche: [0.4, 0.6, 0], gain: 1.7 }), bernardinelli: roc([1.06, 0.99, 0.95], 0.05, [1.02, 0.97, 0.92], { roche: [0.8, 0.4, 0], gain: 1.4 }),
  thebe: roc([1.18, 1, 0.86], 0.08, [1.35, 0.86, 0.66], { roche: [1.3, 0.05, 0] }), metis: roc([1.4, 0.93, 0.78], 0.06, [1.3, 0.86, 0.7], { gain: 2.3 }), atlaslune: roc([0.92, 0.86, 0.62], 0.03, [1.03, 1, 0.95], { roche: [0.1, 0.05, 0], gain: 3.2, jupe: [0.5, 0.2] }), methone: roc([1.34, 0.89, 0.83], 0.004, [1, 1, 1], { roche: [0, 0, 0], relief: 0.04, gain: 3.3, creux: 0 }), helene: roc([1.25, 1.09, 0.74], 0.09, [1.04, 1, 0.95], { roche: [0.6, 0.1, 0], gain: 3.2 }),
  sycorax: roc([1.08, 0.99, 0.93], 0.06, [1.15, 0.93, 0.84], { gain: 1.6 }), larissa: roc([1.11, 1.05, 0.87], 0.07, [0.98, 0.99, 1.02], { gain: 1.7 }), hippocampe: roc([1.06, 1, 0.95], 0.06, [0.98, 1, 1.03], { gain: 1.7 }),
  ixion: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [0.66, 0.43, 0.35] }, salacia: { map: SSS('e/ed/4k_eris_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [0.42, 0.41, 0.4] }, mani: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.6, ton: [0.72, 0.56, 0.48] },
  sedna: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.4, ton: [1.15, 0.72, 0.55] },
  haumea: { map: SSS('7/70/4k_haumea_fictional.jpg'), w: 4096, axes: [1.44, 1.06, 0.64], libre: true, relief: 0.4 }, makemake: { map: SSS('b/b1/4k_makemake_fictional.jpg'), w: 4096, libre: true, relief: 0.4 }, eris: { map: SSS('e/ed/4k_eris_fictional.jpg'), w: 4096, libre: true, relief: 0.4 },
};
export const SURF = (id: string): Surface | undefined => SURFACES[id];
const W = 'https://upload.wikimedia.org/wikipedia/commons/';
export function carteUrl(s: Surface, large: 960 | 1920 | 3840) {
  const f = encodeURIComponent(s.map.slice(5)).replace(/\(/g, '%28').replace(/\)/g, '%29'); const d = s.map.slice(0, 5);
  return s.w <= large ? `${W}${d}${f}` : `${W}thumb/${d}${f}/${large}px-${f}`;
}
/** Bruit doux en trois dimensions, entre -0,5 et 0,5. */
function doux3(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]; const f = (t: number) => t * t * (3 - 2 * t); const [a, b, c] = [f(x - i), f(y - j), f(z - k)];
  const h = (p: number, q: number, r: number) => { let n = Math.imul(p, 374761393) + Math.imul(q, 668265263) + Math.imul(r, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const l = (m: number, n: number, t: number) => m + (n - m) * t;
  return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c) - 0.5;
}
export const graine = (id: string) => { let q = 7; for (const ch of id) q = (q * 31 + ch.charCodeAt(0)) % 997; return q; };
/** Une boule cabossée : la distance au centre est donnée par la forme mesurée du corps. */
export function* forme(id: string, seg: number): Generator<void, T.BufferGeometry> {
  const s = SURFACES[id]; if (s?.eponge) seg = Math.round(seg * 1.4); const g = new T.SphereGeometry(1, seg, seg / 2); if (!s?.axes && !s?.bosses) return g;
  const [a, b, c] = s.axes ?? [1, 1, 1]; let q = 7; for (const ch of id) q = (q * 31 + ch.charCodeAt(0)) % 997;
  const ph = Array.from({ length: 24 }, (_, i) => Math.sin(q * 12.9 + i * 78.2) * 43758.5 % 6.28);
  // Corps sans carte : de grands cratères creusés dans la forme elle-même, visibles sur le bord.
  const trous = s.roche ? Array.from({ length: 9 }, (_, i) => { const w = (k: number) => { const v = Math.sin(q * 3.7 + i * 41.3 + k * 97.1) * 43758.5453; return v - Math.floor(v); }; const [t, h] = [w(1) * 2 * Math.PI, w(2) * 2 - 1]; const m = Math.sqrt(1 - h * h); const r = 0.16 + 0.42 * w(3) ** 2.2; return [Math.cos(t) * m, h, Math.sin(t) * m, r, r * 0.17 * Math.min(1.3, s.roche![0]) * (s.creux ?? 1)]; }) : [];
  // Une éponge : des dizaines de cratères profonds, bord contre bord.
  const nid = Array.from({ length: s.eponge ?? 0 }, (_, i) => { const h = 1 - (2 * (i + 0.5)) / s.eponge!; const m = Math.sqrt(1 - h * h); const w = i * 2.39996 + Math.sin(i * 12.9) * 0.3; const r = 0.13 + 0.17 * Math.abs(Math.sin(i * 7.77 + q)) ** 2; return [Math.cos(w) * m, h, Math.sin(w) * m, r]; });
  const creuse = (x: number, y: number, z: number) => { let k = 0; for (const [a0, b0, c0, r] of nid) { const c = x * a0 + y * b0 + z * c0; if (c < 0.9) continue; const d = Math.acos(Math.min(1, c)) / r; if (d < 1.25) k += d < 0.92 ? -r * 0.42 * (1 - (d / 0.92) ** 2.6) : r * 0.05 * Math.sin(((d - 0.92) / 0.33) * Math.PI); } return k; };
  const bump = (x: number, y: number, z: number) => { let v = 0; if (s.roche) { v = (doux3(x * 1.6 + q, y * 1.6, z * 1.6) + doux3(x * 3.3, y * 3.3 + q, z * 3.3) * 0.5 + doux3(x * 6.9, y * 6.9, z * 6.9 + q) * 0.24) * 2.1; let k = 0; for (const [a0, b0, c0, r, p] of trous) { const d = Math.acos(Math.max(-1, Math.min(1, x * a0 + y * b0 + z * c0))) / r; if (d < 1.7) k += d < 1 ? p * (d * d - 0.8) : p * 0.2 * (1 - (d - 1) / 0.7) ** 2; } return v + k / Math.max(0.01, s.bosses ?? 0.01); } for (let i = 0; i < (s.libre ? 12 : 6); i++) { const f = 1.7 + i * 0.9 + (i > 5 ? (i - 5) * 1.3 : 0); v += (Math.sin(x * f + ph[i]) * Math.sin(y * f * 1.13 + ph[(i + 6) % 24]) + Math.sin(z * f * 0.93 + ph[(i + 12) % 24]) * Math.sin((x + y) * f * 0.7 + ph[(i + 18) % 24])) / (1 + i * 0.75); } return v * 0.5; };
  const rayon = (x: number, y: number, z: number) => {
    let r: number;
    if (s.lobes) { const [r1, r2, d1, d2] = s.lobes; const kz = b === 1 ? c : 0.95; const hit = (R: number, cx: number) => { const [X, Y, Z] = [x, y / kz, z]; const A = X * X + Y * Y + Z * Z; const B = -2 * X * cx; const C0 = cx * cx - R * R; const h = B * B - 4 * A * C0; return h < 0 ? 0 : (-B + Math.sqrt(h)) / (2 * A); }; const [p, w] = [hit(r1, -d1 * 0.62), hit(r2, d2 * 0.98)].map((v) => Math.max(0, v)); r = Math.max(0.24, (p ** 7 + w ** 7) ** (1 / 7)); }
    else if (s.os) {
      // On avance depuis l'extérieur jusqu'à toucher la surface : deux boules et un col, fondus ensemble.
      const [r1, r2, d, k] = s.os; const doux = (A: number, B: number, h: number) => { const t = Math.max(0, Math.min(1, 0.5 + (0.5 * (B - A)) / h)); return B + (A - B) * t - h * t * (1 - t); };
      const dist = (t: number) => { const [X, Y, Z] = [x * t, (y * t) / c, (z * t) / b]; const q = Math.max(-d, Math.min(d, X)); const col = Math.hypot(X - q, Y, Z) - k; return doux(doux(Math.hypot(X + d, Y, Z) - r1, col, 0.22), Math.hypot(X - d, Y, Z) - r2, 0.22); };
      let t = d + Math.max(r1, r2) + 0.3; for (let i = 0; i < 60; i++) { const e = dist(t); if (e < 0.002) break; t -= e * 0.75; if (t < 0.1) { t = 0.1; break; } } r = t;
    }
    else r = 1 / Math.sqrt((x / a) ** 2 + (z / b) ** 2 + (y / c) ** 2);
    // Une crête à l'arête vive, plus lisse que le reste : la poussière des anneaux s'y dépose.
    const jp = s.jupe ? Math.exp(-(Math.abs((y * r) / s.jupe[1]) ** 1.5)) * (0.86 + 0.14 * Math.sin(Math.atan2(z, x) * 5 + 1.3) * Math.sin(Math.atan2(z, x) * 2 + 0.4)) : 0;
    return r * (1 + (s.bosses ?? 0) * bump(x, y, z) * (1 - 0.7 * jp)) + creuse(x, y, z) + (s.jupe ? s.jupe[0] * jp : 0);
  };
  const p = g.attributes.position; const n = g.attributes.normal; const u = new T.Vector3(); const e = 0.012;
  for (let i = 0; i < p.count; i++) {
    if (i % 24 === 23) yield;
    u.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const t = new T.Vector3(-u.z, 0, u.x); if (t.lengthSq() < 1e-6) t.set(1, 0, 0); t.normalize(); const w = new T.Vector3().crossVectors(u, t);
    const at = (v: T.Vector3) => { v.normalize(); return v.multiplyScalar(rayon(v.x, v.y, v.z)); };
    const c0 = at(u.clone()); const x1 = at(u.clone().addScaledVector(t, e)).sub(at(u.clone().addScaledVector(t, -e))); const y1 = at(u.clone().addScaledVector(w, e)).sub(at(u.clone().addScaledVector(w, -e))); const N = x1.cross(y1).normalize(); if (N.dot(u) < 0) N.negate();
    p.setXYZ(i, c0.x, c0.y, c0.z); n.setXYZ(i, N.x, N.y, N.z);
  }
  return g;
}
