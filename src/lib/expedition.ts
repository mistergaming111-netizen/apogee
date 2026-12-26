import { ASTRE, zoneOf } from './astres';
import { L } from './i18n';
import { claims, duelQuestion, figures, intrus, people, scales, shadows, trial, type Question } from './questions';
import { pick, shuffle } from './random';
import { addEclats, read, recordResult, statOf, unlock, write } from './storage';

/** Une expédition : huit escales au choix, puis une cible à étudier. Tout l'état tient dans la sauvegarde. */
export type Stop = 'signal' | 'danger' | 'epave' | 'comptoir' | 'repos' | 'boss';
export const STOPS: Record<Stop, { name: string; text: string; astre: string }> = {
  signal: { name: L('Signal', 'Signal'), text: L('Une question, un peu d’énergie.', 'One question, some energy.'), astre: 'vela' },
  danger: { name: L('Zone à risque', 'Risk zone'), text: L('Deux questions sans faute, et tu gagnes un équipement.', 'Two questions without a mistake, and you win a piece of gear.'), astre: 'io' },
  epave: { name: L('Panne réelle', 'Real failure'), text: L('Une vraie décision de l’histoire spatiale. À toi de la prendre.', 'A real decision from space history. You make the call.'), astre: 'voyager' },
  comptoir: { name: L('Ravitaillement', 'Resupply'), text: L('Des réparations et du matériel, contre de l’énergie.', 'Repairs and gear, for energy.'), astre: 'iss' },
  repos: { name: L('Orbite d’attente', 'Parking orbit'), text: L('Rétablis un système, ou recharge les batteries.', 'Restore a system, or charge the batteries.'), astre: 'europe' },
  boss: { name: L('La cible', 'The target'), text: L('Une bonne réponse, un relevé. Une erreur, un système perdu.', 'One right answer, one reading. One mistake, one system lost.'), astre: 'ton618' },
};
export type Gear = 'armure' | 'lunette' | 'aimant' | 'coeur' | 'canon' | 'serre' | 'radar' | 'secours' | 'troc' | 'moteur';
export const GEAR: Record<Gear, { name: string; text: string }> = {
  armure: { name: L('Blindage', 'Shielding'), text: L('Absorbe les deux prochaines erreurs.', 'Absorbs the next two mistakes.') },
  lunette: { name: L('Seconde équipe', 'Second team'), text: L('Écarte une mauvaise réponse à chaque question.', 'Rules out one wrong answer on every question.') },
  aimant: { name: L('Grands panneaux solaires', 'Large solar panels'), text: L('Moitié plus d’énergie, partout.', 'Half as much energy again, everywhere.') },
  coeur: { name: L('Système redondant', 'Redundant system'), text: L('Un système de plus au maximum, déjà en marche.', 'One extra system, already running.') },
  canon: { name: L('Télescope de bord', 'Onboard telescope'), text: L('Deux relevés d’avance sur la cible finale.', 'Two readings ahead on the final target.') },
  serre: { name: L('Réparation à distance', 'Remote repair'), text: L('Un système rétabli après chaque zone à risque réussie.', 'One system restored after every risk zone you clear.') },
  radar: { name: L('Radar longue portée', 'Long-range radar'), text: L('Une route de plus à chaque étape.', 'One more route at every stage.') },
  secours: { name: L('Mode sans échec', 'Safe mode'), text: L('Relance la sonde une fois, avec deux systèmes.', 'Restarts the probe once, with two systems.') },
  troc: { name: L('Recyclage', 'Recycling'), text: L('Tout est à moitié prix au ravitaillement.', 'Everything is half price at resupply.') },
  moteur: { name: L('Propulsion ionique', 'Ion drive'), text: L('Permet d’éviter trois questions.', 'Lets you dodge three questions.') },
};
export const LAST = 8;
interface Fx { hp?: number; cr?: number; gear?: boolean }
interface Way { label: string; odds: number; good: string; bad: string; win: Fx; lose: Fx }
/** De vraies pannes, avec ce que les équipes ont vraiment décidé. */
export interface Scene { photo: string; text: string; ways: [Way, Way] }
export const SCENES: Scene[] = [
  { photo: 'voyager', text: L('Novembre 2023. Voyager 1 n’envoie plus que des signaux incohérents. Une puce mémoire est morte, à 24 milliards de kilomètres.', 'November 2023. Voyager 1 is sending nothing but gibberish. A memory chip has died, 24 billion kilometres away.'), ways: [{ label: L('Déplacer le programme dans le reste de la mémoire', 'Move the code to the rest of the memory'), odds: 1, good: L('C’est ce qu’a fait la NASA. Aucun emplacement n’était assez grand : il a fallu découper le code. Les mesures sont revenues en avril 2024.', 'That is what NASA did. No spot was big enough, so the code was cut into pieces. The data came back in April 2024.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }, { label: L('Redémarrer l’ordinateur et attendre', 'Restart the computer and wait'), odds: 0, good: '', bad: L('La puce est morte pour de bon. Chaque essai coûte 45 heures, le temps d’un aller-retour radio.', 'The chip is dead for good. Each attempt costs 45 hours, the time for a radio round trip.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'apollo17', text: L('Avril 1970. Un réservoir d’oxygène d’Apollo 13 vient d’exploser. L’équipage est presque arrivé à la Lune.', 'April 1970. An oxygen tank on Apollo 13 has just exploded. The crew has almost reached the Moon.'), ways: [{ label: L('Faire demi-tour tout de suite avec le moteur principal', 'Turn back at once with the main engine'), odds: 0, good: '', bad: L('Trop risqué : l’explosion a pu abîmer ce moteur. Houston a écarté cette option.', 'Too risky: the blast may have damaged that engine. Houston ruled it out.'), win: {}, lose: { hp: -1 } }, { label: L('Contourner la Lune et revenir avec le module lunaire', 'Swing around the Moon and use the lunar module'), odds: 1, good: L('La gravité de la Lune les a renvoyés vers la Terre. Le module lunaire a servi de canot de sauvetage pendant quatre jours.', 'The Moon’s gravity sent them home. The lunar module served as a lifeboat for four days.'), bad: '', win: { cr: 16, gear: true }, lose: {} }] },
  { photo: 'newhorizons', text: L('4 juillet 2015. New Horizons se tait, dix jours avant de survoler Pluton à 50 000 km/h.', '4 July 2015. New Horizons goes silent, ten days before flying past Pluto at 50,000 km/h.'), ways: [{ label: L('Recharger tous les fichiers et tenir la date', 'Reload every file and keep the date'), odds: 1, good: L('L’ordinateur était seulement surchargé. L’équipe a dormi au bureau trois nuits, et le survol a commencé à l’heure.', 'The computer was simply overloaded. The team slept at the office for three nights, and the flyby started on time.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }, { label: L('Repousser le survol d’une semaine', 'Push the flyby back a week'), odds: 0, good: '', bad: L('Impossible : la sonde n’a pas de quoi freiner. Pluton passe une seule fois.', 'Impossible: the probe cannot brake. Pluto goes by only once.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'itokawa', text: L('Novembre 2009. Les moteurs ioniques de Hayabusa sont usés un par un. La sonde rapporte de la poussière d’astéroïde.', 'November 2009. Hayabusa’s ion engines have worn out one by one. The probe is carrying asteroid dust home.'), ways: [{ label: L('Relier la moitié saine de deux moteurs en panne', 'Join the healthy halves of two broken engines'), odds: 1, good: L('Un ingénieur avait prévu un petit composant pour cela, au cas où. Les grains sont arrivés sur Terre en juin 2010.', 'One engineer had added a small component for this, just in case. The grains reached Earth in June 2010.'), bad: '', win: { cr: 16, gear: true }, lose: {} }, { label: L('Continuer avec le dernier moteur', 'Carry on with the last engine'), odds: 0, good: '', bad: L('Il s’est arrêté lui aussi. Sans poussée, la sonde manque la Terre.', 'It stopped too. Without thrust, the probe misses the Earth.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'jupiter', text: L('Avril 1991. La grande antenne de Galileo, en route vers Jupiter, reste coincée comme un parapluie à moitié ouvert.', 'April 1991. The main antenna on Galileo, on its way to Jupiter, is stuck like a half-open umbrella.'), ways: [{ label: L('Forcer le moteur jusqu’à ce qu’elle s’ouvre', 'Force the motor until it opens'), odds: 0, good: '', bad: L('Il a été actionné plus de 13 000 fois. L’antenne n’a jamais bougé.', 'It was fired more than 13,000 times. The antenna never moved.'), win: {}, lose: { hp: -1 } }, { label: L('Compresser les données pour la petite antenne', 'Compress the data for the small antenna'), odds: 1, good: L('Le débit tombait à quelques dizaines de bits par seconde. De nouveaux logiciels ont sauvé 70 % des objectifs.', 'The rate fell to a few tens of bits per second. New software saved 70% of the goals.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }] },
  { photo: 'philae', text: L('12 novembre 2014. Philae a rebondi sur la comète et s’est posé de travers, à l’ombre d’une falaise. Il reste environ 60 heures de batterie.', '12 November 2014. Philae has bounced on the comet and landed on its side, in the shadow of a cliff. About 60 hours of battery are left.'), ways: [{ label: L('Lancer toutes les expériences maintenant', 'Run every experiment now'), odds: 1, good: L('Le bon choix : tous les instruments ont fonctionné avant le silence. La sonde y a trouvé des molécules organiques.', 'The right call: every instrument ran before it went quiet. The probe found organic molecules.'), bad: '', win: { cr: 16, gear: true }, lose: {} }, { label: L('Se mettre en veille et attendre le Soleil', 'Go to sleep and wait for sunlight'), odds: 0, good: '', bad: L('À l’ombre, les panneaux ne produisent presque rien. La batterie se vide sans une mesure.', 'In the shade the panels make almost nothing. The battery drains without a single reading.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'oppy', text: L('Mars 2006. Une roue avant du robot Spirit est bloquée, et l’hiver martien approche.', 'March 2006. A front wheel on the Spirit rover has jammed, and the Martian winter is coming.'), ways: [{ label: L('Rouler en marche arrière en traînant la roue', 'Drive backwards, dragging the wheel'), odds: 1, good: L('En labourant le sol, la roue a découvert de la silice presque pure : la trace d’anciennes sources chaudes.', 'As it ploughed the ground, the wheel uncovered almost pure silica: the trace of ancient hot springs.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }, { label: L('S’arrêter là où il est', 'Stop where it is'), odds: 0, good: '', bad: L('À plat, ses panneaux ne reçoivent pas assez de lumière pour passer l’hiver.', 'On flat ground its panels get too little light to survive the winter.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'hubble', text: L('Juin 1990. Les images de Hubble sont floues : son miroir est trop plat de 2 micromètres sur le bord.', 'June 1990. Hubble’s pictures are blurred: its mirror is too flat by 2 micrometres at the edge.'), ways: [{ label: L('Le ramener sur Terre pour changer le miroir', 'Bring it back to Earth to replace the mirror'), odds: 0, good: '', bad: L('Trop cher, et le voyage risquait de tout salir. Il n’est peut-être jamais reparti.', 'Too expensive, and the trip could have contaminated everything. It might never have flown again.'), win: {}, lose: { hp: -1 } }, { label: L('Lui installer des lentilles correctrices dans l’espace', 'Fit corrective optics in space'), odds: 1, good: L('Comme des lunettes. En décembre 1993, cinq sorties dans l’espace lui ont rendu une vue parfaite.', 'Like a pair of glasses. In December 1993, five spacewalks gave it perfect sight.'), bad: '', win: { cr: 16, gear: true }, lose: {} }] },
  { photo: 'cassini', text: L('2017. Après treize ans autour de Saturne, Cassini n’a presque plus de carburant.', '2017. After thirteen years around Saturn, Cassini is almost out of fuel.'), ways: [{ label: L('La faire plonger dans Saturne', 'Plunge it into Saturn'), odds: 1, good: L('Pour ne jamais contaminer Encelade ni Titan. Elle a analysé l’atmosphère jusqu’à la dernière minute.', 'So that it could never contaminate Enceladus or Titan. It sampled the atmosphere to the last minute.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }, { label: L('La laisser dériver en orbite', 'Let it drift in orbit'), odds: 0, good: '', bad: L('Un jour, elle tomberait peut-être sur Encelade, dont l’océan pourrait abriter la vie.', 'One day it might crash on Enceladus, whose ocean could harbour life.'), win: {}, lose: { hp: -1 } }] },
  { photo: 'saturnv', text: L('14 novembre 1969. La foudre frappe Apollo 12 trente-six secondes après le décollage. Les écrans n’affichent plus que du bruit.', '14 November 1969. Lightning strikes Apollo 12 thirty-six seconds after lift-off. The screens show nothing but noise.'), ways: [{ label: L('Interrompre le vol', 'Abort the flight'), odds: 0, good: '', bad: L('La fusée volait très bien : ses ordinateurs étaient séparés de ceux de la capsule.', 'The rocket was flying fine: its computers were separate from the capsule’s.'), win: {}, lose: { hp: -1 } }, { label: L('Basculer un interrupteur : « SCE sur AUX »', 'Flip one switch: “SCE to AUX”'), odds: 1, good: L('John Aaron, 26 ans, avait déjà vu ce motif à l’entraînement. Les écrans sont revenus et la mission a continué.', 'John Aaron, 26, had seen that pattern in training. The screens came back and the mission went on.'), bad: '', win: { cr: 16, gear: true }, lose: {} }] },
  { photo: 'lem', text: L('20 juillet 1969. L’Aigle est à dix kilomètres du sol lunaire. L’ordinateur affiche une alarme inconnue de l’équipage : 1202.', '20 July 1969. The Eagle is ten kilometres above the Moon. The computer shows an alarm the crew has never seen: 1202.'), ways: [{ label: L('Continuer la descente', 'Continue the descent'), odds: 1, good: L('L’ordinateur était débordé, mais il gardait les tâches vitales. Houston a répondu « go » en quelques secondes.', 'The computer was overloaded but kept the vital tasks running. Houston said “go” within seconds.'), bad: '', win: { cr: 16, hp: 1 }, lose: {} }, { label: L('Remonter en orbite', 'Abort to orbit'), odds: 0, good: '', bad: L('Prudent, mais inutile. L’atterrissage n’était pas menacé.', 'Careful, but needless. The landing was not at risk.'), win: {}, lose: { hp: -1 } }] },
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
/** Perd un système, sauf blindage. Renvoie faux si l'expédition s'arrête là. */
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
