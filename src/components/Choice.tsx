import { Check, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { CON, figure } from '../lib/ciel';
import { L } from '../lib/i18n';
import type { Question } from '../lib/questions';
import { Astro } from './Astro';
import { Cliche } from './Cliche';
import { Engin, shotEngin } from './Engins';
import { Visage } from './Portrait';

const Vue = lazy(() => import('../univers/Sol').then((m) => ({ default: m.Vue })));

/** Dessin d'une constellation, sans son nom. */
export function Figure({ id, className = '', lines = true, line = 'rgb(var(--soleil))' }: { id: string; className?: string; lines?: boolean; line?: string }) {
  const f = figure(CON[id], 300, 40);
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      {f.back.map((s, i) => <circle key={i} cx={s.p[0]} cy={s.p[1]} r={Math.max(0.7, 2.6 - s.m * 0.4)} fill="#e9eef5" opacity=".45" />)}
      {lines && CON[id].e.map(([a, b]) => <path key={`${a}-${b}`} d={`M${f.stars[a].join(' ')}L${f.stars[b].join(' ')}`} stroke={line} strokeWidth="2.500" strokeLinecap="round" />)}
      {f.stars.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={Math.max(2.4, 7 - CON[id].v[i][2])} fill="#e9eef5" />)}
    </svg>
  );
}
/** Question à choix. `fast` enchaîne sans bouton, pour les courses. */
export function Choice({ q, step, fast, onPick, onDone }: { q: Question; step?: string; fast?: boolean; onPick?: () => void; onDone: (ok: boolean) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const over = pick !== null;
  const ok = pick === q.answer;
  const choose = (id: string) => {
    if (over) return;
    const good = id === q.answer;
    (good ? sfx.correct : sfx.wrong)();
    setPick(id);
    onPick?.();
    if (fast) timer.current = window.setTimeout(() => onDone(good), good ? 280 : 900);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const o = q.options[Number(e.key) - 1];
      if (o) choose(o.id);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  const pics = q.options.every((o) => o.astro);
  return (
    <div data-testid="choice" data-answer={import.meta.env.DEV ? q.answer : undefined}>
      <div className="flex items-start justify-between gap-4"><h2 className={`max-w-[34ch] font-bold ${q.big ? 'text-xl text-encre-2 sm:text-2xl' : 'text-2xl sm:text-3xl'}`}>{q.ask}</h2>{step && <span className="shrink-0 pt-1 font-bold tabular-nums text-encre-2">{step}</span>}</div>
      {q.big && <p className="mt-3 text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{q.big}</p>}
      {q.view && (
        <div className="mt-4 flex justify-center">
          {q.view.type === 'ciel' && <div className="h-[300px] w-full overflow-hidden rounded bg-black sm:h-[400px]"><Suspense fallback={null}><Vue id={q.view.id} day={9855} mute={!over} /></Suspense></div>}
          {q.view.type === 'con' && <div className="w-full max-w-[340px] overflow-hidden rounded bg-black"><Figure id={q.view.id} className="w-full" /></div>}
          {q.view.type === 'astro' && <div className="w-60 overflow-hidden rounded bg-black p-3 sm:w-72"><Astro hd id={q.view.id} art={ASTRE[q.view.id].art} className="w-full" /></div>}
          {q.view.type === 'engin' && (over ? <Cliche id={shotEngin(q.view.id)} size={500} className="ap-pop h-64 w-full max-w-md rounded sm:h-72" /> : <div className="flex h-64 w-full max-w-md items-center justify-center rounded sm:h-72" style={{ background: 'radial-gradient(60% 70% at 50% 92%, #fff1cf, #ffc876 22%, #f08a4a80 55%, transparent), linear-gradient(180deg, #101d38, #2f4468 34%, #8a5a68 62%, #d9805a 82%, #f7b877)' }}><Engin id={q.view.id} className="h-full p-4" /></div>)}
          {q.view.type === 'qui' && over && <Visage id={q.view.id} round={false} className="ap-pop h-64 w-52" />}
        </div>
      )}
      <div className={`mt-5 grid gap-2.5 ${pics ? 'grid-cols-2 sm:grid-cols-4' : q.options.length === 2 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {q.options.map((o, i) => {
          const state = !over ? '' : o.id === q.answer ? 'ok' : o.id === pick ? 'ko' : 'off';
          return (
            <button key={o.id} disabled={over} onClick={() => choose(o.id)} data-testid="choice-option" data-id={o.id} aria-label={o.label || (over ? ASTRE[o.astro!].name : L(`Image ${i + 1}`, `Picture ${i + 1}`))} className={`flex min-h-[60px] items-center gap-3 rounded border px-4 py-2 text-left text-xl font-semibold leading-tight transition-colors ${pics ? 'flex-col justify-center py-4 text-center' : ''} ${state === 'ok' ? 'border-ok bg-ok text-white' : state === 'ko' ? 'ap-shake border-ko bg-ko text-white' : state === 'off' ? 'border-encre-3 opacity-55' : 'border-encre/30 hover:bg-tole-2 hover:border-soleil'}`}>
              {o.astro && <Astro id={o.astro} art={ASTRE[o.astro].art} className="h-28 w-28 rounded-full bg-black p-1" />}
              {(o.label || over) && <span className={pics ? '' : 'min-w-0 flex-1'}>{o.label || ASTRE[o.astro!].name}</span>}
              {!pics && (state === 'ok' ? <Check className="h-6 w-6 shrink-0" /> : state === 'ko' ? <X className="h-6 w-6 shrink-0" /> : null)}
            </button>
          );
        })}
      </div>
      {!fast && over && (
        <div className="ap-pop mt-5 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-tole-2 p-4" style={{ animationDuration: '.25s' }}>
          <p className="min-w-[220px] flex-1 text-xl leading-snug" aria-live="polite"><b>{ok ? L('Exact.', 'Correct.') : q.back}</b> {q.why}</p>
          <button className="ap-btn" onClick={() => onDone(ok)} autoFocus data-testid="choice-next">{L('Continuer', 'Continue')}</button>
        </div>
      )}
    </div>
  );
}
