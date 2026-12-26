import { motion } from 'framer-motion';
import { ChevronRight, Eye, EyeOff, Gift } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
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
import { Cliche } from './Cliche';
import { Bar, Modal } from './ui';

type Go = (to: string) => void;
/** Flamme de la série : elle porte la couleur du carburant choisi. */
export function Flame({ n, className = 'h-8 w-8' }: { n: number; className?: string }) {
  const [a, b] = n ? worn('flame').colors : ['#8e99a8', '#525d6c'];
  const u = useId().replace(/:/g, '');
  return <svg viewBox="0 0 40 48" className={className} aria-hidden><defs><linearGradient id={`${u}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={b} stopOpacity=".25" /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={a} /></linearGradient><radialGradient id={`${u}a`} cx=".5" cy=".72" r=".62"><stop offset="0" stopColor="#fff" /><stop offset=".45" stopColor={a} /><stop offset="1" stopColor={a} stopOpacity=".35" /></radialGradient></defs><g className={n ? 'ap-flame' : ''}><path d="M20 2q3 10 10 17t6 15q-1 13-16 13T4 34q0-8 6-13 1 5 5 6-2-14 5-25z" fill={`url(#${u}b)`} /><path d="M20 24q7 6 7 13t-7 8-7-7 7-14z" fill={`url(#${u}a)`} /></g></svg>;
}

/* ---------- Presque là ---------- */
export function Extras({ go }: { go: Go }) {
  useStore();
  const [wheel, setWheel] = useState(false);
  const list = goals().slice(0, 4);
  const left = spinsLeft();
  const s = season();
  return (
    <div className={`grid gap-4 ${s ? 'lg:grid-cols-[1.2fr_.85fr_1.2fr]' : 'md:grid-cols-[1.7fr_1fr]'}`}>
      <div className="ap-sheet flex flex-col p-5" data-testid="goals">
        <h2 className="text-2xl">{L('Presque là', 'Almost there')}</h2>
        <ul className="-mx-2 mt-2 flex flex-1 flex-col justify-around">{list.map((g) => <li key={g.text}><button onClick={() => (sfx.click(), go(g.to))} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2.5 text-left hover:bg-papier/[.07]"><span className="flex-1"><span className="block font-semibold leading-tight">{g.text}</span><Bar k={g.ratio} className="mt-2" color={g.ratio >= 1 ? 'rgb(var(--soleil))' : undefined} /></span><ChevronRight className="h-5 w-5 shrink-0 text-encre-2" /></button></li>)}</ul>
      </div>
      <button className="ap-sheet group relative flex flex-col items-center overflow-hidden p-5 text-center transition-colors hover:!border-papier/25" onClick={() => (sfx.click(), setWheel(true))} data-testid="wheel-open">
        <span className="self-start text-2xl font-bold leading-[1.06] [font-stretch:114%]">{L('Roue des planètes', 'Planet wheel')}</span>
        <span className="my-auto block h-44 w-44 transition-transform duration-[1400ms] ease-out group-hover:rotate-45"><Orbits className="h-full w-full" bare /></span>
        <span className={left ? 'mt-3 font-semibold text-soleil' : 'mt-3 text-encre-2'}>{left ? L('Un tour gratuit', 'One free spin') : L('Reviens demain', 'Come back tomorrow')}</span>
      </button>
      {s && <SeasonPanel s={s} />}
      <Modal open={wheel} onClose={() => setWheel(false)} title={L('Roue des planètes', 'Planet wheel')}><Spin /></Modal>
    </div>
  );
}

/* ---------- Roue des planètes ---------- */
function Orbits({ className = '', bare }: { className?: string; bare?: boolean }) {
  // Sur l'accueil : des orbites fines autour d'un petit soleil. Dans la fenêtre du jeu : la roue et ses secteurs.
  if (bare) return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <defs><radialGradient id="roue-halo"><stop offset="0" stopColor="rgb(var(--soleil))" stopOpacity=".5" /><stop offset=".35" stopColor="rgb(var(--soleil))" stopOpacity=".12" /><stop offset="1" stopColor="rgb(var(--soleil))" stopOpacity="0" /></radialGradient></defs>
      <circle cx="150" cy="150" r="140" fill="url(#roue-halo)" />{[58, 90, 124].map((r) => <circle key={r} cx="150" cy="150" r={r} fill="none" stroke="rgb(var(--papier))" strokeOpacity=".2" />)}
      {Array.from({ length: 72 }, (_, i) => <path key={i} d={`M150 ${i % 6 ? 5 : 2}V9`} transform={`rotate(${i * 5} 150 150)`} stroke="rgb(var(--papier))" strokeOpacity={i % 6 ? 0.2 : 0.5} />)}
      <circle cx="150" cy="150" r="11" fill="#fff" /><circle cx="150" cy="150" r="17" fill="rgb(var(--soleil))" fillOpacity=".45" />
      {LOTS.map((l, i) => { const [r, d] = [[124, 40], [58, 26], [90, 32]][i % 3]; const a = (i * 137.5 * Math.PI) / 180; return <svg key={i} x={150 + Math.cos(a) * r - d / 2} y={150 + Math.sin(a) * r - d / 2} width={d} height={d} viewBox="0 0 200 200"><Astro id={l.astre} art={ASTRE[l.astre].art} /></svg>; })}
    </svg>
  );
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <circle cx="150" cy="150" r="148" fill="rgb(var(--nuit-2))" />
      {LOTS.map((_, i) => { const a = ((i * 45 - 112.5) * Math.PI) / 180; const b = a + Math.PI / 4; return i % 2 ? null : <path key={i} d={`M150 150L${150 + Math.cos(a) * 148} ${150 + Math.sin(a) * 148}A148 148 0 0 1 ${150 + Math.cos(b) * 148} ${150 + Math.sin(b) * 148}z`} fill="rgb(var(--nuit))" />; })}
      <circle cx="150" cy="150" r="96" fill="none" stroke="#e9eef5" strokeOpacity=".5" strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" />
      <circle cx="150" cy="150" r="42" fill="rgb(var(--soleil))" /><circle cx="150" cy="150" r="29" fill="rgb(var(--fond))" />
      {LOTS.map((l, i) => <g key={i} transform={`rotate(${i * 45} 150 150)`}><svg x={124} y={46} width={52} height={52} viewBox="0 0 200 200"><Astro id={l.astre} art={ASTRE[l.astre].art} /></svg><text x="150" y="38" textAnchor="middle" fontSize="19" fontWeight="800" fill="#e9eef5" stroke="rgb(var(--nuit))" strokeWidth="5" paintOrder="stroke">{l.short}</text></g>)}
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
const SEASON_SHOT: Record<SeasonId, string> = { winter: 'orion', spring: 'gale', perseid: 'perseides', dead: 'helice' };
const SeasonScene = ({ id }: { id: SeasonId }) => <Cliche id={SEASON_SHOT[id]} size={500} credit={false} className="h-36 w-full" />;
export function Token({ id, className = '' }: { id: SeasonId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {id === 'winter' && <g stroke="#2f7fa8" strokeWidth="4.500" strokeLinecap="round">{[0, 60, 120].map((a) => <path key={a} transform={`rotate(${a} 24 24)`} d="M24 4v40M18 9l6 6 6-6M18 39l6-6 6 6" fill="none" />)}</g>}
      {id === 'spring' && <><path d="M24 44V24" stroke="#2e7358" strokeWidth="5" strokeLinecap="round" /><path d="M24 28Q8 22 11 6q13 0 13 13Q24 6 37 6q3 16-13 22z" fill="#b5446e" /></>}
      {id === 'perseid' && <><path d="M12 36 44 6 20 44z" fill="#ff8a5c" /><path d="M12 36 36 14 18 42z" fill="#ffcf56" /><circle cx="14" cy="36" r="8" fill="#e9eef5" stroke="#ff8a5c" strokeWidth="2" /></>}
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
        <div className="flex items-start justify-between gap-3"><h2 className="text-2xl">{s.name}</h2><button className="-mr-2 -mt-1 shrink-0 p-2" onClick={() => write('decor', !on)} aria-label={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} title={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} data-testid="decor">{on ? <Eye className="h-6 w-6" /> : <EyeOff className="h-6 w-6" />}</button></div>
        <p className="leading-snug text-encre-2">{s.text}</p>
        <div className="mt-3 flex items-center gap-3"><Token id={s.id} className="h-11 w-11 shrink-0" /><div className="flex-1"><p className="font-semibold leading-tight"><b className="text-2xl tabular-nums" data-testid="tokens">{x.n}</b> {x.n > 1 ? s.many : s.one}</p><div className="relative mt-1.5"><Bar k={x.n / 70} color="rgb(var(--rose))" />{PRIZES.map((p, i) => <span key={p.at} title={p.name} className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-papier/60 ${i < x.taken ? 'bg-soleil' : 'bg-nuit'}`} style={{ left: `${Math.min(97, (p.at / 70) * 100)}%` }} />)}</div></div></div>
        <div className="mt-3 flex-1" />
        {seasonReady() > 0 ? <button className="ap-btn w-full" onClick={() => { const g = takeSeason(); if (g) (setGot(g), sfx.legend()); }} data-testid="season-take"><Gift className="h-6 w-6" /> {L('Ouvrir le cadeau', 'Open the gift')}</button> : <p className="leading-snug">{got ? <b>{L('Reçu :', 'Received:')} {got}. </b> : next ? <>{L(`À ${next.at} :`, `At ${next.at}:`)} <b>{next.name}</b>. </> : L('Tous les cadeaux sont ouverts. ', 'Every gift is open. ')}{L(`Encore ${left} ${left > 1 ? 'jours' : 'jour'}.`, `${left} ${left > 1 ? 'days' : 'day'} left.`)}</p>}
      </div>
    </div>
  );
}
/** Ce qui tombe du ciel pendant la saison, toujours derrière le contenu. */
/** En saison, une vraie étoile filante passe de temps en temps dans le ciel du site. */
export function SeasonDecor() {
  useStore();
  if (!season() || !decorOn()) return null;
  return <div className="ap-decor pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden data-testid="season-decor">{[[72, 6, 13, 3], [96, 22, 23, 11], [44, 2, 31, 19]].map(([x, y, d, w]) => <span key={x} className="ap-fall" style={{ left: `${x}%`, top: `${y}%`, animationDuration: `${d}s`, animationDelay: `${w}s` }} />)}</div>;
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
