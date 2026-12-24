import { Gamepad2, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Flame, SeasonDecor } from './components/Extras';
import { CometeDoree, RankUp, Turbo } from './components/Bonus';
import { LiveToast } from './components/LiveToast';
import { Eclat, FeatToast, SoundPanel } from './components/ui';
import { MODE_BY_ROUTE, MODES } from './data/modes';
import { sfx } from './lib/audio';
import { albumNews } from './lib/album';
import { ready } from './lib/base';
import { upgrades } from './lib/fusee';
import { getLang, L, setLang } from './lib/i18n';
import { useMixer } from './lib/mixer';
import { airWanted, musicWanted, setPlace, startAir, startMusic, type Place } from './lib/music';
import { portalUrl } from './lib/portal';
import { setPlayDate } from './lib/random';
import { spinsLeft } from './lib/roue';
import { seasonReady } from './lib/saison';
import { probesReady } from './lib/sondes';
import { dailyDone, eclats, hubNews, streak, useStore } from './lib/storage';
import { num } from './lib/unites';
import { Alunissage, Amarrage, Asteroides, Horizon, Houston, Meteores, Orbite } from './modes/Adresse';
import { Album } from './modes/Album';
import { Bouclier, Comete, Debris, Etages, Fusion, Mot } from './modes/Arcade';
import { Base } from './modes/Base';
import { Constellations } from './modes/Constellations';
import { GrosPlan, Hublot, Indices, Mystere, Paires, Sonar } from './modes/Devine';
import { Bataille, Course, PlusGrand, Rangement } from './modes/Grandeurs';
import { Equipage, Sondes } from './modes/Equipe';
import { Expedition } from './modes/Expedition';
import { Hangar } from './modes/Hangar';
import { Avant, Frise } from './modes/Histoire';
import { Home } from './modes/Home';
import { Archives, Boutique, Carnet, Controle, Succes } from './modes/Pages';
import { QuizMode } from './modes/Quiz';
import { Reglage } from './modes/Reglage';
import { Vertige } from './modes/Vertige';
import { Voyage } from './modes/Voyage';

function parse() {
  const [route, q = ''] = window.location.hash.replace(/^#\/?/, '').split('?');
  return { route, date: new URLSearchParams(q).get('d') };
}
const PAGES = [
  { route: 'voyage', name: L('Voyage', 'Voyage') }, { route: 'fusee', name: L('Hangar', 'Hangar') }, { route: 'base', name: L('Base Mars', 'Mars base') }, { route: 'constellations', name: L('Étoiles', 'Stars') },
  { route: 'controle', name: L('Contrôle', 'Control') }, { route: 'carnet', name: L('Carnet', 'Notes') }, { route: 'boutique', name: L('Boutique', 'Shop') }, { route: 'succes', name: L('Succès', 'Awards') },
];
/** Pages rangées sous un autre onglet du menu. */
const UNDER: Record<string, string> = { sondes: 'controle', equipage: 'controle', archives: 'controle', album: 'carnet' };
const SUB: Record<string, string> = { sondes: L('Sondes', 'Probes'), equipage: L('Équipage', 'Crew'), album: L('Album', 'Album'), archives: L('Archives', 'Archives') };
/** Chaque endroit a son fond sonore. */
const PLACE: Record<string, Place> = { base: 'mars', constellations: 'nuit', sonar: 'nuit', figures: 'nuit', meteores: 'nuit', horizon: 'abime', alunissage: 'capsule', amarrage: 'capsule', asteroides: 'capsule', orbite: 'vide', galaxie: 'vide', expedition: 'vide', comete: 'vide', fusion: 'abime', etages: 'nuit', bouclier: 'capsule', hublot: 'capsule', vertige: 'capsule' };

export default function App() {
  const [at, setAt] = useState(parse);
  const [menu, setMenu] = useState(false);
  const [sound, setSound] = useState(false);
  const { muted } = useMixer();
  useStore(30_000);
  useEffect(() => {
    const on = () => (setAt(parse()), setMenu(false), window.scrollTo(0, 0));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  // La musique et l'ambiance démarrent au premier geste, si elles sont voulues.
  useEffect(() => {
    const start = () => { if (musicWanted()) startMusic(); if (airWanted()) startAir(); };
    window.addEventListener('pointerdown', start, { once: true });
    return () => window.removeEventListener('pointerdown', start);
  }, []);
  const go = (to: string) => void (window.location.hash = `/${to}`);
  const meta = MODE_BY_ROUTE[at.route];
  setPlayDate(meta?.daily ? at.date : null);
  const key = `${at.route}-${at.date ?? ''}`;
  const title = meta?.name ?? PAGES.find((p) => p.route === at.route)?.name ?? SUB[at.route];
  const tab = UNDER[at.route] ?? at.route;
  useEffect(() => void (document.title = title ? `${title}, ${L('Apogée', 'Apogee')}` : L('Apogée', 'Apogee')), [title]);
  useEffect(() => setPlace(PLACE[meta?.key ?? ''] ?? 'controle'), [meta]);
  // Pastilles du menu : ce qui attend d'être ramassé.
  const news: Record<string, number> = { controle: hubNews() + probesReady(), carnet: albumNews(), fusee: upgrades(), base: ready() ? 1 : 0 };
  const gifts = spinsLeft() + seasonReady();
  const Pin = ({ n }: { n: number }) => <span className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-soleil px-1 text-sm font-extrabold leading-none tracking-normal text-nuit">{n}</span>;

  const screen = () => {
    if (meta) {
      const p = { meta };
      switch (meta.key) {
        case 'galaxie': return <Voyage {...p} />;
        case 'expedition': return <Expedition {...p} />;
        case 'fusion': return <Fusion {...p} />;
        case 'comete': return <Comete {...p} />;
        case 'debris': return <Debris key={key} {...p} />;
        case 'etages': return <Etages {...p} />;
        case 'mot': return <Mot key={key} {...p} />;
        case 'bouclier': return <Bouclier {...p} />;
        case 'fusee': return <Hangar {...p} />;
        case 'base': return <Base {...p} />;
        case 'constellations': return <Constellations {...p} />;
        case 'mystere': return <Mystere key={key} {...p} />;
        case 'grosplan': return <GrosPlan key={key} {...p} />;
        case 'hublot': return <Hublot key={key} {...p} />;
        case 'indices': return <Indices key={key} {...p} />;
        case 'sonar': return <Sonar key={key} {...p} />;
        case 'paires': return <Paires {...p} />;
        case 'frise': return <Frise key={key} {...p} />;
        case 'avant': return <Avant {...p} />;
        case 'annee': case 'louche': case 'trajets': return <Reglage key={key} {...p} />;
        case 'alunissage': return <Alunissage {...p} />;
        case 'asteroides': return <Asteroides {...p} />;
        case 'orbite': return <Orbite {...p} />;
        case 'amarrage': return <Amarrage {...p} />;
        case 'horizon': return <Horizon {...p} />;
        case 'houston': return <Houston {...p} />;
        case 'meteores': return <Meteores {...p} />;
        case 'plusgrand': return <PlusGrand {...p} />;
        case 'rangement': return <Rangement key={key} {...p} />;
        case 'bataille': return <Bataille {...p} />;
        case 'course': return <Course {...p} />;
        case 'vertige': return <Vertige {...p} />;
        default: return <QuizMode key={key} {...p} />;
      }
    }
    switch (at.route) {
      case 'controle': return <Controle go={go} />;
      case 'sondes': return <Sondes go={go} />;
      case 'equipage': return <Equipage go={go} />;
      case 'album': return <Album go={go} />;
      case 'boutique': return <Boutique />;
      case 'carnet': return <Carnet go={go} />;
      case 'succes': return <Succes go={go} />;
      case 'archives': return <Archives go={go} />;
      default: return <Home go={go} />;
    }
  };
  return (
    <>
      <div className="ap-rays" aria-hidden />
      <SeasonDecor />
      <nav className="sticky top-0 z-50 bg-nuit text-papier" aria-label="Menu">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-0.5 px-3 sm:px-4">
          <button className="mr-1 flex items-center gap-1 text-2xl font-black sm:mr-3 sm:gap-1.5 sm:text-3xl tracking-tight" onClick={() => go('')} data-testid="home">{L('Apogée', 'Apogee')}{gifts > 0 && at.route !== '' && <Pin n={gifts} />}</button>
          <div className="hidden flex-1 xl:flex">
            {PAGES.map((p) => <button key={p.route} onClick={() => (sfx.click(), go(p.route))} aria-current={tab === p.route ? 'page' : undefined} className={`relative whitespace-nowrap rounded-full px-3 py-1.5 font-semibold ${tab === p.route ? 'bg-papier text-nuit' : 'hover:bg-nuit-2'}`}>{p.name}{news[p.route] > 0 && <span className="absolute -right-1 -top-2.5"><Pin n={news[p.route]} /></span>}</button>)}
          </div>
          <span className="ml-auto" />
          <button className="mr-1 flex items-center gap-0.5 font-bold tabular-nums" onClick={() => (sfx.click(), go('controle'))} title={L('Série de jours', 'Day streak')} data-testid="flame"><Flame n={streak()} />{streak()}</button>
          <button className="mr-1 hidden items-center gap-1 font-bold tabular-nums sm:flex" onClick={() => (sfx.click(), go('boutique'))} title={L('Éclats', 'Sparks')} data-testid="eclats"><Eclat className="h-5 w-5 text-soleil" />{num(eclats())}</button>
          <button className="p-1.5 font-bold hover:text-soleil sm:p-2" onClick={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} aria-label={L('Switch to English', 'Passer en français')} data-testid="lang">{L('EN', 'FR')}</button>
          <button className="p-1.5 hover:text-soleil sm:p-2" onClick={() => (sfx.click(), setSound(true))} aria-label={L('Réglages du son', 'Sound settings')} title={L('Sons', 'Sound')} data-testid="sound">{muted ? <VolumeX className="h-6 w-6" /> : <Volume2 className="h-6 w-6" />}</button>
          <a className="p-1.5 hover:text-soleil sm:p-2" href={portalUrl()} aria-label={L('Retour au portail des jeux', 'Back to the games portal')} title={L('Portail des jeux', 'Games portal')} data-testid="portal-link"><Gamepad2 className="h-6 w-6" /></a>
          <button className="p-1.5 xl:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} data-testid="burger">{menu ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}</button>
        </div>
        {menu && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto px-4 pb-6 pt-2 xl:hidden">
            <div className="grid grid-cols-2 gap-x-4">{PAGES.map((p) => <button key={p.route} className="flex items-center gap-2 py-2 text-left text-2xl font-extrabold" onClick={() => go(p.route)}>{p.name}{news[p.route] > 0 && <Pin n={news[p.route]} />}</button>)}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 border-t-[3px] border-nuit-2 pt-3">{MODES.filter((m) => m.group !== 'aventure').map((m) => <button key={m.key} className="py-1.5 text-left leading-tight" onClick={() => go(m.route)}>{m.name}{m.daily && dailyDone(m.key) ? ' ✓' : ''}</button>)}</div>
          </div>
        )}
      </nav>
      <main className="relative z-[1] overflow-x-clip">{screen()}</main>
      <footer className="relative z-[1] bg-nuit px-4 py-10 text-center text-papier">
        <p><a href={portalUrl()} className="text-xl font-bold underline underline-offset-4">{L('Voir les autres jeux de La Borne', 'See the other games on La Borne')}</a></p>
        <p className="mx-auto mt-3 max-w-3xl text-base leading-snug opacity-85">{L('Étoiles et constellations : d3-celestial (licence BSD), d’après le catalogue Hipparcos. Tailles, distances et températures sont arrondies, et certaines restent des estimations : l’astronomie avance vite. Site de fans, sans lien avec une agence spatiale.', 'Stars and constellations: d3-celestial (BSD licence), based on the Hipparcos catalogue. Sizes, distances and temperatures are rounded and some are still estimates: astronomy moves fast. A fan site, not linked to any space agency.')}</p>
      </footer>
      <SoundPanel open={sound} onClose={() => setSound(false)} />
      <CometeDoree quiet={meta?.group === 'adresse' || meta?.group === 'arcade' || meta?.key === 'fusee' || meta?.key === 'constellations'} />
      <LiveToast go={go} />
      <Turbo />
      <RankUp />
      <FeatToast />
    </>
  );
}
