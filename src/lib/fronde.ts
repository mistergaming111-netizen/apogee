/** Coup de fronde : une sonde, des planètes qui attirent, un anneau à traverser. Terrain de 900 × 560. */
export interface World { x: number; y: number; r: number; m: number; id: string }
export interface Shot { from: [number, number]; to: [number, number]; worlds: World[] }
export const W = 900;
export const H = 560;
export const RING = 42;
/** Force maximale d'un tir, en pixels par seconde. */
export const PULL = 430;
export const SHOTS: Shot[] = [
  { from: [100, 420], to: [790, 180], worlds: [{ x: 470, y: 210, r: 52, m: 5.2e6, id: 'mars' }] },
  { from: [90, 280], to: [810, 280], worlds: [{ x: 450, y: 280, r: 74, m: 8e6, id: 'jupiter' }] },
  { from: [90, 470], to: [450, 90], worlds: [{ x: 300, y: 270, r: 46, m: 5e6, id: 'venus' }, { x: 640, y: 330, r: 58, m: 6.5e6, id: 'neptune' }] },
  { from: [450, 500], to: [450, 70], worlds: [{ x: 450, y: 290, r: 82, m: 9e6, id: 'saturne' }, { x: 180, y: 180, r: 34, m: 3e6, id: 'mercure' }] },
  { from: [90, 100], to: [800, 460], worlds: [{ x: 330, y: 330, r: 58, m: 7e6, id: 'uranus' }, { x: 610, y: 170, r: 58, m: 7e6, id: 'terre' }, { x: 640, y: 420, r: 30, m: 2.4e6, id: 'lune' }] },
];
export interface Probe { x: number; y: number; vx: number; vy: number; t: number }
export const STEP = 1 / 240;
export type End = 'fly' | 'hit' | 'crash' | 'lost';
/** Avance la sonde d'un pas. Même calcul pour le jeu, l'aperçu et la vérification des niveaux. */
export function advance(p: Probe, s: Shot): End {
  let [ax, ay] = [0, 0];
  for (const w of s.worlds) {
    const [dx, dy] = [w.x - p.x, w.y - p.y];
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2);
    if (d < w.r + 6) return 'crash';
    ax += (w.m * dx) / (d2 * d);
    ay += (w.m * dy) / (d2 * d);
  }
  p.vx += ax * STEP; p.vy += ay * STEP; p.x += p.vx * STEP; p.y += p.vy * STEP; p.t += STEP;
  if (Math.hypot(p.x - s.to[0], p.y - s.to[1]) < RING) return 'hit';
  if (p.t > 14 || p.x < -260 || p.x > W + 260 || p.y < -260 || p.y > H + 260) return 'lost';
  return 'fly';
}
