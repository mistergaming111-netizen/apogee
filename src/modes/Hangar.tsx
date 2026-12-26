import { Wrench } from 'lucide-react';
import { useRef, useState } from 'react';
import { Cliche } from '../components/Cliche';
import { Bar, Eclat, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { ZONES } from '../lib/astres';
import { sfx } from '../lib/audio';
import { canUp, cost, lv, MAX, PARTS, pieces, power, upgrade, gen, mark, nextGen } from '../lib/fusee';
import { givePack } from '../lib/album';
import { L } from '../lib/i18n';
import { LANCEURS, liftoff, thrust } from '../lib/lanceurs';
import { done, MISSION, MISSIONS, open, owned, type Mission } from '../lib/missions';
import { eclats, unlock, useStore } from '../lib/storage';
import { num } from '../lib/unites';
import { Chapitres } from '../mission/Chapitres';
import { Tableau, Vol } from '../mission/Missions';

/** Les lanceurs du programme, avec leurs vrais chiffres. */
function Lanceurs() {
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {LANCEURS.map((l) => {
        const ok = owned(l);
        return (
          <li key={l.id} className="ap-sheet flex overflow-hidden" data-testid="fiche-lanceur" data-open={ok}>
            <Cliche id={l.photo} size={500} credit={false} className={`w-28 shrink-0 self-stretch sm:w-40 ${ok ? '' : 'opacity-40 grayscale'}`} />
            <div className="min-w-0 flex-1 p-4 sm:p-5">
              <h3 className="text-2xl">{l.name}</h3><p className="text-base text-encre-2">{l.who}, {l.year}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 text-base leading-snug"><dt className="text-encre-2">{L('Hauteur', 'Height')}</dt><dd>{l.height} m</dd><dt className="text-encre-2">{L('Au décollage', 'At lift-off')}</dt><dd>{num(liftoff(l) / 1000)} t</dd><dt className="text-encre-2">{L('Poussée', 'Thrust')}</dt><dd>{num(thrust(l))} kN</dd><dt className="text-encre-2">{L('Orbite basse', 'Low orbit')}</dt><dd>{l.leo ? `${num(l.leo / 1000, 1)} t` : L('impossible', 'impossible')}</dd></dl>
              <p className="mt-2 text-base leading-snug">{ok ? l.text : L(`S’ouvre à la puissance ${l.need}.`, `Opens at power ${l.need}.`)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
export function Hangar({ meta }: { meta: Mode }) {
  useStore();
  const ask0 = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
  const [run, setRun] = useState<Mission | null>(() => { const m = ask0.has('ecole') ? MISSION.spoutnik : MISSION[ask0.get('m') ?? '']; return m && (ask0.has('ecole') || open(m)) ? m : null; });
  const [school, setSchool] = useState(() => ask0.has('ecole'));
  const leave = () => { setRun(null); setSchool(false); if (window.location.hash.includes('?')) window.history.replaceState(null, '', '#/fusee'); };
  const [tab, setTab] = useState<'missions' | 'exploration' | 'lanceurs' | 'atelier'>(() => (ask0.has('chapitre') ? 'exploration' : 'missions'));
  const l = lv();
  const taps = useRef(0);
  const mine = [...LANCEURS].reverse().find(owned) ?? LANCEURS[0];
  const p = pieces();
  const w = power();
  const g = gen();
  const [ask, setAsk] = useState(false);
  const next = g ? undefined : ZONES.find((z) => z.need > w);
  const soon = LANCEURS.find((r) => !owned(r));
  const up = (i: number) => { if (upgrade(i)) sfx.build(); };
  const parts = PARTS.filter((_, i) => canUp(i)).length;
  if (run) return <Vol key={run.id} x={run} school={school} onClose={leave} onNext={(m) => (leave(), setRun(m))} />;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <h1 className="text-5xl sm:text-6xl">{meta.name}</h1>
      <p className="mt-2 max-w-3xl text-xl leading-snug">{L('De vraies missions, sur de vrais lanceurs. Choisis un but, trouve la fenêtre de tir, mets en orbite, puis va voir.', 'Real missions on real launchers. Pick a goal, find the launch window, reach orbit, then go and see.')}</p>
      <div className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div><p className="flex items-baseline justify-between gap-4 text-lg"><span>{g > 0 && <span className="mr-3 rounded bg-soleil px-2.5 py-0.5 font-semibold text-nuit" data-testid="mark">{L('Modèle', 'Mark')} {mark()}</span>}{L('Puissance du programme', 'Programme power')} <b data-testid="power">{w}</b> / 40</span><span className="text-encre-2">{soon ? L(`À ${soon.need} : ${soon.name}`, `At ${soon.need}: ${soon.name}`) : L('Tous les lanceurs sont à toi', 'Every launcher is yours')}</span></p><Bar k={w / 40} color="rgb(var(--soleil))" className="mt-1.5 !h-1.5" /></div>
        <p className="text-lg"><b data-testid="missions-faites">{done()}</b> {L(`${done() > 1 ? 'missions réussies' : 'mission réussie'} sur ${MISSIONS.length}`, `of ${MISSIONS.length} missions flown`)}</p>
      </div>
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-encre-3 [scrollbar-width:none]" role="tablist">
        {([['missions', L('Missions', 'Missions')], ['exploration', L('Exploration', 'Exploration')], ['lanceurs', L('Lanceurs', 'Launchers')], ['atelier', L('Atelier', 'Workshop')]] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => (sfx.click(), setTab(k))} className={`-mb-px border-b-2 px-4 py-2.5 text-lg font-semibold ${tab === k ? 'border-soleil' : 'border-transparent text-encre-2 hover:text-encre'}`} data-testid={`onglet-${k}`}>{t}{k === 'atelier' && parts > 0 && <span className="ml-2 rounded-full bg-soleil px-2 text-sm font-bold text-nuit">{parts}</span>}</button>)}
      </div>
      <div className="mt-6">
        {tab === 'missions' && <Tableau onPick={setRun} onSchool={() => (setSchool(true), setRun(MISSION.spoutnik))} />}
        {tab === 'exploration' && <Chapitres depart={ask0.get('chapitre') ?? undefined} />}
        {tab === 'lanceurs' && <Lanceurs />}
        {tab === 'atelier' && (
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]"><button className="group relative h-56 overflow-hidden rounded text-left lg:order-2 lg:h-auto lg:max-h-[640px]" onClick={() => { sfx.tick(); if (++taps.current === 5) unlock('knock'); }} aria-label={mine.name} data-testid="lanceur-atelier"><Cliche id={mine.photo} size={960} credit={false} className="h-full w-full" /><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-4 pt-12"><b className="block text-xl">{mine.name}</b><span className="text-base text-papier/80">{L('Ton plus gros lanceur', 'Your biggest launcher')}</span></span></button><div>
            <p className="text-lg leading-snug">{L('Chaque partie gagnée rapporte une pièce. Améliore ton programme : plus il est puissant, plus les lanceurs sont gros.', 'Every win brings a part. Upgrade your programme: the more powerful it is, the bigger the launchers.')} {next ? L(`À ${next.need}, la région « ${next.name} » s’ouvre dans l’atlas.`, `At ${next.need}, the “${next.name}” region opens in the atlas.`) : ''}</p>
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
          </div></div>
        )}
      </div>
      <Modal open={ask} onClose={() => setAsk(false)} title={L('Nouvelle génération', 'Next generation')}>
        <p className="text-xl leading-snug">{L(`Les cinq pièces repartent au niveau zéro. En échange : le modèle ${mark(g + 1)}, 15 % d’éclats en plus pour toujours et trois paquets de vignettes.`, `All five parts go back to level zero. In return: Mark ${mark(g + 1)}, 15% more sparks forever and three sticker packs.`)}</p>
        <div className="mt-5 flex flex-wrap gap-3"><button className="ap-btn" onClick={() => { if (nextGen()) { givePack(3); sfx.launch(); window.setTimeout(() => sfx.legend(), 900); } setAsk(false); }} data-testid="gen-yes">{L('Construire', 'Build it')}</button><button className="ap-btn2" onClick={() => setAsk(false)}>{L('Garder celle-ci', 'Keep this one')}</button></div>
      </Modal>
    </section>
  );
}
