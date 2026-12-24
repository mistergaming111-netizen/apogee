import { motion } from 'framer-motion';
import { Lock, Rocket as RocketIcon, Star } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro } from '../components/Astro';
import { Choice } from '../components/Choice';
import { Bar, Fiche, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { ASTRES, KINDS, ZONES, zoneOf, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { power } from '../lib/fusee';
import { L } from '../lib/i18n';
import { setPlace } from '../lib/music';
import { hashString } from '../lib/random';
import { trial } from '../lib/questions';
import { levels, seen, useStore } from '../lib/storage';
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
  // Région fermée : quelques silhouettes, toutes de formes différentes.
  const shapes = [...new Map(list.map((a) => [a.art.split(' ')[0], a])).values()].reverse();
  const path = pts.map(([x, y], i) => { if (!i) return `M${x * 10} ${y}`; const [px, py] = pts[i - 1]; return Math.floor(i / cols) !== Math.floor((i - 1) / cols) ? `C${px * 10 + (x > 50 ? 70 : -70)} ${py + 40} ${x * 10 + (x > 50 ? 70 : -70)} ${y - 40} ${x * 10} ${y}` : `Q${((px + x) / 2) * 10} ${(py + y) / 2 + (i % 2 ? 26 : -26)} ${x * 10} ${y}`; }).join('');
  return (
    <section className="relative overflow-hidden" style={{ background: zone.sky[0] }} data-testid={`zone-${z}`}>
      <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: zone.sky[1], clipPath: 'ellipse(75% 100% at 60% 100%)' }} />
      <div className="relative mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3 text-papier">
          <div><h2 className="text-4xl sm:text-5xl">{zone.name}</h2><p className="mt-1 text-xl">{zone.text}</p></div>
          {free && <div className="w-44"><p className="mb-1 text-right font-bold tabular-nums">{n} / {list.length}</p><Bar k={n / list.length} color="rgb(var(--soleil))" /></div>}
        </div>
        {free ? (
          <div className="relative mt-3" style={{ height: rows * H }}>
            <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 1000 ${rows * H}`} preserveAspectRatio="none" aria-hidden><path d={path} fill="none" stroke="#fff6e2" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 11" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            {list.map((a, i) => {
              const lvl = l[a.id] ?? 0;
              const s = (cols > 4 ? 104 : 84) + (hashString(a.id) % 5) * 5;
              return (
                <button key={a.id} onClick={() => open(a)} className="group absolute flex w-[31%] max-w-[170px] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-papier" style={{ left: `${pts[i][0]}%`, top: pts[i][1] }} data-testid="astre" data-id={a.id} aria-label={lvl || known[a.id] ? a.name : L('Astre inconnu', 'Unknown object')}>
                  <span className="relative transition-transform duration-200 group-hover:scale-110" style={{ width: s, height: s }}>
                    {lvl ? <Astro id={a.id} art={a.art} className="h-full w-full" /> : <><Astro id={a.id} art={a.art} dark className="h-full w-full opacity-60" /><span className="absolute inset-0 flex items-center justify-center text-4xl font-extrabold">?</span></>}
                  </span>
                  <span className="mt-0.5 text-center text-base font-bold leading-tight sm:text-lg">{lvl || known[a.id] ? a.name : KINDS[a.kind]}</span>
                  {lvl > 0 && <Stars n={lvl} />}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex flex-wrap items-center gap-5 pb-2 text-papier">
            <div className="flex items-center gap-1">{shapes.slice(0, cols > 4 ? 5 : 3).map((a, i) => <Astro key={a.id} id={a.id} art={a.art} dark className="opacity-50" style={{ width: [96, 62, 112, 74, 90][i] }} />)}</div>
            <div className="flex-1"><p className="flex items-center gap-2 text-xl font-bold"><Lock className="h-6 w-6 shrink-0" /> {L(`Il faut une fusée de puissance ${zone.need}. La tienne est à ${power()}.`, `You need a rocket with ${zone.need} power. Yours has ${power()}.`)}</p><a href="#/fusee" className="ap-btn mt-3">{L('Aller au hangar', 'Go to the hangar')}</a></div>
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
    if (!run.end.ok) return <div className="text-center"><Astro id={a.id} art={a.art} dark className="mx-auto w-40 opacity-70" /><p className="mt-3 text-2xl font-bold">{L(`${run.right} sur 3. Il en faut deux.`, `${run.right} out of 3. You need two.`)}</p><p className="mt-1 text-xl">{L('La fusée est passée à côté. Les prochaines questions seront différentes.', 'The rocket flew past. The next questions will be different.')}</p><div className="mt-5 flex justify-center gap-3"><button className="ap-btn" onClick={start} data-testid="again">{L('Nouvel essai', 'Try again')}</button><button className="ap-btn2" onClick={onClose}>{L('Plus tard', 'Later')}</button></div></div>;
    return (
      <div className="relative">
        <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 110, damping: 13 }} className="relative mx-auto mt-4 h-60 w-60">
          <motion.div className="absolute inset-0 rounded-full bg-soleil" initial={{ scale: 0.4 }} animate={{ scale: 1.05 }} transition={{ duration: 0.7 }} />
          <motion.div className="absolute inset-3 rounded-full bg-nuit" />
          <Astro id={a.id} art={a.art} className="absolute inset-6" />
        </motion.div>
        <h3 className="mt-4 text-center text-5xl">{a.name}</h3>
        <p className="mb-2 text-center text-xl text-encre-2">{[L('Découvert !', 'Discovered!'), L('Étudié !', 'Studied!'), L('Maîtrisé !', 'Mastered!')][run.level - 1]} +{run.end.points} {L('éclats', 'sparks')}</p>
        {run.level > 1 ? <p className="text-center text-2xl leading-snug">{a.facts[1]}</p> : <p className="text-center text-2xl leading-snug">{a.facts[0]}</p>}
        <div className="mt-5 flex flex-wrap justify-center gap-3">{run.level < 3 && <button className="ap-btn" onClick={start} data-testid="deeper">{JOB[run.level]}</button>}<button className="ap-btn2" onClick={onClose} data-testid="back">{L('Reprendre la route', 'Back on the road')}</button></div>
      </div>
    );
  }
  return (
    <div>
      {lvl ? <Fiche id={a.id} facts={lvl > 1 ? 2 : 1} /> : <div className="text-center"><Astro id={a.id} art={a.art} dark className="mx-auto w-48 opacity-80" /><p className="mt-3 text-2xl font-bold">{seen()[a.id] ? a.name : L('Astre inconnu', 'Unknown object')}</p><p className="text-xl">{L('Trois questions. Deux bonnes réponses, et il est à toi.', 'Three questions. Two right answers and it’s yours.')}</p></div>}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-4">{lvl < 3 ? <button className="ap-btn" onClick={start} data-testid="depart"><RocketIcon className="h-5 w-5" /> {JOB[lvl]}</button> : <p className="flex items-center gap-2 text-xl font-bold"><Star className="h-6 w-6 fill-soleil text-encre" /> {L('Tu sais tout sur cet astre.', 'You know all about this one.')}</p>}</div>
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
  useEffect(() => { setPlace(cur?.zone === 7 ? 'abime' : 'vide'); }, [cur]);
  const goal = ZONES.findIndex((_, z) => zoneOpen(z) && zoneDone(z) < zoneOf(z).length);
  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pb-6 pt-8 text-papier">
        <h1 className="text-5xl sm:text-7xl">{meta.name}</h1>
        <p className="mt-2 max-w-2xl text-xl">{L(`Astres découverts : ${found()} sur ${ASTRES.length}. Chaque escale tient en trois questions.`, `${found()} of ${ASTRES.length} objects discovered. Every stop takes three questions.`)}</p>
        {goal > 0 && <button className="ap-ghost mt-3" onClick={() => here.current?.querySelector(`[data-testid=zone-${goal}]`)?.scrollIntoView({ behavior: 'smooth' })}>{L('Aller à ma prochaine escale', 'Jump to my next stop')}</button>}
      </div>
      <div ref={here}>{ZONES.map((_, z) => <Region key={z} z={z} open={(a) => (sfx.click(), setCur(a))} cols={cols} />)}</div>
      <Modal open={!!cur} onClose={() => setCur(null)} title={cur ? ZONES[cur.zone].name : ''} wide>{cur && <Stop key={cur.id} a={cur} onClose={() => setCur(null)} />}</Modal>
    </div>
  );
}
