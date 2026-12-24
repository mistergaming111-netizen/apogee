import { photoUrl } from '../lib/photos';
import { BODIES, fall, len, orbit, period, state, type BodyId, type Trip, type V3 } from '../lib/orbites';
import { ASTRE } from '../lib/astres';

/** Petites images rondes des planètes, partagées par toutes les cartes. */
const pics = new Map<string, HTMLImageElement>();
export function pic(id: string, src = photoUrl(id, 250)) {
  let i = pics.get(id + src);
  if (!i) { i = new Image(); i.src = src; pics.set(id + src, i); }
  return i.complete && i.naturalWidth ? i : null;
}
const COLOR: Record<BodyId, string> = { mercure: '#b9a48e', venus: '#e9d8ae', terre: '#6fa8ff', mars: '#e5764a', jupiter: '#dcb48c', saturne: '#e6cf98', uranus: '#a9e0e6', neptune: '#6d93f0', pluton: '#d8c3a8', bennu: '#9a9a96', ceres: '#a8a49c' };
const rings = new Map<string, V3[]>();
const ring = (id: BodyId, d: number) => { const k = `${id}${Math.round(d / 20_000)}`; if (!rings.has(k)) rings.set(k, orbit(id, d)); return rings.get(k)!; };
export const free = (t: Trip, days: number) => fall(state('terre', t.d).r, t.v1, days);
export interface Vue { W: number; H: number; day: number; to: BodyId; trip?: Trip | null; /** Avancée du voyage, de 0 à 1. */ k?: number }
/** Le Système solaire vu du dessus, à l'échelle, aux vraies positions du jour. */
export function carte(g: CanvasRenderingContext2D, { W, H, day, to, trip, k }: Vue) {
  g.fillStyle = '#04060a'; g.fillRect(0, 0, W, H);
  const far = Math.max(...ring(to, day).map(len), 1.05);
  const z = (Math.min(W, H) * 0.46) / far;
  const P = (r: V3): [number, number] => [W / 2 + r[0] * z, H / 2 - r[1] * z];
  const small = Math.min(1.4, Math.max(1, Math.min(W, H) / 420));
  const list = BODIES.filter((b) => b === to || b === 'terre' || (!['bennu', 'ceres', 'pluton'].includes(b) && len(state(b, day).r) < far * 1.15 && len(state(b, day).r) > far * 0.055));
  for (const b of list) {
    const main = b === to || b === 'terre';
    g.strokeStyle = COLOR[b]; g.globalAlpha = main ? 0.6 : 0.2; g.lineWidth = main ? 1.3 : 1;
    g.beginPath(); ring(b, day).forEach((r, i) => { const [x, y] = P(r); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
  }
  g.globalAlpha = 1;
  const sun = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, 24 * small); sun.addColorStop(0, '#fff'); sun.addColorStop(0.22, '#ffe2a6'); sun.addColorStop(0.4, 'rgb(255 180 80 / .4)'); sun.addColorStop(1, 'rgb(255 180 80 / 0)');
  g.fillStyle = sun; g.beginPath(); g.arc(W / 2, H / 2, 24 * small, 0, 7); g.fill();
  if (trip) {
    const n = 90;
    const pts = Array.from({ length: n + 1 }, (_, i) => P(free(trip, (trip.t * i) / n)));
    const cut = Math.round((k ?? 0) * n);
    const run = (a: number, b: number, c: string, w: number, dash: number[]) => { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); for (let i = a; i <= b; i++) { if (i === a) g.moveTo(...pts[i]); else g.lineTo(...pts[i]); } g.stroke(); g.setLineDash([]); };
    run(cut, n, '#ffffffaa', 1.4, [3, 6]);
    if (cut) run(0, cut, '#ffb454', 2.4, []);
    if (k === undefined) {
      // Où sera la planète visée à l'arrivée.
      const [x, y] = P(state(to, trip.d + trip.t).r);
      g.strokeStyle = COLOR[to]; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); g.arc(x, y, 11 * small, 0, 7); g.stroke(); g.setLineDash([]);
    } else { const [x, y] = P(free(trip, trip.t * k)); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); g.strokeStyle = '#ffb454'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); }
  }
  g.font = `600 ${13 * small}px Archivo, sans-serif`; g.textAlign = 'center';
  for (const b of list) {
    const [x, y] = P(state(b, day).r);
    const r = (b === to || b === 'terre' ? 9 : 5) * small;
    const im = pic(b);
    if (im) { const s = Math.min(im.naturalWidth, im.naturalHeight) * (b === 'saturne' ? 1 : 0.88); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#000'; g.fill(); g.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, x - r, y - r, r * 2, r * 2); g.restore(); } else { g.fillStyle = COLOR[b]; g.beginPath(); g.arc(x, y, r * 0.8, 0, 7); g.fill(); }
    if (b === to || b === 'terre' || W > 520) { g.fillStyle = b === to || b === 'terre' ? '#e9eef5' : '#8b98ab'; g.fillText(ASTRE[b].name, x, y + r + 14 * small); }
  }
}
export { period };
/** Ajuste la taille réelle d'un canevas à l'écran et rend son contexte. */
export function fit(c: HTMLCanvasElement) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [W, H] = [c.clientWidth, c.clientHeight];
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const g = c.getContext('2d')!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { g, W, H };
}
