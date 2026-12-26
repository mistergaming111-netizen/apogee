import { givePack } from './album';
import { ASTRES, type Astre } from './astres';
import { on } from './equipage';
import { gen, givePieces, power } from './fusee';
import { L } from './i18n';
import { addEclats, read, seen, spot, unlock, write } from './storage';

/** Des sondes partent toutes seules, et reviennent plus tard avec une photo et du butin. */
export interface Trip { id: string; name: string; text: string; min: number; eclats: [number, number]; parts: number; pack: number; astre: string }
export const TRIPS: Trip[] = [
  { id: 'lune', name: L('Survol de la Lune', 'Moon flyby'), text: L('Le temps d’une partie ou deux.', 'About as long as a game or two.'), min: 10, eclats: [20, 35], parts: 0, pack: 0, astre: 'lune' },
  { id: 'mars', name: L('Tour de Mars', 'Lap of Mars'), text: L('Une pièce de fusée au retour.', 'Brings back a rocket part.'), min: 60, eclats: [55, 85], parts: 1, pack: 0, astre: 'mars' },
  { id: 'saturne', name: L('Traversée des anneaux', 'Through the rings'), text: L('Deux pièces, et parfois des vignettes.', 'Two parts, and sometimes stickers.'), min: 240, eclats: [120, 170], parts: 2, pack: 0.4, astre: 'saturne' },
  { id: 'loin', name: L('Au-delà de Pluton', 'Beyond Pluto'), text: L('À lancer avant d’aller dormir.', 'Launch it before you go to bed.'), min: 540, eclats: [240, 320], parts: 3, pack: 1, astre: 'arrokoth' },
];
export const TRIP = Object.fromEntries(TRIPS.map((t) => [t.id, t]));
export interface Flight { trip: string; from: number; to: number }
export const flights = (): (Flight | null)[] => read('probes', [null, null, null]);
/** Une rampe au départ, puis à 8 et 20 de puissance. */
export const ramps = () => 1 + Number(gen() > 0 || power() >= 8) + Number(gen() > 0 || power() >= 20);
export const RAMP_NEED = [0, 8, 20];
export const back = (f: Flight | null) => !!f && Date.now() >= f.to;
export const probesReady = () => flights().slice(0, 3).filter(back).length;
export const probesIdle = () => flights().slice(0, ramps()).filter((f) => !f).length;
export function sendProbe(i: number, id: string) {
  if (i >= ramps() || flights()[i]) return;
  const l = [...flights()];
  l[i] = { trip: id, from: Date.now(), to: Date.now() + TRIP[id].min * 60_000 * (on('tortues') ? 0.75 : 1) };
  write('probes', l);
}
export interface Loot { eclats: number; parts: number[]; pack: boolean; photo: Astre; fresh: boolean }
export function recover(i: number): Loot | null {
  const f = flights()[i];
  if (!f || !back(f)) return null;
  const t = TRIP[f.trip];
  const l = [...flights()];
  l[i] = null;
  write('probes', l);
  const e = Math.round(t.eclats[0] + Math.random() * (t.eclats[1] - t.eclats[0]));
  addEclats(e);
  const parts = givePieces(t.parts);
  const pack = Math.random() < t.pack;
  if (pack) givePack();
  const s = seen();
  const fresh = ASTRES.filter((a) => !s[a.id]);
  const list = fresh.length ? fresh : ASTRES;
  const photo = list[Math.floor(Math.random() * list.length)];
  spot([photo.id], 'sonde');
  const n = read('recovered', 0) + 1;
  write('recovered', n);
  unlock('probe1');
  if (n >= 25) unlock('probe25');
  return { eclats: e, parts, pack, photo, fresh: fresh.length > 0 };
}
