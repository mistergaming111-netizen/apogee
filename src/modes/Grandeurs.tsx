import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro } from '../components/Astro';
import { Voute } from '../components/Voute';
import { Choice } from '../components/Choice';
import { Frame } from '../components/Frame';
import { Rocket } from '../components/Fusee';
import { ResultCard } from '../components/ui';
import type { Mode } from '../data/modes';
import { ASTRE, KINDS, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { gap, METRICS, pool, rapid, versus, type Metric, type Question } from '../lib/questions';
import { dailyRng, pick, shuffle, todayKey } from '../lib/random';
import { read, recordResult, statOf, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { useSession } from '../lib/useSession';

/** Rapport entre deux valeurs, dit simplement. */
const times = (m: Metric, a: Astre, b: Astre) => { const k = Math.exp(gap(m, a, b)); return k < 10 ? num(k, 1) : k < 1e6 ? num(Number(k.toPrecision(2))) : null; };

/* ---------- Plus grand que nature ---------- */
export function PlusGrand({ meta }: { meta: Mode }) {
  const [n, setN] = useState(0);
  const [q, setQ] = useState(() => versus(Math.random));
  const [got, setGot] = useState<string | null>(null);
  const [end, setEnd] = useState<{ won: boolean; points: number } | null>(null);
  const seen = useRef<string[]>([]);
  const top = q.a[q.m]! > q.b[q.m]! ? q.a : q.b;
  const ok = got === top.id;
  const k = times(q.m, q.a, q.b);
  const choose = (id: string) => { if (got) return; setGot(id); seen.current.push(q.a.id, q.b.id); (id === top.id ? sfx.correct : sfx.wrong)(); };
  const next = () => {
    if (ok) { const m = n + 1; setN(m); if (m >= 15) unlock('more15'); setQ(versus(Math.random, m, q.b)); setGot(null); return sfx.click(); }
    const r = { won: n >= 7, points: Math.max(3, n * 7) };
    recordResult({ mode: 'plusgrand', daily: false, ...r, found: seen.current, mark: n });
    (r.won ? sfx.victory : sfx.defeat)();
    setEnd(r);
  };
  return (
    <Frame meta={meta}>
      {end ? <ResultCard won={end.won} title={L(`${n} d’affilée`, `${n} in a row`)} points={end.points} name={meta.name} grid={'🟡'.repeat(Math.min(20, n)) || '⚫'} onNext={() => { setN(0); seen.current = []; setQ(versus(Math.random)); setGot(null); setEnd(null); }}>{top.facts[0]}</ResultCard> : (
        <>
          <div className="mb-3 flex items-baseline justify-between gap-4 text-papier"><h2 className="text-3xl sm:text-4xl" data-testid="ask">{METRICS[q.m].ask}</h2><span className="shrink-0 text-xl font-bold">{n} <span className="font-medium">({L('record', 'best')} {statOf('plusgrand').best})</span></span></div>
          <div className="grid grid-cols-2 gap-3">{[q.a, q.b].map((a) => <button key={a.id} disabled={!!got} onClick={() => choose(a.id)} className={`flex flex-col items-center rounded p-4 pb-5 text-center ${!got ? 'bg-nuit text-papier hover:bg-nuit-2' : a === top ? 'bg-ok text-white' : a.id === got ? 'ap-shake bg-ko text-white' : 'bg-nuit text-papier'}`} data-testid="choice-option" data-ok={import.meta.env.DEV ? String(a === top) : undefined}><Astro id={a.id} art={a.art} className="w-full max-w-[210px]" /><b className="mt-2 text-2xl leading-tight sm:text-3xl">{a.name}</b><span className="text-lg opacity-85">{got ? <b className="text-xl">{METRICS[q.m].show(a)}</b> : KINDS[a.kind]}</span></button>)}</div>
          {got && <div className="ap-pop ap-sheet mt-3 flex flex-wrap items-center justify-between gap-4 p-5" style={{ animationDuration: '.25s' }}><p className="min-w-[220px] flex-1 text-xl leading-snug">{k && <b>{L(`Rapport de 1 à ${k}. `, `A ratio of 1 to ${k}. `)}</b>}{top.facts[n % 2]}</p><button className="ap-btn" onClick={next} autoFocus data-testid="choice-next">{ok ? L('Suivant', 'Next') : L('Voir mon score', 'See my score')}</button></div>}
        </>
      )}
    </Frame>
  );
}

/* ---------- Tout ranger ---------- */
const ORDER = { put: [] as string[], tries: [] as string[], fixed: [] as string[], done: false as boolean, won: false as boolean };
export function Rangement({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, ORDER);
  const [m, list] = useMemo(() => {
    const r = x.daily ? dailyRng(meta.key) : Math.random;
    const m = pick(['r', 'd', 't'] as Metric[], r);
    const l: Astre[] = [];
    for (const a of shuffle(pool(m), r)) if (l.length < 5 && l.every((b) => gap(m, a, b) > 0.3)) l.push(a);
    return [m, l] as const;
  }, [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const right = [...list].sort((a, b) => a[m]! - b[m]!).map((a) => a.id);
  const { put, tries, done, won } = x.s;
  const pts = 80 - (tries.length - 1) * 22;
  const tap = (id: string) => { if (done) return; sfx.star(put.length); x.setS({ ...x.s, put: put.includes(id) ? put.filter((p) => p !== id) : [...put, id] }); };
  const check = () => {
    const mark = put.map((p, i) => (p === right[i] ? '1' : '0')).join('');
    const ok = mark === '11111';
    const t = [...tries, mark];
    const end = ok || t.length >= 3;
    x.setS({ put: end ? right : put.filter((p, i) => p === right[i] && put.slice(0, i).every((q, j) => q === right[j])), tries: t, fixed: [], done: end, won: ok });
    if (end) x.finish({ won: ok, points: ok ? 80 - (t.length - 1) * 22 : 5, found: right, mark: ok ? 4 - t.length : 0 });
    else sfx.wrong();
  };
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      {done && <div className="mb-5"><ResultCard won={won} title={won ? L('Tout est à sa place', 'Everything in its place') : L('Voilà le bon ordre', 'Here is the right order')} points={won ? pts : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={tries.map((t) => [...t].map((c) => (c === '1' ? '🟢' : '⚫')).join('')).join('\n')}>{ASTRE[right[4]].facts[0]}</ResultCard></div>}
      <div className="ap-sheet p-5 sm:p-7" data-testid="order" data-answer={import.meta.env.DEV ? right.join(',') : undefined}>
        <h2 className="text-3xl">{METRICS[m].order}</h2>
        <ol className="mt-4 grid grid-cols-5 gap-2">{Array.from({ length: 5 }, (_, i) => { const a = put[i] && ASTRE[put[i]]; return <li key={i} className={`flex aspect-[3/4] flex-col items-center justify-center rounded border p-1 text-center ${a ? 'border-soleil bg-soleil text-nuit' : 'border-dashed border-encre-2 text-encre-2'}`}>{a ? <motion.button initial={{ scale: 0.7 }} animate={{ scale: 1 }} onClick={() => tap(a.id)} disabled={done} className="w-full"><Astro id={a.id} art={a.art} className="mx-auto w-[86%] max-w-[92px]" /><b className="block text-[13px] leading-tight [overflow-wrap:anywhere] sm:text-base">{a.name}</b>{done && <span className="block text-xs leading-tight sm:text-sm">{METRICS[m].show(a)}</span>}</motion.button> : <span className="text-3xl font-bold text-encre-3">{i + 1}</span>}</li>; })}</ol>
        {!done && <>
          <div className="mt-6 flex flex-wrap justify-center gap-3">{list.filter((a) => !put.includes(a.id)).map((a) => <button key={a.id} onClick={() => tap(a.id)} className="flex items-center gap-2 rounded-full bg-nuit py-1.5 pl-1.5 pr-5 text-xl font-bold text-papier hover:bg-nuit-2" data-testid="pick" data-id={a.id}><Astro id={a.id} art={a.art} className="h-14 w-14" />{a.name}</button>)}</div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><p className="text-xl">{tries.length ? L(`${[...tries[tries.length - 1]].filter((c) => c === '1').length} bien placés. `, `${[...tries[tries.length - 1]].filter((c) => c === '1').length} in the right spot. `) : ''}{L(`${3 - tries.length} ${3 - tries.length > 1 ? 'essais' : 'essai'}.`, `${3 - tries.length} ${3 - tries.length > 1 ? 'tries' : 'try'} left.`)}</p><button className="ap-btn" disabled={put.length < 5} onClick={check} data-testid="check">{L('Vérifier', 'Check')}</button></div>
        </>}
      </div>
    </Frame>
  );
}

/* ---------- Bataille cosmique ---------- */
type Stat = 'r' | 'd' | 't' | 'y';
const STATS: Stat[] = ['r', 'd', 't', 'y'];
const NAMES: Record<Stat, string> = { r: L('Diamètre', 'Diameter'), d: L('Distance', 'Distance'), t: L('Température', 'Temperature'), y: L('Découverte récente', 'Recent discovery') };
const DECK = () => pool('t').filter((a) => a.y !== null && a.id !== 'soleil');
const val = (a: Astre, s: Stat) => (s === 'y' ? String(a.y) : METRICS[s].show(a));
/** L'ordinateur choisit la valeur la mieux classée de sa carte, et se trompe une fois sur quatre. */
const brain = (a: Astre, deck: Astre[]): Stat => { const s = STATS.map((k) => ({ k, p: deck.filter((b) => b[k]! < a[k]!).length })).sort((x, y) => y.p - x.p); return s[Math.random() < 0.25 ? 1 : 0].k; };
const hand = () => { const d = shuffle(DECK()); const l = d.slice(0, 10).filter((a) => a.id !== 'ton618'); const monsters = ['betelgeuse', 'crabe', 'stephenson', 'kelt', 'etacarinae']; const monstre = ASTRE[pick(monsters)]; if (Math.random() < 0.5 && DECK().includes(monstre)) l[0] = monstre; const u = [...new Map(l.map((a) => [a.id, a])).values()]; for (const a of d) if (u.length < 10 && !u.includes(a)) u.push(a); return shuffle(u); };
export function Bataille({ meta }: { meta: Mode }) {
  const deck = useMemo(DECK, []);
  const [cards, setCards] = useState(hand);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [stat, setStat] = useState<Stat | null>(null);
  const [end, setEnd] = useState<{ won: boolean; points: number } | null>(null);
  const [me, foe] = [cards[i], cards[i + 5]];
  const mine = i % 2 === 0;
  useEffect(() => { if (mine || stat || end) return; const t = window.setTimeout(() => play(brain(foe, deck)), 1500); return () => window.clearTimeout(t); }); // eslint-disable-line react-hooks/exhaustive-deps
  const play = (s: Stat) => { if (stat) return; setStat(s); const w = me[s]! === foe[s]! ? 0 : me[s]! > foe[s]! ? 1 : -1; setMarks([...marks, w]); (w > 0 ? sfx.correct : w < 0 ? sfx.wrong : sfx.tick)(); };
  const [a, b] = [marks.filter((m) => m > 0).length, marks.filter((m) => m < 0).length];
  const next = () => {
    if (i < 4) { setI(i + 1); setStat(null); return sfx.click(); }
    const r = { won: a > b, points: a > b ? 40 + a * 8 : 5 + a * 4 };
    if (a === 5) unlock('cards');
    recordResult({ mode: 'bataille', daily: false, ...r, found: cards.map((c) => c.id), mark: a });
    (r.won ? sfx.victory : sfx.defeat)();
    setEnd(r);
  };
  const Card = ({ a: c, hidden, own }: { a: Astre; hidden?: boolean; own?: boolean }) => (
    <motion.div initial={{ y: 40, rotate: own ? -5 : 5 }} animate={{ y: 0, rotate: 0 }} className="ap-sheet overflow-hidden" data-testid={own ? 'mine' : 'foe'}>
      {hidden ? <div className="relative flex min-h-[330px] items-center justify-center overflow-hidden bg-nuit text-papier"><svg viewBox="0 0 360 420" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full"><Voute vers="sagittaire" w={360} h={420} net={2.4} champ={50} /></svg><svg viewBox="0 0 24 24" className="relative h-14 w-14 drop-shadow-lg"><path d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0z" fill="currentColor" /></svg></div> : <>
        <div className="bg-nuit p-3 text-center text-papier"><Astro id={c.id} art={c.art} className="mx-auto h-24 w-24 sm:h-36 sm:w-36" /><h3 className="mt-1 text-lg leading-tight [overflow-wrap:anywhere] sm:text-2xl">{c.name}</h3></div>
        <ul className="p-2">{STATS.map((s) => { const on = stat === s; const w = on && (own ? c[s]! > foe[s]! : c[s]! > me[s]!); return <li key={s}><button disabled={!own || !mine || !!stat} onClick={() => play(s)} data-testid={own ? 'stat' : undefined} data-ok={import.meta.env.DEV && own ? String(c[s]! > foe[s]!) : undefined} className={`flex w-full flex-wrap items-baseline justify-between gap-x-3 rounded-2xl px-3 py-1.5 text-left leading-tight ${on ? (w ? 'bg-ok text-white' : 'bg-ko text-white') : own && mine && !stat ? 'hover:bg-soleil' : ''}`}><span className="text-base">{NAMES[s]}</span><b className="text-lg">{val(c, s)}</b></button></li>; })}</ul>
      </>}
    </motion.div>
  );
  return (
    <Frame meta={meta}>
      {end ? <ResultCard won={end.won} title={`${a} – ${b}`} points={end.points} name={meta.name} grid={marks.map((m) => (m > 0 ? '🟢' : m < 0 ? '🔴' : '⚪')).join('')} onNext={() => { setCards(hand()); setI(0); setMarks([]); setStat(null); setEnd(null); }}>{end.won ? L('La main est à toi.', 'The hand is yours.') : L('Une valeur moyenne ne suffit pas : repère les extrêmes de ta carte.', 'An average value won’t do: look for your card’s extremes.')}</ResultCard> : <>
        <div className="mb-3 flex items-baseline justify-between gap-4 text-papier"><p className="text-2xl font-bold" aria-live="polite">{stat ? (marks[i] > 0 ? L('Manche gagnée !', 'You win the round!') : marks[i] < 0 ? L('Manche perdue.', 'You lose the round.') : L('Égalité.', 'A draw.')) : mine ? L('À toi : choisis ta meilleure valeur.', 'Your turn: pick your best value.') : L('L’ordinateur réfléchit…', 'The computer is thinking…')}</p><p className="shrink-0 whitespace-nowrap text-3xl font-bold tabular-nums">{a} – {b}</p></div>
        <div className="grid grid-cols-2 gap-3"><Card key={`m${i}`} a={me} own /><Card key={`f${i}${stat ? 'o' : 'c'}`} a={foe} hidden={!stat} /></div>
        {stat && <div className="ap-sheet mt-3 flex flex-wrap items-center justify-between gap-4 p-5"><p className="min-w-[220px] flex-1 text-xl leading-snug"><b>{(i % 2 ? foe : me).name}.</b> {(i % 2 ? foe : me).facts[0]}</p><button className="ap-btn" onClick={next} data-testid="choice-next">{i < 4 ? L('Carte suivante', 'Next card') : L('Compter les points', 'Count up')}</button></div>}
      </>}
    </Frame>
  );
}

/* ---------- Course au fantôme ---------- */
const LAPS = 12;
const HOUSE = { at: '', marks: Array.from({ length: LAPS }, (_, i) => (i + 1) * 6000) };
const posAt = (marks: number[], t: number) => { const i = marks.findIndex((m) => m > t); if (i < 0) return marks.length; const a = i ? marks[i - 1] : 0; return i + Math.min(0.92, ((t - a) / (marks[i] - a)) * 0.92); };
export function Course({ meta }: { meta: Mode }) {
  const [on, setOn] = useState(false);
  const [qs, setQs] = useState<Question[]>([]);
  const [i, setI] = useState(0);
  const [now, setNow] = useState(0);
  const [end, setEnd] = useState<{ won: boolean; gap: number; points: number } | null>(null);
  const t0 = useRef(0);
  const lost = useRef(0);
  const marks = useRef<number[]>([]);
  const g = useRef(read('ghost', HOUSE));
  useEffect(() => { if (!on || end) return; const id = window.setInterval(() => setNow(performance.now() - t0.current + lost.current), 60); return () => window.clearInterval(id); }, [on, end]);
  const start = () => { sfx.launch(); g.current = read('ghost', HOUSE); setQs(Array.from({ length: LAPS }, () => rapid(Math.random))); setI(0); marks.current = []; lost.current = 0; t0.current = performance.now(); setEnd(null); setNow(0); setOn(true); };
  const answer = (ok: boolean) => {
    if (!ok) lost.current += 2000;
    marks.current.push(performance.now() - t0.current + lost.current);
    if (i < LAPS - 1) return setI(i + 1);
    const [a, b] = [marks.current[LAPS - 1], g.current.marks[LAPS - 1]];
    const won = a < b;
    if (won) { if (g.current.at) unlock('ghost'); write('ghost', { at: todayKey(), marks: marks.current }); }
    const first = read('ghost:day', '') !== todayKey();
    write('ghost:day', todayKey());
    const points = (first ? 50 : 15) + (won ? 40 : 0);
    recordResult({ mode: 'course', daily: false, won, points, found: qs.flatMap((q) => q.found ?? []), mark: Number(won) });
    (won ? sfx.victory : sfx.defeat)();
    setOn(false);
    setEnd({ won, gap: Math.abs(a - b), points });
  };
  const track = (k: number, ghost: boolean) => <div className="relative h-14 rounded-full bg-nuit"><span className="absolute right-4 top-1/2 h-9 w-2 -translate-y-1/2 rounded-full bg-soleil" /><span className={`absolute top-1/2 h-12 w-12 -translate-y-1/2 ${ghost ? 'opacity-45' : ''}`} style={{ left: `calc((100% - 64px) * ${k / LAPS})`, transition: 'left .12s linear' }}><Rocket className="h-24 w-12 -translate-y-6 rotate-90" /></span></div>;
  return (
    <Frame meta={meta}>
      <div className="mb-4 space-y-2 text-papier">{track(end ? LAPS : i, false)}{track(posAt(g.current.marks, now), true)}<p className="flex justify-between text-lg font-bold tabular-nums"><span>{L('Ton chrono', 'Your time')} {num(now / 1000, 1)} s</span><span>{g.current.at ? L('Ton record', 'Your record') : L('Le fantôme de la maison', 'The house ghost')} {num(g.current.marks[LAPS - 1] / 1000, 1)} s</span></p></div>
      {end ? <ResultCard won={end.won} title={end.won ? L('Tu bats le fantôme', 'You beat the ghost') : L('Le fantôme gagne', 'The ghost wins')} points={end.points} name={meta.name} grid={end.won ? '🚀👻' : '👻🚀'} onNext={start}>{L(`${num(end.gap / 1000, 1)} secondes d’écart.`, `${num(end.gap / 1000, 1)} seconds apart.`)}</ResultCard> : on ? <div className="ap-sheet p-5"><Choice key={i} q={qs[i]} step={`${i + 1} / ${LAPS}`} fast onDone={answer} /></div> : <div className="ap-sheet p-8 text-center"><p className="mx-auto max-w-md text-2xl font-semibold leading-snug">{L('Douze questions en vrac. Réponds vite, mais juste.', 'Twelve mixed questions. Be quick, but be right.')}</p><button className="ap-btn mt-5" onClick={start} data-testid="start">{L('Prendre le départ', 'Start the race')}</button></div>}
    </Frame>
  );
}
