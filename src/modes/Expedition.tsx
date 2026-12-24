import { AnimatePresence, motion } from 'framer-motion';
import { Gem, Heart, Lock, Shield } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Astro } from '../components/Astro';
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
        <p className="mt-1 text-xl text-encre-2">{L('Plus il est haut, plus le monstre est coriace et le butin généreux.', 'The higher it is, the tougher the monster and the bigger the haul.')}</p>
        <div className="mt-5 grid grid-cols-5 gap-2 sm:grid-cols-10">{Array.from({ length: 10 }, (_, i) => i + 1).map((t) => <button key={t} disabled={t > top} aria-pressed={t === tier} aria-label={L(`Palier ${t}`, `Tier ${t}`)} onClick={() => (sfx.click(), setTier(t))} className={`flex aspect-square items-center justify-center rounded-[6px_20px_6px_6px] text-3xl font-black ${t === tier ? 'bg-soleil text-nuit' : t > top ? 'bg-encre-3/50 text-encre-2' : 'bg-papier-2 hover:bg-soleil/60'}`}>{t > top ? <Lock className="h-6 w-6" /> : t}</button>)}</div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><p className="text-xl">{L(`Butin multiplié par ${num(multi(tier), 2)}, monstre à ${4 + Math.floor(tier / 2)} vies${tier >= 7 ? ', départ avec deux cœurs' : ''}.`, `Haul multiplied by ${num(multi(tier), 2)}, a monster with ${4 + Math.floor(tier / 2)} lives${tier >= 7 ? ', starting with two hearts' : ''}.`)}</p><button className="ap-btn !px-8 !text-2xl" onClick={start} data-testid="exp-start">{L('Partir', 'Set off')}</button></div>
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
            <span className="flex items-center gap-1" data-testid="hp" data-hp={r.hp} aria-label={L(`${r.hp} cœurs`, `${r.hp} hearts`)}>{Array.from({ length: r.max }, (_, i) => <Heart key={`${i}${i < r.hp}`} className={`h-7 w-7 ${i < r.hp ? 'ap-pop fill-rose text-rose' : 'text-papier/35'}`} />)}{r.plate > 0 && <span className="ml-1 flex items-center gap-1"><Shield className="h-6 w-6 fill-canard text-papier" />{r.plate}</span>}</span>
            <span className="flex items-center gap-1.5"><Gem className="h-6 w-6 text-soleil" /><b className="tabular-nums">{r.cr}</b></span>
            <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">{r.gear.map((g) => <span key={g} title={GEAR[g].text} className="rounded-full bg-papier/15 px-3 py-0.5 text-base font-semibold">{GEAR[g].name}{g === 'moteur' ? ` (${r.skips})` : ''}</span>)}</span>
          </div>
          <ol className="mt-3 flex items-center" aria-label={L(`Étape ${Math.min(r.step + 1, LAST + 1)} sur ${LAST + 1}`, `Step ${Math.min(r.step + 1, LAST + 1)} of ${LAST + 1}`)}>
            {Array.from({ length: LAST + 1 }, (_, i) => { const was = r.path[i]; const here = i === r.step; return <li key={i} className={`flex items-center ${i ? 'flex-1' : ''}`}>{i > 0 && <span className={`h-1 flex-1 ${i <= r.step ? 'bg-soleil' : 'bg-papier/25'}`} />}<span className={`flex shrink-0 items-center justify-center rounded-full ${i === LAST ? 'h-11 w-11 sm:h-14 sm:w-14' : 'h-7 w-7 sm:h-10 sm:w-10'} ${here ? 'ap-beat bg-soleil' : was ? 'bg-canard' : 'bg-nuit-2'}`}>{i === LAST ? <Pic id={r.boss} className="h-[90%] w-[90%]" /> : was ? <Pic id={STOPS[was].astre} className="h-[84%] w-[84%]" /> : null}</span></li>; })}
          </ol>
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={`${r.phase}${r.step}${r.asked.length}${r.i}${r.said ? 1 : 0}`} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40, pointerEvents: 'none' }} transition={{ duration: 0.18 }}>
          {r.phase === 'map' && <><h2 className="mb-4 text-center text-4xl text-papier">{r.step >= LAST ? L('Tu y es.', 'This is it.') : L('Par où passer ?', 'Which way?')}</h2><div className={`mx-auto grid gap-4 ${r.routes.length === 1 ? 'max-w-sm' : r.routes.length === 2 ? 'max-w-3xl sm:grid-cols-2' : 'sm:grid-cols-3'}`}>{r.routes.map((x) => <Card key={x} id="route" title={x === 'boss' ? bossName(r) : STOPS[x].name} text={STOPS[x].text} onClick={() => go(() => enter(r, x), x === 'boss' ? sfx.warp : sfx.click)}><span className="w-36 rounded-full bg-nuit p-3"><Pic id={x === 'boss' ? r.boss : STOPS[x].astre} className="w-full" /></span></Card>)}</div></>}
          {r.phase === 'quiz' && (
            <div className={boss ? 'grid gap-5 lg:grid-cols-[300px_1fr]' : ''}>
              {boss && <div className="ap-night flex items-center gap-4 p-4 lg:flex-col lg:p-6"><motion.span key={r.bossHp} animate={{ x: [0, -14, 12, -6, 0] }} transition={{ duration: 0.4 }} className="block w-28 shrink-0 lg:w-full"><Pic id={r.boss} className="w-full" /></motion.span><div className="flex-1 lg:w-full lg:text-center"><b className="text-3xl leading-tight">{bossName(r)}</b><span className="mt-2 flex gap-1" data-testid="boss-hp" data-n={r.bossHp}>{Array.from({ length: r.bossMax }, (_, i) => <span key={i} className={`h-4 flex-1 rounded-full ${i < r.bossHp ? 'bg-rose' : 'bg-papier/20'}`} />)}</span></div></div>}
              <div className="ap-sheet p-5 sm:p-7">
                <Choice key={r.asked.length + r.i * 100} q={r.qs[r.i]} step={r.qs.length > 1 ? `${r.i + 1} / ${r.qs.length}` : undefined} onPick={() => setPicked(true)} onDone={(ok) => { if (boss && ok) sfx.boom(); set(answer(r, ok)); }} />
                {r.skips > 0 && !picked && <button className="ap-btn2 mt-5" onClick={() => go(() => skip(r), sfx.warp)}>{L(`Passer cette question (${r.skips})`, `Skip this question (${r.skips})`)}</button>}
              </div>
            </div>
          )}
          {r.phase === 'gear' && <><h2 className="mb-4 text-center text-4xl text-papier">{L('Sans faute. Choisis un équipement.', 'Not a single mistake. Pick your gear.')}</h2><Gears list={r.offer} onPick={(g) => go(() => take(r, g), sfx.build)} /></>}
          {r.phase === 'scene' && <div className="ap-sheet mx-auto max-w-3xl p-6 sm:p-8"><p className="text-2xl font-semibold leading-snug">{say.text}</p>{r.said ? <><p className="mt-5 rounded-3xl bg-papier-2 p-5 text-xl leading-snug" data-testid="said">{r.said}</p><button className="ap-btn mt-5" onClick={() => go(() => leave(r))} data-testid="go-on">{L('Reprendre la route', 'Carry on')}</button></> : <div className="mt-6 grid gap-3 sm:grid-cols-2">{say.ways.map((w, i) => <button key={w.label} className="flex flex-col items-start rounded-[26px_26px_26px_6px] border-[3px] border-encre px-5 py-3 text-left hover:bg-soleil" onClick={() => go(() => choose(r, i as 0 | 1))} data-testid="way"><b className="text-xl">{w.label}</b><span className="text-encre-2">{w.odds === 1 ? L('Sans risque', 'No risk') : L(`${Math.round(w.odds * 100)} % de chances que ça marche`, `${Math.round(w.odds * 100)}% chance it works`)}</span></button>)}</div>}</div>}
          {r.phase === 'rest' && <div className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2"><Card id="rest" title={L('Se reposer', 'Rest')} text={r.hp >= r.max ? L('Tes cœurs sont déjà pleins.', 'Your hearts are already full.') : L('Récupère un cœur.', 'Recover a heart.')} disabled={r.hp >= r.max} onClick={() => go(() => rest(r, true), sfx.discover)}><Heart className="h-20 w-20 fill-rose text-rose" /></Card><Card id="rest" title={L('Fouiller le sol', 'Dig around')} text={L(`Trouve ${r.gear.includes('aimant') ? 24 : 16} cristaux.`, `Find ${r.gear.includes('aimant') ? 24 : 16} crystals.`)} onClick={() => go(() => rest(r, false), sfx.cash)}><Gem className="h-20 w-20 text-canard" /></Card></div>}
          {r.phase === 'shop' && <div className="mx-auto max-w-4xl"><h2 className="mb-4 text-center text-4xl text-papier">{L('Le comptoir est ouvert', 'The trading post is open')}</h2><div className="grid gap-4 sm:grid-cols-3"><Card id="repair" title={L('Réparer la coque', 'Patch the hull')} text={r.hp >= r.max ? L('Rien à réparer.', 'Nothing to patch.') : L('Récupère un cœur.', 'Recover a heart.')} disabled={r.hp >= r.max || r.cr < price(r, 18)} foot={<Cost n={price(r, 18)} />} onClick={() => go(() => repair(r), sfx.build)}><Heart className="h-16 w-16 fill-rose text-rose" /></Card>{r.offer.map((g) => <Card key={g} id="buy-gear" title={GEAR[g].name} text={GEAR[g].text} disabled={r.cr < price(r, 32)} foot={<Cost n={price(r, 32)} />} onClick={() => go(() => buyGear(r, g), sfx.cash)}><Tool g={g} className="h-16 w-16" /></Card>)}</div><p className="mt-5 text-center"><button className="ap-ghost" onClick={() => go(() => leave(r))} data-testid="go-on">{L('Reprendre la route', 'Carry on')}</button></p></div>}
          {r.phase === 'end' && <ResultCard won={r.won} title={r.won ? L(`Victoire contre ${bossName(r)}`, `${bossName(r)} is beaten`) : L('L’expédition s’arrête là', 'The expedition ends here')} points={r.points} name={meta.name} astre={r.boss} grid={`${L('Palier', 'Tier')} ${r.tier}  ${r.won ? '🏆' : '💥'}  ${r.path.length}/${LAST + 1}`} onNext={() => { setTier(maxTier()); setRaw(null); }}>{r.won ? (r.tier < 10 && r.tier + 1 === maxTier() ? L(`Le palier ${r.tier + 1} est ouvert.`, `Tier ${r.tier + 1} is open.`) : L(`${r.cr} cristaux rapportés.`, `${r.cr} crystals brought home.`)) : L(`${r.path.length} ${r.path.length > 1 ? 'escales' : 'escale'}, et ${r.cr} cristaux sauvés du naufrage.`, `${r.path.length} ${r.path.length === 1 ? 'stop' : 'stops'}, and ${r.cr} crystals saved from the wreck.`)}</ResultCard>}
        </motion.div>
      </AnimatePresence>
    </Frame>
  );
}
const Cost = ({ n }: { n: number }) => <span className="flex items-center gap-1.5 rounded-full bg-soleil px-4 py-1 text-xl text-nuit"><Gem className="h-5 w-5" />{n}</span>;
const Gears = ({ list, onPick }: { list: Gear[]; onPick: (g: Gear) => void }) => <div className="grid gap-4 sm:grid-cols-3">{list.map((g) => <Card key={g} id="gear" title={GEAR[g].name} text={GEAR[g].text} onClick={() => onPick(g)}><Tool g={g} className="h-24 w-24" /></Card>)}</div>;
const TOOLS: Record<Gear, ReactNode> = {
  armure: <path d="M50 8 86 20v28q0 28-36 44Q14 76 14 48V20z" fill="#0f6e73" stroke="#2b1237" strokeWidth="6" />,
  lunette: <g transform="rotate(-28 50 50)"><path d="M8 38h36v24H8zM44 34h26v32H44zM70 28h22v44H70z" fill="#f5b731" stroke="#2b1237" strokeWidth="5" /></g>,
  aimant: <><path d="M18 14v38a32 32 0 0 0 64 0V14H62v38a12 12 0 0 1-24 0V14z" fill="#d8432f" stroke="#2b1237" strokeWidth="5" /><path d="M18 14h20v14H18zM62 14h20v14H62z" fill="#fff6e2" stroke="#2b1237" strokeWidth="5" /></>,
  coeur: <path d="M50 88Q8 58 8 34 8 12 28 12q14 0 22 14 8-14 22-14 20 0 20 22 0 24-42 54z" fill="#d9466f" stroke="#2b1237" strokeWidth="5" />,
  canon: <><path d="M10 44h58l20-10v32L68 56H10z" fill="#8fd6e0" stroke="#2b1237" strokeWidth="5" /><path d="M24 56h20v30H24z" fill="#46204f" stroke="#2b1237" strokeWidth="5" /></>,
  serre: <><path d="M10 82V50a40 40 0 0 1 80 0v32z" fill="#bfe8e4" stroke="#2b1237" strokeWidth="5" /><path d="M50 82V44M50 62q-20 0-20-18 20 0 20 18zM50 54q20 0 20-18-20 0-20 18z" fill="#1c7c54" stroke="#1c7c54" strokeWidth="4" /></>,
  radar: <><path d="M12 30a46 46 0 0 0 58 58z" fill="#fff6e2" stroke="#2b1237" strokeWidth="5" /><path d="m41 59 26-26" stroke="#2b1237" strokeWidth="5" /><circle cx="70" cy="30" r="9" fill="#d8432f" /></>,
  secours: <><path d="M50 8q30 18 30 54H20Q20 26 50 8z" fill="#fff6e2" stroke="#2b1237" strokeWidth="5" /><circle cx="50" cy="40" r="10" fill="#1f5fa8" /><path d="M14 62h72l-10 22H24z" fill="#d8432f" stroke="#2b1237" strokeWidth="5" /></>,
  troc: <><path d="M8 24h84v54H8z" fill="#f5b731" stroke="#2b1237" strokeWidth="5" /><path d="M8 38h84" stroke="#2b1237" strokeWidth="9" /><path d="M18 60h30M62 60h18" stroke="#2b1237" strokeWidth="6" /></>,
  moteur: <><path d="M30 10h40v26l12 30H18l12-30z" fill="#46204f" stroke="#2b1237" strokeWidth="5" /><path d="M28 68h44q-4 24-22 28-18-4-22-28z" fill="#f08a2e" /><path d="M40 68h20q-2 14-10 18-8-4-10-18z" fill="#ffe08a" /></>,
};
export const Tool = ({ g, className }: { g: Gear; className?: string }) => <svg viewBox="0 0 100 100" className={className} strokeLinejoin="round" fill="none" aria-hidden>{TOOLS[g]}</svg>;
