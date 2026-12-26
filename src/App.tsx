import { Gamepad2, Menu, Search, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Flame, SeasonDecor } from './components/Extras';
import { Ciel } from './components/Ciel';
import { Filet } from './components/Filet';
import { CometeDoree, RankUp, Turbo } from './components/Bonus';
import { LiveToast } from './components/LiveToast';
import { Bravo, Consigne } from './components/Parcours';
import { Eclat, FeatToast, SoundPanel } from './components/ui';
import { MODE_BY_ROUTE, MODES } from './data/modes';
import { sfx } from './lib/audio';
import { albumNews } from './lib/album';
import { ready } from './lib/base';
import { upgrades } from './lib/fusee';
import { useGuide } from './lib/guide';
import { getLang, L, setLang } from './lib/i18n';
import { audioCtx, isMuted, setMuted, useMixer } from './lib/mixer';
import { airWanted, musicWanted, setPlace, startAir, startMusic, type Place } from './lib/music';
import { portalUrl } from './lib/portal';
import { setPlayDate } from './lib/random';
import { spinsLeft } from './lib/roue';
import { seasonReady } from './lib/saison';
import { probesReady } from './lib/sondes';
import { dailyDone, eclats, hubNews, streak, useStore } from './lib/storage';
import { num } from './lib/unites';
import { Home } from './modes/Home';
import { page } from './lib/page';
import { veille } from './lib/succes';

// Le moteur 3D est lourd : on ne le charge que si on y va.
const Univers = lazy(() => import('./modes/Univers'));
const Recherche = lazy(() => import('./components/Recherche'));
const loadAdresse = () => import('./modes/Adresse');
const Alunissage = page(loadAdresse, 'Alunissage');
const Amarrage = page(() => import('./modes/Amarrage'), 'Amarrage');
const Asteroides = page(loadAdresse, 'Asteroides');
const Horizon = page(loadAdresse, 'Horizon');
const Houston = page(loadAdresse, 'Houston');
const Meteores = page(loadAdresse, 'Meteores');
const Orbite = page(loadAdresse, 'Orbite');
const Album = page(() => import('./modes/Album'), 'Album');
const loadArcade = () => import('./modes/Arcade');
const Bouclier = page(loadArcade, 'Bouclier');
const Comete = page(loadArcade, 'Comete');
const Debris = page(loadArcade, 'Debris');
const Etages = page(loadArcade, 'Etages');
const Fusion = page(loadArcade, 'Fusion');
const Mot = page(loadArcade, 'Mot');
const Base = page(() => import('./modes/Base'), 'Base');
const Lab = page(() => import('./modes/Lab'), 'Lab');
const Constellations = page(() => import('./modes/Constellations'), 'Constellations');
const loadDevine = () => import('./modes/Devine');
const GrosPlan = page(loadDevine, 'GrosPlan');
const Hublot = page(loadDevine, 'Hublot');
const Indices = page(loadDevine, 'Indices');
const Mystere = page(loadDevine, 'Mystere');
const Paires = page(loadDevine, 'Paires');
const Sonar = page(loadDevine, 'Sonar');
const loadGrandeurs = () => import('./modes/Grandeurs');
const Bataille = page(loadGrandeurs, 'Bataille');
const Course = page(loadGrandeurs, 'Course');
const PlusGrand = page(loadGrandeurs, 'PlusGrand');
const Rangement = page(loadGrandeurs, 'Rangement');
const loadEquipe = () => import('./modes/Equipe');
const Equipage = page(loadEquipe, 'Equipage');
const Sondes = page(loadEquipe, 'Sondes');
const Expedition = page(() => import('./modes/Expedition'), 'Expedition');
const Hangar = page(() => import('./modes/Hangar'), 'Hangar');
const loadHistoire = () => import('./modes/Histoire');
const Avant = page(loadHistoire, 'Avant');
const Frise = page(loadHistoire, 'Frise');
const loadPages = () => import('./modes/Pages');
const Archives = page(loadPages, 'Archives');
const Boutique = page(loadPages, 'Boutique');
const Carnet = page(() => import('./modes/Carnet'), 'Carnet');
const Controle = page(loadPages, 'Controle');
const Succes = page(() => import('./modes/Succes'), 'Succes');
const QuizMode = page(() => import('./modes/Quiz'), 'QuizMode');
const Reglage = page(() => import('./modes/Reglage'), 'Reglage');
const Rover = page(() => import('./modes/Rover'), 'Rover');
const Sortie = page(() => import('./modes/Sortie'), 'Sortie');
const Arrivee = page(() => import('./modes/Descente'), 'Descente');
const Vol = page(() => import('./modes/Vol'), 'Vol');
const Cockpit = page(() => import('./modes/Cockpit'), 'Cockpit');
const Impact = page(() => import('./modes/Impact'), 'Impact');
const Passages = page(() => import('./modes/Passages'), 'Passages');
const Eclipse = page(() => import('./modes/Eclipse'), 'Eclipse');
const Enquete = page(() => import('./modes/Enquete'), 'Enquete');
const Rencontre = page(() => import('./modes/Rencontre'), 'Rencontre');
const Gravite = page(() => import('./modes/Gravite'), 'Gravite');
const Forge = page(() => import('./modes/Forge'), 'Forge');
const Station = page(() => import('./modes/Station'), 'Station');
const Soir = page(() => import('./modes/Soir'), 'Soir');
const Vertige = page(() => import('./modes/Vertige'), 'Vertige');
const Voyage = page(() => import('./modes/Voyage'), 'Voyage');


function parse() {
  const [route, q = ''] = window.location.hash.replace(/^#\/?/, '').split('?');
  return { route, date: new URLSearchParams(q).get('d') };
}
const PAGES = [
  { route: 'univers', name: L('Univers', 'Universe') }, { route: 'voyage', name: L('Atlas', 'Atlas') }, { route: 'fusee', name: L('Missions', 'Missions') }, { route: 'base', name: L('Bases', 'Bases') }, { route: 'constellations', name: L('Étoiles', 'Stars') },
  { route: 'controle', name: L('Contrôle', 'Control') }, { route: 'carnet', name: L('Carnet', 'Notes') }, { route: 'boutique', name: L('Boutique', 'Shop') }, { route: 'succes', name: L('Succès', 'Awards') },
];
/** Pages rangées sous un autre onglet du menu. */
const UNDER: Record<string, string> = { sondes: 'controle', equipage: 'controle', archives: 'controle', album: 'carnet', lab: 'base' };
const SUB: Record<string, string> = { sondes: L('Sondes', 'Probes'), equipage: L('Équipage', 'Crew'), album: L('Album', 'Album'), lab: L('Laboratoire', 'Laboratory'), archives: L('Archives', 'Archives') };
/** Ces pages choisissent elles-mêmes leur fond sonore, selon l'endroit où l'on est. */
const LIBRES = ['base', 'rover', 'helico', 'descente', 'sortie', 'amarrage', 'univers', 'vertige', 'galaxie', 'voyage', 'lab'];
/** Chaque endroit a son fond sonore. */
const PLACE: Record<string, Place> = { constellations: 'nuit', sonar: 'nuit', figures: 'nuit', meteores: 'nuit', horizon: 'abime', alunissage: 'capsule', amarrage: 'capsule', asteroides: 'capsule', orbite: 'vide', galaxie: 'vide', expedition: 'vide', comete: 'vide', fusion: 'abime', etages: 'nuit', bouclier: 'capsule', hublot: 'capsule', vertige: 'capsule', cockpit: 'capsule', impact: 'vide', froles: 'vide', eclipse: 'nuit', andromede: 'cosmos', enquete: 'mars', gravite: 'vide', etoile: 'etoile', soir: 'nuit', station: 'station' };

export default function App() {
  const [at, setAt] = useState(parse);
  const [menu, setMenu] = useState(false);
  const [sound, setSound] = useState(false);
  const { muted } = useMixer(); const guide = useGuide();
  useStore(30_000);
  useEffect(() => {
    const on = () => (setAt(parse()), setMenu(false), window.scrollTo(0, 0));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  useEffect(veille, []);
  // La musique et l'ambiance démarrent au premier geste, si elles sont voulues.
  useEffect(() => {
    // Un toucher ne compte qu'au relâchement, et Échap ne compte pas : on écoute jusqu'à ce que le navigateur accepte vraiment.
    const gestes = ['pointerdown', 'pointerup', 'keydown'] as const; const fin = () => gestes.forEach((g) => window.removeEventListener(g, start, true));
    const start = () => { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; const c = audioCtx(); if (!c) return fin(); void c.resume().then(() => { fin(); if (musicWanted()) startMusic(); if (airWanted()) startAir(); }); };
    gestes.forEach((g) => window.addEventListener(g, start, true)); return fin;
  }, []);
  // M coupe ou remet tout le son, partout. Ctrl+K ou / ouvre la recherche. Une lettre tapée dans un champ reste une lettre.
  const [cherche, setCherche] = useState(false);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); if (k === 'k' && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) { e.preventDefault(); if (!e.repeat) setCherche((v) => !v); return; }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement | null)?.closest?.('input:not([type=range]),textarea,select,[contenteditable]')) return;
      if (k === '/') { e.preventDefault(); setCherche(true); } else if (k === 'm') setMuted(!isMuted());
    };
    window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on);
  }, []);
  // La barre reste invisible en haut de l'accueil, puis devient un verre fumé dès que l'on descend.
  const [glisse, setGlisse] = useState(false);
  useEffect(() => { const on = () => setGlisse(window.scrollY > 24); on(); window.addEventListener('scroll', on, { passive: true }); return () => window.removeEventListener('scroll', on); }, []);
  const go = (to: string) => void (window.location.hash = `/${to}`);
  const meta = MODE_BY_ROUTE[at.route];
  setPlayDate(meta?.daily ? at.date : null);
  const key = `${at.route}-${at.date ?? ''}`;
  const title = meta?.name ?? PAGES.find((p) => p.route === at.route)?.name ?? SUB[at.route];
  const tab = UNDER[at.route] ?? at.route;
  useEffect(() => void (document.title = title ? `${title}, ${L('Apogée', 'Apogee')}` : L('Apogée', 'Apogee')), [title]);
  useEffect(() => { if (!LIBRES.includes(meta?.key ?? at.route)) setPlace(PLACE[meta?.key ?? ''] ?? 'controle'); }, [meta, at.route]);
  // Pastilles du menu : ce qui attend d'être ramassé.
  const news: Record<string, number> = { controle: hubNews() + probesReady(), carnet: albumNews(), fusee: upgrades(), base: ready() ? 1 : 0 };
  const gifts = spinsLeft() + seasonReady();
  const Pin = ({ n }: { n: number }) => <span className="flex h-[17px] min-w-[17px] items-center justify-center rounded-full border border-soleil/50 bg-soleil/15 px-1 text-[11px] font-semibold leading-none tracking-normal text-soleil [font-stretch:100%]">{n}</span>;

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
        case 'base': return <Base {...p} go={go} />;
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
        case 'sortie': return <Sortie {...p} />;
        case 'descente': return <Arrivee {...p} />;
        case 'helico': return <Vol {...p} />;
        case 'rover': return <Rover {...p} />;
        case 'gravite': return <Gravite {...p} />;
        case 'etoile': return <Forge {...p} />;
        case 'station': return <Station {...p} />;
        case 'soir': return <Soir {...p} />;
        case 'impact': return <Impact {...p} />;
        case 'froles': return <Passages {...p} />;
        case 'eclipse': return <Eclipse {...p} />;
        case 'enquete': return <Enquete {...p} />;
        case 'andromede': return <Rencontre {...p} />;
        case 'cockpit': return <Cockpit {...p} />;
        default: return <QuizMode key={key} {...p} />;
      }
    }
    switch (at.route) {
      case 'univers': return <Suspense fallback={<p className="grid h-[calc(100dvh-65px)] place-items-center bg-black text-xl" role="status">{L('Chargement des étoiles…', 'Loading the stars…')}</p>}><Univers key={at.date ?? ''} /></Suspense>;
      case 'controle': return <Controle go={go} />;
      case 'sondes': return <Sondes go={go} />;
      case 'equipage': return <Equipage go={go} />;
      case 'album': return <Album go={go} />;
      case 'lab': return <Lab go={go} />;
      case 'boutique': return <Boutique />;
      case 'carnet': return <Carnet go={go} />;
      case 'succes': return <Succes go={go} />;
      case 'archives': return <Archives go={go} />;
      default: return <Home go={go} />;
    }
  };
  return (
    <>
      {at.route !== 'univers' && <Ciel />}
      <SeasonDecor />
      <nav className={`sticky top-0 z-50 border-b text-papier transition-colors duration-300 ${!title && !glisse && !menu ? 'border-transparent bg-transparent' : `border-papier/[.08] ${menu ? 'bg-nuit/95' : 'bg-nuit/70'} backdrop-blur-md`}`} aria-label="Menu">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-0.5 px-3 sm:px-4">
          <button className={`mr-1 flex items-center gap-1 text-2xl font-bold [font-stretch:118%] sm:mr-4 sm:gap-1.5 ${guide.k >= 0 ? 'max-sm:hidden' : ''}`} onClick={() => go('')} data-testid="home">{L('Apogée', 'Apogee')}{gifts > 0 && at.route !== '' && <Pin n={gifts} />}</button>
          <Consigne route={at.route} />
          <div className={`hidden flex-1 ${guide.k >= 0 ? '' : 'xl:flex'}`}>
            {PAGES.map((p) => <button key={p.route} onClick={() => (sfx.click(), go(p.route))} aria-current={tab === p.route ? 'page' : undefined} className={`relative flex items-center gap-1.5 whitespace-nowrap px-2 py-1.5 text-base font-medium transition-colors after:absolute after:inset-x-2 after:-bottom-[13px] after:h-px ${tab === p.route ? 'text-papier after:bg-soleil after:shadow-[0_0_10px_rgb(var(--soleil))]' : 'text-papier/70 hover:text-papier'}`}>{p.name}{news[p.route] > 0 && <Pin n={news[p.route]} />}</button>)}
          </div>
          <span className="ml-auto" /><span className="mr-3 hidden h-5 w-px bg-papier/15 xl:block" aria-hidden />
          <button className={`mr-1 flex items-center gap-0.5 ${guide.k >= 0 ? 'max-lg:hidden' : ''} text-base font-semibold tabular-nums`} onClick={() => (sfx.click(), go('controle'))} title={L('Série de jours', 'Day streak')} data-testid="flame"><Flame n={streak()} className="h-6 w-6" />{streak()}</button>
          <button className="mr-1 hidden items-center gap-1 text-base font-semibold tabular-nums sm:flex" onClick={() => (sfx.click(), go('boutique'))} title={L('Éclats', 'Sparks')} data-testid="eclats"><Eclat className="h-4 w-4 text-soleil" />{num(eclats())}</button>
          <button className="hidden p-1.5 hover:text-soleil sm:block sm:p-2" onClick={() => (sfx.click(), setCherche(true))} aria-label={L('Rechercher', 'Search')} title={L('Rechercher (Ctrl+K ou /)', 'Search (Ctrl+K or /)')} data-testid="chercher"><Search className="h-5 w-5" /></button>
          <button className={`p-1.5 text-base font-semibold hover:text-soleil sm:p-2 ${guide.k >= 0 ? 'max-sm:hidden' : ''}`} onClick={() => setLang(getLang() === 'fr' ? 'en' : 'fr')} aria-label={L('Switch to English', 'Passer en français')} data-testid="lang">{L('EN', 'FR')}</button>
          <button className="p-1.5 hover:text-soleil sm:p-2" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={muted ? L('Remettre le son', 'Turn sound back on') : L('Couper le son', 'Mute')} title={muted ? L('Remettre le son (M)', 'Turn sound back on (M)') : L('Couper le son (M)', 'Mute (M)')} data-testid="coupe">{muted ? <VolumeX className="h-5 w-5 text-soleil" /> : <Volume2 className="h-5 w-5" />}</button>
          <button className={`p-1.5 hover:text-soleil sm:p-2 ${guide.k >= 0 ? 'max-sm:hidden' : ''}`} onClick={() => (sfx.click(), setSound(true))} aria-label={L('Réglages et son', 'Settings and sound')} title={L('Réglages et son', 'Settings and sound')} data-testid="sound"><SlidersHorizontal className="h-5 w-5" /></button>
          <a className="hidden p-1.5 hover:text-soleil sm:block sm:p-2" href={portalUrl()} aria-label={L('Retour au portail des jeux', 'Back to the games portal')} title={L('Portail des jeux', 'Games portal')} data-testid="portal-link"><Gamepad2 className="h-5 w-5" /></a>
          <button className="p-1.5 xl:hidden" onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} data-testid="burger">{menu ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}</button>
        </div>
        {menu && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto px-4 pb-6 pt-2 xl:hidden">
            <button className="mb-1 flex w-full items-center gap-2 py-2 text-left text-xl font-bold sm:hidden" onClick={() => (sfx.click(), setMenu(false), setCherche(true))}><Search className="h-6 w-6" /> {L('Rechercher un astre, un lieu, une page', 'Search for an object, a place, a page')}</button>
            <div className="grid grid-cols-2 gap-x-4">{PAGES.map((p) => <button key={p.route} className="flex items-center gap-2 py-2 text-left text-2xl font-extrabold" onClick={() => go(p.route)}>{p.name}{news[p.route] > 0 && <Pin n={news[p.route]} />}</button>)}</div>
            <a className="mt-2 flex items-center gap-2 py-1.5 font-semibold sm:hidden" href={portalUrl()}><Gamepad2 className="h-6 w-6" /> {L('Portail des jeux', 'Games portal')}</a>
            <div className="mt-3 grid grid-cols-2 gap-x-4 border-t border-papier/10 pt-3">{MODES.filter((m) => m.group !== 'aventure').map((m) => <button key={m.key} className="py-1.5 text-left leading-tight" onClick={() => go(m.route)}>{m.name}{m.daily && dailyDone(m.key) ? ' ✓' : ''}</button>)}</div>
          </div>
        )}
      </nav>
      <main className="relative z-[1] overflow-x-clip"><Filet page={at.route}><Suspense fallback={<div className="min-h-[80vh]" />}>{screen()}</Suspense></Filet></main>
      {at.route !== 'univers' && <footer className="relative z-[1] border-t border-papier/[.08] bg-nuit/60 px-4 py-10 text-center text-papier">
        <p><a href={portalUrl()} className="text-xl font-bold underline underline-offset-4">{L('Voir les autres jeux de La Borne', 'See the other games on La Borne')}</a></p>
        <p className="mx-auto mt-3 max-w-3xl text-base leading-snug opacity-85">{L('Photos : NASA, ESA, ESO, STScI, collaboration EHT et contributeurs de Wikimedia Commons, crédités sous chaque image. Voie lactée : ESA/Gaia/DPAC (CC BY-SA 3.0 IGO). Étoiles : catalogue Hipparcos (ESA). Voix de synthèse : Supertonic 2, de Supertone (OpenRAIL-M). Galaxies : relevé 2MASS Redshift Survey. Relief de Mars au sol : NASA, USGS et MOLA. Exoplanètes : NASA Exoplanet Archive. Sondes : JPL Horizons. Constellations : d3-celestial (licence BSD). Cartes des planètes : Solar System Scope (CC BY 4.0), Askaniy Anpilogov (CC BY-SA 3.0) pour Callisto, Ganymède, Phobos, Deimos et Bennu, Seek9750 (CC0) pour Europe, NASA/JHUAPL/SwRI (CC BY-SA 4.0) pour Pluton, NASA/JPL et USGS pour les autres. Vues rapprochées : mosaïques NASA Solar System Treks, USGS Astrogeology et Blue Marble (NASA GIBS). Terre de la Station et des impacts : images du jour et de nuit de Suomi NPP et NOAA-20 (NASA GIBS), Sentinel-2 cloudless par EOX (données Copernicus). Orbite de la Station : CelesTrak et Where the ISS at. La surface de Vénus vient du radar de Magellan, sa couleur est une interprétation. Le relief en profondeur des nébuleuses et des galaxies est une interprétation des photos. Ciel de l’Univers 3D : panorama ESO/S. Brunier (CC BY 4.0) et carte de la Voie lactée de Nick Risinger (NASA). Orbites : éléments approchés du JPL. Tailles, distances et températures sont arrondies. Site indépendant, sans lien avec une agence spatiale.', 'Photos: NASA, ESA, ESO, STScI, the EHT collaboration and Wikimedia Commons contributors, credited under each image. Milky Way: ESA/Gaia/DPAC (CC BY-SA 3.0 IGO). Stars: Hipparcos catalogue (ESA). Synthetic voice: Supertonic 2, by Supertone (OpenRAIL-M). Galaxies: 2MASS Redshift Survey. Ground relief of Mars: NASA, USGS and MOLA. Exoplanets: NASA Exoplanet Archive. Spacecraft: JPL Horizons. Constellations: d3-celestial (BSD licence). Planet maps: Solar System Scope (CC BY 4.0), Askaniy Anpilogov (CC BY-SA 3.0) for Callisto, Ganymede, Phobos, Deimos and Bennu, Seek9750 (CC0) for Europa, NASA/JHUAPL/SwRI (CC BY-SA 4.0) for Pluto, NASA/JPL and USGS for the rest. Close-up views: mosaics from NASA Solar System Treks, USGS Astrogeology and Blue Marble (NASA GIBS). Earth in the Station and impact screens: daily and night images from Suomi NPP and NOAA-20 (NASA GIBS), Sentinel-2 cloudless by EOX (Copernicus data). Station orbit: CelesTrak and Where the ISS at. The surface of Venus comes from Magellan’s radar and its colour is an interpretation. The depth of nebulae and galaxies is an interpretation of the photos. Sky of the 3D Universe: ESO/S. Brunier panorama (CC BY 4.0) and Nick Risinger’s Milky Way map (NASA). Orbits: JPL approximate elements. Sizes, distances and temperatures are rounded. Independent site, not linked to any space agency.')}</p>
      </footer>}
      {cherche && <Suspense fallback={null}><Recherche onClose={() => setCherche(false)} pages={[...PAGES, ...Object.entries(SUB).map(([route, name]) => ({ route, name }))]} /></Suspense>}
      <SoundPanel open={sound} onClose={() => setSound(false)} />
      <CometeDoree quiet={meta?.group === 'adresse' || meta?.group === 'arcade' || meta?.key === 'fusee' || meta?.key === 'constellations' || at.route === 'univers'} />
      <LiveToast go={go} />
      <Turbo />
      <RankUp />
      <FeatToast />
      <Bravo />
    </>
  );
}
