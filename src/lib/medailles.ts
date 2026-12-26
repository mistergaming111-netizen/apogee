import { MODE, MODES } from '../data/modes';
import { L } from './i18n';
import { addEclats, announce, onResult, statOf, unlock, type ModeKey } from './storage';

/** Une médaille par jeu, selon le nombre de victoires. */
export const MEDALS = [
  { at: 1, name: L('bronze', 'bronze'), fr: 'la médaille de bronze', color: '#c97a3d', dark: '#8a4a1c', pay: 20 },
  { at: 5, name: L('argent', 'silver'), fr: 'la médaille d’argent', color: '#cfd6da', dark: '#8b959c', pay: 60 },
  { at: 15, name: L('or', 'gold'), fr: 'la médaille d’or', color: '#f5b731', dark: '#b87a0a', pay: 150 },
  { at: 40, name: L('platine', 'platinum'), fr: 'la médaille de platine', color: '#a8e6e2', dark: '#3b8f92', pay: 400 },
];
export const CONTEST = MODES.filter((m) => !['galaxie', 'fusee', 'base', 'constellations', 'vertige', 'rover', 'impact', 'gravite', 'etoile', 'soir', 'station', 'helico', 'descente', 'sortie', 'froles', 'eclipse', 'andromede', 'enquete'].includes(m.key)).map((m) => m.key);
/** 0 : pas encore de médaille. */
export const medal = (k: ModeKey) => (CONTEST.includes(k) ? MEDALS.filter((x) => statOf(k).won >= x.at).length : 0);
export const medalCount = (min: number) => CONTEST.filter((k) => medal(k) >= min).length;
onResult((r) => {
  if (!r.won || !CONTEST.includes(r.mode)) return;
  const m = MEDALS.find((x) => x.at === statOf(r.mode).won);
  if (!m) return;
  addEclats(m.pay);
  announce(L(`Médaille ${m.name === 'or' ? 'd’or' : m.name === 'argent' ? 'd’argent' : `de ${m.name}`}`, `${m.name[0].toUpperCase()}${m.name.slice(1)} medal`), L(`${MODE[r.mode].name} : +${m.pay} éclats`, `${MODE[r.mode].name}: +${m.pay} sparks`));
  if (medalCount(1) >= 10) unlock('med10');
  if (medalCount(1) >= CONTEST.length) unlock('medall');
  if (medalCount(3) >= 5) unlock('medgold');
});
