import { AnimatePresence, motion } from 'framer-motion';
import { Cpu, LifeBuoy, Lock, Orbit, Radar, Recycle, Shield, Sun, Telescope, Users, Wrench, Zap } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Astro } from '../components/Astro';
import { Cliche } from '../components/Cliche';
import { Choice } from '../components/Choice';
import { Frame } from '../components/Frame';
import { ResultCard } from '../components/ui';
import type { Mode } from '../data/modes';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { answer, begin, bossName, buyGear, choose, enter, GEAR, LAST, leave, maxTier, multi, price, repair, rest, saved, SCENES, skip, STOPS, store, take, type Gear, type Run } from '../lib/expedition';
import { L } from '../lib/i18n';
import { num } from '../lib/unites';

const Pic = ({ id, className = '' }: { id: string; className?: string }) => <Astro id={id} art={ASTRE[id].art} className={className} />;
const Card = ({ onClick, title, text, children, foot, disabled, id }: { onClick: () => void; title: string; text: string; children?: ReactNode; foot?: ReactNode; disabled?: boolean; id: string }) => (
  <button disabled={disabled} onClick={onClick} data-testid={id} className="ap-poster ap-sheet flex h-full w-full flex-col items-center p-5 text-center disabled:opacity-45">
    {children}
    <b className="mt-2 text-2xl leading-tight">{title}</b>
    <span className="mt-1.5 text-lg leading-snug text-encre-2">{text}</span>
    {foot && <span className="mt-auto pt-3 font-bold">{foot}</span>}
  </button>
);
export function Expedition({ meta }: { meta: Mode }) {
  const [r, setRaw] = useState<Run | null>(() => { const s = saved(); return s && s.phase !== 'end' ? s : null; });
  const [picked, setPicked] = useState(false);
  const top = maxTier();
  const [tier, setTier] = useState(top);
  const set = (x: Run) => {
    setRaw(x);
    setPicked(false);
    store(x.phase === 'end' ? null : x);
    if (x.phase === 'end') (x.won ? sfx.legend : sfx.defeat)();
  };
  const start = () => { sfx.launch(); set(begin(Math.min(tier, maxTier()))); };
  if (!r) return (
    <Frame meta={meta} wide>
      <div className="ap-sheet p-6 sm:p-8">
        <h2 className="text-4xl">{L('Choisis un palier', 'Choose a tier')}</h2>
        <p className="mt-1 text-xl text-encre-2">{L('Plus il est haut, plus la cible demande de relevés, et plus la mission rapporte.', 'The higher it is, the more readings the target needs, and the more the mission pays.')}</p>
        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10">{Array.from({ length: 10 }, (_, i) => i + 1).map((t) => <button key={t} disabled={t > top} aria-pressed={t === tier} aria-label={L(`Palier ${t}`, `Tier ${t}`)} onClick={() => (sfx.click(), setTier(t))} className={`flex aspect-square items-center justify-center rounded text-3xl font-bold ${t === tier ? 'bg-soleil text-nuit' : t > top ? 'bg-encre-3/50 text-encre-2' : 'bg-tole-2 hover:bg-soleil/60'}`}>{t > top ? <Lock className="h-6 w-6" /> : t}</button>)}</div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><p className="text-xl">{L(`Gains multipliés par ${num(multi(tier), 2)}, ${4 + Math.floor(tier / 2)} relevés à faire à l’arrivée${tier >= 7 ? ', départ avec deux systèmes' : ''}.`, `Earnings multiplied by ${num(multi(tier), 2)}, ${4 + Math.floor(tier / 2)} readings to take on arrival${tier >= 7 ? ', starting with two systems' : ''}.`)}</p><button className="ap-btn !px-8 !text-2xl" onClick={start} data-testid="exp-start">{L('Partir', 'Set off')}</button></div>
      </div>
      <h2 className="mb-3 mt-10 text-4xl text-papier">{L('Ce qui t’attend en route', 'What you may find')}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{(['signal', 'danger', 'epave', 'comptoir', 'repos'] as const).map((k) => <li key={k} className="ap-night flex items-center gap-4 p-4 lg:flex-col lg:text-center"><Pic id={STOPS[k].astre} className="h-20 w-20 shrink-0" /><span><b className="block text-xl leading-tight">{STOPS[k].name}</b><span className="mt-1 block leading-snug">{STOPS[k].text}</span></span></li>)}</ul>
    </Frame>
  );
  const boss = r.at === 'boss' && r.phase === 'quiz';
  const say = SCENES[r.scene];
  const go = (f: () => Run, s: () => void = sfx.click) => { s(); set(f()); };
  return (
    <Frame meta={meta} wide text={r.phase === 'end' ? undefined : L(`Palier ${r.tier}. Au bout de la route : ${bossName(r)}.`, `Tier ${r.tier}. At the end of the road: ${bossName(r)}.`)}>
      {r.phase !== 'end' && (
        <div className="ap-night mb-5 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xl font-bold">
            <span className="flex items-center gap-1" data-testid="hp" data-hp={r.hp} aria-label={L(`${r.hp} systèmes`, `${r.hp} systems`)}>{Array.from({ length: r.max }, (_, i) => <Cpu key={`${i}${i < r.hp}`} className={`h-7 w-7 ${i < r.hp ? 'ap-pop text-canard' : 'text-papier/25'}`} />)}{r.plate > 0 && <span className="ml-1 flex items-center gap-1"><Shield className="h-6 w-6 fill-canard text-papier" />{r.plate}</span>}</span>
            <span className="flex items-center gap-1.5"><Zap className="h-6 w-6 text-soleil" /><b className="tabular-nums">{r.cr}</b></span>
            <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">{r.gear.map((g) => <span key={g} title={GEAR[g].text} className="rounded-full bg-papier/15 px-3 py-0.5 text-base font-semibold">{GEAR[g].name}{g === 'moteur' ? ` (${r.skips})` : ''}</span>)}</span>
          </div>
          <ol className="mt-3 flex items-center" aria-label={L(`Étape ${Math.min(r.step + 1, LAST + 1)} sur ${LAST + 1}`, `Step ${Math.min(r.step + 1, LAST + 1)} of ${LAST + 1}`)}>
            {Array.from({ length: LAST + 1 }, (_, i) => { const was = r.path[i]; const here = i === r.step; return <li key={i} className={`flex items-center ${i ? 'flex-1' : ''}`}>{i > 0 && <span className={`h-1 flex-1 ${i <= r.step ? 'bg-soleil' : 'bg-papier/25'}`} />}<span className={`flex shrink-0 items-center justify-center rounded-full ${i === LAST ? 'h-11 w-11 sm:h-14 sm:w-14' : 'h-7 w-7 sm:h-10 sm:w-10'} ${here ? 'ap-beat bg-soleil text-nuit' : was ? 'bg-canard' : 'bg-nuit-2'}`}>{i === LAST ? <Pic id={r.boss} className="h-[90%] w-[90%]" /> : was ? <Pic id={STOPS[was].astre} className="h-[84%] w-[84%]" /> : null}</span></li>; })}
          </ol>
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={`${r.phase}${r.step}${r.asked.length}${r.i}${r.said ? 1 : 0}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40, pointerEvents: 'none' }} transition={{ duration: 0.18 }}>
          {r.phase === 'map' && <><h2 className="mb-4 text-center text-4xl text-papier">{r.step >= LAST ? L('Tu y es.', 'This is it.') : L('Par où passer ?', 'Which way?')}</h2><div className={`mx-auto grid gap-4 ${r.routes.length === 1 ? 'max-w-sm' : r.routes.length === 2 ? 'max-w-3xl sm:grid-cols-2' : 'sm:grid-cols-3'}`}>{r.routes.map((x) => <Card key={x} id="route" title={x === 'boss' ? bossName(r) : STOPS[x].name} text={STOPS[x].text} onClick={() => go(() => enter(r, x), x === 'boss' ? sfx.warp : sfx.click)}><span className="block w-36 overflow-hidden rounded-full bg-black p-1"><Pic id={x === 'boss' ? r.boss : STOPS[x].astre} className="w-full" /></span></Card>)}</div></>}
          {r.phase === 'quiz' && (
            <div className={boss ? 'grid gap-5 lg:grid-cols-[300px_1fr]' : ''}>
              {boss && <div className="ap-night flex items-center gap-4 p-4 lg:flex-col lg:p-6"><motion.span key={r.bossHp} animate={{ x: [0, -14, 12, -6, 0] }} transition={{ duration: 0.4 }} className="block w-28 shrink-0 lg:w-full"><Pic id={r.boss} className="w-full" /></motion.span><div className="flex-1 lg:w-full lg:text-center"><b className="text-3xl leading-tight">{bossName(r)}</b><span className="mt-2 flex gap-1" data-testid="boss-hp" data-n={r.bossHp}>{Array.from({ length: r.bossMax }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i >= r.bossHp ? 'bg-canard' : 'bg-papier/20'}`} />)}</span></div></div>}
              <div className="ap-sheet p-5 sm:p-7">
                <Choice key={r.asked.length + r.i * 100} q={r.qs[r.i]} step={r.qs.length > 1 ? `${r.i + 1} / ${r.qs.length}` : undefined} onPick={() => setPicked(true)} onDone={(ok) => { set(answer(r, ok)); }} />
                {r.skips > 0 && !picked && <button className="ap-btn2 mt-5" onClick={() => go(() => skip(r), sfx.warp)}>{L(`Passer cette question (${r.skips})`, `Skip this question (${r.skips})`)}</button>}
              </div>
            </div>
          )}
          {r.phase === 'gear' && <><h2 className="mb-4 text-center text-4xl text-papier">{L('Sans faute. Choisis un équipement.', 'Not a single mistake. Pick your gear.')}</h2><Gears list={r.offer} onPick={(g) => go(() => take(r, g), sfx.build)} /></>}
          {r.phase === 'scene' && <div className="ap-sheet mx-auto max-w-3xl overflow-hidden p-6 sm:p-8"><Cliche id={say.photo} size={960} credit={false} className="-mx-6 -mt-6 mb-6 h-56 sm:-mx-8 sm:-mt-8 sm:h-72" /><p className="text-2xl leading-snug">{say.text}</p>{r.said ? <><p className="mt-5 rounded-3xl bg-tole-2 p-5 text-xl leading-snug" data-testid="said">{r.said}</p><button className="ap-btn mt-5" onClick={() => go(() => leave(r))} data-testid="go-on">{L('Reprendre la route', 'Carry on')}</button></> : <div className="mt-6 grid gap-3 sm:grid-cols-2">{say.ways.map((w, i) => <button key={w.label} className="flex flex-col items-start rounded border border-encre/30 px-5 py-4 text-left hover:border-soleil hover:bg-tole-2" onClick={() => go(() => choose(r, i as 0 | 1))} data-testid="way"><b className="text-xl">{w.label}</b></button>)}</div>}</div>}
          {r.phase === 'rest' && <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2"><Card id="rest" title={L('Réparer', 'Repair')} text={r.hp >= r.max ? L('Tous les systèmes marchent.', 'Every system is running.') : L('Rétablit un système.', 'Restores one system.')} disabled={r.hp >= r.max} onClick={() => go(() => rest(r, true), sfx.discover)}><Cpu className="h-20 w-20 text-canard" /></Card><Card id="rest" title={L('Recharger', 'Recharge')} text={L(`${r.gear.includes('aimant') ? 24 : 16} unités d’énergie.`, `${r.gear.includes('aimant') ? 24 : 16} units of energy.`)} onClick={() => go(() => rest(r, false), sfx.cash)}><Zap className="h-20 w-20 text-canard" /></Card></div>}
          {r.phase === 'shop' && <div className="mx-auto max-w-4xl"><h2 className="mb-4 text-center text-4xl text-papier">{L('Ravitaillement', 'Resupply')}</h2><div className="grid gap-4 sm:grid-cols-3"><Card id="repair" title={L('Réparer un système', 'Repair a system')} text={r.hp >= r.max ? L('Rien à réparer.', 'Nothing to repair.') : L('Rétablit un système.', 'Restores one system.')} disabled={r.hp >= r.max || r.cr < price(r, 18)} foot={<Cost n={price(r, 18)} />} onClick={() => go(() => repair(r), sfx.build)}><Cpu className="h-16 w-16 text-canard" /></Card>{r.offer.map((g) => <Card key={g} id="buy-gear" title={GEAR[g].name} text={GEAR[g].text} disabled={r.cr < price(r, 32)} foot={<Cost n={price(r, 32)} />} onClick={() => go(() => buyGear(r, g), sfx.cash)}><Tool g={g} className="h-16 w-16" /></Card>)}</div><p className="mt-5 text-center"><button className="ap-ghost" onClick={() => go(() => leave(r))} data-testid="go-on">{L('Reprendre la route', 'Carry on')}</button></p></div>}
          {r.phase === 'end' && <ResultCard won={r.won} title={r.won ? L(`${bossName(r)} : relevés transmis`, `${bossName(r)}: readings sent home`) : L('Sonde perdue', 'Probe lost')} points={r.points} name={meta.name} astre={r.boss} grid={`${L('Palier', 'Tier')} ${r.tier}  ${r.won ? '🛰️' : '📡'}  ${r.path.length}/${LAST + 1}`} onNext={() => { setTier(maxTier()); setRaw(null); }}>{r.won ? (r.tier < 10 && r.tier + 1 === maxTier() ? L(`Le palier ${r.tier + 1} est ouvert.`, `Tier ${r.tier + 1} is open.`) : L(`Il restait ${r.cr} unités d’énergie.`, `${r.cr} units of energy were left.`)) : L(`${r.path.length} ${r.path.length > 1 ? 'escales' : 'escale'}, et ${r.cr} unités d’énergie restantes.`, `${r.path.length} ${r.path.length === 1 ? 'stop' : 'stops'}, and ${r.cr} units of energy left.`)}</ResultCard>}
        </motion.div>
      </AnimatePresence>
    </Frame>
  );
}
const Cost = ({ n }: { n: number }) => <span className="flex items-center gap-1.5 rounded-full bg-soleil px-4 py-1 text-xl text-nuit"><Zap className="h-5 w-5" />{n}</span>;
const Gears = ({ list, onPick }: { list: Gear[]; onPick: (g: Gear) => void }) => <div className="grid gap-4 sm:grid-cols-3">{list.map((g) => <Card key={g} id="gear" title={GEAR[g].name} text={GEAR[g].text} onClick={() => onPick(g)}><Tool g={g} className="h-24 w-24" /></Card>)}</div>;
const TOOLS = { armure: Shield, lunette: Users, aimant: Sun, coeur: Cpu, canon: Telescope, serre: Wrench, radar: Radar, secours: LifeBuoy, troc: Recycle, moteur: Orbit };
export const Tool = ({ g, className }: { g: Gear; className?: string }) => { const I = TOOLS[g]; return <I className={`text-soleil ${className}`} strokeWidth={1.5} />; };
