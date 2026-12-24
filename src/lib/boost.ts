import { L } from './i18n';
import { addEclats, read, unlock, write } from './storage';

/** Le turbo double les éclats gagnés en jeu pendant quelques minutes. */
export const boostLeft = () => Math.max(0, read('boost', 0) - Date.now());
export const giveBoost = (min: number) => write('boost', Date.now() + boostLeft() + min * 60_000);
export const clock = (ms: number) => {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  if (h) return L(`${h} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`, `${h} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
/** Comète dorée attrapée : souvent des éclats, parfois un paquet de vignettes ou le turbo. */
export function catchComet(): string {
  const n = read('comets', 0) + 1;
  write('comets', n);
  unlock('comet1');
  if (n >= 20) unlock('comet20');
  const x = Math.random();
  if (x < 0.2) { giveBoost(5); return L('Turbo : éclats doublés pendant 5 minutes', 'Turbo: double sparks for 5 minutes'); }
  if (x < 0.32) { write('packs', read('packs', 2) + 1); return L('Un paquet de vignettes', 'A sticker pack'); }
  const e = 25 + Math.floor(Math.random() * 46);
  addEclats(e);
  return L(`${e} éclats`, `${e} sparks`);
}
