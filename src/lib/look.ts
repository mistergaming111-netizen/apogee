import { L } from './i18n';
import { read, spend, unlock, write } from './storage';

/** Boutique : lumières (couleurs du site), peintures, flammes et écussons de la fusée. */
export type Kind = 'theme' | 'paint' | 'flame' | 'patch';
export interface Ware { id: string; kind: Kind; name: string; price: number; colors: string[]; season?: boolean; dark?: boolean }
const th = (id: string, name: string, price: number, colors: string[], season?: boolean): Ware => ({ id: `theme:${id}`, kind: 'theme', name, price, colors, season });
const pa = (id: string, name: string, price: number, colors: string[], season?: boolean): Ware => ({ id: `paint:${id}`, kind: 'paint', name, price, colors, season });
const fl = (id: string, name: string, price: number, colors: string[]): Ware => ({ id: `flame:${id}`, kind: 'flame', name, price, colors });
const pt = (id: string, name: string, price: number, colors: string[]): Ware => ({ id: `patch:${id}`, kind: 'patch', name, price, colors });
/** Une lumière : fond, couleur d'action, couleur seconde, alerte, tableau de bord. */
export const WARES: Ware[] = [
  th('depart', L('Sodium', 'Sodium'), 0, ['#0a0e15', '#ffb454', '#5fd0c5', '#ff6b61', '#0a0e15']),
  th('lagune', L('Oxygène', 'Oxygen'), 250, ['#07110f', '#6fe3c4', '#7fb8ff', '#ff8a7a', '#07110f']),
  th('minuit', L('Hélium', 'Helium'), 300, ['#0d0b18', '#c3a5ff', '#ffd27a', '#ff7f9f', '#0d0b18']),
  th('safari', L('Poussière de Mars', 'Martian dust'), 350, ['#140b07', '#ff9259', '#8fc9d6', '#ffcf8a', '#140b07']),
  th('riviera', L('Méthane de Neptune', 'Neptune methane'), 400, ['#060d1a', '#7db7ff', '#ffcf7a', '#ff8094', '#060d1a']),
  th('verger', L('Aurore', 'Aurora'), 450, ['#07120a', '#8ff08a', '#c99bff', '#ff8f6b', '#07120a']),
  th('fuchsia', L('Hydrogène alpha', 'Hydrogen alpha'), 500, ['#140709', '#ff7f8d', '#7fd6e6', '#ffd08a', '#140709']),
  th('noir', L('Lumière blanche', 'White light'), 800, ['#0b0b0c', '#f2efe8', '#ffb454', '#ff6b61', '#0b0b0c']),
  th('winter', L('Nuit polaire', 'Polar night'), 0, ['#07101a', '#a9e4ff', '#ffd166', '#ff8f9a', '#07101a'], true),
  th('perseid', L('Nuit d’août', 'August night'), 0, ['#0b0a1a', '#ffe08a', '#8fa8ff', '#ff8a5c', '#0b0a1a'], true),
  th('spring', L('Équinoxe', 'Equinox'), 0, ['#0a120d', '#d8f08a', '#ff9ec4', '#8fd6ff', '#0a120d'], true),
  th('dead', L('Lune de sang', 'Blood moon'), 0, ['#120606', '#ff6a4a', '#ffc27a', '#b98cff', '#120606'], true),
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
  { id: 'theme', name: L('Lumières', 'Lights'), text: L('Change les couleurs de tout le site.', 'Changes the colours of the whole site.') },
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
  const [, soleil, canard, rose, nuit] = worn('theme').colors.map(rgb);
  const white = [233, 238, 245];
  const s = document.documentElement.style;
  const set = (k: string, v: number[]) => s.setProperty(`--${k}`, v.join(' '));
  set('soleil', soleil); set('canard', canard); set('rose', rose); set('nuit', nuit);
  set('nuit-2', mix(nuit, white, 0.1));
  set('tole', mix(nuit, white, 0.035));
  set('tole-2', mix(nuit, white, 0.08));
  set('encre-3', mix(nuit, white, 0.17));
  set('encre-2', mix(nuit, white, 0.66));
}
