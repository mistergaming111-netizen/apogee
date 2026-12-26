import { motion } from 'framer-motion';
import { Lock, Rocket as RocketIcon, Star } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro } from '../components/Astro';
import { Cliche } from '../components/Cliche';
import { Choice } from '../components/Choice';
import { Credit, Bar, Fiche, Modal } from '../components/ui';
import { DISC, RENDER } from '../lib/photos';
import type { Mode } from '../data/modes';
import { ASTRES, KINDS, ZONES, zoneOf, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { power } from '../lib/fusee';
import { L } from '../lib/i18n';
import { setPlace } from '../lib/music';
import { timbre } from '../lib/timbre';
import { hashString } from '../lib/random';
import { trial } from '../lib/questions';
import { levels, seen, useStore } from '../lib/storage';
import { LIEU } from '../univers/lieux';
import { found, settle, zoneDone, zoneOpen } from '../lib/voyage';

const Stars = ({ n, className = 'h-4 w-4' }: { n: number; className?: string }) => <span className="flex justify-center gap-0.5" aria-label={`${n}/3`}>{[1, 2, 3].map((i) => <Star key={i} className={`${className} ${i <= n ? 'fill-soleil text-soleil' : 'text-papier/50'}`} strokeWidth={2.5} />)}</span>;

function Region({ z, open, cols }: { z: number; open: (a: Astre) => void; cols: number }) {
  const list = zoneOf(z);
  const l = levels();
  const known = seen();
  const free = zoneOpen(z);
  const zone = ZONES[z];
  const n = zoneDone(z);
  const H = cols > 4 ? 190 : 158;
  const rows = Math.ceil(list.length / cols);
  // Route sinueuse : une ligne vers la droite, la suivante vers la gauche.
  const at = (i: number) => { const r = Math.floor(i / cols); const k = i % cols; const c = r % 2 ? cols - 1 - k : k; return [((c + 0.5) / cols) * 100, r * H + H / 2 + Math.sin(i * 2.1 + z) * 16]; };
  const pts = list.map((_, i) => at(i));
  const path = pts.map(([x, y], i) => { if (!i) return `M${x * 10} ${y}`; const [px, py] = pts[i - 1]; return Math.floor(i / cols) !== Math.floor((i - 1) / cols) ? `C${px * 10 + (x > 50 ? 70 : -70)} ${py + 40} ${x * 10 + (x > 50 ? 70 : -70)} ${y - 40} ${x * 10} ${y}` : `Q${((px + x) / 2) * 10} ${(py + y) / 2 + (i % 2 ? 26 : -26)} ${x * 10} ${y}`; }).join('');
  return (
    <section className="relative overflow-hidden border-t border-encre-3 bg-black" data-testid={`zone-${z}`}>
      <Cliche id={zone.photo} size={1280} credit={false} className="absolute inset-0 h-full w-full opacity-30" /><div className="absolute inset-0 bg-gradient-to-b from-black via-transparent to-black" />
      <div className="relative mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3 text-papier">
          <div><h2 className="text-4xl sm:text-5xl">{zone.name}</h2><p className="mt-1 text-xl">{zone.text}</p></div>
          {free && <div className="w-44"><p className="mb-1 text-right font-bold tabular-nums">{n} / {list.length}</p><Bar k={n / list.length} color="rgb(var(--soleil))" /></div>}
        </div>
        {free ? (
          <div className="relative mt-3" style={{ height: rows * H }}>
            <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 1000 ${rows * H}`} preserveAspectRatio="none" aria-hidden><path d={path} fill="none" stroke="#e9eef5" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            {list.map((a, i) => {
              const lvl = l[a.id] ?? 0;
              const s = (cols > 4 ? 104 : 84) + (hashString(a.id) % 5) * 5;
              return (
                <button key={a.id} onClick={() => open(a)} className="group absolute flex w-[31%] max-w-[170px] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-papier" style={{ left: `${pts[i][0]}%`, top: pts[i][1] }} data-testid="astre" data-id={a.id} aria-label={lvl || known[a.id] ? a.name : L('Astre inconnu', 'Unknown object')}>
                  <span className="relative transition-transform duration-200 group-hover:scale-110" style={{ width: s, height: s }}>
                    {lvl ? <Astro id={a.id} art={a.art} className="h-full w-full" /> : <><span className="absolute inset-[14%] rounded-full border border-dashed border-papier/45 bg-black/60" /><span className="absolute inset-0 flex items-center justify-center text-3xl font-semibold text-papier/80">?</span></>}
                  </span>
                  <span className="mt-0.5 text-center text-base font-bold leading-tight sm:text-lg">{lvl || known[a.id] ? a.name : KINDS[a.kind]}</span>
                  {lvl > 0 && <Stars n={lvl} />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-5 pb-2 text-papier">
            <div className="flex-1"><p className="flex items-center gap-2 text-xl font-bold"><Lock className="h-6 w-6 shrink-0" /> {L(`Il faut un programme de puissance ${zone.need}. Le tien est à ${power()}.`, `You need a programme with ${zone.need} power. Yours has ${power()}.`)}</p><a href="#/fusee" className="ap-btn mt-3">{L('Aller au centre spatial', 'Go to the space centre')}</a></div>
          </div>
        )}
      </div>
    </section>
  );
}
/** Une escale : trois questions, puis la révélation. */
function Stop({ a, onClose }: { a: Astre; onClose: () => void }) {
  const lvl = levels()[a.id] ?? 0;
  const [run, setRun] = useState<{ level: number; i: number; right: number; end?: { ok: boolean; points: number } } | null>(null);
  const [turn, setTurn] = useState(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const qs = useMemo(() => trial(a, run?.level ?? 1), [a, turn]);
  const start = () => { sfx.warp(); setTurn((t) => t + 1); setRun({ level: Math.min(3, lvl + 1), i: 0, right: 0 }); };
  const next = (ok: boolean) => {
    if (!run) return;
    const right = run.right + Number(ok);
    if (run.i < 2) return setRun({ ...run, i: run.i + 1, right });
    const end = settle(a, run.level, right);
    (end.ok ? (run.level === 1 ? sfx.discover : sfx.victory) : sfx.defeat)();
    setRun({ ...run, i: 3, right, end });
  };
  const JOB = [L('Partir à sa découverte', 'Set off to discover it'), L('L’étudier', 'Study it'), L('Le maîtriser', 'Master it')];
  if (run && !run.end) return <Choice key={`${turn}-${run.i}`} q={qs[run.i]} step={`${run.i + 1} / 3`} onDone={next} />;
  if (run?.end) {
    if (!run.end.ok) return <div className="text-center"><p className="mt-3 text-2xl font-bold">{L(`${run.right} sur 3. Il en faut deux.`, `${run.right} out of 3. You need two.`)}</p><p className="mt-1 text-xl">{L('La fusée est passée à côté. Les prochaines questions seront différentes.', 'The rocket flew past. The next questions will be different.')}</p><div className="mt-5 flex justify-center gap-3"><button className="ap-btn" onClick={start} data-testid="again">{L('Nouvel essai', 'Try again')}</button><button className="ap-btn2" onClick={onClose}>{L('Plus tard', 'Later')}</button></div></div>;
    return (
      <div className="relative">
        <motion.div initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 110, damping: 13 }} className="relative mx-auto mt-2 w-full max-w-[420px]">
          <div className="overflow-hidden rounded bg-black"><Astro hd square={!DISC[a.id] && !RENDER.has(a.id)} id={a.id} art={a.art} className="w-full" /></div>
          <Credit id={a.id} />
        </motion.div>
        <h3 className="mt-4 text-center text-5xl">{a.name}</h3>
        <p className="mb-2 text-center text-xl text-encre-2">{[L('Découvert !', 'Discovered!'), L('Étudié !', 'Studied!'), L('Maîtrisé !', 'Mastered!')][run.level - 1]} +{run.end.points} {L('éclats', 'sparks')}</p>
        {run.level > 1 ? <p className="text-center text-2xl leading-snug">{a.facts[1]}</p> : <p className="text-center text-2xl leading-snug">{a.facts[0]}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">{run.level < 3 && <button className="ap-btn" onClick={start} data-testid="deeper">{JOB[run.level]}</button>}{LIEU[a.id] && <a className="ap-btn2" href={`#/univers?vers=${a.id}`} onClick={() => sfx.warp()}>{L('Y aller en 3D', 'Go there in 3D')}</a>}<button className="ap-btn2" onClick={onClose} data-testid="back">{L('Reprendre la route', 'Back on the road')}</button></div>
      </div>
    );
  }
  return (
    <div>
      {lvl ? <Fiche id={a.id} facts={lvl > 1 ? 2 : 1} /> : <div className="text-center"><p className="mt-3 text-2xl font-bold">{seen()[a.id] ? a.name : L('Astre inconnu', 'Unknown object')}</p><p className="text-xl">{L('Trois questions. Deux bonnes réponses, et il est à toi.', 'Three questions. Two right answers and it’s yours.')}</p></div>}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">{lvl < 3 ? <button className="ap-btn" onClick={start} data-testid="depart"><RocketIcon className="h-5 w-5" /> {JOB[lvl]}</button> : <p className="flex items-center gap-2 text-xl font-bold"><Star className="h-6 w-6 fill-soleil text-encre" /> {L('Tu sais tout sur cet astre.', 'You know all about this one.')}</p>}{lvl > 0 && LIEU[a.id] && <a className="ap-btn2" href={`#/univers?vers=${a.id}`} onClick={() => sfx.warp()} data-testid="en-3d">{L('Y aller en 3D', 'Go there in 3D')}</a>}</div>
    </div>
  );
}
export function Voyage({ meta }: { meta: Mode }) {
  useStore();
  const [cur, setCur] = useState<Astre | null>(null);
  const [cols, setCols] = useState(() => (window.innerWidth > 900 ? 6 : window.innerWidth > 640 ? 4 : 3));
  const here = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = () => setCols(window.innerWidth > 900 ? 6 : window.innerWidth > 640 ? 4 : 3); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  // Le fond sonore devient celui d'un gouffre quand on approche des monstres.
  useEffect(() => { if (!cur) return setPlace('vide'); const v = timbre(cur); setPlace(v.place, v.graine, 0.7); }, [cur]);
  const goal = ZONES.findIndex((_, z) => zoneOpen(z) && zoneDone(z) < zoneOf(z).length);
  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-8 text-papier">
        <h1 className="text-5xl sm:text-6xl">{meta.name}</h1>
        <p className="mt-2 max-w-2xl text-xl">{L(`Astres découverts : ${found()} sur ${ASTRES.length}. Chaque escale tient en trois questions.`, `${found()} of ${ASTRES.length} objects discovered. Every stop takes three questions.`)}</p>
        {goal > 0 && <button className="ap-ghost mt-3" onClick={() => here.current?.querySelector(`[data-testid=zone-${goal}]`)?.scrollIntoView({ behavior: 'smooth' })}>{L('Aller à ma prochaine escale', 'Jump to my next stop')}</button>}
      </div>
      <div ref={here}>{ZONES.map((_, z) => <Region key={z} z={z} open={(a) => (sfx.click(), setCur(a))} cols={cols} />)}</div>
      <Modal open={!!cur} onClose={() => setCur(null)} title={cur ? ZONES[cur.zone].name : ''} wide>{cur && <Stop key={cur.id} a={cur} onClose={() => setCur(null)} />}</Modal>
    </div>
  );
}
