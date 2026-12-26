import { getVolume, isMuted } from '../lib/mixer';
import { airWanted, setPlace } from '../lib/music';
import { entendre } from '../univers/ambiance';
import { Spectre } from '../univers/Spectre';
import { sens } from '../lib/regard';
import { ArrowLeft, ArrowRight, Camera, Car, ChevronDown, ChevronUp, Cloud, CloudOff, Compass, Dices, Eclipse, Expand, FlaskConical, Gamepad2, Footprints, Info, Map as Plan, MapPin, Minus, Pause, Play, Plus, Rocket, Route, Scaling, Search, Shrink, Star, Sun, Tag, Tags, Warehouse, X } from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type RefObject } from 'react';
import { Tiroir } from '../components/Tiroir';
import { Bar, Fiche, Modal, Muet } from '../components/ui';
import { AL, ASTRE, fold } from '../lib/astres';
import { sfx } from '../lib/audio';
import { getLang, L, locale } from '../lib/i18n';
import { dateOf, dayOf, eclipse, type Eclipse as Eclat } from '../lib/orbites';
import { hashString, todayKey } from '../lib/random';
import { addEclats, escale, read, spot, unlock, useStore, write } from '../lib/storage';
import { big, length, num } from '../lib/unites';
import { closest, COMETES, LIEU, LIEUX, RAYONS, REPERES, start, type Lieu, type Rayon } from '../univers/lieux';
import { Moteur, type Etat } from '../univers/moteur';
import { PLANETE, SYS, SYSTEMES } from '../univers/systemes';
import { arrive, enCours, indice } from '../lib/chapitres';
import { MISSIONS, open } from '../lib/missions';
import { ARRIVEE, ENGIN } from '../univers/engins';
import { Carte } from '../univers/Carte';
import { autres, mots, note as accord, pli } from '../univers/cherche';
import { Choix, Comparer, famille, mesurable, Vignette, type Vue } from '../univers/Comparer';
import * as Nom from '../univers/etiquettes';
import { SITES, SUR, type Site } from '../univers/sites';
import { VISITES, type Moment, type Visite } from '../univers/visites';
import { Bande, Endroit, Machine, Monde, origine } from '../univers/Monde';
import { useLecteur } from '../lib/manette';
import { prepareSol, Sol, solide } from '../univers/Sol';
import { CONDUIT } from '../univers/engin3d';
import { MONDES } from '../lib/base';
import { Pilote } from '../univers/Pilote';
import { Ecouter } from '../univers/Ecouter';
import { Optique } from '../univers/Optique';
import { Photo } from '../univers/Photo';
import { dire, taire, useVoix } from '../lib/voix';

const SPEEDS: [number, string][] = [[0, L('Pause', 'Pause')], [1, L('Temps réel', 'Real time')], [60, L('1 min par seconde', '1 min per second')], [3600, L('1 h par seconde', '1 h per second')], [21_600, L('6 h par seconde', '6 h per second')], [86_400, L('1 jour par seconde', '1 day per second')], [86_400 * 30, L('1 mois par seconde', '1 month per second')], [86_400 * 365, L('1 an par seconde', '1 year per second')]];
const ago = (km: number) => {
  const s = km / 299_792.458; const y = km / AL;
  if (s < 0.1) return L('moins d’un dixième de seconde', 'under a tenth of a second');
  if (y >= 1e5) return L(`${big(y)}${/(million|milliard)s?$/.test(big(y)) ? ' d’années' : ' ans'}`, `${big(y)} years`);
  if (s < 90) return L(`${num(s, 1)} secondes`, `${num(s, 1)} seconds`);
  if (s < 5400) return L(`${num(s / 60)} minutes`, `${num(s / 60)} minutes`);
  if (s < 172_800) return L(`${num(s / 3600, 1)} heures`, `${num(s / 3600, 1)} hours`);
  if (y < 1) return L(`${num(s / 86_400)} jours`, `${num(s / 86_400)} days`);
  return L(`${num(y, y < 100 ? 1 : 0)} ans`, `${num(y, y < 100 ? 1 : 0)} years`);
};
/** Temps de trajet de la lumière, arrondi comme la distance affichée juste avant. */
const trajet = (km: number) => (km > 2e13 ? length(km).replace('d’années-lumière', 'd’années').replace('années-lumière', 'ans').replace('light-years', 'years') : ago(km));
const jourDe = (d: number) => dateOf(d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
const annonce = (e: Eclat) => { const h = dateOf(e.d).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }); return e.sorte === 'lune' ? L(`Éclipse totale de Lune, le ${jourDe(e.d)}. Maximum à ${h}, à l’heure de chez toi. La Lune entre dans l’ombre de la Terre et rougit.`, `Total lunar eclipse on ${jourDe(e.d)}. Maximum at ${h}, your local time. The Moon enters the Earth’s shadow and turns red.`) : L(`Éclipse ${e.totale ? 'totale' : 'annulaire'} de Soleil, le ${jourDe(e.d)}. Maximum à ${h}, à l’heure de chez toi. La tache sombre est l’ombre de la Lune.`, `${e.totale ? 'Total' : 'Annular'} solar eclipse on ${jourDe(e.d)}. Maximum at ${h}, your local time. The dark patch is the Moon’s shadow.`); };
const loin = (km: number) => (km >= 1e9 && km < 1e12 ? L(`${big(km)} de km`, `${big(km)} km`) : length(km));
const [LO, HI] = [Math.log(0.003), Math.log(1.9e11 * AL)];
/** Satellites proches : un tour en une heure et demie, donc une minute par seconde. */
const LEO = (id: string) => LIEU[id].orbe?.[0] === 'terre';
const visible = (x: Lieu) => !x.mine || !!read<Record<string, unknown>>('mis', {})[x.mine];
/** Rang dans « Où se poser » : les mondes à base, puis le Système solaire, puis les exoplanètes. */
const aBase = (id: string) => (MONDES as string[]).includes(id);
const rang = (x: Lieu) => (aBase(x.id) ? 0 : PLANETE[x.id] ? 2 : 1);
/** L'ascenseur des échelles : de la Terre à l'Univers entier. Le dernier nombre est la largeur jusqu'où l'étage reste allumé. */
const ETAGES: [string, string, number | undefined, number][] = [[L('Terre', 'Earth'), 'terre', undefined, 1.03e5], [L('Terre et Lune', 'Earth and Moon'), 'terre', 1.15e6, 7.8e6], [L('Système solaire', 'Solar System'), 'soleil', 1.25e10, 5.2e12], [L('Étoiles voisines', 'Nearby stars'), 'soleil', 60 * AL, 5.5e3 * AL], [L('Voie lactée', 'Milky Way'), 'voielactee', undefined, 8.2e5 * AL], [L('Groupe local', 'Local Group'), 'voielactee', 4.6e6 * AL, 2.2e7 * AL], [L('Grandes structures', 'Large structures'), 'voielactee', 2.2e9 * AL, 3.3e9 * AL], [L('Univers observable', 'Observable Universe'), 'fond', undefined, 1e99]];
/** Ce que l'on lit sous le nom de chaque étage. */
const AUTOUR = [L('Tu es ici', 'You are here'), L('La Lune est à 384 400 km, un peu plus d’une seconde pour la lumière.', 'The Moon is 384,400 km away, just over one second for light.'), L('Huit planètes. Neptune, la dernière, est trente fois plus loin du Soleil que la Terre.', 'Eight planets. Neptune, the last one, is thirty times farther from the Sun than Earth.'), L('La plus proche après le Soleil est Proxima, à 4,2 années-lumière.', 'The nearest after the Sun is Proxima, 4.2 light-years away.'), L('Notre galaxie. Le Soleil est à 26 700 années-lumière de son centre.', 'Our galaxy. The Sun is 26,700 light-years from its centre.'), L('La Voie lactée, Andromède, le Triangle et des dizaines de petites galaxies, liées par la gravité.', 'The Milky Way, Andromeda, Triangulum and dozens of small galaxies, bound by gravity.'), L('Des galaxies placées d’après un relevé du ciel réel.', 'Galaxies placed from a real survey of the sky.'), L('Sa limite est à 46 milliards d’années-lumière. On y voit le fond diffus cosmologique.', 'Its edge is 46 billion light-years away. There we see the cosmic microwave background.')];
/** Ce que l'on peut poser sur la ligne de comparaison, et avec quoi commencer. */
type Tri = 'nous' | 'pres' | 'grand';
const mission = () => { const l = LIEUX.filter((x) => ASTRE[x.id] && !['terre', 'voielactee', 'fond'].includes(x.id)); return l[hashString(`univers${todayKey()}`) % l.length]; };

/** Les noms posés sur la 3D. Le moteur les déplace lui-même : React les fabrique une fois et n'y touche plus. */
const Noms = memo(function Noms({ boite, onLieu, onSite }: { boite: RefObject<HTMLDivElement>; onLieu: MutableRefObject<(id: string) => void>; onSite: MutableRefObject<(s: Site) => void> }) {
  return <div ref={boite} className="pointer-events-none absolute inset-0 overflow-hidden">{LIEUX.filter((x) => x.forme !== 'fond').map((x) => <button key={x.id} data-lieu={x.id} tabIndex={-1} onClick={() => onLieu.current(x.id)} className="ap-nom ap-nom-fond px-1.5 py-px text-[15px] text-papier hover:text-soleil">{x.name}</button>)}{SITES.map((s) => <button key={s.k} data-site={s.k} tabIndex={-1} onClick={() => onSite.current(s)} className="ap-nom group flex items-center gap-1 text-sm text-papier hover:text-soleil data-[on='1']:text-soleil"><i className="block h-3 w-3 shrink-0 rounded-full border-2 border-papier bg-black/60 shadow-[0_0_6px_#000] group-hover:border-soleil group-data-[on='1']:border-soleil group-data-[on='1']:bg-soleil" /><span className="ap-nom-fond px-1">{s.name}</span></button>)}</div>;
});
/** L'Univers entier, à l'échelle : on tourne, on zoome, on voyage. */
export default function Univers() {
  useStore();
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const lab = useRef<HTMLDivElement>(null);
  const eng = useRef<Moteur | null>(null);
  const [st, setSt] = useState<Etat>({ focus: ((v) => (v && LIEU[v] ? v : 'terre'))(new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('vers')), D: 1, day: dayOf(Date.now()), earth: 0, wide: 0, flying: false, v: 0, pilote: false, cache: '', croisiere: 0, cible: '', ecart: 0, aligne: false, transit: -1, pret: false });
  const [fail, setFail] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState<Rayon | 'fav' | 'visites' | 'sol'>('sys');
  /** Visite guidée en cours, et l'étape où l'on se trouve. */
  const [vis, setVis] = useState<{ v: Visite; i: number } | null>(null);
  const [suite, setSuite] = useState(false);
  const [tri, setTri] = useState<Tri>('nous');
  const [plan, setPlan] = useState(false);
  const [photo, setPhoto] = useState(false);
  /** Lieux alignés pour comparer leurs tailles. */
  const [duo, setDuo] = useState<string[] | null>(() => { const v = (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('comparer') ?? '').split(',').filter((i) => LIEU[i] && mesurable(LIEU[i])); return v.length > 1 ? v : null; });
  const vers = useRef<string | undefined>(undefined);
  const duoRef = useRef(duo); duoRef.current = duo;
  const [vue, setVue] = useState<Vue>('cote');
  const emboite = vue === 'dedans';
  const passes = useRef<string[]>([]);
  const favs = read<string[]>('favs3d', []);
  const [q, setQ] = useState('');
  const [card, setCard] = useState(false);
  const [site, setSite] = useState<Site | null>(null);
  const foot = useRef<HTMLDivElement>(null);
  const [land, setLand] = useState(() => { const q = new URLSearchParams(window.location.hash.split('?')[1] ?? ''); const v = q.get('vers') ?? ''; return q.has('sol') && solide(v) ? v : ''; });
  const [tour, setTour] = useState(false);
  const [full, setFull] = useState(false);
  const [note, setNote] = useState('');
  /** Noms affichés sur la 3D, et bandeau du bas replié ou non. */
  const [noms, setNoms] = useState<Nom.Filtre>(() => ((v) => (v === 'tous' || v === 'aucun' ? v : 'auto'))(read<string>('noms3d', 'auto'))); const [plie, setPlie] = useState(() => read('bandeau', false));
  const filtrer = () => { sfx.click(); const v = noms === 'auto' ? 'tous' : noms === 'tous' ? 'aucun' : 'auto'; setNoms(v); write('noms3d', v); };
  const faites = read<string[]>('visites', []);
  /** Vénus vue par le radar, sans ses nuages. */
  const [sous, setSous] = useState<'nuages' | 'attente' | 'surface' | 'panne'>('nuages');
  const seen = read<string[]>('vu3d', []);
  const vus = seen.filter((i) => LIEU[i] && visible(LIEU[i])).length;
  const aim = useMemo(mission, []);
  const got = read('vu3d:jour', '') === todayKey();
  const defi = enCours();
  const goRef = useRef<(id: string) => void>(() => undefined);
  const siteRef = useRef<(s: Site) => void>(() => undefined);
  siteRef.current = (s) => { sfx.click(); setMenu(false); setTour(false); eng.current?.viser(s); };
  /** Site choisi dans la recherche : on s'y arrête en arrivant. */
  const but = useRef<Site | null>(null);
  const auto = useRef(false);
  /** Si la carte graphique lâche (veille, pilote relancé), on reconstruit la 3D au même endroit. */
  const [vie, setVie] = useState(0); const dernier = useRef('');
  useEffect(() => {
    const first = dernier.current || (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('vers') ?? 'terre');
    let m: Moteur;
    try { m = new Moteur(cv.current!, first); } catch { setFail(true); return; }
    eng.current = m;
    if (import.meta.env.DEV) (window as unknown as { $u: Moteur }).$u = m;
    lab.current!.querySelectorAll<HTMLElement>('[data-lieu]').forEach((e) => { delete e.dataset.vu; m.labels.set(e.dataset.lieu!, e); });
    lab.current!.querySelectorAll<HTMLElement>('[data-site]').forEach((e) => { delete e.dataset.vu; m.pins.set(e.dataset.site!, e); });
    // Survoler une épingle commence déjà à charger son lieu.
    let attend = 0; lab.current!.onpointerover = (e) => { window.clearTimeout(attend); const k = (e.target as HTMLElement).closest<HTMLElement>('[data-site]')?.dataset.site; const s = k && SITES.find((x) => x.k === k); if (s) attend = window.setTimeout(() => m.annoncer(s.monde, s), 140); };
    m.onRadar = setSous;
    m.onSite = (s) => { setSite(s); if (!s) return; const v = read<string[]>('sites', []); if (!v.includes(s.k)) { const n = [...v, s.k]; write('sites', n); addEclats(3); if (n.length >= 30) unlock('guide'); if (n.length >= 100) unlock('guide2'); } };
    m.onState = setSt;
    m.onArrive = (id) => {
      if (m.compare) return;
      const s = but.current; but.current = null; if (s && s.monde === id) window.setTimeout(() => m.viser(s), 250);
      const v = read<string[]>('vu3d', []);
      escale([id], 'univers'); if (ASTRE[id]) spot([id], 'univers');
      const cl = `vu3d:${getLang()}`; const dl = read<string[]>(cl, []); if (dl.length < 25 && !dl.includes(id)) write(cl, [...dl, id]);
      if (!v.includes(id)) { const n = [...v, id]; write('vu3d', n); addEclats(5); sfx.discover(); if (n.length >= 10) unlock('uni10'); if (n.length >= 75) unlock('uni75'); if (n.length >= 250) unlock('uniall'); }
      const dit = arrive(id); if (dit) { sfx.legend(); setNote(dit); window.setTimeout(() => setNote(''), 6000); }
      if (id === mission().id && read('vu3d:jour', '') !== todayKey()) { write('vu3d:jour', todayKey()); addEclats(40); sfx.legend(); setNote(L('Observation du jour réussie : +40 éclats', 'Observation of the day complete: +40 sparks')); window.setTimeout(() => setNote(''), 5000); }
    };
    m.onArrive(first);
    const ro = new ResizeObserver(m.resize); ro.observe(cv.current!);
    const el = cv.current!;
    const pts = new Map<number, { x: number; y: number }>(); 
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); m.held = true; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) m.drag(e.clientX - p.x, e.clientY - p.y, sens());
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
     
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (!pts.size) m.held = false; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); setTour(false); m.zoom(Math.exp(Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0024)); };
    const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'INPUT' || m.pilote) return; const k: Record<string, () => void> = { ArrowLeft: () => m.drag(14, 0), ArrowRight: () => m.drag(-14, 0), ArrowUp: () => m.drag(0, 14), ArrowDown: () => m.drag(0, -14), '+': () => m.zoom(0.7), '=': () => m.zoom(0.7), '-': () => m.zoom(1.43) }; if (k[e.key]) { e.preventDefault(); k[e.key](); } };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', key);
    const perdu = (e: Event) => { e.preventDefault(); dernier.current = m.focus.id; }; const rendu = () => setVie((v) => v + 1); el.addEventListener('webglcontextlost', perdu); el.addEventListener('webglcontextrestored', rendu);
    const fs = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', fs);
    return () => { ro.disconnect(); window.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fs); el.removeEventListener('webglcontextlost', perdu); el.removeEventListener('webglcontextrestored', rendu); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); m.dispose(); eng.current = null; };
  }, [vie]);
  useEffect(() => { if (eng.current) eng.current.speed = speed; }, [speed]);
  // Chaque lieu a son ambiance, imitée des ondes que les sondes y ont captées.
  // On entend l'astre dont on est proche, plus fort à mesure qu'on approche. Loin de tout, il ne reste que le fond.
  const entendu = useRef(''); const son = entendre(LIEU[st.focus], st.D, entendu.current); const [sonLieu, sonGraine, sonForce] = [son.place, son.graine, Math.round(son.force * 12) / 12];
  useEffect(() => { if (land) return; entendu.current = sonLieu; setPlace(sonLieu, sonGraine, sonForce); }, [sonLieu, sonGraine, sonForce, land]);
  // Une ambiance compte comme entendue après quelques secondes, si le son est vraiment allumé.
  useEffect(() => {
    if (land) return; const t = window.setTimeout(() => {
      if (isMuted() || !airWanted() || !getVolume('air')) return; const s = read<string[]>('sons', []); if (!s.includes(sonLieu)) write('sons', [...s, sonLieu]);
      if (sonLieu === 'pulsar') { const b = read<string[]>('battements', []); if (!b.includes(st.focus)) write('battements', [...b, st.focus]); }
    }, 5000); return () => window.clearTimeout(t);
  }, [sonLieu, st.focus, land]);
  useEffect(() => { const f = foot.current; if (!f) return; const ro = new ResizeObserver(() => { if (eng.current) eng.current.pied = f.offsetHeight - 48; }); ro.observe(f); return () => ro.disconnect(); }, []);
  // Dans un autre système, le temps accélère pour que l'on voie les planètes tourner ; il redevient normal en repartant.
  const pace = (sys?: string, orbit?: boolean) => {
    if (orbit) { if (speed === 1 || auto.current) { auto.current = true; setSpeed(60); } return; }
    if (sys) { if (speed !== 1 && !auto.current) return; const p = SYS[sys].planets[0].p * 86_400; auto.current = true; setSpeed([...SPEEDS].reverse().find(([v]) => p / v >= 5)?.[0] ?? 3600); }
    else if (auto.current) { auto.current = false; if (eng.current) eng.current.day = dayOf(Date.now()); setSpeed(1); }
  };
  const recul = st.D / LIEU[st.focus].r; useEffect(() => { Nom.filtre(duo ? 'tous' : noms, recul); }, [noms, duo, recul]); useEffect(() => () => Nom.filtre('tous', 0), []);
  useEffect(() => { if (eng.current) eng.current.dort = !!land; }, [land]);
  // À la manette, en orbite : les sticks tournent autour de l'astre, les gâchettes règlent la distance, Y prend les commandes, A se pose.
  useLecteur(!land && !st.pilote && !photo && !menu && !plan, (g, dt) => {
    const m = eng.current; if (!m) return; const [x, y] = [g.x + g.rx, g.y + g.ry]; if (x || y) m.drag(-x * dt * 170, y * dt * 150); if (g.rt || g.lt) m.zoom(Math.exp((g.lt - g.rt) * dt * 1.6));
    if (st.flying || tour || duo) return; if (g.presse('y') && st.focus !== 'fond') { sfx.warp(); m.piloter(true); } else if (g.presse('a') && solide(st.focus) && !over) { sfx.warp(); setLand(st.focus); }
  });
  // Arrêté près d'un monde où l'on peut se poser : son sol se prépare en silence.
  useEffect(() => { if (land || st.flying || st.pilote || !solide(st.focus)) return; let fin: (() => void) | undefined; const t = window.setTimeout(() => { fin = prepareSol(st.focus); }, 1500); return () => { window.clearTimeout(t); fin?.(); }; }, [st.focus, st.flying, st.pilote, land]);
  // Aucun nom ne s'affiche sous les liens du haut, quelle que soit leur longueur.
  const liens = useRef<HTMLDivElement>(null);
  const [tous, setTous] = useState(false);
  useEffect(() => { const e = liens.current; const d = e?.lastElementChild; if (eng.current) eng.current.tete = e && d ? d.getBoundingClientRect().right - e.parentElement!.getBoundingClientRect().left + 12 : 0; });
  useEffect(() => { const m = eng.current; if (!m) return; m.comparer(duo, vers.current ?? (duo?.includes(m.focus.id) && m.compare ? m.focus.id : undefined), emboite); vers.current = undefined; if (duo && duo.some((i) => LIEU[i].r < 1) && duo.some((i) => LIEU[i].forme === 'trou')) unlock('echelle'); if (duo) setTour(false); }, [duo, emboite]);
  const comparer = (ids: string[], to?: string) => { sfx.warp(); setMenu(false); setCard(false); setPlan(false); setVis(null); if (auto.current) { auto.current = false; setSpeed(1); } vers.current = to; setDuo([...new Set(ids)]); };
  /** Retour au présent après un moment rejoué. */
  const present = () => { const m = eng.current; if (m) { m.fenetre = null; m.day = dayOf(Date.now()); } auto.current = false; setSpeed(1); };
  const rejouer = (lieu: string, q: Moment) => { const m = eng.current; if (!m) return; sfx.warp(); m.viser(null); setPlan(false); setTour(false); setMenu(false); setCard(false); setLand(''); m.moment(lieu, q.a, q.b, q.vue, q.d); auto.current = true; setSpeed(q.v); };
  const finir = () => { sfx.warp(); setMenu(false); setDuo(null); setVue('cote'); };
  const go = (id: string, d?: number, retour?: boolean) => {
    if (duoRef.current) { sfx.warp(); setMenu(false); if (duoRef.current.includes(id)) eng.current?.go(id); else if (mesurable(LIEU[id])) comparer([...duoRef.current, id], id); return; }
    if (!retour && st.focus !== id && passes.current[passes.current.length - 1] !== st.focus) passes.current = [...passes.current.slice(-29), st.focus];
    setPlan(false); sfx.warp(); setTour(false); setVis(null); setMenu(false); setCard(false); const to = LIEU[id].sys; if (LEO(id)) pace(undefined, true); else if (to !== LIEU[st.focus].sys || LEO(st.focus)) pace(to); if (eng.current?.fenetre) present(); eng.current?.go(id, d); };
  const passer = (k: number) => { if (!site) return; const v = SUR[site.monde]; sfx.click(); eng.current?.viser(v[(v.indexOf(site) + k + v.length) % v.length]); };
  const voir = (s: Site) => { if (st.focus === s.monde && !st.flying && !duo) { sfx.click(); setMenu(false); eng.current?.viser(s); return; } go(s.monde); but.current = s; };
  /** Une étape de la visite : on y va, et l'histoire s'affiche en bas. */
  /** Étape où l'on a choisi de repartir : on ne s'y repose pas tout seul. */
  const reparti = useRef('');
  const etape = (v: Visite, i: number) => { const p = v.pas[i]; reparti.current = ''; setLand(''); if (p.quand) rejouer(p.lieu, p.quand); else if (p.site) voir(p.site); else if (p.lieu !== st.focus || st.flying) go(p.lieu); else { eng.current?.viser(null); if (eng.current?.fenetre) present(); eng.current?.go(p.lieu); } setMenu(false); setTour(false); setCard(false); setVis({ v, i }); };
  const finVisite = () => { const v = vis!.v; setVis(null); setLand(''); eng.current?.viser(null); if (faites.includes(v.id)) { sfx.click(); return; } const n = [...faites, v.id]; write('visites', n); addEclats(60); sfx.legend(); unlock('visite'); if (n.length >= 6) unlock('visite6'); if (n.length >= VISITES.length) unlock('visites'); setNote(L('Visite terminée : +60 éclats', 'Tour complete: +60 sparks')); window.setTimeout(() => setNote(''), 5000); };
  useEffect(() => { const p = vis?.v.pas[vis.i]; if (!vis || !p?.sol || land || st.flying || st.focus !== p.lieu || !st.earth || reparti.current === `${vis.v.id}${vis.i}`) return; const t = window.setTimeout(() => (sfx.warp(), setLand(p.lieu)), 1100); return () => window.clearTimeout(t); }, [vis, land, st.flying, st.focus, st.earth > 0]); // eslint-disable-line react-hooks/exhaustive-deps
  // Quand on quitte une visite, le moment rejoué s'arrête.
  const enVisite = useRef(false); useEffect(() => { if (enVisite.current && !vis && eng.current?.fenetre) present(); enVisite.current = !!vis; }, [vis]); // eslint-disable-line react-hooks/exhaustive-deps
  // Pendant qu'on lit une étape, les images de la suivante arrivent.
  useEffect(() => { const p = vis?.v.pas[vis.i + 1]; if (p && !p.sol && !p.quand && !st.flying) eng.current?.annoncer(p.lieu, p.site); }, [vis, st.flying]);
  // Hors visite, le lieu suivant de la liste se prépare aussi, sauf si l'appareil économise ses données.
  useEffect(() => { if (!site || vis || st.flying || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return; const v = SUR[site.monde]; const t = window.setTimeout(() => { const s = v[(v.indexOf(site) + 1) % v.length]; eng.current?.annoncer(s.monde, s); }, 1200); return () => window.clearTimeout(t); }, [site, vis, st.flying]);
  const etapeRef = useRef(etape); etapeRef.current = etape;
  // La voix lit l'étape pendant que la caméra voyage.
  const voix = useVoix(); const [lu, setLu] = useState(''); const ici = vis ? `${vis.v.id}${vis.i}` : '';
  useEffect(() => { if (!vis || !voix) return; setLu(''); const p = vis.v.pas[vis.i]; dire(`${vis.i ? '' : `${vis.v.name}. `}${p.site?.name ?? LIEU[p.lieu].name}. ${p.dit}`, () => setLu(`${vis.v.id}${vis.i}`)); return taire; }, [ici, voix]); // eslint-disable-line react-hooks/exhaustive-deps
  const avant = useRef(voix); useEffect(() => { if (voix && !avant.current) setSuite(true); avant.current = voix; }, [voix]);
  // En lecture automatique, on laisse le temps de lire avant de repartir.
  useEffect(() => { if (!vis || !suite || st.flying || vis.i >= vis.v.pas.length - 1 || (voix && lu !== ici)) return; const t = window.setTimeout(() => etapeRef.current(vis.v, vis.i + 1), voix ? (vis.v.pas[vis.i].quand || vis.v.pas[vis.i].sol ? 5000 : 1800) : (vis.v.pas[vis.i].quand ? 14000 : vis.v.pas[vis.i].sol ? 12000 : 6000) + vis.v.pas[vis.i].dit.length * 45); return () => window.clearTimeout(t); }, [vis, suite, st.flying, voix, lu]);
  const revenir = () => { const id = passes.current.pop(); if (id) go(id, undefined, true); };
  const hasard = () => { const v = LIEUX.filter((x) => visible(x) && x.id !== st.focus && x.forme !== 'fond'); const n = v.filter((x) => !seen.includes(x.id)); const p = n.length ? n : v; go(p[Math.floor(Math.random() * p.length)].id); };
  const whole = (sys: string) => { sfx.warp(); setTour(false); setVis(null); setMenu(false); setCard(false); pace(sys); eng.current?.systeme(sys); };
  // En vol libre, cliquer sur un nom verrouille l'astre au lieu de quitter les commandes.
  goRef.current = (id) => { if (st.pilote) { sfx.click(); eng.current?.verrouille(id); } else go(id); };
  useEffect(() => { const id = eng.current?.focus.id ?? 'terre'; pace(LIEU[id].sys, LEO(id)); const v = VISITES.find((x) => x.id === new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('visite')); if (v) window.setTimeout(() => etapeRef.current(v, 0), 900); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Une nouvelle adresse pendant qu'on est déjà ici (recherche rapide, lien du carnet) : on y va en vol.
  const adresse = useRef<() => void>(() => undefined); const poser = useRef('');
  useEffect(() => { const id = poser.current; if (!id || st.flying || st.focus !== id || !st.earth) return; const t = window.setTimeout(() => { poser.current = ''; sfx.warp(); setLand(id); }, 700); return () => window.clearTimeout(t); }, [st.flying, st.focus, st.earth]);
  adresse.current = () => {
    const p = new URLSearchParams(window.location.hash.split('?')[1] ?? ''); const id = p.get('vers') ?? ''; if (!window.location.hash.startsWith('#/univers') || !LIEU[id] || !visible(LIEU[id])) return;
    setPhoto(false); setLand(''); setDuo(null); duoRef.current = null; if (st.pilote) eng.current?.piloter(false);
    poser.current = p.has('sol') && solide(id) ? id : '';
    const s = poser.current ? undefined : SITES.find((x) => x.k === p.get('site') && x.monde === id); if (s) voir(s); else { eng.current?.viser(null); go(id); }
  };
  useEffect(() => {
    const s = SITES.find((x) => x.k === new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('site')); if (s && s.monde === eng.current?.focus.id) window.setTimeout(() => siteRef.current(s), 900);
    const f = () => adresse.current(); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
  // Le grand recul : de la Terre à l'horizon de l'Univers, en un peu plus d’une minute.
  useEffect(() => {
    if (!tour) return;
    setVis(null);
    const m = eng.current!;
    let id = 0; let t0 = 0; let last = 0;
    if (auto.current) { auto.current = false; m.day = dayOf(Date.now()); setSpeed(1); }
    m.go('terre', 3.4e4);
    const run = (t: number) => {
      id = requestAnimationFrame(run);
      if (!t0) { t0 = t + 4500; last = t; return; }
      const dt = Math.min(0.06, (t - last) / 1000); last = t;
      if (t < t0) return;
      if (m.focus.id === 'terre' && m.target > 5e7) { m.focus = LIEU.soleil; }
      const n = m.target * Math.exp(dt * (m.target > 6e10 && m.target < 1.2e13 ? 1.7 : m.target > 4e17 && m.target < 2e18 ? 0.45 : 0.85));
      m.setD(n);
      if (n >= 1.35e11 * AL) { setTour(false); m.go('fond', n); unlock('recul'); if (!read('vu3d:zoom', false)) { write('vu3d:zoom', true); addEclats(100); setNote(L('Le grand recul est terminé : +100 éclats', 'The great pull-back is complete: +100 sparks')); window.setTimeout(() => setNote(''), 6000); } sfx.legend(); }
    };
    id = requestAnimationFrame(run);
    return () => cancelAnimationFrame(id);
  }, [tour]);
  const prochaine = useMemo(() => { const d = dayOf(Date.now()); return { terre: eclipse(d, 'soleil'), lune: eclipse(d, 'lune') } as Record<string, Eclat>; }, []);
  const l = LIEU[st.focus];
  const a = ASTRE[st.focus];
  const sys = l.sys ? SYS[l.sys] : undefined; const pl = PLANETE[st.focus]; const eg = ENGIN[st.focus];
  // La mission qui mène ici : d'abord une que l'on n'a jamais volée.
  const flownTo = read<Record<string, unknown>>('mis', {}); const ways = l.mine ? [] : MISSIONS.filter((m) => (m.to === l.id || ARRIVEE[m.id] === l.id || (m.sort === 'lune' && l.id === 'lune')) && m.sort !== 'saut' && !(l.id === 'terre')); const way = ways.find((m) => open(m) && !flownTo[m.id]) ?? ways.find((m) => open(m)) ?? ways[0];
  const over = !!sys && l.role !== 'planete' && st.D > l.r * 12;
  const wide = st.D * 0.85;
  /** Le sol remplit l'écran : les textes ont besoin d'un fond plus sombre. */
  const ras = l.forme === 'planete' && st.D < l.r * 1.9 && !st.flying;
  const near = l;
  const home = ['terre', 'soleil', 'voielactee', 'fond'].includes(st.focus);
  /** Largeur du décor : une galaxie lointaine vue de près reste au milieu des grandes structures. */
  const decor = Math.max(st.D, st.earth); const etage = ETAGES.findIndex(([, , , m]) => decor < m);
  /** La vue déborde l'objet visé : le titre, le sous-titre et la phrase du bas parlent alors de l'étage affiché. Un satellite de la Terre garde son nom. */
  const large = !duo && !tour && !site && !vis && !st.pilote && (st.focus === 'fond' ? true : st.focus === 'terre' ? etage > 0 : st.focus === 'voielactee' ? st.flying || etage !== 4 : home && st.flying ? true : etage > 0 && st.D > start(l) * 8 && !(sys && st.focus !== 'soleil' && l.sys !== 'soleil' && st.D < sys.far * 30));
  const dite = (large && !home ? decor : st.D) * 0.85;
  const say = useMemo(() => REPERES.find(([k]) => dite < k * 2.2)?.[1] ?? REPERES[REPERES.length - 1][1], [dite]);
  const nom = large ? ETAGES[etage][0] : l.name;
  const slide = (Math.log(Math.max(0.003, st.D)) - LO) / (HI - LO);
  const eloigne = (x: Lieu) => { const m = eng.current; if (!m || m.compare) return x.sky ? x.sky[2] * AL : 0; const [p, e] = [m.ou(x.id), m.ou('terre')]; return Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]); };
  const cherche = fold(q);
  const sites = menu && q.trim().length > 1 ? SITES.filter((s) => pli(s.name).includes(cherche) || pli(LIEU[s.monde].name) === cherche).slice(0, 15) : [];
  const list = useMemo(() => { const list = (!menu ? [] : q ? LIEUX.filter((x) => x.both.some((n) => pli(n).includes(cherche)) || accord(autres(x.id), q) < 9 || (q.trim().length > 3 && pli(mots(x)).includes(cherche))) : LIEUX.filter((x) => (tab === 'fav' ? favs.includes(x.id) : tab === 'sol' ? solide(x.id) : x.rayon === tab))).filter((x) => visible(x) && (!duo || mesurable(x)));
  if (q) { const d = new Map(list.map((x) => [x.id, accord([...x.both, ...autres(x.id)], q)])); list.sort((x, y) => d.get(x.id)! - d.get(y.id)!); }
  else if (menu && tri === 'pres') { const d = new Map(list.map((x) => [x.id, eloigne(x)])); list.sort((x, y) => d.get(x.id)! - d.get(y.id)!); } else if (menu && tri === 'grand') list.sort((x, y) => y.r - x.r);
  if (!q && tab === 'sol') list.sort((x, y) => rang(x) - rang(y) || (tri === 'nous' && aBase(x.id) ? (MONDES as string[]).indexOf(x.id) - (MONDES as string[]).indexOf(y.id) : 0));
    return list; }, [menu, q, tab, tri, favs, duo]); // eslint-disable-line react-hooks/exhaustive-deps
  // La liste se remplit au fil du défilement : ouvrir le menu ne fige plus l'image.
  const [montre, setMontre] = useState(24); useEffect(() => setMontre(24), [menu, q, tab, tri]);
  // Les plus proches voisins du lieu où l'on est.
  const voisins = useMemo(() => { const m = eng.current; if (!m || duo || st.flying || st.pilote) return []; const c = m.ou(st.focus); return LIEUX.filter((x) => x.id !== st.focus && x.forme !== 'fond' && x.id !== 'voielactee' && visible(x) && !(x.role === 'planete' && x.sys !== l.sys)).map((x) => { const p = m.ou(x.id); return { x, d: Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) }; }).sort((a, b) => a.d - b.d).slice(0, 4); }, [st.focus, st.flying, st.pilote, duo]); // eslint-disable-line react-hooks/exhaustive-deps
  if (fail) return <section className="mx-auto max-w-2xl px-4 py-24 text-center"><h1 className="text-4xl">{L('La 3D n’est pas disponible ici', '3D isn’t available here')}</h1><p className="mt-3 text-xl">{L('Active l’accélération graphique du navigateur, ou essaie sur un autre appareil. L’atlas montre les mêmes astres en photo.', 'Turn on your browser’s graphics acceleration, or try another device. The atlas shows the same objects as photos.')}</p><a href="#/voyage" className="ap-btn mt-6">{L('Ouvrir l’atlas', 'Open the atlas')}</a></section>;
  // Le bandeau du bas : ce que l’on voit, ce qui est tout près, et l’objectif en cours.
  const ligneVoisins = !site && !vis && !duo && !tour && !menu && !st.pilote && !st.flying && !eng.current?.fenetre && (passes.current.length > 0 || voisins.length > 0) && !(st.focus === 'fond') && <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[15px]" data-testid="u-voisins">{passes.current.length > 0 && <button className="pointer-events-auto inline-flex items-center gap-1 font-semibold text-soleil hover:underline" onClick={revenir} data-testid="u-retour"><ArrowLeft className="h-4 w-4" /> {LIEU[passes.current[passes.current.length - 1]].name}</button>}{voisins.length > 0 && st.D < Math.max(l.r * 60, voisins[0].d * 60) && <span className="text-papier/75">{L('Tout près :', 'Close by:')}</span>}{st.D < Math.max(l.r * 60, (voisins[0]?.d ?? 0) * 60) && voisins.map(({ x, d }) => <button key={x.id} className="pointer-events-auto hover:text-soleil" onClick={() => go(x.id)} title={L(`À ${length(d)} d’ici`, `${length(d)} from here`)}>{x.name}</button>)}</p>;
  const ligneDit = !site && !vis && !duo && (home || large || tour || (!!eng.current?.fenetre && !!prochaine[st.focus])) && !(st.focus === 'soleil' && !large && wide < 1.2e8) && !menu && !st.pilote && <p className="text-base leading-snug" aria-live="polite" data-testid="u-dit">{eng.current?.fenetre && prochaine[st.focus] ? annonce(prochaine[st.focus]!) : say}</p>;
  const ligneDefi = defi && !site && !vis && !duo && !eng.current?.fenetre && !menu && !tour && !st.pilote && !st.flying && <p className="text-[15px] leading-snug" data-testid="u-defi"><b>{L('Défi :', 'Challenge:')}</b> {indice(defi).fait} <span className="text-papier/80">({indice(defi).genre}, {indice(defi).loin})</span> <button className="pointer-events-auto font-semibold text-soleil hover:underline" onClick={() => (sfx.click(), write('defi', ''))}>{L('Abandonner', 'Give up')}</button></p>;
  const ligneJour = !defi && !site && !vis && !duo && !home && !large && !sys && !got && !eng.current?.fenetre && !menu && !tour && !st.pilote && <p className="text-[15px]">{L('Observation du jour :', 'Observation of the day:')} <button className="pointer-events-auto font-semibold text-soleil hover:underline" onClick={() => go(aim.id)}>{aim.name}</button></p>;
  // Les actions du lieu : les premières restent en vue, les autres attendent dans le tiroir.
  const aFiche = !st.flying && !tour && (a || pl || eg || l.fact) && <button className="ap-puce" onClick={() => (sfx.click(), setCard(true))} data-testid="u-fiche"><Info className="h-5 w-5" /> {pl ? L('Fiche de la planète', 'About this planet') : eg ? L('Fiche de l’engin', 'About this craft') : L('Photo et explications', 'Photo and explanation')}</button>;
  const aSol = !st.flying && !tour && !duo && !over && solide(st.focus) && <button className="ap-puce" onClick={() => (sfx.warp(), setMenu(false), setLand(st.focus))} data-testid="u-sol"><Footprints className="h-5 w-5" /> {L('Se poser', 'Land')}</button>;
  const aRadar = st.focus === 'venus' && !st.flying && !tour && !duo && !over && <button className="ap-puce" onClick={() => { const m = eng.current!; m.radar = !m.radar; if (!m.radar) m.viser(null); setSous(m.radar ? 'attente' : 'nuages'); sfx.warp(); }} aria-pressed={sous === 'surface' || sous === 'attente'} data-testid="u-radar">{sous === 'surface' ? <Cloud className="h-5 w-5" /> : <CloudOff className={`h-5 w-5 ${sous === 'attente' ? 'motion-safe:animate-pulse' : ''}`} />} {sous === 'surface' ? L('Remettre les nuages', 'Bring the clouds back') : sous === 'attente' ? L('On traverse les nuages…', 'Going through the clouds…') : sous === 'panne' ? L('Images radar injoignables, réessayer', 'Radar images unreachable, try again') : L('Voir sous les nuages', 'See beneath the clouds')}</button>;
  const aSites = !st.flying && !tour && !duo && !over && SUR[st.focus] && !site && <button className="ap-puce" onClick={() => (sfx.click(), setMenu(false), eng.current?.viser(SUR[st.focus][0]))} data-testid="u-sites"><MapPin className="h-5 w-5" /> {SUR[st.focus].length > 1 ? L(`${SUR[st.focus].length} endroits à voir`, `${SUR[st.focus].length} places to see`) : SUR[st.focus][0].name}</button>;
  const aTailles = !st.flying && !tour && !duo && !over && mesurable(l) && <button className="ap-puce" onClick={() => comparer(famille(l), st.focus)} data-testid="u-tailles"><Scaling className="h-5 w-5" /> {L('Comparer sa taille', 'Compare its size')}</button>;
  const aOptique = !st.flying && !tour && !duo && LIEU[st.focus].forme === 'trou' && LIEU[st.focus].hot && <Optique key={st.focus} id={st.focus} moteur={() => eng.current} />;
  const aLab = !st.flying && !tour && !duo && !over && a && <a href={`#/lab?cible=${a.id}`} className="ap-puce" onClick={() => sfx.click()} data-testid="u-lab"><FlaskConical className="h-5 w-5" /> {L('Analyser au labo', 'Analyse in the lab')}</a>;
  const aPassage = eng.current && !st.flying && !tour && !duo && COMETES[st.focus] && LIEU[st.focus].orbe && <button className="ap-puce" onClick={() => { const m = eng.current!; sfx.warp(); m.day = m.passage(st.focus) - 30; auto.current = true; setSpeed(86_400); m.go(st.focus, 2.1e8); }} data-testid="u-passage"><Sun className="h-5 w-5" /> {L(`Voir son passage de ${dateOf(eng.current!.passage(st.focus)).getFullYear()}`, `See its ${dateOf(eng.current!.passage(st.focus)).getFullYear()} flyby of the Sun`)}</button>;
  const aEclipse = !st.flying && !tour && !duo && !vis && !site && (st.focus === 'terre' || st.focus === 'lune') && prochaine[st.focus] && <button className="ap-puce" onClick={() => { const e = prochaine[st.focus as 'terre']!; if (eng.current?.fenetre) { sfx.click(); present(); return; } rejouer(st.focus, { a: e.d - 0.09 * (e.sorte === 'lune' ? 1.45 : 1), b: e.d + 0.09 * (e.sorte === 'lune' ? 1.45 : 1), vue: e.sorte === 'lune' ? 'terre' : 'ombre', v: 800 }); }} data-testid="u-eclipse"><Eclipse className="h-5 w-5" /> {eng.current?.fenetre ? L('Revenir à maintenant', 'Back to now') : L(`Voir l’éclipse du ${jourDe(prochaine[st.focus]!.d)}`, `See the ${jourDe(prochaine[st.focus]!.d)} eclipse`)}</button>;
  const aMission = !st.flying && !tour && !duo && way && <a href={open(way) ? `#/fusee?m=${way.id}` : '#/fusee'} className="ap-puce" onClick={() => sfx.click()} data-testid="u-mission"><Rocket className="h-5 w-5" /> {l.forme === 'engin' ? L('Voler cette mission', 'Fly this mission') : L('Y envoyer une mission', 'Send a mission there')}</a>;
  return (
    <div ref={box} className="ap-scene relative h-[calc(100dvh-65px)] min-h-[460px] w-full select-none overflow-hidden bg-black text-papier" {...(photo ? { 'data-photo': '' } : {})} data-testid="univers" data-focus={st.focus} data-flying={st.flying}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" aria-label={L('Carte de l’Univers en trois dimensions', 'Three-dimensional map of the Universe')} />
      {!st.pret && <p className="pointer-events-none absolute inset-0 grid place-items-center text-xl" role="status" data-testid="u-attente">{L('La vue se prépare…', 'Preparing the view…')}</p>}
      {/* Pendant un moment rejoué, rien ne passe devant le spectacle. */}
      <div className={`transition-opacity duration-500 ${eng.current?.fenetre ? 'opacity-0 [&_button]:!pointer-events-none' : ''}`}><Noms boite={lab} onLieu={goRef} onSite={siteRef} /></div>
      <div className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-black/85 via-black/60 to-transparent transition-opacity duration-700 ${ras ? '' : 'opacity-0'}`} />
      <div className={`pointer-events-none absolute inset-y-0 right-0 hidden w-60 bg-gradient-to-l from-black/65 to-transparent transition-opacity duration-700 md:block ${ras && !duo && !tour && !st.pilote ? '' : 'opacity-0'}`} />
      <div className="pointer-events-none absolute left-0 top-0 w-full bg-gradient-to-b from-black/75 to-transparent px-4 pb-10 pt-4 [text-shadow:0_1px_4px_rgb(0_0_0/.8)] sm:px-6">
        <h1 className={`flex min-h-[38px] flex-wrap items-center gap-x-2 pr-44 leading-none sm:block sm:min-h-0 sm:pr-80 sm:text-[2rem] sm:leading-tight ${nom.length > 11 ? 'text-xl' : nom.length > 8 ? 'text-2xl' : 'text-3xl'}`} data-testid="u-nom">{tour ? L('Le grand recul', 'The great pull-back') : large ? nom : over ? <>{L('Système ', '')}<span className="whitespace-nowrap">{sys.name.replace(/ A$/, '')}</span>{L('', ' system')}</> : l.name}</h1>
        <p className="mt-0.5 max-w-3xl text-base leading-snug text-papier/90 sm:pr-72">{duo ? L(`Diamètre : ${length(l.r * 2)}. Tout est à la même échelle.`, `Diameter: ${length(l.r * 2)}. Everything is at the same scale.`) : tour ? L('Tout est à l’échelle, avec les vraies positions.', 'Everything is to scale, in its real position.') : large ? <span data-testid="u-autour">{AUTOUR[etage]}{!home && <span className="text-papier/75"> {L(`Au centre de la vue : ${l.name}.`, `At the centre of the view: ${l.name}.`)}</span>}</span> : st.focus === 'fond' ? L('La limite de l’Univers observable', 'The edge of the observable Universe') : st.focus === 'terre' ? L('Tu es ici', 'You are here') : st.flying ? L('En route…', 'On the way…') : LEO(st.focus) ? L(`À ${num(Math.round((st.earth - 6371) / 10) * 10)} km au-dessus du sol. Un tour du monde en une heure et demie.`, `${num(Math.round((st.earth - 6371) / 10) * 10)} km above the ground. Once around the world every hour and a half.`) : !st.earth ? '…' : <>{L(`À ${loin(st.earth)} de la Terre.`, `${loin(st.earth)} from Earth.`)} {st.cache ? <span className="text-papier/75" data-testid="u-ombre">{L(`En ce moment, l’ombre ${st.cache === 'terre' ? 'de la Terre' : `de ${LIEU[st.cache].name}`} cache le Soleil ici.`, `Right now, the shadow of ${LIEU[st.cache].name} hides the Sun here.`)}</span> : st.earth < 1.3e10 * AL && <span className="text-papier/75">{L(`La lumière met ${trajet(st.earth)} à faire le trajet.`, `Light takes ${trajet(st.earth)} to make the trip.`)}</span>}</>}</p>
        {!tour && !duo && !st.flying && sonLieu !== 'vide' && sonLieu !== 'cosmos' && airWanted() && <Spectre />}
        <div ref={liens} className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {aFiche}{aSol}{aRadar}{aSites}{aOptique}{eng.current?.fenetre && aEclipse}
          {(aTailles || aLab || aPassage || aMission || (aEclipse && !eng.current?.fenetre)) && <Tiroir id="u-plus">{aTailles}{aLab}{!eng.current?.fenetre && aEclipse}{aPassage}{aMission}</Tiroir>}
        </div>
      </div>
      {photo && <Photo nom={l.name} cible={() => cv.current} rendre={(w) => eng.current?.photo(w) ?? null} champ={(k) => eng.current?.objectif(k)} halo={(k) => eng.current?.debord(k)} onClose={() => setPhoto(false)} />}
      <div className="absolute right-3 top-3 flex items-center gap-1.5 sm:right-5 sm:top-4">
        {!duo && !tour && <button className="ap-puce !p-2" onClick={filtrer} aria-label={noms === 'auto' ? L('Noms : les principaux', 'Names: main ones') : noms === 'tous' ? L('Noms : tous', 'Names: all') : L('Noms : masqués', 'Names: hidden')} title={noms === 'auto' ? L('Noms : les principaux, plus nombreux de près', 'Names: main ones, more when close') : noms === 'tous' ? L('Noms : tous', 'Names: all') : L('Noms : masqués', 'Names: hidden')} data-testid="u-noms" data-noms={noms}>{noms === 'tous' ? <Tags className="h-5 w-5" /> : <Tag className={`h-5 w-5 ${noms === 'aucun' ? 'opacity-40' : ''}`} />}<span className="hidden lg:inline">{noms === 'auto' ? L('Principaux', 'Main') : noms === 'tous' ? L('Tous', 'All') : L('Masqués', 'Hidden')}</span></button>}
        {!duo && <button className="ap-puce !p-2" onClick={() => (sfx.click(), setMenu(false), setTour(false), setPlan(true))} data-testid="u-plan" aria-label={L('Carte', 'Map')} title={L('Carte', 'Map')}><Plan className="h-5 w-5" /></button>}
        <button className="ap-puce hidden !p-2 sm:inline-flex" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.(); }} aria-label={full ? L('Quitter le plein écran', 'Leave full screen') : L('Plein écran', 'Full screen')} title={full ? L('Quitter le plein écran', 'Leave full screen') : L('Plein écran', 'Full screen')}>{full ? <Shrink className="h-5 w-5" /> : <Expand className="h-5 w-5" />}</button>
        <button className="ap-btn !px-3.5 !py-1.5 !text-base" onClick={() => (sfx.click(), setMenu(!menu))} aria-expanded={menu} data-testid="u-menu"><Compass className="h-5 w-5" /> <span>{duo ? L('Choisir', 'Pick') : L('Où aller', 'Go to')}</span></button>
      </div>
      {menu && duo && <Choix ids={duo} visible={visible} onOk={(v) => comparer(v)} onClose={() => (sfx.click(), setMenu(false))} />}
      {menu && !duo && (
        <div className="ap-sheet ap-fenetre absolute inset-x-3 bottom-3 top-16 z-10 flex flex-col p-4 sm:left-auto sm:right-5 sm:w-[416px]" data-testid="u-liste">
          <div className="flex items-center gap-2"><label className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-encre-2" aria-hidden /><input className="ap-input !py-2 !pl-10 !pr-3 !text-base" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Chercher un astre', 'Search for an object')} aria-label={L('Chercher un astre', 'Search for an object')} /></label><button className="shrink-0 p-2" onClick={() => setMenu(false)} aria-label={L('Fermer', 'Close')}><X className="h-5 w-5" /></button></div>
          <div className="min-h-0 flex-1 overflow-y-auto" onScroll={(e) => { const c = e.currentTarget; if (montre < 999 && c.scrollHeight - c.scrollTop - c.clientHeight < 1400) setMontre(montre + 24); }}>
          {!q && !duo && <div className="mt-3 flex gap-1 overflow-x-auto pb-1 ap-file md:hidden">{ETAGES.map(([n, id, d], i) => <button key={n} onClick={() => go(id, d)} aria-pressed={i === etage} className="ap-onglet shrink-0 !px-2.5 !py-1 !text-[15px]">{n}</button>)}</div>}
          {!q && <div className="ap-file mt-3 flex gap-1.5 overflow-x-auto sm:flex-wrap">{[...(duo ? [] : [{ id: 'visites' as const, name: L('Visites guidées', 'Guided tours') }]), { id: 'sol' as const, name: L('Où se poser', 'Places to land') }, ...RAYONS, ...(favs.length ? [{ id: 'fav' as const, name: L('Mes favoris', 'My favourites') }] : [])].map((r) => <button key={r.id} aria-pressed={tab === r.id} onClick={() => (sfx.click(), setTab(r.id))} className="ap-onglet shrink-0 !px-2.5 !py-1 !text-[15px]">{r.name}</button>)}</div>}
          {!q && !duo && tab === 'visites' ? <ul className="mt-2" data-testid="u-visites">
            {VISITES.map((v) => <li key={v.id}><button onClick={() => etape(v, 0)} className="flex w-full items-center gap-3 rounded px-2 py-2 text-left hover:bg-papier/[.07]" data-testid="u-visite" data-id={v.id}><Vignette l={LIEU[v.tete]} className="h-12 w-12" /><span className="min-w-0 flex-1 leading-tight"><span className={`block text-[17px] font-medium leading-tight ${faites.includes(v.id) ? 'text-canard' : ''}`}>{v.name}</span><span className="block text-[15px] tabular-nums text-encre-2">{v.dit} {L(`${v.pas.length} étapes.`, `${v.pas.length} stops.`)}</span></span></button></li>)}
            <li><button onClick={() => (sfx.warp(), setMenu(false), setTour(true))} className="flex w-full items-center gap-3 rounded px-2 py-2 text-left hover:bg-papier/[.07]" data-testid="u-recul"><Vignette l={LIEU.terre} className="h-12 w-12" /><span className="min-w-0 flex-1 leading-tight"><span className="block text-[17px] font-medium leading-tight">{L('Le grand recul', 'The great pull-back')}</span><span className="block text-[15px] tabular-nums text-encre-2">{L('De la Terre à la limite de l’Univers, d’une seule traite, en un peu plus d’une minute.', 'From Earth to the edge of the Universe in a single shot, in a little over a minute.')}</span></span></button></li>
          </ul> : <>
          <div className="mt-3 flex items-center gap-2 text-[15px]"><label className="flex items-center gap-2 text-encre-2">{L('Trier', 'Sort')}<select value={tri} onChange={(e) => (sfx.click(), setTri(e.target.value as Tri))} className="rounded-md border border-papier/15 bg-nuit px-2 py-1 text-encre" data-testid="u-tri"><option value="nous">{L('Notre choix', 'Our pick')}</option><option value="pres">{L('Les plus proches', 'Nearest first')}</option><option value="grand">{L('Les plus grands', 'Largest first')}</option></select></label>{!duo && <button onClick={hasard} className="ml-auto flex items-center gap-1.5 rounded px-2 py-1 font-semibold text-soleil hover:bg-papier/[.07]" data-testid="u-hasard"><Dices className="h-5 w-5" /> {L('Au hasard', 'Surprise me')}</button>}</div>
          {q && !duo && sites.length > 0 && <ul className="mt-2 border-b border-papier/10 pb-2">{sites.map((s) => <li key={s.k}><button onClick={() => voir(s)} onPointerEnter={() => eng.current?.annoncer(s.monde, s)} className="flex w-full items-baseline gap-3 rounded px-2 py-1.5 text-left hover:bg-papier/[.07]" data-testid="u-site-lien"><MapPin className="h-4 w-4 shrink-0 translate-y-0.5 text-soleil" /><span className="flex-1 text-lg leading-tight">{s.name}</span><span className="text-[15px] tabular-nums text-encre-2">{LIEU[s.monde].name}</span></button></li>)}</ul>}
          <ul className="mt-2">{!q && !duo && tab === 'exo' && tri === 'nous' ? SYSTEMES.slice(0, montre).map((s) => <li key={s.id} className="border-b border-papier/10 py-2.5 last:border-0" data-testid="u-sys"><button onClick={() => whole(s.id)} className="flex w-full items-baseline gap-3 rounded px-2 py-1 text-left hover:bg-papier/[.07]" data-id={s.id}><span className="flex-1 text-lg font-semibold leading-tight">{s.name}</span><span className="text-[15px] tabular-nums text-encre-2">{length(s.d * AL)}</span></button><div className="flex flex-wrap gap-x-1 px-1">{s.planets.map((p) => <button key={p.id} onClick={() => go(p.id)} className={`rounded px-1.5 py-0.5 text-base hover:bg-papier/[.07] ${seen.includes(p.id) ? 'text-canard' : ''}`} data-testid="u-lieu" data-id={p.id}>{p.name}</button>)}</div></li>) : list.slice(0, montre).map((x) => <li key={x.id} className="flex items-center"><button onClick={() => go(x.id)} className="flex min-w-0 flex-1 items-center gap-3 rounded px-2 py-1.5 text-left hover:bg-papier/[.07]" data-testid="u-lieu" data-id={x.id}><Vignette l={x} className="h-10 w-10" /><span className="min-w-0 flex-1 leading-tight"><span className={`block text-[17px] font-medium leading-tight ${seen.includes(x.id) ? 'text-canard' : ''}`}>{x.name}</span><span className="block text-[15px] tabular-nums text-encre-2">{duo || tri === 'grand' ? L(`Diamètre : ${length(x.r * 2)}`, `Diameter: ${length(x.r * 2)}`) : x.id === 'terre' ? L('Tu es ici', 'You are here') : L(`À ${loin(eloigne(x))}`, `${loin(eloigne(x))} away`)}</span>{!q && tab === 'sol' && (aBase(x.id) || x.id in CONDUIT) && <span className="mt-0.5 flex gap-3 text-[14px] text-soleil">{aBase(x.id) && <span className="flex items-center gap-1" data-testid="u-signe-base"><Warehouse className="h-3.5 w-3.5" aria-hidden /> {L('Base', 'Base')}</span>}{x.id in CONDUIT && <span className="flex items-center gap-1" data-testid="u-signe-vehicule"><Car className="h-3.5 w-3.5" aria-hidden /> {L('Véhicule', 'Vehicle')}</span>}</span>}</span></button>{!duo && <button onClick={() => (sfx.click(), write('favs3d', favs.includes(x.id) ? favs.filter((f) => f !== x.id) : [...favs, x.id]))} aria-pressed={favs.includes(x.id)} className={`p-2 ${favs.includes(x.id) ? 'text-soleil' : 'text-papier/25 hover:text-papier/70'}`} aria-label={L(`Garder ${x.name} en favori`, `Keep ${x.name} as a favourite`)} data-testid="u-fav"><Star className="h-[18px] w-[18px]" strokeWidth={1.75} fill={favs.includes(x.id) ? 'currentColor' : 'none'} /></button>}</li>)}{!list.length && <li className="p-2 text-lg">{L('Rien à ce nom. Essaie « noir » ou « Orion ».', 'Nothing by that name. Try “hole” or “Orion”.')}</li>}</ul>
          </>}
          </div>
          <Bar k={vus / LIEUX.filter(visible).length} className="mt-3" /><p className="pt-2 text-[15px] leading-snug text-encre-2">{L(`${vus} ${vus > 1 ? 'lieux visités' : 'lieu visité'} sur ${LIEUX.filter(visible).length}. Chaque nouveau lieu rapporte 5 éclats.`, `${vus} of ${LIEUX.filter(visible).length} places visited. Each new one earns 5 sparks.`)}</p>
        </div>
      )}
      {note && <p className="ap-pop absolute left-1/2 top-24 z-20 w-max max-w-[92vw] -translate-x-1/2 text-center rounded bg-soleil px-5 py-2.5 text-lg font-semibold text-nuit" role="status">{note}</p>}
      <div ref={foot} className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-14 sm:px-6">
        {vis && !menu && !tour && !duo && !st.pilote && <div className="pointer-events-auto mb-3 max-w-xl rounded-lg bg-black/75 p-4 backdrop-blur-sm" data-testid="u-etape">
          <div className="flex items-start gap-3"><p className="flex-1 text-base leading-tight text-papier/80">{vis.v.name}</p><button className="-mr-1 -mt-1 shrink-0 p-1 hover:text-soleil" onClick={() => (sfx.click(), setVis(null))} aria-label={L('Quitter la visite', 'Leave the tour')}><X className="h-5 w-5" /></button></div>
          <h2 className="mt-1 text-xl leading-tight">{vis.v.pas[vis.i].site?.name ?? LIEU[vis.v.pas[vis.i].lieu].name}</h2>
          <p className="mt-1 text-base leading-snug sm:text-lg" aria-live="polite">{vis.v.pas[vis.i].dit}</p>
          <div className="mt-3 flex gap-1" aria-hidden>{vis.v.pas.map((_, i) => <button key={i} tabIndex={-1} onClick={() => etape(vis.v, i)} className="group flex-1 py-1.5"><i className={`block h-1 rounded-full transition-colors ${i <= vis.i ? 'bg-soleil' : 'bg-papier/25 group-hover:bg-papier/60'}`} /></button>)}</div>
          <div className="mt-1.5 flex items-center gap-2 text-base"><button className="ap-ghost !p-1.5" disabled={!vis.i} onClick={() => etape(vis.v, vis.i - 1)} aria-label={L('Étape précédente', 'Previous stop')}><ArrowLeft className="h-5 w-5" /></button><button className="ap-ghost !p-1.5" onClick={() => (sfx.click(), setSuite(!suite))} aria-pressed={suite} aria-label={suite ? L('Arrêter la lecture automatique', 'Stop autoplay') : L('Lecture automatique', 'Autoplay')} data-testid="u-lecture">{suite ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button><Ecouter /><span className="flex-1 text-papier/80">{L(`Étape ${vis.i + 1} sur ${vis.v.pas.length}`, `Stop ${vis.i + 1} of ${vis.v.pas.length}`)}</span>{vis.i < vis.v.pas.length - 1 ? <button className="ap-btn !px-4 !py-1.5 !text-base" onClick={() => etape(vis.v, vis.i + 1)} data-testid="u-etape-suivante">{L('Suivant', 'Next')}</button> : <button className="ap-btn !px-4 !py-1.5 !text-base" onClick={finVisite} data-testid="u-etape-fin">{L('Terminer', 'Finish')}</button>}</div>
        </div>}
        {site && !vis && !menu && !tour && !st.pilote && <div className="pointer-events-auto mb-3 max-w-xl rounded-lg bg-black/70 p-4 backdrop-blur-sm" data-testid="u-site"><div className="flex items-start gap-3"><h2 className="flex-1 text-xl leading-tight">{site.name}</h2><button className="-mr-1 -mt-1 shrink-0 p-1 hover:text-soleil" onClick={() => (sfx.click(), eng.current?.viser(null))} aria-label={L('Fermer', 'Close')}><X className="h-5 w-5" /></button></div><p className="mt-1 text-base leading-snug sm:text-lg" aria-live="polite">{site.fact}</p>{/ Base$/.test(site.k) && <button className="ap-btn mt-3 !px-4 !py-2 !text-base" onClick={() => { sfx.click(); window.location.hash = `/base?monde=${site.monde}`; }} data-testid="u-base"><Warehouse className="h-5 w-5" /> {L('Entrer dans la base', 'Enter the base')}</button>}{/ Base$/.test(site.k) && solide(site.monde) && <button className="ap-btn2 ml-2 mt-3 !px-4 !py-2 !text-base" onClick={() => { sfx.warp(); setMenu(false); setLand(site.monde); }} data-testid="u-base-sol"><Footprints className="h-5 w-5" /> {L('Se poser à côté', 'Land beside it')}</button>}{SUR[site.monde].length > 1 && <div className="mt-2 flex items-center gap-2 text-base"><button className="ap-ghost !p-1.5" onClick={() => passer(-1)} aria-label={L('Endroit précédent', 'Previous place')}><ArrowLeft className="h-5 w-5" /></button><button className="ap-ghost !p-1.5" onClick={() => passer(1)} aria-label={L('Endroit suivant', 'Next place')} data-testid="u-suivant"><ArrowRight className="h-5 w-5" /></button><span className="flex-1 text-papier/80">{SUR[site.monde].indexOf(site) + 1} / {SUR[site.monde].length}</span>{SUR[site.monde].length > 5 && <button className="ap-ghost !px-3 !py-1.5 !text-base" onClick={() => (sfx.click(), setTous(!tous))} aria-expanded={tous} data-testid="u-tous">{tous ? L('Fermer la liste', 'Close the list') : L('Voir la liste', 'See the list')}</button>}</div>}{tous && SUR[site.monde].length > 5 && <ul className="mt-3 grid max-h-[30vh] grid-cols-2 gap-x-3 overflow-y-auto border-t border-papier/20 pt-2 text-base leading-tight sm:grid-cols-3" data-testid="u-liste-sites">{[...SUR[site.monde]].sort((a, b) => a.name.localeCompare(b.name)).map((s) => <li key={s.k}><button className={`w-full py-1.5 text-left hover:text-soleil ${s === site ? 'font-semibold text-soleil' : ''}`} onClick={() => (sfx.click(), eng.current?.viser(s))}>{s.name}</button></li>)}</ul>}</div>}
        {(ligneDit || ligneVoisins || ligneDefi || ligneJour) && <div className="pointer-events-auto mb-2.5 flex w-fit max-w-2xl items-start gap-2 rounded-lg bg-black/45 py-2 pl-3 pr-1.5 backdrop-blur-sm" data-testid="u-bandeau" data-plie={plie}>
          <div className={`min-w-0 flex-1 ${plie ? 'flex items-center gap-3 overflow-hidden whitespace-nowrap [&>p]:min-w-0 [&>p]:flex-nowrap [&>p]:overflow-hidden [&>p]:text-ellipsis' : 'space-y-1'}`}>{plie ? ligneVoisins || ligneDefi || ligneJour || ligneDit : <>{ligneDit}{ligneVoisins}{ligneDefi}{ligneJour}</>}</div>
          <button className="shrink-0 rounded p-1 text-papier/70 hover:bg-papier/15 hover:text-papier" onClick={() => { sfx.click(); setPlie(!plie); write('bandeau', !plie); }} aria-expanded={!plie} aria-label={plie ? L('Déplier la description', 'Expand the description') : L('Replier la description', 'Collapse the description')} data-testid="u-plier">{plie ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
        </div>}
        {sys && !vis && !duo && !menu && !tour && !st.pilote && <Bande s={sys} at={st.focus} over={over} onAll={() => whole(sys.id)} onGo={go} />}
        {duo && !menu && <div className="mb-4"><Comparer ids={duo} at={st.focus} vue={vue} onVue={setVue} onTout={() => (sfx.warp(), eng.current?.ensemble())} onGo={go} onIds={(v) => comparer(v)} onAdd={() => (sfx.click(), setMenu(true))} onStop={finir} /></div>}
        {st.pilote && eng.current ? <Pilote m={eng.current} st={st} onStop={() => (sfx.click(), eng.current?.piloter(false))} /> : <div className="ap-dock" data-testid="u-dock">
          <div className="flex min-w-[230px] flex-1 items-center gap-1.5">
            <button className="ap-puce !p-1.5" onClick={() => eng.current?.zoom(0.45)} aria-label={L('Se rapprocher', 'Move closer')} title={L('Se rapprocher', 'Move closer')}><Plus className="h-5 w-5" /></button>
            <input type="range" min={0} max={1000} value={Math.round(slide * 1000)} onChange={(e) => { setTour(false); eng.current?.setD(Math.exp(LO + (Number(e.target.value) / 1000) * (HI - LO))); }} className="ap-range w-full min-w-0 flex-1" style={{ '--v': `${slide * 100}%` } as CSSProperties} aria-label={L('Largeur de vue', 'Width of view')} aria-valuetext={st.wide ? loin(st.wide) : undefined} data-testid="u-zoom" />
            <button className="ap-puce !p-1.5" onClick={() => eng.current?.zoom(2.2)} aria-label={L('S’éloigner', 'Move away')} title={L('S’éloigner', 'Move away')}><Minus className="h-5 w-5" /></button>
            <b className="min-w-[6.5rem] text-right text-[15px] font-semibold leading-tight" title={L('Largeur de vue', 'Width of view')} data-testid="u-largeur">{st.wide ? loin(st.wide) : '…'}</b>
          </div>
          <div className={`flex-wrap items-center gap-1 ${vis ? 'hidden sm:flex' : 'flex'}`}>
            {st.D < 1e12 && !tour && !duo && <>
              <hr className="mx-1 hidden h-6 w-px border-0 bg-papier/20 sm:block" />
              <button className="ap-puce !p-1.5" onClick={() => (sfx.click(), setSpeed(speed ? 0 : 1))} aria-label={speed ? L('Mettre en pause', 'Pause') : L('Reprendre', 'Resume')}>{speed ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
              {!eng.current?.fenetre && <label className="leading-tight"><select value={speed} onChange={(e) => (sfx.click(), (auto.current = false), setSpeed(Number(e.target.value)))} className="block rounded bg-black/60 px-1.5 py-1 text-[15px]" aria-label={L('Vitesse du temps', 'Speed of time')} data-testid="u-vitesse">{SPEEDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>}
              <button className="whitespace-nowrap px-1.5 text-left text-[15px] leading-tight hover:text-soleil" onClick={present} title={L('Revenir à maintenant', 'Back to now')} data-testid="u-date">{dateOf(st.day).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}{eng.current?.fenetre && speed < 5000 ? <span className="block tabular-nums text-papier/75">{dateOf(st.day).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</span> : null}</button>
            </>}
            {tour && <button className="ap-puce" onClick={() => (sfx.warp(), setTour(false))}>{L('Arrêter', 'Stop')}</button>}
            {!tour && <hr className="mx-1 hidden h-6 w-px border-0 bg-papier/20 sm:block" />}
            {!duo && !tour && !vis && <button className="ap-puce" onClick={() => (sfx.click(), setQ(''), setTab('visites'), setMenu(true))} aria-label={L('Visites guidées', 'Guided tours')} title={L('Visites guidées', 'Guided tours')} data-testid="u-guide"><Route className="h-5 w-5" /> <span className="hidden lg:inline">{L('Visites', 'Tours')}</span></button>}
            {!tour && !duo && !st.flying && st.focus !== 'fond' && <button className="ap-puce" onClick={() => (sfx.warp(), setMenu(false), eng.current?.piloter(true))} data-testid="u-piloter"><Gamepad2 className="h-5 w-5" /> {L('Piloter', 'Fly')}</button>}
            {!tour && !st.flying && <button className="ap-puce" onClick={() => (sfx.click(), setMenu(false), setPhoto(true))} data-testid="u-photo"><Camera className="h-5 w-5" /> {L('Photo', 'Photo')}</button>}
          </div>
        </div>}
      </div>
      {!duo && !tour && !st.pilote && !menu && <nav className="absolute right-5 top-1/2 hidden -translate-y-[56%] flex-col-reverse items-stretch rounded-lg border border-papier/10 bg-black/45 p-1 backdrop-blur-sm md:flex" aria-label={L('Échelles', 'Scales')} data-testid="u-etages">{ETAGES.map(([n, id, d], i) => <button key={n} onClick={() => go(id, d)} aria-current={i === etage} title={L(`Voyager : ${n}`, `Travel: ${n}`)} className={`group flex items-center justify-end gap-2 rounded px-2 py-1 text-[15px] leading-tight ${i === etage ? 'bg-papier/10 font-semibold text-soleil' : 'text-papier/80 hover:bg-papier/15 hover:text-papier'}`}>{n}<i className={`block h-0.5 shrink-0 rounded-full transition-all ${i === etage ? 'w-5 bg-soleil' : 'w-2.5 bg-papier/50 group-hover:w-4'}`} /></button>)}</nav>}
      {plan && eng.current && <Carte ou={(id) => eng.current!.ou(id)} at={st.focus} vus={seen} visible={visible} onGo={(id) => go(id)} onCompare={(ids) => { const v = ids.filter((i) => mesurable(LIEU[i])); if (v.length) comparer(v.length > 1 ? v : famille(LIEU[v[0]])); }} onClose={() => (sfx.click(), setPlan(false))} />}
      <Muet />
      {land && <Sol key={land} base={!vis && !!site && site.monde === land && / Base$/.test(site.k)} id={land} name={LIEU[land].name} day={st.day} onClose={() => { if (vis) reparti.current = `${vis.v.id}${vis.i}`; setLand(''); }} visite={vis?.v.pas[vis.i].sol ? { nom: vis.v.name, dit: vis.v.pas[vis.i].dit, i: vis.i, n: vis.v.pas.length, avant: () => etape(vis.v, vis.i - 1), apres: () => (vis.i < vis.v.pas.length - 1 ? etape(vis.v, vis.i + 1) : finVisite()) } : undefined} />}
      <Modal open={card} onClose={() => setCard(false)} title={pl ? L('Fiche de la planète', 'About this planet') : eg ? L('Fiche de l’engin', 'About this craft') : L('Photo et explications', 'Photo and explanation')} wide>{pl && <Monde p={pl} />}{eg && <Machine e={eg} away={LEO(eg.id) ? L(`${num(st.earth - 6371)} km d’altitude`, `${num(st.earth - 6371)} km up`) : loin(st.earth)} light={ago(st.earth)} />}{!pl && !eg && (a ? <Fiche id={a.id} /> : <Endroit l={near} away={loin(st.earth)} />)}{!pl && !eg && origine(near) && <p className="mt-4 text-base text-encre-2">{origine(near)}</p>}</Modal>
      <span hidden data-testid="u-min">{closest(l)}</span>
    </div>
  );
}
