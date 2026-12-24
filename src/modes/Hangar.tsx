import { motion } from 'framer-motion';
import { Wrench } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Rocket } from '../components/Fusee';
import { Bar, Eclat, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { ZONES } from '../lib/astres';
import { engine, sfx } from '../lib/audio';
import { altitude, canUp, cost, lv, MARKS, MAX, PARTS, pieces, power, upgrade, gen, mark, nextGen } from '../lib/fusee';
import { givePack } from '../lib/album';
import { L } from '../lib/i18n';
import { todayKey } from '../lib/random';
import { eclats, read, recordResult, unlock, useStore, write } from '../lib/storage';
import { length } from '../lib/unites';

const CUES = [L('Mise à feu', 'Ignition'), L('Séparation', 'Separation'), L('Mise en orbite', 'Orbit burn')];
type Step = 'ready' | 'count' | 0 | 1 | 2 | 'coast' | 'end';
/** Lancement : trois gestes au bon moment, puis l'altitude défile. */
function Launch({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>('ready');
  const [count, setCount] = useState(3);
  const [x, setX] = useState(0);
  const [hits, setHits] = useState<number[]>([]);
  const [alt, setAlt] = useState(0);
  const [gain, setGain] = useState({ points: 0, record: false });
  const pos = useRef(0);
  const motor = useRef<ReturnType<typeof engine> | null>(null);
  useEffect(() => () => motor.current?.stop(), []);
  useEffect(() => {
    if (step !== 'count') return;
    if (!count) { setStep(0); return; }
    sfx.tick();
    const t = window.setTimeout(() => setCount(count - 1), 700);
    return () => window.clearTimeout(t);
  }, [step, count]);
  useEffect(() => {
    if (typeof step !== 'number') return;
    let id = 0;
    const t0 = performance.now();
    const speed = [1.25, 1.6, 2][step];
    const loop = (t: number) => { const k = ((t - t0) / 1000) * speed; pos.current = Math.abs(((k + 1) % 2) - 1); setX(pos.current); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [step]);
  const target = [0.72, 0.5, 0.82];
  const press = () => {
    if (step === 'ready') { sfx.click(); return setStep('count'); }
    if (typeof step !== 'number') return;
    const q = Math.max(0, 1 - Math.abs(pos.current - target[step]) * 2.6);
    const all = [...hits, q];
    setHits(all);
    if (step === 0) { sfx.launch(); motor.current = engine(300); motor.current.set(1); } else sfx.stage();
    if (step < 2) return setStep((step + 1) as Step);
    setStep('coast');
    const skill = all.reduce((a, b) => a + b, 0) / 3;
    const top = altitude(skill);
    const t0 = performance.now();
    const rise = (t: number) => {
      const k = Math.min(1, (t - t0) / 3200);
      setAlt(Math.round(10 ** (Math.log10(top) * (1 - (1 - k) ** 2.2))));
      motor.current?.set(1 - k);
      if (k < 1) return void requestAnimationFrame(rise);
      motor.current?.stop();
      const record = top > read('alt', 0);
      const first = read('fly:day', '') !== todayKey();
      if (record) write('alt', top);
      write('fly:day', todayKey());
      const points = (first ? 40 : 5) + Math.round(skill * 20) + (record ? 25 : 0);
      unlock('fly1');
      if (all.every((h) => h > 0.95)) unlock('perfect');
      recordResult({ mode: 'fusee', daily: false, won: first || record, points, mark: Math.round(skill * 100) });
      (record ? sfx.legend : sfx.victory)();
      setGain({ points, record });
      setStep('end');
    };
    requestAnimationFrame(rise);
  };
  useEffect(() => { const on = (e: KeyboardEvent) => { if (e.code === 'Space' && !e.repeat) (e.preventDefault(), press()); }; window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); });
  const flying = step !== 'ready' && step !== 'count' && hits.length > 0;
  const stage = step === 'coast' || step === 'end' ? 2 : hits.length > 1 ? 1 : 0;
  const passed = [...MARKS].reverse().find(([km]) => alt >= km);
  const sky = step === 'end' || step === 'coast' ? '#0d0714' : hits.length === 2 ? '#33205c' : hits.length === 1 ? '#c23a5a' : '#f0a05a';
  return (
    <div>
      <div className="relative h-[46vh] min-h-[300px] overflow-hidden rounded-[6px_42px_6px_6px]" style={{ background: sky, transition: 'background 1.2s' }}>
        {flying && <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>{Array.from({ length: 40 }, (_, i) => <motion.path key={i} d={`M${(i * 97) % 400} -20v${hits.length * 8}`} stroke="#fff6e2" strokeWidth="2" strokeLinecap="round" opacity={0.35 + (i % 4) * 0.15} animate={{ y: [0, 360] }} transition={{ duration: 0.7 + (i % 7) * 0.16, repeat: Infinity, ease: 'linear', delay: -(i % 11) * 0.2 }} />)}</svg>}
        {!flying && <div className="absolute inset-x-0 bottom-0 h-10 bg-nuit" />}
        <motion.div className="absolute bottom-3 left-[28%] h-[88%] w-[44%]" animate={{ y: step === 'end' ? -40 : 0 }}><div className={typeof step === 'number' && flying ? 'ap-rumble h-full' : 'h-full'}><Rocket className="h-full w-full" fire={flying && step !== 'end'} stage={stage as 0 | 1 | 2} /></div></motion.div>
        {step === 'count' && <span key={count} className="ap-pop absolute inset-0 flex items-center justify-center text-[9rem] font-black text-papier">{count || ''}</span>}
        {(step === 'coast' || step === 'end') && <div className="absolute inset-x-3 bottom-4 mx-auto w-fit rounded-3xl bg-[#0d0714] px-6 py-1 text-center text-papier"><p className="text-4xl font-black tabular-nums" data-testid="alt">{length(alt)}</p>{passed && <p className="text-xl">{L(`Dépassé : ${passed[1]}`, `Passed: ${passed[1]}`)}</p>}</div>}
      </div>
      {typeof step === 'number' && <><p className="mt-4 text-center text-2xl font-extrabold">{CUES[step]}</p><div className="relative mx-auto mt-2 h-9 max-w-md rounded-full bg-encre-3" data-testid="gauge" data-answer={import.meta.env.DEV ? target[step] : undefined}><span className="absolute inset-y-0 rounded-full bg-soleil/60" style={{ left: `${(target[step] - 0.13) * 100}%`, width: '26%' }} /><span className="absolute inset-y-0 rounded-full bg-soleil" style={{ left: `${(target[step] - 0.05) * 100}%`, width: '10%' }} /><span className="absolute -inset-y-1.5 w-2.5 rounded-full bg-encre" style={{ left: `calc(${x * 100}% - 5px)` }} data-testid="needle" data-x={x} /></div></>}
      {hits.length > 0 && <p className="mt-3 text-center font-bold">{hits.map((h, i) => `${CUES[i]} ${Math.round(h * 100)} %`).join(', ')}</p>}
      <div className="mt-4 text-center">
        {step === 'end' ? <><p className="mb-3 text-xl">{gain.record ? L('Nouveau record d’altitude !', 'New altitude record!') : L('Vol réussi.', 'Good flight.')} <b>+{gain.points} {L('éclats', 'sparks')}</b></p><button className="ap-btn" onClick={onClose} data-testid="landed">{L('Retour au hangar', 'Back to the hangar')}</button></> : step !== 'coast' && step !== 'count' && <button className="ap-btn !px-12 !text-2xl" onPointerDown={(e) => (e.preventDefault(), press())} onClick={(e) => e.detail === 0 && press()} data-testid="press">{step === 'ready' ? L('Lancer le compte à rebours', 'Start the countdown') : L('Maintenant !', 'Now!')}</button>}
      </div>
    </div>
  );
}
export function Hangar({ meta }: { meta: Mode }) {
  useStore();
  const [fly, setFly] = useState(false);
  const [flash, setFlash] = useState<number | null>(null);
  const knocks = useRef(0);
  const l = lv();
  const p = pieces();
  const w = power();
  const g = gen();
  const [ask, setAsk] = useState(false);
  const next = g ? undefined : ZONES.find((z) => z.need > w);
  const best = read('alt', 0);
  const up = (i: number) => { if (upgrade(i)) { sfx.build(); setFlash(i); window.setTimeout(() => setFlash(null), 500); } };
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
        <div className="ap-night relative flex flex-col overflow-hidden lg:sticky lg:top-20 lg:self-start">
          <svg viewBox="0 0 400 520" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden><circle cx="200" cy="470" r="330" fill="rgb(var(--nuit-2))" /><circle cx="200" cy="470" r="250" fill="rgb(var(--rose))" /><circle cx="200" cy="470" r="165" fill="rgb(var(--soleil))" /><path d="M0 462h400v58H0z" fill="rgb(var(--nuit))" /><path d="M300 462V170h14v292M300 200l-60 6v8l60-2M300 290l-60 6v8l60-2" fill="rgb(var(--nuit))" /></svg>
          <div className="relative flex h-[430px] items-end justify-center pb-[46px] pt-4"><motion.div className="h-full" animate={{ scale: flash === null ? 1 : 1.05 }} transition={{ type: 'spring', stiffness: 500, damping: 12 }}><Rocket ground className="h-full" onPort={() => { sfx.star(knocks.current); if (++knocks.current >= 5) unlock('knock'); }} /></motion.div></div>
          <div className="relative flex flex-wrap items-center justify-between gap-3 bg-nuit px-5 py-4">
            <p className="text-lg leading-tight">{best ? <>{L('Record d’altitude', 'Altitude record')}<b className="block text-2xl">{length(best)}</b></> : L('Elle n’a encore jamais volé.', 'It has never flown yet.')}</p>
            <button className="ap-btn" onClick={() => (sfx.click(), setFly(true))} data-testid="launch">{L('Lancer la fusée', 'Launch the rocket')}</button>
          </div>
        </div>
        <div className="text-papier">
          <h1 className="text-5xl sm:text-6xl">{meta.name}</h1>
          <div className="mt-4 flex items-end justify-between gap-4"><p className="text-2xl font-bold">{g > 0 && <span className="mr-3 rounded-full bg-soleil px-4 py-0.5 text-nuit" data-testid="mark">{L('Modèle', 'Mark')} {mark()}</span>}{L('Puissance', 'Power')} <span className="text-5xl font-black tabular-nums" data-testid="power">{w}</span> / 40</p><p className="text-lg">{L('Une victoire, une pièce.', 'One win, one part.')}</p></div>
          <Bar k={w / 40} color="rgb(var(--soleil))" className="mt-1" />
          <p className="mt-2 text-lg">{next ? L(`À ${next.need} : ${next.name.toLowerCase()}.`, `At ${next.need}: ${next.name.toLowerCase()}.`) : L('Toutes les régions de l’Univers sont ouvertes.', 'Every region of the Universe is open.')}</p>
          {g > 0 && <p className="mt-1 text-lg">{L(`+${g * 15} % d’éclats à chaque victoire, pour toujours.`, `+${g * 15}% sparks on every win, forever.`)}</p>}
          {w >= 40 && <div className="ap-sheet ap-pop mt-5 bg-soleil p-5 text-nuit" data-testid="gen"><h2 className="text-3xl">{L(`Le modèle ${mark(g + 1)} est prêt`, `Mark ${mark(g + 1)} is ready`)}</h2><p className="mt-1.5 text-xl leading-snug">{L('Construis une nouvelle fusée de zéro. Les régions, les sièges et les rampes restent ouverts, et tu gagnes 15 % d’éclats en plus à chaque victoire, pour toujours.', 'Build a new rocket from scratch. Regions, seats and ramps stay open, and every win earns 15% more sparks, forever.')}</p><button className="ap-btn2 mt-4 !border-nuit" onClick={() => (sfx.click(), setAsk(true))}>{L('Passer à la génération suivante', 'Move to the next generation')}</button></div>}
          <ul className="mt-5 space-y-3">
            {PARTS.map((x, i) => {
              const c = cost(l[i]);
              const max = l[i] >= MAX;
              return (
                <li key={x.id} className="ap-sheet flex flex-wrap items-center gap-x-5 gap-y-3 p-4 pr-6" data-testid="part">
                  <div className="min-w-[210px] flex-1">
                    <div className="flex items-baseline justify-between gap-3"><h2 className="text-2xl">{x.name}</h2><span className="font-bold tabular-nums">{l[i]} / {MAX}</span></div>
                    <span className="mt-1 flex gap-1" aria-hidden>{Array.from({ length: MAX }, (_, k) => <span key={k} className={`h-3 flex-1 rounded-full ${k < l[i] ? 'bg-canard' : 'bg-encre-3/70'}`} />)}</span>
                    <p className="mt-2 text-base leading-snug text-encre-2">{x.text}</p>
                  </div>
                  <div className="text-center">
                    <p className="flex items-center justify-center gap-1.5 font-bold" title={L('Pièces en stock', 'Parts in stock')}><Wrench className="h-5 w-5" /> {max ? p[i] : `${p[i]} / ${c.parts}`}</p>
                    <button className="ap-btn mt-1.5 !px-4 !py-2 !text-lg" disabled={!canUp(i)} onClick={() => up(i)} data-testid="upgrade">{max ? L('Au maximum', 'Maxed out') : <>{L('Améliorer', 'Upgrade')} <span className="flex items-center gap-1"><Eclat className="h-4 w-4" />{c.eclats}</span></>}</button>
                    {!max && p[i] >= c.parts && eclats() < c.eclats && <p className="mt-1 text-sm">{L('Pas assez d’éclats', 'Not enough sparks')}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <Modal open={fly} onClose={() => setFly(false)} title={L('Lancement', 'Launch')} wide>{fly && <Launch onClose={() => setFly(false)} />}</Modal>
      <Modal open={ask} onClose={() => setAsk(false)} title={L('Nouvelle génération', 'Next generation')}>
        <p className="text-xl leading-snug">{L(`Les cinq pièces repartent au niveau zéro. En échange : le modèle ${mark(g + 1)}, 15 % d’éclats en plus pour toujours et trois paquets de vignettes.`, `All five parts go back to level zero. In return: Mark ${mark(g + 1)}, 15% more sparks forever and three sticker packs.`)}</p>
        <div className="mt-5 flex flex-wrap gap-3"><button className="ap-btn" onClick={() => { if (nextGen()) { givePack(3); sfx.launch(); window.setTimeout(() => sfx.legend(), 900); } setAsk(false); }} data-testid="gen-yes">{L('Construire', 'Build it')}</button><button className="ap-btn2" onClick={() => setAsk(false)}>{L('Garder celle-ci', 'Keep this one')}</button></div>
      </Modal>
    </section>
  );
}
