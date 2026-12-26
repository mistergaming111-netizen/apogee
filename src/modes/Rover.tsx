import { regardInverse, sens } from '../lib/regard';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Camera, Clapperboard, Eye, Map as Plan, Moon, Navigation, RotateCcw, Sun } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import * as T from 'three';
import type { Mode } from '../data/modes';
import { ACCELERE, Conduite, FICHES } from '../lib/conduite';
import { Touches } from '../components/Touches';
import { roulement, sfx } from '../lib/audio';
import { cogne } from '../lib/effets';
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
import { itineraire, LIEUX, pieces, type Etape } from '../univers/rovers';
import { MACHINES } from '../univers/poses';
import { altitude, Terrain } from '../univers/terrain';
import { suisTraces } from '../univers/traces';

const MONDES = [{ id: 'lune', nom: L('Lune', 'Moon'), engin: L('Jeep d’Apollo 17', 'Apollo 17 rover') }, { id: 'mars', nom: 'Mars', engin: 'Curiosity' }];
const TOUCHES = { ArrowUp: 'av', KeyW: 'av', KeyZ: 'av', ArrowDown: 'ar', KeyS: 'ar', ArrowLeft: 'g', KeyA: 'g', KeyQ: 'g', ArrowRight: 'd', KeyD: 'd', Space: 'f' };
type Held = React.MutableRefObject<Record<string, boolean>>;
/** Pédale ou volant à l'écran : agit tant qu'on appuie. */
const Tenir = ({ k, held, label, children, className = '' }: { k: string; held: Held; label: string; children: ReactNode; className?: string }) => { const off = () => (held.current[k] = false); return <button className={`flex h-16 w-16 select-none items-center justify-center rounded-full border border-papier/40 bg-nuit/55 text-papier [touch-action:none] active:bg-soleil active:text-nuit ${className}`} onPointerDown={(e) => { e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId); held.current[k] = true; }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()} aria-label={label} data-testid={`rv-${k}`}>{children}</button>; };
interface Bord { kmh: number; pente: number; route: number; but: number; cap: number; ici: number; perdu: boolean }
const duree = (s: number) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

export function Rover({ meta }: { meta: Mode }) {
  const [id, setId] = useState(() => (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('monde') === 'mars' ? 'mars' : 'lune'));
  return <Conduire key={id} id={id} setId={setId} meta={meta} />;
}
function Conduire({ id, setId, meta }: { id: string; setId: (id: string) => void; meta: Mode }) {
  const lieux = LIEUX[id]; const monde = MONDES.find((m) => m.id === id)!;
  const cv = useRef<HTMLDivElement>(null); const pin = useRef<HTMLDivElement>(null); const held = useHeld(true, TOUCHES);
  const [ready, setReady] = useState(false); const [fail, setFail] = useState(false); const [photo, setPhoto] = useState(false); const [siege, setSiege] = useState(false); const [but, setBut] = useState(0); const [ici, setIci] = useState(-1); const [aide, setAide] = useState(true); const [fin, setFin] = useState<number | null>(null);
  const [b, setB] = useState<Bord>({ kmh: 0, pente: 0, route: 0, but: 0, cap: 0, ici: -1, perdu: false });
  const [seance, setSeance] = useState<Seance | null>(null); const revoir = (on: boolean) => { api.current?.film(on); setSeance(on ? { k: 0, pause: false } : null); if (!on) unlock('film'); };
  const vue = useRef(false); vue.current = siege; const arret = useRef(false); arret.current = photo; const cible = useRef(0); const api = useRef<{ champ: (k: number) => void; photo: (w: number) => HTMLCanvasElement; toile: HTMLCanvasElement; redresse: () => void; film: (on: boolean) => void; pause: (on: boolean) => void; va: (k: number) => void; nuit: (on: boolean) => void; ou: () => Repere } | null>(null);
  useChemin('roule', () => api.current?.ou());
  const [nuit, setNuit] = useState(false); const [carte, setCarte] = useState(() => read('carte', false)); const plan = () => { sfx.click(); setCarte(!carte); write('carte', !carte); }; const tombe = () => { sfx.click(); api.current?.nuit(!nuit); setNuit(!nuit); }; const touche = useRef<(k: string) => void>(() => undefined); touche.current = (k) => { if (photo || seance) return; if (k === 'c') plan(); if (k === 'l') tombe(); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) touche.current(e.key.toLowerCase()); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const mt = useManette(); const tactile = window.matchMedia('(pointer: coarse)').matches;
  useEffect(() => setPlace(id === 'mars' ? 'mars' : 'scaphandre'), [id]);
  useEffect(() => {
    const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; cv.current!.replaceChildren(c); const lieu = decor(id); const { m, sun, wide, S } = lieu; const mince = allege();
    let e: Terrain; try { e = new Terrain(c, m, { dir: S, large: (wide / 2 / 180) * Math.PI, teinte: sun }, mince, true, true, id === 'lune' ? [MACHINES.lune[0]] : []); } catch { setFail(true); return; }
    const finTraces = suisTraces(e, id); const f = FICHES[id]; const [x0, z0] = [e.x, e.z]; const cailloux = { l: [] as ReturnType<Terrain['rochers']> };
    /** Le sol sous une roue, petites pierres comprises. */
    const sol = (x: number, z: number) => { let h = altitude(m, x, z, 0.25); for (const k of cailloux.l) { if (k.haut > 0.36) continue; const d2 = ((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r); if (d2 < 1) h += k.haut * Math.sqrt(1 - d2); } return h; };
    const etapes: Etape[] = itineraire(id, m, x0, z0, e); const r = new Conduite(f, m.g, sol); r.pose(x0, z0, Math.atan2(etapes[0].ax - x0, etapes[0].az - z0));
    const p = pieces(id); const caisse = e.piece(p.caisse); const roues = f.roues.map(() => e.piece(p.roue, true, true, false)); e.contact(caisse, [0, 0, 0], 1.55, 0.9, e.couvert ? 0.6 : 0.42); for (const r of roues) e.contact(r, [0, 0, 0], 0.5, 0.45, 0.5); const astres = voisine(id, lieu); let bord = 0;
    let [raf, last, t, dead] = [0, 0, 0, false]; let sale = true; let fait = 0; let trace = 0; let secs = 0; let parti = false; let couche = 0; let [oy, op, tire] = [0, 0, 0]; let stick = 0; let [cy, cx, cz] = [0, 0, 0]; let init = false; let pres = -1; let son: ReturnType<typeof roulement> | null = null;
    const [q, qa, qb, v3, un, essieu, vers] = [new T.Quaternion(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Vector3(1, 1, 1), new T.Vector3(1, 0, 0), new T.Vector3()];
    if (import.meta.env.DEV) Object.assign(window, { $sol: e, $rv: r, $et: etapes, $pas: (n: number, k: Record<string, boolean>) => { Object.assign(held.current, k); for (let i = 0; i < n; i++) { avance(1 / 60); camera(1 / 60); } image(); } });
    const place = () => {
      qb.set(r.tangage, r.cap, r.roulis, 'YXZ'); q.setFromEuler(qb); caisse.compose(v3.set(r.x, r.y, r.z), q, un);
      f.roues.forEach(([a, bz], i) => { const h = r.y - bz * Math.sin(r.tangage) + a * Math.sin(r.roulis); const [x, z] = r.place(i); const y = Math.min(h + 0.16, Math.max(r.roues[i], h - 0.2)) + f.rayon; const devant = bz > 0.5 ? r.braque * 0.42 : bz < -0.5 ? -r.braque * 0.42 : 0; qb.set(0, r.cap + devant, r.roulis, 'YXZ'); q.setFromEuler(qb).multiply(qa.setFromAxisAngle(essieu, r.tours)); roues[i].compose(v3.set(x, y, z), q, un); });
    };
    const camera = (dt: number) => {
      const s = Math.sin(r.cap); const co = Math.cos(r.cap);
      if (vue.current) {
        const [a, h, bz] = p.oeil; qb.set(r.tangage, r.cap, r.roulis, 'YXZ'); v3.set(a, h, bz).applyEuler(qb); e.x = r.x + v3.x; e.z = r.z + v3.z; const g = altitude(m, e.x, e.z); e.sol = g; e.haut = r.y + v3.y - g; e.yaw = r.cap + Math.PI + oy; e.pitch = -r.tangage * 0.75 - 0.09 + op; e.penche = r.roulis * 0.6 * Math.cos(oy); init = false; return;
      }
      // Caméra suiveuse : elle traîne un peu, et ne passe jamais sous le relief.
      const w = r.cap + Math.PI + oy; const loin = 7.4; const pit = Math.max(-0.05, Math.min(1.25, 0.36 + op)); const [tx, tz] = [r.x + Math.sin(w) * loin * Math.cos(pit), r.z + Math.cos(w) * loin * Math.cos(pit)]; const ty = r.y + 1.1 + Math.sin(pit) * loin; const k = init ? 1 - Math.exp(-dt * 5.5) : 1; init = true;
      cx += (tx - cx) * k; cz += (tz - cz) * k; cy += (ty - cy) * (init ? 1 - Math.exp(-dt * 4) : 1); if (k === 1) cy = ty; const g = altitude(m, cx, cz); cy = Math.max(cy, g + 0.7); e.x = cx; e.z = cz; e.sol = g; e.haut = cy - g;
      const [dx, dy, dz] = [r.x + s * 0.6 - cx, r.y + 1.25 - cy, r.z + co * 0.6 - cz]; e.yaw = Math.atan2(-dx, -dz); e.pitch = Math.atan2(dy, Math.hypot(dx, dz)) + 0.06; e.penche = 0;
    };
    // Le trajet du rover, puis son film : on prête au rover sa position d'alors, et on lui rend la sienne à la fin.
    const bobine = new Bobine([3, 4, 5]); let film: Film | null = null; let ditF = 0; let garde: { r: Partial<Conduite>; fov: number } | null = null;
    const prete = (s: number[]) => { Object.assign(r, { x: s[0], y: s[1], z: s[2], cap: s[3], tangage: s[4], roulis: s[5], tours: s[6], braque: s[7] }); r.roues = s.slice(9); };
    const joue = (dt: number, now: number) => { const f = film!; if (f.neuf || !f.pause) { const va = f.avance(dt); const s = f.sujet(); prete(s); e.jusque = f.instant; if (va) { t += dt; const v = s[8]; r.glisse = 0; poussiere(v); son?.set(v, v > 0.3 ? 0.7 : 0, 1); } else son?.set(0, 0, 1); f.filme(c.clientWidth / Math.max(1, c.clientHeight)); } if (now - ditF > 100) { ditF = now; setSeance({ k: f.duree ? f.p / f.duree : 1, pause: f.pause }); } };
    const projette = (on: boolean) => {
      if (on && !film && bobine.route > 5) { garde = { r: { x: r.x, y: r.y, z: r.z, cap: r.cap, tangage: r.tangage, roulis: r.roulis, tours: r.tours, braque: r.braque, roues: [...r.roues], vx: r.vx, vz: r.vz }, fov: e.fov }; film = new Film(bobine, e, 1.7); }
      else if (!on && film) { film = null; e.jusque = 1e9; Object.assign(r, garde!.r); e.fov = garde!.fov; init = false; }
    };
    const etiquette = () => {
      const n = pin.current; if (!n) return; const g = etapes[cible.current]; if (!g || arret.current || film) { n.style.visibility = 'hidden'; return; }
      const haut = g.loin ? Math.max(1.6, g.r * 1.1) : 7.5; const d = vers.set(g.x - e.x, altitude(m, g.x, g.z, 2) + haut - e.sol - e.haut, g.z - e.z); const w = e.ecran(d.normalize()); if (!w || w[0] < 40 || w[0] > c.clientWidth - 40) { n.style.visibility = 'hidden'; return; } n.style.visibility = 'visible'; n.style.transform = `translate(-50%,-100%) translate(${w[0]}px,${w[0] < 230 ? Math.max(215, w[1]) : Math.max(64, w[1])}px)`;
    };
    const poussiere = (v: number) => {
      const n = m.air > 0.05 ? (Math.random() < 0.35 ? 1 : 0) : Math.min(5, Math.round(v * 1.1 + r.glisse * 60)); if (v < 0.4) return;
      f.roues.forEach((_, i) => { const h = r.y - f.roues[i][1] * Math.sin(r.tangage) + f.roues[i][0] * Math.sin(r.roulis); if (h - r.roues[i] > 0.12) return; const [x, z] = r.place(i); for (let k = 0; k < n; k++) { const a = r.cap + Math.PI + (Math.random() - 0.5) * 0.7; const u = v * (0.25 + Math.random() * 0.55); e.grainDe(t, [x + (Math.random() - 0.5) * 0.2, r.roues[i] + 0.06, z + (Math.random() - 0.5) * 0.2], [Math.sin(a) * u, m.air > 0.05 ? 0.12 + Math.random() * 0.2 : v * (0.15 + Math.random() * 0.42), Math.cos(a) * u], m.air > 0.05 ? 2.6 : 2.4, m.air > 0.05 ? 0.5 : 0.05 + Math.random() * 0.12); } });
    };
    // Le jour et la nuit : le Soleil glisse jusqu'à l'heure voulue, et les phares s'allument avant l'horizon.
    const jour = course(S); let [heure, vise, phares] = [jour.h0, jour.h0, 0]; const module0 = e.reperes.slice();
    const tourne = (dt: number) => { phares += ((S.y < 0.12 ? 1 : 0) - phares) * (1 - Math.exp(-dt * 4)); if (Math.abs(vise - heure) > 0.003) { heure += Math.max(-dt * 2.4, Math.min(dt * 2.4, (vise - heure) * (1 - Math.exp(-dt * 3)))); jour.va(heure); e.eclaire(); } };
    const allume = () => { const l = e.lampe; l.force = phares > 0.01 ? phares * 9 : 0; const [s, co] = [Math.sin(r.cap), Math.cos(r.cap)]; const p = -r.tangage - 0.1; Object.assign(l, { x: r.x + s * 1.5, y: r.y + 1.15, z: r.z + co * 1.5, dx: s * Math.cos(p), dy: Math.sin(p), dz: co * Math.cos(p) }); };
    const lis = lecteur(); let secoue = 0;
    const avance = (dt: number) => {
      const h = held.current; const g = lis(); const un1 = (x: number) => Math.max(-1, Math.min(1, x)); const gaz = un1((h.av ? 1 : 0) - (h.ar ? 1 : 0) + (g ? g.rt - g.lt : 0)); const dir = un1((h.g ? 1 : 0) - (h.d ? 1 : 0) - (g?.x ?? 0));
      if (g) { if (g.presse('haut')) touche.current('l'); if (g.presse('bas')) touche.current('c'); if (g.presse('y')) setSiege((s) => !s); if (g.presse('x') && couche > 1.6) api.current?.redresse(); stick = g.rx || g.ry ? 1 : 0; if (stick) { oy -= g.rx * dt * 2.4; op = Math.max(-0.9, Math.min(1.1, op + g.ry * dt * 1.5 * (vue.current ? 1 : -1) * (regardInverse() ? -1 : 1))); } } t += dt; if ((gaz || dir) && !parti) { parti = true; setAide(false); } if (parti && fait < etapes.length) secs += dt;
      cailloux.l = e.rochers(r.x, r.z, 3.2); r.pas(dt, gaz, dir, !!h.f || !!g?.tient('a')); const v = Math.hypot(r.vx, r.vz);
      for (const k of e.obstacles(r.x, r.z, 2.6)) if (k.haut > 0.36) { const choc = r.bute(k.x, k.z, k.r + (k.haut > 5 ? 1.5 : 1.25)); if (choc > 1) { cogne(choc * 1.4); vibre(choc * 0.3, 180); } }
      // Le terrain se sent dans les mains : plus on roule vite, plus ça secoue.
      if (g && (secoue -= dt) < 0) { secoue = 0.11; if (v > 1.2 && r.appuis) vibre(Math.min(0.22, v * 0.022) * (0.5 + Math.random() * 0.8), 90); }
      if (r.choc > 1.6) { vibre(r.choc * 0.22, 160); cogne(r.choc); for (let i = 0; i < 26; i++) { const a = Math.random() * 6.28; const u = 0.5 + Math.random() * r.choc * 0.6; e.grainDe(t, [r.x + Math.sin(a), r.y + 0.05, r.z + Math.cos(a)], [Math.sin(a) * u, u * 0.8, Math.cos(a) * u], 2.6, 0.1); } }
      son?.set(v, gaz ? 1 : 0, r.appuis / f.roues.length); trace += v * dt; if (trace > 0.62) { trace %= 0.62; f.roues.forEach((k, i) => { if (id === 'mars' && Math.abs(k[1]) < 0.5) return; const [x, z] = r.place(i); if (r.y - r.roues[i] < 0.2) e.trace(x, z, r.cap, p.large); }); } poussiere(v); if (v > 0.1) bobine.note(dt, [r.x, r.y, r.z, r.cap, r.tangage, r.roulis, r.tours, r.braque, v, ...r.roues]); e.instant = bobine.instant;
      const ko = Math.abs(r.roulis) > 1.05 || Math.abs(r.tangage) > 1.15; couche = ko ? couche + dt : 0;
      if (!tire && !stick && v > 0.6) { const k = Math.exp(-dt * 1.1); oy *= k; op *= k; }
      // Arrivé : il faut être à côté, et presque arrêté.
      let la = -1; etapes.forEach((g, i) => { if (i <= fait && Math.hypot(r.x - g.x, r.z - g.z) < g.pres + (i === pres ? 6 : 0)) la = i === fait || la < 0 ? i : la; });
      if (la === fait && fait < etapes.length && (v < 0.9 || id === 'mars')) { fait++; cible.current = fait; setBut(fait); sfx.discover(); if (fait === etapes.length) finir(); } if (la === fait && fait < etapes.length) la = -1; if (la !== pres) { pres = la; setIci(la); }
    };
    const finir = () => { const cle = `rover:${id}`; const old = read<number>(cle, 0); if (!old || secs < old) write(cle, Math.round(secs)); setFin(secs); recordResult({ mode: 'rover', daily: false, won: true, points: old ? 25 : 80 }); unlock(id === 'mars' ? 'rovermars' : 'roverlune'); announce(L('Traversée terminée', 'Traverse complete'), `${num(r.route / 1000, 2)} km`); };
    const image = () => { place(); allume(); e.astres(astres, sun); e.heure = t; e.dessine(t); etiquette(); };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; const dt = Math.min(0.05, vrai / 1000); if (film) { joue(dt, now); e.regle(now, vrai, !film?.pause, true); image(); sale = true; return; } if (arret.current) { if (sale || tire) { sale = false; camera(dt); image(); } return; }
      if (!son && parti) son = roulement(m.air > 0.05); avance(dt); tourne(dt); camera(dt); e.regle(now, vrai, Math.abs(r.vx) + Math.abs(r.vz) > 0.05 || !!tire, true); image(); sale = true;
      if (now - bord > 120) { bord = now; const g = etapes[Math.min(cible.current, etapes.length - 1)]; const v = Math.hypot(r.vx, r.vz); setB({ kmh: (v * 3.6) / ACCELERE[id], pente: r.pente, route: r.route, but: Math.hypot(g.x - r.x, g.z - r.z), cap: e.yaw - Math.atan2(-(g.x - e.x), -(g.z - e.z)), ici: pres, perdu: couche > 1.6 }); }
    };
    api.current = { champ: (k) => { e.focale = k; }, photo: (w) => e.photo(w), toile: c, redresse: () => { r.pose(r.x, r.z, r.cap); couche = 0; }, film: projette, pause: (on) => { if (film) film.pause = on; }, va: (k) => { if (film) { film.va(k); ditF = 0; } }, nuit: (on) => { vise = on ? 21.5 : jour.h0; }, ou: () => ({ x: r.x, z: r.z, regard: e.yaw, nord: jour.nord, m, lieux: [...module0, ...etapes.map((g, i) => ({ x: g.x, z: g.z, nom: g.nom, but: i === cible.current }))], trajet: bobine.chemin }) };
    let work = window.setTimeout(function debut() { if (dead) return; if (!e.pret()) { work = window.setTimeout(debut, 30); return; } e.taille(); camera(1); image(); setReady(true); raf = requestAnimationFrame(loop); }, 40);
    const ro = new ResizeObserver(() => { if (!e.mort) { e.taille(); sale = true; } }); ro.observe(c);
    const pts = new Map<number, [number, number]>(); let gap = 0;
    const down = (v: PointerEvent) => { c.setPointerCapture(v.pointerId); pts.set(v.pointerId, [v.clientX, v.clientY]); tire = 1; gap = 0; };
    const move = (v: PointerEvent) => { const o = pts.get(v.pointerId); if (!o) return; if (pts.size === 1 && film) { e.yaw += ((v.clientX - o[0]) / e.grain) * sens(v); e.pitch = Math.max(-1.3, Math.min(1.4, e.pitch + ((v.clientY - o[1]) / e.grain) * sens(v))); } else if (pts.size === 1) { oy += ((v.clientX - o[0]) / e.grain) * (vue.current ? sens(v) : -1.6); op = Math.max(-0.9, Math.min(1.1, op + ((v.clientY - o[1]) / e.grain) * (vue.current ? sens(v) : 1.2))); } pts.set(v.pointerId, [v.clientX, v.clientY]); if (pts.size === 2) { const [a, z] = [...pts.values()]; const g = Math.hypot(a[0] - z[0], a[1] - z[1]); if (gap) e.fov = Math.max(24, Math.min(80, (e.fov * gap) / g)); gap = g; } };
    const up = (v: PointerEvent) => { pts.delete(v.pointerId); gap = 0; if (!pts.size) tire = 0; }; const roue = (v: WheelEvent) => { v.preventDefault(); e.fov = Math.max(24, Math.min(80, e.fov * Math.exp(Math.max(-200, Math.min(200, v.deltaY)) * 0.0012))); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', roue, { passive: false });
    return () => { dead = true; finTraces(); window.clearTimeout(work); cancelAnimationFrame(raf); ro.disconnect(); son?.stop(); api.current = null; e.dispose(); };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const suivant = lieux[but]; const lieu1 = ici >= 0 ? lieux[ici] : null;
  return (
    <div className="relative h-[calc(100dvh-65px)] min-h-[460px] w-full select-none overflow-hidden bg-black text-papier" {...(photo || seance ? { 'data-photo': '' } : {})} data-testid="rover" data-ready={ready || fail} data-but={but}>
      <div data-garde className={`h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}><div ref={cv} className="h-full w-full" /></div>
      {!ready && !fail && <p className="absolute inset-0 grid place-items-center text-xl" role="status">{L('Le terrain se forme…', 'Shaping the ground…')}</p>}
      {fail && <p className="absolute inset-0 grid place-items-center p-6 text-center text-xl">{L('Ce navigateur ne sait pas afficher la 3D. Essaie avec Chrome, Edge ou Firefox à jour.', 'This browser cannot display 3D. Try an up-to-date Chrome, Edge or Firefox.')}</p>}
      {photo && <Photo nom={`rover-${id}`} cible={() => api.current?.toile ?? null} rendre={(w) => api.current?.photo(w) ?? null} champ={(k) => api.current?.champ(k)} onClose={() => setPhoto(false)} />}
      {seance && !photo && <Rejeu nom={monde.nom} toile={() => api.current?.toile ?? null} s={seance} onPause={(v) => { api.current?.pause(v); setSeance((x) => x && { ...x, pause: v }); }} onVa={(k) => api.current?.va(k)} onPhoto={() => { api.current?.pause(true); setPhoto(true); }} onClose={() => revoir(false)} />}
      {suivant && <div ref={pin} className="pointer-events-none invisible absolute left-0 top-0 flex flex-col items-center whitespace-nowrap text-base font-semibold [text-shadow:0_0_4px_#000,0_0_8px_#000]"><span>{suivant.nom}</span><span className="tabular-nums text-soleil">{num(b.but)} m</span><i className="mt-1 h-7 w-px bg-papier" /></div>}
      <div className="pointer-events-none absolute left-0 top-0 max-w-[calc(100%-8.5rem)] px-4 pt-4 sm:px-6">
        <h1 className="text-2xl leading-none [text-shadow:0_1px_8px_#000] sm:text-4xl">{meta.name}</h1>
        <div className="pointer-events-auto mt-3 inline-flex overflow-hidden rounded border border-papier/40 bg-nuit/50" role="tablist">{MONDES.map((x) => <button key={x.id} role="tab" aria-selected={x.id === id} className={`px-4 py-1.5 text-base font-semibold ${x.id === id ? 'bg-papier text-nuit' : 'hover:bg-papier/20'}`} onClick={() => { sfx.click(); if (x.id !== id) setId(x.id); }} data-testid={`rv-${x.id}`}>{x.nom}</button>)}</div>
        <p className="mt-2 hidden text-base text-papier/80 [text-shadow:0_1px_4px_#000] sm:block">{monde.engin}</p>
      </div>
      {carte && ready && <Reperes ou={() => api.current?.ou() ?? null} className="left-4 top-[7.5rem] sm:left-6 sm:top-[10rem]" />}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2 sm:right-5 sm:top-4">
        <button className="ap-ghost !px-3 !py-2 !text-base" aria-pressed={siege} onClick={() => (sfx.click(), setSiege(!siege))} data-testid="rv-vue"><Eye className="h-5 w-5" /> {siege ? L('Vue extérieure', 'Outside view') : id === 'mars' ? L('Vue du mât', 'Mast view') : L('Au volant', 'Driver’s seat')}</button>
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), setPhoto(true))} data-testid="rv-photo"><Camera className="h-5 w-5" /> {L('Photo', 'Photo')}</button>
        <button className={`${carte ? 'ap-btn' : 'ap-ghost'} !px-3 !py-2 !text-base`} aria-pressed={carte} onClick={plan} data-testid="rv-carte"><Plan className="h-5 w-5" /> {L('Carte', 'Map')}</button>
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={tombe} data-testid="rv-nuit">{nuit ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />} {nuit ? L('Jour', 'Day') : L('Nuit', 'Night')}</button>
        {b.route > 25 && <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), revoir(true))} data-testid="rv-revoir"><Clapperboard className="h-5 w-5" /> {L('Revoir', 'Watch')}</button>}
      </div>
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16 sm:px-6 ${tactile ? '!pb-28' : ''}`}>
        {b.perdu && <div className="pointer-events-auto mb-4 flex flex-wrap items-center gap-3 text-lg"><b>{L('Le rover s’est retourné.', 'The rover has tipped over.')}</b><button className="ap-btn !px-4 !py-2 !text-base" onClick={() => (sfx.click(), api.current?.redresse())} data-testid="rv-redresse"><RotateCcw className="h-5 w-5" /> {L('Le remettre sur ses roues', 'Put it back on its wheels')}</button></div>}
        {lieu1 && <div className="mb-3 max-w-2xl" aria-live="polite" data-testid="rv-lieu"><h2 className="text-2xl [text-shadow:0_1px_6px_#000]">{lieu1.nom}</h2><p className="mt-1 text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg">{lieu1.dit}</p>{fin !== null && ici === lieux.length - 1 && <p className="mt-1 text-base text-soleil sm:text-lg">{L(`Traversée faite en ${duree(fin)}. Tu peux continuer à rouler où tu veux.`, `Traverse done in ${duree(fin)}. You can keep driving wherever you like.`)}</p>}</div>}
        {nuit && !lieu1 && <p className="mb-3 max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" role="status" data-testid="rv-dit-nuit">{id === 'lune' ? L('La vraie jeep n’avait pas de phares : les Apollo se sont tous posés le matin, et une nuit lunaire dure quatorze jours. Ceux-ci sont ajoutés. Les futures jeeps d’Artemis en auront.', 'The real rover had no headlights: every Apollo landed in the morning, and a lunar night lasts fourteen days. These are added. The future Artemis rovers will have them.') : L('Curiosity ne roule pas la nuit : il n’a pas de phares. Il porte tout de même des petites lampes au bout de son bras, pour photographier la roche dans le noir. Ces phares sont ajoutés.', 'Curiosity does not drive at night: it has no headlights. It does carry small lamps at the end of its arm, to photograph rock in the dark. These headlights are added.')}</p>}
        {!lieu1 && !nuit && aide && <p className="mb-3 max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" data-testid="rv-aide">{id === 'lune' ? L('Six fois moins de gravité, donc six fois moins d’adhérence : freine tôt, tourne doucement. Masse, puissance et suspension sont celles de la vraie jeep.', 'A sixth of the gravity means a sixth of the grip: brake early, turn gently. Mass, power and suspension match the real rover.') : L('Le vrai Curiosity avance de 4 centimètres par seconde. Ici, le temps passe soixante fois plus vite.', 'The real Curiosity moves at 4 centimetres per second. Here, time runs sixty times faster.')} {L('Les étapes sont vraies, le relief et les distances sont recomposés.', 'The stops are real; the landscape and distances are recreated.')}</p>}
        <div className="flex flex-wrap items-end gap-x-7 gap-y-1 text-base [text-shadow:0_1px_4px_#000]">
          <p className="leading-none"><b className="text-4xl font-bold tabular-nums sm:text-5xl" data-testid="rv-v">{num(b.kmh, id === 'mars' ? 2 : 0)}</b> km/h</p>
          <p className="tabular-nums">{L('Pente', 'Slope')} {num(b.pente)}°</p><p className="tabular-nums">{L('Parcouru', 'Driven')} {b.route < 1000 ? `${num(b.route)} m` : `${num(b.route / 1000, 2)} km`}</p>
          {suivant && <p className="flex items-center gap-2 font-semibold"><Navigation className="h-6 w-6 text-soleil" style={{ transform: `rotate(${(b.cap * 180) / Math.PI - 45}deg)` }} aria-hidden /> {suivant.nom}, <span className="tabular-nums">{num(b.but)} m</span></p>}
          {(mt || !tactile) && <Touches className="lg:ml-auto" list={mt ? [[[mt.rt], L('avancer', 'drive')], [[mt.lt], L('reculer', 'reverse')], [[L('Stick gauche', 'Left stick')], L('tourner', 'steer')], [[mt.a], L('freiner', 'brake')], [[mt.y], L('changer de vue', 'change view')]] : [[[L('Z', 'W')], L('avancer', 'drive')], [['S'], L('reculer', 'reverse')], [[L('Q', 'A'), 'D'], L('tourner', 'steer')], [[L('Espace', 'Space')], L('freiner', 'brake')]]} />}
        </div>
      </div>
      {tactile && <><div className="absolute bottom-5 left-4 flex gap-3"><Tenir k="g" held={held} label={L('Tourner à gauche', 'Turn left')}><ArrowLeft className="h-7 w-7" /></Tenir><Tenir k="d" held={held} label={L('Tourner à droite', 'Turn right')}><ArrowRight className="h-7 w-7" /></Tenir></div><div className="absolute bottom-5 right-4 flex gap-3"><Tenir k="ar" held={held} label={L('Freiner, reculer', 'Brake, reverse')}><ArrowDown className="h-7 w-7" /></Tenir><Tenir k="av" held={held} label={L('Avancer', 'Drive')}><ArrowUp className="h-7 w-7" /></Tenir></div></>}
    </div>
  );
}
