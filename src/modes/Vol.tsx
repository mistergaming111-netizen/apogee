import { Camera, Clapperboard, Eye, Map as Plan, Navigation, RotateCcw, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import type { Mode } from '../data/modes';
import { Touches } from '../components/Touches';
import { pales, sfx } from '../lib/audio';
import { allege } from '../lib/confort';
import { cogne } from '../lib/effets';
import { AUTONOMIE, Helico, REGIME, type Etat } from '../lib/helico';
import { L } from '../lib/i18n';
import { lecteur, useManette, vibre } from '../lib/manette';
import { setPlace } from '../lib/music';
import { regardInverse, sens } from '../lib/regard';
import { announce, read, recordResult, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { useHeld } from '../lib/useLoop';
import { Bobine, Film } from '../univers/film';
import { corps, HAUTEURS, officielle, rotor } from '../univers/helico';
import { Photo } from '../univers/Photo';
import { charge, type Reel } from '../univers/reel';
import { Rejeu, type Seance } from '../univers/Rejeu';
import { Reperes, type Repere } from '../univers/Reperes';
import { course, decor, plante, voisine } from '../univers/Sol';
import { altitude, Terrain } from '../univers/terrain';

/** Les étapes, en mètres vers l'est et le nord depuis l'atterrissage de Perseverance. */
const ETAPES = [
  { e: 0, n: 0, nom: L('Terrain des frères Wright', 'Wright Brothers Field'), but: L('Monte à 3 mètres, tiens dix secondes, repose-toi.', 'Climb to 3 metres, hold for ten seconds, land.'), dit: L('Le 19 avril 2021, Ingenuity a volé 39 secondes ici, à 3 mètres du sol. C’était le premier vol motorisé sur une autre planète.', 'On 19 April 2021, Ingenuity flew here for 39 seconds, 3 metres up. It was the first powered flight on another planet.') },
  { e: 8, n: -129, nom: L('Deuxième terrain', 'Second airfield'), but: L('Vole 129 mètres vers le sud et pose-toi.', 'Fly 129 metres south and land.'), dit: L('Au cinquième vol, le 7 mai 2021, Ingenuity a quitté son premier terrain pour de bon. Prévu pour cinq vols d’essai, il en a fait 72.', 'On its fifth flight, on 7 May 2021, Ingenuity left its first field for good. Built for five test flights, it made 72.') },
  { e: -430, n: -470, nom: L('Dunes de Séítah', 'Séítah dunes'), but: L('Franchis les dunes, au sud-ouest.', 'Cross the dunes, to the south-west.'), dit: L('Les roues de Perseverance se seraient enfoncées dans ce sable. Au neuvième vol, l’hélicoptère a coupé tout droit : 625 mètres.', 'Perseverance’s wheels would have sunk into this sand. On its ninth flight, the helicopter cut straight across: 625 metres.') },
  { e: -1130, n: 1010, nom: L('Pied du delta', 'Foot of the delta'), but: L('Rejoins l’ancien delta, au nord. Il faudra plusieurs vols.', 'Reach the ancient delta, to the north. It will take several flights.'), dit: L('Ingenuity a atteint le delta au printemps 2022, puis a continué jusqu’au 18 janvier 2024. Ce jour-là, ses pales ont touché le sable à l’atterrissage. Il y est toujours.', 'Ingenuity reached the delta in spring 2022 and kept flying until 18 January 2024. That day its blades struck the sand on landing. It is still there.') },
];
const TOUCHES = { ArrowUp: 'av', KeyW: 'av', KeyZ: 'av', ArrowDown: 'ar', KeyS: 'ar', ArrowLeft: 'g', KeyA: 'g', KeyQ: 'g', ArrowRight: 'd', KeyD: 'd', Space: 'h', ShiftLeft: 'b', ShiftRight: 'b' };
const VUES = [L('Vue de suivi', 'Chase view'), L('Caméra avant', 'Front camera'), L('Caméra du dessous', 'Belly camera')];
const CAUSE: Record<string, string> = { rocher: L('Une pale a touché un rocher.', 'A blade hit a rock.'), pente: L('Le sol était trop en pente.', 'The ground was too steep.'), vite: L('Tu glissais encore en touchant le sol.', 'You were still sliding when you touched the ground.') };
interface Bord { h: number; v: number; bat: number; tr: number; but: number; cap: number; etat: Etat; vols: number; total: number; dit: number; secours: boolean; cause: string; tenu: number; route: number }

export function Vol({ meta }: { meta: Mode }) {
  const [reel, setReel] = useState<Reel | null>(null); const [fail, setFail] = useState(false);
  useEffect(() => { let off = false; charge('jezero').then((r) => !off && setReel(r)).catch(() => !off && setFail(true)); return () => { off = true; }; }, []);
  const cv = useRef<HTMLDivElement>(null); const pin = useRef<HTMLDivElement>(null); const held = useHeld(true, TOUCHES);
  const [ready, setReady] = useState(false); const [photo, setPhoto] = useState(false); const [vue, setVue] = useState(0); const [but, setBut] = useState(0); const [ici, setIci] = useState(-1); const [fin, setFin] = useState(false); const [seance, setSeance] = useState<Seance | null>(null);
  const [b, setB] = useState<Bord>({ h: 0, v: 0, bat: 1, tr: 0, but: 0, cap: 0, etat: 'pose', vols: 0, total: 0, dit: 0, secours: false, cause: '', tenu: 0, route: 0 });
  const api = useRef<{ champ: (k: number) => void; photo: (w: number) => HTMLCanvasElement; toile: HTMLCanvasElement; film: (on: boolean) => void; pause: (on: boolean) => void; va: (k: number) => void; attendre: () => void; refaire: () => void; ou: () => Repere } | null>(null);
  const regard = useRef(0); regard.current = vue; const arret = useRef(false); arret.current = photo; const revoir = (on: boolean) => { api.current?.film(on); setSeance(on ? { k: 0, pause: false } : null); if (!on) unlock('film'); };
  const [carte, setCarte] = useState(() => read('carte', false)); const plan = () => { sfx.click(); setCarte(!carte); write('carte', !carte); }; const touche = useRef<(k: string) => void>(() => undefined); touche.current = (k) => { if (photo || seance) return; if (k === 'c') plan(); if (k === 'v') { sfx.click(); setVue((x) => (x + 1) % 3); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) touche.current(e.key.toLowerCase()); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  const mt = useManette(); useEffect(() => setPlace('mars'), []);
  useEffect(() => {
    if (!reel) return; const c = document.createElement('canvas'); c.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; cv.current!.replaceChildren(c); const lieu = decor('mars'); const { m, sun, wide, S } = lieu; const jour = course(S); const nord = jour.nord; plante(m, reel, nord, 300);
    let e: Terrain; try { e = new Terrain(c, m, { dir: S, large: (wide / 2 / 180) * Math.PI, teinte: sun }, allege(), true, true, []); } catch { setFail(true); return; }
    const sol = (x: number, z: number) => altitude(m, x, z, 0.12); const [cn, sn] = [Math.cos(nord), Math.sin(nord)]; const pts0 = ETAPES.map((g, i) => (i ? { x: g.e * cn - g.n * sn, z: -g.e * sn - g.n * cn, nom: g.nom } : { x: e.x, z: e.z, nom: g.nom })); /* le deuxième terrain est à 129 mètres du premier */ pts0[1].x += e.x; pts0[1].z += e.z;
    const r = new Helico(sol, (x, z, k) => e.obstacles(x, z, k + 0.6)); r.pose(e.x, e.z, Math.atan2(pts0[1].x - e.x, pts0[1].z - e.z)); let depart = { x: r.x, z: r.z, cap: r.cap };
    const caisse = e.piece(corps(), true, true, true, 0.14); const rotors = [1, -1].map((s) => e.piece(rotor(s), true, true, false, 0.14)); void officielle().then((g) => { if (!dead) [caisse, ...rotors].forEach((p, i) => { const q = g[i]; if (q) e.refais(p, q); }); }); e.contact(caisse, [0, 0, 0], 0.42, 0.5, e.couvert ? 0.6 : 0.4); const astres = voisine('mars', lieu); const son = pales(); const lis = lecteur();
    let [raf, last, t, bord, dead, tire, oy, op, init, cx, cy, cz] = [0, 0, 0, 0, false, 0, 0, 0, false, 0, 0, 0]; let [cible, tenu, haute, heure, nuit, sale, dit, poudre] = [0, 0, false, jour.h0, 0, true, -1, 0]; let angle = 0; let presse = false; let casse = false;
    const [q, qa, eu, v3, un, axe, vers, trait] = [new T.Quaternion(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Vector3(1, 1, 1), new T.Vector3(0, 1, 0), new T.Vector3(), new T.Vector3()];
    const place = () => { eu.set(r.tangage, r.cap, r.roulis, 'YXZ'); q.setFromEuler(eu); caisse.compose(v3.set(r.x, r.y, r.z), q, un); HAUTEURS.forEach((h, i) => { v3.set(0, h, 0).applyQuaternion(q).add(trait.set(r.x, r.y, r.z)); qa.copy(q).multiply(new T.Quaternion().setFromAxisAngle(axe, (i ? -1 : 1) * angle + i)); rotors[i].compose(v3, qa, un); }); };
    const camera = (dt: number) => {
      const [s, co] = [Math.sin(r.cap), Math.cos(r.cap)]; e.penche = 0;
      if (regard.current) { const avant = regard.current === 1; eu.set(r.tangage, r.cap, r.roulis, 'YXZ'); v3.set(0, avant ? 0.17 : 0.1, avant ? 0.14 : 0).applyEuler(eu); e.x = r.x + v3.x; e.z = r.z + v3.z; e.sol = sol(e.x, e.z); e.haut = Math.max(0.08, r.y + v3.y - e.sol); e.yaw = r.cap + Math.PI + (avant ? oy : 0); e.pitch = avant ? -r.tangage - 0.38 + op : -1.5 - r.tangage; e.penche = r.roulis * (avant ? Math.cos(oy) : 0); init = false; return; }
      const w = r.cap + Math.PI + oy; const loin = 4.2; const pit = Math.max(-0.12, Math.min(1.3, 0.3 + op)); const [tx, tz, ty] = [r.x + Math.sin(w) * loin * Math.cos(pit), r.z + Math.cos(w) * loin * Math.cos(pit), r.y + 0.5 + Math.sin(pit) * loin]; const k = init ? 1 - Math.exp(-dt * 6) : 1; init = true; cx += (tx - cx) * k + (k < 1 ? r.vx * dt * 0.82 : 0); cz += (tz - cz) * k + (k < 1 ? r.vz * dt * 0.82 : 0); cy += (ty - cy) * k + (k < 1 ? r.vy * dt * 0.7 : 0); const g = sol(cx, cz); cy = Math.max(cy, g + 0.35);
      e.x = cx; e.z = cz; e.sol = g; e.haut = cy - g; const [dx, dy, dz] = [r.x + s * 0.3 - cx, r.y + 0.45 - cy, r.z + co * 0.3 - cz]; e.yaw = Math.atan2(-dx, -dz); e.pitch = Math.atan2(dy, Math.hypot(dx, dz)) - 0.1;
    };
    const bobine = new Bobine([3, 4, 5]); let film: Film | null = null; let garde: { r: Partial<Helico>; fov: number } | null = null; let ditF = 0;
    const joue = (dt: number, now: number) => { const f = film!; if (f.neuf || !f.pause) { const va = f.avance(dt); const s = f.sujet(); Object.assign(r, { x: s[0], y: s[1], z: s[2], cap: s[3], tangage: s[4], roulis: s[5] }); e.jusque = f.instant; if (va) { t += dt; angle += s[6] * 2.4; } son.set(va ? s[6] : 0, 0.4, 6); f.filme(c.clientWidth / Math.max(1, c.clientHeight)); } if (now - ditF > 100) { ditF = now; setSeance({ k: f.duree ? f.p / f.duree : 1, pause: f.pause }); } };
    const projette = (on: boolean) => { if (on && !film && bobine.route > 5) { garde = { r: { x: r.x, y: r.y, z: r.z, cap: r.cap, tangage: r.tangage, roulis: r.roulis }, fov: e.fov }; film = new Film(bobine, e, 0.45); } else if (!on && film) { film = null; e.jusque = 1e9; Object.assign(r, garde!.r); e.fov = garde!.fov; init = false; } };
    const etiquette = () => { const n = pin.current; if (!n) return; const g = pts0[cible]; if (!g || arret.current || film || (cible === 0 && r.etat !== 'pose')) { n.style.visibility = 'hidden'; return; } const d = vers.set(g.x - e.x, altitude(m, g.x, g.z, 2) + (cible ? 5 : 1.6) - e.sol - e.haut, g.z - e.z); const w = e.ecran(d.normalize()); if (!w || w[0] < 40 || w[0] > c.clientWidth - 40) { n.style.visibility = 'hidden'; return; } n.style.visibility = 'visible'; n.style.transform = `translate(-50%,-100%) translate(${w[0]}px,${Math.max(120, w[1])}px)`; };
    const nuage = (n: number, k: number) => { const g = sol(r.x, r.z); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; const u = 0.35 + Math.random() * 0.5; e.grainDe(t, [r.x + Math.sin(a) * u, g + 0.03, r.z + Math.cos(a) * u], [Math.sin(a) * 1.7 * k, 0.12 + Math.random() * 0.3 * k, Math.cos(a) * 1.7 * k], 1.6, 0.16); } };
    const pose = (choc: number) => {
      vibre(Math.min(0.5, choc * 0.25), 130); cogne(Math.min(2, choc)); nuage(10, 0.7); depart = { x: r.x, z: r.z, cap: r.cap }; const g = pts0[cible]; if (!g) return; const d = Math.hypot(g.x - r.x, g.z - r.z); const fait = cible ? d < 25 : tenu >= 10; if (!cible) { if (!fait) tenu = 0; } if (!fait) return;
      dit = cible; setIci(cible); cible++; setBut(cible); sfx.discover(); if (cible === ETAPES.length) { const old = read<number>('helico', 0); if (!old || r.vols < old) write('helico', r.vols); setFin(true); recordResult({ mode: 'helico', daily: false, won: true, points: old ? 25 : 80 }); unlock('helico'); announce(L('Traversée terminée', 'Crossing complete'), L(`${r.vols} vols`, `${r.vols} flights`)); }
    };
    const avance = (dt: number) => {
      const h = held.current; const g = lis(); const un1 = (x: number) => Math.max(-1, Math.min(1, x)); const av = un1((h.av ? 1 : 0) - (h.ar ? 1 : 0) + (g?.y ?? 0)); const vire = un1((h.g ? 1 : 0) - (h.d ? 1 : 0) - (g?.x ?? 0)); const monte = un1((h.h ? 1 : 0) - (h.b ? 1 : 0) + (g ? g.rt - g.lt : 0));
      if (g) { if (g.presse('y')) touche.current('v'); if (g.presse('bas')) touche.current('c'); if (g.rx || g.ry) { oy -= g.rx * dt * 2.2; op = Math.max(-0.9, Math.min(1, op + g.ry * dt * 1.4 * (regard.current ? 1 : -1) * (regardInverse() ? -1 : 1))); } } t += dt;
      if (nuit) { nuit = Math.max(0, nuit - dt / 4.2); heure = jour.h0 + 24 * (1 - nuit); r.batterie = Math.max(r.batterie, (1 - nuit) ** 0.7); if (!nuit) { heure = jour.h0; r.batterie = 1; } jour.va(heure); e.eclaire(); } else if (!(presse && monte > 0)) { presse = false; if (monte > 0 && dit >= 0 && r.etat === 'pose') { dit = -1; setIci(-1); }
        const etait = r.etat; const choc = r.pas(dt, av, vire, monte); if (r.etat === 'casse' && !casse) { casse = true; cogne(3); vibre(0.9, 400); nuage(30, 1.4); } else if (choc) { presse = monte > 0; pose(choc); } if (etait !== 'vol' && r.etat === 'vol') bobine.note(dt, [r.x, r.y, r.z, r.cap, r.tangage, r.roulis, 1]); }
      if (r.etat === 'vol') { if (!cible) { haute = r.haut > 2.4; if (haute) tenu += dt; } bobine.note(dt, [r.x, r.y, r.z, r.cap, r.tangage, r.roulis, r.regime]); if (r.vitesse > 0.6 && !tire) { const k = Math.exp(-dt * 0.8); oy *= k; op *= k; } }
      e.instant = bobine.instant; angle += r.regime ** 2 * 2.4 + (r.regime > 0 && r.regime < 0.6 ? r.regime * 0.4 : 0); if (r.regime > 0.6 && r.haut < 1.8 && (poudre += dt) > 0.05) { poudre = 0; nuage(2, 1 - r.haut / 2.4); } son.set(r.regime, Math.min(1, Math.abs(r.vy) * 0.3 + r.vitesse * 0.06), regard.current ? 0 : 4);
    };
    if (import.meta.env.DEV) Object.assign(window, { $sol: e, $he: r, $pts: pts0, $pas: (n: number, k: Record<string, boolean>) => { Object.assign(held.current, k); for (let i = 0; i < n; i++) avance(1 / 60); init = false; camera(1); image(); } });
    const image = () => { place(); e.astres(astres, sun); e.heure = t; e.dessine(t); etiquette(); };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; const dt = Math.min(0.05, vrai / 1000); if (film) { joue(dt, now); e.regle(now, vrai, !film.pause, true); image(); sale = true; return; } if (arret.current) { son.set(0, 0, 0); if (sale || tire) { sale = false; camera(dt); image(); } return; }
      avance(dt); camera(dt); e.regle(now, vrai, r.vitesse > 0.05 || !!tire || !!nuit, true); image(); sale = true;
      if (now - bord > 100) { bord = now; const g = pts0[Math.min(cible, pts0.length - 1)]; setB({ h: r.haut, v: r.vitesse, bat: r.batterie, tr: r.regime * REGIME, but: Math.hypot(g.x - r.x, g.z - r.z), cap: e.yaw - Math.atan2(-(g.x - e.x), -(g.z - e.z)), etat: r.etat, vols: r.vols, total: r.total, dit: nuit, secours: r.secours && r.etat === 'vol', cause: r.cause, tenu, route: r.route }); }
    };
    api.current = { champ: (k) => { e.focale = k; }, photo: (w) => e.photo(w), toile: c, film: projette, pause: (on) => { if (film) film.pause = on; }, va: (k) => { if (film) { film.va(k); ditF = 0; } }, attendre: () => { if (r.etat === 'pose' && !nuit) nuit = 1; }, refaire: () => { r.pose(depart.x, depart.z, depart.cap); r.batterie = 1; tenu = 0; casse = false; init = false; bobine.vide(); }, ou: () => ({ x: r.x, z: r.z, regard: e.yaw, nord, m, lieux: pts0.map((g, i) => ({ ...g, but: i === cible })), trajet: bobine.chemin }) };
    let work = window.setTimeout(function debut() { if (dead) return; if (!e.pret()) { work = window.setTimeout(debut, 30); return; } e.taille(); camera(1); image(); setReady(true); raf = requestAnimationFrame(loop); }, 40);
    const ro = new ResizeObserver(() => { if (!e.mort) { e.taille(); sale = true; } }); ro.observe(c); const pts = new Map<number, [number, number]>(); const zoom = (k: number) => { e.fov = Math.max(20, Math.min(80, e.fov * k)); };
    const down = (v: PointerEvent) => { c.setPointerCapture(v.pointerId); pts.set(v.pointerId, [v.clientX, v.clientY]); tire = 1; };
    const move = (v: PointerEvent) => { const o = pts.get(v.pointerId); if (!o) return; const [dx, dy] = [(v.clientX - o[0]) / e.grain, (v.clientY - o[1]) / e.grain]; if (pts.size === 1 && film) { e.yaw += dx * sens(); e.pitch = Math.max(-1.3, Math.min(1.4, e.pitch + dy * sens())); } else if (pts.size === 1) { oy += dx * (regard.current ? sens() : -1.6); op = Math.max(-0.9, Math.min(1, op + dy * (regard.current ? sens() : 1.2))); } pts.set(v.pointerId, [v.clientX, v.clientY]); };
    const up = (v: PointerEvent) => { pts.delete(v.pointerId); if (!pts.size) tire = 0; }; const roue = (v: WheelEvent) => { v.preventDefault(); zoom(Math.exp(Math.max(-200, Math.min(200, v.deltaY)) * 0.0012)); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', roue, { passive: false });
    return () => { dead = true; window.clearTimeout(work); cancelAnimationFrame(raf); ro.disconnect(); son.stop(); api.current = null; e.dispose(); };
  }, [reel]); // eslint-disable-line react-hooks/exhaustive-deps
  const suite = ETAPES[but]; const pose = b.etat === 'pose'; const faible = b.bat < 0.3;
  return (
    <div className="relative h-[calc(100dvh-65px)] min-h-[460px] w-full select-none overflow-hidden bg-black text-papier" {...(photo || seance ? { 'data-photo': '' } : {})} data-testid="helico" data-ready={ready || fail} data-but={but} data-etat={b.etat}>
      <div data-garde className={`h-full w-full transition-opacity duration-1000 ${ready ? 'opacity-100' : 'opacity-0'}`}><div ref={cv} className="h-full w-full" /></div>
      {!ready && !fail && <p className="absolute inset-0 grid place-items-center text-xl" role="status">{L('Le cratère Jezero se forme…', 'Shaping Jezero crater…')}</p>}
      {fail && <p className="absolute inset-0 grid place-items-center p-6 text-center text-xl">{L('Le relief n’a pas pu s’afficher. Vérifie ta connexion, ou essaie avec Chrome, Edge ou Firefox à jour.', 'The landscape could not be shown. Check your connection, or try an up-to-date Chrome, Edge or Firefox.')}</p>}
      {photo && <Photo nom="ingenuity" cible={() => api.current?.toile ?? null} rendre={(w) => api.current?.photo(w) ?? null} champ={(k) => api.current?.champ(k)} onClose={() => setPhoto(false)} />}
      {seance && !photo && <Rejeu nom={L('Vol d’Ingenuity', 'Ingenuity flight')} toile={() => api.current?.toile ?? null} s={seance} onPause={(v) => { api.current?.pause(v); setSeance((x) => x && { ...x, pause: v }); }} onVa={(k) => api.current?.va(k)} onPhoto={() => { api.current?.pause(true); setPhoto(true); }} onClose={() => revoir(false)} />}
      {suite && <div ref={pin} className="pointer-events-none invisible absolute left-0 top-0 flex flex-col items-center whitespace-nowrap text-base font-semibold [text-shadow:0_0_4px_#000,0_0_8px_#000]"><span>{suite.nom}</span>{but > 0 && <span className="tabular-nums text-soleil">{num(b.but)} m</span>}<i className="mt-1 h-7 w-px bg-papier" /></div>}
      <div className="pointer-events-none absolute left-0 top-0 max-w-[calc(100%-9rem)] px-4 pt-4 sm:px-6"><h1 className="text-2xl leading-none [text-shadow:0_1px_8px_#000] sm:text-4xl">{meta.name}</h1><p className="mt-2 hidden text-base [text-shadow:0_1px_4px_#000] sm:block">{L('Cratère Jezero, relief mesuré par la NASA', 'Jezero crater, landscape measured by NASA')}</p></div>
      {carte && ready && <Reperes ou={() => api.current?.ou() ?? null} className="left-4 top-[5.5rem] sm:left-6 sm:top-[7rem]" />}
      <div className="absolute right-3 top-3 flex flex-col items-end gap-2 sm:right-5 sm:top-4">
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => touche.current('v')} data-testid="he-vue"><Eye className="h-5 w-5" /> {VUES[(vue + 1) % 3]}</button>
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), setPhoto(true))} data-testid="he-photo"><Camera className="h-5 w-5" /> {L('Photo', 'Photo')}</button>
        <button className={`${carte ? 'ap-btn' : 'ap-ghost'} !px-3 !py-2 !text-base`} aria-pressed={carte} onClick={plan} data-testid="he-carte"><Plan className="h-5 w-5" /> {L('Carte', 'Map')}</button>
        {pose && b.total > 25 && <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), revoir(true))} data-testid="he-revoir"><Clapperboard className="h-5 w-5" /> {L('Revoir', 'Watch')}</button>}
      </div>
      <div className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pb-4 pt-16 sm:px-6`}>
        {b.etat === 'casse' && <div className="pointer-events-auto mb-4 flex flex-wrap items-center gap-3 text-lg" role="alert"><b>{CAUSE[b.cause]} {L('Le vol est fini.', 'The flight is over.')}</b><button className="ap-btn !px-4 !py-2 !text-base" onClick={() => (sfx.click(), api.current?.refaire())} data-testid="he-refaire"><RotateCcw className="h-5 w-5" /> {L('Reprendre au dernier atterrissage', 'Restart from the last landing')}</button></div>}
        {ici >= 0 && <div className="mb-3 max-w-2xl" aria-live="polite" data-testid="he-lieu"><h2 className="text-2xl [text-shadow:0_1px_6px_#000]">{ETAPES[ici].nom}</h2><p className="mt-1 text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg">{ETAPES[ici].dit}</p>{fin && <p className="mt-1 text-base text-soleil sm:text-lg">{L(`Traversée finie en ${b.vols} vols et ${num(b.total / 1000, 2)} km. Le vrai Ingenuity a parcouru 17 km. Tu peux continuer à voler.`, `Crossing finished in ${b.vols} flights and ${num(b.total / 1000, 2)} km. The real Ingenuity covered 17 km. You can keep flying.`)}</p>}</div>}
        {ici < 0 && suite && b.etat !== 'casse' && <p className="mb-3 max-w-2xl text-lg font-semibold leading-snug [text-shadow:0_1px_4px_#000] sm:text-xl" data-testid="he-but">{b.secours ? L('Batterie vide : il descend et se pose tout seul.', 'Battery empty: it is coming down on its own.') : b.etat === 'lance' ? L('Les rotors prennent leur vitesse. Garde la montée enfoncée.', 'The rotors are spinning up. Keep holding climb.') : !but && b.etat === 'vol' ? (b.tenu >= 10 ? L('C’est bon. Redescends et pose-toi.', 'Good. Come down and land.') : L(`Tiens au-dessus de 2,5 mètres : encore ${Math.ceil(10 - b.tenu)} s.`, `Hold above 2.5 metres: ${Math.ceil(10 - b.tenu)} s to go.`)) : suite.but}</p>}
        {ici < 0 && !b.vols && pose && <p className="mb-3 max-w-2xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg">{L('Il pèse 1,8 kilo. Dans cet air si fin, ses pales tournent cinq fois plus vite que celles d’un hélicoptère terrestre. Au moment de t’arrêter, il glisse longtemps.', 'It weighs 1.8 kilos. In air this thin, its blades spin five times faster than those of a helicopter on Earth. When you want to stop, it keeps gliding.')}</p>}
        {pose && b.vols > 0 && b.bat < 0.97 && <div className="pointer-events-auto mb-3"><button className={`${faible ? 'ap-btn' : 'ap-ghost'} !px-4 !py-2 !text-base`} disabled={b.dit > 0} onClick={() => (sfx.click(), api.current?.attendre())} data-testid="he-attendre"><Sun className="h-5 w-5" /> {b.dit > 0 ? L('Le panneau recharge la batterie…', 'The panel is charging the battery…') : L('Attendre un jour de soleil', 'Wait for a day of sunshine')}</button></div>}
        <div className="flex flex-wrap items-end gap-x-7 gap-y-1 text-base [text-shadow:0_1px_4px_#000]">
          <p className="leading-none"><b className="text-4xl font-bold tabular-nums sm:text-5xl" data-testid="he-h">{num(b.h, 1)}</b> {L('m de haut', 'm up')}</p>
          <p className="tabular-nums"><b className="text-xl">{num(b.v, 1)}</b> m/s</p>
          <p className="w-36 tabular-nums"><span className={faible ? 'font-semibold text-soleil' : ''}>{L('Batterie', 'Battery')} {num(b.bat * AUTONOMIE)} s</span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-papier/25" aria-hidden><i className={`block h-full ${faible ? 'bg-soleil' : 'bg-papier'}`} style={{ width: `${b.bat * 100}%` }} /></span></p>
          <p className="hidden tabular-nums sm:block">{num(Math.round(b.tr / 10) * 10)} {L('tours/min', 'rpm')}</p>
          {suite && but > 0 && <p className="flex items-center gap-2 font-semibold"><Navigation className="h-6 w-6 text-soleil" style={{ transform: `rotate(${(b.cap * 180) / Math.PI - 45}deg)` }} aria-hidden /> {suite.nom}, <span className="tabular-nums">{num(b.but)} m</span></p>}
          {<Touches className="lg:ml-auto" list={mt ? [[[mt.rt], L('monter', 'climb')], [[mt.lt], L('descendre', 'descend')], [[L('Stick gauche', 'Left stick')], L('voler', 'fly')], [[mt.y], L('changer de vue', 'change view')]] : [[[L('Espace', 'Space')], L('monter', 'climb')], [[L('Maj', 'Shift')], L('descendre', 'descend')], [[L('Z', 'W'), 'S'], L('avancer, reculer', 'forward, back')], [[L('Q', 'A'), 'D'], L('tourner', 'turn')], [['V'], L('vue', 'view')]]} />}
        </div>
      </div>
    </div>
  );
}
