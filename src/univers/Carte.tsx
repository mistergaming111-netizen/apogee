import { Crosshair, Minus, Plus, Ruler, Scaling, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AL, fold } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { big, length, num } from '../lib/unites';
import { Vignette } from './Comparer';
import { hote, LIEU, LIEUX, RAYONS, type Lieu, type Rayon } from './lieux';
import { genre } from './Monde';
import type { V } from './moteur';

export const TEINTE: Record<Rayon, string> = { sys: '#ffb454', engins: '#e9eef5', etoiles: '#ffe9a8', exo: '#5fd0c5', nebuleuses: '#ff86a8', trous: '#c79bff', galaxies: '#7fb2ff' };
/** De la proche banlieue de la Terre à l'horizon de l'Univers : à chaque cercle, on change de monde. */
const [LO, HI] = [4.7, Math.log10(4.65e10 * AL)];
const CERCLES: [number, string][] = [[1e6, L('1 million de km', '1 million km')], [1e9, L('1 milliard de km', '1 billion km')], [1e11, L('100 milliards de km', '100 billion km')], [AL, L('1 année-lumière', '1 light-year')], [100 * AL, L('100 années-lumière', '100 light-years')], [1e4 * AL, L('10 000 années-lumière', '10,000 light-years')], [1e6 * AL, L('1 million', '1 million')], [1e8 * AL, L('100 millions', '100 million')], [1e10 * AL, L('10 milliards', '10 billion')]];
const ZONES: [number, string][] = [[1e10, L('Système solaire', 'Solar System')], [2e14, L('Étoiles voisines', 'Nearby stars')], [1.5e17, L('Voie lactée', 'Milky Way')], [6e19, L('Galaxies voisines', 'Nearby galaxies')], [2e22, L('Univers lointain', 'Distant Universe')]];
/** Ceux dont le nom s'affiche en premier. */
const PHARES = ['lune', 'soleil', 'mars', 'jupiter', 'saturne', 'andromede', 'sgra', 'orion', 'proxima', 'sirius', 'ton618', 'pleiades', 'betelgeuse', 'magellan', 'm87', 'neptune', 'pluton', 'voyager1', 'voyager', 'webb', 'crabe', 'tarentule', 'jades', 'quasar', 'viergeamas', 'cygnus', 'carene', 'venus', 'uranus', 'vega', 'tourbillon', 'trappiste', 'boulet', 'triangle'];
/** Dans une recherche, ce qui commence par le mot tapé passe devant. */
export const rang = (l: Lieu, q: string) => Math.min(...l.both.map((n) => { const f = fold(n); const w = fold(q); return f === w ? 0 : f.startsWith(w) ? 1 : f.includes(` ${w}`) ? 2 : 3; }));
const lien = (km: number) => { const y = km / AL; const s = km / 299_792.458; return s < 90 ? L(`${num(s, 1)} secondes`, `${num(s, 1)} seconds`) : s < 7200 ? `${num(s / 60)} minutes` : s < 172_800 ? L(`${num(s / 3600)} heures`, `${num(s / 3600)} hours`) : y < 1 ? L(`${num(s / 86_400)} jours`, `${num(s / 86_400)} days`) : L(`${big(y)} ${/(million|milliard)s?$/.test(big(y)) ? 'd’' : ''}ans`, `${big(y)} years`); };

export function Carte({ ou, at, vus, visible, onGo, onCompare, onClose }: { ou: (id: string) => V; at: string; vus: string[]; visible: (l: Lieu) => boolean; onGo: (id: string) => void; onCompare: (ids: string[]) => void; onClose: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const vue = useRef({ k: 1, x: 0, y: 0 });
  const [off, setOff] = useState<Rayon[]>([]);
  const [sel, setSel] = useState(at);
  const [de, setDe] = useState(''); // point de départ d'une mesure
  const [q, setQ] = useState('');
  const survol = useRef('');
  const poses = useRef<{ l: Lieu; x: number; y: number }[]>([]);
  const cible = useRef<{ k: number; x: number; y: number } | null>(null);
  // Direction et distance réelles, vues de la Terre.
  const pts = useMemo(() => {
    const e = ou('terre');
    return LIEUX.filter((l) => l.forme !== 'fond' && visible(l)).map((l) => {
      const p = ou(l.id); const d = [p[0] - e[0], p[1] - e[1], p[2] - e[2]]; const r = Math.hypot(d[0], d[1], d[2]);
      const h = l.role === 'planete' || l.role === 'duo' ? LIEUX.find((x) => x.sys === l.sys && x.role === 'etoile') : hote(l) && hote(l) !== 'soleil' && l.id !== 'lune' ? LIEU[hote(l)!] : undefined;
      return { l, r, a: Math.atan2(d[2], d[0]), h };
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ordre = useMemo(() => [...pts].sort((a, b) => { const f = (x: Lieu) => { const i = PHARES.indexOf(x.id); return i < 0 ? 99 : i; }; return f(a.l) - f(b.l) || (vus.includes(b.l.id) ? 1 : 0) - (vus.includes(a.l.id) ? 1 : 0); }), [pts, vus]);
  const etat = useRef({ off, sel, de }); etat.current = { off, sel, de };
  const peindre = useRef<() => void>(() => undefined);
  useEffect(() => {
    const c = cv.current!; const g = c.getContext('2d')!; let W = 1; let H = 1; let raf = 0; let avant = 0;
    const base = () => Math.min(W, H) * 0.47;
    const rayon = (r: number) => base() * vue.current.k * Math.max(0, (Math.log10(Math.max(1, r)) - LO) / (HI - LO));
    const milieu = () => (W < 640 ? H * 0.4 : H / 2); const centre = () => [W / 2 + vue.current.x, milieu() + vue.current.y];
    const dessine = () => {
      raf = 0;
      if (cible.current) { const t = cible.current; const v = vue.current; const ici = performance.now(); const e = 1 - Math.exp(-Math.min(50, ici - (avant || ici - 16)) * 0.0105); avant = ici; v.k *= (t.k / v.k) ** e; v.x += (t.x - v.x) * e; v.y += (t.y - v.y) * e; if (Math.abs(Math.log(t.k / v.k)) < 0.004 && Math.hypot(t.x - v.x, t.y - v.y) < 0.6) { vue.current = t; cible.current = null; avant = 0; } raf = requestAnimationFrame(dessine); }
      const dpr = Math.min(2, window.devicePixelRatio || 1); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const { off, sel, de } = etat.current; const { k } = vue.current; const [cx, cy] = centre();
      const R = rayon(10 ** HI);
      const fond = g.createRadialGradient(cx, cy, 0, cx, cy, R); fond.addColorStop(0, 'rgba(255,190,110,.20)'); fond.addColorStop(0.16, 'rgba(255,170,90,.07)'); fond.addColorStop(0.45, 'rgba(90,110,170,.08)'); fond.addColorStop(0.72, 'rgba(110,90,170,.13)'); fond.addColorStop(0.94, 'rgba(40,60,120,.12)'); fond.addColorStop(1, 'rgba(200,120,60,.30)');
      g.fillStyle = fond; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
      g.lineWidth = 2; g.strokeStyle = 'rgba(255,170,90,.55)'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
      g.font = '500 13px Archivo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const pris: [number, number, number, number][] = [];
      const libre = (x: number, y: number, w: number, h: number) => { const b: [number, number, number, number] = [x - w / 2 - 3, y - h / 2, x + w / 2 + 3, y + h / 2]; if (pris.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1])) return false; pris.push(b); return true; };
      g.lineWidth = 1;
      for (const [r] of CERCLES) { g.strokeStyle = 'rgba(200,215,240,.16)'; g.beginPath(); g.arc(cx, cy, rayon(r), 0, 7); g.stroke(); }
      // Les lieux.
      const ici = new Map<string, [number, number]>(); const out: { l: Lieu; x: number; y: number }[] = [];
      for (const p of pts) { const q = rayon(p.r); ici.set(p.l.id, [cx + Math.cos(p.a) * q, cy + Math.sin(p.a) * q]); }
      const place = new Map<string, number>();
      for (const p of pts) if (p.h) { const n = place.get(p.h.id) ?? 0; place.set(p.h.id, n + 1); const b = ici.get(p.h.id)!; const q = (p.h.id === 'terre' ? 13 : 9) + n * 1.6 + Math.min(20, k * 2.2); const a = n * 2.4 + 0.6; ici.set(p.l.id, [b[0] + Math.cos(a) * q, b[1] + Math.sin(a) * q]); }
      const montre = (l: Lieu, h?: Lieu) => l.id === sel || l.id === de || l.id === at || (!off.includes(l.rayon) && (!h || k > 2.4));
      for (const p of pts) {
        if (!montre(p.l, p.h)) continue; const [x, y] = ici.get(p.l.id)!; if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
        out.push({ l: p.l, x, y }); const col = p.l.id === 'terre' ? '#6fb6ff' : TEINTE[p.l.rayon]; const r = (p.h ? 2.2 : p.l.id === 'terre' ? 6 : 3.4) * Math.min(1.7, k ** 0.22);
        if (!p.h) { g.globalAlpha = 0.16; g.fillStyle = col; g.beginPath(); g.arc(x, y, r * 2.5, 0, 7); g.fill(); g.globalAlpha = 1; }
        g.beginPath(); g.arc(x, y, r, 0, 7); if (vus.includes(p.l.id) || p.l.id === 'terre') { g.fillStyle = col; g.fill(); } else { g.fillStyle = '#05070b'; g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.stroke(); }
      }
      poses.current = out;
      const rond = (id: string, c: string, r: number) => { const p = ici.get(id); if (!p) return; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.stroke(); };
      rond(at, '#ffb454', 10); if (sel !== at) rond(sel, '#fff', 10);
      if (de && de !== sel) { const [a, b] = [ici.get(de)!, ici.get(sel)!]; g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); g.setLineDash([]); rond(de, '#fff', 10); }
      g.font = '500 13px Archivo, sans-serif';
      const pas = R / 19; for (const [i, [r, t]] of CERCLES.entries()) { if (pas * 2 < 26 && ![1, 3, 5, 7].includes(i)) continue; const q = rayon(r); const w = g.measureText(t).width; const y = cy - q; if (y > 8 && y < H - 8 && q > 26 && libre(cx, y, w, 16)) { g.fillStyle = 'rgba(4,6,10,.85)'; g.fillRect(cx - w / 2 - 5, y - 9, w + 10, 18); g.fillStyle = 'rgba(180,195,220,.85)'; g.fillText(t, cx, y); } }
      g.font = '640 15px Archivo, sans-serif';
      for (const [r, t] of ZONES) { const y = cy + rayon(r); if (y < H - 6 && libre(cx, y, g.measureText(t).width, 18)) { const w = g.measureText(t).width; g.fillStyle = 'rgba(4,6,10,.8)'; g.beginPath(); g.roundRect(cx - w / 2 - 7, y - 11, w + 14, 22, 5); g.fill(); g.fillStyle = 'rgba(233,238,245,.88)'; g.fillText(t, cx, y); } }
      // Les noms, du plus célèbre au plus discret, tant qu'il reste de la place.
      const nom = (id: string, fort: boolean) => { const p = ici.get(id); if (!p) return; const [x, y] = p; if (x < 0 || y < 0 || x > W || y > H) return; g.font = `${fort ? 640 : 500} 14px Archivo, sans-serif`; const t = LIEU[id].name; const w = g.measureText(t).width; for (const dy of [15, -15]) if (libre(x, y + dy, w, 16) || fort) { g.lineWidth = 4; g.strokeStyle = 'rgba(2,3,6,.9)'; g.lineJoin = 'round'; g.strokeText(t, x, y + dy); g.fillStyle = fort ? '#fff' : 'rgba(233,238,245,.88)'; g.fillText(t, x, y + dy); return; } };
      if (survol.current) nom(survol.current, true); if (sel) nom(sel, true); if (de) nom(de, true); if (at !== sel) nom(at, true);
      let n = 0; const max = Math.min(120, (W * H) / 11_000) * Math.min(1.6, k ** 0.3);
      for (const p of ordre) { if (n > max) break; if ([sel, at, de, survol.current].includes(p.l.id) || !montre(p.l, p.h)) continue; const q = ici.get(p.l.id)!; if (q[0] < 0 || q[1] < 0 || q[0] > W || q[1] > H) continue; nom(p.l.id, false); n++; }
    };
    const plan = () => { if (!raf) raf = requestAnimationFrame(dessine); };
    peindre.current = plan;
    const ro = new ResizeObserver(() => { W = c.clientWidth; H = c.clientHeight; const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = W * dpr; c.height = H * dpr; plan(); }); ro.observe(c);
    const zoom = (f: number, x: number, y: number) => { cible.current = null; const v = vue.current; const k = Math.max(0.8, Math.min(60, v.k * f)); const e = k / v.k; const [px, py] = [x - W / 2, y - milieu()]; v.x = px - (px - v.x) * e; v.y = py - (py - v.y) * e; v.k = k; plan(); };
    const doigts = new Map<number, [number, number]>(); let gap = 0; let parcours = 0;
    const xy = (e: PointerEvent | WheelEvent): [number, number] => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const proche = (x: number, y: number, max: number) => { let best = ''; let m = max; for (const p of poses.current) { const d = Math.hypot(p.x - x, p.y - y); if (d < m) { m = d; best = p.l.id; } } return best; };
    const down = (e: PointerEvent) => { c.setPointerCapture(e.pointerId); doigts.set(e.pointerId, xy(e)); gap = 0; if (doigts.size === 1) parcours = 0; };
    const move = (e: PointerEvent) => {
      const p = xy(e); const o = doigts.get(e.pointerId);
      if (!o) { const s = proche(p[0], p[1], 15); if (s !== survol.current) { survol.current = s; c.style.cursor = s ? 'pointer' : 'grab'; plan(); } return; }
      parcours += Math.hypot(p[0] - o[0], p[1] - o[1]); doigts.set(e.pointerId, p); cible.current = null;
      if (doigts.size === 1) { vue.current.x += p[0] - o[0]; vue.current.y += p[1] - o[1]; plan(); }
      else { const [a, b] = [...doigts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); gap = d; }
    };
    const up = (e: PointerEvent) => { const p = xy(e); if (doigts.delete(e.pointerId) && !doigts.size && parcours < 7 && e.type === 'pointerup') { const s = proche(p[0], p[1], e.pointerType === 'mouse' ? 16 : 26); if (s) { sfx.click(); setSel(s); } } gap = 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); const [x, y] = xy(e); zoom(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0022), x, y); };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('wheel', wheel, { passive: false });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; window.addEventListener('keydown', key);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => peindre.current(), [off, sel, de]);
  /** Centre la carte sur un lieu, assez près pour distinguer ses voisins. */
  const viser = (id: string, k = Math.max(3.2, vue.current.k)) => { const c = cv.current!; const p = pts.find((x) => x.l.id === id); if (!p) return; const b = p.h ? pts.find((x) => x.l.id === p.h!.id)! : p; const R = Math.min(c.clientWidth, c.clientHeight) * 0.47 * k * Math.max(0, (Math.log10(Math.max(1, b.r)) - LO) / (HI - LO)); cible.current = { k, x: -Math.cos(b.a) * R, y: -Math.sin(b.a) * R }; peindre.current(); };
  const choisir = (id: string) => { sfx.click(); setQ(''); setSel(id); setOff((o) => o.filter((x) => x !== LIEU[id].rayon)); viser(id); };
  const pas = (f: number) => { const v = cible.current ?? vue.current; const k = Math.max(0.8, Math.min(60, v.k * f)); cible.current = { k, x: v.x * (k / v.k), y: v.y * (k / v.k) }; peindre.current(); };
  const l = LIEU[sel]; const p = pts.find((x) => x.l.id === sel)!;
  const mesure = de && de !== sel ? (() => { const [a, b] = [ou(de), ou(sel)]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); })() : 0;
  const trouve = q ? pts.filter((x) => x.l.both.some((n) => fold(n).includes(fold(q)))).sort((a, b) => rang(a.l, q) - rang(b.l, q)).slice(0, 7) : [];
  return (
    <div className="ap-pop absolute inset-0 z-20 bg-[#030509]" role="dialog" aria-label={L('Carte de l’Univers', 'Map of the Universe')} data-testid="u-carte">
      <canvas ref={cv} className="absolute inset-0 h-full w-full cursor-grab touch-none" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start gap-x-4 gap-y-2 bg-gradient-to-b from-[#030509] to-transparent p-3 sm:p-5 sm:pb-10">
        <div className="mr-auto max-w-[300px]"><h2 className="text-2xl sm:text-3xl">{L('Carte de l’Univers', 'Map of the Universe')}</h2><p className="hidden leading-snug text-encre-2 sm:block">{L('La Terre est au centre. D’un cercle à l’autre, tout est cent fois plus loin ou davantage.', 'Earth is at the centre. From one circle to the next, everything is a hundred times farther, or more.')}</p></div>
        <div className="pointer-events-auto relative order-3 w-full sm:order-none sm:w-64"><input className="ap-input !py-2 !text-lg" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && trouve[0]) choisir(trouve[0].l.id); }} placeholder={L('Chercher un lieu', 'Search for a place')} aria-label={L('Chercher un lieu', 'Search for a place')} data-testid="c-cherche" />{trouve.length > 0 && <ul className="ap-sheet absolute inset-x-0 top-full z-10 mt-1 p-1">{trouve.map((x) => <li key={x.l.id}><button className="flex w-full items-center gap-2.5 rounded px-2 py-1 text-left hover:bg-tole-2" onClick={() => choisir(x.l.id)}><Vignette l={x.l} className="h-8 w-8" />{x.l.name}</button></li>)}</ul>}</div>
        <button className="ap-ghost pointer-events-auto !p-2" onClick={onClose} aria-label={L('Fermer la carte', 'Close the map')} data-testid="c-fermer"><X className="h-6 w-6" /></button>
      </div>
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 flex-col gap-2 max-sm:hidden sm:right-5"><button className="ap-ghost !p-2" onClick={() => pas(1.8)} aria-label={L('Agrandir', 'Zoom in')}><Plus className="h-5 w-5" /></button><button className="ap-ghost !p-2" onClick={() => pas(1 / 1.8)} aria-label={L('Réduire', 'Zoom out')}><Minus className="h-5 w-5" /></button><button className="ap-ghost !p-2" onClick={() => { cible.current = { k: 1, x: 0, y: 0 }; peindre.current(); }} aria-label={L('Tout voir', 'See everything')}><Crosshair className="h-5 w-5" /></button></div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-start gap-3 p-3 sm:flex-row sm:items-end sm:justify-between sm:p-5">
        <div className="ap-sheet pointer-events-auto w-full p-3 sm:p-4 sm:w-[380px]" data-testid="c-lieu">
          {mesure ? <>
            <p className="text-lg leading-snug">{L('De', 'From')} <b>{LIEU[de].name}</b> {L('à', 'to')} <b>{l.name}</b></p>
            <p className="mt-1 text-2xl font-bold leading-tight" data-testid="c-distance">{length(mesure)}</p>
            <p className="mt-1 leading-snug text-encre-2">{L(`La lumière met ${lien(mesure)}. Voyager 1, à 17 km/s, mettrait ${lien(mesure * (299_792.458 / 16.9))}.`, `Light takes ${lien(mesure)}. Voyager 1, at 17 km/s, would take ${lien(mesure * (299_792.458 / 16.9))}.`)}</p>
          </> : <div className="flex items-center gap-3"><Vignette l={l} className="h-14 w-14" /><div className="min-w-0"><p className="text-xl font-bold leading-tight">{l.name}</p><p className="leading-snug text-encre-2">{sel === 'terre' ? L('Tu es ici', 'You are here') : <>{genre(l)}<br />{L(`À ${length(p.r)}`, `${length(p.r)} away`)}</>}</p></div></div>}
          {de && !mesure && <p className="mt-2 text-soleil">{L('Choisis maintenant un second lieu.', 'Now pick a second place.')}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="ap-btn !px-4 !py-2 !text-base" onClick={() => onGo(sel)} data-testid="c-aller">{L('Y aller', 'Go there')}</button>
            <button className="ap-btn2 !px-3 !py-2" onClick={() => (sfx.click(), setDe(de ? '' : sel))} aria-pressed={!!de} data-testid="c-mesurer"><Ruler className="h-5 w-5" /> <span className={de ? '' : 'max-[420px]:sr-only'}>{de ? L('Arrêter', 'Stop') : L('Mesurer', 'Measure')}</span></button>
            <button className="ap-btn2 !px-3 !py-2" onClick={() => onCompare(de && de !== sel ? [de, sel] : [sel])} data-testid="c-comparer"><Scaling className="h-5 w-5" /> <span className="max-[420px]:sr-only">{L('Comparer', 'Compare')}</span></button>
          </div>
        </div>
        <ul className="pointer-events-auto flex max-w-full gap-1.5 overflow-x-auto ap-file sm:flex-col sm:items-end" aria-label={L('Types de lieux', 'Types of places')}>{RAYONS.map((r) => { const on = !off.includes(r.id); return <li key={r.id} className="shrink-0"><button aria-pressed={on} onClick={() => (sfx.click(), setOff(on ? [...off, r.id] : off.filter((x) => x !== r.id)))} className={`flex items-center gap-2 whitespace-nowrap rounded bg-black/60 px-2 py-0.5 text-[15px] ${on ? '' : 'text-encre-2 line-through opacity-60'}`}><i className="h-2.5 w-2.5 rounded-full" style={{ background: on ? TEINTE[r.id] : 'transparent', boxShadow: `0 0 0 1.5px ${TEINTE[r.id]}` }} />{r.name}</button></li>; })}<li className="hidden text-sm text-encre-2 sm:block">{L('Point plein : déjà visité', 'Solid dot: already visited')}</li></ul>
      </div>
    </div>
  );
}
