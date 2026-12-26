import { ArrowDown, ArrowUp, ChevronsRight, Crosshair, LocateFixed, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as PE } from 'react';
import { AL } from '../lib/astres';
import { L } from '../lib/i18n';
import { useLecteur, useManette, vibre } from '../lib/manette';
import { regardInverse } from '../lib/regard';
import { sfx } from '../lib/audio';
import { big, length, num } from '../lib/unites';
import { LIEU, start } from './lieux';
import type { Etat, Moteur } from './moteur';

const C = 299_792.458;
/** Vitesse lisible : en km/s, puis en vitesses de la lumière, puis en années-lumière par seconde. */
const vite = (v: number) => (v < 1 ? L('À l’arrêt', 'Stopped') : v < C ? `${num(v)} km/s` : v < AL ? L(`${v / C < 1e6 ? num(v / C, v / C < 10 ? 1 : 0) : big(v / C)} fois la vitesse de la lumière`, `${v / C < 1e6 ? num(v / C, v / C < 10 ? 1 : 0) : big(v / C)} times the speed of light`) : L(`${v / AL < 1e6 ? num(v / AL, v / AL < 10 ? 1 : 0) : big(v / AL)} années-lumière par seconde`, `${v / AL < 1e6 ? num(v / AL, v / AL < 10 ? 1 : 0) : big(v / AL)} light-years per second`));
const TOUCHES: Record<string, [number, number, number]> = { KeyW: [0, 0, 1], ArrowUp: [0, 0, 1], KeyS: [0, 0, -1], ArrowDown: [0, 0, -1], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], Space: [0, 1, 0], KeyR: [0, 1, 0], KeyF: [0, -1, 0], KeyC: [0, -1, 0] };

/** Commandes du vol libre : manche à la souris, clavier, levier de vitesse, astre verrouillé et transit rapide. */
export function Pilote({ m, st, onStop }: { m: Moteur; st: Etat; onStop: () => void }) {
  const { v } = st; const but = st.cible ? LIEU[st.cible] : undefined; const file = st.transit >= 0; const enVol = useRef(file); enVol.current = file; const cran = m.manche.cran;
  const part = () => { if (enVol.current) { sfx.click(); m.annule(); } else if (m.partir()) sfx.warp(); }; const vise = () => { sfx.click(); m.verrouille(); }; const ouvre = useRef({ part, vise }); ouvre.current = { part, vise };
  const pad = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const haut = useRef(0);
  const pousse = useRef<[number, number]>([0, 0]);
  const keys = useRef(new Set<string>());
  const boost = useRef(false);
  const manette = useRef<[number, number, number, boolean]>([0, 0, 0, false]);
  const envoie = () => {
    const q = manette.current; const g: [number, number, number] = [pousse.current[0] + q[0], haut.current + q[1], -pousse.current[1] + q[2]];
    for (const c of keys.current) { const t = TOUCHES[c]; g[0] += t[0]; g[1] += t[1]; g[2] += t[2]; }
    m.manche.x = g[0]; m.manche.y = g[1]; m.manche.z = g[2]; m.manche.k = boost.current || q[3] ? 4 : 1;
  };
  // À la manette : sticks pour voler et regarder, gâchettes pour monter et descendre.
  const mt = useManette(); const filait = useRef(false); const actif = useRef(false);
  useLecteur(true, (g, dt) => {
    if (g.presse('b')) { if (enVol.current) part(); else onStop(); return; } if (g.presse('x')) vise(); if (g.presse('y')) part(); if (g.presse('r3') && m.cible) m.aligne = !m.aligne; if (g.presse('rb') || g.presse('haut')) m.levier(m.manche.cran + 0.25); if (g.presse('lb') || g.presse('bas')) m.levier(m.manche.cran - 0.25);
    const v: [number, number, number, boolean] = [g.x, g.rt - g.lt, g.y, g.tient('a') || g.tient('l3')]; const la = !!(v[0] || v[1] || v[2] || v[3]); if (la || actif.current) { manette.current = v; envoie(); } actif.current = la; if (g.rx || g.ry) m.drag(g.rx * dt * 150, -g.ry * dt * 130 * (regardInverse() ? -1 : 1));
    if (enVol.current !== filait.current) { filait.current = enVol.current; vibre(enVol.current ? 0.5 : 0.3, enVol.current ? 420 : 200); }
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === 'Escape') { if (e.type === 'keydown') { if (enVol.current) ouvre.current.part(); else onStop(); } return; }
      if (e.key === 'Shift') { boost.current = e.type === 'keydown'; envoie(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const seul: Record<string, () => void> = { KeyT: () => ouvre.current.vise(), KeyG: () => ouvre.current.part(), KeyV: () => { if (m.cible) m.aligne = !m.aligne; }, PageUp: () => m.levier(m.manche.cran + 0.25), PageDown: () => m.levier(m.manche.cran - 0.25), NumpadAdd: () => m.levier(m.manche.cran + 0.25), NumpadSubtract: () => m.levier(m.manche.cran - 0.25) };
      if (seul[e.code]) { e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown' && (!e.repeat || /Page|Numpad/.test(e.code))) seul[e.code](); return; }
      if (!TOUCHES[e.code]) return;
      e.preventDefault(); e.stopPropagation();
      if (e.type === 'keydown') keys.current.add(e.code); else keys.current.delete(e.code);
      envoie();
    };
    const off = () => { keys.current.clear(); boost.current = false; envoie(); };
    window.addEventListener('keydown', on, true); window.addEventListener('keyup', on, true); window.addEventListener('blur', off);
    return () => { window.removeEventListener('keydown', on, true); window.removeEventListener('keyup', on, true); window.removeEventListener('blur', off); m.manche.x = m.manche.y = m.manche.z = 0; };
  }, [m]); // eslint-disable-line react-hooks/exhaustive-deps
  const bouge = (e: PE) => { const r = pad.current!.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width) * 2 - 1; let y = ((e.clientY - r.top) / r.height) * 2 - 1; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } pousse.current = [x, y]; setKnob([x, y]); envoie(); };
  const lache = () => { pousse.current = [0, 0]; setKnob([0, 0]); envoie(); };
  const monte = (s: number) => ({ onPointerDown: (e: PE) => { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); haut.current = s; envoie(); }, onPointerUp: () => { haut.current = 0; envoie(); }, onPointerCancel: () => { haut.current = 0; envoie(); } });
  return (
    <div className="pointer-events-none flex items-end justify-between gap-4" data-testid="u-pilote">
      <div className="pointer-events-auto flex items-end gap-2">
        <div ref={pad} className="relative h-28 w-28 shrink-0 touch-none rounded-full border border-papier/35 bg-black/45" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); bouge(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) bouge(e); }} onPointerUp={lache} onPointerCancel={lache} role="application" aria-label={L('Manche : avancer, reculer, glisser sur le côté', 'Stick: forward, back, sideways')} data-testid="u-manche">
          <span className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full bg-soleil" style={{ transform: `translate(-50%,-50%) translate(${knob[0] * 34}px,${knob[1] * 34}px)` }} />
        </div>
        <div className="flex flex-col gap-2"><button className="ap-ghost touch-none !p-2.5" {...monte(1)} aria-label={L('Monter', 'Up')}><ArrowUp className="h-5 w-5" /></button><button className="ap-ghost touch-none !p-2.5" {...monte(-1)} aria-label={L('Descendre', 'Down')}><ArrowDown className="h-5 w-5" /></button></div>
      </div>
      <div className="pointer-events-auto min-w-0 text-right">
        {but && <div className="mb-3 ml-auto w-fit max-w-full rounded-lg bg-black/70 px-3 py-2 backdrop-blur-sm" data-testid="u-cible">
          <p className="flex items-center justify-end gap-2 text-lg font-semibold leading-tight"><Crosshair className="h-5 w-5 shrink-0 text-soleil" /> <span className="min-w-0 truncate">{but.name}</span></p>
          <p className="text-base tabular-nums text-papier/80" aria-live="off">{file ? L('Transit rapide en cours', 'Fast transit under way') : L(`À ${length(st.ecart)}`, `${length(st.ecart)} away`)}</p>
          {file && <i className="mt-1.5 block h-1 overflow-hidden rounded-full bg-papier/25"><i className="block h-full bg-soleil" style={{ width: `${st.transit * 100}%` }} /></i>}
          <div className="mt-2 flex justify-end gap-1.5 [&_button]:whitespace-nowrap">
            {!file && <button className={`!px-3 !py-1.5 !text-base ${st.aligne ? 'ap-btn2' : 'ap-ghost'}`} aria-pressed={st.aligne} onClick={() => { sfx.click(); m.aligne = !m.aligne; }} data-testid="u-cap"><LocateFixed className="h-5 w-5" /> <span className="sr-only sm:not-sr-only">{L('Tenir le cap', 'Hold heading')}</span></button>}
            {(file || st.ecart > start(but) * 1.3) && <button className={`!px-3 !py-1.5 !text-base ${file ? 'ap-ghost' : 'ap-btn'}`} onClick={part} data-testid="u-transit">{file ? <X className="h-5 w-5" /> : <ChevronsRight className="h-5 w-5" />} {file ? L('Interrompre', 'Abort') : L('Transit rapide', 'Fast transit')}</button>}
            {!file && <button className="ap-ghost !p-1.5" onClick={() => { sfx.click(); m.verrouille(null); }} aria-label={L('Oublier cette cible', 'Clear this target')}><X className="h-5 w-5" /></button>}
          </div>
        </div>}
        <p className="text-lg font-semibold leading-tight tabular-nums [text-shadow:0_1px_4px_#000]" data-testid="u-allure">{vite(v)}</p>
        <label className="my-1 flex items-center justify-end gap-3 text-base text-papier/85 [text-shadow:0_1px_4px_#000]"><span className="hidden min-w-0 tabular-nums sm:inline">{L('Manche à fond :', 'Full stick:')} {vite(st.croisiere)}</span><span className="sm:hidden">{L('Vitesse', 'Speed')}</span><input type="range" min={-2} max={1} step={0.05} value={cran} onChange={(e) => m.levier(Number(e.target.value))} className="ap-range w-32 shrink-0 sm:w-44" style={{ '--v': `${((cran + 2) / 3) * 100}%` } as CSSProperties} aria-label={L('Vitesse de croisière', 'Cruise speed')} data-testid="u-levier" /></label>
        <p className="mb-2 hidden text-base text-papier/80 [text-shadow:0_1px_4px_#000] sm:block">{mt ? L(`Stick gauche pour voler, stick droit pour regarder, ${mt.lt} et ${mt.rt} pour descendre et monter, ${mt.a} pour accélérer, ${mt.lb} et ${mt.rb} pour la vitesse. ${mt.x} vise un astre, ${mt.y} lance le transit rapide.`, `Left stick to fly, right stick to look, ${mt.lt} and ${mt.rt} to go down and up, ${mt.a} to boost, ${mt.lb} and ${mt.rb} for speed. ${mt.x} targets an object, ${mt.y} starts the fast transit.`) : L('Z Q S D pour voler, la souris pour regarder, la molette pour la vitesse, Maj pour accélérer. T vise un astre, G lance le transit rapide.', 'W A S D to fly, mouse to look, wheel for speed, Shift to boost. T targets an object, G starts the fast transit.')}</p>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {!file && <button className="ap-ghost !px-3 !py-1.5 !text-base" onClick={vise} data-testid="u-viser"><Crosshair className="h-5 w-5" /> <span className={but ? 'sr-only sm:not-sr-only' : ''}>{but ? L('Viser un autre', 'Target another') : L('Viser un astre', 'Target an object')}</span></button>}
          <button className="ap-btn !px-3 !py-1.5 !text-base" onClick={onStop} data-testid="u-orbite"><X className="h-5 w-5" /> {L('Arrêter', 'Stop')}</button>
        </div>
      </div>
    </div>
  );
}
