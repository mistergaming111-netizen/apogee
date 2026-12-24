import { Check } from 'lucide-react';
import { Scene } from '../components/Affiche';
import { Astro } from '../components/Astro';
import { BossPanel, InfoPanel, Medal } from '../components/Bonus';
import { Extras } from '../components/Extras';
import { Rocket } from '../components/Fusee';
import { Countdown } from '../components/ui';
import { GROUPS, MODES, type Mode } from '../data/modes';
import { ASTRES, ZONES, zoneOf } from '../lib/astres';
import { sfx } from '../lib/audio';
import { has, ready } from '../lib/base';
import { maxTier, saved } from '../lib/expedition';
import { power, upgrades } from '../lib/fusee';
import { L } from '../lib/i18n';
import { DAILY, dailyDone, levels, rank, read, statOf, useStore } from '../lib/storage';
import { farthest, found, zoneDone, zoneOpen } from '../lib/voyage';

type Go = (to: string) => void;
/** Ce que l'affiche dit de ta progression. */
function status(m: Mode): string {
  switch (m.key) {
    case 'galaxie': return L(`${found()} ${found() > 1 ? 'astres' : 'astre'} sur ${ASTRES.length}`, `${found()} of ${ASTRES.length} objects`);
    case 'fusee': return upgrades() ? L('Amélioration prête', 'Upgrade ready') : L(`Puissance ${power()} sur 40`, `Power ${power()} of 40`);
    case 'base': return ready() ? L('Récolte prête', 'Harvest ready') : L(`${Object.keys(has()).length} bâtiments sur 8`, `${Object.keys(has()).length} of 8 buildings`);
    case 'expedition': return saved() ? L('Expédition en cours', 'Expedition under way') : L(`Palier ${maxTier()}`, `Tier ${maxTier()}`);
    case 'constellations': return `${Object.keys(read<Record<string, number>>('con', {})).length} / 88`;
    default: return '';
  }
}
export function Poster({ m, go, tall }: { m: Mode; go: Go; tall?: boolean }) {
  const done = m.daily && dailyDone(m.key);
  const s = status(m);
  const best = !m.daily && m.group !== 'aventure' ? statOf(m.key).played : 0;
  return (
    <button onClick={() => (sfx.click(), go(m.route))} className="ap-poster flex h-full w-full flex-col bg-papier p-2 pb-0 text-left text-encre sm:p-3 sm:pb-0" data-testid={`poster-${m.key}`}>
      <span className={`relative block overflow-hidden ${tall ? 'aspect-[4/5]' : 'aspect-square'}`}>
        <Scene k={m.key} className="absolute inset-0 h-full w-full" box={tall ? '0 -37 300 375' : undefined} />
        {done && <span className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-soleil text-nuit" title={L('Défi du jour fait', 'Daily challenge done')}><Check className="h-6 w-6" strokeWidth={3} /></span>}
        <Medal k={m.key} className="absolute bottom-2 left-2 h-12 w-9 sm:h-16 sm:w-12" />
      </span>
      <span className="flex flex-1 flex-col px-1 pb-3 pt-2.5">
        <b className={`font-black leading-[1.02] tracking-tight ${tall ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'}`}>{m.name}</b>
        <span className="mt-1 hidden text-base leading-snug text-encre-2 sm:block">{m.text}</span>
        {s && <span className="mt-auto pt-2 text-base font-bold leading-tight text-canard sm:text-lg">{s}</span>}
        {best > 0 && <span className="sr-only">{L(`${best} parties`, `${best} games`)}</span>}
      </span>
    </button>
  );
}
export function Home({ go }: { go: Go }) {
  useStore();
  const z = farthest();
  const l = levels();
  const goal = ZONES.map((_, i) => i).filter((i) => zoneOpen(i) && zoneDone(i) < zoneOf(i).length).pop() ?? z;
  const next = zoneOf(goal).find((a) => !l[a.id]) ?? zoneOf(goal)[0];
  const [c1, c2] = ZONES[goal].sky;
  const r = rank();
  const done = DAILY.filter((k) => dailyDone(k)).length;
  const fresh = !found();
  return (
    <>
      <section className="relative overflow-hidden" style={{ background: c1 }} data-testid="hero">
        <svg viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <circle cx="1080" cy="560" r="620" fill={c2} /><circle cx="1080" cy="560" r="460" fill="rgb(var(--rose))" opacity=".55" /><circle cx="1080" cy="560" r="320" fill="rgb(var(--soleil))" className="opacity-40 md:opacity-100" />
          {[[90, 120], [230, 60], [420, 160], [610, 70], [760, 210], [640, 610], [1330, 90], [1240, 200]].map(([x, y], i) => <path key={x} transform={`translate(${x} ${y}) scale(${i % 3 ? 0.55 : 1})`} d="M0-16Q1.500-1.500 16 0 1.500 1.500 0 16-1.500 1.500-16 0-1.500-1.500 0-16z" fill="#fff6e2" opacity=".85" />)}
          <path d="M0 700q360-90 720-36t720-30v130H0z" fill="rgb(var(--nuit))" />
        </svg>
        <div className="relative mx-auto grid min-h-[600px] max-w-6xl grid-cols-1 px-4 pb-24 pt-8 sm:min-h-[680px] md:grid-cols-[1.15fr_1fr]">
          <div className="relative z-10 flex flex-col justify-center text-papier">
            <h1 className="text-[clamp(4.8rem,15vw,11rem)] font-black leading-[.95] tracking-[-.045em]">{L('Apogée', 'Apogee')}</h1>
            <p className="mt-7 max-w-lg text-2xl font-semibold leading-snug sm:text-3xl">{fresh ? L(`${MODES.length} jeux pour apprivoiser l’Univers, et une fusée qui grandit à chaque victoire.`, `${MODES.length} games to tame the Universe, and a rocket that grows with every win.`) : L(`Prochaine escale : ${ZONES[goal].name.toLowerCase()}.`, `Next stop: ${ZONES[goal].name.toLowerCase()}.`)}</p>
            <div className="mt-7 flex flex-wrap gap-3"><button className="ap-btn !px-8 !py-4 !text-2xl" onClick={() => (sfx.launch(), go('voyage'))} data-testid="hero-go">{fresh ? L('Commencer le voyage', 'Start the voyage') : L('Reprendre le voyage', 'Carry on')}</button><button className="ap-ghost !text-xl" onClick={() => (sfx.click(), go('fusee'))}>{L('Voir ma fusée', 'See my rocket')}</button></div>
            {!fresh && <p className="mt-6 text-xl"><b>{r.name}</b>, {L(`${found()} ${found() > 1 ? 'astres découverts' : 'astre découvert'}, puissance ${power()}`, `${found()} ${found() === 1 ? 'object' : 'objects'} discovered, power ${power()}`)}</p>}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-30 md:relative md:w-auto md:opacity-100">
            <Astro id={next.id} art={next.art} className="absolute -right-6 top-2 w-[46%] md:right-0 md:top-4" />
            <div className="absolute bottom-[-7%] left-[-4%] h-[104%] w-[74%] rotate-[14deg]"><Rocket className="h-full w-full" fire /></div>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-20">
        <div className="relative z-10 -mt-14"><Extras go={go} /></div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.7fr_1fr]"><BossPanel go={go} /><InfoPanel /></div>
        {GROUPS.map((g) => {
          const list = MODES.filter((m) => m.group === g.id);
          const adv = g.id === 'aventure';
          return (
            <section key={g.id} className="mt-14">
              <div className="mb-4 text-papier"><h2 className="text-4xl sm:text-6xl">{g.name}</h2><p className="mt-1 text-xl">{g.text}</p></div>
              <ul className={`grid gap-3 sm:gap-5 ${adv ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>{list.map((m) => <li key={m.key}><Poster m={m} go={go} tall={adv} /></li>)}</ul>
            </section>
          );
        })}
        <div className="ap-night mt-14 flex flex-wrap items-center justify-between gap-5 p-7">
          <div><h2 className="text-3xl">{L(`Défis du jour : ${done} sur ${DAILY.length}`, `Daily challenges: ${done} of ${DAILY.length}`)}</h2><p className="mt-1 text-xl">{L('Les prochains arrivent dans', 'The next ones arrive in')} <Countdown />.</p></div>
          <button className="ap-ghost" onClick={() => (sfx.click(), go('archives'))}>{L('Rejouer un jour passé', 'Replay a past day')}</button>
        </div>
      </div>
    </>
  );
}
