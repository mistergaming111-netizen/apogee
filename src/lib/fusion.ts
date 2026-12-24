import { L } from './i18n';

/** Les vraies étapes de la vie d'une grosse étoile, de l'hydrogène à l'or. */
export const ATOMS: { s: string; name: string; bg: string; ink: string; why: string }[] = [
  { s: 'H', name: L('Hydrogène', 'Hydrogen'), bg: '#cfe9ee', ink: '#2b1237', why: L('Né dans les premières minutes de l’Univers. L’hydrogène de ton corps a 13,8 milliards d’années.', 'Born in the Universe’s first minutes. The hydrogen in your body is 13.8 billion years old.') },
  { s: 'He', name: L('Hélium', 'Helium'), bg: '#8fd6e0', ink: '#2b1237', why: L('Découvert dans le Soleil en 1868, avant qu’on le trouve sur Terre. D’où son nom, « hélios ».', 'Found in the Sun in 1868 before anyone found it on Earth. Hence its name, from “helios”.') },
  { s: 'C', name: L('Carbone', 'Carbon'), bg: '#1c8f8a', ink: '#fff6e2', why: L('Tout le carbone de ton corps est sorti d’une étoile qui n’existe plus.', 'Every bit of carbon in your body came out of a star that no longer exists.') },
  { s: 'O', name: L('Oxygène', 'Oxygen'), bg: '#1f5fa8', ink: '#fff6e2', why: L('Le Soleil n’ira pas plus loin : il est trop léger pour fabriquer la suite.', 'The Sun will stop here: it is too light to make what comes next.') },
  { s: 'Ne', name: L('Néon', 'Neon'), bg: '#a4479c', ink: '#fff6e2', why: L('Dans une grosse étoile, le néon brûle en un an à peine.', 'In a massive star, neon burns away in barely a year.') },
  { s: 'Mg', name: L('Magnésium', 'Magnesium'), bg: '#d9466f', ink: '#fff6e2', why: L('C’est lui qui rend les feuilles vertes : chaque chlorophylle en contient un atome.', 'It keeps leaves green: every chlorophyll molecule holds one atom of it.') },
  { s: 'Si', name: L('Silicium', 'Silicon'), bg: '#d8432f', ink: '#fff6e2', why: L('Dernier carburant. L’étoile le consomme en une journée.', 'The last fuel. The star burns through it in about a day.') },
  { s: 'S', name: L('Soufre', 'Sulphur'), bg: '#e8762c', ink: '#2b1237', why: L('Sur Io, une lune de Jupiter, les volcans en crachent si haut que ça se voit depuis l’espace.', 'On Io, a moon of Jupiter, volcanoes spit it so high that it shows from space.') },
  { s: 'Fe', name: L('Fer', 'Iron'), bg: '#8a4a1c', ink: '#fff6e2', why: L('Le fer ne rapporte plus d’énergie. Le cœur de l’étoile s’effondre en moins d’une seconde.', 'Iron gives no energy back. The star’s core collapses in under a second.') },
  { s: '✹', name: L('Supernova', 'Supernova'), bg: '#f5b731', ink: '#2b1237', why: L('L’explosion disperse tout ce que l’étoile a fabriqué. C’est de là que nous venons.', 'The blast scatters everything the star ever made. That is where we come from.') },
  { s: 'Au', name: L('Or', 'Gold'), bg: '#ffe08a', ink: '#2b1237', why: L('Une bonne part de l’or vient de collisions entre étoiles mortes. Une bague est un accident cosmique.', 'Much of the gold comes from collisions between dead stars. A ring is a cosmic accident.') },
  { s: '∞', name: L('Trou noir', 'Black hole'), bg: '#0d0714', ink: '#f5b731', why: L('Trop de matière au même endroit. Il n’y a plus rien au-dessus.', 'Too much matter in one place. There is nothing above this.') },
];
export const PAY = [0, 0, 2, 4, 8, 14, 22, 34, 60, 110, 180, 300];
export const IRON = 8;
export interface Tile { id: number; v: number; r: number; c: number; /** Avalée : elle glisse puis disparaît. */ gone?: boolean; pop?: boolean }
let next = 1;
export const seed = (n: number) => (next = Math.max(next, n));
export function drop(l: Tile[]): Tile[] {
  const free: [number, number][] = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!l.some((t) => !t.gone && t.r === r && t.c === c)) free.push([r, c]);
  if (!free.length) return l;
  const [r, c] = free[Math.floor(Math.random() * free.length)];
  return [...l, { id: next++, v: Math.random() < 0.9 ? 0 : 1, r, c }];
}
export const fresh = () => drop(drop([]));
/** Glisse tout dans une direction. Renvoie null si rien ne bouge. */
export function slide(old: Tile[], dr: number, dc: number): { l: Tile[]; made: number[] } | null {
  const l = old.filter((t) => !t.gone).map((t) => ({ ...t, pop: false }));
  const made: number[] = [];
  let moved = false;
  const out: Tile[] = [];
  for (let k = 0; k < 4; k++) {
    const line = l.filter((t) => (dr ? t.c : t.r) === k).sort((a, b) => (dr ? (a.r - b.r) * -dr : (a.c - b.c) * -dc));
    let spot = 0;
    let last: Tile | null = null;
    for (const t of line) {
      if (last && last.v === t.v && !last.pop && t.v < ATOMS.length - 1) {
        out.push({ ...t, r: last.r, c: last.c, gone: true });
        last.v++;
        last.pop = true;
        made.push(last.v);
        moved = true;
        continue;
      }
      const p = dr > 0 || dc > 0 ? 3 - spot : spot;
      const [r, c]: [number, number] = dr ? [p, k] : [k, p];
      if (r !== t.r || c !== t.c) moved = true;
      t.r = r;
      t.c = c;
      spot++;
      last = t;
      out.push(t);
    }
  }
  return moved ? { l: out, made } : null;
}
export const stuck = (l: Tile[]) => ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).every(([r, c]) => !slide(l, r, c));
