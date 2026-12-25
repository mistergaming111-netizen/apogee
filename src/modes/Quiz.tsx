import { useMemo, useState } from 'react';
import { Choice } from '../components/Choice';
import { Frame } from '../components/Frame';
import { ResultCard } from '../components/ui';
import type { Mode } from '../data/modes';
import { L } from '../lib/i18n';
import { claims, figures, intrus, myWeight, people, scales, shadows, skies, type Question } from '../lib/questions';
import { dailyRng } from '../lib/random';
import { unlock, useStore, write, type ModeKey } from '../lib/storage';
import { useSession } from '../lib/useSession';

const MAKE: Partial<Record<ModeKey, (rng: () => number) => Question[]>> = { figures, intrus, vraifou: claims, quisuisje: people, ombres: shadows, quelciel: skies, balance: scales };
const PERFECT: Partial<Record<ModeKey, string>> = { figures: 'fig10', vraifou: 'true10', quisuisje: 'who10', quelciel: 'ciel8' };
const FRESH = { marks: '', done: false };
/** Un quiz : une dizaine de questions, une anecdote après chaque réponse. */
export function QuizMode({ meta }: { meta: Mode }) {
  useStore();
  const x = useSession(meta.key, FRESH);
  const w = meta.key === 'balance' ? myWeight() : 0;
  const [kg, setKg] = useState(String(w));
  const qs = useMemo(() => MAKE[meta.key]!(x.daily ? dailyRng(meta.key) : Math.random), [meta.key, x.daily, x.run, w]); // eslint-disable-line react-hooks/exhaustive-deps
  const i = x.s.marks.length;
  const right = [...x.s.marks].filter((m) => m === '1').length;
  const need = Math.ceil(qs.length * 0.7);
  const points = right * 8 + (right === qs.length ? 20 : 0);
  const answer = (ok: boolean) => {
    const marks = x.s.marks + (ok ? '1' : '0');
    const done = marks.length >= qs.length;
    x.setS({ marks, done });
    if (!done) return;
    const r = [...marks].filter((m) => m === '1').length;
    if (r === qs.length && PERFECT[meta.key]) unlock(PERFECT[meta.key]!);
    x.finish({ won: r >= need, points: r * 8 + (r === qs.length ? 20 : 0), found: qs.flatMap((q) => q.found ?? []), mark: r });
  };
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      {meta.key === 'balance' && !x.s.done && i === 0 && (
        <form className="mb-4 flex flex-wrap items-center gap-3 text-xl text-papier" onSubmit={(e) => (e.preventDefault(), write('poids', Math.min(250, Math.max(20, Number(kg) || 70))))}>
          <label htmlFor="kg">{L('Ton poids sur Terre, en kg', 'Your weight on Earth, in kg')}</label>
          <input id="kg" type="number" min={20} max={250} value={kg} onChange={(e) => setKg(e.target.value)} className="ap-input !w-28 !py-1.5" />
          <button className="ap-ghost !py-1.5">{L('Utiliser ce poids', 'Use this weight')}</button>
        </form>
      )}
      {x.s.done ? (
        <ResultCard won={right >= need} title={`${right} / ${qs.length}`} points={points} name={meta.name} daily={x.daily} onNext={x.next} grid={[...x.s.marks].map((m) => (m === '1' ? '🟡' : '⚫')).join('')}>{right === qs.length ? L('Sans faute. Rien à redire.', 'Flawless. Nothing to add.') : right >= need ? L('Mission réussie.', 'Mission accomplished.') : L(`Il en fallait ${need}. Les explications restent, elles : tu feras mieux au prochain passage.`, `You needed ${need}. But the explanations stick: next time will go better.`)}</ResultCard>
      ) : (
        <div className="ap-sheet p-5 sm:p-7"><Choice key={`${x.run}-${x.daily}-${i}`} q={qs[i]} step={`${i + 1} / ${qs.length}`} onDone={answer} /></div>
      )}
    </Frame>
  );
}
