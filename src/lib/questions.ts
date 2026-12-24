import { MACHINES } from '../components/Engins';
import { ASTRE, ASTRES, KINDS, type Astre, type Kind } from './astres';
import { CON, CONS } from './ciel';
import { FOUS, GENS, MISSIONS } from './histoire';
import { L } from './i18n';
import { pick, shuffle } from './random';
import { read } from './storage';
import { length, num, temp } from './unites';

export interface Option { id: string; label: string; astro?: string }
export interface Question {
  ask: string;
  big?: string;
  view?: { type: 'con' | 'astro' | 'engin' | 'qui'; id: string };
  options: Option[];
  answer: string;
  /** Phrase montrée après une erreur. */
  back: string;
  why: string;
  found?: string[];
}
type Rng = () => number;
export const sample = <T,>(l: readonly T[], n: number, rng: Rng) => shuffle(l, rng).slice(0, n);
const was = (s: string) => L(`C’était : ${s}.`, `It was ${s}.`);

/* ---------- L'intrus ---------- */
const JOVIAN = ['io', 'europe', 'ganymede', 'callisto'];
const SATURNIAN = ['titan', 'encelade', 'mimas', 'japet', 'hyperion'];
const OCEAN = ['europe', 'encelade', 'mimas', 'titan', 'ganymede', 'callisto'];
const kindIs = (...k: Kind[]) => (a: Astre) => k.includes(a.kind);
/** `no` écarte les astres dont l'appartenance se discute. */
const TRAITS: { say: string; yes: (a: Astre) => boolean; no?: (a: Astre) => boolean }[] = [
  { say: L('sont des lunes', 'are moons'), yes: kindIs('moon') },
  { say: L('sont des planètes de notre Système solaire', 'are planets of our Solar System'), yes: kindIs('planet') },
  { say: L('sont des exoplanètes', 'are exoplanets'), yes: kindIs('exo') },
  { say: L('sont des étoiles', 'are stars'), yes: kindIs('star'), no: kindIs('dead', 'cluster') },
  { say: L('sont des nébuleuses', 'are nebulae'), yes: kindIs('nebula'), no: (a) => a.id === 'sn1987' },
  { say: L('sont des trous noirs, ou brillent grâce à l’un d’eux', 'are black holes, or shine because of one'), yes: kindIs('hole'), no: kindIs('event', 'galaxy') },
  { say: L('sont des galaxies', 'are galaxies'), yes: kindIs('galaxy'), no: (a) => ['quasar', 'laniakea', 'oj287', 'phoenix', 'omega'].includes(a.id) },
  { say: L('sont des planètes naines', 'are dwarf planets'), yes: (a) => ['ceres', 'pluton', 'haumea', 'makemake', 'eris'].includes(a.id), no: (a) => ['sedna', 'charon'].includes(a.id) },
  { say: L('tournent autour de Jupiter', 'orbit Jupiter'), yes: (a) => JOVIAN.includes(a.id) },
  { say: L('tournent autour de Saturne', 'orbit Saturn'), yes: (a) => SATURNIAN.includes(a.id) },
  { say: L('cachent un océan sous leur glace', 'hide an ocean under their ice'), yes: (a) => OCEAN.includes(a.id), no: (a) => a.zone < 4 || a.zone === 5 },
  { say: L('sont plus larges que la Terre', 'are wider than the Earth'), yes: (a) => a.r > 9000 && a.zone < 6, no: (a) => a.r > 5000 },
  { say: L('sont plus chauds que la surface du Soleil', 'are hotter than the surface of the Sun'), yes: (a) => (a.t ?? 0) > 9000, no: (a) => a.t === null || a.t > 4700 },
  { say: L('sont plus froids que −150 °C', 'are colder than −150 °C'), yes: (a) => a.t !== null && a.t < 115 && a.t > 0, no: (a) => a.t === null || a.t < 180 },
  { say: L('ont été découverts après l’an 2000', 'were discovered after the year 2000'), yes: (a) => (a.y ?? 0) > 2000 && a.kind !== 'craft', no: (a) => (a.y ?? 0) > 1985 || a.kind === 'craft' },
  { say: L('se trouvent hors de la Voie lactée', 'lie outside the Milky Way'), yes: (a) => a.d > 100_000, no: (a) => a.id === 'voielactee' || a.id === 'fond' },
];
export function intrus(rng: Rng, n = 10): Question[] {
  return sample([...TRAITS, ...TRAITS].map((t, i) => ({ t, i })), n, rng).map(({ t }) => {
    const three = sample(ASTRES.filter((a) => t.yes(a)), 3, rng);
    const odd = pick(ASTRES.filter((a) => !t.yes(a) && !t.no?.(a) && a.kind !== 'region'), rng);
    return { ask: L(`Trois de ces astres ${t.say}. Lequel est l’intrus ?`, `Three of these ${t.say}. Which is the odd one out?`), options: shuffle([...three, odd], rng).map((a) => ({ id: a.id, label: a.name, astro: a.id })), answer: odd.id, back: L(`L’intrus était ${odd.name}.`, `The odd one out was ${odd.name}.`), why: odd.facts[0], found: [odd.id, ...three.map((a) => a.id)] };
  });
}

/* ---------- Constellations, claims, portraits, silhouettes ---------- */
const BRIGHT = CONS.filter((c) => c.e.length >= 4);
export function figures(rng: Rng, n = 10): Question[] {
  return sample(BRIGHT, n, rng).map((c) => ({ ask: L('Quelle est cette constellation ?', 'Which constellation is this?'), view: { type: 'con', id: c.id }, options: shuffle([c, ...sample(BRIGHT.filter((x) => x.id !== c.id), 3, rng)], rng).map((x) => ({ id: x.id, label: x.name })), answer: c.id, back: was(CON[c.id].name), why: c.legend }));
}
export function claims(rng: Rng, n = 10): Question[] {
  // Autant de vrai que de faux, à une près.
  const half = Math.floor(n / 2) + (rng() < 0.5 ? 0 : 1);
  return shuffle([...sample(FOUS.filter((x) => x.yes), half, rng), ...sample(FOUS.filter((x) => !x.yes), n - half, rng)], rng).map((x) => ({ ask: L('Vrai ou faux ?', 'True or false?'), big: x.text, options: [{ id: 'oui', label: L('C’est vrai', 'It’s true') }, { id: 'non', label: L('C’est faux', 'It’s false') }], answer: x.yes ? 'oui' : 'non', back: x.yes ? L('Si, c’est vrai.', 'It is true.') : L('Non, c’est faux.', 'No, it’s false.'), why: x.why }));
}
export function people(rng: Rng, n = 10): Question[] {
  return sample(GENS, n, rng).map((p) => ({ ask: L('Qui suis-je ?', 'Who am I?'), big: p.clue, view: p.photo ? { type: 'qui', id: p.photo } : undefined, options: shuffle([p, ...sample(GENS.filter((x) => x.id !== p.id), 3, rng)], rng).map((x) => ({ id: x.id, label: x.name })), answer: p.id, back: was(p.name), why: '' }));
}
export function shadows(rng: Rng, n = 8): Question[] {
  return sample(MACHINES, n, rng).map((m) => ({ ask: L('À qui appartient cette ombre ?', 'Whose shadow is this?'), view: { type: 'engin', id: m.id }, options: shuffle([m, ...sample(MACHINES.filter((x) => x.id !== m.id), 3, rng)], rng).map((x) => ({ id: x.id, label: x.name })), answer: m.id, back: was(m.name), why: m.why }));
}

/* ---------- La balance ---------- */
/** Pesanteur au sol, ou au sommet des nuages, par rapport à la Terre. */
export const GRAVITY: Record<string, number> = { lune: 0.165, mercure: 0.378, venus: 0.905, mars: 0.379, jupiter: 2.53, saturne: 1.065, uranus: 0.886, neptune: 1.14, pluton: 0.063, titan: 0.138, io: 0.183, europe: 0.134, ganymede: 0.146, callisto: 0.126, ceres: 0.029, triton: 0.079, encelade: 0.0115, vesta: 0.022, soleil: 28, siriusb: 380_000, lgm: 1.9e11, phobos: 0.00058, bennu: 0.0000064 };
export const myWeight = () => Math.min(250, Math.max(20, read('poids', 70)));
export const weigh = (kg: number) => (kg >= 1e6 ? L(`${num(Number((kg / 1e9).toPrecision(2)))} millions de tonnes`, `${num(Number((kg / 1e9).toPrecision(2)))} million tonnes`) : kg >= 1000 ? L(`${num(Number((kg / 1000).toPrecision(3)))} tonnes`, `${num(Number((kg / 1000).toPrecision(3)))} tonnes`) : kg >= 1 ? `${num(kg, 1)} kg` : kg >= 0.001 ? `${num(kg * 1000, 1)} g` : `${num(kg * 1e6)} mg`);
export function scales(rng: Rng, n = 10): Question[] {
  const w = myWeight();
  return sample(Object.keys(GRAVITY), n, rng).map((id, i) => {
    const g = GRAVITY[id];
    const near = shuffle(Object.keys(GRAVITY), rng).filter((x) => x !== id);
    const three: string[] = [];
    for (const x of near) if (three.length < 3 && [id, ...three].every((y) => Math.abs(Math.log(GRAVITY[x] / GRAVITY[y])) > 0.24)) three.push(x);
    const a = ASTRE[id];
    const jump = i % 2 === 1 && g > 0.02 && g < 3;
    const h = 40 / g;
    return {
      ask: jump ? L('Tu sautes de 40 cm sur Terre. Avec le même élan, ici, tu montes à :', 'You can jump 40 cm on Earth. With the same push here, you reach:') : L(`Tu pèses ${num(w)} kg sur Terre. Ici, la balance affiche :`, `You weigh ${num(w)} kg on Earth. Here the scales say:`),
      big: jump ? (h >= 100 ? `${num(h / 100, 1)} m` : `${num(h)} cm`) : weigh(w * g),
      options: shuffle([id, ...three], rng).map((x) => ({ id: x, label: ASTRE[x].name, astro: x })), answer: id, back: was(a.name),
      why: g > 1000 ? L('Tu serais écrasé sur une épaisseur plus fine qu’un atome. ', 'You would be flattened thinner than an atom. ') + a.facts[0] : a.facts[0], found: [id],
    };
  });
}

/* ---------- Comparaisons ---------- */
export type Metric = 'r' | 'd' | 't';
export const METRICS: Record<Metric, { ask: string; show: (a: Astre) => string; low: string; order: string }> = {
  r: { ask: L('Lequel est le plus grand ?', 'Which is bigger?'), show: (a) => length(a.r * 2), low: L('plus petit', 'smallest'), order: L('Du plus petit au plus grand', 'From smallest to largest') },
  d: { ask: L('Lequel est le plus loin de nous ?', 'Which is farther from us?'), show: (a) => length(a.d * 9.461e12), low: L('plus proche', 'nearest'), order: L('Du plus proche au plus lointain', 'From nearest to farthest') },
  t: { ask: L('Lequel est le plus chaud ?', 'Which is hotter?'), show: (a) => temp(a.t!), low: L('plus froid', 'coldest'), order: L('Du plus froid au plus chaud', 'From coldest to hottest') },
};
/** Astres comparables pour une mesure : on écarte ceux qui n'ont pas de vraie valeur. */
export const pool = (m: Metric) => ASTRES.filter((a) => (m === 't' ? a.t !== null && a.t > 0 && !['gaia', 'fond'].includes(a.id) : m === 'd' ? !['terre', 'voielactee', 'soleil', 'fond'].includes(a.id) : !['oort', 'fond', 'onde', 'boat', 'gaia'].includes(a.id)));
export const gap = (m: Metric, a: Astre, b: Astre) => (m === 't' ? Math.abs(Math.log(a.t! / b.t!)) : Math.abs(Math.log(a[m] / b[m])));
/** Deux astres à comparer : l'écart rétrécit quand la série s'allonge. */
export function versus(rng: Rng, level = 0, keep?: Astre): { m: Metric; a: Astre; b: Astre } {
  for (let k = 0; ; k++) {
    const m = pick(['r', 'r', 'd', 't'] as Metric[], rng);
    const p = pool(m);
    const a = keep && p.includes(keep) ? keep : pick(p, rng);
    const b = pick(p, rng);
    const g = a === b ? 0 : gap(m, a, b);
    if (g > (level > 8 ? 0.22 : 0.4) && (g < 6 - Math.min(4, level * 0.4) || k > 60)) return { m, a, b };
  }
}
export function duelQuestion(rng: Rng, level = 0): Question {
  const { m, a, b } = versus(rng, level);
  const top = a[m]! > b[m]! ? a : b;
  return { ask: METRICS[m].ask, options: [a, b].map((x) => ({ id: x.id, label: x.name, astro: x.id })), answer: top.id, back: was(top.name), why: `${a.name} : ${METRICS[m].show(a)}. ${b.name} : ${METRICS[m].show(b)}.`, found: [a.id, b.id] };
}

/* ---------- Questions sur un astre, pour le voyage ---------- */
/** Cache le nom de l'astre dans une anecdote. */
export function hide(a: Astre, s: string): string {
  const words = a.both.flatMap((n) => [n, ...n.split(/[\s’'()\-−]+/)]).filter((w) => w.length > 3 && !/^(planète|étoile|nébuleuse|galaxie|nebula|galaxy|cloud|grand|great|star|trou|noir|black|hole|center|centaure|void|vide|space|station)$/i.test(w)).sort((x, y) => y.length - x.length);
  return words.reduce((t, w) => t.replace(new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '…'), s);
}
const look = (a: Astre) => a.art.split(' ')[0];
export const near = (a: Astre, n: number, rng: Rng) => {
  const same = shuffle(ASTRES.filter((x) => x.id !== a.id && (x.kind === a.kind || x.zone === a.zone)), rng);
  return [...same, ...shuffle(ASTRES.filter((x) => x.id !== a.id && !same.includes(x)), rng)].slice(0, n);
};
/** Trois questions pour découvrir (1), étudier (2) ou maîtriser (3) un astre. */
export function trial(a: Astre, level: number, rng: Rng = Math.random): Question[] {
  const opts = (l: Astre[], pic = false) => shuffle([a, ...l], rng).map((x) => ({ id: x.id, label: x.name, ...(pic && { astro: x.id }) }));
  const out: Question[] = [];
  const fact = (i: 0 | 1): Question => ({ ask: L('De quel astre parle-t-on ?', 'Which one is this about?'), big: hide(a, a.facts[i]), options: opts(near(a, 3, rng)), answer: a.id, back: was(a.name), why: '' });
  const others = shuffle(ASTRES.filter((x) => look(x) !== look(a) && x.id !== a.id), rng);
  const picture: Question = { ask: L(`Reconnais cet astre : ${a.name}`, `Spot this one: ${a.name}`), options: opts(sample(others.filter((x, i) => others.findIndex((y) => look(y) === look(x)) === i), 3, rng), true).map((o) => ({ ...o, label: '' })), answer: a.id, back: L('Raté.', 'Missed.'), why: '' };
  const kinds = shuffle((Object.keys(KINDS) as Kind[]).filter((k) => k !== a.kind && !(a.kind === 'dwarf' && k === 'asteroid') && !(a.kind === 'asteroid' && k === 'dwarf') && !['region', 'event'].includes(k)), rng).slice(0, 3);
  const what: Question = { ask: L(`${a.name} : quel genre d’astre ?`, `${a.name}: what kind of thing is it?`), options: shuffle([a.kind, ...kinds], rng).map((k) => ({ id: k, label: KINDS[k] })), answer: a.kind, back: was(KINDS[a.kind].toLowerCase()), why: '' };
  const compare = (m: Metric): Question | null => {
    const p = pool(m);
    if (!p.includes(a)) return null;
    const wide = p.filter((x) => x !== a && gap(m, a, x) > 0.35);
    const near = wide.filter((x) => gap(m, a, x) < 3.5);
    const l = near.length ? near : wide;
    if (!l.length) return null;
    const b = pick(l, rng);
    const top = a[m]! > b[m]! ? a : b;
    return { ask: METRICS[m].ask, options: shuffle([a, b], rng).map((x) => ({ id: x.id, label: x.name, astro: x.id })), answer: top.id, back: was(top.name), why: `${a.name} : ${METRICS[m].show(a)}. ${b.name} : ${METRICS[m].show(b)}.` };
  };
  const wrong = (f: (x: Astre) => string, l: Astre[]) => { const s = new Set([f(a)]); const r: Astre[] = []; for (const x of l) if (!s.has(f(x)) && r.length < 3) (s.add(f(x)), r.push(x)); return r; };
  const value = (m: Metric): Question | null => {
    const p = pool(m);
    if (!p.includes(a)) return null;
    const l = wrong(METRICS[m].show, shuffle(p.filter((x) => gap(m, a, x) > 0.7), rng).sort((x, y) => gap(m, a, x) - gap(m, a, y)));
    return { ask: { r: L(`${a.name} : quel diamètre ?`, `${a.name}: how wide?`), d: L(`${a.name} : à quelle distance de nous ?`, `${a.name}: how far from us?`), t: L(`${a.name} : quelle température ?`, `${a.name}: what temperature?`) }[m], options: shuffle([a, ...l], rng).map((x) => ({ id: x.id, label: METRICS[m].show(x) })), answer: a.id, back: was(METRICS[m].show(a)), why: '' };
  };
  // Ordre de préférence par niveau, sans jamais poser deux fois la même question.
  const add = (...l: (Question | null)[]) => { for (const x of l) if (x && out.length < 3 && !out.some((y) => y.ask === x.ask && y.big === x.big)) out.push(x); };
  const soft = a.kind === 'region' || a.kind === 'event';
  if (level <= 1) add(fact(0), soft ? picture : pick([what, picture], rng), compare('r'), compare('d'));
  else if (level === 2) add(fact(1), compare('d'), value('r'), compare('r'));
  else add(value('d'), compare('t'), fact(rng() < 0.5 ? 0 : 1), value('r'));
  add(picture, soft ? null : what, fact(0), fact(1));
  return shuffle(out, rng);
}
/** Questions rapides mélangées, pour la course au fantôme. */
export function rapid(rng: Rng): Question {
  const k = Math.floor(rng() * 5);
  if (k === 0) return claims(rng, 1)[0];
  if (k === 1) return figures(rng, 1)[0];
  if (k === 2) return shadows(rng, 1)[0];
  if (k === 3) { const [x, y] = sample(MISSIONS, 2, rng); const f = x.at < y.at ? x : y; return Math.abs(x.year - y.year) < 2 ? rapid(rng) : { ask: L('Lequel est arrivé en premier ?', 'Which came first?'), options: [x, y].map((m) => ({ id: m.id, label: m.name })), answer: f.id, back: was(f.name), why: '' }; }
  return duelQuestion(rng, 2);
}
