import { Vector3 } from 'three';
import { num } from '../lib/unites';
import { altitude, type Terrain } from './terrain';

/** Le repère de l'engin garé, quand on est loin de lui à pied : posé au-dessus de lui à l'image, ou collé au bord de l'écran du côté où il se trouve. La vue l'appelle après chaque dessin ; React n'est pas réveillé. */
const LOIN = 14; const v = new Vector3();
export function balise(n: HTMLElement | null, e: Terrain, but: { x: number; z: number } | null, de: { x: number; z: number }) {
  if (!n) return; const d = but ? Math.hypot(but.x - de.x, but.z - de.z) : 0; if (!but || d < LOIN) { n.style.visibility = 'hidden'; return; }
  const W = n.parentElement!.clientWidth; const H = n.parentElement!.clientHeight; const [bord, haut, bas] = [W < 640 ? 44 : 60, W < 640 ? 190 : 110, W < 640 ? 230 : 150];
  v.set(but.x - e.x, altitude(e.m, but.x, but.z) + 2.6 - e.sol - e.haut, but.z - e.z).normalize(); const p = e.ecran(v); const a = Math.atan2(-v.x, -v.z) - e.yaw; const cote = Math.sin(a) > 0 ? -1 : 1; const hors = !p || p[0] < bord || p[0] > W - bord;
  const x = hors ? (cote < 0 || (p && p[0] < bord) ? bord : W - bord) : p[0]; const y = Math.max(haut, Math.min(H - bas, hors ? H * 0.45 : p[1])); n.style.visibility = 'visible'; n.style.transform = `translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  const sens = hors ? (x < W / 2 ? 'gauche' : 'droite') : 'bas'; if (n.dataset.sens !== sens) n.dataset.sens = sens; const t = `${num(Math.round(d))} m`; const s = n.querySelector('b')!; if (s.textContent !== t) s.textContent = t;
}
/** L'étiquette d'un lieu, posée juste au-dessus de lui. Si le bord de l'image ou un bouton la repousse, sa flèche s'efface : elle ne désigne jamais le vide. */
export function epingle(n: HTMLElement, e: Terrain, x: number, y: number, z: number, mini: (x: number) => number) {
  const p = e.ecran(v.set(x - e.x, y - e.sol - e.haut, z - e.z).normalize()); if (!p || p[0] < 40 || p[0] > e.cv.clientWidth - 40) { n.style.visibility = 'hidden'; return; }
  const bas = Math.max(mini(p[0]), p[1]); n.style.visibility = 'visible'; n.style.transform = `translate(-50%,-100%) translate(${p[0].toFixed(1)}px,${bas.toFixed(1)}px)`; const sens = bas - p[1] > 6 ? 'loin' : 'bas'; if (n.dataset.sens !== sens) n.dataset.sens = sens;
}
