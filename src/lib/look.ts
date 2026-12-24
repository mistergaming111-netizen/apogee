import { L } from './i18n';
import { read, spend, unlock, write } from './storage';

/** Boutique : affiches (couleurs du site), peintures, flammes et écussons de la fusée. */
export type Kind = 'theme' | 'paint' | 'flame' | 'patch';
export interface Ware { id: string; kind: Kind; name: string; price: number; colors: string[]; season?: boolean; dark?: boolean }
const th = (id: string, name: string, price: number, colors: string[], season?: boolean): Ware => ({ id: `theme:${id}`, kind: 'theme', name, price, colors, season });
const pa = (id: string, name: string, price: number, colors: string[], season?: boolean): Ware => ({ id: `paint:${id}`, kind: 'paint', name, price, colors, season });
const fl = (id: string, name: string, price: number, colors: string[]): Ware => ({ id: `flame:${id}`, kind: 'flame', name, price, colors });
const pt = (id: string, name: string, price: number, colors: string[]): Ware => ({ id: `patch:${id}`, kind: 'patch', name, price, colors });
/** Une affiche : fond, soleil, bleu canard, rose, nuit. */
export const WARES: Ware[] = [
  th('depart', L('Départ', 'Departure'), 0, ['#c93d1b', '#f5b731', '#0f6e73', '#d9466f', '#2b1237']),
  th('lagune', L('Lagune', 'Lagoon'), 250, ['#0b6b70', '#f7c948', '#c93d1b', '#e0607e', '#07303a']),
  th('minuit', L('Vol de minuit', 'Midnight flight'), 300, ['#33205c', '#f6a531', '#13807f', '#e2557a', '#170b30']),
  th('safari', L('Désert de Mars', 'Martian desert'), 350, ['#9c4a1c', '#f2b340', '#2d6a4f', '#c8553d', '#33170c']),
  th('riviera', 'Riviera', 400, ['#1f5fa8', '#ffc73a', '#d8432f', '#ef7f8e', '#0c1f4a']),
  th('verger', L('Verger spatial', 'Space orchard'), 450, ['#4f6d1a', '#f4c02c', '#a63d2b', '#d96a4a', '#1d2a0c']),
  th('fuchsia', L('Nébuleuse rose', 'Pink nebula'), 500, ['#a82a5e', '#ffbd3b', '#19737a', '#e8743c', '#350c2e']),
  th('noir', L('Trou noir', 'Black hole'), 800, ['#241b2f', '#ff9d2e', '#0f6e73', '#d9466f', '#0d0814']),
  th('winter', L('Nuit polaire', 'Polar night'), 0, ['#1c4a6e', '#ffd166', '#b23a48', '#7fb7be', '#0a2036'], true),
  th('perseid', L('Nuit d’août', 'August night'), 0, ['#3d2c78', '#ffcf56', '#1b7f79', '#ff8a5c', '#160c3a'], true),
  th('spring', L('Équinoxe', 'Equinox'), 0, ['#2e7358', '#ffd25a', '#b5446e', '#f08a5d', '#0f2f24'], true),
  th('dead', L('Lune de sang', 'Blood moon'), 0, ['#7a1420', '#ff9e2c', '#3c2a5e', '#c8443a', '#22060f'], true),
  pa('creme', L('Crème et rouge', 'Cream and red'), 0, ['#fff1d0', '#d8432f']),
  pa('damier', L('Damier noir', 'Black chequers'), 120, ['#f7f4ec', '#22182b']),
  pa('menthe', L('Menthe', 'Mint'), 150, ['#bfe8d6', '#0f6e73']),
  pa('moutarde', L('Moutarde', 'Mustard'), 150, ['#f5b731', '#6b2b1a']),
  pa('corail', L('Corail', 'Coral'), 180, ['#ff9a7b', '#7a2458']),
  pa('ciel', L('Bleu de vol', 'Flight blue'), 180, ['#cfe3f5', '#1f5fa8']),
  pa('prune', L('Prune', 'Plum'), 220, ['#5a2b6b', '#f5b731']),
  pa('cuivre', L('Cuivre poli', 'Polished copper'), 350, ['#c9764a', '#3b1c12']),
  pa('or', L('Feuille d’or', 'Gold leaf'), 900, ['#ffd45e', '#a86b0c']),
  pa('winter', L('Givre', 'Frost'), 0, ['#eef8ff', '#2f7fa8'], true),
  pa('perseid', L('Météore', 'Meteor'), 0, ['#3b2a70', '#ffcf56'], true),
  pa('spring', L('Bourgeon', 'Bud'), 0, ['#dff2c2', '#b5446e'], true),
  pa('dead', L('Citrouille', 'Pumpkin'), 0, ['#ff8a1f', '#22060f'], true),
  fl('kerosene', L('Kérosène', 'Kerosene'), 0, ['#ffd45e', '#f0702a']),
  fl('hydrogene', L('Hydrogène', 'Hydrogen'), 140, ['#e6f6ff', '#5aa9e6']),
  fl('methane', L('Méthane', 'Methane'), 180, ['#d9c8ff', '#6d5bd0']),
  fl('cuivre', L('Sels de cuivre', 'Copper salts'), 220, ['#d6ffd9', '#23a36b']),
  fl('strontium', L('Strontium', 'Strontium'), 260, ['#ffd0d8', '#e0244f']),
  fl('arc', L('Arc-en-ciel', 'Rainbow'), 700, ['#ffd45e', '#e0244f', '#5aa9e6']),
  pt('atome', L('Atome', 'Atom'), 0, ['#0f6e73', '#f5b731']),
  pt('chat', L('Félicette', 'Félicette'), 120, ['#d9466f', '#fff1d0']),
  pt('chien', L('Laïka', 'Laika'), 120, ['#1f5fa8', '#fff1d0']),
  pt('lune', L('Lune', 'Moon'), 100, ['#2b1237', '#f5e6b8']),
  pt('saturne', L('Saturne', 'Saturn'), 140, ['#7a2458', '#f5b731']),
  pt('tardigrade', L('Tardigrade', 'Tardigrade'), 260, ['#4f6d1a', '#f2d9a8']),
  pt('comete', L('Comète', 'Comet'), 180, ['#33205c', '#8fe0e0']),
  pt('gouffre', 'TON 618', 500, ['#0d0814', '#ff9d2e']),
];
export const WARE = Object.fromEntries(WARES.map((w) => [w.id, w]));
export const KINDS: { id: Kind; name: string; text: string }[] = [
  { id: 'theme', name: L('Affiches', 'Posters'), text: L('Change les couleurs de tout le site.', 'Changes the colours of the whole site.') },
  { id: 'paint', name: L('Peintures', 'Paint jobs'), text: L('Pour repeindre ta fusée.', 'Repaint your rocket.') },
  { id: 'flame', name: L('Flammes', 'Flames'), text: L('Chaque carburant brûle d’une autre couleur.', 'Every fuel burns a different colour.') },
  { id: 'patch', name: L('Écussons', 'Patches'), text: L('Collé sur le flanc de la fusée.', 'Stuck on the side of the rocket.') },
];
const FREE = ['theme:depart', 'paint:creme', 'flame:kerosene', 'patch:atome'];
export const owned = (): string[] => [...FREE, ...read<string[]>('owned', [])];
export const worn = (k: Kind): Ware => WARE[read<Record<string, string>>('worn', {})[k] ?? FREE.find((x) => x.startsWith(k))!] ?? WARE[FREE.find((x) => x.startsWith(k))!];
export function grantWare(id: string) {
  if (!owned().includes(id)) write('owned', [...read<string[]>('owned', []), id]);
}
export function buy(id: string): boolean {
  if (owned().includes(id) || !spend(WARE[id].price)) return false;
  grantWare(id);
  unlock('shop1');
  return true;
}
export function wear(id: string) {
  write('worn', { ...read<Record<string, string>>('worn', {}), [WARE[id].kind]: id });
  applyLook();
}
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
export function applyLook() {
  const [fond, soleil, canard, rose, nuit] = worn('theme').colors.map(rgb);
  const white = [255, 246, 226];
  const s = document.documentElement.style;
  const set = (k: string, v: number[]) => s.setProperty(`--${k}`, v.join(' '));
  set('fond', fond); set('soleil', soleil); set('canard', canard); set('rose', rose); set('nuit', nuit);
  set('nuit-2', mix(nuit, white, 0.12));
  set('papier', white);
  set('papier-2', mix(white, soleil, 0.26));
  set('encre', nuit);
  set('encre-2', mix(nuit, white, 0.24));
  set('encre-3', mix(white, nuit, 0.24));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', worn('theme').colors[0]);
}
