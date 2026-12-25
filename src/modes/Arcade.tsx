import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Delete, Heart, RadioTower } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro, srcOf } from '../components/Astro';
import { Frame } from '../components/Frame';
import { useMaquette } from '../components/Maquette';
import { ResultCard } from '../components/ui';
import { Voute } from '../components/Voute';
import { nuageURL } from '../mission/nuage';
import type { Mode } from '../data/modes';
import { ASTRES } from '../lib/astres';
import { sfx } from '../lib/audio';
import { ATOMS, drop, fresh, IRON, PAY, seed, slide, stuck, type Tile } from '../lib/fusion';
import { L } from '../lib/i18n';
import { judge, KEYS, wordOf, WORDS, type Mark } from '../lib/mots';
import { dailyRng, mulberry32, pick, shuffle } from '../lib/random';
import { read, recordResult, statOf, unlock, write, type ModeKey } from '../lib/storage';
import { num } from '../lib/unites';
import { useLoop } from '../lib/useLoop';
import { useSession } from '../lib/useSession';

const ART: Record<string, string> = Object.fromEntries(ASTRES.map((a) => [a.id, a.art]));
const DEV = import.meta.env.DEV;
type End = { won: boolean; points: number };
const close = (mode: ModeKey, e: End, mark: number, found?: string[]) => { recordResult({ mode, daily: false, ...e, mark, found }); (e.won ? sfx.victory : sfx.defeat)(); };
type Dir = [number, number];
const DIRS: Record<string, Dir> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
/** Flèches du clavier et glissement du doigt. `live` tourne dès le geste, sans attendre qu'on relâche. */
function useSwipe(on: boolean, fn: (d: Dir) => void, live = false) {
  const f = useRef(fn);
  f.current = fn;
  const at = useRef<[number, number] | null>(null);
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { const d = DIRS[e.code]; if (d) { e.preventDefault(); f.current(d); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [on]);
  const move = (e: React.PointerEvent, min: number) => {
    if (!at.current) return;
    const [x, y] = [e.clientX - at.current[0], e.clientY - at.current[1]];
    if (Math.max(Math.abs(x), Math.abs(y)) < min) return;
    at.current = live ? [e.clientX, e.clientY] : null;
    f.current(Math.abs(x) > Math.abs(y) ? [0, Math.sign(x)] : [Math.sign(y), 0]);
  };
  return {
    onPointerDown: (e: React.PointerEvent) => { at.current = [e.clientX, e.clientY]; },
    onPointerMove: (e: React.PointerEvent) => move(e, 26),
    onPointerUp: () => { at.current = null; },
    onPointerCancel: () => { at.current = null; },
  };
}
const Best = ({ k, unit }: { k: ModeKey; unit: (n: number) => string }) => { const b = statOf(k).best; return b ? <span className="text-papier">{L('Record', 'Best')} <b>{unit(b)}</b></span> : <span />; };

/* ---------- Fusion ---------- */
export function Fusion({ meta }: { meta: Mode }) {
  const [l, setL] = useState<Tile[]>(() => { const s = read<Tile[] | null>('fusion', null); if (s) seed(Math.max(...s.map((t) => t.id)) + 1); return s ?? fresh(); });
  const [end, setEnd] = useState<(End & { top: number }) | null>(null);
  const live = l.filter((t) => !t.gone);
  const top = Math.max(...live.map((t) => t.v));
  const cur = useRef(l);
  cur.current = l;
  const finish = (list: Tile[]) => {
    const t = Math.max(...list.filter((x) => !x.gone).map((x) => x.v));
    const sum = list.filter((x) => !x.gone).reduce((n, x) => n + PAY[x.v] * 0.4, 0);
    const e = { won: t >= IRON, points: Math.max(2, Math.round(PAY[t] + sum * 0.3)), top: t };
    write('fusion', null);
    close('fusion', e, t);
    setEnd(e);
  };
  const go = (d: Dir) => {
    if (end) return;
    const s = slide(cur.current, d[0], d[1]);
    if (!s) return;
    const best = Math.max(0, ...s.made);
    if (best) { if (best > top) (best >= IRON ? sfx.legend : sfx.discover)(); else sfx.star(best); } else sfx.tick();
    if (best >= IRON) unlock('iron');
    if (best >= IRON + 1) unlock('nova');
    const n = drop(s.l);
    cur.current = n;
    setL(n);
    write('fusion', n);
    if (stuck(n)) window.setTimeout(() => finish(n), 500);
  };
  const swipe = useSwipe(!end, go);
  const again = () => { sfx.click(); const n = fresh(); setL(n); setEnd(null); };
  const a = ATOMS[top];
  return (
    <Frame meta={meta}>
      {end && <div className="mb-5"><ResultCard won={end.won} title={end.won ? L(`Tu as fabriqué : ${ATOMS[end.top].name.toLowerCase()}`, `You made: ${ATOMS[end.top].name.toLowerCase()}`) : L('L’étoile s’éteint', 'The star goes out')} points={end.points} name={meta.name} grid={`${ATOMS.slice(0, end.top + 1).map((x) => x.s).join(' ')}`} onNext={again}>{a.why}</ResultCard></div>}
      <div className="grid items-start gap-5 md:grid-cols-[minmax(0,470px)_1fr]">
        <div {...swipe} className="ap-night aspect-square w-full touch-none select-none p-[2.5%]" data-testid="fusion">
          <div className="relative h-full w-full">
            {Array.from({ length: 16 }, (_, i) => <span key={i} className="absolute h-[23.2%] w-[23.2%] rounded bg-nuit-2" style={{ left: `${(i % 4) * 25.6}%`, top: `${Math.floor(i / 4) * 25.6}%` }} />)}
            {l.map((t) => { const x = ATOMS[t.v]; return (
              <span key={t.id} className="absolute h-[23.2%] w-[23.2%] transition-[left,top] duration-[110ms] ease-out" style={{ left: `${t.c * 25.6}%`, top: `${t.r * 25.6}%`, zIndex: t.gone ? 1 : 2 }}>
                <span key={t.pop ? `p${t.v}` : 'n'} className={`flex h-full w-full flex-col items-center justify-center rounded leading-none ${t.gone ? '' : 'ap-pop'}`} style={{ background: x.bg, color: x.ink, animationDuration: '.22s', animationDelay: t.pop ? '.06s' : '0s' }}><b className="text-[clamp(1.6rem,7vw,2.8rem)] font-bold tracking-tight">{x.s}</b><span className="mt-1 hidden text-sm font-semibold sm:block">{x.name}</span></span>
              </span>
            ); })}
          </div>
        </div>
        <div className="ap-sheet p-5">
          <div className="flex items-center gap-4"><span className="flex h-20 w-20 shrink-0 items-center justify-center rounded text-4xl font-bold" style={{ background: a.bg, color: a.ink }}>{a.s}</span><h2 className="text-3xl">{a.name}</h2></div>
          <p className="mt-3 text-xl leading-snug" aria-live="polite">{a.why}</p>
          <ol className="mt-4 flex flex-wrap gap-1.5" aria-label={L('Étapes', 'Steps')}>{ATOMS.map((x, i) => <li key={x.s} className="flex h-9 min-w-9 items-center justify-center rounded-lg px-1 font-bold" style={i <= top ? { background: x.bg, color: x.ink } : { background: 'rgb(var(--encre-3) / .5)', color: 'rgb(var(--encre-2))' }}>{i <= top || i <= IRON ? x.s : '?'}</li>)}</ol>
          {!end && live.length > 2 && <button className="ap-btn2 mt-5" onClick={() => finish(l)} data-testid="stop">{L('Arrêter et encaisser', 'Stop and cash in')}</button>}
        </div>
      </div>
    </Frame>
  );
}

/* ---------- Comète ---------- */
const N = 17;
interface Snake { body: Dir[]; dir: Dir; turns: Dir[]; ice: Dir; rocks: { p: Dir; id: string }[]; n: number; acc: number }
const ICE = [
  L('Une comète perd plusieurs tonnes de glace par seconde près du Soleil.', 'Near the Sun, a comet loses several tonnes of ice every second.'),
  L('Une comète a deux queues : une de poussière, courbée, et une de gaz, toute droite.', 'A comet has two tails: a curved one of dust and a dead straight one of gas.'),
  L('Tchouri sent l’œuf pourri, l’écurie et l’amande amère, d’après le nez électronique de Rosetta.', 'Comet 67P smells of rotten eggs, stables and bitter almonds, according to Rosetta’s electronic nose.'),
  L('La queue de la comète Hyakutake dépassait 500 millions de kilomètres.', 'Comet Hyakutake’s tail stretched more than 500 million kilometres.'),
  L('En 1910, des gens ont acheté des pilules anti-comète avant le passage de Halley.', 'In 1910 people bought anti-comet pills ahead of Halley’s visit.'),
];
const eq = (a: Dir, b: Dir) => a[0] === b[0] && a[1] === b[1];
const begin = (): Snake => ({ body: [[8, 6], [8, 5], [8, 4], [8, 3]], dir: [0, 1], turns: [], ice: [8, 12], rocks: [], n: 0, acc: 0 });
export function Comete({ meta }: { meta: Mode }) {
  const s = useRef<Snake>(begin());
  const [on, setOn] = useState(false);
  const [end, setEnd] = useState<(End & { n: number; why: string }) | null>(null);
  const free = (g: Snake): Dir => { for (;;) { const p: Dir = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; const h = g.body[0]; if (!g.body.some((b) => eq(b, p)) && !g.rocks.some((r) => eq(r.p, p)) && !eq(g.ice, p) && Math.abs(p[0] - h[0]) + Math.abs(p[1] - h[1]) > 4) return p; } };
  const start = () => { s.current = begin(); setEnd(null); setOn(true); sfx.warp(); };
  const turn = (d: Dir) => { const g = s.current; const last = g.turns[g.turns.length - 1] ?? g.dir; if (g.turns.length < 2 && !(last[0] === -d[0] && last[1] === -d[1]) && !eq(last, d)) g.turns.push(d); };
  const swipe = useSwipe(on, turn, true);
  useLoop(on, (dt) => {
    const g = s.current;
    g.acc += dt;
    const step = Math.max(0.075, 0.17 - g.n * 0.0032);
    if (g.acc < step) return;
    g.acc = Math.min(step, g.acc - step);
    g.dir = g.turns.shift() ?? g.dir;
    const h: Dir = [(g.body[0][0] + g.dir[0] + N) % N, (g.body[0][1] + g.dir[1] + N) % N];
    const eat = eq(h, g.ice);
    const body = eat ? g.body : g.body.slice(0, -1);
    if (body.some((b) => eq(b, h)) || g.rocks.some((r) => eq(r.p, h))) {
      sfx.boom();
      const e = { won: g.n >= 15, points: Math.max(3, Math.round(g.n * 3.2)), n: g.n, why: pick(ICE) };
      if (g.n >= 30) unlock('tail');
      close('comete', e, g.n, ['halley']);
      setEnd(e);
      setOn(false);
      return;
    }
    g.body = [h, ...body];
    if (!eat) return;
    g.n++;
    sfx.star(g.n);
    g.ice = free(g);
    if (g.n % 4 === 0 && g.rocks.length < 9) g.rocks.push({ p: free(g), id: ['mars', 'lune', 'neptune', 'venus', 'io', 'mercure', 'uranus', 'jupiter', 'vesta'][g.rocks.length] });
  });
  const g = s.current;
  const rocks = useMemo(() => g.rocks.map((r) => <svg key={r.id} x={r.p[1] + 0.02} y={r.p[0] + 0.02} width="0.96" height="0.96" viewBox="0 0 200 200"><Astro id={r.id} art={ART[r.id]} size={200} /></svg>), [g.rocks.length, on]); // eslint-disable-line react-hooks/exhaustive-deps
  const [hy, hx] = g.body[0];
  return (
    <Frame meta={meta}>
      {end && <div className="mb-5"><ResultCard won={end.won} title={L(`${end.n} ${end.n > 1 ? 'glaçons avalés' : 'glaçon avalé'}`, `${end.n} ice ${end.n === 1 ? 'chunk' : 'chunks'}`)} points={end.points} name={meta.name} grid={`☄️ ${end.n}`} onNext={start}>{end.why}</ResultCard></div>}
      <div className="mx-auto" style={{ maxWidth: 'max(343px, min(620px, calc(100vh - 320px)))' }}>
        <div className="mb-2 flex justify-between text-xl font-bold text-papier"><span data-testid="count">{L(`${g.n} ${g.n > 1 ? 'glaçons' : 'glaçon'}`, `${g.n} ${g.n === 1 ? 'chunk' : 'chunks'}`)}</span><Best k="comete" unit={(n) => String(n)} /></div>
        <div className="relative overflow-hidden rounded bg-nuit" {...swipe}>
          <svg viewBox={`0 0 ${N} ${N}`} className="block aspect-square w-full touch-none select-none" data-testid="snake" data-state={DEV ? JSON.stringify({ h: g.body[0], ice: g.ice, d: g.dir }) : undefined}>
            <Voute vers="cassiopee" w={N} h={N} net={1200 / N} champ={58} force={0.8} />
            {rocks}
            <g transform={`translate(${g.ice[1] + 0.5} ${g.ice[0] + 0.5})`}><path className="ap-beat" d="M0-.44.38-.2v.42L0 .44-.38.22V-.2z" fill="#bfe8f4" /><path d="M0-.44.38-.2 0 0-.38-.2z" fill="#fff" /></g>
            {g.body.flatMap((b, i) => { if (!i) return []; const a = g.body[i - 1]; const lie = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1; return (lie ? [0.75, 0.5, 0.25, 0] : [0]).map((t) => { const k = 1 - (i - t) / (g.body.length + 1); return <circle key={`${i}-${t}`} cx={b[1] + (a[1] - b[1]) * t + 0.5} cy={b[0] + (a[0] - b[0]) * t + 0.5} r={0.34 + k * 0.36} fill="url(#queue)" opacity={0.2 + k * 0.4} />; }); })}
            <g transform={`translate(${hx + 0.5} ${hy + 0.5})`}><circle r="1.150" fill="url(#coma)" /><circle r=".3" fill="#5a5650" /><circle cx="-.07" cy="-.08" r=".2" fill="#cfc8bc" /></g>
            <defs><radialGradient id="queue"><stop offset="0" stopColor="#e8f3ff" stopOpacity=".95" /><stop offset=".45" stopColor="#7fb6ff" stopOpacity=".5" /><stop offset="1" stopColor="#7fb6ff" stopOpacity="0" /></radialGradient><radialGradient id="coma"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".35" stopColor="#c6f0e2" stopOpacity=".6" /><stop offset="1" stopColor="#8fd8c4" stopOpacity="0" /></radialGradient></defs>
          </svg>
          {!on && !end && <Ready onStart={start} text={L('Les bords se rejoignent : en sortant à droite, tu reviens à gauche.', 'The edges wrap: leave on the right and you come back on the left.')} />}
        </div>
        <Pad on={on} go={turn} />
      </div>
    </Frame>
  );
}
const Ready = ({ text, onStart }: { text: string; onStart: () => void }) => <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-nuit/70 p-6 text-center text-papier"><p className="max-w-sm text-2xl font-bold leading-snug">{text}</p><button className="ap-btn" onClick={onStart} data-testid="start">{L('C’est parti', 'Let’s go')}</button></div>;
/** Croix directionnelle, pour le téléphone. */
const Pad = ({ on, go }: { on: boolean; go: (d: Dir) => void }) => (
  <div className={`mx-auto mt-4 grid w-52 grid-cols-3 gap-1.5 md:hidden ${on ? '' : 'opacity-40'}`}>
    {([[null, 'u', null], ['l', 'd', 'r']] as const).flat().map((k, i) => { if (!k) return <span key={i} />; const [I, d, t] = { u: [ArrowUp, [-1, 0], L('Haut', 'Up')], d: [ArrowDown, [1, 0], L('Bas', 'Down')], l: [ArrowLeft, [0, -1], L('Gauche', 'Left')], r: [ArrowRight, [0, 1], L('Droite', 'Right')] }[k] as [typeof ArrowUp, Dir, string]; return <button key={k} aria-label={t} className="flex h-16 touch-none items-center justify-center rounded-2xl bg-nuit text-papier active:bg-soleil active:text-nuit" onPointerDown={() => go(d)}><I className="h-8 w-8" /></button>; })}
  </div>
);

/* ---------- Champ de débris ---------- */
const S = 9;
const JUNK = 12;
interface Field { mines: number[]; open: number[]; flags: number[]; t: number; done: boolean; won: boolean }
const around = (i: number) => { const [r, c] = [Math.floor(i / S), i % S]; const out: number[] = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if (y >= 0 && y < S && x >= 0 && x < S && (y !== r || x !== c)) out.push(y * S + x); return out; };
/** Ouvre une case, et toute la zone vide autour. */
const spread = (from: number, mines: number[], open: number[]) => { const o = new Set(open); const q = [from]; while (q.length) { const i = q.pop()!; if (o.has(i)) continue; o.add(i); if (!around(i).some((n) => mines.includes(n))) q.push(...around(i)); } return [...o]; };
const makeField = (rng: () => number): Field => {
  const at = shuffle(Array.from({ length: S * S }, (_, i) => i).filter((i) => { const [r, c] = [Math.floor(i / S), i % S]; return r > 1 && r < S - 2 && c > 1 && c < S - 2; }), rng)[0];
  const safe = [at, ...around(at)];
  const mines = shuffle(Array.from({ length: S * S }, (_, i) => i).filter((i) => !safe.includes(i)), rng).slice(0, JUNK);
  return { mines, open: spread(at, mines, []), flags: [], t: 0, done: false, won: false };
};
const TINT = ['', '#0f6e73', '#1f5fa8', '#c23a2a', '#7a2458', '#8a4a1c', '#0a0e15', '#0a0e15', '#0a0e15'];
const TRASH = [
  L('Plus de 35 000 débris de plus de dix centimètres sont suivis un par un autour de la Terre.', 'More than 35,000 pieces of debris over ten centimetres wide are tracked one by one around the Earth.'),
  L('Un écrou en orbite frappe avec l’énergie d’une voiture lancée. Il file à 28 000 km/h.', 'A nut in orbit hits like a speeding car. It is travelling at 28,000 km/h.'),
  L('Vanguard 1, lancé en 1958, tourne toujours. C’est le plus vieil objet humain dans l’espace.', 'Vanguard 1, launched in 1958, is still up there. It is the oldest human object in space.'),
  L('Une astronaute a perdu sa sacoche à outils en 2008. Des amateurs l’ont suivie au télescope pendant des mois.', 'An astronaut lost her tool bag in 2008. Amateurs followed it with telescopes for months.'),
  L('En 2016, un éclat de peinture a fêlé une vitre de la Station spatiale.', 'In 2016 a fleck of paint chipped a window on the Space Station.'),
];
export function Debris({ meta }: { meta: Mode }) {
  const daily0 = useMemo(() => makeField(dailyRng('debris')), []);
  const { daily, setDaily, run, s, setS, next, finish } = useSession<Field>('debris', daily0);
  const [flag, setFlag] = useState(false);
  const press = useRef({ t: 0, long: false });
  const at = useRef(Date.now() - s.t * 1000);
  const [, beat] = useState(0);
  // En partie libre, un nouveau champ à chaque fois.
  useEffect(() => { if (!daily) setS(makeField(mulberry32(Math.floor(Math.random() * 1e9)))); }, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { at.current = Date.now() - s.t * 1000; }, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.done) return; const id = window.setInterval(() => beat((n) => n + 1), 1000); return () => window.clearInterval(id); }, [s.done, run]);
  const secs = s.done ? s.t : Math.round((Date.now() - at.current) / 1000);
  const mark = (i: number) => { if (s.done || s.open.includes(i)) return; sfx.click(); setS({ ...s, t: secs, flags: s.flags.includes(i) ? s.flags.filter((x) => x !== i) : [...s.flags, i] }); };
  const dig = (i: number) => {
    if (s.done) return;
    // Sur un chiffre dont toutes les balises sont posées, ouvre les voisines.
    let list = [i];
    if (s.open.includes(i)) { const near = around(i); const n = near.filter((x) => s.mines.includes(x)).length; if (!n || near.filter((x) => s.flags.includes(x)).length !== n) return; list = near.filter((x) => !s.flags.includes(x) && !s.open.includes(x)); if (!list.length) return; }
    if (s.flags.includes(i)) return;
    if (list.some((x) => s.mines.includes(x))) { sfx.boom(); setS({ ...s, t: secs, done: true, won: false }); return finish({ won: false, points: Math.round(s.open.length / 8), found: [], mark: 0 }); }
    const open = list.reduce((o, x) => spread(x, s.mines, o), s.open);
    const won = open.length >= S * S - JUNK;
    setS({ ...s, t: secs, open, done: won, won, flags: won ? s.mines : s.flags.filter((x) => !open.includes(x)) });
    if (!won) return sfx.star(Math.min(9, open.length - s.open.length - 1));
    if (secs < 90) unlock('clean');
    finish({ won: true, points: 45 + Math.max(0, Math.round((180 - secs) / 4)), mark: Math.max(1, 600 - secs), found: ['iss'] });
  };
  const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  const why = TRASH[s.mines[0] % TRASH.length];
  return (
    <Frame meta={meta} daily={daily} setDaily={setDaily}>
      {s.done && <div className="mb-5"><ResultCard won={s.won} title={s.won ? L(`Orbite nettoyée en ${time}`, `Orbit cleared in ${time}`) : L('Collision', 'Collision')} points={s.won ? 45 + Math.max(0, Math.round((180 - s.t) / 4)) : Math.round(s.open.length / 8)} name={meta.name} daily={daily} grid={`🛰️ ${s.won ? time : '💥'}`} onNext={next}>{why}</ResultCard></div>}
      <div className="mx-auto max-w-[560px]">
        <div className="mb-2 flex items-center justify-between gap-3 text-xl font-bold text-papier"><span>{L(`${Math.max(0, JUNK - s.flags.length)} débris à trouver`, `${Math.max(0, JUNK - s.flags.length)} left to find`)}</span><span className="tabular-nums">{time}</span><button aria-pressed={flag} onClick={() => (sfx.click(), setFlag(!flag))} className={`flex items-center gap-2 rounded-full border-2 px-4 py-1 text-lg ${flag ? 'border-soleil bg-soleil text-nuit' : 'border-papier/60'}`} data-testid="flag"><RadioTower className="h-5 w-5" /> {L('Balise', 'Beacon')}</button></div>
        <div className="ap-night grid select-none gap-1 p-2 sm:gap-1.5 sm:p-3" style={{ gridTemplateColumns: `repeat(${S},1fr)` }} data-testid="mines" data-answer={DEV ? s.mines.join(',') : undefined} onContextMenu={(e) => e.preventDefault()}>
          {Array.from({ length: S * S }, (_, i) => {
            const open = s.open.includes(i);
            const n = open ? around(i).filter((x) => s.mines.includes(x)).length : 0;
            const boom = s.done && s.mines.includes(i);
            const f = s.flags.includes(i);
            return (
              <button key={i} aria-label={open ? String(n) : f ? L('Balise', 'Beacon') : L('Case fermée', 'Closed square')} data-testid="square" onContextMenu={(e) => { e.preventDefault(); if (!press.current.long) mark(i); }}
                onPointerDown={(e) => { if (e.button) return; press.current.long = false; window.clearTimeout(press.current.t); press.current.t = window.setTimeout(() => { press.current.long = true; mark(i); }, 380); }}
                onPointerUp={() => window.clearTimeout(press.current.t)} onPointerLeave={() => window.clearTimeout(press.current.t)}
                onClick={() => { if (press.current.long) { press.current.long = false; return; } if (flag && !open) mark(i); else dig(i); }}
                className={`flex aspect-square items-center justify-center rounded text-2xl font-bold leading-none sm:text-3xl ${open ? 'bg-papier' : f ? 'bg-soleil text-nuit' : boom ? 'bg-rose' : 'bg-nuit-2 hover:brightness-150'}`} style={open ? { color: TINT[n] } : undefined}>
                {boom ? <Dead className={`h-[82%] w-[82%] ${s.won ? '' : 'ap-pop'}`} /> : open ? n || '' : f ? <RadioTower className="h-[62%] w-[62%]" /> : ''}
              </button>
            );
          })}
        </div>
      </div>
    </Frame>
  );
}
const Dead = ({ className }: { className: string }) => <svg viewBox="0 0 40 40" className={className} aria-hidden><g transform="rotate(-35 20 20)"><path d="M1 14h11v12H1zM28 14h11v12H28z" fill="#1f5fa8" /><path d="M12 19h16v2H12z" fill="#e9eef5" /><path d="M14 11h12v18H14z" fill="#e9eef5" /><path d="m16 15 4 4 4-4M16 27l4-4 4 4" stroke="#0a0e15" strokeWidth="2.200" fill="none" /></g></svg>;

/* ---------- Étage par étage ---------- */
interface Stack { l: { x: number; w: number }[]; x: number; w: number; dir: number; combo: number; perfect: number; bits: { x: number; w: number; y: number; vy: number; side: number }[]; flash: number; cam: number }
const FLOOR = 26;
const COLORS = ['#f4f2ec', '#f4f2ec', '#3b3f46', '#f4f2ec', '#d9d6cf', '#c4572e'];
const HEIGHTS: [number, string][] = [
  [6, L('Plus haut que l’Everest', 'Higher than Everest')], [10, L('Au-dessus des avions de ligne', 'Above the airliners')], [15, L('Record du saut en parachute, 41 km', 'Skydive record, 41 km')], [20, L('Ligne de Kármán : l’espace commence', 'Kármán line: space begins')], [28, L('Altitude de la Station spatiale', 'Space Station altitude')], [36, L('Au-dessus de Hubble', 'Above Hubble')], [45, L('Là où tournent les satellites GPS', 'Where the GPS satellites circle')], [60, L('Presque la Lune', 'Almost the Moon')],
];
const pile = (): Stack => ({ l: [{ x: 110, w: 180 }], x: 0, w: 180, dir: 1, combo: 0, perfect: 0, bits: [], flash: 0, cam: 0 });
export function Etages({ meta }: { meta: Mode }) {
  const s = useRef(pile());
  const [on, setOn] = useState(false);
  const [end, setEnd] = useState<(End & { n: number; p: number }) | null>(null);
  const start = () => { s.current = pile(); setEnd(null); setOn(true); sfx.click(); };
  useLoop(on, (dt) => {
    const g = s.current;
    const v = 165 + g.l.length * 9;
    g.x += g.dir * v * dt;
    if (g.x > 400 - g.w * 0.35) g.dir = -1;
    if (g.x < -g.w * 0.65) g.dir = 1;
    g.flash = Math.max(0, g.flash - dt * 3);
    const want = Math.max(0, (g.l.length - 8) * FLOOR);
    g.cam += (want - g.cam) * Math.min(1, dt * 7);
    for (const b of g.bits) { b.vy += 620 * dt; b.y += b.vy * dt; b.x += b.side * 46 * dt; }
    g.bits = g.bits.filter((b) => b.y < 900);
  });
  const lay = () => {
    if (!on) return;
    const g = s.current;
    const t = g.l[g.l.length - 1];
    const off = g.x - t.x;
    const n = g.l.length;
    if (Math.abs(off) >= t.w - 3) {
      const done = n - 1;
      const e = { won: done >= 12, points: Math.max(2, Math.round(done * 3.4 + g.perfect * 1.5)), n: done, p: g.perfect };
      if (done >= 25) unlock('tower');
      sfx.stage();
      close('etages', e, done);
      setEnd(e);
      setOn(false);
      return;
    }
    if (Math.abs(off) < 5) {
      g.combo++; g.perfect++; g.flash = 1;
      sfx.star(g.combo - 1);
      let w = t.w;
      if (g.combo % 3 === 0) w = Math.min(180, w + 22);
      g.l.push({ x: t.x - (w - t.w) / 2, w });
    } else {
      g.combo = 0;
      sfx.build();
      const w = t.w - Math.abs(off);
      const x = off > 0 ? g.x : t.x;
      g.bits.push({ x: off > 0 ? t.x + t.w : g.x, w: Math.abs(off), y: 440 - n * FLOOR, vy: -80, side: Math.sign(off) });
      g.l.push({ x, w });
    }
    g.w = g.l[g.l.length - 1].w;
    g.dir = n % 2 ? -1 : 1;
    g.x = n % 2 ? 400 - g.w * 0.4 : -g.w * 0.6;
  };
  useEffect(() => { if (!on) return; const k = (e: KeyboardEvent) => { if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); if (!e.repeat) lay(); } }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  const g = s.current;
  const n = g.l.length - 1;
  const y = (i: number) => 440 - i * FLOOR + g.cam;
  const sky = Math.min(1, n / 22);
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * sky)).join(' ')})`;
  const reached = HEIGHTS.filter(([k]) => n >= k).pop();
  return (
    <Frame meta={meta}>
      {end && <div className="mb-5"><ResultCard won={end.won} title={L(`${end.n} ${end.n > 1 ? 'étages' : 'étage'}`, `${end.n} ${end.n === 1 ? 'stage' : 'stages'}`)} points={end.points} name={meta.name} grid={`🚀 ${end.n}`} onNext={start}>{L(`${end.p} ${end.p > 1 ? 'poses parfaites' : 'pose parfaite'}. `, `${end.p} perfect ${end.p === 1 ? 'drop' : 'drops'}. `)}{L('Saturn V n’avait que trois étages, mais elle dépassait la statue de la Liberté.', 'Saturn V only had three stages, but it stood taller than the Statue of Liberty.')}</ResultCard></div>}
      <div className="relative mx-auto max-w-[620px] overflow-hidden rounded">
        <svg viewBox="0 0 400 480" className="block max-h-[calc(100vh-290px)] min-h-[420px] w-full cursor-pointer touch-none select-none" style={{ background: mix([44, 104, 176], [1, 2, 6]) }} onPointerDown={lay} data-testid="stack" data-off={DEV ? Math.round(g.x - g.l[g.l.length - 1].x) : undefined}>
          <defs><linearGradient id="tube"><stop offset="0" stopOpacity=".5" /><stop offset=".14" stopOpacity=".06" /><stop offset=".28" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopOpacity="0" /><stop offset=".78" stopOpacity=".45" /><stop offset="1" stopOpacity=".78" /></linearGradient><linearGradient id="air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b2a5c" stopOpacity="0" /><stop offset="1" stopColor="#bcd6ee" /></linearGradient></defs><path d="M-300 0h1000v480h-1000z" fill="url(#air)" opacity={1 - sky} />
          {sky < 1 && Array.from({ length: 9 }, (_, i) => { const p = 0.35 + (i % 3) * 0.28; const Y = 250 - i * 165 + g.cam * p; const w = 190 + (i % 3) * 90; return Y > -160 && Y < 480 ? <image key={i} href={nuageURL(i % 5)} x={((i * 0.618) % 1) * 460 - 130} y={Y} width={w} height={w / 2} opacity={(0.5 + (i % 3) * 0.16) * (1 - sky)} /> : null; })}
          {sky > 0 && <Voute vers="taureau" x={-300} y={-60} w={1000} h={600} opacity={sky ** 1.5} />}
          <path d={`M-300 ${466 + g.cam}h1000v200h-1000z`} fill="#4a4f57" /><path d={`M-300 ${466 + g.cam}h1000v5h-1000z`} fill="#8b919b" /><path d={`M300 ${466 + g.cam}V${150 + g.cam}h26V${466 + g.cam}M300 ${466 + g.cam}l26-32-26-32 26-32-26-32 26-32-26-32 26-32-26-32 26-32-26-28`} stroke="#c2c7cf" strokeWidth="2" fill="none" opacity=".45" />
          {HEIGHTS.map(([k, t]) => { const h = y(k); return h > -20 && h < 500 ? <g key={k}><path d={`M-300 ${h}H700`} stroke="#e9eef5" strokeWidth="1.500" strokeDasharray="3 8" opacity=".7" /><text x="10" y={h - 6} fontSize="13" fontWeight="700" fill="#e9eef5">{t}</text></g> : null; })}
          {g.l.map((b, i) => <g key={i}><rect x={b.x} y={y(i)} width={b.w} height={FLOOR - 1.5} rx="1" fill={COLORS[i % 6]} /><rect x={b.x} y={y(i)} width={b.w} height={FLOOR - 1.5} fill="url(#tube)" /><path d={`M${b.x} ${y(i) + 3}h${b.w}M${b.x} ${y(i) + FLOOR - 5}h${b.w}`} stroke="#000" strokeWidth=".8" opacity=".35" />{i === n && g.flash > 0 && <rect x={b.x - g.flash * 12} y={y(i) - g.flash * 7} width={b.w + g.flash * 24} height={FLOOR + g.flash * 14} rx="6" fill="none" stroke="#fff" strokeWidth="3" opacity={g.flash} />}</g>)}
          {g.bits.map((b, i) => <rect key={i} x={b.x} y={b.y + g.cam} width={b.w} height={FLOOR - 2} rx="3" fill="#b9b0a0" />)}
          {on && <g><rect x={g.x} y={y(n + 1)} width={g.w} height={FLOOR - 1.5} rx="1" fill={COLORS[(n + 1) % 6]} /><rect x={g.x} y={y(n + 1)} width={g.w} height={FLOOR - 1.5} fill="url(#tube)" /></g>}
          <text x="384" y="54" textAnchor="end" fontSize="52" fontWeight="900" fill="#e9eef5" data-testid="floors">{n}</text>
        </svg>
        {!on && !end && <Ready onStart={start} text={L('Touche l’écran quand l’étage est bien aligné.', 'Tap when the stage lines up.')} />}
      </div>
      <p className="mx-auto mt-3 flex min-h-[2em] max-w-[620px] justify-between gap-4 text-lg text-papier"><span>{on && (g.combo > 1 ? <b>{L(`${g.combo} poses parfaites d’affilée`, `${g.combo} perfect in a row`)}</b> : reached?.[1])}</span><Best k="etages" unit={(x) => L(`${x} étages`, `${x} stages`)} /></p>
    </Frame>
  );
}

/* ---------- Mot secret ---------- */
interface Guess { w: string; tries: string[]; done: boolean; won: boolean }
export function Mot({ meta }: { meta: Mode }) {
  const daily0 = useMemo<Guess>(() => ({ w: pick(WORDS, dailyRng('mot')).w, tries: [], done: false, won: false }), []);
  const { daily, setDaily, run, s, setS, next, finish } = useSession<Guess>('mot', daily0);
  const [cur, setCur] = useState('');
  const [shake, setShake] = useState(false);
  useEffect(() => { setCur(''); if (!daily) { const seenW = read<string[]>('mots', []); const all = WORDS.map((x) => x.w); const left = all.filter((x) => !seenW.includes(x)); const w = pick(left.length ? left : all); write('mots', left.length ? [...seenW, w] : [w]); setS({ w, tries: [], done: false, won: false }); } }, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  const word = wordOf(s.w);
  const n = word.w.length;
  const pay = (k: number) => [90, 80, 65, 50, 40, 30][k - 1] ?? 0;
  const send = () => {
    if (cur.length < n) { setShake(true); sfx.tick(); window.setTimeout(() => setShake(false), 350); return; }
    const tries = [...s.tries, cur];
    const won = cur === word.w;
    const done = won || tries.length >= 6;
    judge(cur, word.w).forEach((m, i) => window.setTimeout(() => (m === 2 ? sfx.star(i + 2) : m === 1 ? sfx.star(0) : sfx.tick()), 90 + i * 130));
    setS({ ...s, tries, done, won });
    setCur('');
    if (!done) return;
    if (won && tries.length <= 2) unlock('word2');
    window.setTimeout(() => finish({ won, points: won ? pay(tries.length) : 5, mark: won ? 7 - tries.length : 0 }), n * 130 + 250);
  };
  const type = (k: string) => { if (s.done) return; if (k === '⏎') return send(); if (k === '⌫') { sfx.tick(); return setCur((c) => c.slice(0, -1)); } if (cur.length < n) { sfx.click(); setCur((c) => (c.length < n ? c + k : c)); } };
  useEffect(() => { const on = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') (e.preventDefault(), type('⏎')); else if (e.key === 'Backspace') (e.preventDefault(), type('⌫')); else { const k = e.key.normalize('NFD')[0].toUpperCase(); if (e.key.length === 1 && /[A-Z]/.test(k)) type(k); } }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); });
  const known: Record<string, Mark> = {};
  s.tries.forEach((t) => judge(t, word.w).forEach((m, i) => { known[t[i]] = Math.max(known[t[i]] ?? 0, m) as Mark; }));
  const rows = [...s.tries, ...(s.done ? [] : [cur]), ...Array(6).fill('')].slice(0, 6);
  const grid = s.tries.map((t) => judge(t, word.w).map((m) => ['⬛', '🟠', '🟡'][m]).join('')).join('\n');
  return (
    <Frame meta={meta} daily={daily} setDaily={setDaily}>
      {s.done && <div className="mb-5"><ResultCard won={s.won} title={s.won ? L(`« ${word.show} », en ${s.tries.length} ${s.tries.length > 1 ? 'essais' : 'essai'}`, `“${word.show}”, in ${s.tries.length} ${s.tries.length === 1 ? 'guess' : 'guesses'}`) : L(`C’était « ${word.show} »`, `It was “${word.show}”`)} points={s.won ? pay(s.tries.length) : 5} name={meta.name} daily={daily} grid={grid} onNext={next}>{word.why}</ResultCard></div>}
      <div className="ap-sheet mx-auto max-w-[620px] p-4 sm:p-6" data-testid="word" data-answer={DEV ? word.w : undefined}>
        <div className="mx-auto grid gap-1.5" style={{ maxWidth: n * 66 }}>
          {rows.map((t: string, r) => { const sent = r < s.tries.length; const m = sent ? judge(t, word.w) : null; return (
            <div key={r} className={`grid gap-1.5 ${shake && r === s.tries.length ? 'ap-shake' : ''}`} style={{ gridTemplateColumns: `repeat(${n},1fr)` }}>
              {Array.from({ length: n }, (_, i) => <span key={`${i}${sent}`} className={`flex aspect-square items-center justify-center rounded border text-[clamp(1.2rem,6vw,2rem)] font-bold ${m ? 'ap-pop' : ''} ${!m ? (t[i] ? 'border-encre/30' : 'border-encre-3') : m[i] === 2 ? 'border-soleil bg-soleil text-nuit' : m[i] === 1 ? 'border-soleil bg-papier' : 'border-nuit bg-nuit text-papier/80'}`} style={m ? { animationDelay: `${i * 0.13}s`, animationDuration: '.3s' } : undefined}>{t[i] ?? ''}</span>)}
            </div>
          ); })}
        </div>
        {!s.done && <div className="mt-5 space-y-1.5">{KEYS.map((row, r) => <div key={row} className="flex justify-center gap-1 sm:gap-1.5">{r === 2 && <button className="flex h-12 items-center rounded-xl bg-canard px-3 font-bold text-papier" onClick={() => type('⏎')} data-testid="send">{L('Valider', 'Enter')}</button>}{[...row].map((k) => <button key={k} onClick={() => type(k)} className={`h-12 min-w-0 max-w-[46px] flex-1 rounded-xl border-2 text-lg font-bold sm:text-xl ${known[k] === 2 ? 'border-soleil bg-soleil text-nuit' : known[k] === 1 ? 'border-soleil bg-tole-2' : known[k] === 0 ? 'border-transparent bg-encre-3/50 text-encre-2 opacity-60' : 'border-transparent bg-tole-2'}`}>{k}</button>)}{r === 2 && <button className="flex h-12 items-center rounded-xl bg-tole-2 px-3" onClick={() => type('⌫')} aria-label={L('Effacer', 'Delete')}><Delete className="h-6 w-6" /></button>}</div>)}</div>}
      </div>
    </Frame>
  );
}

/* ---------- Bouclier ---------- */
interface Rock { id: number; x: number; y: number; vx: number; vy: number; r: number; big: boolean; art: string }
interface Shot { x: number; y: number; tx: number; ty: number }
interface Boom { x: number; y: number; t: number; bad?: boolean }
interface War { wave: number; left: number; wait: number; hp: number; kills: number; ammo: number; id: number; rocks: Rock[]; shots: Shot[]; booms: Boom[]; pause: number; load: number }
const war = (): War => ({ wave: 1, left: 7, wait: 0.6, hp: 3, kills: 0, ammo: 6, id: 0, rocks: [], shots: [], booms: [], pause: 1.2, load: 0 });
const [BW, BH, GROUND, BLAST] = [800, 640, 566, 62];
const ROCKS = ['bennu', 'vesta', 'psyche', 'hyperion', 'phobos'];
export function Bouclier({ meta }: { meta: Mode }) {
  const garde = useMaquette('sonde', { yaw: 14, pitch: 22, w: 660, h: 372, reflet: '#3d6da8' });
  const s = useRef(war());
  const svg = useRef<SVGSVGElement>(null);
  const [on, setOn] = useState(false);
  const [end, setEnd] = useState<(End & { wave: number; kills: number }) | null>(null);
  const start = () => { s.current = war(); setEnd(null); setOn(true); sfx.launch(); };
  useLoop(on, (dt) => {
    const g = s.current;
    if (g.pause > 0) { g.pause -= dt; } else if (g.left > 0) {
      g.wait -= dt;
      if (g.wait <= 0) {
        const big = g.wave > 1 && Math.random() < 0.22;
        const x = 60 + Math.random() * (BW - 120);
        const v = (big ? 48 : 62 + Math.random() * 30) + g.wave * 9;
        const a = Math.atan2(GROUND, 120 + Math.random() * (BW - 240) - x);
        g.rocks.push({ id: g.id++, x, y: -40, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: big ? 40 : 24, big, art: ROCKS[g.id % ROCKS.length] });
        g.left--;
        g.wait = Math.max(0.5, 1.7 - g.wave * 0.14) * (0.6 + Math.random() * 0.8);
      }
    }
    // Les intercepteurs se rechargent en continu.
    g.load += dt;
    if (g.load > 0.62) { g.load = 0; g.ammo = Math.min(6, g.ammo + 1); }
    for (const p of g.shots) { const d = Math.hypot(p.tx - p.x, p.ty - p.y); const m = 900 * dt; if (d <= m) { p.x = p.tx; p.y = p.ty; g.booms.push({ x: p.tx, y: p.ty, t: 0 }); p.tx = -1; sfx.stage(); } else { p.x += ((p.tx - p.x) / d) * m; p.y += ((p.ty - p.y) / d) * m; } }
    g.shots = g.shots.filter((p) => p.tx >= 0);
    for (const b of g.booms) b.t += dt;
    g.booms = g.booms.filter((b) => b.t < 0.75);
    const add: Rock[] = [];
    g.rocks = g.rocks.filter((r) => {
      r.x += r.vx * dt; r.y += r.vy * dt;
      const hit = g.booms.some((b) => !b.bad && b.t > 0.02 && Math.hypot(b.x - r.x, b.y - r.y) < Math.sin(Math.min(1, b.t / 0.75) * 3.1416) * BLAST + r.r * 0.7);
      if (hit) {
        g.kills++;
        sfx.star(g.kills % 10);
        if (r.big) for (const k of [-1, 1]) add.push({ id: g.id++, x: r.x + k * 26, y: r.y - 16, vx: r.vx + k * 42, vy: r.vy * 1.12, r: 20, big: false, art: r.art });
        return false;
      }
      if (r.y > GROUND - 8) { g.hp--; g.booms.push({ x: r.x, y: GROUND, t: 0, bad: true }); sfx.boom(); return false; }
      return r.x > -90 && r.x < BW + 90;
    });
    g.rocks.push(...add);
    if (g.hp <= 0) {
      const w = g.wave - 1;
      const e = { won: w >= 5, points: Math.max(3, w * 13 + Math.round(g.kills * 0.5)), wave: w, kills: g.kills };
      if (w >= 8) unlock('wave8');
      close('bouclier', e, w, ['bennu']);
      setEnd(e);
      setOn(false);
    } else if (!g.left && !g.rocks.length && !g.shots.length) { g.wave++; g.left = 6 + g.wave * 2; g.pause = 1.5; g.ammo = 6; sfx.discover(); if (g.wave > 8) unlock('wave8'); }
  });
  const g = s.current;
  const fire = (e: React.PointerEvent) => {
    if (!on) return;
    const m = svg.current!.getScreenCTM()!;
    const [x, y] = [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d];
    if (g.ammo < 1 || y > GROUND - 30) return sfx.tick();
    g.ammo--;
    g.shots.push({ x: 400, y: GROUND - 34, tx: x, ty: y });
    sfx.click();
  };
  return (
    <Frame meta={meta}>
      {end && <div className="mb-5"><ResultCard won={end.won} title={L(`${end.wave} ${end.wave > 1 ? 'vagues repoussées' : 'vague repoussée'}`, `${end.wave} ${end.wave === 1 ? 'wave' : 'waves'} held off`)} points={end.points} name={meta.name} grid={`🛡️ ${end.wave}   ☄️ ${end.kills}`} onNext={start}>{L('En 2022, la sonde DART s’est écrasée exprès sur l’astéroïde Dimorphos et a raccourci son orbite de 32 minutes. Dévier un caillou de l’espace, ça marche.', 'In 2022 the DART probe crashed into the asteroid Dimorphos on purpose and shortened its orbit by 32 minutes. Nudging a space rock works.')}</ResultCard></div>}
      <div className="relative mx-auto overflow-hidden rounded bg-nuit" style={{ maxWidth: 'max(340px, calc((100vh - 285px) * 1.25))' }}>
        <svg ref={svg} viewBox={`0 0 ${BW} ${BH}`} className="block w-full cursor-crosshair touch-none select-none max-sm:min-h-[440px]" preserveAspectRatio="xMidYMax slice" onPointerDown={fire} data-testid="war" data-rocks={DEV ? JSON.stringify(g.rocks.map((r) => [Math.round(r.x + r.vx * 0.5), Math.round(r.y + r.vy * 0.5)])) : undefined}>
          <path d="M0 0h800v800H0z" fill="#000" /><Voute vers="scorpion" w={BW} h={BH} champ={70} force={0.8} />
          <defs><radialGradient id="choc"><stop offset="0" stopColor="#fff" /><stop offset=".22" stopColor="#ffe9c4" stopOpacity=".95" /><stop offset=".5" stopColor="#ffb454" stopOpacity=".5" /><stop offset=".8" stopColor="#ff7a3c" stopOpacity=".16" /><stop offset="1" stopColor="#ff7a3c" stopOpacity="0" /></radialGradient><radialGradient id="casse"><stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#ffd0b8" stopOpacity=".95" /><stop offset=".55" stopColor="#ff4e33" stopOpacity=".55" /><stop offset="1" stopColor="#a81e10" stopOpacity="0" /></radialGradient><linearGradient id="trace" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffd9a6" stopOpacity=".5" /><stop offset="1" stopColor="#ffd9a6" stopOpacity="0" /></linearGradient></defs>
          <circle cx="400" cy="1390" r="826" fill="none" stroke="#7db4ff" strokeWidth="26" opacity=".35" style={{ filter: 'blur(12px)' }} /><clipPath id="bt"><circle cx="400" cy="1390" r="826" /></clipPath><image href={srcOf('terre', 1920)} x={400 - 0.498 * (826 / 0.441)} y={1390 - 0.498 * (826 / 0.441)} width={826 / 0.441} height={826 / 0.441} clipPath="url(#bt)" />
          {garde && <image href={garde} x="290" y="480" width="220" height="124" />}
          {g.shots.map((p, i) => <g key={i}><path d={`M400 532L${p.x} ${p.y}`} stroke="rgb(var(--soleil))" strokeWidth="3" strokeDasharray="4 9" /><circle cx={p.x} cy={p.y} r="6" fill="#fff" /><path d={`M${p.tx - 9} ${p.ty}h18M${p.tx} ${p.ty - 9}v18`} stroke="#e9eef5" strokeWidth="2.500" /></g>)}
          {g.rocks.map((r) => <g key={r.id} transform={`translate(${r.x} ${r.y})`}><path transform={`rotate(${(Math.atan2(-r.vx, r.vy) * 180) / Math.PI})`} d={`M${-r.r * 0.72} 0Q${-r.r * 0.5} ${-r.r * 2} 0 ${-r.r * 4.2}Q${r.r * 0.5} ${-r.r * 2} ${r.r * 0.72} 0z`} fill="url(#trace)" /><g transform={`rotate(${(r.x + r.y) * 0.7})`}><svg x={-r.r} y={-r.r} width={r.r * 2} height={r.r * 2} viewBox="0 0 200 200"><Astro id={r.art} art={ART[r.art]} size={200} /></svg></g></g>)}
          {g.booms.map((b, i) => { const k = Math.sin((b.t / 0.75) * 3.1416); const q = b.t / 0.75; const R = b.bad ? 96 : BLAST; return <g key={i}><circle cx={b.x} cy={b.y} r={k * R * 1.25} fill={b.bad ? 'url(#casse)' : 'url(#choc)'} /><circle cx={b.x} cy={b.y} r={R * (0.3 + 0.85 * q)} fill="none" stroke="#fff3dc" strokeWidth={3 * (1 - q)} opacity={(1 - q) * 0.8} /></g>; })}
          {on && g.pause > 0 && <text x="400" y="290" textAnchor="middle" fontSize="70" fontWeight="900" fill="#e9eef5">{L(`Vague ${g.wave}`, `Wave ${g.wave}`)}</text>}
        </svg>
        <div className="pointer-events-none absolute inset-x-4 top-3 flex items-center justify-between text-xl font-bold text-papier"><span className="flex gap-1" aria-label={L(`${g.hp} vies`, `${g.hp} lives`)}>{[0, 1, 2].map((i) => <Heart key={i} className={`h-7 w-7 ${i < g.hp ? 'fill-rose text-rose' : 'text-papier/40'}`} />)}</span><span data-testid="wave">{L(`Vague ${g.wave}`, `Wave ${g.wave}`)}</span><span className="flex gap-1" aria-label={L(`${g.ammo} intercepteurs`, `${g.ammo} interceptors`)}>{Array.from({ length: 6 }, (_, i) => <span key={i} className={`h-7 w-2.5 rounded-full ${i < g.ammo ? 'bg-soleil' : 'bg-papier/25'}`} />)}</span></div>
        {!on && !end && <Ready onStart={start} text={L('Touche le ciel juste devant l’astéroïde.', 'Tap the sky just ahead of the asteroid.')} />}
      </div>
      <p className="mx-auto mt-3 text-center text-lg"><Best k="bouclier" unit={(x) => L(`${num(x)} ${x > 1 ? 'vagues' : 'vague'}`, `${num(x)} ${x === 1 ? 'wave' : 'waves'}`)} /></p>
    </Frame>
  );
}
