import { ASTRE, zoneOf } from './astres';
import { L } from './i18n';
import { claims, duelQuestion, figures, intrus, people, scales, shadows, trial, type Question } from './questions';
import { pick, shuffle } from './random';
import { addEclats, read, recordResult, statOf, unlock, write } from './storage';

/** Une expédition : huit escales au choix, puis un monstre. Tout l'état tient dans la sauvegarde. */
export type Stop = 'signal' | 'danger' | 'epave' | 'comptoir' | 'repos' | 'boss';
export const STOPS: Record<Stop, { name: string; text: string; astre: string }> = {
  signal: { name: L('Signal radio', 'Radio signal'), text: L('Une question, quelques cristaux.', 'One question, a few crystals.'), astre: 'lgm' },
  danger: { name: L('Zone de turbulences', 'Rough patch'), text: L('Deux questions sans faute, et tu gagnes un équipement.', 'Two questions without a mistake, and you win a piece of gear.'), astre: 'onde' },
  epave: { name: L('Épave', 'Wreck'), text: L('On ne sait jamais ce qu’on va y trouver.', 'You never know what you’ll find.'), astre: 'voyager' },
  comptoir: { name: L('Comptoir', 'Trading post'), text: L('Des réparations et du matériel, contre des cristaux.', 'Repairs and gear, for crystals.'), astre: 'iss' },
  repos: { name: L('Lune tranquille', 'Quiet moon'), text: L('Récupère un cœur, ou fouille le sol.', 'Recover a heart, or dig around.'), astre: 'europe' },
  boss: { name: L('Le monstre', 'The monster'), text: L('Une question, un coup. Une erreur, un cœur.', 'One question, one hit. One mistake, one heart.'), astre: 'ton618' },
};
export type Gear = 'armure' | 'lunette' | 'aimant' | 'coeur' | 'canon' | 'serre' | 'radar' | 'secours' | 'troc' | 'moteur';
export const GEAR: Record<Gear, { name: string; text: string }> = {
  armure: { name: L('Blindage', 'Plating'), text: L('Absorbe les deux prochaines erreurs.', 'Absorbs the next two mistakes.') },
  lunette: { name: L('Lunette de Galilée', 'Galileo’s spyglass'), text: L('Retire une mauvaise réponse à chaque question.', 'Removes one wrong answer from every question.') },
  aimant: { name: L('Aimant à cristaux', 'Crystal magnet'), text: L('Moitié plus de cristaux, partout.', 'Half as many crystals again, everywhere.') },
  coeur: { name: L('Cœur de rechange', 'Spare heart'), text: L('Un cœur de plus au maximum, déjà plein.', 'One extra heart, already full.') },
  canon: { name: L('Canon à photons', 'Photon cannon'), text: L('Deux coups d’avance contre le monstre.', 'Two free hits on the monster.') },
  serre: { name: L('Potager de bord', 'Onboard garden'), text: L('Un cœur récupéré après chaque zone de turbulences réussie.', 'Recover a heart after every rough patch you clear.') },
  radar: { name: L('Radar longue portée', 'Long-range radar'), text: L('Une route de plus à chaque étape.', 'One more route at every step.') },
  secours: { name: L('Capsule de secours', 'Escape pod'), text: L('Te relève une fois, avec deux cœurs.', 'Gets you back up once, with two hearts.') },
  troc: { name: L('Carte de fidélité', 'Loyalty card'), text: L('Tout est à moitié prix au comptoir.', 'Everything is half price at the trading post.') },
  moteur: { name: L('Moteur à courbure', 'Warp drive'), text: L('Permet de passer trois questions.', 'Lets you skip three questions.') },
};
export const LAST = 8;
interface Fx { hp?: number; cr?: number; gear?: boolean }
interface Way { label: string; odds: number; good: string; bad: string; win: Fx; lose: Fx }
export interface Scene { text: string; ways: [Way, Way] }
export const SCENES: Scene[] = [
  { text: L('Une sonde muette dérive depuis des siècles. Un disque doré est vissé sur son flanc, comme sur Voyager.', 'A silent probe has been drifting for centuries. A golden record is bolted to its side, as on Voyager.'), ways: [
    { label: L('Écouter le disque', 'Play the record'), odds: 0.7, good: L('Des baleines, du Bach et du Chuck Berry. L’équipage danse.', 'Whales, Bach and Chuck Berry. The crew is dancing.'), bad: L('Le disque est rayé. Tout le monde a mal au crâne.', 'The record is scratched. Everyone has a headache.'), win: { hp: 1 }, lose: { cr: -5 } },
    { label: L('Dévisser l’or', 'Unscrew the gold'), odds: 0.6, good: L('De l’or pur. Désolé pour les extraterrestres.', 'Pure gold. Sorry, aliens.'), bad: L('La vis cède d’un coup et perce ta combinaison.', 'The screw snaps and tears your suit.'), win: { cr: 28 }, lose: { hp: -1 } }] },
  { text: L('Une station abandonnée tourne sur elle-même. Une lumière clignote encore derrière un hublot.', 'An abandoned station is spinning slowly. A light is still blinking behind a porthole.'), ways: [
    { label: L('Entrer', 'Go inside'), odds: 0.55, good: L('Un atelier intact. Tu te sers.', 'An untouched workshop. You help yourself.'), bad: L('La porte se referme. Il faut la forcer.', 'The door slams shut. You have to force it.'), win: { gear: true }, lose: { hp: -1 } },
    { label: L('Siphonner les réservoirs', 'Siphon the tanks'), odds: 0.9, good: L('Il restait un fond de carburant.', 'There was a little fuel left.'), bad: L('Vides. Tant pis.', 'Empty. Never mind.'), win: { cr: 14 }, lose: {} }] },
  { text: L('Un nuage d’alcool long de plusieurs milliards de kilomètres. Il en existe un vrai, près de Sagittarius B2.', 'A cloud of alcohol billions of kilometres long. There is a real one, near Sagittarius B2.'), ways: [
    { label: L('Remplir une bouteille', 'Fill a bottle'), odds: 0.65, good: L('Goût framboise. Ça se vend très bien.', 'Raspberry flavour. It sells well.'), bad: L('C’était du méthanol. Mauvaise idée.', 'It was methanol. Bad idea.'), win: { cr: 24 }, lose: { hp: -1 } },
    { label: L('Contourner', 'Go around'), odds: 1, good: L('Prudence et longueur de route. Rien à signaler, ou presque.', 'Slow and careful. Hardly anything to report.'), bad: '', win: { cr: 6 }, lose: {} }] },
  { text: L('Un robot couvert de poussière te fait signe. Il répète : « ma batterie est faible et il commence à faire sombre ».', 'A dust-covered robot waves at you. It keeps saying: “my battery is low and it’s getting dark”.'), ways: [
    { label: L('Lui donner dix cristaux', 'Give it ten crystals'), odds: 1, good: L('Il redémarre et te confie son outil préféré.', 'It wakes up and hands you its favourite tool.'), bad: '', win: { cr: -10, gear: true }, lose: {} },
    { label: L('Le démonter', 'Take it apart'), odds: 0.8, good: L('Quelques pièces, et beaucoup de culpabilité.', 'A few parts, and a lot of guilt.'), bad: L('Il se défend. On le comprend.', 'It fights back. Fair enough.'), win: { cr: 18 }, lose: { hp: -1 } }] },
  { text: L('Une planète de diamant. Ton pilote demande si on peut « juste en casser un petit bout ».', 'A diamond planet. Your pilot asks if you could “just chip off a little piece”.'), ways: [
    { label: L('Sortir le marteau', 'Get the hammer'), odds: 0.5, good: L('Un éclat gros comme le poing.', 'A shard the size of a fist.'), bad: L('Le marteau casse. Ton poignet aussi.', 'The hammer breaks. So does your wrist.'), win: { cr: 40 }, lose: { hp: -1 } },
    { label: L('Prendre une photo', 'Take a photo'), odds: 1, good: L('Le magazine de bord te l’achète.', 'The ship’s magazine buys it.'), bad: '', win: { cr: 9 }, lose: {} }] },
  { text: L('Un trou de ver, peut-être. Personne n’en a jamais vu un vrai.', 'A wormhole, perhaps. Nobody has ever seen a real one.'), ways: [
    { label: L('Y jeter un œil', 'Take a look'), odds: 0.5, good: L('De l’autre côté, c’est toi, mais mieux équipé. Il partage.', 'On the other side is you, but better equipped. They share.'), bad: L('Tu ressors par le même côté, un peu froissé.', 'You come out the way you went in, slightly crumpled.'), win: { gear: true }, lose: { hp: -1 } },
    { label: L('Y jeter un caillou', 'Throw a pebble in'), odds: 0.7, good: L('Il en ressort des cristaux. Tu ne poses pas de question.', 'Crystals come back out. You ask no questions.'), bad: L('Le caillou revient, assez vite.', 'The pebble comes back, rather fast.'), win: { cr: 20 }, lose: { cr: -8 } }] },
];
export interface Run {
  tier: number; step: number; hp: number; max: number; cr: number; gear: Gear[];
  plate: number; skips: number; hurt: number;
  phase: 'map' | 'quiz' | 'gear' | 'scene' | 'shop' | 'rest' | 'end';
  at: Stop; routes: Stop[]; path: Stop[];
  qs: Question[]; i: number; bad: number;
  offer: Gear[]; scene: number; said: string | null;
  boss: string; bossHp: number; bossMax: number;
  asked: string[]; won: boolean; points: number;
}
const BOSSES = ['ton618', 'magnetar', 'glouton', 'cygnus', 'etacarinae', 'phoenix', 'sgra', 'betelgeuse', 'boat'];
export const maxTier = () => read('exp:tier', 1);
export const saved = () => read<Run | null>('exp', null);
export const store = (r: Run | null) => write('exp', r);
const ask = (r: Run, hard: boolean): Question => {
  const rng = Math.random;
  const deep = Math.min(8, Math.floor(r.step / 1.5) + Math.floor(r.tier / 3));
  const makers = [() => intrus(rng, 1)[0], () => claims(rng, 1)[0], () => people(rng, 1)[0], () => shadows(rng, 1)[0], () => duelQuestion(rng, hard ? 4 : 1), () => scales(rng, 1)[0], () => trial(pick(zoneOf(deep)), hard ? 3 : 1 + Math.floor(rng() * 2))[0]];
  if (hard) makers.push(() => figures(rng, 1)[0]);
  let q = pick(makers)();
  for (let k = 0; k < 30 && r.asked.includes(q.ask + (q.big ?? '') + (q.view?.id ?? '')); k++) q = pick(makers)();
  if (r.gear.includes('lunette') && q.options.length > 2) { const out = pick(q.options.filter((o) => o.id !== q.answer)); q = { ...q, options: q.options.filter((o) => o !== out) }; }
  return q;
};
const keyOf = (q: Question) => q.ask + (q.big ?? '') + (q.view?.id ?? '');
const routes = (r: Run): Stop[] => {
  if (r.step >= LAST) return ['boss'];
  const n = r.gear.includes('radar') ? 3 : 2;
  const must: Stop | null = r.step === 4 ? 'comptoir' : r.step === LAST - 1 ? 'repos' : null;
  const last = r.path[r.path.length - 1];
  const bag = shuffle((['signal', 'signal', 'danger', 'danger', 'epave', 'comptoir', 'repos'] as Stop[]).filter((x) => x !== must && !(x === last && x !== 'signal') && !(r.step < 2 && (x === 'comptoir' || x === 'repos'))));
  return shuffle([...(must ? [must] : []), ...new Set(bag)].slice(0, n));
};
export function begin(tier: number): Run {
  const hp = tier >= 7 ? 2 : 3;
  const boss = pick(BOSSES);
  const max = 4 + Math.floor(tier / 2);
  const r: Run = { tier, step: 0, hp, max: 3, cr: 10, gear: [], plate: 0, skips: 0, hurt: 0, phase: 'map', at: 'signal', routes: [], path: [], qs: [], i: 0, bad: 0, offer: [], scene: 0, said: null, boss, bossHp: max, bossMax: max, asked: [], won: false, points: 0 };
  r.routes = routes(r);
  return r;
}
const gain = (r: Run, n: number) => { const v = n > 0 && r.gear.includes('aimant') ? Math.round(n * 1.5) : n; r.cr = Math.max(0, r.cr + v); return v; };
const offers = (r: Run, n = 3): Gear[] => shuffle((Object.keys(GEAR) as Gear[]).filter((g) => !r.gear.includes(g))).slice(0, n);
export const price = (r: Run, n: number) => Math.round(n * (1 + (r.tier - 1) * 0.06) * (r.gear.includes('troc') ? 0.5 : 1));
/** Perd un cœur, sauf blindage. Renvoie faux si l'expédition s'arrête là. */
const wound = (r: Run) => {
  if (r.plate) { r.plate--; return true; }
  r.hp--;
  r.hurt++;
  if (r.hp > 0) return true;
  if (r.gear.includes('secours')) { r.gear = r.gear.filter((g) => g !== 'secours'); r.hp = 2; return true; }
  return false;
};
export const multi = (tier: number) => 1 + (tier - 1) * 0.25;
function finish(r: Run, won: boolean): Run {
  r.won = won;
  r.phase = 'end';
  r.points = Math.max(4, Math.round((r.cr * 0.5 + r.path.length * 4 + (won ? 60 : 0)) * multi(r.tier)));
  if (won) {
    unlock('exp1');
    if (r.tier >= 5) unlock('exp5');
    if (!r.hurt) unlock('expfull');
    if (r.tier >= maxTier()) write('exp:tier', Math.min(10, r.tier + 1));
    addEclats(20 * r.tier);
  }
  recordResult({ mode: 'expedition', daily: false, won, points: r.points, found: [r.boss], mark: Math.max(statOf('expedition').best, won ? r.tier : 0) });
  return r;
}
const back = (r: Run): Run => { r.step++; r.phase = 'map'; r.said = null; r.routes = routes(r); return r; };
const copy = (r: Run): Run => ({ ...r, gear: [...r.gear], path: [...r.path], qs: [...r.qs], asked: [...r.asked] });
const load = (r: Run, n: number, hard: boolean) => { r.qs = []; for (let k = 0; k < n; k++) { const q = ask(r, hard); r.asked.push(keyOf(q)); r.qs.push(q); } r.i = 0; r.bad = 0; };

export function enter(old: Run, to: Stop): Run {
  const r = copy(old);
  r.at = to;
  r.path.push(to);
  if (to === 'signal') { load(r, 1, false); r.phase = 'quiz'; }
  else if (to === 'danger') { load(r, 2, true); r.phase = 'quiz'; }
  else if (to === 'boss') { if (r.gear.includes('canon')) r.bossHp = Math.max(1, r.bossMax - 2); load(r, 1, r.tier > 2); r.phase = 'quiz'; }
  else if (to === 'epave') { r.scene = Math.floor(Math.random() * SCENES.length); r.phase = 'scene'; }
  else if (to === 'comptoir') { r.offer = offers(r, 2); r.phase = 'shop'; }
  else r.phase = 'rest';
  return r;
}
export function answer(old: Run, ok: boolean): Run {
  const r = copy(old);
  if (!ok) { r.bad++; if (!wound(r)) return finish(r, false); }
  if (r.at === 'boss') {
    if (ok) r.bossHp--;
    if (r.bossHp <= 0) return finish(r, true);
    load(r, 1, r.tier > 2);
    return r;
  }
  if (ok) gain(r, r.at === 'danger' ? 9 : 14);
  if (r.i + 1 < r.qs.length) { r.i++; return r; }
  if (r.at === 'danger' && !r.bad) {
    if (r.gear.includes('serre')) r.hp = Math.min(r.max, r.hp + 1);
    r.offer = offers(r);
    if (r.offer.length) { r.phase = 'gear'; return r; }
  }
  return back(r);
}
export function skip(old: Run): Run {
  const r = copy(old);
  if (!r.skips) return r;
  r.skips--;
  const q = ask(r, r.at === 'danger');
  r.asked.push(keyOf(q));
  r.qs[r.i] = q;
  return r;
}
function equip(r: Run, g: Gear) {
  r.gear.push(g);
  if (g === 'armure') r.plate += 2;
  if (g === 'coeur') { r.max++; r.hp++; }
  if (g === 'moteur') r.skips += 3;
}
export function take(old: Run, g: Gear | null): Run {
  const r = copy(old);
  if (g) equip(r, g);
  return back(r);
}
export function buyGear(old: Run, g: Gear): Run {
  const r = copy(old);
  const c = price(r, 32);
  if (r.cr < c) return r;
  r.cr -= c;
  equip(r, g);
  r.offer = r.offer.filter((x) => x !== g);
  return r;
}
export function repair(old: Run): Run {
  const r = copy(old);
  const c = price(r, 18);
  if (r.cr < c || r.hp >= r.max) return r;
  r.cr -= c;
  r.hp++;
  return r;
}
export const leave = (old: Run) => back(copy(old));
export function rest(old: Run, heal: boolean): Run {
  const r = copy(old);
  if (heal) r.hp = Math.min(r.max, r.hp + 1);
  else gain(r, 16);
  return back(r);
}
export function choose(old: Run, w: 0 | 1): Run {
  const r = copy(old);
  const x = SCENES[r.scene].ways[w];
  const good = Math.random() < x.odds;
  const fx = good ? x.win : x.lose;
  const bits: string[] = [];
  if (fx.cr) { const v = gain(r, fx.cr); bits.push(v > 0 ? L(`+${v} cristaux`, `+${v} crystals`) : L(`−${-v} cristaux`, `−${-v} crystals`)); }
  if (fx.hp && fx.hp > 0) { if (r.hp < r.max) { r.hp++; bits.push(L('+1 cœur', '+1 heart')); } else { gain(r, 10); bits.push(L('Cœurs déjà pleins : +10 cristaux', 'Hearts already full: +10 crystals')); } }
  if (fx.gear) { const g = offers(r, 1)[0]; if (g) { equip(r, g); bits.push(L(`Équipement : ${GEAR[g].name.toLowerCase()}`, `Gear: ${GEAR[g].name.toLowerCase()}`)); } }
  r.said = good ? x.good : x.bad;
  if (fx.hp && fx.hp < 0) { bits.push(r.plate ? L('Le blindage encaisse', 'The plating takes it') : L('−1 cœur', '−1 heart')); if (!wound(r)) return finish(r, false); }
  if (bits.length) r.said += ` ${bits.join(', ')}.`;
  return r;
}
export const bossName = (r: Run) => ASTRE[r.boss].name;
