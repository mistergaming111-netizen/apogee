import { useMemo, useState } from 'react';
import { Astro } from '../components/Astro';
import { Cliche } from '../components/Cliche';
import { Frame } from '../components/Frame';
import { ResultCard } from '../components/ui';
import type { Mode } from '../data/modes';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { LOUCHE, MISSIONS } from '../lib/histoire';
import { L } from '../lib/i18n';
import { sample } from '../lib/questions';
import { dailyRng, pick } from '../lib/random';
import { unlock } from '../lib/storage';
import { big, num } from '../lib/unites';
import { useSession } from '../lib/useSession';

interface Dial { ask: string; answer: number; min: number; max: number; log: boolean; show: (n: number) => string; why: string; astre?: string; found?: string[]; photo?: string }
const fr = L('fr', 'en') === 'fr';
const amount = (n: number, many: string) => { const b = big(n); const unit = b === '1' || (fr && n < 2) ? many.replace(/^(\p{L}+?)s(?= |$)/u, '$1') : many; return fr && /(million|milliard)s?$/.test(b) ? `${b} ${/^[aeéèiouh]/i.test(unit) ? 'd’' : 'de '}${unit}` : `${b} ${unit}`; };

/* ---------- Trajets : véhicule × destination ---------- */
const RIDES: { name: string; v: number }[] = [
  { name: L('À pied', 'On foot'), v: 5 }, { name: L('À vélo', 'By bike'), v: 20 }, { name: L('En voiture', 'By car'), v: 120 }, { name: L('En TGV', 'By high-speed train'), v: 320 }, { name: L('En avion de ligne', 'By airliner'), v: 900 },
  { name: L('À la vitesse des capsules Apollo', 'As fast as the Apollo capsules'), v: 39_000 }, { name: L('À la vitesse de Voyager 1', 'As fast as Voyager 1'), v: 61_000 }, { name: L('À la vitesse record de la sonde Parker', 'As fast as the Parker probe’s record'), v: 692_000 }, { name: L('À la vitesse de la lumière', 'At the speed of light'), v: 1_079_252_849 },
];
const PLACES = ['iss', 'lune', 'mars', 'soleil', 'jupiter', 'saturne', 'neptune', 'pluton', 'proxima', 'sirius', 'betelgeuse', 'trappist', 'sgra', 'andromede'];
const TO: Record<string, string> = { iss: L('la Station spatiale', 'the Space Station'), lune: L('la Lune', 'the Moon'), mars: 'Mars', soleil: L('le Soleil', 'the Sun'), jupiter: 'Jupiter', saturne: L('Saturne', 'Saturn'), neptune: 'Neptune', pluton: L('Pluton', 'Pluto'), proxima: L('Proxima du Centaure, l’étoile la plus proche', 'Proxima Centauri, the nearest star'), sirius: 'Sirius', betelgeuse: L('Bételgeuse', 'Betelgeuse'), trappist: 'TRAPPIST-1 e', sgra: L('le trou noir au centre de la galaxie', 'the black hole at the centre of the galaxy'), andromede: L('la galaxie d’Andromède', 'the Andromeda galaxy') };
const Y = 31_557_600;
export function span(s: number): string {
  const u: [number, string, string][] = [[Y, L('ans', 'years'), L('an', 'year')], [86400 * 30.44, L('mois', 'months'), L('mois', 'month')], [86400, L('jours', 'days'), L('jour', 'day')], [3600, L('heures', 'hours'), L('heure', 'hour')], [60, 'minutes', 'minute'], [1, L('secondes', 'seconds'), L('seconde', 'second')]];
  for (const [k, many, one] of u) if (s >= k * 0.995) { const n = s / k; const r = n >= 10 ? Math.round(n) : Number(n.toFixed(1)); return k === Y && r >= 1e6 ? amount(n, many) : `${k === Y ? big(n) : num(r, 1)} ${r < (fr ? 2 : 1.05) ? one : many}`; }
  return L('moins d’une seconde', 'less than a second');
}
const trip = (rng: () => number): Dial => {
  for (;;) {
    const [p, r] = [pick(PLACES, rng), pick(RIDES, rng)];
    const s = ((ASTRE[p].d * 9.461e12) / r.v) * 3600;
    if (s < 3 || s > 4e17) continue;
    const lo = Math.max(0, Math.log10(s) - 2.5 - rng() * 4);
    return { ask: L(`${r.name}, sans jamais s’arrêter, combien de temps pour atteindre ${TO[p]} ?`, `${r.name}, without ever stopping, how long to reach ${TO[p]}?`), answer: s, min: 10 ** lo, max: 10 ** (lo + 8.5), log: true, show: span, why: ASTRE[p].facts[rng() < 0.5 ? 0 : 1], astre: p, found: [p] };
  }
};
const make = (key: string, rng: () => number): Dial[] => {
  if (key === 'annee') return sample(MISSIONS, 5, rng).map((m) => ({ ask: m.name, answer: m.year, min: 1940, max: 2026, log: false, show: (n) => String(Math.round(n)), why: m.story, photo: m.photo }));
  if (key === 'trajets') { const l: Dial[] = []; while (l.length < 5) { const t = trip(rng); if (!l.some((x) => x.astre === t.astre)) l.push(t); } return l; }
  return sample(LOUCHE, 5, rng).map((g) => ({ ask: g.ask, answer: g.n, min: g.min, max: g.max, log: true, show: (n) => amount(n, g.unit), why: g.why }));
};
const FRESH = { got: [] as number[], open: false as boolean, done: false as boolean };
/** Règle un cadran au plus près de la réponse : année, quantité ou durée. */
export function Reglage({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, FRESH);
  const qs = useMemo(() => make(meta.key, x.daily ? dailyRng(meta.key) : Math.random), [meta.key, x.daily, x.run]);
  const { got, open, done } = x.s;
  const i = Math.min(qs.length - 1, open ? got.length - 1 : got.length);
  const q = qs[i];
  const [raw, setRaw] = useState(500);
  const value = q.log ? 10 ** (Math.log10(q.min) + (raw / 1000) * Math.log10(q.max / q.min)) : Math.round(q.min + (raw / 1000) * (q.max - q.min));
  const place = (n: number) => (q.log ? Math.log(n / q.min) / Math.log(q.max / q.min) : (n - q.min) / (q.max - q.min));
  /** 20 points au maximum. Sur l'échelle, un facteur dix de travers ne vaut plus rien. */
  const rate = (g: number, d: Dial) => (d.log ? Math.max(0, Math.round(21 - Math.abs(Math.log10(g / d.answer)) * 21)) : Math.max(0, 20 - Math.abs(g - d.answer) * 2));
  const marks = got.map((g, k) => Math.min(20, rate(g, qs[k])));
  const sum = marks.reduce((a, b) => a + b, 0);
  const lock = () => {
    const m = Math.min(20, rate(value, q));
    x.setS({ ...x.s, got: [...got, value], open: true });
    (m >= 10 ? sfx.correct : sfx.wrong)();
    if (!q.log && value === q.answer) unlock('year');
    if (q.log && Math.abs(value / q.answer - 1) < 0.05) unlock('guess');
  };
  const next = () => {
    setRaw(500);
    if (got.length < qs.length) return (sfx.click(), x.setS({ ...x.s, open: false }));
    x.setS({ ...x.s, open: false, done: true });
    x.finish({ won: sum >= 50, points: Math.max(5, sum), found: qs.flatMap((d) => d.found ?? []), mark: sum });
  };
  const m = open ? marks[i] : 0;
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      {done ? (
        <ResultCard won={sum >= 50} title={`${sum} / 100`} points={Math.max(5, sum)} name={meta.name} daily={x.daily} onNext={x.next} grid={marks.map((k) => (k >= 16 ? '🟢' : k >= 10 ? '🟡' : k > 0 ? '🟠' : '⚫')).join('')}>
          <ul className="space-y-2">{qs.map((d, k) => <li key={k} className="leading-snug"><b>{d.ask}</b> {d.show(d.answer)}. <span className="text-encre-2">{L(`Toi : ${d.show(got[k])}.`, `You: ${d.show(got[k])}.`)}</span></li>)}</ul>
        </ResultCard>
      ) : (
        <div className="ap-sheet p-5 sm:p-8" data-testid="dial" data-answer={import.meta.env.DEV ? Math.round(place(q.answer) * 1000) : undefined}>
          <div className="flex items-start gap-5">{q.astre && <Astro id={q.astre} art={ASTRE[q.astre].art} className="hidden h-28 w-28 shrink-0 rounded-full bg-black p-1 sm:block" />}<h2 className="flex-1 text-3xl font-bold sm:text-4xl">{q.ask}</h2><span className="pt-1 font-bold tabular-nums text-encre-2">{i + 1} / {qs.length}</span></div>
          <p className="mt-7 min-h-[60px] text-center text-4xl font-bold tabular-nums sm:text-5xl" aria-live="off">{q.show(open ? got[i] : value)}</p>
          <div className="relative pt-3">
            <input type="range" min={0} max={1000} step={1} value={open ? Math.round(place(got[i]) * 1000) : raw} disabled={open} onChange={(e) => { const v = Number(e.target.value); if (Math.floor(v / 25) !== Math.floor(raw / 25)) sfx.tick(); setRaw(v); }} className="ap-range w-full" style={{ '--v': `${(open ? place(got[i]) : raw / 1000) * 100}%` } as React.CSSProperties} aria-label={q.ask} aria-valuetext={q.show(value)} data-testid="range" />
            {open && <span className="ap-pop pointer-events-none absolute top-1.5 h-12 w-2.5 rounded-full bg-ok" style={{ left: `calc(14px + (100% - 28px) * ${Math.min(1, Math.max(0, place(q.answer)))} - 5px)` }} />}
            <div className="flex justify-between text-base text-encre-2"><span>{q.show(q.min)}</span><span>{q.show(q.max)}</span></div>
          </div>
          {!q.log && !open && <div className="mt-2 flex justify-center gap-3">{[-1, 1].map((d) => <button key={d} className="ap-btn2 !px-5" onClick={() => { sfx.tick(); setRaw(Math.min(1000, Math.max(0, ((value + d - q.min) / (q.max - q.min)) * 1000))); }}>{d > 0 ? L('Un an de plus', 'One year later') : L('Un an de moins', 'One year earlier')}</button>)}</div>}
          {open ? (
            <div className="ap-pop mt-5 rounded-3xl bg-tole-2 p-5" style={{ animationDuration: '.25s' }}>
              <p className="text-2xl"><b className="text-3xl">{q.show(q.answer)}</b>{fr ? ' ' : ''}<span className="ml-2 font-bold">{m >= 18 ? L('En plein dans le mille !', 'Bang on!') : m >= 10 ? L('Pas loin du tout.', 'Not far off.') : m > 0 ? L('Le bon coin, mais c’est large.', 'Right area, but wide.') : L('Pas du tout le même monde.', 'A different world entirely.')} +{m}</span></p>
              <div className="mt-2 flex flex-wrap gap-4"><p className="min-w-[220px] flex-1 text-xl leading-snug">{q.why}</p>{q.photo && <Cliche id={q.photo} size={500} className="h-52 w-full rounded sm:w-80" />}</div>
              <button className="ap-btn mt-4" onClick={next} autoFocus data-testid="choice-next">{L('Continuer', 'Continue')}</button>
            </div>
          ) : <div className="mt-6 text-center"><button className="ap-btn !px-10" onClick={lock} data-testid="lock">{L('Je parie là-dessus', 'That’s my bet')}</button></div>}
        </div>
      )}
    </Frame>
  );
}
