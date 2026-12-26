import { getLang } from '../lib/i18n';

/** Les noms posés sur la 3D : leur vraie largeur, une place libre près de l'objet, et un fondu quand ils changent. */
export type Boite = [number, number, number, number];
/** Noms d'astres visibles en même temps, au plus. */
export let MAX_NOMS = 22;
/** Épingles de sites au sol visibles en même temps, au plus, sans compter le site choisi. Elles ont leur propre quota : une foule de noms d'astres ne les efface plus. */
export let MAX_PINS = 8;
/** La même limite sur un écran étroit. */
export let MAX_PINS_ETROIT = 6;
/** Combien de noms montrer : selon la distance, tous, ou aucun. */
export type Filtre = 'auto' | 'tous' | 'aucun';
/** Règle les quotas. Les noms sont triés du plus important au moins important : en baisser le nombre garde donc l'essentiel. `recul` : distance à l'astre, en rayons. */
export function filtre(f: Filtre, recul: number) {
  const k = f === 'tous' ? 3 : f === 'aucun' ? 0 : recul > 5 ? 1 : recul > 2.6 ? 2 : 3;
  MAX_NOMS = f === 'tous' ? 22 : f === 'aucun' ? 0 : 11; MAX_PINS = [0, 2, 4, 8][k]; MAX_PINS_ETROIT = [0, 1, 3, 6][k];
}
/** Un nom qui vient de s'effacer attend ce délai, en ms, avant de revenir : sinon il clignote pendant un zoom. Plus long que le fondu de index.css (200 ms). */
export const REPOS = 600;

/** Taille mesurée de chaque libellé. Une police qui arrive en retard change les largeurs : on remesure alors tout. */
const tailles = new Map<string, [number, number]>();
if (typeof document !== 'undefined') document.fonts?.addEventListener?.('loadingdone', () => tailles.clear());
export function taille(el: HTMLElement | null | undefined): [number, number] {
  if (!el) return [0, 0];
  const cle = `${getLang()}|${el.dataset.site ? 'site' : 'lieu'}|${el.textContent}`; const vu = tailles.get(cle); if (vu) return vu;
  const b = el.getBoundingClientRect(); const t: [number, number] = [Math.ceil(b.width), Math.ceil(b.height)];
  if (t[0]) tailles.set(cle, t); return t;
}

export const touche = (a: Boite, b: Boite, marge = 0) => a[0] - marge < b[2] && a[2] + marge > b[0] && a[1] - marge < b[3] && a[3] + marge > b[1];

/** Une place possible : coin haut gauche du nom et, s'il est décalé, le point de l'objet que le trait rejoint. */
export interface Place { x: number; y: number; ancre?: [number, number] }
/** Dessous d'abord, puis dessus, puis les quatre coins avec un petit trait. `r` : rayon de l'objet à l'écran. */
export function places(x: number, y: number, r: number, w: number, h: number): Place[] {
  const coin = (sx: number, sy: number): Place => { const e = r * 0.71 + 15; const a = r * 0.71 + 3; return { x: sx > 0 ? x + e : x - e - w, y: y + sy * e - h / 2, ancre: [x + sx * a, y + sy * a] }; };
  return [{ x: x - w / 2, y: y + r + 6 }, { x: x - w / 2, y: y - r - 6 - h }, coin(1, -1), coin(-1, -1), coin(1, 1), coin(-1, 1)];
}

/** Déplace un nom, et tend son trait de rappel jusqu'à l'objet. */
export function pose(el: HTMLElement | null | undefined, p: Place, w: number, h: number) {
  if (!el) return;
  el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
  if (!p.ancre) { if (el.dataset.trait) delete el.dataset.trait; return; }
  const gauche = p.ancre[0] < p.x; const dx = p.ancre[0] - (gauche ? p.x : p.x + w); const dy = p.ancre[1] - (p.y + h / 2);
  el.style.setProperty('--tx', gauche ? '0px' : `${w}px`); el.style.setProperty('--tl', `${Math.hypot(dx, dy).toFixed(1)}px`); el.style.setProperty('--ta', `${Math.atan2(dy, dx).toFixed(3)}rad`);
  el.dataset.trait = '1';
}
export const montre = (el: HTMLElement | null | undefined) => { if (el && !el.dataset.vu) el.dataset.vu = '1'; };
export const efface = (el: HTMLElement | null | undefined) => { if (el) delete el.dataset.vu; };
