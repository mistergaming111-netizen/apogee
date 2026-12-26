import { regardInverse, sens } from '../lib/regard';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, Clapperboard, Eye, EyeOff, Flashlight, Map as Plan, Moon, Navigation, RotateCcw, Sun, Wrench, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Vector3 } from 'three';
import type { Mode } from '../data/modes';
import { atelier, enginDit, useAtelier, type Monde, type Vue } from '../lib/atelier';
import type { Conduite } from '../lib/conduite';
import { Atelier, type Onglet } from '../components/Atelier';
import { Touches } from '../components/Touches';
import { sfx } from '../lib/audio';
import { coupePas, pas as unPas, prepare, retombe } from '../lib/pas';
import { setPlace } from '../lib/music';
import { allege } from '../lib/confort';
import { useChemin } from '../lib/guide';
import { L } from '../lib/i18n';
import { lecteur, useManette, vibre } from '../lib/manette';
import { announce, read, recordResult, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { useHeld } from '../lib/useLoop';
import { Photo } from '../univers/Photo';
import { Bobine, Film } from '../univers/film';
import { Rejeu, type Seance } from '../univers/Rejeu';
import { Reperes, type Repere } from '../univers/Reperes';
import { course, decor, voisine } from '../univers/Sol';
import { Astronaute } from '../univers/astronaute';
import { Engin, Fondu, PORTEE, reculAtelier } from '../univers/engin3d';
import { balise } from '../univers/balise';
import { Marqueur, Propre } from '../univers/Propre';
import { Boost, Invite } from '../univers/HudEngin';
import { Manche } from '../univers/Manche';
import { Pieton } from '../univers/pieton';
import { itineraire, LIEUX, type Etape } from '../univers/rovers';
import { MACHINES } from '../univers/poses';
import { altitude, Terrain } from '../univers/terrain';
import { suisTraces } from '../univers/traces';

const MONDES = [{ id: 'lune', nom: L('Lune', 'Moon') }, { id: 'mars', nom: 'Mars' }];
const TOUCHES = { ArrowUp: 'av', KeyW: 'av', KeyZ: 'av', ArrowDown: 'ar', KeyS: 'ar', ArrowLeft: 'g', KeyA: 'g', KeyQ: 'g', ArrowRight: 'd', KeyD: 'd', Space: 'f', ShiftLeft: 'maj', ShiftRight: 'maj' };
type Held = React.MutableRefObject<Record<string, boolean>>;
/** Pédale ou volant à l'écran : agit tant qu'on appuie. */
const Tenir = ({ k, held, label, children, className = '' }: { k: string; held: Held; label: string; children: ReactNode; className?: string }) => { const off = () => (held.current[k] = false); return <button className={`flex h-16 w-16 select-none items-center justify-center rounded-full border border-papier/40 bg-nuit/55 text-papier [touch-action:none] active:bg-soleil active:text-nuit ${className}`} onPointerDown={(e) => { e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId); held.current[k] = true; }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()} aria-label={label} data-testid={`rv-${k}`}>{children}</button>; };
interface Bord { kmh: number; pente: number; route: number; but: number; cap: number; ici: number; perdu: boolean; /** À quelle distance est le rover quand on en est descendu. */ dist: number; boost: number; phares: boolean }
const duree = (s: number) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

export function Rover({ meta }: { meta: Mode }) {
  const [id, setId] = useState(() => (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('monde') === 'mars' ? 'mars' : 'lune'));
  return <Conduire key={id} id={id} setId={setId} meta={meta} />;
}
function Conduire({ id, setId, meta }: { id: string; setId: (id: string) => void; meta: Mode }) {
  const lieux = LIEUX[id]; const monde = MONDES.find((m) => m.id === id)!;
  const cv = useRef<HTMLDivElement>(null); const pin = useRef<HTMLDivElement>(null); const phare = useRef<HTMLDivElement>(null); const held = useHeld(true, TOUCHES);
  const [ready, setReady] = useState(false); const [fail, setFail] = useState(false); const [photo, setPhoto] = useState(false); const [siege, setSiege] = useState(false); const [but, setBut] = useState(0); const [ici, setIci] = useState(-1); const [aide, setAide] = useState(true); const [fin, setFin] = useState<number | null>(null);
  const [b, setB] = useState<Bord>({ kmh: 0, pente: 0, route: 0, but: 0, cap: 0, ici: -1, perdu: false, dist: 0, boost: 1, phares: false }); const [apied, setApied] = useState(false); const { touche: cle, garage: parc } = useAtelier(); const modele = parc[id as Monde]; const mien = enginDit(modele); const manche = useRef<[number, number]>([0, 0]);
  const [seance, setSeance] = useState<Seance | null>(null); const revoir = (on: boolean) => { api.current?.film(on); setSeance(on ? { k: 0, pause: false } : null); if (!on) unlock('film'); };
  const vue = useRef(false); vue.current = siege; const arret = useRef(false); arret.current = photo; const [propre, setPropre] = useState(false); const nu = useRef(false); nu.current = propre; const cache = (on: boolean) => { sfx.click(); setPropre(on); }; const cible = useRef(0); const api = useRef<{ champ: (k: number) => void; photo: (w: number) => HTMLCanvasElement; toile: HTMLCanvasElement; redresse: () => void; film: (on: boolean) => void; pause: (on: boolean) => void; va: (k: number) => void; nuit: (on: boolean) => void; phares: () => void; ou: () => Repere; bascule: () => void; rappelle: () => void; montre: (quoi: Vue) => void } | null>(null); const [garage, setGarage] = useState<Onglet | ''>(''); const ouvre = (o: Onglet | '') => { sfx.click(); setGarage(o); setAide(false); };
  useChemin('roule', () => api.current?.ou());
  const [nuit, setNuit] = useState(false); const [carte, setCarte] = useState(() => read('carte', false)); const plan = () => { sfx.click(); setCarte(!carte); write('carte', !carte); }; const tombe = () => { sfx.click(); api.current?.nuit(!nuit); setNuit(!nuit); }; const touche = useRef<(k: string) => void>(() => undefined); touche.current = (k) => { if (photo) return; if (propre ? k === 'h' || k === 'escape' : k === 'h' && !garage && !seance) { cache(!propre); return; } if (seance || (propre && !['l', 'v', 'n', cle].includes(k))) return; if (k === 't') ouvre(garage ? '' : 'engin'); if (k === 'escape' && garage) ouvre(''); if (garage) return; if (k === 'c') plan(); if (k === 'n') tombe(); if (k === 'l') { sfx.click(); api.current?.phares(); } if (k === cle) api.current?.bascule(); if (k === 'v') setSiege((v) => !v); if (k === 'r' && apied && b.dist > 60) api.current?.rappelle(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) touche.current(e.key.toLowerCase()); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const mt = useManette(); const tactile = window.matchMedia('(pointer: coarse)').matches;
  useEffect(() => setPlace(id === 'mars' ? 'mars' : 'scaphandre'), [id]);
  useEffect(() => {
    const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; cv.current!.replaceChildren(c); const lieu = decor(id); const { m, sun, wide, S } = lieu; const mince = allege();
    let e: Terrain; try { e = new Terrain(c, m, { dir: S, large: (wide / 2 / 180) * Math.PI, teinte: sun }, mince, true, true, id === 'lune' ? [MACHINES.lune[0]] : []); } catch { setFail(true); return; }
    const finTraces = suisTraces(e, id); const [x0, z0] = [e.x, e.z];
    const etapes: Etape[] = itineraire(id, m, x0, z0, e); const engin = new Engin(e, id); const r = engin.r; engin.pose(x0, z0, Math.atan2(etapes[0].ax - x0, etapes[0].az - z0));
    const astres = voisine(id, lieu); let bord = 0;
    let [raf, last, t, dead] = [0, 0, 0, false]; let sale = true; let fait = 0; let secs = 0; let parti = false; let tire = 0; let stick = 0; let pres = -1; const vers = new Vector3();
    /** À pied : la personne descendue, créée la première fois, et la caméra qui passe de l'un à l'autre. */
    let marcheur: Pieton | null = null; let moi: Astronaute | null = null; let dehors = false; let veut = false; const fondu = new Fondu(); const matiere = id === 'mars' ? 'sable' : 'poudre'; const air = m.air > 0.05; prepare(matiere);
    const nuage = (n: number, u: number) => { const w = marcheur!; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; const k = u * (0.4 + Math.random()); e.grainDe(t, [w.x + Math.sin(a) * 0.12, w.sol + 0.03, w.z + Math.cos(a) * 0.12], [Math.sin(a) * k, k * (0.5 + Math.random() * 0.7), Math.cos(a) * k], Math.min(3, 0.5 + (2.4 * k) / m.g), 0.05); } };
    const descends = () => { veut = false; fondu.lance(e); const neuf = !moi; moi ??= new Astronaute(e); marcheur ??= new Pieton(e, moi, (cote, court) => { unPas(matiere, cote, air, court); nuage(3 + court * 4, 0.4 + court * 0.5); }, (v) => { retombe(matiere, air, v); vibre(0.15 + v * 0.16, 130); nuage(16, 1.1); }); if (!neuf) moi.retire(false); const [x, z] = engin.sortie(); marcheur.arrive(x, z, r.cap, e.yaw); dehors = true; engin.habite(false); setApied(true); setSiege(false); sfx.descend(); vibre(0.3, 90); };
    const monte = () => { if (!marcheur || Math.hypot(marcheur.x - r.x, marcheur.z - r.z) > PORTEE || marcheur.h > 0) return; fondu.lance(e); const w = e.yaw - Math.PI - r.cap; engin.oy = Math.atan2(Math.sin(w), Math.cos(w)); engin.op = 0; dehors = false; moi!.retire(true); coupePas(); engin.habite(true); engin.demarre(); setApied(false); sfx.monte(); vibre(0.3, 90); };
    const bascule = () => { if (film || arret.current || montre) return; if (dehors) monte(); else veut = true; };
    if (import.meta.env.DEV) Object.assign(window, { $sol: e, $rv: r, $et: etapes, $pas: (n: number, k: Record<string, boolean>) => { Object.assign(held.current, k); for (let i = 0; i < n; i++) { avance(1 / 60); camera(1 / 60); } image(1 / 60); } });
    let montre: Vue = ''; let avant: { loin: number; pied: number; base: number } | null = null;
    const camera = (dt: number) => { if (dehors && montre !== 'engin' && montre !== 'arriere') marcheur!.camera(); else if (montre) { engin.siege = false; engin.camera(dt); } else { engin.siege = vue.current; engin.camera(dt); } };
    // Le trajet du rover, puis son film : on prête au rover sa position d'alors, et on lui rend la sienne à la fin.
    const bobine = new Bobine([3, 4, 5]); let film: Film | null = null; let ditF = 0; let garde: { r: Partial<Conduite>; fov: number } | null = null; engin.change = () => bobine.vide();
    const prete = (s: number[]) => { Object.assign(r, { x: s[0], y: s[1], z: s[2], cap: s[3], tangage: s[4], roulis: s[5], tours: s[6], braque: s[7] }); r.roues = s.slice(9); };
    const joue = (dt: number, now: number) => { const f = film!; if (f.neuf || !f.pause) { const va = f.avance(dt); const s = f.sujet(); prete(s); e.jusque = f.instant; if (va) { t += dt; const v = s[8]; r.glisse = 0; engin.poussiere(v, t); engin.sonne(v, v > 0.3 ? 0.7 : 0, 1); } else engin.sonne(0, 0, 1); f.filme(c.clientWidth / Math.max(1, c.clientHeight)); } if (now - ditF > 100) { ditF = now; setSeance({ k: f.duree ? f.p / f.duree : 1, pause: f.pause }); } };
    const projette = (on: boolean) => {
      if (on && !film && !dehors && bobine.route > 5) { garde = { r: { x: r.x, y: r.y, z: r.z, cap: r.cap, tangage: r.tangage, roulis: r.roulis, tours: r.tours, braque: r.braque, roues: [...r.roues], vx: r.vx, vz: r.vz }, fov: e.fov }; film = new Film(bobine, e, 1.7); }
      else if (!on && film) { film = null; e.jusque = 1e9; Object.assign(r, garde!.r); e.fov = garde!.fov; engin.recadre(); }
    };
    const etiquette = () => {
      const n = pin.current; if (!n) return; const g = etapes[cible.current]; if (!g || arret.current || film) { n.style.visibility = 'hidden'; return; }
      const haut = g.loin ? Math.max(1.6, g.r * 1.1) : 7.5; const d = vers.set(g.x - e.x, altitude(m, g.x, g.z, 2) + haut - e.sol - e.haut, g.z - e.z); const w = e.ecran(d.normalize()); if (!w || w[0] < 40 || w[0] > c.clientWidth - 40) { n.style.visibility = 'hidden'; return; } n.style.visibility = 'visible'; n.style.transform = `translate(-50%,-100%) translate(${w[0]}px,${w[0] < 230 ? Math.max(215, w[1]) : Math.max(64, w[1])}px)`;
    };
    // Le jour et la nuit : le Soleil glisse jusqu'à l'heure voulue, et les phares s'allument avant l'horizon.
    const jour = course(S); let [heure, vise] = [jour.h0, jour.h0]; const module0 = e.reperes.slice();
    let noir = false; const tourne = (dt: number) => { if (S.y < 0.12 !== noir) { noir = !noir; engin.allume = noir; } if (Math.abs(vise - heure) > 0.003) { heure += Math.max(-dt * 2.4, Math.min(dt * 2.4, (vise - heure) * (1 - Math.exp(-dt * 3)))); jour.va(heure); e.eclaire(); } };
    const lis = lecteur();
    const avance = (dt: number) => {
      const h = montre ? {} as Record<string, boolean> : held.current; const g = lis(); const un1 = (x: number) => Math.max(-1, Math.min(1, x)); const gaz = un1((h.av ? 1 : 0) - (h.ar ? 1 : 0) + (g ? g.rt - g.lt : 0)); const dir = un1((h.g ? 1 : 0) - (h.d ? 1 : 0) - (g?.x ?? 0));
      if (g) { if (g.presse('haut')) touche.current('l'); if (g.presse('bas')) touche.current('c'); if (g.presse('gauche')) touche.current('t'); if (g.presse('droite')) touche.current('n'); if (g.presse('y')) setSiege((s) => !s); if (g.presse('x')) { if (engin.couche > 1.6) api.current?.redresse(); else bascule(); } stick = g.rx || g.ry ? 1 : 0; if (stick) { const [rx, ry] = [-g.rx * dt * 2.4, g.ry * dt * 1.5 * (regardInverse() ? -1 : 1)]; if (dehors) { marcheur!.yaw += rx; marcheur!.pitch = Math.max(-1.2, Math.min(1.2, marcheur!.pitch + ry)); } else engin.regarde(rx, ry); } } t += dt; if ((gaz || dir) && !parti) { parti = true; setAide(false); } if (parti && fait < etapes.length) secs += dt;
      if (dehors) { const [mx, my] = manche.current; if (engin.roule) engin.finis(dt, t); if (h.f || g?.presse('a')) marcheur!.bondit(); marcheur!.avance(dt, un1((h.av ? 1 : 0) - (h.ar ? 1 : 0) + my + (g?.y ?? 0)), un1((h.d ? 1 : 0) - (h.g ? 1 : 0) + mx + (g?.x ?? 0)), !!h.maj || !!(g && g.rt > 0.4)); return; }
      engin.tenu = !!tire || !!stick; const v = engin.avance(dt, t, veut ? 0 : gaz, dir, veut || !!montre || !!h.f || !!g?.tient('a'), !!h.maj || !!g?.tient('l3')); if (v > 0.1) bobine.note(dt, [r.x, r.y, r.z, r.cap, r.tangage, r.roulis, r.tours, r.braque, v, ...r.roues]); e.instant = bobine.instant; if (veut && v < 0.9) { descends(); return; }
      // Arrivé : il faut être à côté, et presque arrêté.
      let la = -1; etapes.forEach((g, i) => { if (i <= fait && Math.hypot(r.x - g.x, r.z - g.z) < g.pres + (i === pres ? 6 : 0)) la = i === fait || la < 0 ? i : la; });
      if (la === fait && fait < etapes.length && (v < 0.9 || engin.rythme > 1)) { fait++; cible.current = fait; setBut(fait); sfx.discover(); if (fait === etapes.length) finir(); } if (la === fait && fait < etapes.length) la = -1; if (la !== pres) { pres = la; setIci(la); }
    };
    const finir = () => { const cle = `rover:${id}`; const old = read<number>(cle, 0); if (!old || secs < old) write(cle, Math.round(secs)); setFin(secs); recordResult({ mode: 'rover', daily: false, won: true, points: old ? 25 : 80 }); unlock(id === 'mars' ? 'rovermars' : 'roverlune'); announce(L('Traversée terminée', 'Traverse complete'), `${num(r.route / 1000, 2)} km`); };
    const image = (dt = 0) => { engin.place(); const rends = fondu.pose(e, dt); { const etroit = c.clientWidth < 640; e.decale = montre && !etroit ? 194 : 0; e.bas = montre && etroit ? c.clientHeight * 0.24 : 0; } engin.eclaire(dt); e.astres(astres, sun); e.heure = t; e.dessine(t); etiquette(); balise(phare.current, e, dehors && !montre && !film && !arret.current && !nu.current ? r : null, marcheur ?? r); rends(); };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; const dt = Math.min(0.05, vrai / 1000); if (film) { joue(dt, now); e.regle(now, vrai, !film?.pause, true); image(dt); sale = true; return; } if (arret.current) { if (sale || tire) { sale = false; camera(dt); image(dt); } return; }
      if (parti && !dehors) engin.demarre(); avance(dt); tourne(dt); camera(dt); e.regle(now, vrai, Math.abs(r.vx) + Math.abs(r.vz) > 0.05 || !!tire || dehors, true); image(dt); sale = true;
      if (now - bord > 120) { bord = now; const g = etapes[Math.min(cible.current, etapes.length - 1)]; const v = Math.hypot(r.vx, r.vz); const w = marcheur; setB({ kmh: (v * 3.6) / engin.rythme, pente: r.pente, route: r.route, but: Math.hypot(g.x - r.x, g.z - r.z), cap: e.yaw - Math.atan2(-(g.x - e.x), -(g.z - e.z)), ici: pres, perdu: engin.couche > 1.6, boost: engin.boost, phares: engin.allume, dist: dehors && w ? Math.hypot(w.x - r.x, w.z - r.z) : 0 }); }
    };
    api.current = { montre: (quoi) => { if (quoi === montre || film) return; fondu.lance(e); avant ??= { loin: engin.loin, pied: marcheur?.loin ?? 5, base: engin.recul }; montre = quoi; const sur = quoi === 'moi' || quoi === 'dos'; const face = quoi === 'engin' || quoi === 'moi'; engin.oy = quoi ? (face ? 2.5 : 0.6) : 0; engin.op = quoi ? -0.12 : 0; const loin = reculAtelier(c, sur); engin.loin = sur ? 3.8 * loin : quoi ? engin.recul * 0.8 * loin : (avant.loin * engin.recul) / avant.base; engin.recadre(); if (marcheur) { marcheur.yaw = marcheur.cap + (quoi === 'moi' ? 0.35 : quoi === 'dos' ? 2.5 : Math.PI); marcheur.loin = sur ? 2.9 * loin : avant.pied; } if (!quoi) avant = null; }, champ: (k) => { e.focale = k; }, photo: (w) => e.photo(w), toile: c, bascule, rappelle: () => { if (dehors && marcheur) { engin.rappelle(marcheur.x, marcheur.z, e.yaw); engin.habite(false); sfx.scan(); } }, redresse: () => engin.redresse(), film: projette, pause: (on) => { if (film) film.pause = on; }, va: (k) => { if (film) { film.va(k); ditF = 0; } }, nuit: (on) => { vise = on ? 21.5 : jour.h0; }, phares: () => { engin.allume = !engin.allume; }, ou: () => ({ x: dehors ? marcheur!.x : r.x, z: dehors ? marcheur!.z : r.z, regard: e.yaw, nord: jour.nord, m, lieux: [...module0, ...(dehors ? [{ x: r.x, z: r.z, nom: enginDit(atelier().garage[id as Monde]).nom }] : []), ...etapes.map((g, i) => ({ x: g.x, z: g.z, nom: g.nom, but: i === cible.current }))], trajet: bobine.chemin }) };
    let work = window.setTimeout(function debut() { if (dead) return; if (!e.pret()) { work = window.setTimeout(debut, 30); return; } e.taille(); camera(1); image(); setReady(true); raf = requestAnimationFrame(loop); }, 40);
    const ro = new ResizeObserver(() => { if (!e.mort) { e.taille(); sale = true; } }); ro.observe(c);
    const pts = new Map<number, [number, number]>(); let gap = 0;
    const down = (v: PointerEvent) => { c.setPointerCapture(v.pointerId); pts.set(v.pointerId, [v.clientX, v.clientY]); tire = 1; gap = 0; };
    const move = (v: PointerEvent) => { const o = pts.get(v.pointerId); if (!o) return; if (pts.size === 1 && film) { e.yaw += ((v.clientX - o[0]) / e.grain) * sens(v); e.pitch = Math.max(-1.3, Math.min(1.4, e.pitch + ((v.clientY - o[1]) / e.grain) * sens(v))); } else if (pts.size === 1) { const [dx, dy] = [(v.clientX - o[0]) / e.grain, (v.clientY - o[1]) / e.grain]; if (dehors && montre !== 'engin' && montre !== 'arriere') { marcheur!.yaw -= dx * 1.6; marcheur!.pitch = Math.max(-1.2, Math.min(1.2, marcheur!.pitch - dy * 1.2)); } else if (vue.current) engin.regarde(dx * sens(v), dy * sens(v)); else engin.regarde(dx * -1.6, dy * -1.2); } pts.set(v.pointerId, [v.clientX, v.clientY]); if (pts.size === 2) { const [a, z] = [...pts.values()]; const g = Math.hypot(a[0] - z[0], a[1] - z[1]); if (gap) e.fov = Math.max(24, Math.min(80, (e.fov * gap) / g)); gap = g; } };
    const up = (v: PointerEvent) => { pts.delete(v.pointerId); gap = 0; if (!pts.size) tire = 0; }; const roue = (v: WheelEvent) => { v.preventDefault(); e.fov = Math.max(24, Math.min(80, e.fov * Math.exp(Math.max(-200, Math.min(200, v.deltaY)) * 0.0012))); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', roue, { passive: false });
    return () => { dead = true; finTraces(); window.clearTimeout(work); cancelAnimationFrame(raf); ro.disconnect(); engin.fin(); moi?.fin(); coupePas(); api.current = null; e.dispose(); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const suivant = lieux[but]; const lieu1 = ici >= 0 ? lieux[ici] : null;
  return (
    <div className="ap-scene relative h-[calc(100dvh-65px)] min-h-[460px] w-full select-none overflow-hidden bg-black text-papier" {...(photo || seance || propre ? { 'data-photo': '' } : {})} data-testid="rover" data-ready={ready || fail} data-but={but}>
      <div data-garde className={`h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}><div ref={cv} className="h-full w-full" /></div>
      {!ready && !fail && <p className="absolute inset-0 grid place-items-center text-xl" role="status">{L('Le terrain se forme…', 'Shaping the ground…')}</p>}
      {fail && <p className="absolute inset-0 grid place-items-center p-6 text-center text-xl">{L('Ce navigateur ne sait pas afficher la 3D. Essaie avec Chrome, Edge ou Firefox à jour.', 'This browser cannot display 3D. Try an up-to-date Chrome, Edge or Firefox.')}</p>}
      {photo && <Photo nom={`rover-${id}`} cible={() => api.current?.toile ?? null} rendre={(w) => api.current?.photo(w) ?? null} champ={(k) => api.current?.champ(k)} onClose={() => setPhoto(false)} />}
      <Marqueur de={phare} id={id} />
      {propre && <Propre tactile={tactile} onFin={() => cache(false)} />}
      {seance && !photo && !propre && <Rejeu nom={monde.nom} toile={() => api.current?.toile ?? null} s={seance} onPause={(v) => { api.current?.pause(v); setSeance((x) => x && { ...x, pause: v }); }} onVa={(k) => api.current?.va(k)} onPhoto={() => { api.current?.pause(true); setPhoto(true); }} onClose={() => revoir(false)} />}
      {suivant && <div ref={pin} className="pointer-events-none invisible absolute left-0 top-0 flex flex-col items-center whitespace-nowrap text-base font-semibold [text-shadow:0_0_4px_#000,0_0_8px_#000]"><span>{suivant.nom}</span><span className="tabular-nums text-soleil">{num(b.but)} m</span><i className="mt-1 h-7 w-px bg-papier" /></div>}
      <div className="pointer-events-none absolute left-0 top-0 max-w-[calc(100%-8.5rem)] px-4 pt-4 sm:px-6">
        <h1 className="text-2xl leading-none [text-shadow:0_1px_8px_#000] sm:text-4xl">{meta.name}</h1>
        <div className="pointer-events-auto mt-3 inline-flex overflow-hidden rounded border border-papier/40 bg-nuit/50" role="tablist">{MONDES.map((x) => <button key={x.id} role="tab" aria-selected={x.id === id} className={`px-4 py-1.5 text-base font-semibold ${x.id === id ? 'bg-papier text-nuit' : 'hover:bg-papier/20'}`} onClick={() => { sfx.click(); if (x.id !== id) setId(x.id); }} data-testid={`rv-${x.id}`}>{x.nom}</button>)}</div>
        <p className="mt-2 hidden text-base text-papier/80 [text-shadow:0_1px_4px_#000] sm:block" data-testid="rv-engin">{mien.nom}</p>
      </div>
      {carte && ready && <Reperes ou={() => api.current?.ou() ?? null} className="left-4 top-[7.5rem] sm:left-6 sm:top-[10rem]" />}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-1 sm:right-5 sm:top-4 md:flex-row" data-testid="rv-actions">
        {apied && b.dist > 60 && <button className="ap-puce" onClick={() => api.current?.rappelle()} data-testid="rv-rappel"><Navigation className="h-5 w-5" /> {L('Rappeler', 'Call')} {mien.le}</button>}
        {!apied && <button className="ap-puce" aria-pressed={siege} onClick={() => (sfx.click(), setSiege(!siege))} data-testid="rv-vue"><Eye className="h-5 w-5" /> {siege ? L('Vue extérieure', 'Outside view') : modele === 'curiosity' ? L('Vue du mât', 'Mast view') : L('Au volant', 'Driver’s seat')}</button>}
        <button className="ap-puce" aria-pressed={b.phares} onClick={() => touche.current('l')} data-testid="rv-phares"><Flashlight className="h-5 w-5" /> {L('Phares', 'Headlights')}</button>
        <button className="ap-puce" aria-pressed={!!garage} onClick={() => ouvre(garage ? '' : 'engin')} data-testid="rv-atelier"><Wrench className="h-5 w-5" /> {L('Atelier', 'Workshop')}</button>
        <button className="ap-puce" onClick={() => (sfx.click(), setPhoto(true))} data-testid="rv-photo"><Camera className="h-5 w-5" /> {L('Photo', 'Photo')}</button>
        <button className="ap-puce" onClick={() => cache(true)} title={L('Masquer l’interface pour filmer (H)', 'Hide the interface to film (H)')} data-testid="rv-propre"><EyeOff className="h-5 w-5" /> {L('Masquer', 'Hide')}</button>
        <button className="ap-puce" aria-pressed={carte} onClick={plan} data-testid="rv-carte"><Plan className="h-5 w-5" /> {L('Carte', 'Map')}</button>
        <button className="ap-puce" onClick={tombe} data-testid="rv-nuit">{nuit ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />} {nuit ? L('Jour', 'Day') : L('Nuit', 'Night')}</button>
        {b.route > 25 && !apied && <button className="ap-puce" onClick={() => (sfx.click(), revoir(true))} data-testid="rv-revoir"><Clapperboard className="h-5 w-5" /> {L('Revoir', 'Watch')}</button>}
      </div>
      {garage && !photo && !seance && <Atelier onglet={garage} setOnglet={setGarage} nuit engin={id} vue={(v) => api.current?.montre(v)} onClose={() => ouvre('')} />}
      {ready && !photo && !seance && !garage && (!apied || b.dist < PORTEE) && <Invite touche={mt ? mt.x : cle} dit={apied ? L('Monter', 'Get in') : L('Descendre', 'Get out')} onClick={() => api.current?.bascule()} />}
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16 sm:px-6 ${tactile ? '!pb-28 [&>p]:max-w-[calc(100%-5.5rem)]' : ''}`}>
        {b.perdu && <div className="pointer-events-auto mb-4 flex flex-wrap items-center gap-3 text-lg"><b>{L('Le rover s’est retourné.', 'The rover has tipped over.')}</b><button className="ap-btn !px-4 !py-2 !text-base" onClick={() => (sfx.click(), api.current?.redresse())} data-testid="rv-redresse"><RotateCcw className="h-5 w-5" /> {L('Le remettre sur ses roues', 'Put it back on its wheels')}</button></div>}
        {lieu1 && <div className="mb-3 max-w-2xl" aria-live="polite" data-testid="rv-lieu"><h2 className="text-2xl [text-shadow:0_1px_6px_#000]">{lieu1.nom}</h2><p className="mt-1 text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg">{lieu1.dit}</p>{fin !== null && ici === lieux.length - 1 && <p className="mt-1 text-base text-soleil sm:text-lg">{L(`Traversée faite en ${duree(fin)}. Tu peux continuer à rouler où tu veux.`, `Traverse done in ${duree(fin)}. You can keep driving wherever you like.`)}</p>}</div>}
        {nuit && !lieu1 && (modele === 'lrv' || modele === 'curiosity') && <p className="mb-3 max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" role="status" data-testid="rv-dit-nuit">{modele === 'lrv' ? L('La vraie jeep n’avait pas de phares : les Apollo se sont tous posés le matin, et une nuit lunaire dure quatorze jours. Ceux-ci sont ajoutés. Les futures jeeps d’Artemis en auront.', 'The real rover had no headlights: every Apollo landed in the morning, and a lunar night lasts fourteen days. These are added. The future Artemis rovers will have them.') : L('Curiosity ne roule pas la nuit : il n’a pas de phares. Il porte tout de même des petites lampes au bout de son bras, pour photographier la roche dans le noir. Ces phares sont ajoutés.', 'Curiosity does not drive at night: it has no headlights. It does carry small lamps at the end of its arm, to photograph rock in the dark. These headlights are added.')}</p>}
        {!lieu1 && !nuit && aide && <p className="mb-3 max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" data-testid="rv-aide">{modele !== 'curiosity' && modele !== 'lrv' ? mien.dit : modele === 'lrv' ? L('Sur la Lune, six fois moins de gravité, donc six fois moins d’adhérence : freine tôt, tourne doucement. La masse est celle de la vraie jeep, la puissance est doublée.', 'On the Moon, a sixth of the gravity means a sixth of the grip: brake early, turn gently. The mass matches the real rover, the power is doubled.') : L('Le vrai Curiosity avance de 4 centimètres par seconde. Ici, le temps passe soixante fois plus vite.', 'The real Curiosity moves at 4 centimetres per second. Here, time runs sixty times faster.')} {L('Les étapes sont vraies, le relief et les distances sont recomposés.', 'The stops are real; the landscape and distances are recreated.')}</p>}
        <div className="flex flex-wrap items-end gap-x-7 gap-y-1 text-base [text-shadow:0_1px_4px_#000]">
          <p className="leading-none"><b className="text-4xl font-bold tabular-nums sm:text-5xl" data-testid="rv-v">{num(b.kmh, modele === 'curiosity' ? 2 : 0)}</b> km/h</p>
          <p className="tabular-nums">{L('Pente', 'Slope')} {num(b.pente)}°</p><p className="tabular-nums">{L('Parcouru', 'Driven')} {b.route < 1000 ? `${num(b.route)} m` : `${num(b.route / 1000, 2)} km`}</p>{!apied && <Boost v={b.boost} />}
          {suivant && <p className="flex items-center gap-2 font-semibold"><Navigation className="h-6 w-6 text-soleil" style={{ transform: `rotate(${(b.cap * 180) / Math.PI - 45}deg)` }} aria-hidden /> {suivant.nom}, <span className="tabular-nums">{num(b.but)} m</span></p>}
          {(mt || !tactile) && <Touches className="lg:ml-auto" list={mt && !apied ? [[[mt.rt], L('avancer', 'drive')], [[mt.lt], L('reculer', 'reverse')], [[L('Stick gauche', 'Left stick')], L('tourner', 'steer')], [[mt.a], L('freiner', 'brake')], [[mt.y], L('changer de vue', 'change view')]] : apied ? [[[L('ZQSD', 'WASD')], L('marcher', 'walk')], [[L('Maj', 'Shift')], L('courir', 'run')], [[L('Espace', 'Space')], L('sauter', 'jump')]] : [[[L('Z', 'W')], L('avancer', 'drive')], [['S'], L('reculer', 'reverse')], [[L('Q', 'A'), 'D'], L('tourner', 'steer')], [[L('Espace', 'Space')], L('freiner', 'brake')], [[L('Maj', 'Shift')], 'boost']]} />}
        </div>
      </div>
      {tactile && apied && <><div className="absolute bottom-5 left-4 z-10"><Manche axe={(x, y) => { manche.current = [x, y]; }} /></div><div className="absolute bottom-5 right-4"><Tenir k="f" held={held} label={L('Sauter', 'Jump')}><ArrowUp className="h-7 w-7" /></Tenir></div></>}
      {tactile && !apied && <><div className="absolute bottom-5 left-4 flex gap-3"><Tenir k="g" held={held} label={L('Tourner à gauche', 'Turn left')}><ArrowLeft className="h-7 w-7" /></Tenir><Tenir k="d" held={held} label={L('Tourner à droite', 'Turn right')}><ArrowRight className="h-7 w-7" /></Tenir></div><div className="absolute bottom-5 right-4 flex gap-3"><Tenir k="ar" held={held} label={L('Freiner, reculer', 'Brake, reverse')}><ArrowDown className="h-7 w-7" /></Tenir><Tenir k="av" held={held} label={L('Avancer', 'Drive')}><ArrowUp className="h-7 w-7" /></Tenir></div><div className="absolute right-4 top-[56%]"><Tenir k="maj" held={held} label="Boost"><Zap className="h-7 w-7" /></Tenir></div></>}
    </div>
  );
}
