import { album } from './album';
import { ASTRES, type Kind } from './astres';
import { finis, reussie } from './chapitres';
import { CHAPITRES } from '../data/chapitres';
import { L } from './i18n';
import { medalCount, CONTEST } from './medailles';
import { days, feats, FEATS, journal, levels, modeStats, read, seen, suivre, unlock, type Feat } from './storage';

type Compte = [number, number];
const n = (o: object) => Object.keys(o).length;
const genre = (k: Kind) => { const s = seen(); const l = levels(); return ASTRES.filter((a) => a.kind === k && (s[a.id] || l[a.id])).length; };
const or = () => Object.values(levels()).filter((x) => x >= 3).length;
const gagnees = () => Object.values(modeStats()).reduce((a, b) => a + (b?.won ?? 0), 0);
const liste = (k: string) => read<string[]>(k, []).length;
export const notes = (): Record<string, { texte?: string; tags?: string[] }> => read('notes', {});
const annotes = () => Object.values(notes()).filter((x) => x.texte).length;
/** Où l'on en est, pour les succès qui se comptent. */
const COMPTE: Record<string, () => Compte> = {
  ten: () => [gagnees(), 10], fifty: () => [gagnees(), 50], w200: () => [gagnees(), 200], combo5: () => [read('combo', 0), 5], combo15: () => [read('combo', 0), 15], day7: () => [days().best, 7], day30: () => [days().best, 30],
  seen25: () => [n(seen()), 25], seen75: () => [n(seen()), 75], seen150: () => [n(seen()), 150], seen250: () => [n(seen()), 250], seenall: () => [n(seen()), ASTRES.length],
  trip25: () => [n(levels()), 25], trip64: () => [n(levels()), 64], trip128: () => [n(levels()), 128], trip250: () => [n(levels()), 250], tripall: () => [n(levels()), ASTRES.length], gold10: () => [or(), 10], gold64: () => [or(), 64], gold150: () => [or(), 150], goldall: () => [or(), ASTRES.length],
  'f-moon': () => [genre('moon'), 20], 'f-dwarf': () => [genre('dwarf'), 8], 'f-asteroid': () => [genre('asteroid'), 15], 'f-comet': () => [genre('comet'), 8], 'f-star': () => [genre('star'), 30], 'f-exo': () => [genre('exo'), 30], 'f-nebula': () => [genre('nebula'), 25], 'f-cluster': () => [genre('cluster'), 10], 'f-hole': () => [genre('hole'), 20], 'f-dead': () => [genre('dead'), 20], 'f-galaxy': () => [genre('galaxy'), 30],
  uni10: () => [liste('vu3d'), 10], uni30: () => [liste('vu3d'), 30], uni75: () => [liste('vu3d'), 75], uni150: () => [liste('vu3d'), 150], uniall: () => [liste('vu3d'), 250], uni400: () => [liste('vu3d'), 400],
  guide: () => [liste('sites'), 30], guide2: () => [liste('sites'), 100], guide3: () => [liste('sites'), 250], sol5: () => [liste('sols'), 5], sol20: () => [liste('sols'), 20], sol50: () => [liste('sols'), 50], retour5: () => [Math.max(0, ...Object.values(journal()).map((x) => x.n - 1)), 5], visite6: () => [liste('visites'), 6], visites: () => [liste('visites'), 31],
  mis5: () => [n(read('mis', {})), 5], mis10: () => [n(read('mis', {})), 10], chap6: () => [finis(), 6], chapall: () => [finis(), CHAPITRES.length], defi6: () => [CHAPITRES.filter((c) => reussie(c.id, 'defi')).length, 6], roverdeux: () => [feats().filter((x) => x === 'roverlune' || x === 'rovermars').length, 2],
  con13: () => [n(read('con', {})), 13], con44: () => [n(read('con', {})), 44], con88: () => [n(read('con', {})), 88], album40: () => [n(album()), 40], album96: () => [n(album()), 96], album200: () => [n(album()), 200], albumall: () => [n(album()), ASTRES.length],
  probe25: () => [read('recovered', 0), 25], boss4: () => [read('beaten', 0), 4], comet20: () => [read('comets', 0), 20], crate10: () => [read('crates', 0), 10], med10: () => [medalCount(1), 10], medgold: () => [medalCount(3), 5], medall: () => [medalCount(1), CONTEST.length],
  lab10: () => [read<unknown[]>('lab:releves', []).length, 10], lab50: () => [read<unknown[]>('lab:releves', []).length, 50], labsol: () => [read<{ s: string }[]>('lab:releves', []).filter((x) => x.s === 'sol').length, 5],
  photo10: () => [read('photos', 0), 10], photo50: () => [read('photos', 0), 50], sons6: () => [liste('sons'), 6], sons15: () => [liste('sons'), 15], pulsars5: () => [liste('battements'), 5], note1: () => [annotes(), 1], note15: () => [annotes(), 15],
  langues: () => [Math.min(5, liste('vu3d:fr')) + Math.min(5, liste('vu3d:en')), 10], langues25: () => [Math.min(25, liste('vu3d:fr')) + Math.min(25, liste('vu3d:en')), 50],
};
/** Ceux dont le compte seul décide : ils se débloquent tout seuls dès que le compte y est. */
const SEULS = ['lab10', 'lab50', 'labsol', 'seen150', 'seen250', 'trip128', 'trip250', 'gold150', 'album200', 'f-moon', 'f-dwarf', 'f-asteroid', 'f-comet', 'f-star', 'f-exo', 'f-nebula', 'f-cluster', 'f-hole', 'f-dead', 'f-galaxy', 'uni30', 'uni150', 'uni400', 'guide3', 'sol50', 'retour5', 'mis10', 'roverdeux', 'sons6', 'sons15', 'pulsars5', 'note1', 'note15', 'langues', 'langues25'];
export const compte = (id: string): Compte | null => { const c = COMPTE[id]?.(); return c ? [Math.min(c[0], c[1]), c[1]] : null; };

/** Regarde, peu après chaque écriture, si un palier vient d'être franchi. Un seul à la fois, pour ne pas noyer l'écran. */
export function veille() {
  let t = 0; const regarde = () => { t = 0; const g = feats(); const id = SEULS.find((x) => { if (g.includes(x)) return false; const c = compte(x); return !!c && c[0] >= c[1]; }); if (id) unlock(id); };
  const plus = () => { if (!t) t = window.setTimeout(regarde, 1200); }; plus();
  const fin = suivre(plus); return () => { window.clearTimeout(t); fin(); };
}

/** Rayons de la page Succès. Ce qui n'est cité nulle part va dans « Jeux et régularité ». */
const RAYON: [string, string, string][] = [
  ['univers', L('Univers en 3D', '3D Universe'), 'optique uni10 uni30 uni75 uni150 uniall uni400 recul echelle retour5 cherche visite visite6 visites guide guide2 guide3 fall'],
  ['familles', L('Familles d’astres', 'Families of objects'), 'system ton light f-moon f-dwarf f-asteroid f-comet f-star f-exo f-nebula f-cluster f-hole f-dead f-galaxy'],
  ['atlas', L('Atlas et album', 'Atlas and album'), 'seen25 seen75 seen150 seen250 seenall trip1 trip25 trip64 trip128 trip250 tripall gold10 gold64 gold150 goldall zone1 zone9 album40 album96 album200 albumall leg1 gold1'],
  ['missions', L('Missions et chapitres', 'Missions and chapters'), 'guidee fly1 perfect mis5 mis10 interpl misall chap1 chap6 chapall defi1 defi6 part1 p10 p25 p40 p84 tech1 techall gen2 knock exp1 exp5 expfull probe1 probe25'],
  ['sol', L('Au sol et en rover', 'On the ground and by rover'), 'sol5 sol20 sol50 bond vrai fuite ciel8 roverlune rovermars roverdeux helico septmin huygens sortie safer dock6 aigle sangfroid land land6'],
  ['bases', L('Bases et laboratoire', 'Bases and laboratory'), 'base1 baselune baseall basedeux basemax basefonde basecinq base40 baseequip baseequip8 baseligne basepanne crate10 labo1 lab10 lab50 labsol labexport'],
  ['ciel', L('Ciel et expériences', 'Sky and experiments'), 'con1 con13 con44 con88 conpure fig10 rendezvous planetes chicxulub froles apophis eclipse eclipses4 andromede manque enquete rigueur maree architecte effondre futur'],
  ['studio', L('Photo, son et carnet', 'Photo, sound and notes'), 'photo photo10 photo50 film video lampe music sons6 sons15 pulsars5 note1 note15 langues langues25 backup'],
];
export const RAYONS: { id: string; name: string; list: Feat[] }[] = (() => {
  const par = Object.fromEntries(FEATS.map((f) => [f.id, f])); const pris = new Set<string>();
  const out = RAYON.map(([id, name, l]) => ({ id, name, list: l.split(' ').map((i) => (pris.add(i), par[i])).filter(Boolean) }));
  return [...out, { id: 'jeux', name: L('Jeux et régularité', 'Games and habits'), list: FEATS.filter((f) => !pris.has(f.id)) }];
})();
