import { useEffect, useState } from 'react';
import { ASTRES } from './astres';
import { L } from './i18n';
import { hashString, isArchive, mulberry32, playKey, shuffle, todayKey, yesterdayKey } from './random';

export type ModeKey =
  | 'galaxie' | 'expedition' | 'fusee' | 'base' | 'constellations'
  | 'fusion' | 'comete' | 'debris' | 'etages' | 'mot' | 'bouclier'
  | 'mystere' | 'grosplan' | 'hublot' | 'indices' | 'sonar' | 'figures' | 'quelciel' | 'intrus' | 'paires'
  | 'vraifou' | 'frise' | 'quisuisje' | 'annee' | 'ombres' | 'avant'
  | 'alunissage' | 'asteroides' | 'orbite' | 'amarrage' | 'horizon' | 'houston' | 'meteores'
  | 'plusgrand' | 'rangement' | 'louche' | 'balance' | 'trajets' | 'bataille' | 'course' | 'vertige'
  | 'rover' | 'cockpit' | 'impact' | 'gravite' | 'etoile' | 'soir' | 'station' | 'helico' | 'descente' | 'sortie' | 'froles' | 'eclipse' | 'andromede' | 'enquete';

/* ---------- Lecture et écriture ---------- */
const subs = new Set<() => void>();
/** Prévient à chaque écriture. */
export const suivre = (fn: () => void) => (subs.add(fn), () => void subs.delete(fn));
export const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(`ap:${k}`);
    return v === null ? d : ((JSON.parse(v) as T) ?? d);
  } catch {
    return d;
  }
};
export function write(k: string, v: unknown) {
  localStorage.setItem(`ap:${k}`, JSON.stringify(v));
  subs.forEach((f) => f());
}
/** Redessine le composant à chaque écriture. `every` ajoute un rappel régulier, en ms. */
export function useStore(every = 0) {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    const id = every ? window.setInterval(f, every) : 0;
    return () => {
      subs.delete(f);
      window.clearInterval(id);
    };
  }, [every]);
}

/* ---------- Statistiques ---------- */
export interface ModeStat {
  played: number;
  won: number;
  streak: number;
  max: number;
  last: string;
  best: number;
}
const EMPTY: ModeStat = { played: 0, won: 0, streak: 0, max: 0, last: '', best: 0 };
export const modeStats = (): Partial<Record<ModeKey, ModeStat>> => read('modes', {});
export const statOf = (m: ModeKey): ModeStat => ({ ...EMPTY, ...modeStats()[m] });
export const score = () => read('score', 0);
export const eclats = () => read('eclats', 80);
export const addEclats = (n: number) => write('eclats', eclats() + Math.round(n));
export function spend(n: number): boolean {
  if (eclats() < n) return false;
  write('eclats', eclats() - n);
  return true;
}
/** Astres repérés dans un mini-jeu ou découverts en voyage : identifiant → date. */
export const seen = (): Record<string, string> => read('seen', {});
/** Comment on a croisé un astre pour la première fois, ou la dernière. */
export type Escale = 'jeu' | 'atlas' | 'univers' | 'sol' | 'mission' | 'sonde';
/** Journal : première rencontre, façon, nombre de passages en 3D, dernier passage. */
export interface Trace { t: number; v: Escale; n: number; u: number }
export const journal = (): Record<string, Trace> => read('journal', {});
/** Note un passage. Seul le premier fixe la date et la façon ; les suivants comptent. */
export function escale(ids: string[], v: Escale) {
  if (!ids.length) return; const j = { ...journal() }; const t = Date.now(); const vol = v === 'univers' || v === 'sol';
  for (const i of ids) { const o = j[i]; j[i] = o ? { ...o, n: o.n + Number(vol), u: vol ? t : o.u } : { t, v, n: Number(vol), u: t }; }
  write('journal', j);
}
export function spot(ids: string[], v: Escale = 'jeu') {
  const s = seen();
  const fresh = [...new Set(ids)].filter((i) => !s[i]);
  if (fresh.length) escale(fresh.filter((i) => !journal()[i]), v);
  if (fresh.length) write('seen', { ...s, ...Object.fromEntries(fresh.map((i) => [i, todayKey()])) });
  const n = Object.keys(s).length + fresh.length;
  if (n >= 25) unlock('seen25');
  if (n >= 75) unlock('seen75');
  if (n >= ASTRES.length) unlock('seenall');
}
/** Niveau atteint pour chaque astre en voyage : 1 découvert, 2 étudié, 3 maîtrisé. */
export const levels = (): Record<string, number> => read('levels', {});
export const RANKS = [L('Observateur', 'Observer'), L('Cadet', 'Cadet'), L('Pilote d’essai', 'Test pilot'), L('Astronaute', 'Astronaut'), L('Commandant de bord', 'Flight commander'), L('Directeur de vol', 'Flight director'), L('Astrophysicien', 'Astrophysicist'), L('Prix Nobel', 'Nobel laureate')];
export const STEPS = [0, 300, 900, 2000, 4000, 7500, 13000, 22000];
export function rank() {
  const s = score();
  const i = STEPS.filter((x) => s >= x).length - 1;
  return { i, name: RANKS[i], from: STEPS[i], to: STEPS[i + 1] ?? null, score: s };
}

/* ---------- Série de jours ---------- */
export interface Days {
  last: string;
  n: number;
  best: number;
  /** Jokers en réserve : chacun rattrape un jour manqué. */
  jokers: number;
  saved: string[];
  /** Cadeaux gagnés et pas encore ouverts (3, 7 ou 30). */
  gifts: number[];
}
export const MAX_JOKERS = 2;
const serial = (k: string) => Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8))) / 86_400_000;
const shift = (k: string, d: number) => new Date((serial(k) + d) * 86_400_000).toISOString().slice(0, 10);
export const playedOn = (k: string) => read<string[]>(`played:${k}`, []).length > 0;
export function days(): Days {
  const d = read<Days | null>('days', null);
  if (d) return d;
  // Première lecture : les jours déjà joués comptent.
  const today = todayKey();
  const last = playedOn(today) ? today : shift(today, -1);
  let n = 0;
  while (playedOn(shift(last, -n))) n++;
  return { last: n ? last : '', n, best: n, jokers: 1, saved: [], gifts: [] };
}
/** Longueur de la série en cours, zéro si elle est perdue. */
export function streak(): number {
  const d = days();
  return d.last && serial(todayKey()) - serial(d.last) <= 1 + d.jokers ? d.n : 0;
}
export function touchDay() {
  const today = todayKey();
  const d = days();
  if (d.last === today && read('days', null)) return;
  const away = d.last ? serial(today) - serial(d.last) : 99;
  if (away > 0) {
    const missed = away - 1;
    if (missed > 0 && missed <= d.jokers) {
      d.jokers -= missed;
      for (let i = 1; i <= missed; i++) d.saved = [...d.saved, shift(d.last, i)].slice(-40);
    } else if (missed > 0) d.n = 0;
    d.n++;
    const step = ((d.n - 1) % 30) + 1;
    if ([3, 7, 30].includes(step)) d.gifts = [...d.gifts, step];
    if (d.n % 7 === 0) d.jokers = Math.min(MAX_JOKERS, d.jokers + 1);
  }
  d.last = today;
  d.best = Math.max(d.best, d.n);
  write('days', d);
  if (d.n >= 7) unlock('day7');
  if (d.n >= 30) unlock('day30');
}

/* ---------- Défis du jour ---------- */
export const loadDaily = <T,>(m: ModeKey): T | null => read<T | null>(`day:${m}:${playKey()}`, null);
export const saveDaily = (m: ModeKey, s: unknown) => write(`day:${m}:${playKey()}`, s);
export const dailyDone = (m: ModeKey, date = todayKey()): boolean => !!read<{ done?: boolean } | null>(`day:${m}:${date}`, null)?.done;

/* ---------- Ordres de mission : trois par jour ---------- */
export interface Task { id: string; text: string; goal: number; pay: number; test: (r: ResultInput) => number }
const SKILL: ModeKey[] = ['alunissage', 'asteroides', 'orbite', 'amarrage', 'horizon', 'houston', 'meteores'];
const SCALE: ModeKey[] = ['plusgrand', 'rangement', 'louche', 'balance', 'trajets', 'bataille'];
const ARCADE: ModeKey[] = ['fusion', 'comete', 'debris', 'etages', 'mot', 'bouclier'];
const PAST: ModeKey[] = ['vraifou', 'frise', 'quisuisje', 'annee', 'ombres', 'avant'];
const is = (l: ModeKey[]) => (r: ResultInput) => (l.includes(r.mode) ? 1 : 0);
const TASKS: Task[] = [
  { id: 'win3', text: L('Gagne 3 parties', 'Win 3 games'), goal: 3, pay: 90, test: (r) => (r.won ? 1 : 0) },
  { id: 'spot5', text: L('Repère 5 nouveaux astres', 'Spot 5 new objects'), goal: 5, pay: 110, test: (r) => (r.found ?? []).filter((c) => !seen()[c]).length },
  { id: 'skill2', text: L('Joue 2 jeux d’adresse', 'Play 2 skill games'), goal: 2, pay: 80, test: is(SKILL) },
  { id: 'scale2', text: L('Joue 2 jeux de grandeurs', 'Play 2 games of scale'), goal: 2, pay: 80, test: is(SCALE) },
  { id: 'past2', text: L('Joue 2 jeux de conquête spatiale', 'Play 2 space history games'), goal: 2, pay: 80, test: is(PAST) },
  { id: 'pts250', text: L('Gagne 250 points', 'Earn 250 points'), goal: 250, pay: 100, test: (r) => r.points },
  { id: 'day3', text: L('Termine 3 défis du jour', 'Finish 3 daily challenges'), goal: 3, pay: 100, test: (r) => (r.daily ? 1 : 0) },
  { id: 'trip2', text: L('Découvre ou étudie 2 astres en voyage', 'Discover or study 2 objects on your journey'), goal: 2, pay: 90, test: (r) => (r.mode === 'galaxie' && r.won ? 1 : 0) },
  { id: 'con2', text: L('Allume 2 constellations', 'Light up 2 constellations'), goal: 2, pay: 90, test: (r) => (r.mode === 'constellations' && r.won ? 1 : 0) },
  { id: 'arcade2', text: L('Joue 2 jeux d’arcade', 'Play 2 arcade games'), goal: 2, pay: 80, test: is(ARCADE) },
  { id: 'exp', text: L('Termine une expédition, gagnée ou non', 'Finish an expedition, won or lost'), goal: 1, pay: 110, test: is(['expedition']) },
  { id: 'fly', text: L('Réussis une mission spatiale', 'Fly a space mission'), goal: 1, pay: 70, test: is(['fusee']) },
  { id: 'race', text: L('Termine une course au fantôme', 'Finish a ghost race'), goal: 1, pay: 80, test: is(['course']) },
  { id: 'four', text: L('Joue à 4 jeux différents', 'Play 4 different games'), goal: 4, pay: 110, test: (r) => (read<string[]>(`played:${todayKey()}`, []).includes(r.mode) ? 0 : 1) },
];
export function todayTasks() {
  const list = shuffle(TASKS, mulberry32(hashString(`apogee-missions-${todayKey()}`))).slice(0, 3);
  const s = read<{ got: number[]; paid: boolean[] }>(`tasks:${todayKey()}`, { got: [0, 0, 0], paid: [false, false, false] });
  return list.map((t, i) => ({ ...t, got: Math.min(t.goal, s.got[i]), paid: s.paid[i] }));
}
export function payTask(i: number): number {
  const t = todayTasks()[i];
  if (t.paid || t.got < t.goal) return 0;
  const s = read(`tasks:${todayKey()}`, { got: [0, 0, 0], paid: [false, false, false] });
  s.paid[i] = true;
  write(`tasks:${todayKey()}`, s);
  addEclats(t.pay);
  return t.pay;
}

/* ---------- Ravitaillement du jour ---------- */
export const SUPPLY = [40, 55, 70, 90, 110, 135, 200];
export function supply() {
  const s = read('supply', { day: '', n: 0 });
  const on = s.day === yesterdayKey() || s.day === todayKey();
  return { open: s.day === todayKey(), n: on ? s.n : 0 };
}
export function openSupply(): number {
  const m = supply();
  if (m.open) return 0;
  const n = (m.n % 7) + 1;
  write('supply', { day: todayKey(), n });
  addEclats(SUPPLY[n - 1]);
  if (n === 7) unlock('supply7');
  return SUPPLY[n - 1];
}
/** Du neuf au centre de contrôle : colis du jour, mission à encaisser, cadeau de série. */
export const hubNews = () => (supply().open ? 0 : 1) + todayTasks().filter((t) => !t.paid && t.got >= t.goal).length + days().gifts.length;

/* ---------- Succès ---------- */
export interface Feat {
  id: string;
  name: string;
  text: string;
  secret?: boolean;
  /** Éclats offerts. Quarante, sauf pour les plus longs. */
  pay?: number;
  /** Simple annonce : ce n'est pas un succès. */
  note?: boolean;
}
const f = (id: string, name: string, text: string, secret?: boolean, pay?: number): Feat => ({ id, name, text, secret, pay });
const g = (id: string, name: string, text: string, pay = 40): Feat => ({ id, name, text, pay });
export const FEATS: Feat[] = [
  f('first', L('Contact', 'Ignition'), L('Gagner une partie.', 'Win a game.')),
  f('ten', L('Mise à feu', 'Lift-off'), L('Gagner 10 parties.', 'Win 10 games.')),
  f('fifty', L('Vitesse de libération', 'Escape velocity'), L('Gagner 50 parties.', 'Win 50 games.')),
  f('w200', L('Vétéran de l’espace', 'Space veteran'), L('Gagner 200 parties.', 'Win 200 games.')),
  f('combo5', L('Réaction en chaîne', 'Chain reaction'), L('Gagner 5 parties d’affilée.', 'Win 5 games in a row.')),
  f('combo15', L('Supernova', 'Supernova'), L('Gagner 15 parties d’affilée.', 'Win 15 games in a row.')),
  f('st3', L('Orbite stable', 'Stable orbit'), L('Gagner un même défi 3 jours de suite.', 'Win the same challenge 3 days in a row.')),
  f('st7', L('Semaine de garde', 'A week on watch'), L('Gagner un même défi 7 jours de suite.', 'Win the same challenge 7 days in a row.')),
  f('all', L('Journée pleine', 'Full day'), L('Terminer tous les défis d’une même journée.', 'Finish every challenge in one day.')),
  f('day7', L('Balise allumée', 'Beacon lit'), L('Jouer 7 jours de suite.', 'Play 7 days in a row.')),
  f('day30', L('Un mois en orbite', 'A month in orbit'), L('Jouer 30 jours de suite.', 'Play 30 days in a row.')),
  f('seen25', L('Premières observations', 'First sightings'), L('Repérer 25 astres.', 'Spot 25 objects.')),
  f('seen75', L('Œil de lynx', 'Eagle eye'), L('Repérer 75 astres.', 'Spot 75 objects.')),
  f('seenall', L('Catalogue complet', 'Complete catalogue'), L('Repérer tous les astres.', 'Spot every object.')),
  f('trip1', L('Un petit pas', 'One small step'), L('Découvrir un premier astre en voyage.', 'Discover a first object on your journey.')),
  f('trip25', L('Grand voyageur', 'Seasoned traveller'), L('Découvrir 25 astres en voyage.', 'Discover 25 objects on your journey.')),
  f('trip64', L('Soixante-quatre escales', 'Sixty-four stops'), L('Découvrir 64 astres en voyage.', 'Discover 64 objects on your journey.')),
  f('tripall', L('Plus rien à découvrir', 'Nothing left to find'), L('Découvrir tous les astres en voyage.', 'Discover every object on your journey.')),
  f('gold10', L('Spécialiste', 'Specialist'), L('Maîtriser 10 astres.', 'Master 10 objects.')),
  f('gold64', L('Astronome royal', 'Astronomer Royal'), L('Maîtriser 64 astres.', 'Master 64 objects.')),
  f('goldall', L('L’Univers par cœur', 'The Universe by heart'), L('Maîtriser tous les astres.', 'Master every object.')),
  f('zone1', L('Quartier exploré', 'Local area explored'), L('Découvrir tous les astres d’une région.', 'Discover every object in a region.')),
  f('zone9', L('Neuf régions', 'Nine regions'), L('Découvrir tous les astres des neuf régions.', 'Discover every object in all nine regions.')),
  f('system', L('Tour du propriétaire', 'Around the neighbourhood'), L('Découvrir les huit planètes du Système solaire.', 'Discover the eight planets of the Solar System.')),
  f('ton', L('Le plus massif', 'The most massive'), L('Découvrir TON 618.', 'Discover TON 618.')),
  f('light', L('Première lumière', 'First light'), L('Découvrir le fond diffus cosmologique.', 'Discover the cosmic microwave background.')),
  f('part1', L('Premier boulon', 'First bolt'), L('Améliorer une pièce de la fusée.', 'Upgrade a rocket part.')),
  f('p10', L('Fusée-sonde', 'Sounding rocket'), L('Atteindre 10 de puissance.', 'Reach 10 power.')),
  f('p25', L('Lanceur lourd', 'Heavy lifter'), L('Atteindre 25 de puissance.', 'Reach 25 power.')),
  f('p40', L('Programme d’élite', 'Elite programme'), L('Atteindre 40 de puissance.', 'Reach 40 power.')),
  f('p84', L('Programme complet', 'Complete programme'), L('Pousser les sept pièces au maximum.', 'Max out all seven parts.')),
  f('tech1', L('Bureau d’études', 'Design office'), L('Mettre au point une première technique à l’atelier.', 'Develop a first technique in the workshop.')),
  f('techall', L('Rien n’est impossible', 'Nothing is impossible'), L('Mettre au point toutes les techniques de l’atelier.', 'Develop every workshop technique.')),
  f('fly1', L('Trois, deux, un', 'Three, two, one'), L('Réussir une première mission.', 'Fly your first mission.')),
  f('perfect', L('Vol parfait', 'Perfect flight'), L('Finir une mission avec une note de 95 ou plus.', 'Finish a mission rated 95 or better.')),
  f('mis5', L('Programme spatial', 'Space programme'), L('Réussir cinq missions.', 'Fly five missions.')),
  f('interpl', L('Entre deux mondes', 'Between two worlds'), L('Rejoindre une autre planète ou un astéroïde.', 'Reach another planet or an asteroid.')),
  f('misall', L('Tout l’Univers connu', 'The whole known Universe'), L('Réussir toutes les missions.', 'Fly every mission.')),
  f('base1', L('Premier toit', 'First roof'), L('Construire un premier bâtiment, dans n’importe quelle base.', 'Put up a first building in any base.')),
  f('baseall', L('Petite ville rouge', 'Little red town'), L('Construire les huit bâtiments d’une même base.', 'Build all eight buildings of one base.')),
  f('basemax', L('Capitale de Mars', 'Capital of Mars'), L('Pousser au maximum les huit bâtiments d’une base.', 'Max out all eight buildings of one base.')),
  f('crate10', L('Livraison express', 'Special delivery'), L('Récupérer 10 caisses près des bases.', 'Collect 10 crates near the bases.')),
  f('con1', L('Relier les points', 'Join the dots'), L('Allumer une constellation.', 'Light up a constellation.')),
  f('con13', L('Treize signes', 'Thirteen signs'), L('Allumer tout le zodiaque, Ophiuchus compris.', 'Light up the whole zodiac, Ophiuchus included.')),
  f('con44', L('La moitié du ciel', 'Half the sky'), L('Allumer 44 constellations.', 'Light up 44 constellations.')),
  f('con88', L('Voûte céleste', 'Celestial vault'), L('Allumer les 88 constellations.', 'Light up all 88 constellations.')),
  f('conpure', L('Main sûre', 'Steady hand'), L('Dessiner sans erreur une constellation d’au moins 15 traits.', 'Draw a constellation of 15 lines or more without a mistake.')),
  f('one', L('Coup de génie', 'Stroke of genius'), L('Trouver l’astre mystère en deux essais ou moins.', 'Find the mystery object in two guesses or fewer.')),
  f('zoom', L('Œil du télescope', 'Telescope eye'), L('Reconnaître un gros plan au premier essai.', 'Name a close-up on the first guess.')),
  f('sonar3', L('Oreille absolue', 'Perfect pitch'), L('Trouver la cible du sonar en trois échos.', 'Find the sonar target in three pings.')),
  f('fig10', L('Lecteur du ciel', 'Sky reader'), L('Faire 10 sur 10 aux constellations.', 'Score 10 out of 10 in constellations.')),
  f('pairs', L('Mémoire vive', 'Total recall'), L('Finir les paires en 14 coups ou moins.', 'Finish the pairs in 14 moves or fewer.')),
  f('true10', L('Détecteur de mensonges', 'Lie detector'), L('Faire 10 sur 10 à Vrai ou faux.', 'Score 10 out of 10 in True or false.')),
  f('line', L('Machine à remonter le temps', 'Time machine'), L('Finir la frise sans erreur.', 'Finish the timeline without a mistake.')),
  f('who10', L('Panthéon', 'Hall of fame'), L('Faire 10 sur 10 à Qui suis-je ?', 'Score 10 out of 10 in Who am I?')),
  f('year', L('À l’année près', 'To the year'), L('Tomber pile sur l’année d’une mission.', 'Hit the exact year of a mission.')),
  f('land', L('L’Aigle a atterri', 'The Eagle has landed'), L('Se poser à moins de 1 m/s.', 'Touch down at under 1 m/s.')),
  f('land6', L('Pilote d’essai', 'Test pilot'), L('Se poser sur les six mondes.', 'Land on all six worlds.')),
  f('rocks', L('Mille kilomètres', 'A thousand miles'), L('Tenir 60 secondes dans les astéroïdes.', 'Survive 60 seconds among the asteroids.')),
  f('orbit', L('Assistance gravitationnelle', 'Gravity assist'), L('Finir les 5 niveaux d’Assistance gravitationnelle.', 'Clear all 5 Gravity assist levels.')),
  f('optique', L('Lumière pliée', 'Bent light'), L('Couper la courbure de la lumière autour d’un trou noir.', 'Switch off the bending of light around a black hole.')),
  f('dock6', L('Six degrés de liberté', 'Six degrees of freedom'), L('S’amarrer en réglant aussi l’orientation de la capsule.', 'Dock while also steering the capsule’s attitude.')),
  f('dock', L('Tout en douceur', 'Gently does it'), L('S’amarrer du premier coup.', 'Dock on the first approach.')),
  f('edge', L('Dernière orbite', 'Last orbit'), L('S’arrêter à moins de 2 % de l’horizon d’un trou noir.', 'Stop within 2% of a black hole’s horizon.')),
  f('simon', L('Houston, bien reçu', 'Houston, copy that'), L('Répéter une séquence de 10 tons.', 'Repeat a sequence of 10 tones.')),
  f('wish', L('Trente vœux', 'Thirty wishes'), L('Attraper 30 étoiles filantes en une partie.', 'Catch 30 shooting stars in one game.')),
  f('more15', L('Sens de la démesure', 'Sense of scale'), L('Enchaîner 15 bonnes réponses à Comparaison.', 'Get 15 in a row in Comparison.')),
  f('guess', L('Calcul de Fermi', 'Fermi estimate'), L('Tomber à moins de 5 % de la bonne réponse.', 'Guess within 5% of the right answer.')),
  f('cards', L('Main gagnante', 'Winning hand'), L('Gagner un duel d’astres 5 à 0.', 'Win an object duel 5 to 0.')),
  f('ghost', L('Plus vite que mon ombre', 'Faster than my shadow'), L('Battre son propre fantôme.', 'Beat your own ghost.')),
  f('vertigo', L('Vertige', 'Vertigo'), L('Aller du boulon à l’Univers entier.', 'Travel from a satellite to the whole Universe.')),
  f('iron', L('Cœur de fer', 'Heart of iron'), L('Fabriquer du fer à Fusion.', 'Make iron in Fusion.')),
  f('nova', L('Poussière d’étoiles', 'Stardust'), L('Déclencher une supernova à Fusion.', 'Set off a supernova in Fusion.')),
  f('tail', L('Longue traîne', 'Long tail'), L('Avaler 30 glaçons à Comète.', 'Swallow 30 ice chunks in Comet.')),
  f('clean', L('Éboueur de l’espace', 'Space sweeper'), L('Nettoyer un champ de débris en moins de 90 secondes.', 'Clear a debris field in under 90 seconds.')),
  f('tower', L('Vers les étoiles', 'To the stars'), L('Empiler 25 étages.', 'Stack 25 stages.')),
  f('word2', L('Télépathe', 'Mind reader'), L('Trouver le mot secret en deux essais.', 'Find the secret word in two guesses.')),
  f('wave8', L('Gardien de la Terre', 'Guardian of Earth'), L('Repousser 8 vagues à Bouclier.', 'Hold off 8 waves in Shield.')),
  f('exp1', L('Retour d’expédition', 'Back from the deep'), L('Gagner une expédition.', 'Win an expedition.')),
  f('exp5', L('Capitaine au long cours', 'Deep-space captain'), L('Gagner une expédition au palier 5.', 'Win an expedition at tier 5.')),
  f('expfull', L('Sans une égratignure', 'Not a scratch'), L('Gagner une expédition sans perdre un système.', 'Win an expedition without losing a system.')),
  f('album40', L('Colleur d’images', 'Sticker fan'), L('Coller 40 vignettes dans l’album.', 'Collect 40 stickers.')),
  f('album96', L('Page après page', 'Page after page'), L('Coller 96 vignettes dans l’album.', 'Collect 96 stickers.')),
  f('albumall', L('Album complet', 'Full album'), L('Coller toutes les vignettes.', 'Collect every sticker.')),
  f('leg1', L('Reflet d’or', 'Golden glint'), L('Tirer une vignette légendaire.', 'Pull a legendary sticker.')),
  f('gold1', L('Édition dorée', 'Gold edition'), L('Tirer une vignette en version dorée.', 'Pull a gold version of a sticker.')),
  f('crew1', L('Paré à embarquer', 'Ready to board'), L('Recruter un premier équipier.', 'Recruit a first crew member.')),
  f('crewall', L('L’arche', 'The ark'), L('Recruter tout l’équipage.', 'Recruit the whole crew.')),
  f('probe1', L('Carte postale', 'Postcard'), L('Récupérer une première sonde.', 'Recover a first probe.')),
  f('probe25', L('Agence spatiale', 'Space agency'), L('Récupérer 25 sondes.', 'Recover 25 probes.')),
  f('boss1', L('Première publication', 'First paper'), L('Terminer une campagne d’observation.', 'Complete an observing campaign.')),
  f('boss4', L('Auteur principal', 'Lead author'), L('Terminer 4 campagnes d’observation.', 'Complete 4 observing campaigns.')),
  f('med10', L('Collectionneur de médailles', 'Medal collector'), L('Obtenir une médaille à 10 jeux.', 'Earn a medal in 10 games.')),
  f('medgold', L('Cinq fois en or', 'Five times gold'), L('Obtenir l’or à 5 jeux.', 'Earn gold in 5 games.')),
  f('medall', L('Touche-à-tout', 'Jack of all trades'), L('Obtenir une médaille à tous les jeux.', 'Earn a medal in every game.')),
  f('comet1', L('Fais un vœu', 'Make a wish'), L('Attraper une comète dorée.', 'Catch a golden comet.')),
  f('comet20', L('Chasseur de comètes', 'Comet hunter'), L('Attraper 20 comètes dorées.', 'Catch 20 golden comets.')),
  f('gen2', L('Nouvelle génération', 'Next generation'), L('Construire une deuxième fusée.', 'Build a second rocket.')),
  f('shop1', L('Boutique souvenir', 'Gift shop'), L('Faire un premier achat.', 'Make a first purchase.')),
  f('jackpot', L('Alignement des planètes', 'The planets align'), L('Tomber sur le gros lot de la roue.', 'Hit the jackpot on the wheel.')),
  f('season', L('Voyage de saison', 'Seasonal trip'), L('Ouvrir tous les cadeaux d’une saison.', 'Open every gift of a season.')),
  f('supply7', L('Ravitaillement régulier', 'Regular supplies'), L('Ouvrir le ravitaillement 7 jours de suite.', 'Open the supply drop 7 days in a row.')),
  f('music', L('Salon lunaire', 'Lunar lounge'), L('Lancer la musique.', 'Start the music.')),
  f('backup', L('Boîte noire', 'Black box'), L('Enregistrer une sauvegarde.', 'Save a backup.')),
  f('echelle', L('Sans commune mesure', 'Out of all proportion'), L('Comparer un rocher de moins d’un kilomètre et un trou noir.', 'Compare a rock under a kilometre wide with a black hole.')),
  f('guide', L('Guide de surface', 'Surface guide'), L('Observer 30 endroits précis sur les mondes du Système solaire.', 'Look at 30 specific places on the worlds of the Solar System.')),
  f('visite', L('Suivez le guide', 'Follow the guide'), L('Terminer une visite guidée de l’Univers.', 'Finish a guided tour of the Universe.')),
  f('visite6', L('Habitué du circuit', 'Tour regular'), L('Terminer 6 visites guidées.', 'Finish 6 guided tours.')),
  f('visites', L('Guide conférencier', 'Tour guide'), L('Terminer les 31 visites guidées.', 'Finish all 31 guided tours.')),
  f('guide2', L('Cartographe', 'Cartographer'), L('Observer 100 endroits précis sur les mondes du Système solaire.', 'Look at 100 specific places on the worlds of the Solar System.')),
  f('uni10', L('Voyageur', 'Traveller'), L('Rejoindre dix endroits dans l’Univers en 3D.', 'Reach ten places in the 3D Universe.')),
  f('recul', L('Le grand recul', 'The great pull-back'), L('Reculer de la Terre jusqu’à la limite de l’Univers observable.', 'Pull back from Earth to the edge of the observable Universe.')),
  f('sol20', L('Arpenteur', 'Surveyor'), L('Se poser sur vingt mondes de l’Univers en 3D.', 'Stand on twenty worlds of the 3D Universe.')),
  f('bond', L('Un bond de géant', 'A giant leap'), L('Sauter à plus de cent mètres, d’un simple élan.', 'Jump more than a hundred metres high from a standstill.')),
  f('fuite', L('Vitesse de libération', 'Escape velocity'), L('Quitter un monde en sautant.', 'Leave a world by jumping.')),
  f('sol5', L('Les pieds sur terre', 'Boots on the ground'), L('Se poser sur cinq mondes de l’Univers en 3D.', 'Stand on five worlds of the 3D Universe.')),
  f('ciel8', L('Sans boussole', 'No compass needed'), L('Reconnaître huit mondes sur huit d’après leur ciel.', 'Recognise eight worlds out of eight by their sky.')),
  f('uni75', L('Grand voyageur', 'Great traveller'), L('Rejoindre 75 endroits de l’Univers en 3D.', 'Reach 75 places in the 3D Universe.')),
  f('uniall', L('Partout', 'Everywhere'), L('Rejoindre 250 endroits de l’Univers en 3D.', 'Reach 250 places in the 3D Universe.')),
  f('septmin', L('Sept minutes', 'Seven minutes'), L('Poser Curiosity toi-même.', 'Land Curiosity yourself.')),
  f('enquete', L('Affaire ouverte', 'Case still open'), L('Conclure l’enquête sur la vie passée de Mars.', 'Conclude the investigation into past life on Mars.')),
  f('rigueur', L('Rigueur scientifique', 'Scientific rigour'), L('Lire juste du premier coup les six pistes de Mars.', 'Read all six Mars leads right the first time.')),
  f('guidee', L('Bien parti', 'Off to a good start'), L('Terminer la première partie guidée.', 'Finish the guided start.')),
  f('sortie', L('Veille de Noël', 'Christmas Eve'), L('Remplacer la pompe de la Station en scaphandre.', 'Replace the Station’s pump in a spacesuit.')),
  f('safer', L('Sans les mains', 'Hands off'), L('S’éloigner de plus de 12 mètres de la Station, puis rattraper la rampe.', 'Drift more than 12 metres from the Station, then grab the rail again.')),
  f('huygens', L('Au bout du système solaire', 'The far shore'), L('Poser Huygens sur Titan toi-même.', 'Land Huygens on Titan yourself.')),
  f('helico', L('Frères Wright', 'Wright brothers'), L('Finir la traversée d’Ingenuity jusqu’au delta.', 'Finish Ingenuity’s crossing to the delta.')),
  f('roverlune', L('Sur les traces de Cernan', 'In Cernan’s tracks'), L('Finir la traversée lunaire en rover.', 'Finish the lunar rover traverse.')),
  f('rovermars', L('Géologue de terrain', 'Field geologist'), L('Rejoindre les quatre sites de Curiosity.', 'Reach Curiosity’s four sites.')),
  f('aigle', L('L’Aigle s’est posé', 'The Eagle has landed'), L('Réussir la descente d’Apollo 11 depuis le cockpit.', 'Complete the Apollo 11 descent from the cockpit.')),
  f('sangfroid', L('Sang-froid', 'Nerves of steel'), L('Poser le module lunaire à moins de 0,6 m/s.', 'Land the lunar module at under 0.6 m/s.')),
  f('froles', L('Ça passe', 'Near misses'), L('Suivre cinq astéroïdes différents au plus près de la Terre.', 'Follow five different asteroids at their closest to Earth.')),
  f('apophis', L('Vendredi 13', 'Friday the 13th'), L('Être là quand Apophis passe sous les satellites de télévision.', 'Be there when Apophis passes below the TV satellites.')),
  f('eclipse', L('Midi, la nuit', 'Night at noon'), L('Vivre une éclipse totale de Soleil en entier.', 'Live through a whole total solar eclipse.')),
  f('eclipses4', L('Chasseur d’ombre', 'Shadow chaser'), L('Voir la totalité depuis les quatre villes.', 'See totality from all four cities.')),
  f('andromede', L('Deux ne font qu’une', 'Two become one'), L('Mener la Voie lactée et Andromède jusqu’à leur fusion.', 'Take the Milky Way and Andromeda all the way to their merger.')),
  f('manque', L('Raté de peu', 'Just missed'), L('Trouver une trajectoire où les deux galaxies s’évitent.', 'Find a path where the two galaxies miss each other.')),
  f('chicxulub', L('Fin d’un monde', 'End of an era'), L('Provoquer un cratère de plus de 100 km.', 'Cause a crater more than 100 km wide.')),
  f('maree', L('Spaghettis', 'Spaghettified'), L('Voir un trou noir déchiqueter un astre.', 'Watch a black hole tear a body apart.')),
  f('architecte', L('Architecte', 'Architect'), L('Réunir dix astres dans le bac à sable.', 'Bring ten bodies together in the sandbox.')),
  f('effondre', L('Point de non-retour', 'Point of no return'), L('Suivre une étoile jusqu’au trou noir.', 'Follow a star all the way to a black hole.')),
  f('futur', L('Dans 7 milliards d’années', 'In 7 billion years'), L('Voir la fin du Soleil.', 'See the end of the Sun.')),
  f('rendezvous', L('Rendez-vous', 'Rendezvous'), L('Préparer un passage de la Station.', 'Plan a pass of the Station.')),
  f('planetes', L('Le tour des planètes', 'Planet round'), L('Viser cinq astres dans le ciel de ce soir.', 'Aim at five bodies in tonight’s sky.')),
  // Paliers du catalogue élargi.
  g('seen150', L('Observateur infatigable', 'Tireless observer'), L('Repérer 150 astres.', 'Spot 150 objects.'), 80),
  g('seen250', L('Catalogue vivant', 'Living catalogue'), L('Repérer 250 astres.', 'Spot 250 objects.'), 150),
  g('trip128', L('Au long cours', 'The long haul'), L('Découvrir 128 astres en voyage.', 'Discover 128 objects on your journey.'), 80),
  g('trip250', L('Explorateur au long cours', 'Lifelong explorer'), L('Découvrir 250 astres en voyage.', 'Discover 250 objects on your journey.'), 150),
  g('gold150', L('Chaire d’astronomie', 'Chair of astronomy'), L('Maîtriser 150 astres.', 'Master 150 objects.'), 150),
  g('album200', L('Deux cents vignettes', 'Two hundred stickers'), L('Coller 200 vignettes dans l’album.', 'Collect 200 stickers.'), 100),
  // Une famille d'astres après l'autre.
  g('f-moon', L('Chasseur de lunes', 'Moon hunter'), L('Repérer 20 lunes.', 'Spot 20 moons.')),
  g('f-dwarf', L('Aux marges du système', 'On the fringes'), L('Repérer 8 planètes naines.', 'Spot 8 dwarf planets.')),
  g('f-asteroid', L('Prospecteur', 'Prospector'), L('Repérer 15 astéroïdes.', 'Spot 15 asteroids.')),
  g('f-comet', L('Queues de comètes', 'Comet tails'), L('Repérer 8 comètes.', 'Spot 8 comets.')),
  g('f-star', L('Classe spectrale', 'Spectral class'), L('Repérer 30 étoiles.', 'Spot 30 stars.')),
  g('f-exo', L('Cartographe d’exoplanètes', 'Exoplanet mapper'), L('Repérer 30 exoplanètes.', 'Spot 30 exoplanets.')),
  g('f-nebula', L('Pouponnières et linceuls', 'Cradles and shrouds'), L('Repérer 25 nébuleuses.', 'Spot 25 nebulae.')),
  g('f-cluster', L('Foules d’étoiles', 'Crowds of stars'), L('Repérer 10 amas d’étoiles.', 'Spot 10 star clusters.')),
  g('f-hole', L('Au bord de l’horizon', 'On the edge of the horizon'), L('Repérer 20 trous noirs.', 'Spot 20 black holes.')),
  g('f-dead', L('Gardien de phares', 'Lighthouse keeper'), L('Repérer 20 étoiles mortes.', 'Spot 20 dead stars.')),
  g('f-galaxy', L('Univers-îles', 'Island universes'), L('Repérer 30 galaxies.', 'Spot 30 galaxies.')),
  // L'Univers en 3D.
  g('uni30', L('Carnet de vol', 'Flight log'), L('Rejoindre 30 endroits de l’Univers en 3D.', 'Reach 30 places in the 3D Universe.')),
  g('uni150', L('Pilote de ligne', 'Airline pilot'), L('Rejoindre 150 endroits de l’Univers en 3D.', 'Reach 150 places in the 3D Universe.'), 80),
  g('uni400', L('Presque partout', 'Almost everywhere'), L('Rejoindre 400 endroits de l’Univers en 3D.', 'Reach 400 places in the 3D Universe.'), 200),
  g('guide3', L('Atlas des sols', 'Atlas of grounds'), L('Observer 250 endroits précis sur les mondes du Système solaire.', 'Look at 250 specific places on the worlds of the Solar System.'), 150),
  g('sol50', L('Cinquante horizons', 'Fifty horizons'), L('Se poser sur cinquante mondes.', 'Stand on fifty worlds.'), 100),
  g('retour5', L('Habitué des lieux', 'A regular'), L('Revenir cinq fois au même endroit en 3D.', 'Return to the same 3D place five times.')),
  g('baselune', L('Les pieds dans la poussière', 'Boots in the dust'), L('Construire un bâtiment sur la Lune.', 'Put up a building on the Moon.')),
  f('labo1', L('Blouse blanche', 'Lab coat'), L('Ouvrir le laboratoire.', 'Open the laboratory.')),
  g('lab10', L('Dix relevés', 'Ten results'), L('Dépouiller 10 analyses au laboratoire.', 'Read 10 results in the lab.')),
  g('lab50', L('Archives de l’Univers', 'Archives of the Universe'), L('Dépouiller 50 analyses au laboratoire.', 'Read 50 results in the lab.'), 200),
  g('labsol', L('Géologue de terrain', 'Field geologist'), L('Analyser le sol de 5 mondes différents.', 'Analyse the ground of 5 different worlds.')),
  g('labexport', L('Publier ses résultats', 'Publish your results'), L('Télécharger ses relevés de laboratoire.', 'Download your lab results.')),
  g('basedeux', L('Deux avant-postes', 'Two outposts'), L('Construire les huit bâtiments sur Mars et sur la Lune.', 'Put up all eight buildings on Mars and on the Moon.'), 200),
  g('basefonde', L('Expédition fondatrice', 'Founding expedition'), L('Fonder une base sur Mercure, Callisto ou Titan.', 'Found a base on Mercury, Callisto or Titan.'), 80),
  g('basecinq', L('Cinq mondes habités', 'Five inhabited worlds'), L('Tenir une base sur chacun des cinq mondes.', 'Hold a base on each of the five worlds.'), 200),
  g('base40', L('Quarante chantiers', 'Forty building sites'), L('Construire les huit bâtiments dans les cinq bases.', 'Put up all eight buildings in all five bases.'), 300),
  g('baseequip', L('Du matériel sérieux', 'Serious kit'), L('Installer un premier équipement dans une base.', 'Install a first piece of equipment in a base.')),
  g('baseequip8', L('Base tout équipée', 'Fully equipped'), L('Installer les huit équipements d’une même base.', 'Install all eight pieces of equipment in one base.'), 200),
  g('baseligne', L('Ligne régulière', 'Regular service'), L('Ravitailler une base depuis une autre.', 'Supply one base from another.'), 80),
  g('basepanne', L('Tout le monde dehors', 'All hands outside'), L('Envoyer une équipe régler un incident.', 'Send a team out to fix an incident.')),
  g('cherche', L('Raccourci', 'Shortcut'), L('Trouver un astre avec la recherche rapide.', 'Find an object with quick search.')),
  // Missions et chapitres.
  g('mis10', L('Dix lancements', 'Ten launches'), L('Réussir dix missions.', 'Fly ten missions.'), 80),
  g('chap1', L('Chapitre clos', 'Chapter closed'), L('Terminer un chapitre d’exploration.', 'Complete an exploration chapter.')),
  g('chap6', L('Demi-programme', 'Half the programme'), L('Terminer six chapitres d’exploration.', 'Complete six exploration chapters.'), 100),
  g('chapall', L('Programme accompli', 'Programme complete'), L('Terminer les quinze chapitres d’exploration.', 'Complete all fifteen exploration chapters.'), 250),
  g('defi1', L('Sans le nom', 'No name given'), L('Réussir un défi de vol.', 'Complete a flight challenge.')),
  g('defi6', L('Navigateur', 'Navigator'), L('Réussir six défis de vol.', 'Complete six flight challenges.'), 80),
  // Rover.
  g('roverdeux', L('Deux mondes, six roues', 'Two worlds, six wheels'), L('Finir les traversées de la Lune et de Mars.', 'Finish both the Moon and Mars traverses.'), 80),
  // Photo, son, carnet, langues.
  g('lampe', L('Marche de nuit', 'Night walk'), L('Allumer sa lampe de casque sur un autre monde.', 'Switch on your helmet lamp on another world.')),
  g('vrai', L('Sur le terrain', 'On the ground'), L('Marcher sur un site réel, mesuré par une sonde.', 'Walk on a real site, measured by a probe.')),
  g('video', L('Sorti en salle', 'Now showing'), L('Enregistrer le film d’une sortie en vidéo.', 'Save the film of an outing as a video.')),
  g('film', L('Séance privée', 'Private screening'), L('Revoir une de ses sorties en film.', 'Watch one of your outings as a film.')),
  g('photo', L('Premier cliché', 'First shot'), L('Enregistrer une photo.', 'Save a photo.')),
  g('photo10', L('Photographe de bord', 'Ship’s photographer'), L('Enregistrer 10 photos.', 'Save 10 photos.')),
  g('photo50', L('Exposition', 'Exhibition'), L('Enregistrer 50 photos.', 'Save 50 photos.'), 100),
  g('sons6', L('Tendre l’oreille', 'Lend an ear'), L('Entendre 6 ambiances différentes dans l’Univers en 3D.', 'Hear 6 different soundscapes in the 3D Universe.')),
  g('sons15', L('Oreille d’or', 'Golden ear'), L('Entendre 15 ambiances différentes dans l’Univers en 3D.', 'Hear 15 different soundscapes in the 3D Universe.'), 80),
  g('pulsars5', L('Section rythmique', 'Rhythm section'), L('Écouter battre 5 pulsars.', 'Listen to 5 pulsars beat.')),
  g('note1', L('Écrit de ma main', 'In my own words'), L('Écrire une note dans le carnet.', 'Write a note in your field notes.')),
  g('note15', L('Journal de bord', 'Ship’s log'), L('Annoter 15 astres.', 'Annotate 15 objects.')),
  g('langues', L('Bilingue', 'Bilingual'), L('Explorer 5 lieux en français et 5 en anglais.', 'Explore 5 places in French and 5 in English.')),
  g('langues25', L('Interprète de bord', 'Ship’s interpreter'), L('Explorer 25 lieux en français et 25 en anglais.', 'Explore 25 places in French and 25 in English.'), 80),
  f('knock', L('Il y a quelqu’un ?', 'Anybody there?'), L('Frapper cinq fois sur le lanceur, à l’atelier.', 'Knock five times on the launcher in the workshop.'), true),
  f('fall', L('Curiosité mal placée', 'Too curious'), L('Tomber dans TON 618.', 'Fall into TON 618.'), true),
];
const toast = new Set<(x: Feat) => void>();
export const onFeat = (fn: (x: Feat) => void) => (toast.add(fn), () => void toast.delete(fn));
/** Annonce brève en bas de l'écran. */
export const announce = (name: string, text: string) => toast.forEach((fn) => fn({ id: `${name}${text}`, name, text, note: true }));
export const feats = (): string[] => read('feats', []);
export function unlock(id: string) {
  const x = FEATS.find((q) => q.id === id);
  if (!x || feats().includes(id)) return;
  write('feats', [...feats(), id]);
  addEclats(x.pay ?? 40);
  toast.forEach((fn) => fn(x));
}

/* ---------- Fin de partie ---------- */
export interface ResultInput {
  mode: ModeKey;
  daily: boolean;
  won: boolean;
  points: number;
  /** Astres vus pendant la partie : ils entrent dans le carnet. */
  found?: string[];
  /** Mesure propre au jeu : série, score ou distance. */
  mark?: number;
}
export const DAILY: ModeKey[] = ['mystere', 'grosplan', 'hublot', 'indices', 'sonar', 'figures', 'quelciel', 'intrus', 'vraifou', 'frise', 'quisuisje', 'annee', 'ombres', 'rangement', 'louche', 'balance', 'trajets', 'mot', 'debris'];
const after = new Set<(r: ResultInput) => void>();
/** Une expérience sans score : elle compte une fois par jour, sans gonfler les séries de victoires. */
export function recordDay(mode: ModeKey) { const cle = `vu:${mode}`; if (read(cle, '') === todayKey()) return; write(cle, todayKey()); recordResult({ mode, daily: false, won: true, points: 5 }); }
/** Appelé après chaque partie enregistrée. */
export const onResult = (fn: (r: ResultInput) => void) => void after.add(fn);
export function recordResult(r: ResultInput) {
  const day = todayKey();
  const s = read(`tasks:${day}`, { got: [0, 0, 0], paid: [false, false, false] });
  todayTasks().forEach((t, i) => (s.got[i] += t.test(r)));
  write(`tasks:${day}`, s);
  write(`played:${day}`, [...new Set([...read<string[]>(`played:${day}`, []), r.mode])]);
  touchDay();

  const m = statOf(r.mode);
  m.played++;
  if (r.won) m.won++;
  m.best = Math.max(m.best, r.mark ?? 0);
  if (r.daily && !isArchive()) {
    m.streak = r.won ? (m.last === yesterdayKey() ? m.streak + 1 : 1) : 0;
    if (r.won) m.last = day;
    m.max = Math.max(m.max, m.streak);
  }
  write('modes', { ...modeStats(), [r.mode]: m });
  write('score', score() + r.points);
  addEclats(r.points);
  spot(r.found ?? [], r.mode === 'galaxie' ? 'atlas' : r.mode === 'fusee' ? 'mission' : 'jeu');

  const wins = Object.values(modeStats()).reduce((a, b) => a + (b?.won ?? 0), 0);
  if (r.won) unlock('first');
  if (wins >= 10) unlock('ten');
  if (wins >= 50) unlock('fifty');
  if (wins >= 200) unlock('w200');
  if (m.streak >= 3) unlock('st3');
  if (m.streak >= 7) unlock('st7');
  if (r.daily && DAILY.every((k) => dailyDone(k) || k === r.mode)) unlock('all');
  after.forEach((fn) => fn(r));
}
