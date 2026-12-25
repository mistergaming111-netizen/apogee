import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Astro } from '../components/Astro';
import { Voute } from '../components/Voute';
import { Frame } from '../components/Frame';
import type { Mode } from '../data/modes';
import { ASTRES, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { setPlace } from '../lib/music';
import { announce, recordResult, statOf, unlock } from '../lib/storage';
import { length, num } from '../lib/unites';

/** Objets choisis pour que chacun soit au moins quatre fois plus grand que le précédent. */
const PICK = ['voyager', 'iss', 'bennu', 'tchouri', 'phobos', 'hyperion', 'lune', 'terre', 'jupiter', 'soleil', 'sirius', 'aldebaran', 'betelgeuse', 'sgra', 'ton618', 'chat', 'orion', 'pleiades', 'carene', 'magellan', 'voielactee', 'ic1101', 'bouvier', 'muraille', 'fond'];
const LINE: Astre[] = [];
for (const a of ASTRES.filter((x) => PICK.includes(x.id)).sort((p, q) => p.r - q.r)) if (!LINE.length || a.r / LINE[LINE.length - 1].r >= 3.4) LINE.push(a);
const LO = Math.log10(LINE[0].r);
const HI = Math.log10(LINE[LINE.length - 1].r);
export function Vertige({ meta }: { meta: Mode }) {
  const [k, setK] = useState(LO);
  const goal = useRef(LO);
  const raf = useRef(0);
  const done = useRef(false);
  const [i, setI] = useState(0);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const now = LINE.reduce((b, a, j) => (Math.abs(Math.log10(a.r) - k) < Math.abs(Math.log10(LINE[b].r) - k) ? j : b), 0);
  const zone = k < 2 ? 'capsule' : k < 13 ? 'vide' : 'abime';
  useEffect(() => setPlace(zone), [zone]);
  useEffect(() => {
    if (now < LINE.length - 1 || done.current) return;
    done.current = true;
    const first = !statOf('vertige').played;
    unlock('vertigo');
    recordResult({ mode: 'vertige', daily: false, won: first, points: first ? 60 : 5 });
    announce(L('Tu as fait le tour', 'You’ve seen it all'), L('De la sonde à l’Univers observable', 'From a probe to the observable Universe'));
  }, [now]);
  const to = (j: number) => {
    const n = Math.min(LINE.length - 1, Math.max(0, j));
    if (n > i) sfx.star(n); else sfx.click();
    setI(n);
    goal.current = Math.log10(LINE[n].r);
    cancelAnimationFrame(raf.current);
    const from = k;
    const t0 = performance.now();
    const step = (t: number) => { const p = Math.min(1, (t - t0) / 1100); setK(from + (goal.current - from) * (1 - (1 - p) ** 3)); if (p < 1) raf.current = requestAnimationFrame(step); };
    raf.current = requestAnimationFrame(step);
  };
  const s = 150 / 10 ** k; // pixels par kilomètre
  const a = LINE[now];
  const prev = LINE[now - 1];
  return (
    <Frame meta={meta} wide>
      <svg viewBox="-65 0 900 480" preserveAspectRatio="xMidYMax slice" className="block h-[50vh] min-h-[320px] w-full rounded bg-nuit" data-testid="field">
        <Voute vers="carene" x={-65} y={0} w={900} h={480} force={0.6} />
        <path d="M-600 440h2100v40h-2100z" fill="#05070bd9" /><path d="M-600 440h2100" stroke="#ffffff30" />
        {[...LINE].reverse().map((o) => { const R = o.r * s; if (R < 1.2 || R > 5200) return null; const cx = 190 + R * 1.6; const D = R * 2.12; return <g key={o.id}><svg x={cx - D / 2} y={440 - R - D / 2} width={D} height={D} viewBox="0 0 200 200"><Astro id={o.id} art={o.art} /></svg>{R > 15 && R < 420 && <text x={cx} y={440 - R * 2.1 - 12} textAnchor="middle" fontSize={Math.min(34, 15 + R * 0.09)} fontWeight="800" fill="#e9eef5">{o.name}</text>}</g>; })}
        <g stroke="rgb(var(--soleil))" strokeWidth="4"><path d="M190 462h300M190 454v16M490 454v16" /></g><text x="340" y="455" textAnchor="middle" fontSize="19" fontWeight="700" fill="rgb(var(--soleil))" stroke="rgb(var(--nuit-2))" strokeWidth="5" paintOrder="stroke">{length(10 ** k * 2)}</text>
      </svg>
      <input type="range" min={0} max={1000} value={Math.round(((k - LO) / (HI - LO)) * 1000)} onChange={(e) => { cancelAnimationFrame(raf.current); const v = LO + (Number(e.target.value) / 1000) * (HI - LO); setK(v); setI(now); }} className="ap-range mt-4 w-full" style={{ '--v': `${((k - LO) / (HI - LO)) * 100}%` } as React.CSSProperties} aria-label={L('Échelle', 'Scale')} aria-valuetext={length(10 ** k * 2)} data-testid="range" />
      <div className="ap-sheet mt-3 flex flex-wrap items-center gap-5 p-5">
        <div className="min-w-[250px] flex-1"><h2 className="text-3xl">{a.name}</h2><p className="text-lg text-encre-2">{length(a.r * 2)}{prev && L(`, soit ${a.r / prev.r < 1e6 ? num(Number((a.r / prev.r).toPrecision(2))) : 'des millions de'} fois ${prev.name}`, `, or ${a.r / prev.r < 1e6 ? num(Number((a.r / prev.r).toPrecision(2))) : 'millions of'} times ${prev.name}`)}</p><p className="mt-1 text-xl leading-snug">{a.facts[0]}</p></div>
        <div className="flex gap-3"><button className="ap-btn2" disabled={now === 0} onClick={() => to(now - 1)} aria-label={L('Plus petit', 'Smaller')} data-testid="smaller"><ArrowLeft className="h-6 w-6" /></button><button className="ap-btn" disabled={now === LINE.length - 1} onClick={() => to(now + 1)} data-testid="bigger">{L('Plus grand', 'Bigger')} <ArrowRight className="h-6 w-6" /></button></div>
      </div>
    </Frame>
  );
}
