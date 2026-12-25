import { useEffect, useState } from 'react';
import { etoiles, teinte } from './etoiles';

/**
 * La voûte céleste, calculée une fois par région : les vraies étoiles à leur place et à leur couleur,
 * posées sur une vraie photo de la Voie lactée.
 */
const D = Math.PI / 180;
/** Pôle nord galactique et direction du centre, en coordonnées équatoriales J2000. */
const pol = [192.859 * D, 27.128 * D];
const ctr = [266.405 * D, -28.936 * D];
const vec = (a: number, d: number) => [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
const Z = vec(pol[0], pol[1]);
const X = vec(ctr[0], ctr[1]);
const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Le panorama de la Voie lactée (ESO/S. Brunier, CC BY 4.0), en coordonnées galactiques. */
const PANO = 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/60/ESO_-_Milky_Way.jpg/1920px-ESO_-_Milky_Way.jpg';
const [PW, PH] = [1600, 800];
/** Dans les zones sombres, la photo agrandie montre du grain : on y garde seulement la lueur, floue. Les nuages d'étoiles restent nets. */
function lisse(c: HTMLCanvasElement, g: CanvasRenderingContext2D) {
  const net = g.getImageData(0, 0, PW, PH).data;
  const p = document.createElement('canvas'); p.width = PW / 8; p.height = PH / 8;
  const q = p.getContext('2d')!; q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, p.width, p.height);
  g.drawImage(p, 0, 0, PW, PH);
  const flou = g.getImageData(0, 0, PW, PH).data;
  for (let i = 0; i < net.length; i += 4) { const l = (flou[i] + flou[i + 1] + flou[i + 2]) / 765; const k = Math.max(0, Math.min(1, (l - 0.1) * 5)); for (let n = 0; n < 3; n++) net[i + n] = flou[i + n] + (net[i + n] - flou[i + n]) * k; }
  return net;
}
let pano: Promise<Uint8ClampedArray | null> | null = null;
/** Les points du panorama. Sans réseau, le ciel garde ses étoiles et perd seulement la lueur de la Voie lactée. */
export const photo = () => (pano ??= new Promise((ok) => {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return ok(null);
  const im = new Image();
  im.crossOrigin = 'anonymous';
  im.onerror = () => { pano = null; ok(null); };
  im.onload = () => { try { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, PW, PH); ok(lisse(c, g)); } catch { ok(null); } };
  im.src = PANO;
}));
/** Régions du ciel, nommées par ce qu'on y voit : ascension droite et déclinaison du centre, en degrés, puis inclinaison. */
export const REGIONS = { sagittaire: [268, -27, 58], cygne: [308, 40, 40], carene: [161, -58, -12], orion: [84, 2, 0], taureau: [68, 18, 20], croix: [190, -60, 8], cassiopee: [14, 60, -20], scorpion: [252, -32, 64], ophiuchus: [262, -12, 30] } as const;
export type Region = keyof typeof REGIONS;
const fait: Record<string, Promise<string>> = {};

/** `champ` : largeur du ciel montrée, en degrés. `force` : éclat de la Voie lactée. */
export function voute(region: Region | [number, number, number], w: number, h: number, champ = 76, force = 1): Promise<string> {
  const cle = `${region}${w}x${h}-${champ}-${force}`;
  return (fait[cle] ??= Promise.all([etoiles(), photo()]).then(([s, ph]) => new Promise<string>((ok) => {
    const c = peindre(s, ph, Array.isArray(region) ? region : REGIONS[region as Region], w, h, champ, force);
    c.toBlob((b) => ok(b ? URL.createObjectURL(b) : ''), 'image/jpeg', 0.93);
  })));
}
type Table = Awaited<ReturnType<typeof etoiles>>;
export function peindre(s: Table, ph: Uint8ClampedArray | null, [ra, de, tour]: readonly number[], w: number, h: number, champ: number, force: number) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const [a0, d0, q] = [ra * D, de * D, tour * D];
  const f = vec(a0, d0);
  const e0 = [Math.sin(a0), -Math.cos(a0), 0];
  const n0 = [-Math.sin(d0) * Math.cos(a0), -Math.sin(d0) * Math.sin(a0), Math.cos(d0)];
  const E = e0.map((v, i) => v * Math.cos(q) + n0[i] * Math.sin(q));
  const N = n0.map((v, i) => v * Math.cos(q) - e0[i] * Math.sin(q));
  const z = w / 2 / Math.tan((champ * D) / 2);
  // Le fond diffus, pris dans la photo, calculé en petit puis agrandi : il est flou par nature.
  const pas = Math.max(1, Math.round(w / 480));
  const [lw, lh] = [Math.ceil(w / pas), Math.ceil(h / pas)];
  const im = new ImageData(lw, lh);
  const dens = new Float32Array(lw * lh);
  // Les axes de l'image, exprimés une fois pour toutes en coordonnées galactiques.
  const gal = (v: number[]) => [dot(v, X), dot(v, Y), dot(v, Z)];
  const [gf, ge, gn] = [gal(f), gal(E), gal(N)];
  const o3 = [0, 0, 0];
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const [px, py] = [((i + 0.5) * pas - w / 2) / z, (h / 2 - (j + 0.5) * pas) / z];
    const [x, y, k] = [gf[0] + ge[0] * px + gn[0] * py, gf[1] + ge[1] * px + gn[1] * py, gf[2] + ge[2] * px + gn[2] * py];
    const o = j * lw + i;
    if (ph) {
      const u = (0.5 - Math.atan2(y, x) / (2 * Math.PI)) * PW - 0.5;
      const v = Math.min(PH - 1.01, Math.max(0, (0.5 - Math.atan2(k, Math.hypot(x, y)) / Math.PI) * PH - 0.5));
      const [ui, vi] = [Math.floor(u), Math.floor(v)];
      const [fu, fv] = [u - ui, v - vi];
      const [u0, u1] = [((ui % PW) + PW) % PW, (((ui + 1) % PW) + PW) % PW];
      const [p0, p1, p2, p3] = [(vi * PW + u0) * 4, (vi * PW + u1) * 4, ((vi + 1) * PW + u0) * 4, ((vi + 1) * PW + u1) * 4];
      for (let n = 0; n < 3; n++) o3[n] = (ph[p0 + n] * (1 - fu) + ph[p1 + n] * fu) * (1 - fv) + (ph[p2 + n] * (1 - fu) + ph[p3 + n] * fu) * fv;
    }
    const y1 = Math.max(0, (o3[0] + o3[1] + o3[2]) / 765 - 0.055);
    dens[o] = Math.min(1, y1 * 2.6);
    const m = ph ? (y1 / ((o3[0] + o3[1] + o3[2]) / 765 + 0.001)) * force * 1.12 : 0;
    im.data[o * 4] = 3 + o3[0] * m; im.data[o * 4 + 1] = 4 + o3[1] * m; im.data[o * 4 + 2] = 7 + o3[2] * m * 1.05; im.data[o * 4 + 3] = 255;
  }
  const p = document.createElement('canvas'); p.width = lw; p.height = lh; p.getContext('2d')!.putImageData(im, 0, 0);
  g.imageSmoothingQuality = 'high'; g.drawImage(p, 0, 0, lw * pas, lh * pas);
  // La poussière d'étoiles, plus serrée là où la Voie lactée est claire.
  let r = 1234567 + Math.round(ra * 31 + de * 17);
  const alea = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const nb = Math.round((w * h) / 130);
  for (let i = 0; i < nb; i++) {
    const [x, y] = [alea() * w, alea() * h];
    const v = dens[Math.min(lh - 1, (y / pas) | 0) * lw + Math.min(lw - 1, (x / pas) | 0)];
    const m = alea();
    if (alea() > 0.1 + v * 0.95 * force) continue;
    g.globalAlpha = 0.1 + 0.42 * m ** 5 + 0.08 * m;
    g.fillStyle = alea() < 0.7 ? '#cfdcf6' : '#ffdcb4';
    const t = m > 0.93 ? 1.4 : 0.9;
    g.fillRect(x, y, t, t);
  }
  // Les étoiles du catalogue : un cœur net, un halo coloré pour les plus brillantes.
  g.globalCompositeOperation = 'lighter';
  const ech = Math.max(0.8, w / 1100);
  for (let i = 0; i < s.n; i++) {
    const d = vec(s.ra[i], s.de[i]);
    const k = dot(d, f);
    if (k < 0.2) continue;
    const [x, y] = [w / 2 + (dot(d, E) / k) * z, h / 2 - (dot(d, N) / k) * z];
    if (x < -30 || y < -30 || x > w + 30 || y > h + 30) continue;
    const [cr, cg, cb] = teinte(s.bv[i]).map((v) => v | 0);
    const m = s.m[i];
    const flux = 10 ** (-0.4 * (m - 3.2));
    const coeur = ech * Math.min(1.9, 0.55 + 0.36 * flux ** 0.42);
    if (m < 3.6) {
      const R = ech * Math.min(30, 4.5 + 5 * flux ** 0.45);
      const l = g.createRadialGradient(x, y, 0, x, y, R);
      const a = Math.min(0.62, 0.2 + 0.13 * flux ** 0.4);
      l.addColorStop(0, `rgb(${cr} ${cg} ${cb} / ${a})`); l.addColorStop(0.18, `rgb(${cr} ${cg} ${cb} / ${a * 0.34})`); l.addColorStop(0.5, `rgb(${cr} ${cg} ${cb} / ${a * 0.07})`); l.addColorStop(1, `rgb(${cr} ${cg} ${cb} / 0)`);
      g.globalAlpha = 1; g.fillStyle = l; g.fillRect(x - R, y - R, 2 * R, 2 * R);
    }
    g.globalAlpha = Math.min(1, 0.2 + 0.75 * flux ** 0.5);
    g.fillStyle = `rgb(${(cr + 255) >> 1} ${(cg + 255) >> 1} ${(cb + 255) >> 1})`;
    g.beginPath(); g.arc(x, y, coeur, 0, 7); g.fill();
  }
  return c;
}
/** L'adresse de l'image, vide tant qu'elle n'est pas prête. */
export function useVoute(region: Region, w: number, h: number, champ?: number, force?: number) {
  const [url, setUrl] = useState('');
  useEffect(() => { let off = false; void voute(region, w, h, champ, force).then((u) => !off && setUrl(u)).catch(() => undefined); return () => { off = true; }; }, [region, w, h, champ, force]);
  return url;
}
