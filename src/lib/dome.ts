import { etoiles, teinte, type Etoiles } from './etoiles';
import { photo } from './voute';

/**
 * La voûte céleste en projection stéréographique, redessinée à chaque mouvement :
 * la vraie Voie lactée dessous, les vraies étoiles du catalogue dessus, à la couleur et à l'éclat mesurés.
 */
const D = Math.PI / 180;
const vec = (a: number, d: number) => [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
const Z = vec(192.859 * D, 27.128 * D);
const X = vec(266.405 * D, -28.936 * D);
const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const gal = (v: number[]) => [dot(v, X), dot(v, Y), dot(v, Z)];
const axes = (ra: number, de: number) => {
  const [a, d] = [ra * D, de * D];
  return [vec(a, d), [-Math.sin(a), Math.cos(a), 0], [-Math.sin(d) * Math.cos(a), -Math.sin(d) * Math.sin(a), Math.cos(d)]];
};
let pan: Uint8ClampedArray | null = null;
let cat: (Etoiles & { v: Float32Array; o: number[] }) | null = null;
let pret: Promise<void> | null = null;
/** Charge la photo et le catalogue, une seule fois. Sans réseau, on garde ce qui est arrivé. */
export const chargeDome = () => (pret ??= Promise.all([
  photo().then((p) => { pan = p; }),
  etoiles().then((s) => {
    const v = new Float32Array(s.n * 3);
    for (let i = 0; i < s.n; i++) v.set(vec(s.ra[i], s.de[i]), i * 3);
    const o = Array.from({ length: s.n }, (_, i) => i).filter((i) => s.m[i] < 7.2).sort((a, b) => s.m[a] - s.m[b]);
    cat = Object.assign({}, s, { v, o });
  }).catch(() => undefined),
]).then(() => undefined));
export const domePret = () => !!cat;

const petit = document.createElement('canvas');
/** La lueur de la Voie lactée. `s` : pixels par unité de projection. */
export function lueur(g: CanvasRenderingContext2D, w: number, h: number, ra: number, de: number, s: number, pas: number, force = 0.8) {
  g.fillStyle = '#020306'; g.fillRect(0, 0, w, h);
  if (!pan) return;
  const [PW, PH] = [1600, 800];
  const [lw, lh] = [Math.ceil(w / pas), Math.ceil(h / pas)];
  if (petit.width !== lw || petit.height !== lh) { petit.width = lw; petit.height = lh; }
  const p = petit.getContext('2d')!;
  const im = p.createImageData(lw, lh);
  const [f, e, n] = axes(ra, de).map(gal);
  const d = im.data;
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const [x, y] = [((i + 0.5) * pas - w / 2) / s, ((j + 0.5) * pas - h / 2) / s];
    const r = x * x + y * y;
    const c = (4 - r) / (4 + r);
    const k = 4 / (4 + r);
    const [a, b] = [-x * k, -y * k];
    const gx = f[0] * c + e[0] * a + n[0] * b;
    const gy = f[1] * c + e[1] * a + n[1] * b;
    const gz = f[2] * c + e[2] * a + n[2] * b;
    const u = (0.5 - Math.atan2(gy, gx) / (2 * Math.PI)) * PW - 0.5;
    const v = Math.min(PH - 1.01, Math.max(0, (0.5 - Math.asin(Math.max(-1, Math.min(1, gz))) / Math.PI) * PH - 0.5));
    const ui = Math.floor(u); const vi = Math.floor(v);
    const fu = u - ui; const fv = v - vi;
    const u0 = ((ui % PW) + PW) % PW; const u1 = (u0 + 1) % PW;
    const [p0, p1, p2, p3] = [(vi * PW + u0) * 4, (vi * PW + u1) * 4, ((vi + 1) * PW + u0) * 4, ((vi + 1) * PW + u1) * 4];
    const m = (q: number) => (pan![p0 + q] * (1 - fu) + pan![p1 + q] * fu) * (1 - fv) + (pan![p2 + q] * (1 - fu) + pan![p3 + q] * fu) * fv;
    const [R, G, B] = [m(0), m(1), m(2)];
    const l = (R + G + B) / 765;
    const t = (Math.max(0, l - 0.05) / (l + 0.001)) * force;
    const q = (j * lw + i) * 4;
    d[q] = 3 + R * t; d[q + 1] = 4 + G * t; d[q + 2] = 8 + B * t; d[q + 3] = 255;
  }
  p.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  g.drawImage(petit, 0, 0, lw * pas, lh * pas);
}

const halos: Record<string, HTMLCanvasElement> = {};
/** Halo d'une étoile, peint une fois par couleur. */
function halo(bv: number) {
  const c = Math.max(-3, Math.min(20, Math.round(bv * 10)));
  return (halos[c] ??= (() => {
    const o = document.createElement('canvas'); o.width = o.height = 64;
    const g = o.getContext('2d')!;
    const [r, v, b] = teinte(c / 10).map((x) => x | 0);
    const l = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    l.addColorStop(0, `rgb(${r} ${v} ${b} / .95)`); l.addColorStop(0.1, `rgb(${r} ${v} ${b} / .5)`); l.addColorStop(0.3, `rgb(${r} ${v} ${b} / .13)`); l.addColorStop(0.6, `rgb(${r} ${v} ${b} / .03)`); l.addColorStop(1, `rgb(${r} ${v} ${b} / 0)`);
    g.fillStyle = l; g.fillRect(0, 0, 64, 64);
    return o;
  })());
}
/** Une étoile : un halo coloré et un cœur presque blanc. */
export function astre(g: CanvasRenderingContext2D, x: number, y: number, m: number, bv: number, k = 1) {
  const flux = 10 ** (-0.4 * (m - 3));
  if (m < 4.6) { const R = k * Math.min(26, 5 + 5.5 * flux ** 0.42); g.globalAlpha = Math.min(1, 0.35 + 0.4 * flux ** 0.4); g.drawImage(halo(bv), x - R, y - R, 2 * R, 2 * R); }
  const [r, v, b] = teinte(bv);
  g.globalAlpha = Math.min(1, 0.16 + 0.8 * flux ** 0.45);
  g.fillStyle = `rgb(${(r * 0.45 + 140) | 0} ${(v * 0.45 + 140) | 0} ${(b * 0.45 + 140) | 0})`;
  g.beginPath(); g.arc(x, y, k * Math.min(2.6, 0.55 + 0.62 * flux ** 0.36), 0, 7); g.fill();
}
/** Les étoiles jusqu'à la magnitude `max`. */
export function semis(g: CanvasRenderingContext2D, w: number, h: number, ra: number, de: number, s: number, max: number, k = 1) {
  if (!cat) return;
  const [f, e, n] = axes(ra, de);
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const i of cat.o) {
    const m = cat.m[i];
    if (m > max) break;
    const [a, b, c] = [cat.v[i * 3], cat.v[i * 3 + 1], cat.v[i * 3 + 2]];
    const z = a * f[0] + b * f[1] + c * f[2];
    if (z < -0.2) continue;
    const q = (2 / (1 + z)) * s;
    const x = w / 2 - (a * e[0] + b * e[1]) * q;
    const y = h / 2 - (a * n[0] + b * n[1] + c * n[2]) * q;
    if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
    astre(g, x, y, m, cat.bv[i], k);
  }
  g.restore();
}
