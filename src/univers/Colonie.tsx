import { Minus, Package, Plus, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { Site } from '../components/Site';
import { BUILDS, plans, TOP, type Build, type Monde } from '../lib/base';
import { allege } from '../lib/confort';
import { L } from '../lib/i18n';
import { batir, caisse, PLAN, RAYON } from './base3d';
import { decor, voisine } from './Sol';
import { altitude, Terrain } from './terrain';
import { RELIEFS, type Relief } from './terrains';

const DEG = Math.PI / 180;
/** Ce qui distingue les cinq sites : le relief tiré, la course du Soleil, et la vue d'arrivée. */
const PROFIL: Record<Monde, { graine: number; relief: Partial<Relief>; soleil: [number, number]; large: number; vue: [number, number] }> = {
  mars: { graine: 4127, relief: { crat: 0.28, col: [0.35, -0.94] }, soleil: [128, 33], large: 0.0031, vue: [0.55, 0.42] },
  lune: { graine: 8831, relief: { crat: 0.95, col: [-0.5, -0.86] }, soleil: [112, 13], large: 0.00465, vue: [0.35, 0.5] },
  // Le Soleil y est 2,6 fois plus large, et bas comme à tous les pôles.
  mercure: { graine: 6143, relief: { crat: 0.9, col: [0.4, -0.92] }, soleil: [122, 16], large: 0.012, vue: [0.45, 0.46] },
  callisto: { graine: 7741, relief: { crat: 0.6, col: [0, -1], rock: [100, 90, 80], dark: [50, 43, 38], tache: [128, 122, 115] }, soleil: [104, 27], large: 0.0009, vue: [0.12, 0.2] },
  titan: { graine: 5227, relief: { col: [0.3, -0.95] }, soleil: [120, 38], large: 0, vue: [0.5, 0.42] },
};
const [PRES, LOIN] = [13, 620];
interface Props { monde: Monde; niveaux: Record<string, number>; equipes: string[]; choisi: Build | null; onChoisi: (id: Build | null) => void; livree: number; onCaisse: () => void }

/** La base vue en 3D, du ciel jusqu'au pied des bâtiments. Le terrain est celui du mode « au sol », nivelé pour le chantier. */
export function Colonie({ monde, niveaux, equipes, choisi, onChoisi, livree, onCaisse }: Props) {
  const boite = useRef<HTMLDivElement>(null); const noms = useRef<HTMLDivElement>(null); const [pret, setPret] = useState(false); const [panne, setPanne] = useState(false);
  const api = useRef<{ refais: () => void; vers: (id: Build | null) => void; zoom: (k: number) => void; caisse: (k: number) => void } | null>(null);
  const depart = useRef({ niveaux, equipes, livree }); depart.current = { niveaux, equipes, livree };
  useEffect(() => {
    const cv = document.createElement('canvas'); cv.className = 'block h-full w-full cursor-grab touch-none active:cursor-grabbing'; boite.current!.replaceChildren(cv); setPret(false);
    const P = PROFIL[monde]; const mince = allege(); const [az, el] = [P.soleil[0] * DEG, P.soleil[1] * DEG]; const m: Relief = { ...RELIEFS[monde], ...P.relief, graine: P.graine };
    let e: Terrain; try { e = new Terrain(cv, m, { dir: new T.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), large: P.large, teinte: [255, 250, 242] }, mince, false, true, []); } catch { setPanne(true); return; }
    if (monde === 'callisto') { /* Vue de ce côté de Valhalla, Jupiter est à 9 degrés au-dessus de l'horizon. */ const d = decor(monde); const j = 9 * DEG; e.astres(voisine(monde, { ...d, vue: new T.Vector3(-Math.sin(0.12) * Math.cos(j), Math.sin(j), -Math.cos(0.12) * Math.cos(j)), S: new T.Vector3(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)) }), [255, 250, 242]); }
    const [X, Z] = [e.x, e.z]; const H0 = e.terrasse(X, Z, RAYON); e.fov = 52;
    const pose = e.piece(batir(monde, depart.current.niveaux, depart.current.equipes)); pose.makeTranslation(X, H0 + 0.02, Z); const colis = e.piece(caisse(monde), true, true, false); colis.makeScale(0, 0, 0); colis.setPosition(X, H0 - 50, Z);
    // Ce que l'on regarde, d'où, et où l'on veut aller : la caméra rejoint sa consigne en douceur.
    const but = { x: 0, z: 0, h: 3, d: 118, az: P.vue[0], el: P.vue[1] }; const la = { ...but, d: 330, el: 0.95 }; const cles = ['x', 'z', 'h', 'd', 'az', 'el'] as const;
    let [raf, last, mort, sale, tire] = [0, 0, false, true, 0]; let ou: [number, number] | null = null; const v = new T.Vector3(); const doigts = new Map<number, [number, number]>(); let ecart = 0; let bouge = 0; let [W, H] = [1, 1];
    const camera = () => {
      const c = Math.cos(la.el) * la.d; const [x, z] = [X + la.x + Math.sin(la.az) * c, Z + la.z + Math.cos(la.az) * c]; const g = altitude(m, x, z, 0.5); const y = Math.max(H0 + la.h + Math.sin(la.el) * la.d, g + 1.2);
      e.x = x; e.z = z; e.sol = g; e.haut = y - g; e.yaw = la.az; e.pitch = Math.atan2(H0 + la.h - y, Math.hypot(x - X - la.x, z - Z - la.z)); e.pres = Math.max(0.1, la.d * 0.025);
    };
    /** Les étiquettes suivent les bâtiments. La plus proche garde sa place, les autres montent d'un cran si elles se gênent. */
    const etiquettes = () => {
      const n = noms.current; if (!n) return; const pris: [number, number, number, number][] = []; const haut = W < 640 ? 118 : W < 1024 ? 190 : 96; const l: { o: HTMLElement; x: number; y: number; f: number }[] = [];
      for (const o of n.children as Iterable<HTMLElement> & HTMLCollection) { const id = o.dataset.lieu as Build | 'caisse'; const p = id === 'caisse' ? (ou ? { x: ou[0], z: ou[1], haut: 3.4 } : null) : PLAN[id]; const q = p && e.point(X + p.x, H0 + (id === 'caisse' || (depart.current.niveaux[id] ?? 0) ? p.haut : 1.6), Z + p.z, v); if (!q || q.x < 0 || q.x > W || q.y < 0 || q.y > H) { o.style.visibility = 'hidden'; continue; } l.push({ o, x: q.x, y: q.y, f: q.z }); }
      l.sort((a, b) => a.f - b.f); for (const k of l) { const [w, h] = [k.o.offsetWidth, k.o.offsetHeight]; const x = Math.max(6, Math.min(W - w - 6, k.x - w / 2)); let y = k.y - h - 6; for (let i = 0; i < 6 && pris.some((r) => x < r[2] + 4 && x + w > r[0] - 4 && y < r[3] + 3 && y + h > r[1] - 3); i++) y -= h + 4; if (y < haut) { if (k.y < haut + 10) { k.o.style.visibility = 'hidden'; continue; } y = haut; if (pris.some((r) => x < r[2] && x + w > r[0] && y < r[3] && y + h > r[1])) { k.o.style.visibility = 'hidden'; continue; } } pris.push([x, y, x + w, y + h]); k.o.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; k.o.style.visibility = 'visible'; }
    };
    const image = () => { camera(); e.dessine(0); etiquettes(); };
    const boucle = (now: number) => {
      raf = requestAnimationFrame(boucle); if (last && now - last < 5.5) return; const vrai = last ? now - last : 16; last = now; const k = 1 - Math.exp(-Math.min(0.06, vrai / 1000) * 5); let ecarts = 0;
      for (const c of cles) { const d = but[c] - la[c]; ecarts += Math.abs(d) / (c === 'd' ? la.d : c === 'x' || c === 'z' || c === 'h' ? la.d * 0.5 : 1); la[c] += d * k; } const actif = ecarts > 0.0006; if (actif) sale = true; else for (const c of cles) la[c] = but[c];
      if (e.regle(now, vrai, actif || !!tire)) sale = true; if (!sale) return; sale = false; image(); if (e.manque) sale = true;
    };
    const borne = () => { but.d = Math.max(PRES, Math.min(LOIN, but.d)); but.el = Math.max(0.05, Math.min(1.45, but.el)); const r = Math.hypot(but.x, but.z); if (r > RAYON) { but.x *= RAYON / r; but.z *= RAYON / r; } };
    api.current = {
      refais: () => { e.refais(pose, batir(monde, depart.current.niveaux, depart.current.equipes)); sale = true; }, zoom: (k) => { but.d *= k; borne(); },
      vers: (id) => { if (!id) { Object.assign(but, { x: 0, z: 0, h: 3, d: 118, el: P.vue[1] }); return; } const p = PLAN[id]; Object.assign(but, { x: p.x, z: p.z, h: p.haut * 0.38, d: Math.max(24, p.r * 3), el: Math.min(but.el, 0.42) }); },
      caisse: (k) => { if (!k) { ou = null; colis.makeScale(0, 0, 0); colis.setPosition(X, H0 - 50, Z); } else { const l: [number, number][] = [[-34, 24], [8, 12], [-9, -36], [34, 12], [-37, -3], [14, 42]]; ou = l[k % l.length]; colis.makeRotationY(k % 6); colis.setPosition(X + ou[0], altitude(m, X + ou[0], Z + ou[1]), Z + ou[1]); } sale = true; },
    };
    api.current.caisse(depart.current.livree);
    if (import.meta.env.DEV) Object.assign(window, { $base: { e, but, la, sommets: () => pose && batir(monde, depart.current.niveaux).attributes.position.count } });
    const bas = (p: PointerEvent) => { cv.setPointerCapture(p.pointerId); doigts.set(p.pointerId, [p.clientX, p.clientY]); ecart = 0; bouge = 0; tire = p.button === 2 || p.shiftKey ? 2 : 1; };
    const glisse = (p: PointerEvent) => {
      const q = doigts.get(p.pointerId); if (!q) return; const [dx, dy] = [p.clientX - q[0], p.clientY - q[1]]; doigts.set(p.pointerId, [p.clientX, p.clientY]); bouge += Math.abs(dx) + Math.abs(dy);
      if (doigts.size === 2) { const [a, b] = [...doigts.values()]; const g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) but.d *= ecart / g; ecart = g; }
      if (tire === 2 || doigts.size === 2) { const k = (la.d / H) * (doigts.size === 2 ? 0.5 : 1); const [s, c] = [Math.sin(la.az), Math.cos(la.az)]; but.x += (-dx * c - dy * s) * k; but.z += (dx * s - dy * c) * k; } else { but.az -= dx * 0.0052; but.el += dy * 0.0042; } borne();
    };
    const haut = (p: PointerEvent) => { doigts.delete(p.pointerId); ecart = 0; if (!doigts.size) tire = 0; }; const menu = (p: Event) => p.preventDefault();
    const roue = (w: WheelEvent) => { w.preventDefault(); but.d *= Math.exp(Math.max(-200, Math.min(200, w.deltaY)) * 0.0016); borne(); };
    cv.addEventListener('pointerdown', bas); cv.addEventListener('pointermove', glisse); cv.addEventListener('pointerup', haut); cv.addEventListener('pointercancel', haut); cv.addEventListener('contextmenu', menu); cv.addEventListener('wheel', roue, { passive: false });
    let t = window.setTimeout(function debut() { if (mort) return; if (!e.pret()) { t = window.setTimeout(debut, 30); return; } e.taille(); [W, H] = [cv.clientWidth, cv.clientHeight]; image(); setPret(true); raf = requestAnimationFrame(boucle); }, 40);
    const ro = new ResizeObserver(() => { if (e.mort) return; e.taille(); [W, H] = [cv.clientWidth, cv.clientHeight]; sale = true; }); ro.observe(cv);
    return () => { mort = true; api.current = null; window.clearTimeout(t); cancelAnimationFrame(raf); ro.disconnect(); e.dispose(); cv.remove(); };
  }, [monde]);
  const forme = `${BUILDS.map((b) => niveaux[b.id] ?? 0).join()}/${equipes.join()}`; const vu = useRef(`${monde}${forme}`);
  useEffect(() => { const c = `${monde}${forme}`; if (vu.current !== c && vu.current.startsWith(monde)) api.current?.refais(); vu.current = c; }, [monde, forme]);
  useEffect(() => { api.current?.vers(choisi); }, [choisi, monde]); useEffect(() => { api.current?.caisse(livree); }, [livree, monde]);
  if (panne) return monde === 'mars' ? <Site b={niveaux} /> : <p className="absolute inset-0 grid place-items-center bg-nuit px-6 text-center text-xl">{L('La vue 3D ne marche pas sur cet appareil. Tu peux quand même gérer la base ci-dessous.', '3D view does not work on this device. You can still run the base below.')}</p>;
  return (
    <div className="absolute inset-0 overflow-hidden bg-black" data-testid="colonie" data-ready={pret}>
      <div ref={boite} className={`h-full w-full transition-opacity duration-700 ${pret ? 'opacity-100' : 'opacity-0'}`} />
      {!pret && <p className="absolute inset-0 grid place-items-center text-xl" role="status">{L('Le terrain se forme…', 'Shaping the ground…')}</p>}
      <div ref={noms} className={`pointer-events-none absolute inset-0 ${pret ? '' : 'invisible'}`}>
        {plans(monde).map((b) => { const n = niveaux[b.id] ?? 0; const on = choisi === b.id; return <button key={b.id} data-lieu={b.id} onClick={() => onChoisi(on ? null : b.id)} aria-pressed={on} className={`pointer-events-auto absolute left-0 top-0 whitespace-nowrap rounded px-2 py-0.5 text-[15px] font-medium leading-tight ${on ? 'bg-soleil text-nuit' : n ? 'bg-black/60 text-papier hover:bg-black' : 'border border-dashed border-papier/50 bg-black/45 text-papier/85 hover:bg-black'}`} style={{ visibility: 'hidden' }} data-testid={`lieu-${b.id}`}>{b.name}{n > 0 && <span className="ml-1.5 tabular-nums opacity-80">{n}/{TOP}</span>}</button>; })}
        {livree > 0 && <button data-lieu="caisse" onClick={onCaisse} className="pointer-events-auto absolute left-0 top-0 inline-flex items-center gap-1.5 whitespace-nowrap rounded bg-soleil px-2.5 py-1 text-[15px] font-semibold text-nuit" style={{ visibility: 'hidden' }} data-testid="crate"><Package className="h-4 w-4" /> {L('Récupérer la caisse', 'Collect the crate')}</button>}
      </div>
      <div className="absolute bottom-8 right-3 flex flex-col gap-1.5 sm:right-5">
        <button className="ap-ghost !p-2" onClick={() => api.current?.zoom(0.6)} aria-label={L('Se rapprocher', 'Move closer')}><Plus className="h-5 w-5" /></button><button className="ap-ghost !p-2" onClick={() => api.current?.zoom(1.65)} aria-label={L('S’éloigner', 'Move away')} data-testid="base-loin"><Minus className="h-5 w-5" /></button><button className="ap-ghost !p-2" onClick={() => { onChoisi(null); api.current?.vers(null); }} aria-label={L('Vue d’ensemble', 'Overview')} data-testid="base-tout"><RotateCcw className="h-5 w-5" /></button>
      </div>
    </div>
  );
}
