import { motion } from 'framer-motion';
import { ChevronRight, Eye, EyeOff, Gift } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { givePieces, pieceText } from '../lib/fusee';
import { GIFTS, goals } from '../lib/goals';
import { L } from '../lib/i18n';
import { worn } from '../lib/look';
import { LOTS, spin, spinsLeft } from '../lib/roue';
import { decorOn, PRIZES, season, seasonDays, seasonReady, seasonState, takeSeason, type Season, type SeasonId } from '../lib/saison';
import { addEclats, days, MAX_JOKERS, streak, useStore, write } from '../lib/storage';
import { Astro } from './Astro';
import { Bar, Modal } from './ui';

type Go = (to: string) => void;
/** Flamme de la série : elle porte la couleur du carburant choisi. */
export function Flame({ n, className = 'h-8 w-8' }: { n: number; className?: string }) {
  const [a, b] = n ? worn('flame').colors : ['#b9a7ae', '#8a7580'];
  return <svg viewBox="0 0 40 48" className={className} aria-hidden><g className={n ? 'ap-flame' : ''}><path d="M20 2q3 10 10 17t6 15q-1 13-16 13T4 34q0-8 6-13 1 5 5 6-2-14 5-25z" fill={b} /><path d="M20 24q7 6 7 13t-7 8-7-7 7-14z" fill={a} /></g></svg>;
}

/* ---------- Presque là ---------- */
export function Extras({ go }: { go: Go }) {
  useStore();
  const [wheel, setWheel] = useState(false);
  const list = goals().slice(0, 4);
  const left = spinsLeft();
  const s = season();
  return (
    <div className={`grid gap-4 ${s ? 'lg:grid-cols-[1.25fr_.8fr_1.25fr]' : 'md:grid-cols-[1.7fr_1fr]'}`}>
      <div className="ap-sheet p-5" data-testid="goals">
        <h2 className="text-3xl">{L('Presque là', 'Almost there')}</h2>
        <ul className="mt-2">{list.map((g) => <li key={g.text}><button onClick={() => (sfx.click(), go(g.to))} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-papier-2"><span className="flex-1"><span className="block font-semibold leading-tight">{g.text}</span><Bar k={g.ratio} className="mt-1.5 !h-2.5" color={g.ratio >= 1 ? 'rgb(var(--soleil))' : undefined} /></span><ChevronRight className="h-6 w-6 shrink-0" /></button></li>)}</ul>
      </div>
      <button className="ap-night group flex flex-col items-center justify-center p-5 text-center" onClick={() => (sfx.click(), setWheel(true))} data-testid="wheel-open">
        <span className="block h-40 w-40 transition-transform duration-1000 group-hover:rotate-[90deg]"><Orbits className="h-full w-full" bare /></span>
        <span className="mt-3 text-3xl font-extrabold leading-none">{L('Roue des planètes', 'Planet wheel')}</span>
        <span className={left ? 'mt-2 rounded-full bg-soleil px-4 py-0.5 font-bold text-nuit' : 'mt-2 opacity-80'}>{left ? L('Un tour gratuit', 'One free spin') : L('Reviens demain', 'Come back tomorrow')}</span>
      </button>
      {s && <SeasonPanel s={s} />}
      <Modal open={wheel} onClose={() => setWheel(false)} title={L('Roue des planètes', 'Planet wheel')}><Spin /></Modal>
    </div>
  );
}

/* ---------- Roue des planètes ---------- */
function Orbits({ className = '', bare }: { className?: string; bare?: boolean }) {
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <circle cx="150" cy="150" r="148" fill="rgb(var(--nuit-2))" />
      {LOTS.map((_, i) => { const a = ((i * 45 - 112.5) * Math.PI) / 180; const b = a + Math.PI / 4; return i % 2 ? null : <path key={i} d={`M150 150L${150 + Math.cos(a) * 148} ${150 + Math.sin(a) * 148}A148 148 0 0 1 ${150 + Math.cos(b) * 148} ${150 + Math.sin(b) * 148}z`} fill="rgb(var(--nuit))" />; })}
      <circle cx="150" cy="150" r="96" fill="none" stroke="#fff6e2" strokeOpacity=".5" strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" />
      <circle cx="150" cy="150" r="42" fill="rgb(var(--soleil))" /><circle cx="150" cy="150" r="29" fill="rgb(var(--fond))" />
      {LOTS.map((l, i) => <g key={i} transform={`rotate(${i * 45} 150 150)`}><svg x={bare ? 118 : 124} y={bare ? 24 : 46} width={bare ? 64 : 52} height={bare ? 64 : 52} viewBox="0 0 200 200"><Astro id={l.astre} art={ASTRE[l.astre].art} /></svg>{!bare && <text x="150" y="38" textAnchor="middle" fontSize="19" fontWeight="800" fill="#fff6e2" stroke="rgb(var(--nuit))" strokeWidth="5" paintOrder="stroke">{l.short}</text>}</g>)}
    </svg>
  );
}
function Spin() {
  useStore();
  const [turn, setTurn] = useState(0);
  const [won, setWon] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const left = spinsLeft();
  useEffect(() => {
    if (!busy) return;
    let gap = 60;
    let t = 0;
    const click = () => { sfx.tick(); gap *= 1.11; if (gap < 560) t = window.setTimeout(click, gap); };
    click();
    return () => window.clearTimeout(t);
  }, [busy]);
  const go = () => {
    const i = spin();
    if (i === null) return;
    setWon(null);
    setBusy(true);
    setTurn((x) => Math.floor(x / 360) * 360 + 360 * 6 - i * 45 + (Math.random() - 0.5) * 30);
    window.setTimeout(() => { setBusy(false); setWon(i); (LOTS[i].w <= 7 ? sfx.legend : sfx.cash)(); }, 4300);
  };
  const sum = LOTS.reduce((n, w) => n + w.w, 0);
  return (
    <div className="text-center">
      <div className="relative mx-auto aspect-square w-full max-w-[350px] pt-4"><motion.div animate={{ rotate: turn }} transition={{ duration: 4.2, ease: [0.12, 0.72, 0.12, 1] }}><Orbits className="h-full w-full" /></motion.div><svg viewBox="0 0 40 44" className="absolute left-1/2 top-0 h-11 w-10 -translate-x-1/2" aria-hidden><path d="M4 2h32L20 42z" fill="rgb(var(--rose))" stroke="rgb(var(--papier))" strokeWidth="4" strokeLinejoin="round" /></svg></div>
      <p className="mt-6 min-h-[64px]" aria-live="polite" data-testid="wheel-won">{won !== null ? <>{L('Tu gagnes :', 'You win:')} <b className="block text-2xl leading-tight">{LOTS[won].name}</b></> : busy ? L('Ça tourne…', 'Round it goes…') : left ? L('Un tour gratuit chaque jour.', 'One free spin every day.') : L('Les planètes se reposent jusqu’à demain.', 'The planets rest until tomorrow.')}</p>
      <button className="ap-btn mt-1 !px-10" disabled={!left || busy} onClick={go} data-testid="wheel-spin">{L('Lancer la roue', 'Spin the wheel')}</button>
      <details className="mt-5 text-encre-2"><summary className="cursor-pointer font-semibold">{L('Chances de chaque lot', 'Odds of each prize')}</summary><ul className="mx-auto mt-2 max-w-sm text-left text-base">{LOTS.map((w, i) => <li key={i} className="flex justify-between gap-4 py-0.5"><span>{w.name}</span><b className="tabular-nums">{Math.round((w.w / sum) * 100)}{L(' %', '%')}</b></li>)}</ul></details>
    </div>
  );
}

/* ---------- Saison ---------- */
function SeasonScene({ id }: { id: SeasonId }) {
  const fir = (x: number, y: number, k: number) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0-40 18 0H8v8H-8V0h-10z" fill="#0a2036" />;
  return (
    <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" className="block h-32 w-full" aria-hidden>
      {id === 'winter' && <><path d="M0 0h400v140H0z" fill="#1c4a6e" /><circle cx="306" cy="150" r="120" fill="#24608c" /><g stroke="#ffd166" strokeWidth="2"><path d="M176 14l12 34 12 2 12 2 26-38M188 48l-16 40M212 52l34 32M172 88l74-4M176 14l62 0" fill="none" /></g>{[[176, 14, 5], [238, 14, 3.5], [188, 48, 3.5], [200, 50, 3.5], [212, 52, 3.5], [172, 88, 3.5], [246, 84, 5]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#fff6e2" />)}<path d="M0 118q100-26 210-8t190-8v40H0z" fill="#eef8ff" />{fir(38, 116, 1)}{fir(70, 120, 0.7)}{fir(330, 114, 1.1)}{fir(364, 118, 0.75)}</>}
      {id === 'spring' && <><path d="M0 0h400v140H0z" fill="#f08a5d" /><circle cx="322" cy="52" r="30" fill="#ffd25a" /><path d="M0 112q200-20 400 0v28H0z" fill="#9c3a1c" /><path d="M80 114V78q120-90 240 0v36z" fill="#d9f2dc" /><path d="M80 114V78q120-90 240 0v36M160 114V40M240 114V40M80 78h240" fill="none" stroke="#fff6e2" strokeWidth="4" />{[108, 134, 188, 212, 268, 294].map((x, i) => <g key={x} transform={`translate(${x} 112)`}><path d="M0 0v-24" stroke="#2e7358" strokeWidth="4" /><path d="M0-24q-10-4-8-14 8 0 8 8 0-8 8-8 2 10-8 14z" fill={i % 2 ? '#b5446e' : '#ffd25a'} /></g>)}</>}
      {id === 'perseid' && <><path d="M0 0h400v140H0z" fill="#3d2c78" />{[[60, 90, 1.2], [150, 54, 0.8], [230, 96, 1.4], [310, 44, 1], [380, 92, 0.7]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}><path d="M0 0 64-46 9 11z" fill="#ff8a5c" /><path d="M0 0 50-34 6 8z" fill="#ffcf56" /><circle r="6" cx="3" cy="5" fill="#fffbe9" /></g>)}<path d="M0 140v-20q60-16 130-4t140-8 130 10v22z" fill="#160c3a" /></>}
      {id === 'dead' && <><path d="M0 0h400v140H0z" fill="#22060f" /><circle cx="200" cy="66" r="78" fill="#7a1420" /><circle cx="200" cy="66" r="58" fill="#c8443a" /><circle cx="180" cy="50" r="10" fill="#a8322c" /><circle cx="222" cy="82" r="14" fill="#a8322c" /><path d="M0 140v-20q100-20 200-6t200-6v32z" fill="#0d0207" />{[70, 330].map((x) => <g key={x} transform={`translate(${x} 104)`}><ellipse rx="30" ry="24" fill="#ff9e2c" /><path d="M-14-8 -6 2h-14zM14-8 20 2H6zM-16 8q16 14 32 0-4 14-16 14T-16 8z" fill="#22060f" /><path d="M-3-22q0-10 8-12" stroke="#2e7358" strokeWidth="6" fill="none" /></g>)}</>}
    </svg>
  );
}
export function Token({ id, className = '' }: { id: SeasonId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {id === 'winter' && <g stroke="#2f7fa8" strokeWidth="4.500" strokeLinecap="round">{[0, 60, 120].map((a) => <path key={a} transform={`rotate(${a} 24 24)`} d="M24 4v40M18 9l6 6 6-6M18 39l6-6 6 6" fill="none" />)}</g>}
      {id === 'spring' && <><path d="M24 44V24" stroke="#2e7358" strokeWidth="5" strokeLinecap="round" /><path d="M24 28Q8 22 11 6q13 0 13 13Q24 6 37 6q3 16-13 22z" fill="#b5446e" /></>}
      {id === 'perseid' && <><path d="M12 36 44 6 20 44z" fill="#ff8a5c" /><path d="M12 36 36 14 18 42z" fill="#ffcf56" /><circle cx="14" cy="36" r="8" fill="#fff6e2" stroke="#ff8a5c" strokeWidth="2" /></>}
      {id === 'dead' && <><ellipse cx="24" cy="28" rx="20" ry="16" fill="#ff8a1f" /><path d="M14 22l5 7h-9zM34 22l4 7h-9zM12 33q12 9 24 0-3 9-12 9t-12-9z" fill="#22060f" /><path d="M23 13q0-8 7-9" stroke="#2e7358" strokeWidth="5" fill="none" /></>}
    </svg>
  );
}
function SeasonPanel({ s }: { s: Season }) {
  const x = seasonState(s);
  const next = PRIZES[x.taken];
  const [got, setGot] = useState<string | null>(null);
  const on = decorOn();
  const left = seasonDays(s);
  return (
    <div className="ap-sheet flex flex-col overflow-hidden" data-testid="season">
      <SeasonScene id={s.id} />
      <div className="flex flex-1 flex-col p-5 pt-3">
        <div className="flex items-start justify-between gap-3"><h2 className="text-3xl">{s.name}</h2><button className="-mr-2 -mt-1 shrink-0 p-2" onClick={() => write('decor', !on)} aria-label={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} title={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} data-testid="decor">{on ? <Eye className="h-6 w-6" /> : <EyeOff className="h-6 w-6" />}</button></div>
        <p className="leading-snug text-encre-2">{s.text}</p>
        <div className="mt-3 flex items-center gap-3"><Token id={s.id} className="h-11 w-11 shrink-0" /><div className="flex-1"><p className="font-semibold leading-tight"><b className="text-2xl tabular-nums" data-testid="tokens">{x.n}</b> {x.n > 1 ? s.many : s.one}</p><div className="relative mt-1.5"><Bar k={x.n / 70} color="rgb(var(--rose))" />{PRIZES.map((p, i) => <span key={p.at} title={p.name} className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-encre ${i < x.taken ? 'bg-soleil' : 'bg-white'}`} style={{ left: `${Math.min(97, (p.at / 70) * 100)}%` }} />)}</div></div></div>
        <div className="mt-3 flex-1" />
        {seasonReady() > 0 ? <button className="ap-btn w-full" onClick={() => { const g = takeSeason(); if (g) (setGot(g), sfx.legend()); }} data-testid="season-take"><Gift className="h-6 w-6" /> {L('Ouvrir le cadeau', 'Open the gift')}</button> : <p className="leading-snug">{got ? <b>{L('Reçu :', 'Received:')} {got}. </b> : next ? <>{L(`À ${next.at} :`, `At ${next.at}:`)} <b>{next.name}</b>. </> : L('Tous les cadeaux sont ouverts. ', 'Every gift is open. ')}{L(`Encore ${left} ${left > 1 ? 'jours' : 'jour'}.`, `${left} ${left > 1 ? 'days' : 'day'} left.`)}</p>}
      </div>
    </div>
  );
}
/** Ce qui tombe du ciel pendant la saison, toujours derrière le contenu. */
export function SeasonDecor() {
  useStore();
  const s = season();
  const bits = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ x: (i * 37.7) % 100, d: 12 + ((i * 53) % 90) / 8, w: -((i * 71) % 200) / 10, k: 0.6 + ((i * 29) % 60) / 60 })), []);
  if (!s || !decorOn()) return null;
  return <div className="ap-decor pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-40" aria-hidden data-testid="season-decor">{bits.map((b, i) => <span key={i} className="ap-fall" style={{ left: `${b.x}%`, animationDuration: `${b.d}s`, animationDelay: `${b.w}s`, width: 20 * b.k, height: 20 * b.k }}>{s.id === 'winter' ? <svg viewBox="0 0 20 20" fill="none" stroke="#fff6e2" strokeWidth="2.500" strokeLinecap="round"><path d="M10 2v16M3 6l14 8M17 6 3 14" /></svg> : <Token id={s.id} className="h-full w-full" />}</span>)}</div>;
}

/* ---------- Série de jours ---------- */
export function DaysPanel() {
  useStore();
  const d = days();
  const n = streak();
  const [got, setGot] = useState('');
  const open = () => { const g = GIFTS[d.gifts[0]]; if (!g) return; write('days', { ...d, gifts: d.gifts.slice(1) }); addEclats(g.eclats); const l = givePieces(g.parts); sfx.legend(); setGot(L(`${g.eclats} éclats et ${g.parts} pièces : ${pieceText([...new Set(l)])}`, `${g.eclats} sparks and ${g.parts} parts: ${pieceText([...new Set(l)])}`)); };
  const step = n ? ((n - 1) % 30) + 1 : 0;
  const next = [3, 7, 30].find((x) => x > step) ?? 33;
  return (
    <div className="ap-sheet p-6" data-testid="days">
      <div className="flex items-center gap-5"><Flame n={n} className="h-24 w-20 shrink-0" /><div><h2 className="text-4xl">{n ? L(`${n} ${n > 1 ? 'jours' : 'jour'} de suite`, `${n} ${n > 1 ? 'days' : 'day'} in a row`) : L('Allume ta flamme', 'Light your flame')}</h2><p className="mt-1 leading-snug text-encre-2">{n ? L(`Record : ${d.best}.`, `Best: ${d.best}.`) : L('Termine une partie aujourd’hui pour commencer une série.', 'Finish a game today to start a streak.')} {L(`${d.jokers} ${d.jokers > 1 ? 'jokers' : 'joker'} sur ${MAX_JOKERS} : chacun rattrape un jour manqué.`, `${d.jokers} of ${MAX_JOKERS} ${d.jokers === 1 ? 'joker' : 'jokers'}: each one covers a missed day.`)}</p></div></div>
      <Bar k={step / Math.min(30, next)} className="mt-4" color="rgb(var(--rose))" />
      <p className="mt-2 leading-snug">{L(`Au jour ${next > 30 ? 3 : next} :`, `On day ${next > 30 ? 3 : next}:`)} <b>{GIFTS[next > 30 ? 3 : next].name}</b></p>
      {d.gifts.length > 0 && <button className="ap-btn mt-4" onClick={open} data-testid="gift"><Gift className="h-6 w-6" /> {L('Ouvrir mon cadeau de série', 'Open my streak gift')}</button>}
      {got && <p className="ap-pop mt-3 font-bold">{L('Reçu :', 'Received:')} {got}</p>}
    </div>
  );
}
