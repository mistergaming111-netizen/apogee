import data from '../data/ciel.json';
import raw from '../data/ciel.txt?raw';
import { parse } from './astres';
import { L } from './i18n';

export interface Con {
  id: string;
  name: string;
  both: [string, string];
  /** Étoiles : ascension droite, déclinaison, éclat, nom. */
  v: [number, number, number, string][];
  /** Traits entre deux étoiles. */
  e: [number, number][];
  c: [number, number];
  legend: string;
}
const TALE = Object.fromEntries(parse(raw).map((c) => [c[0], L(c[1], c[2])]));
export const CONS: Con[] = Object.entries(data.con as unknown as Record<string, { v: Con['v']; e: Con['e']; c: [number, number]; fr: string; en: string }>)
  .map(([id, x]) => ({ id, name: L(x.fr, x.en), both: [x.fr, x.en] as [string, string], v: x.v, e: x.e, c: x.c, legend: TALE[id] }));
export const CON = Object.fromEntries(CONS.map((c) => [c.id, c]));
/** Étoiles visibles à l'œil nu : ascension droite, déclinaison, éclat, couleur. */
export const SKY = data.sky as [number, number, number, number][];

const R = Math.PI / 180;
/** Projection stéréographique autour d'un centre. L'est est à gauche, comme quand on lève la tête. */
export function look(ra: number, dec: number, ra0: number, dec0: number): [number, number, number] {
  const [a, d, d0] = [(ra - ra0) * R, dec * R, dec0 * R];
  const c = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a);
  const k = 2 / (1 + Math.max(-0.999, c));
  return [-k * Math.cos(d) * Math.sin(a), -k * (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a)), c];
}
/** Centre réel d'une figure, calculé sur la sphère. */
export function middle(c: Con): [number, number] {
  const p = c.v.reduce((s, [ra, dec]) => [s[0] + Math.cos(dec * R) * Math.cos(ra * R), s[1] + Math.cos(dec * R) * Math.sin(ra * R), s[2] + Math.sin(dec * R)], [0, 0, 0]);
  return [Math.atan2(p[1], p[0]) / R, Math.atan2(p[2], Math.hypot(p[0], p[1])) / R];
}
/** Figure ramenée dans un carré de côté `size`, avec les étoiles de fond proches. */
export function figure(c: Con, size: number, pad: number) {
  const [ra, dec] = middle(c);
  const pts = c.v.map(([a, d]) => look(a, d, ra, dec));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = (size - pad * 2) / Math.max(x1 - x0, y1 - y0, 0.02);
  const put = (p: number[]): [number, number] => [size / 2 + (p[0] - (x0 + x1) / 2) * k, size / 2 + (p[1] - (y0 + y1) / 2) * k];
  const stars = pts.map(put);
  const back = SKY.map((s) => ({ p: look(s[0], s[1], ra, dec), m: s[2] })).filter((s) => s.p[2] > 0.2).map((s) => ({ p: put(s.p), m: s.m })).filter(({ p }) => p[0] > 0 && p[0] < size && p[1] > 0 && p[1] < size && stars.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > size * 0.02));
  return { stars, back };
}
