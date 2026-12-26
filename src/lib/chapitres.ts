import { CHAPITRES, type Chapitre } from '../data/chapitres';
import { givePack } from './album';
import { ASTRE, KINDS, type Astre } from './astres';
import { L } from './i18n';
import { PHOTO } from './photos';
import { gap, hide, METRICS, pool, sample, type Metric, type Question } from './questions';
import { hashString, pick, shuffle } from './random';
import { addEclats, read, score, touchDay, unlock, write } from './storage';
import { big, length, num } from './unites';

/** Les étapes d'un chapitre, dans l'ordre conseillé. */
export type Etape = 'visite' | 'vue' | 'echelle' | 'dits' | 'logique' | 'defi';
export const ETAPES: { id: Etape; name: string; text: string }[] = [
  { id: 'visite', name: L('Sur place', 'On site'), text: L('Rejoins ces lieux dans l’Univers en 3D.', 'Reach these places in the 3D Universe.') },
  { id: 'vue', name: L('Reconnaître', 'Recognise'), text: L('Quatre images à identifier.', 'Four pictures to identify.') },
  { id: 'echelle', name: L('Ordres de grandeur', 'Orders of magnitude'), text: L('Cinq questions de taille, de distance et de durée.', 'Five questions about size, distance and time.') },
  { id: 'dits', name: L('Vrai ou faux', 'True or false'), text: L('Cinq idées reçues à trier.', 'Five common beliefs to sort out.') },
  { id: 'logique', name: L('Logique', 'Logic'), text: L('Quatre problèmes à raisonner, sans calculatrice.', 'Four problems to reason through, no calculator needed.') },
  { id: 'defi', name: L('Défi de vol', 'Flight challenge'), text: L('Une description, pas de nom. Trouve l’astre et rejoins-le en 3D.', 'A description, no name. Find the object and fly to it in 3D.') },
];
export const SEUIL = 0.75;
type Rng = () => number;
type Fait = Partial<Record<Etape, number>>;
export const faits = (): Record<string, Fait> => read('chap', {});
export const reussie = (c: string, e: Etape) => (faits()[c]?.[e] ?? 0) >= SEUIL;
export const avance = (c: Chapitre) => ETAPES.filter((e) => reussie(c.id, e.id)).length;
export const finis = () => CHAPITRES.filter((c) => avance(c) === ETAPES.length).length;
export const visites = (c: Chapitre) => { const v = new Set(read<string[]>('vu3d', [])); return c.lieux.filter((i) => v.has(i)); };

/** Ce qu'une étape vient de rapporter. */
export interface Gain { eclats: number; chapitre: boolean }
/** Enregistre un résultat. Une étape ne paie qu'à la première réussite. */
export function valide(c: Chapitre, e: Etape, part: number): Gain {
  const avant = reussie(c.id, e); const f = faits(); write('chap', { ...f, [c.id]: { ...f[c.id], [e]: Math.max(part, f[c.id]?.[e] ?? 0) } }); touchDay();
  if (avant || part < SEUIL) return { eclats: 0, chapitre: false };
  const tout = avance(c) === ETAPES.length; const eclats = 30 + (tout ? 150 : 0); addEclats(eclats); write('score', score() + 30 + (tout ? 100 : 0));
  if (e === 'defi') { const n = CHAPITRES.filter((x) => reussie(x.id, 'defi')).length; unlock('defi1'); if (n >= 6) unlock('defi6'); }
  if (tout) { givePack(1); const n = finis(); unlock('chap1'); if (n >= 6) unlock('chap6'); if (n >= CHAPITRES.length) unlock('chapall'); }
  return { eclats, chapitre: tout };
}

/* ---------- Défi de vol ---------- */
const connus = (c: Chapitre) => c.lieux.map((i) => ASTRE[i]).filter((a): a is Astre => !!a);
export const cible = (c: Chapitre) => { const l = connus(c).filter((a) => a.id !== c.photo); return l[hashString(`defi-${c.id}`) % l.length]; };
export const indice = (c: Chapitre) => { const a = cible(c); return { fait: hide(a, a.facts[0]), genre: KINDS[a.kind], loin: length(a.d * 9.461e12) }; };
/** Défi en cours : le chapitre concerné. */
export const enCours = () => CHAPITRES.find((c) => c.id === read('defi', '')) ?? null;
/** À chaque arrivée en 3D : le défi en cours est-il gagné, une visite est-elle complète ? */
export function arrive(id: string): string {
  const d = enCours(); let dit = '';
  if (d && cible(d).id === id) { write('defi', ''); const g = valide(d, 'defi', 1); dit = L(`Défi réussi : c’était bien ${ASTRE[id].name}. +${g.eclats} éclats`, `Challenge complete: it was ${ASTRE[id].name}. +${g.eclats} sparks`); }
  for (const c of CHAPITRES) if (c.lieux.includes(id) && !reussie(c.id, 'visite') && visites(c).length >= c.but) { const g = valide(c, 'visite', 1); dit ||= L(`« ${c.name} » : étape sur place réussie, +${g.eclats} éclats`, `“${c.name}”: on-site stage complete, +${g.eclats} sparks`); }
  return dit;
}

/* ---------- Questions ---------- */
const etait = (s: string) => L(`C’était : ${s}.`, `It was ${s}.`);
function images(c: Chapitre, rng: Rng): Question[] {
  const l = connus(c).filter((a) => PHOTO[a.id]);
  return sample(l, 4, rng).map((a, i) => {
    const o = shuffle([a, ...sample(l.filter((x) => x.id !== a.id), 3, rng)], rng);
    return i % 2 ? { ask: L(`Où est ${a.name} ?`, `Which one is ${a.name}?`), options: o.map((x) => ({ id: x.id, label: '', astro: x.id })), answer: a.id, back: L('Raté.', 'Missed.'), why: a.facts[0], found: [a.id] }
      : { ask: L('Que montre cette image ?', 'What does this picture show?'), view: { type: 'astro' as const, id: a.id }, options: o.map((x) => ({ id: x.id, label: x.name })), answer: a.id, back: etait(a.name), why: a.facts[0], found: [a.id] };
  });
}
/** Une durée, dans l'unité qui parle le mieux. */
const duree = (ans: number) => { const s = ans * 31_557_600; return s < 90 ? L(`${num(s, s < 10 ? 1 : 0)} secondes`, `${num(s, s < 10 ? 1 : 0)} seconds`) : s < 5400 ? `${num(s / 60)} minutes` : s < 172_800 ? L(`${num(s / 3600)} heures`, `${num(s / 3600)} hours`) : ans < 1 ? L(`${num(s / 86_400)} jours`, `${num(s / 86_400)} days`) : L(`${big(ans)}${/(million|milliard)s?$/.test(big(ans)) ? ' d’années' : ' ans'}`, `${big(ans)} years`); };
const FOIS = [[1, 30, 1 / 30, 1000], [1, 20, 400, 1 / 20], [1, 1 / 25, 1 / 600, 25]];
function grandeurs(c: Chapitre, rng: Rng): Question[] {
  const l = connus(c); const out: Question[] = []; const vus = new Set<string>();
  const ajoute = (q: Question | null) => { if (q && !vus.has(q.ask + (q.options.length < 3 ? q.options.map((o) => o.id).sort().join() : ''))) { vus.add(q.ask + (q.options.length < 3 ? q.options.map((o) => o.id).sort().join() : '')); out.push(q); } };
  const duel = (): Question | null => { const m = pick(['r', 'd', 't'] as Metric[], rng); const p = pool(m).filter((a) => l.includes(a)); if (p.length < 2) return null; const [a, b] = sample(p, 2, rng); if (gap(m, a, b) < 0.25) return null; const top = a[m]! > b[m]! ? a : b; return { ask: METRICS[m].ask, options: [a, b].map((x) => ({ id: x.id, label: x.name, astro: x.id })), answer: top.id, back: etait(top.name), why: `${a.name} : ${METRICS[m].show(a)}. ${b.name} : ${METRICS[m].show(b)}.`, found: [a.id, b.id] }; };
  const ordre = (): Question | null => { const m = pick(['r', 'd'] as Metric[], rng); const p = pool(m).filter((a) => l.includes(a)); if (!p.length) return null; const a = pick(p, rng); const f = pick(FOIS, rng); const show = (k: number) => METRICS[m].show({ ...a, [m]: a[m]! * k }); if (m === 'd' && a.d * Math.max(...f) > 4.6e10) return null; return { ask: m === 'r' ? L(`${a.name} : quel diamètre, à peu près ?`, `${a.name}: roughly how wide?`) : L(`${a.name} : à quelle distance de nous, à peu près ?`, `${a.name}: roughly how far from us?`), options: shuffle(f, rng).map((k) => ({ id: String(k), label: show(k) })), answer: '1', back: etait(show(1)), why: a.facts[1], found: [a.id] }; };
  const lumiere = (): Question | null => { const p = pool('d').filter((a) => l.includes(a)); if (!p.length) return null; const a = pick(p, rng); const f = pick(FOIS, rng); if (a.d * Math.max(...f) > 1.38e10) return null; return { ask: L(`${a.name} : combien de temps sa lumière met-elle à nous parvenir ?`, `${a.name}: how long does its light take to reach us?`), options: shuffle(f, rng).map((k) => ({ id: String(k), label: duree(a.d * k) })), answer: '1', back: etait(duree(a.d)), why: L(`${METRICS.d.show(a)}, à 300 000 kilomètres par seconde.`, `${METRICS.d.show(a)}, at 300,000 kilometres per second.`), found: [a.id] }; };
  const suite = [duel, ordre, lumiere, duel, ordre, duel, ordre];
  for (let i = 0; out.length < 5 && i < 200; i++) ajoute((i < 5 ? suite[i] : pick(suite, rng))());
  return shuffle(out, rng);
}
export function questions(c: Chapitre, e: Etape, rng: Rng = Math.random): Question[] {
  if (e === 'vue') return images(c, rng);
  if (e === 'echelle') return grandeurs(c, rng);
  if (e === 'dits') return sample(c.dits, 5, rng).map((x) => ({ ask: L('Vrai ou faux ?', 'True or false?'), big: x.text, options: [{ id: 'oui', label: L('C’est vrai', 'It’s true') }, { id: 'non', label: L('C’est faux', 'It’s false') }], answer: x.vrai ? 'oui' : 'non', back: x.vrai ? L('Si, c’est vrai.', 'It is true.') : L('Non, c’est faux.', 'No, it’s false.'), why: x.why }));
  return shuffle(c.logique, rng).map((x) => ({ ask: x.ask, options: shuffle(x.ok.map((label, i) => ({ id: String(i), label })), rng), answer: '0', back: L(`La bonne réponse : ${x.ok[0]}.`, `The right answer: ${x.ok[0]}.`), why: x.why }));
}
