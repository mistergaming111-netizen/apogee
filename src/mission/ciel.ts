import { voute, type Region } from '../lib/voute';

const vues: Partial<Record<Region, HTMLImageElement>> = {};
/** Le vrai ciel d'une région, étendu à tout le cadre. En attendant l'image, quelques étoiles discrètes. */
export function ciel(g: CanvasRenderingContext2D, W: number, H: number, region: Region, force = 1) {
  const v = (vues[region] ??= (() => { const i = new Image(); voute(region, 1600, 1000, 80, 1).then((u) => { i.src = u; }).catch(() => undefined); return i; })());
  g.globalAlpha = force;
  if (v.naturalWidth) { const w = Math.max(W, H * 1.6); g.drawImage(v, (W - w) / 2, (H - w / 1.6) / 2, w, w / 1.6); } else {
    g.fillStyle = '#fff';
    for (let i = 0; i < 110; i++) { g.globalAlpha = force * (0.12 + ((i * 37) % 60) / 110); g.fillRect((Math.abs(Math.sin(i * 91.7)) * 997) % W, (Math.abs(Math.sin(i * 47.3)) * 787) % H, 1.1, 1.1); }
  }
  g.globalAlpha = 1;
}
