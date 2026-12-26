import { Check, Orbit } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Scene } from '../components/Affiche';
import { Cliche } from '../components/Cliche';
import { Direct } from '../components/Direct';
import { BossPanel, InfoPanel, Medal } from '../components/Bonus';
import { Extras } from '../components/Extras';
import { Countdown } from '../components/ui';
import { GROUPS, MODES, type Mode } from '../data/modes';
import { ASTRE, ASTRES, ZONES, zoneOf } from '../lib/astres';
import { sfx } from '../lib/audio';
import { debout, MONDES, ready } from '../lib/base';
import { maxTier, saved } from '../lib/expedition';
import { power } from '../lib/fusee';
import { closes, verdict } from '../lib/enquete';
import { commence } from '../lib/guide';
import { L } from '../lib/i18n';
import { done as flights, MISSIONS, nextMission } from '../lib/missions';
import { pick } from '../lib/random';
import { DAILY, dailyDone, rank, read, statOf, useStore } from '../lib/storage';
import { farthest, found, zoneDone, zoneOpen } from '../lib/voyage';

type Go = (to: string) => void;
/** Photos d'accueil, une par jour, avec le point à garder dans le cadre. */
const HEROES: [string, string][] = [['carene', '50% 50%'], ['leverterre', '60% 40%'], ['piliers', '60% 40%'], ['jupiter', '70% 50%'], ['webbdeep', '50% 50%'], ['cheval', '60% 45%'], ['tourbillon', '65% 50%'], ['orion', '60% 50%'], ['antennes', '60% 50%'], ['aurore', '60% 40%'], ['andromede', '60% 50%'], ['helice', '70% 50%'], ['sombrero', '60% 50%'], ['papillon', '65% 50%']];
const dayOfYear = () => Math.floor(Date.now() / 86_400_000);
/** Ce que l'affiche dit de ta progression. */
function status(m: Mode): string {
  switch (m.key) {
    case 'galaxie': return L(`${found()} ${found() > 1 ? 'astres' : 'astre'} sur ${ASTRES.length}`, `${found()} of ${ASTRES.length} objects`);
    case 'fusee': return L(`${flights()} ${flights() > 1 ? 'missions' : 'mission'} sur ${MISSIONS.length}`, `${flights()} of ${MISSIONS.length} missions`);
    case 'base': return ready() ? L('Récolte prête', 'Harvest ready') : L(`${debout()} bâtiments sur ${MONDES.length * 8}`, `${debout()} of ${MONDES.length * 8} buildings`);
    case 'expedition': return saved() ? L('Expédition en cours', 'Expedition under way') : L(`Palier ${maxTier()}`, `Tier ${maxTier()}`);
    case 'enquete': return verdict() ? L('Enquête conclue', 'Investigation concluded') : L(`${closes()} ${closes() > 1 ? 'pistes' : 'piste'} sur 6`, `${closes()} of 6 leads`);
    case 'constellations': return `${Object.keys(read<Record<string, number>>('con', {})).length} / 88`;
    default: return '';
  }
}
export function Poster({ m, go, tall }: { m: Mode; go: Go; tall?: boolean }) {
  const done = m.daily && dailyDone(m.key);
  const s = status(m);
  const best = !m.daily && m.group !== 'aventure' ? statOf(m.key).played : 0;
  return (
    <button onClick={() => (sfx.click(), go(m.route))} className="ap-poster flex h-full w-full flex-col overflow-hidden ap-carte text-left" data-testid={`poster-${m.key}`}>
      <span className={`relative block overflow-hidden ${tall ? 'aspect-[4/5]' : 'aspect-[4/3]'}`}>
        <Scene k={m.key} className="absolute inset-0 h-full w-full" size={500} />
        {done && <span className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-soleil text-nuit" title={L('Défi du jour fait', 'Daily challenge done')}><Check className="h-6 w-6" strokeWidth={3} /></span>}
        <Medal k={m.key} className="absolute bottom-2 left-2 h-12 w-9 sm:h-16 sm:w-12" />
      </span>
      <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4">
        <b className={`font-bold leading-[1.02] tracking-tight ${tall ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'}`}>{m.name}</b>
        <span className="mt-1 hidden text-base leading-snug text-encre-2 sm:block">{m.text}</span>
        {s && <span className="mt-auto pt-2 text-base font-bold leading-tight text-canard sm:text-lg">{s}</span>}
        {best > 0 && <span className="sr-only">{L(`${best} parties`, `${best} games`)}</span>}
      </span>
    </button>
  );
}
/** Les jeux les plus joués, à portée de main. */
function Favourites({ go }: { go: Go }) {
  const n = (m: Mode) => statOf(m.key).played;
  const list = MODES.filter(n).sort((a, b) => n(b) - n(a)).slice(0, 4);
  if (list.length < 2) return null;
  const todo = MODES.filter((m) => m.daily && !dailyDone(m.key));
  return (
    <section className="mt-14" data-testid="favs">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><h2 className="text-3xl text-papier sm:text-4xl">{L('Tes favoris', 'Your favourites')}</h2><button className="ap-ghost" onClick={() => (sfx.click(), go(pick(todo.length ? todo : MODES).route))} data-testid="random">{L('Au hasard', 'Surprise me')}</button></div>
      <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 lg:grid-cols-4">
        {list.map((m) => (
          <button key={m.key} onClick={() => (sfx.click(), go(m.route))} className="ap-poster ap-carte flex items-center gap-3 p-2 text-left">
            <span className="relative h-16 w-16 shrink-0 overflow-hidden"><Scene k={m.key} className="absolute inset-0 h-full w-full" /></span>
            <span className="min-w-0"><b className="block text-lg font-bold leading-tight">{m.name}</b><span className="text-encre-2">{m.daily && !dailyDone(m.key) ? L('Défi à faire', 'Challenge ready') : L(`${n(m)} ${n(m) > 1 ? 'parties' : 'partie'}`, `${n(m)} ${n(m) > 1 ? 'games' : 'game'}`)}</span></span>
          </button>
        ))}
      </div>
    </section>
  );
}
const Circuits = lazy(() => import('../univers/Circuits'));
const Vue = lazy(() => import('../univers/Sol').then((m) => ({ default: m.Vue })));
const CIELS: [string, string][] = [['encelade', L('Saturne y est 50 fois plus large que notre Lune.', 'Saturn is 50 times as wide as our Moon.')], ['cancri', L('Un soleil 60 fois plus large que le nôtre, au-dessus d’une roche qui fond.', 'A sun 60 times as wide as ours, over melting rock.')], ['io', L('Jupiter au-dessus d’un désert de soufre.', 'Jupiter over a desert of sulphur.')], ['trappist', L('Sept mondes autour d’un petit soleil orangé.', 'Seven worlds around a small orange sun.')], ['phobos', L('Mars remplit la moitié du ciel.', 'Mars fills half the sky.')], ['miranda', L('Uranus derrière les falaises les plus hautes du Système solaire.', 'Uranus behind the tallest cliffs in the Solar System.')], ['pluton', L('Charon, et un Soleil réduit à un point.', 'Charon, and a Sun shrunk to a point.')], ['triton', L('Neptune, à quatre milliards de kilomètres d’ici.', 'Neptune, four billion kilometres from here.')], ['lune', L('La Terre, quatre fois plus large que la pleine Lune.', 'Earth, four times as wide as the full Moon.')]];
/** Le ciel d'un autre monde, un par jour. Il se dessine quand on arrive dessus en faisant défiler la page. */
function Ciel({ go }: { go: Go }) {
  const [id, say] = CIELS[dayOfYear() % CIELS.length];
  const box = useRef<HTMLElement>(null); const cap = useRef<HTMLDivElement>(null); const [on, setOn] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { rootMargin: '120px' }); io.observe(box.current!); return () => io.disconnect(); }, []);
  return (
    <section ref={box} className="relative mt-14 h-[440px] overflow-hidden rounded-xl border border-papier/[.08] bg-black" data-testid="ciel-du-jour" data-id={id}>
      {on && <Suspense fallback={null}><Vue id={id} day={9855} mute cap={cap} /></Suspense>}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
      <div ref={cap} className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5 sm:p-7">
        <div className="max-w-xl"><h2 className="text-3xl sm:text-4xl">{L(`Le ciel vu depuis ${ASTRE[id].name === 'Lune' ? 'la Lune' : ASTRE[id].name}`, `The sky from ${ASTRE[id].name === 'Moon' ? 'the Moon' : ASTRE[id].name}`)}</h2><p className="mt-1 text-xl leading-snug">{say}</p></div>
        <div className="flex flex-wrap gap-3"><button className="ap-btn" onClick={() => (sfx.warp(), go(`univers?vers=${id}&sol`))} data-testid="ciel-go">{L('S’y poser', 'Land there')}</button><button className="ap-ghost" onClick={() => (sfx.click(), go('quel-ciel'))}>{L('Jouer à Quel ciel ?', 'Play Which sky?')}</button></div>
      </div>
    </section>
  );
}
export function Home({ go }: { go: Go }) {
  useStore();
  const z = farthest();
  const goal = ZONES.map((_, i) => i).filter((i) => zoneOpen(i) && zoneDone(i) < zoneOf(i).length).pop() ?? z;
  const r = rank();
  const today = DAILY.filter((k) => dailyDone(k)).length;
  const fresh = !found() && !flights();
  const x = nextMission();
  // Une grande photo par jour, parmi celles qui ont marqué l'astronomie.
  const [shot, at] = HEROES[dayOfYear() % HEROES.length];
  return (
    <>
      <section className="relative -mt-[65px] overflow-hidden" data-testid="hero">
        <Cliche id={shot} size={1920} eager className="absolute inset-0 h-full w-full [mask-image:linear-gradient(#000_62%,transparent)] [&>img]:![object-position:var(--at)]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/60 via-black/15 to-transparent [mask-image:linear-gradient(#000_62%,transparent)]" /><div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/60 to-transparent" />
        <div className="pointer-events-none relative mx-auto flex min-h-[600px] max-w-6xl flex-col justify-end px-4 pb-24 pt-16 sm:min-h-[min(82vh,800px)]" style={{ '--at': at } as React.CSSProperties}>
          <h1 className="ap-titre pb-[.12em] text-[clamp(3.4rem,9.5vw,7.2rem)] leading-none">{L('Apogée', 'Apogee')}</h1>
          <p className="mt-3 max-w-md text-xl leading-relaxed text-papier/90">{fresh ? L('Explore l’Univers tel qu’il est : vraies planètes, vraies étoiles, vrais trous noirs. Et lance les missions qui y vont.', 'Explore the Universe as it is: real planets, real stars, real black holes. And launch the missions that go there.') : L(`Prochaine mission : ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)}. Prochaine région : ${ZONES[goal].name.toLowerCase()}.`, `Next mission: ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)}. Next region: ${ZONES[goal].name.toLowerCase()}.`)}</p>
          <div className="pointer-events-auto mt-7 flex flex-wrap gap-3"><button className="ap-btn !px-6 !py-3" onClick={() => (sfx.launch(), fresh ? commence() : go('fusee'))} data-testid="hero-go">{fresh ? L('Commencer : cinq minutes guidées', 'Start: five guided minutes') : L('Aller au pas de tir', 'Go to the launch pad')}</button><button className="ap-ghost !px-5 !py-3 !text-lg backdrop-blur-md" onClick={() => (sfx.warp(), go('univers'))} data-testid="hero-univers"><Orbit className="h-5 w-5" strokeWidth={1.75} aria-hidden />{L('Explorer l’Univers en 3D', 'Explore the Universe in 3D')}</button></div>
          {!fresh && <p className="mt-6 text-lg"><b>{r.name}</b>, {L(`${found()} ${found() > 1 ? 'astres étudiés' : 'astre étudié'}, ${flights()} ${flights() > 1 ? 'missions réussies' : 'mission réussie'}, puissance ${power()}`, `${found()} ${found() === 1 ? 'object' : 'objects'} studied, ${flights()} ${flights() === 1 ? 'mission' : 'missions'} flown, power ${power()}`)}</p>}
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 pb-24">
        <div className="relative z-10 -mt-10"><Direct /></div>
        <div className="mt-4"><Extras go={go} /></div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.7fr_1fr]"><BossPanel go={go} /><InfoPanel /></div>
        <Ciel go={go} />
        <Suspense fallback={<div className="mt-14 h-[560px]" />}><Circuits go={go} /></Suspense>
        <Favourites go={go} />
        {GROUPS.map((g) => {
          const list = MODES.filter((m) => m.group === g.id);
          const adv = g.id === 'aventure';
          return (
            <section key={g.id} className="mt-14">
              <div className="mb-4 text-papier"><h2 className="text-3xl sm:text-4xl">{g.name}</h2><p className="mt-1 text-xl">{g.text}</p></div>
              <ul className={`grid gap-3 sm:gap-5 ${list.length === 6 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>{list.map((m) => <li key={m.key}><Poster m={m} go={go} tall={adv} /></li>)}</ul>
            </section>
          );
        })}
        <div className="ap-night mt-14 flex flex-wrap items-center justify-between gap-5 p-7">
          <div><h2 className="text-3xl">{L(`Défis du jour : ${today} sur ${DAILY.length}`, `Daily challenges: ${today} of ${DAILY.length}`)}</h2><p className="mt-1 text-xl">{L('Les prochains arrivent dans', 'The next ones arrive in')} <Countdown />.</p></div>
          <button className="ap-ghost" onClick={() => (sfx.click(), go('archives'))}>{L('Rejouer un jour passé', 'Replay a past day')}</button>
        </div>
      </div>
    </>
  );
}
