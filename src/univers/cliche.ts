import * as T from 'three';
import { Terrain } from './terrain';
import { RELIEFS } from './terrains';

const DEG = Math.PI / 180;
/** Photographie le sol d'un monde en 3D, une fois pour toutes. `horizon` : hauteur de l'horizon dans l'image, de 0 en haut à 1 en bas. */
export function cliche(id: string, w: number, h: number, horizon: number): string {
  const cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:-9999px;top:0;width:${w}px;height:${h}px`; document.body.append(cv);
  try {
    const [az, el] = [62 * DEG, 27 * DEG]; const dir = new T.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    const t = new Terrain(cv, { ...RELIEFS[id], lac: undefined }, { dir, large: 0.0046, teinte: [255, 250, 242] }, true, false);
    t.ratio = 1.6; t.fov = 74; t.haut = 9; t.taille(); t.dessine(); t.bas = 0;
    // L'angle qui place l'horizon à la hauteur voulue.
    t.pitch = Math.atan(((horizon - 0.5) * h) / t.grain); t.dessine(); const url = cv.toDataURL('image/jpeg', 0.9); t.dispose(); return url;
  } finally { cv.remove(); }
}
