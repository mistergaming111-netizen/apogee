import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Cliche } from '../components/Cliche';
import { Voute } from '../components/Voute';
import { Frame } from '../components/Frame';
import { ResultCard } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { MISSIONS, type Mission } from '../lib/histoire';
import { L } from '../lib/i18n';
import { sample } from '../lib/questions';
import { dailyRng, pick } from '../lib/random';
import { recordResult, statOf, unlock } from '../lib/storage';
import { useSession } from '../lib/useSession';

/* ---------- La frise ---------- */
const FRESH = { row: [] as string[], i: 1, bad: [] as string[], done: false as boolean };
const BY = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
export function Frise({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, FRESH);
  const deck = useMemo(() => { const l: Mission[] = []; for (const m of sample(MISSIONS, MISSIONS.length, x.daily ? dailyRng(meta.key) : Math.random)) if (l.length < 9 && l.every((y) => y.year !== m.year)) l.push(m); return l; }, [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { i, bad, done } = x.s;
  const row = x.s.row.length ? x.s.row : [deck[0].id];
  const card = deck[i];
  const [last, setLast] = useState<string | null>(null);
  const won = bad.length <= 3;
  const pts = Math.max(8, 80 - bad.length * 16);
  const drop = (k: number) => {
    if (!card || done) return;
    const right = row.filter((r) => BY[r].at < card.at).length;
    const ok = right === k;
    const n = [...row.slice(0, right), card.id, ...row.slice(right)];
    const b = ok ? bad : [...bad, card.id];
    const end = i >= 8 || b.length > 3;
    (ok ? sfx.correct : sfx.wrong)();
    setLast(card.id);
    x.setS({ row: n, i: i + 1, bad: b, done: end });
    if (!end) return;
    if (!b.length) unlock('line');
    x.finish({ won: b.length <= 3, points: Math.max(8, 80 - b.length * 16), mark: 8 - b.length });
  };
  const gapBtn = (k: number) => <button key={`g${k}`} onClick={() => drop(k)} className="group flex h-11 w-full items-center gap-2 px-3" aria-label={L(`Placer ici, position ${k + 1}`, `Place here, position ${k + 1}`)} data-testid="gap" data-ok={import.meta.env.DEV && card ? String(row.filter((r) => BY[r].at < card.at).length === k) : undefined}><span className="h-1 flex-1 rounded-full bg-papier/40 group-hover:bg-soleil" /><span className="flex h-9 w-9 items-center justify-center rounded-full bg-papier text-nuit group-hover:bg-soleil"><Plus className="h-6 w-6" /></span><span className="h-1 flex-1 rounded-full bg-papier/40 group-hover:bg-soleil" /></button>;
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      {done ? <div className="mb-6"><ResultCard won={won} title={bad.length ? L(`${bad.length} ${bad.length > 1 ? 'erreurs' : 'erreur'}`, `${bad.length} ${bad.length > 1 ? 'mistakes' : 'mistake'}`) : L('Frise parfaite', 'Perfect timeline')} points={pts} name={meta.name} daily={x.daily} onNext={() => (setLast(null), x.next())} grid={deck.slice(1, i).map((d) => (bad.includes(d.id) ? '⚫' : '🟡')).join('')} /></div> : card && (
        <motion.div key={card.id} initial={{ y: -40, rotate: -2 }} animate={{ y: 0, rotate: 0 }} className="sticky top-[4.500rem] z-10 mb-4 flex items-center justify-between gap-4 rounded bg-soleil p-5 text-nuit"><h2 className="text-2xl sm:text-3xl">{card.name}</h2><span className="shrink-0 font-bold tabular-nums">{i} / 8</span></motion.div>
      )}
      {!done && <p className="mb-1 text-center text-lg text-papier">{L(`Touche l’endroit où la placer. ${3 - bad.length} ${3 - bad.length > 1 ? 'erreurs permises' : 'erreur permise'}.`, `Tap where it goes. ${3 - bad.length} ${3 - bad.length === 1 ? 'mistake' : 'mistakes'} left.`)}</p>}
      <div>
        {!done && gapBtn(0)}
        {row.map((r, k) => { const m = BY[r]; const isLast = r === last; return <div key={r}><motion.div layout className={`flex items-start gap-5 rounded px-5 py-3 ${bad.includes(r) ? 'bg-encre-3' : 'bg-tole'} ${done ? 'mb-2' : ''}`}><b className="w-14 shrink-0 text-2xl font-bold tabular-nums leading-tight">{m.year}</b><span className="flex-1"><b className="text-xl leading-tight">{m.name}</b>{(isLast || done) && <span className="block text-lg leading-snug">{m.story}</span>}</span>{m.photo && <Cliche id={m.photo} size={250} credit={false} className={`shrink-0 rounded ${isLast ? 'h-32 w-32 sm:h-40 sm:w-52' : 'h-16 w-20'}`} />}</motion.div>{!done && gapBtn(k + 1)}</div>; })}
      </div>
    </Frame>
  );
}

/* ---------- Avant ou après ---------- */
const couple = (n: number): [Mission, Mission] => { for (;;) { const [a, b] = [pick(MISSIONS), pick(MISSIONS)]; const g = Math.abs(a.year - b.year); if (g >= 1 && g <= Math.max(5, 40 - n * 4)) return [a, b]; } };
export function Avant({ meta }: { meta: Mode }) {
  const [n, setN] = useState(0);
  const [pair, setPair] = useState(() => couple(0));
  const [pickd, setPickd] = useState<string | null>(null);
  const [end, setEnd] = useState<{ won: boolean; points: number } | null>(null);
  const first = pair[0].at < pair[1].at ? pair[0] : pair[1];
  const ok = pickd === first.id;
  const choose = (id: string) => { if (pickd) return; setPickd(id); (id === first.id ? sfx.correct : sfx.wrong)(); };
  const next = () => {
    if (ok) { setN(n + 1); setPair(couple(n + 1)); setPickd(null); return sfx.click(); }
    const r = { won: n >= 8, points: Math.max(3, n * 7) };
    recordResult({ mode: 'avant', daily: false, ...r, mark: n });
    (r.won ? sfx.victory : sfx.defeat)();
    setEnd(r);
  };
  return (
    <Frame meta={meta}>
      {end ? <ResultCard won={end.won} title={L(`${n} d’affilée`, `${n} in a row`)} points={end.points} name={meta.name} grid={'🟡'.repeat(Math.min(20, n)) || '⚫'} onNext={() => { setN(0); setPair(couple(0)); setPickd(null); setEnd(null); }}>{end.won ? L('L’histoire n’a pas de secret pour toi.', 'History holds no secrets for you.') : L('Il en faut 8 pour gagner.', 'It takes 8 to win.')}</ResultCard> : (
        <div className="ap-sheet p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4"><h2 className="text-3xl">{L('Lequel est arrivé en premier ?', 'Which came first?')}</h2><span className="shrink-0 pt-1 text-right font-bold leading-tight">{L('Série', 'Streak')} {n}<span className="block font-medium text-encre-2">{L('Record', 'Best')} {statOf('avant').best}</span></span></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">{pair.map((m) => <button key={m.id} disabled={!!pickd} onClick={() => choose(m.id)} className={`min-h-[150px] overflow-hidden rounded border p-5 text-left ${!pickd ? 'border-encre/30 hover:border-soleil hover:bg-tole-2' : m === first ? 'border-ok bg-ok text-white' : m.id === pickd ? 'ap-shake border-ko bg-ko text-white' : 'border-encre-3'}`} data-testid="choice-option" data-ok={import.meta.env.DEV ? String(m === first) : undefined}>{m.photo ? <Cliche id={m.photo} size={960} credit={false} className="-mx-5 -mt-5 mb-4 h-52" /> : <svg viewBox="0 0 450 200" preserveAspectRatio="xMidYMid slice" className="-mx-5 -mt-5 mb-4 block h-52 w-[calc(100%+2.5rem)] max-w-none" aria-hidden><Voute vers={m.at % 1 < 0.5 ? 'carene' : 'cygne'} w={450} h={200} net={2.4} champ={58} /></svg>}<b className="block text-2xl leading-tight">{m.name}</b>{pickd && <><b className="mt-2 block text-3xl font-bold">{m.year}</b><span className="mt-1 block text-lg leading-snug">{m.story}</span></>}</button>)}</div>
          {pickd && <div className="mt-4 text-right"><button className="ap-btn" onClick={next} autoFocus data-testid="choice-next">{ok ? L('Suivant', 'Next') : L('Voir mon score', 'See my score')}</button></div>}
        </div>
      )}
    </Frame>
  );
}
