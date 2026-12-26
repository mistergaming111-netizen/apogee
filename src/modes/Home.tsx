import { Check } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Scene } from '../components/Affiche';
import { Direct, Echelle } from '../components/Direct';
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
/** Une grande aventure : l'image parle, le texte suit dessous, sans cadre. */
function Poster({ m, go, className = '' }: { m: Mode; go: Go; className?: string }) {
  const s = status(m);
  return (
    <button onClick={() => (sfx.click(), go(m.route))} className={`ap-poster group flex w-full flex-col text-left ${className}`} data-testid={`poster-${m.key}`}>
      <span className="relative block min-h-[190px] w-full flex-1 overflow-hidden"><Scene k={m.key} className="absolute inset-0 h-full w-full" size={960} /></span>
      <span className="mt-3 flex w-full flex-wrap items-baseline justify-between gap-x-4"><b className="text-2xl font-semibold leading-tight [font-stretch:88%] group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{m.name}</b>{s && <span className="text-base text-encre-2">{s}</span>}</span>
      <span className="mt-1 block max-w-md text-base leading-snug text-encre-2">{m.text}</span>
    </button>
  );
}
/** Tous les jeux, rangés comme un index. L'image du jeu survolé s'affiche à côté. */
function Index({ go }: { go: Go }) {
  const today = DAILY.filter((k) => dailyDone(k)).length;
  const [vu, setVu] = useState<Mode>(() => MODES.filter((m) => m.group !== 'aventure')[dayOfYear() % 30]);
  return (
    <section className="mt-28" data-testid="index">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><h2 className="text-4xl sm:text-5xl">{L('Tous les jeux', 'All the games')}</h2><p className="max-w-md text-base leading-snug text-encre-2">{L(`Défis du jour : ${today} sur ${DAILY.length} faits. Les prochains arrivent dans`, `Daily challenges: ${today} of ${DAILY.length} done. The next ones arrive in`)} <Countdown />. <button className="text-encre underline decoration-1 underline-offset-4 hover:text-soleil" onClick={() => (sfx.click(), go('archives'))}>{L('Rejouer un jour passé', 'Replay a past day')}</button></p></div>
      <div className="mt-8 grid gap-x-12 lg:grid-cols-[340px_1fr]">
        <div className="hidden lg:block"><div className="sticky top-24"><Scene key={vu.key} k={vu.key} className="ap-fade aspect-[4/5] w-full" size={960} /><p className="mt-3 text-xl font-semibold leading-tight [font-stretch:88%]">{vu.name}</p><p className="mt-1 text-base leading-snug text-encre-2">{vu.text}</p></div></div>
        <div>{GROUPS.filter((g) => g.id !== 'aventure').map((g) => (
          <div key={g.id} className="border-t border-papier/15 pb-9 pt-4 first:border-t-0 first:pt-0">
            <h3 className="text-2xl">{g.name}</h3><p className="text-base text-encre-2">{g.text}</p>
            <ul className="mt-3 grid gap-x-10 sm:grid-cols-2">{MODES.filter((m) => m.group === g.id).map((m) => { const done = m.daily && dailyDone(m.key); return (
              <li key={m.key}><button onClick={() => (sfx.click(), go(m.route))} onMouseEnter={() => setVu(m)} onFocus={() => setVu(m)} className="group flex w-full items-center gap-3 py-2 text-left" data-testid={`poster-${m.key}`}>
                <Scene k={m.key} className="h-14 w-14 shrink-0 lg:hidden" />
                <span className="min-w-0 flex-1"><b className="text-lg font-semibold leading-tight group-hover:text-soleil">{m.name}</b><span className="line-clamp-2 block text-[15px] leading-snug text-encre-2 lg:line-clamp-1">{m.text}</span></span>
                <Medal k={m.key} className="h-9 w-7 shrink-0" />{done && <Check className="h-5 w-5 shrink-0 text-soleil" strokeWidth={2.5} aria-label={L('Défi du jour fait', 'Daily challenge done')} />}
              </button></li>); })}</ul>
          </div>))}</div>
      </div>
    </section>
  );
}
/** Les jeux les plus joués, à portée de main. */
function Favourites({ go }: { go: Go }) {
  const n = (m: Mode) => statOf(m.key).played;
  const list = MODES.filter(n).sort((a, b) => n(b) - n(a)).slice(0, 4);
  if (list.length < 2) return null;
  const todo = MODES.filter((m) => m.daily && !dailyDone(m.key));
  return (
    <section className="mt-28" data-testid="favs">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><h2 className="text-3xl text-papier sm:text-4xl">{L('Tes favoris', 'Your favourites')}</h2><button className="ap-ghost" onClick={() => (sfx.click(), go(pick(todo.length ? todo : MODES).route))} data-testid="random">{L('Au hasard', 'Surprise me')}</button></div>
      <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 lg:grid-cols-4">
        {list.map((m) => (
          <button key={m.key} onClick={() => (sfx.click(), go(m.route))} className="ap-poster flex items-center gap-3 text-left">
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
    <section ref={box} className="relative mt-20 h-[min(76vh,720px)] min-h-[440px] overflow-hidden bg-black" data-testid="ciel-du-jour" data-id={id}>
      {on && <Suspense fallback={null}><Vue id={id} day={9855} mute cap={cap} /></Suspense>}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/80 to-transparent" />
      <div ref={cap} className="absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-5 px-4 pb-8 [text-shadow:0_1px_6px_rgb(0_0_0/.8)]">
        <div className="max-w-xl"><h2 className="text-4xl sm:text-5xl">{L(`Le ciel vu depuis ${ASTRE[id].name === 'Lune' ? 'la Lune' : ASTRE[id].name}`, `The sky from ${ASTRE[id].name === 'Moon' ? 'the Moon' : ASTRE[id].name}`)}</h2><p className="mt-1 text-xl leading-snug">{say}</p></div>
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
  const fresh = !found() && !flights();
  const x = nextMission();
  const adv = MODES.filter((m) => m.group === 'aventure');
  const PLACE = ['lg:col-span-7 lg:row-span-2 lg:min-h-[620px]', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-4', 'lg:col-span-4', 'lg:col-span-4'];
  return (
    <>
      <Echelle>{(apogee) => (
        <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[auto_1fr]">
          <h1 className="text-[clamp(4.6rem,15vw,11.5rem)] font-semibold leading-[.8] tracking-[-.045em] [font-stretch:80%]">{L('Apogée', 'Apogee')}</h1>
          <div className="max-w-md lg:justify-self-end">
            <p className="text-xl leading-snug">{fresh ? L('Un Univers en 3D à parcourir, des missions à lancer et une quarantaine de jeux, avec de vraies distances et de vraies photos.', 'A 3D Universe to travel, missions to launch and some forty games, with real distances and real photos.') : L(`${r.name}. Prochaine mission : ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)}. Prochaine région : ${ZONES[goal].name.toLowerCase()}.`, `${r.name}. Next mission: ${x.name.charAt(0).toLowerCase()}${x.name.slice(1)}. Next region: ${ZONES[goal].name.toLowerCase()}.`)}</p>
            {fresh ? <p className="mt-2 text-base leading-snug text-encre-2">{L(`L’apogée est le point le plus lointain d’une orbite autour de la Terre.${apogee && ` La Lune y passe le ${apogee}.`}`, `Apogee is the farthest point of an orbit around Earth.${apogee && ` The Moon reaches it on ${apogee}.`}`)}</p> : <p className="mt-2 text-base text-encre-2">{L(`${found()} ${found() > 1 ? 'astres étudiés' : 'astre étudié'}, ${flights()} ${flights() > 1 ? 'missions réussies' : 'mission réussie'}, puissance ${power()}`, `${found()} ${found() === 1 ? 'object' : 'objects'} studied, ${flights()} ${flights() === 1 ? 'mission' : 'missions'} flown, power ${power()}`)}</p>}
            <div className="mt-5 flex flex-wrap gap-3"><button className="ap-btn" onClick={() => (sfx.warp(), go('univers'))} data-testid="hero-univers">{L('Explorer l’Univers', 'Explore the Universe')}</button><button className="ap-ghost" onClick={() => (sfx.launch(), fresh ? commence() : go('fusee'))} data-testid="hero-go">{fresh ? L('Visite guidée, cinq minutes', 'Guided start, five minutes') : L('Aller au pas de tir', 'Go to the launch pad')}</button></div>
          </div>
        </div>)}</Echelle>
      <div className="mx-auto max-w-6xl px-4"><Direct /></div>
      <Ciel go={go} />
      <div className="mx-auto max-w-6xl px-4 pb-24">
        <section className="mt-24"><h2 className="max-w-2xl text-4xl sm:text-5xl">{L('Six longs voyages, à ton rythme', 'Six long journeys, at your pace')}</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12">{adv.map((m, i) => <Poster key={m.key} m={m} go={go} className={PLACE[i] ?? 'lg:col-span-4'} />)}</div></section>
        <section className="mt-28"><h2 className="text-4xl sm:text-5xl">{L('Aujourd’hui', 'Today')}</h2>
          <div className="mt-8 grid gap-x-14 gap-y-12 lg:grid-cols-[1.35fr_1fr]"><BossPanel go={go} /><InfoPanel /></div>
          <div className="mt-14"><Extras go={go} /></div></section>
        <Suspense fallback={<div className="mt-28 h-[560px]" />}><Circuits go={go} /></Suspense>
        <Favourites go={go} />
        <Index go={go} />
      </div>
    </>
  );
}
