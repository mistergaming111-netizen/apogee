import { Check, Lock, Wrench } from 'lucide-react';
import { useRef, useState } from 'react';
import { Cliche } from '../components/Cliche';
import { Bar, Eclat, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { ZONES } from '../lib/astres';
import { sfx } from '../lib/audio';
import { acquiert, bonusCharge, canUp, cost, FORT, gen, lv, manque, mark, MAX, nextGen, PARTS, peutTech, pieces, PLEIN, possede, power, record, TECHNIQUES, upgrade } from '../lib/fusee';
import { givePack } from '../lib/album';
import { L } from '../lib/i18n';
import { LANCEURS, liftoff, thrust } from '../lib/lanceurs';
import { done, MISSION, MISSIONS, open, owned, type Mission } from '../lib/missions';
import { eclats, unlock, useStore } from '../lib/storage';
import { num } from '../lib/unites';
import { Chapitres } from '../mission/Chapitres';
import { Tableau, Vol } from '../mission/Missions';
import { usePortraits, Vitrine } from '../mission/Vitrine';

const TOUS = LANCEURS.map((l) => l.id);
/** Les lanceurs du programme, avec leurs vrais chiffres. Le choisi se regarde de près, en volume. */
function Lanceurs() {
  const im = usePortraits(TOUS);
  const [vu, setVu] = useState(() => ([...LANCEURS].reverse().find((l) => owned(l)) ?? LANCEURS[0]).id);
  const v = LANCEURS.find((l) => l.id === vu)!;
  const grand = useRef<HTMLDivElement>(null);
  return (
    <>
    <div ref={grand} className="mb-5 grid scroll-mt-20 gap-5 lg:grid-cols-[1.25fr_1fr]">
      <Vitrine id={v.id} nom={v.name} className="h-[440px] lg:h-[560px]" secours={v.photo ? <Cliche id={v.photo} size={960} className="h-[440px] rounded" /> : null} />
      <div className="self-center">
        <h2 className="text-4xl">{v.name}</h2><p className="text-lg text-encre-2">{v.who}, {v.projet ? L('jamais construit', 'never built') : v.year}. {v.site}</p>
        <p className="mt-3 text-xl leading-snug">{v.text}</p>
        <ul className="mt-4 space-y-2 text-lg leading-snug">{[...(v.boost ? [{ ...v.boost, k: 'b' }] : []), ...v.stages.map((s, i) => ({ ...s, k: String(i) }))].map((s) => <li key={s.k} className="flex flex-wrap justify-between gap-x-5 border-t border-encre-3 pt-2"><span className="font-semibold first-letter:uppercase">{s.n > 1 ? `${s.n} ` : ''}{s.name}</span><span className="text-encre-2">{num(((s.dry + s.prop) * s.n) / 1000, s.dry + s.prop < 10_000 ? 1 : 0)} t, {num(s.vac * s.n)} kN, {num((s.prop / (s.dry + s.prop)) * 100)} % {L('de carburant', 'propellant')}</span></li>)}</ul>
      </div>
    </div>
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {LANCEURS.map((l) => {
        const ok = owned(l);
        return (
          <li key={l.id} className="ap-sheet flex overflow-hidden" data-testid="fiche-lanceur" data-open={ok}>
            <button onClick={() => { sfx.tick(); setVu(l.id); grand.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }} aria-label={L(`Regarder ${l.name} de près`, `Look closely at ${l.name}`)} aria-pressed={vu === l.id} className={`w-28 shrink-0 self-stretch overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#2b3546,#0c1017_80%)] ${vu === l.id ? 'ring-2 ring-inset ring-soleil' : ''}`} data-testid="voir-lanceur" data-id={l.id}>{im[l.id] ? <img src={im[l.id]} alt="" className={`ap-fade h-60 w-full object-contain ${ok ? '' : 'opacity-60 brightness-[.35]'}`} draggable={false} /> : <span className="block h-60" />}</button>
            <div className="min-w-0 flex-1 p-4 sm:p-5">
              <h3 className="text-2xl">{l.name}</h3><p className="text-base text-encre-2">{l.who}, {l.projet ? L('jamais construit', 'never built') : l.year}</p>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 text-base leading-snug"><dt className="text-encre-2">{L('Hauteur', 'Height')}</dt><dd>{num(l.height, l.height % 1 ? 1 : 0)} m</dd><dt className="text-encre-2">{L('Au décollage', 'At lift-off')}</dt><dd>{num(liftoff(l) / 1000)} t</dd><dt className="text-encre-2">{L('Poussée', 'Thrust')}</dt><dd>{num(thrust(l))} kN</dd><dt className="text-encre-2">{L('Orbite basse', 'Low orbit')}</dt><dd>{l.leo ? `${num(l.leo / 1000, 1)} t` : L('impossible', 'impossible')}</dd></dl>
              {!ok && <p className="mt-2 flex items-center gap-1.5 text-base font-semibold"><Lock className="h-4 w-4 shrink-0" /> {L(`Puissance ${l.need}`, `Power ${l.need}`)}</p>}
            </div>
          </li>
        );
      })}
    </ul>
    </>
  );
}
/** Les techniques : ce que les pièces bien montées permettent d'inventer. */
function Techniques() {
  const b = bonusCharge(false); const loin = bonusCharge(true);
  return (
    <section className="mt-10" data-testid="techniques">
      <h2 className="text-3xl">{L('Bureau d’études', 'Design office')}</h2>
      <p className="mt-1 max-w-3xl text-lg leading-snug">{L('Des pièces bien montées ouvrent de nouvelles techniques. Chacune change vraiment tes vols.', 'Well-built parts open new techniques. Each one really changes your flights.')} {loin > 0 && L(`Tes lanceurs emportent déjà ${num(b * 100, 1)} % de plus en orbite basse et ${num(loin * 100, 1)} % de plus au-delà.`, `Your launchers already carry ${num(b * 100, 1)}% more to low orbit and ${num(loin * 100, 1)}% more beyond it.`)}</p>
      <ul className="mt-4 grid gap-4 md:grid-cols-2">
        {TECHNIQUES.map((t) => { const eu = possede(t.id); const m = manque(t); return (
          <li key={t.id} className={`ap-sheet flex flex-col p-5 ${!eu && m.length ? 'opacity-75' : ''}`} data-testid="technique" data-id={t.id} data-eu={eu}>
            <h3 className="text-2xl">{t.name}</h3><p className="mt-0.5 text-lg font-semibold text-soleil">{t.effet}</p><p className="mt-2 flex-1 text-base leading-snug text-encre-2">{t.text}</p>
            {eu ? <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-canard"><Check className="h-5 w-5" /> {L('En service', 'In service')}</p> : m.length ? <p className="mt-3 flex items-start gap-2 text-base leading-snug"><Lock className="mt-0.5 h-4 w-4 shrink-0" /> {L('Il manque :', 'Still needed:')} {m.join(', ')}</p> : <button className="ap-btn mt-3 self-start !px-4 !py-2 !text-lg" disabled={!peutTech(t)} onClick={() => { if (acquiert(t)) sfx.discover(); }} data-testid="mettre-au-point">{L('Mettre au point', 'Develop')} <span className="flex items-center gap-1"><Eclat className="h-4 w-4" />{t.prix}</span></button>}
          </li>); })}
      </ul>
    </section>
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
  const mine = [...LANCEURS].reverse().find((r) => owned(r)) ?? LANCEURS[0];
  const p = pieces();
  const w = power();
  const g = gen();
  const [ask, setAsk] = useState(false);
  const next = g ? undefined : ZONES.find((z) => z.need > w);
  const soon = LANCEURS.find((r) => !owned(r));
  const prets = TECHNIQUES.filter(peutTech).length;
  const up = (i: number) => { if (upgrade(i)) sfx.build(); };
  const parts = PARTS.filter((_, i) => canUp(i)).length + prets;
  if (run) return <Vol key={run.id} x={run} school={school} onClose={leave} onNext={(m) => (leave(), setRun(m))} />;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <h1 className="text-5xl sm:text-6xl">{meta.name}</h1>
      <p className="mt-2 max-w-3xl text-xl leading-snug">{L('De vraies missions, sur de vrais lanceurs. Choisis un but, trouve la fenêtre de tir, mets en orbite, puis va voir.', 'Real missions on real launchers. Pick a goal, find the launch window, reach orbit, then go and see.')}</p>
      <div className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div><p className="flex items-baseline justify-between gap-4 text-lg"><span>{g > 0 && <span className="mr-3 rounded bg-soleil px-2.5 py-0.5 font-semibold text-nuit" data-testid="mark">{L('Modèle', 'Mark')} {mark()}</span>}{L('Puissance du programme', 'Programme power')} <b data-testid="power">{w}</b> / {PLEIN}</span><span className="text-encre-2">{soon ? L(`À ${soon.need} : ${soon.name}`, `At ${soon.need}: ${soon.name}`) : L('Tous les lanceurs sont à toi', 'Every launcher is yours')}</span></p><Bar k={w / PLEIN} color="rgb(var(--soleil))" className="mt-1.5 !h-1.5" /></div>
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
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]"><div className="lg:order-2"><div className="lg:sticky lg:top-20" onClick={() => { if (++taps.current === 5) unlock('knock'); }} data-testid="lanceur-atelier"><Vitrine id={mine.id} nom={mine.name} className="h-72 lg:h-[560px]" secours={mine.photo ? <Cliche id={mine.photo} size={960} credit={false} className="h-72 w-full" /> : null} /><p className="mt-2 text-xl font-bold">{mine.name}</p><p className="text-base text-encre-2">{L('Ton plus gros lanceur', 'Your biggest launcher')}</p>{soon && <p className="mt-1 text-base leading-snug">{L(`Encore ${soon.need - record()} de puissance pour ${soon.name}.`, `${soon.need - record()} more power for ${soon.name}.`)}</p>}</div></div><div>
            <p className="text-lg leading-snug">{L('Chaque partie gagnée rapporte une pièce. Améliore ton programme : plus il est puissant, plus les lanceurs sont gros.', 'Every win brings a part. Upgrade your programme: the more powerful it is, the bigger the launchers.')} {L(`Au-delà du niveau ${FORT}, chaque niveau ajoute aussi 0,5 % de charge utile à tous tes lanceurs.`, `Past level ${FORT}, each level also adds 0.5% payload to all your launchers.`)} {next ? L(`À ${next.need}, la région « ${next.name} » s’ouvre dans l’atlas.`, `At ${next.need}, the “${next.name}” region opens in the atlas.`) : ''}</p>
            {g > 0 && <p className="mt-1 text-lg">{L(`+${g * 15} % d’éclats à chaque victoire, pour toujours.`, `+${g * 15}% sparks on every win, forever.`)}</p>}
            {w >= PLEIN && <div className="ap-sheet ap-pop mt-5 bg-soleil p-5 text-nuit" data-testid="gen"><h2 className="text-3xl">{L(`Le modèle ${mark(g + 1)} est prêt`, `Mark ${mark(g + 1)} is ready`)}</h2><p className="mt-1.5 text-xl leading-snug">{L('Reprends les pièces de zéro. Les lanceurs, les techniques, les régions, les sièges et les rampes restent à toi, et tu gagnes 15 % d’éclats en plus à chaque victoire, pour toujours.', 'Start the parts from scratch. Launchers, techniques, regions, seats and ramps stay yours, and every win earns 15% more sparks, forever.')}</p><button className="ap-btn2 mt-4 !border-nuit" onClick={() => (sfx.click(), setAsk(true))}>{L('Passer à la génération suivante', 'Move to the next generation')}</button></div>}
            <ul className="mt-5 space-y-3">
            {PARTS.map((x, i) => {
              const c = cost(l[i]);
              const max = l[i] >= MAX;
              return (
                <li key={x.id} className="ap-sheet flex flex-wrap items-center gap-x-5 gap-y-3 p-4 pr-6" data-testid="part">
                  <div className="min-w-[210px] flex-1">
                    <div className="flex items-baseline justify-between gap-3"><h2 className="text-2xl">{x.name}</h2><span className="font-bold tabular-nums">{l[i]} / {MAX}</span></div>
                    <span className="mt-1 flex gap-1" aria-hidden>{Array.from({ length: MAX }, (_, k) => <span key={k} className={`h-3 flex-1 rounded-full ${k < l[i] ? (k >= FORT ? 'bg-soleil' : 'bg-canard') : 'bg-encre-3/70'}`} />)}</span>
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
          <Techniques />
          </div></div>
        )}
      </div>
      <Modal open={ask} onClose={() => setAsk(false)} title={L('Nouvelle génération', 'Next generation')}>
        <p className="text-xl leading-snug">{L(`Les sept pièces repartent au niveau zéro. En échange : le modèle ${mark(g + 1)}, 15 % d’éclats en plus pour toujours et trois paquets de vignettes.`, `All seven parts go back to level zero. In return: Mark ${mark(g + 1)}, 15% more sparks forever and three sticker packs.`)}</p>
        <div className="mt-5 flex flex-wrap gap-3"><button className="ap-btn" onClick={() => { if (nextGen()) { givePack(3); sfx.launch(); window.setTimeout(() => sfx.legend(), 900); } setAsk(false); }} data-testid="gen-yes">{L('Construire', 'Build it')}</button><button className="ap-btn2" onClick={() => setAsk(false)}>{L('Garder celle-ci', 'Keep this one')}</button></div>
      </Modal>
    </section>
  );
}
