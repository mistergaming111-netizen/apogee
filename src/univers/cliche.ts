import * as T from 'three';
import { Terrain } from './terrain';
import { RELIEFS } from './terrains';
import { MONDES } from '../lib/paysage';

const DEG = Math.PI / 180;
/** Sans atmosphère, le ciel est noir : on le rend transparent, du haut de l'image jusqu'au relief, pour y glisser les vraies étoiles. */
function detoure(src: HTMLCanvasElement, seuil: number) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d')!; g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, c.width, c.height); const d = im.data;
  // Une étoile ne fait que quelques points ; le relief, lui, reste clair sur toute une hauteur.
  const v = (x: number, y: number) => { const o = (y * c.width + x) * 4; return d[o] + d[o + 1] + d[o + 2]; };
  for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height - 30; y++) { const n = v(x, y); if (n > seuil + 40 && v(x, y + 9) > seuil + 40 && v(x, y + 18) > seuil + 20 && v(x, y + 28) > seuil + 20) break; d[(y * c.width + x) * 4 + 3] = Math.min(255, Math.max(0, n - seuil - 34) * 2); }
  g.putImageData(im, 0, 0); return c.toDataURL('image/webp', 0.92);
}
/** Photographie le sol d'un monde en 3D, une fois pour toutes. `horizon` : hauteur de l'horizon dans l'image, de 0 en haut à 1 en bas. */
export function cliche(id: string, w: number, h: number, horizon: number): string {
  const cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`; document.body.append(cv);
  try {
    const [az, el] = [62 * DEG, 27 * DEG]; const dir = new T.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const t = new Terrain(cv, { ...RELIEFS[id], lac: undefined }, { dir, large: 0.0046, teinte: [255, 250, 242] }, true, false, false);
    t.ratio = 1.6; t.fov = 74; t.haut = 9; t.taille(); t.dessine(); t.bas = 0;
    // L'angle qui place l'horizon à la hauteur voulue.
    t.pitch = Math.atan(((horizon - 0.5) * h) / t.grain); t.dessine(); const url = MONDES[id] && MONDES[id].low[2] < 20 ? detoure(cv, MONDES[id].low.reduce((a, b) => a + b, 0) + 16) : cv.toDataURL('image/jpeg', 0.9); t.dispose(); return url;
  } finally { cv.remove(); }
}
