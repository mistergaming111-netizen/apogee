import fousRaw from '../data/fous.txt?raw';
import gensRaw from '../data/gens.txt?raw';
import loucheRaw from '../data/louche.txt?raw';
import missionsRaw from '../data/missions.txt?raw';
import { parse } from './astres';
import { L } from './i18n';
import { PHOTO } from './photos';

export interface Mission { id: string; at: number; year: number; name: string; story: string; photo?: string }
/** Photo de chaque événement, dans l'ordre du fichier. Un tiret : aucune image libre qui convienne. */
const PICS = 'v2 mouches spoutnik laika luna3 gagarine vostok6 - leonov luna9 leverterre apollo11 - lunokhod venera7 saliout apollo17 - viking titan3 ariane1 sts1 mir halley pointbleu sts31 pegase sojourner zarya tito yang huygens pluton rover philae newhorizons f9retour roadster change4 m87 ingenuity ariane5 dart - capture sls romanms'.split(' ');
const FACES = 'gagarine armstrong aldrin collins terechkova ride jemison johnson hamilton leonov shepard pesquet haignere chretien hadfield galilee copernic kepler brahe newton einstein hubbleh leavitt payne herschel bell hawking sagan rubin tsiolkovski korolev whitson'.split(' ');
const shot = (l: string[], i: number) => (PHOTO[l[i]] ? l[i] : undefined);
export const MISSIONS: Mission[] = parse(missionsRaw).map((c, i) => {
  const [y, m] = c[0].split('.').map(Number);
  return { id: c[0] + c[1].slice(0, 6), at: y + m / 12, year: y, name: L(c[1], c[2]), story: L(c[3], c[4]), photo: shot(PICS, i) };
});
export interface Person { id: string; name: string; clue: string; photo?: string }
export const GENS: Person[] = parse(gensRaw).map((c, i) => {
  const [fr, en = fr] = c[0].split('/');
  return { id: en, name: L(fr, en), clue: L(c[1], c[2]), photo: shot(FACES, i) };
});
export interface Claim { id: string; yes: boolean; text: string; why: string }
export const FOUS: Claim[] = parse(fousRaw).map((c, i) => ({ id: `f${i}`, yes: c[0] === 'V', text: L(c[1], c[2]), why: L(c[3], c[4]) }));
export interface Guess { id: string; ask: string; n: number; min: number; max: number; unit: string; why: string }
export const LOUCHE: Guess[] = parse(loucheRaw).map((c, i) => ({ id: `l${i}`, ask: L(c[0], c[1]), n: Number(c[2]), min: Number(c[3]), max: Number(c[4]), unit: L(c[5], c[6]), why: L(c[7], c[8]) }));
