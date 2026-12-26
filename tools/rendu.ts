import { hashString, mulberry32 } from '../src/lib/random';

/**
 * Images calculées, pour ce qu'aucun télescope ne peut montrer de près.
 * Étoiles : couleur du corps noir à leur température, assombrissement au bord, granulation.
 * Trous noirs : on suit la lumière à rebours dans l'espace courbé (métrique de Schwarzschild).
 */
export type RGB = [number, number, number];
/** Couleur perçue d'un corps chauffé à `t` kelvins (approximation de Tanner Helland). */
export function heat(t: number): RGB {
  const k = Math.min(40_000, Math.max(1_000, t)) / 100;
  const c = (v: number) => Math.min(255, Math.max(0, v));
  const r = k <= 66 ? 255 : c(329.7 * (k - 60) ** -0.1332);
  const g = k <= 66 ? c(99.47 * Math.log(k) - 161.12) : c(288.12 * (k - 60) ** -0.0755);
  const b = k >= 66 ? 255 : k <= 19 ? 0 : c(138.52 * Math.log(k - 10) - 305.04);
  return [r, g, b];
}
export const css = ([r, g, b]: RGB) => `rgb(${r | 0} ${g | 0} ${b | 0})`;
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

function noiser(seed: string) {
  const r = mulberry32(hashString(seed));
  const p = Uint8Array.from({ length: 512 }, () => r() * 256);
  const at = (x: number, y: number, z: number) => p[(p[(p[x & 255] + y) & 255] + z) & 255] / 255;
  const s = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number, z: number) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
    const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
    const l = (a: number, b: number, t: number) => a + (b - a) * t;
    return l(l(l(at(i, j, k), at(i + 1, j, k), u), l(at(i, j + 1, k), at(i + 1, j + 1, k), u), v), l(l(at(i, j, k + 1), at(i + 1, j, k + 1), u), l(at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1), u), v), w);
  };
  return (x: number, y: number, z: number, o = 4) => {
    let [v, a, f] = [0, 0.5, 1];
    for (let i = 0; i < o; i++) { v += a * n(x * f + 9, y * f + 31, z * f + 57); a /= 2; f *= 2.07; }
    return v / (1 - a * 2);
  };
}
type Px = (x: number, y: number) => [number, number, number, number];
function paint(size: number, f: Px) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const im = g.createImageData(size, size);
  for (let j = 0, q = 0; j < size; j++) for (let i = 0; i < size; i++, q += 4) {
    const v = f(((i + 0.5) / size) * 2 - 1, ((j + 0.5) / size) * 2 - 1);
    im.data[q] = v[0]; im.data[q + 1] = v[1]; im.data[q + 2] = v[2]; im.data[q + 3] = v[3];
  }
  g.putImageData(im, 0, 0);
  return c;
}
const NONE: [number, number, number, number] = [0, 0, 0, 0];

/** Une étoile. `rough` : taille des cellules de convection, énormes chez les supergéantes froides. */
export function star(id: string, t: number, size = 300) {
  const f = noiser(id);
  const tone = t < 6500 ? t * (0.7 + (t / 6500) * 0.3) : t * 1.25;
  const base = heat(tone);
  const cool = t < 4200;
  const R = 0.8;
  const cell = cool ? 4.2 : 14;
  const amp = cool ? 0.55 : 0.2;
  return paint(size, (x, y) => {
    const d = Math.hypot(x, y) / R;
    if (d >= 1) {
      const g = Math.max(0, 1 - (d - 1) / 0.25) ** 2.6;
      return [base[0], base[1], base[2], g * 120 * (0.75 + f(x * 4, y * 4, 3, 2) * 0.5)];
    }
    const mu = Math.sqrt(1 - d * d);
    const n = f((x / R) * cell, (y / R) * cell, mu * cell, 4) - 0.5;
    const spot = Math.max(0, f((x / R) * 1.7 + 5, (y / R) * 1.7, mu * 1.7, 3) - 0.66) * 2.2;
    const lum = (0.42 + 0.58 * mu) * (1 + n * amp * 2 - spot);
    const c = mix(base, [255, 255, 255], Math.max(0, mu * 0.3 + n * 0.35));
    const edge = mix(heat(Math.max(1100, tone * 0.66)), c, mu ** 0.55);
    return [edge[0] * lum * 1.12, edge[1] * lum * 1.12, edge[2] * lum * 1.12, 255];
  });
}
/** Un monde jamais photographié, dessiné d'après ce qu'on en sait. */
export function world(id: string, kind: 'gaz' | 'roche' | 'glace' | 'lave' | 'brume' | 'nain', colors: string[], size = 300, ring = false, squash = 1) {
  const f = noiser(id);
  const pal = colors.map(hex);
  const R = ring ? 0.5 : 0.94;
  const l = [-0.55, -0.42, 0.72];
  return paint(size, (px, py) => {
    const [x, y] = [px / R, py / R / squash];
    const d = x * x + y * y;
    // anneau incliné : devant pour la moitié basse, derrière pour la moitié haute
    const ry = (py + px * 0.18) / 0.26;
    const rr = Math.hypot(px, ry);
    const on = ring && rr > 0.62 && rr < 0.98 && (ry > 0 || d > 1);
    if (on) {
      const k = f(rr * 26, 0.5, 2, 3);
      const sh = d < 1.35 && ry < 0 ? 0.35 : 1;
      const v = (0.5 + k * 0.7) * sh;
      return [214 * v, 190 * v, 160 * v, 255 * Math.min(1, Math.max(0, (k - 0.3) * 3.2))];
    }
    if (d >= 1) return kind === 'brume' && d < 1.12 ? [pal[0][0], pal[0][1], pal[0][2], 110 * (1 - (d - 1) / 0.12) ** 2 * Math.max(0, (x * l[0] + y * l[1]) * 1.3 + 0.12)] : NONE;
    const z = Math.sqrt(1 - d);
    let c: RGB;
    let glow = 0;
    if (kind === 'gaz') {
      const w = f(x * 2.4, y * 5, z * 2.4, 4) - 0.5;
      const b = f(0.5, y * 7 + w * 1.6, 1.5, 3);
      c = mix(mix(pal[0], pal[1], Math.min(1, Math.max(0, (b - 0.3) * 2.6))), pal[2] ?? pal[0], Math.max(0, f(x * 3, y * 16 + w * 3, z * 3, 3) - 0.52) * 2);
    } else if (kind === 'lave') {
      const n = Math.abs(f(x * 3.4, y * 3.4, z * 3.4, 5) - 0.5) * 2;
      c = mix(pal[0], pal[1], n * 1.4);
      glow = Math.max(0, 1 - n * 6);
    } else if (kind === 'brume') c = mix(pal[0], pal[1], f(x * 1.4, y * 4, z * 1.4, 3) * 0.7);
    else {
      const s = kind === 'nain' ? 2.4 : 3;
      const n = f(x * s, y * s, z * s, 6);
      const e = f(x * s + 0.03, y * s + 0.025, z * s, 6);
      const bump = 1 + (n - e) * (kind === 'glace' ? 3 : 6.5);
      c = mix(pal[0], pal[1], Math.min(1, Math.max(0, (n - 0.34) * 3)));
      c = [c[0] * bump, c[1] * bump, c[2] * bump];
    }
    const lit = Math.max(0, x * l[0] + y * l[1] + z * l[2]);
    const v = 0.02 + 1.12 * lit ** 0.82;
    const a = Math.min(1, (1 - Math.sqrt(d)) * size * R * 0.5) * 255;
    return [c[0] * v + glow * 255, c[1] * v + glow * 120, c[2] * v + glow * 30, a];
  });
}
/** Trou noir et son disque : chaque pixel est un rayon de lumière remonté jusqu'à sa source. */
export function hole(id: string, t: number, size = 260, tilt = 0.17, zoom = 1) {
  const f = noiser(id);
  const cam = 21;
  const [s, k] = [Math.sin(tilt), Math.cos(tilt)];
  const [IN, OUT] = [3, 10.5];
  return paint(size, (px, py) => {
    // caméra au-dessus du plan du disque ; unités : rayon de Schwarzschild = 1
    let [x, y, z] = [0, cam * s, -cam * k];
    const [u, v] = [(px * 0.56) / zoom, (-py * 0.56) / zoom];
    let [dx, dy, dz] = [u, v * k - s, k + v * s];
    const n = Math.hypot(dx, dy, dz);
    dx /= n; dy /= n; dz /= n;
    const h = [y * dz - z * dy, z * dx - x * dz, x * dy - y * dx];
    const h2 = h[0] ** 2 + h[1] ** 2 + h[2] ** 2;
    let [r, g, b, al] = [0, 0, 0, 0];
    for (let i = 0; i < 190; i++) {
      const r2 = x * x + y * y + z * z;
      if (r2 < 1.01) return [r, g, b, 255];
      if (r2 > 520 && i > 20) break;
      const st = Math.min(0.9, Math.max(0.07, 0.085 * Math.sqrt(r2)));
      const a = (-1.5 * h2) / r2 ** 2.5;
      dx += x * a * st; dy += y * a * st; dz += z * a * st;
      const oy = y;
      x += dx * st; y += dy * st; z += dz * st;
      if (oy * y < 0) {
        const rr = Math.hypot(x, z);
        if (rr > IN && rr < OUT && al < 0.98) {
          // vitesse orbitale : le côté qui vient vers nous paraît plus clair et plus bleu
          const beta = Math.sqrt(0.5 / (rr - 1));
          const dop = Math.sqrt(1 - beta * beta) / (1 - (beta * -x) / rr) * Math.sqrt(1 - 1 / rr);
          const ang = Math.atan2(z, x);
          const tex = 0.45 + f(rr * 2.6, Math.cos(ang) * 3 + rr * 0.6, Math.sin(ang) * 3, 4) * 1.1;
          const fall = (IN / rr) ** 1.5 * Math.min(1, (rr - IN) * 2.4) * Math.min(1, (OUT - rr) / 3.2);
          const c = heat(t * dop * (IN / rr) ** 0.5);
          const e = fall * tex * dop ** 3 * 1.9 * (1 - al);
          r += c[0] * e; g += c[1] * e; b += c[2] * e;
          al = Math.min(1, al + fall * 0.9);
        }
      }
    }
    const m = Math.max(r, g, b);
    return [r, g, b, Math.min(255, m * 1.3)];
  });
}
/** Étoile à neutrons : un point aveuglant et deux faisceaux qui balayent l'espace. */
export function pulsar(id: string, color: string, size = 300) {
  const f = noiser(id);
  const c = hex(color);
  return paint(size, (x, y) => {
    const d = Math.hypot(x, y);
    const [ax, ay] = [x * 0.5 + y * 0.866, x * 0.866 - y * 0.5];
    const beam = Math.exp(-((ax / (0.03 + Math.abs(ay) * 0.13)) ** 2)) * Math.max(0, 1 - Math.abs(ay) / 0.98) ** 1.4;
    const core = Math.exp(-((d / 0.055) ** 2)) * 2.4 + Math.exp(-d * 9) * 0.9;
    const field = Math.max(0, 1 - d) ** 2 * f(x * 4, y * 4, 1, 4) * 0.5;
    const loop = Math.max(0, 1 - Math.abs(Math.sin(Math.atan2(ax, ay)) ** 2 * 0.62 - d) * 34) * 0.16;
    const e = beam * 0.95 + core + field + loop;
    const w = Math.min(1, core * 0.8 + beam * 0.4);
    const q = mix(c, [255, 255, 255], w);
    return [q[0], q[1], q[2], Math.min(255, e * 255)];
  });
}
/** Nuages de points : coquille de comètes, vide cosmique, filaments de galaxies. */
export function dots(id: string, kind: 'coquille' | 'vide' | 'filaments' | 'bassin', size = 320) {
  const r = mulberry32(hashString(id));
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.globalCompositeOperation = 'lighter';
  const put = (x: number, y: number, z: number, col: string, a0: number) => { const s = z * (size / 260); const a = Math.min(1, a0 * 1.7); g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc((x * 0.48 + 0.5) * size, (y * 0.48 + 0.5) * size, s, 0, 7); g.fill(); };
  const gauss = () => (r() + r() + r() - 1.5) * 0.8;
  if (kind === 'coquille') {
    for (let i = 0; i < 5200; i++) { const a = r() * 6.283; const u = r() * 2 - 1; const q = 0.5 + r() ** 0.7 * 0.48; const s = Math.sqrt(1 - u * u); put(Math.cos(a) * s * q, u * q, 0.35 + r() * 0.7, r() > 0.8 ? '#ffe0b0' : '#a8c6e6', 0.16 + r() * 0.4); }
    const h = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.07); h.addColorStop(0, '#fff'); h.addColorStop(0.2, '#ffd08a'); h.addColorStop(1, 'transparent'); g.globalAlpha = 1; g.fillStyle = h; g.fillRect(0, 0, size, size);
    return c;
  }
  const warm = ['#ffcf9a', '#ffe9cf', '#cfdcff', '#ffb27a'];
  if (kind === 'bassin') {
    for (let k = 0; k < 90; k++) { const a = r() * 6.283; let q = 0.98; const bend = (r() - 0.5) * 1.6; for (let i = 0; i < 90; i++) { q *= 0.965; const b = a + bend * (1 - q) + Math.sin(q * 9 + k) * 0.06; put(Math.cos(b) * q + gauss() * 0.02, Math.sin(b) * q * 0.86 + gauss() * 0.02, 0.4 + (1 - q) * 0.9, warm[k % 4], 0.1 + (1 - q) * 0.22); } }
    return c;
  }
  const nodes = Array.from({ length: kind === 'vide' ? 34 : 30 }, (_, i) => { const a = (i / 34) * 6.283 * (kind === 'vide' ? 1 : 7); const q = kind === 'vide' ? 0.66 + r() * 0.3 : Math.sqrt(r()) * 0.94; return [Math.cos(a) * q, Math.sin(a) * q]; });
  nodes.forEach(([x, y], i) => {
    const near = nodes.map(([a, b], j) => [j, Math.hypot(a - x, b - y)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3);
    near.forEach(([j]) => { for (let n = 0; n < 110; n++) { const t = r(); const w = 0.012 + 0.03 * Math.abs(t - 0.5); put(x + (nodes[j][0] - x) * t + gauss() * w * 2.2, y + (nodes[j][1] - y) * t + gauss() * w * 2.2, 0.35 + r() * 0.6, warm[(n + i) % 4], 0.2 + r() * 0.35); } });
    for (let n = 0; n < 90; n++) put(x + gauss() * 0.07, y + gauss() * 0.07, 0.4 + r() * 0.8, warm[n % 4], 0.25 + r() * 0.45);
  });
  return c;
}
/** Deux trous noirs qui se tournent autour. */
export function pair(id: string, t: number, size = 260) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const a = hole(id, t, size, 0.2, 0.74);
  const b = hole(`${id}2`, t * 1.5, Math.round(size * 0.42), 0.32, 0.8);
  g.drawImage(a, -size * 0.13, size * 0.06);
  g.globalCompositeOperation = 'lighter';
  g.drawImage(b, size * 0.58, size * 0.03);
  return c;
}
/** Plusieurs étoiles sur la même image : [x, y, échelle, température], en fractions. */
export function group(id: string, list: [number, number, number, number][], size = 300) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.globalCompositeOperation = 'lighter';
  list.forEach(([x, y, s, t], i) => { const w = size * s; g.drawImage(star(id + i, t, Math.max(24, Math.round(w))), x * size - w / 2, y * size - w / 2); });
  return c;
}
/** Étoile à demi cachée par un nuage de poussière. */
export function dusty(id: string, t: number, size = 300) {
  const c = star(id, t, size);
  const g = c.getContext('2d')!;
  const f = noiser(`${id}d`);
  g.drawImage(paint(size, (x, y) => { const b = Math.exp(-(((y + x * 0.25 - 0.1) / 0.24) ** 2)); const n = f(x * 3.4, y * 9, 1, 5); return [16, 9, 6, 255 * Math.min(0.96, Math.max(0, b * (n - 0.3) * 3.6))]; }), 0, 0);
  return c;
}
/** Toutes les images calculées du jeu, rangées dans public/rendu. */
export const LIST: Record<string, (s: number) => HTMLCanvasElement> = {
  proxima: (s) => star('proxima', 2990, s), alphacen: (s) => group('alphacen', [[0.36, 0.42, 0.7, 5790], [0.74, 0.62, 0.52, 5260]], s), barnard: (s) => star('barnard', 3200, s), sirius: (s) => star('sirius', 9940, s), siriusb: (s) => group('siriusb', [[0.5, 0.5, 0.5, 25_000]], s),
  vega: (s) => star('vega', 9600, s), altair: (s) => star('altair', 7800, s), arcturus: (s) => star('arcturus', 4290, s), aldebaran: (s) => star('aldebaran', 3900, s), polaris: (s) => star('polaris', 6000, s), algol: (s) => group('algol', [[0.34, 0.46, 0.66, 12_500], [0.74, 0.56, 0.58, 4900]], s),
  mira: (s) => star('mira', 2900, s), rigel: (s) => star('rigel', 12_100, s), mathusalem: (s) => star('mathusalem', 5800, s), tabby: (s) => dusty('tabby', 6750, s), stephenson: (s) => star('stephenson', 3200, s),
  apophis: (s) => world('apophis', 'roche', ['#6d5a49', '#a58f74'], s, false, 0.62), haumea: (s) => world('haumea', 'nain', ['#d9d5cb', '#b7afa5'], s, false, 0.6), makemake: (s) => world('makemake', 'nain', ['#b27a58', '#8c553b'], s), eris: (s) => world('eris', 'nain', ['#e4e1da', '#bab4aa'], s), sedna: (s) => world('sedna', 'nain', ['#a24a30', '#6b2a1c'], s),
  luhman: (s) => world('luhman', 'gaz', ['#8c3a24', '#c8693d', '#3e1810'], s), wise: (s) => world('wise', 'brume', ['#3a4156', '#232a3b'], s), verre: (s) => world('verre', 'gaz', ['#2558ad', '#1b3f86', '#8db9ea'], s), noire: (s) => world('noire', 'brume', ['#1c1512', '#33150f'], s), anneaux: (s) => world('anneaux', 'gaz', ['#b98d62', '#8b6240', '#d9b88c'], s, true),
  grandhuit: (s) => world('grandhuit', 'gaz', ['#a35e36', '#6f3a22', '#e8a466'], s), coton: (s) => world('coton', 'brume', ['#d9b9b0', '#b58c86'], s), diamant: (s) => world('diamant', 'glace', ['#8f98a6', '#c9d2de'], s),
  ton618: (s) => hole('ton618', 9000, s, 0.13), cygnus: (s) => hole('cygnus', 15_000, s, 0.3), gaia: (s) => hole('gaia', 2600, s, 0.08, 1.2), oj287: (s) => pair('oj287', 7000, s), lgm: (s) => pulsar('lgm', '#8fb8ff', s), toupie: (s) => pulsar('toupie', '#ffd9a0', s),
  oort: (s) => dots('oort', 'coquille', s), bouvier: (s) => dots('bouvier', 'vide', s), laniakea: (s) => dots('laniakea', 'bassin', s), muraille: (s) => dots('muraille', 'filaments', s), onde: (s) => pair('onde', 11_000, s),
  // Atlas élargi.
  spica: (s) => star('spica', 25300, s),
  regulus: (s) => star('regulus', 11700, s),
  deneb: (s) => star('deneb', 8500, s),
  pollux: (s) => star('pollux', 4590, s),
  fomalhaut: (s) => star('fomalhaut', 8590, s),
  achernar: (s) => star('achernar', 15000, s),
  tauceti: (s) => star('tauceti', 5340, s),
  wolf359: (s) => star('wolf359', 2750, s),
  kapteyn: (s) => star('kapteyn', 3570, s),
  cepheide: (s) => star('cepheide', 5900, s),
  rrlyrae: (s) => star('rrlyrae', 6500, s),
  grenat: (s) => star('grenat', 3550, s),
  vycma: (s) => star('vycma', 3490, s),
  uyscuti: (s) => star('uyscuti', 3365, s),
  smss0313: (s) => star('smss0313', 5125, s),
  hvs1: (s) => star('hvs1', 9630, s),
  capella: (s) => group('capella', [[0.36, 0.44, 0.7, 4970], [0.72, 0.6, 0.58, 5730]], s),
  procyon: (s) => group('procyon', [[0.42, 0.46, 0.82, 6530], [0.84, 0.74, 0.12, 7740]], s),
  wuma: (s) => group('wuma', [[0.35, 0.5, 0.62, 6450], [0.67, 0.5, 0.5, 6170]], s),
  tcrb: (s) => group('tcrb', [[0.38, 0.5, 0.86, 3560], [0.86, 0.36, 0.1, 30_000]], s),
  vanmaanen: (s) => group('vanmaanen', [[0.5, 0.5, 0.5, 6220]], s),
  stein2051: (s) => group('stein2051', [[0.5, 0.5, 0.5, 7100]], s),
  lgm1: (s) => group('lgm1', [[0.3, 0.4, 0.3, 30_000], [0.7, 0.62, 0.3, 26_000]], s),
  u1820: (s) => group('u1820', [[0.4, 0.5, 0.26, 30_000], [0.68, 0.56, 0.42, 12_000]], s),
  j1023: (s) => group('j1023', [[0.32, 0.42, 0.22, 34_000], [0.68, 0.58, 0.7, 5700]], s),
  hercx1: (s) => group('hercx1', [[0.3, 0.42, 0.18, 34_000], [0.66, 0.56, 0.78, 8100]], s),
  velax1: (s) => group('velax1', [[0.44, 0.52, 0.94, 25_000], [0.9, 0.34, 0.1, 34_000]], s),
  yr4: (s) => world('yr4', 'roche', ['#6d5a49', '#a58f74'], s, false, 0.8),
  kleopatra: (s) => world('kleopatra', 'roche', ['#6f6350', '#a7977f'], s, false, 0.45),
  phaethon: (s) => world('phaethon', 'roche', ['#545b65', '#7f8792'], s, false, 0.88),
  icare: (s) => world('icare', 'roche', ['#6d5c49', '#a08a72'], s, false, 0.85),
  cruithne: (s) => world('cruithne', 'roche', ['#6a5846', '#9d8570'], s, false, 0.7),
  hektor: (s) => world('hektor', 'roche', ['#523b2d', '#7c5c48'], s, false, 0.5),
  nereide: (s) => world('nereide', 'nain', ['#8f9296', '#5f6266'], s),
  varuna: (s) => world('varuna', 'nain', ['#a56a52', '#6b4131'], s, false, 0.72),
  chariklo: (s) => world('chariklo', 'nain', ['#7b6c61', '#51463e'], s, true),
  'gj1214-b': (s) => world('gj1214-b', 'brume', ['#b8a58f', '#8a7a68'], s),
  'hd209458-b': (s) => world('hd209458-b', 'gaz', ['#3f6fb8', '#274a86', '#8fb0e0'], s),
  'wasp43-b': (s) => world('wasp43-b', 'gaz', ['#5a3a34', '#2f2024', '#a85a3a'], s),
  'wasp69-b': (s) => world('wasp69-b', 'brume', ['#a8bcd4', '#6f88a8'], s),
  'wasp17-b': (s) => world('wasp17-b', 'brume', ['#a894bc', '#6a5a86'], s),
  'wasp96-b': (s) => world('wasp96-b', 'gaz', ['#4f8fc8', '#2f6aa0', '#a8d0ee'], s),
  'wasp193-b': (s) => world('wasp193-b', 'brume', ['#e8d8e0', '#c8a8c0'], s),
  'gj436-b': (s) => world('gj436-b', 'brume', ['#8fc0d4', '#4a86a0'], s),
  'betapic-b': (s) => world('betapic-b', 'gaz', ['#7a3a2a', '#4a2220', '#e08a5a'], s),
  'eri51-b': (s) => world('eri51-b', 'gaz', ['#5a3f5f', '#3a2840', '#a87a8a'], s),
  'kepler78-b': (s) => world('kepler78-b', 'lave', ['#3a1a14', '#ff6a2a'], s),
  'k2141-b': (s) => world('k2141-b', 'lave', ['#2f1814', '#ff7a30'], s),
  'gj367-b': (s) => world('gj367-b', 'roche', ['#4f4642', '#8a7a74'], s),
  'kepler62-f': (s) => world('kepler62-f', 'glace', ['#6f9fb8', '#d8e4ea'], s),
  'kepler442-b': (s) => world('kepler442-b', 'roche', ['#4f7a68', '#a08a60'], s),
  'kepler1649-c': (s) => world('kepler1649-c', 'roche', ['#6a5a48', '#a8784a'], s),
  'teegarden-b': (s) => world('teegarden-b', 'roche', ['#4f6a5c', '#b0885a'], s),
  'ltt9779-b': (s) => world('ltt9779-b', 'gaz', ['#dfe4ee', '#b8c0d0', '#ffffff'], s),
  'hatp7-b': (s) => world('hatp7-b', 'gaz', ['#6a2f3a', '#3f1c26', '#e8744a'], s),
  'toi2109-b': (s) => world('toi2109-b', 'gaz', ['#d8643a', '#a83a24', '#ffd08a'], s),
  'hd110067-d': (s) => world('hd110067-d', 'brume', ['#9fbccc', '#587a94'], s),
  'poltergeist-d': (s) => world('poltergeist-d', 'glace', ['#3a4560', '#6a7a9a'], s),
  grs1915: (s) => hole('grs1915', 13000, s, 0.42),
  a0620: (s) => hole('a0620', 5000, s, 0.24),
  m31trou: (s) => hole('m31trou', 4200, s, 0.2),
  omegatrou: (s) => hole('omegatrou', 2600, s, 0.1),
  s50014: (s) => hole('s50014', 10000, s, 0.36),
  j0529: (s) => hole('j0529', 12000, s, 0.22),
  cygx3: (s) => hole('cygx3', 16000, s, 0.3),
  vfts243: (s) => hole('vfts243', 2400, s, 0.08),
  c48: (s) => hole('c48', 9500, s, 0.3),
  txs0506: (s) => hole('txs0506', 8000, s, 0.5),
  bllac: (s) => hole('bllac', 7600, s, 0.55),
  mrk421: (s) => hole('mrk421', 9000, s, 0.48),
  pks2155: (s) => hole('pks2155', 10500, s, 0.52),
  swiftj1644: (s) => hole('swiftj1644', 14000, s, 0.4),
  j0740: (s) => pulsar('j0740', '#a8c8ff', s),
  j0952: (s) => pulsar('j0952', '#ffa8a0', s),
  scox1: (s) => pulsar('scox1', '#9fb8ff', s),
  j0901: (s) => pulsar('j0901', '#b8a8ff', s),
  j1745: (s) => pulsar('j1745', '#ffa07a', s),
  sgr0526: (s) => pulsar('sgr0526', '#b08fff', s),
  gleamx: (s) => pulsar('gleamx', '#c0a0ff', s),
  j1719: (s) => pulsar('j1719', '#d8f0ff', s),
  psrj0437: (s) => pulsar('psrj0437', '#a8d8ff', s),
  circx1: (s) => pulsar('circx1', '#ffb080', s),
  j0337: (s) => pulsar('j0337', '#a0c8ff', s),
  xte1810: (s) => pulsar('xte1810', '#ffb890', s),
  j2144: (s) => pulsar('j2144', '#ff9a8a', s),
  'gj504-b': (s) => world('gj504-b', 'gaz', ['#8a3a6a', '#5a2448', '#c86a9a'], s),
  ulasj1120: (s) => hole('ulasj1120', 6500, s, 0.28),
  gw170817: (s) => pair('gw170817', 14_000, s),
};
