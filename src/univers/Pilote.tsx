import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import { AL } from '../lib/astres';
import { L } from '../lib/i18n';
import { big, num } from '../lib/unites';
import type { Moteur } from './moteur';

const C = 299_792.458;
/** Vitesse lisible : en km/s, puis en vitesses de la lumière, puis en années-lumière par seconde. */
const vite = (v: number) => (v < 1 ? L('À l’arrêt', 'Stopped') : v < C ? `${num(v)} km/s` : v < AL ? L(`${v / C < 1e6 ? num(v / C, v / C < 10 ? 1 : 0) : big(v / C)} fois la vitesse de la lumière`, `${v / C < 1e6 ? num(v / C, v / C < 10 ? 1 : 0) : big(v / C)} times the speed of light`) : L(`${v / AL < 1e6 ? num(v / AL, v / AL < 10 ? 1 : 0) : big(v / AL)} années-lumière par seconde`, `${v / AL < 1e6 ? num(v / AL, v / AL < 10 ? 1 : 0) : big(v / AL)} light-years per second`));
const ALLURES: [number, string][] = [[0.25, L('Lent', 'Slow')], [1, L('Normal', 'Normal')], [4, L('Rapide', 'Fast')]];
const TOUCHES: Record<string, [number, number, number]> = { KeyW: [0, 0, 1], ArrowUp: [0, 0, 1], KeyS: [0, 0, -1], ArrowDown: [0, 0, -1], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], Space: [0, 1, 0], KeyR: [0, 1, 0], KeyF: [0, -1, 0], KeyC: [0, -1, 0] };

/** Commandes du vol libre : manche tactile, clavier, et trois allures. */
export function Pilote({ m, v, onStop }: { m: Moteur; v: number; onStop: () => void }) {
  const pad = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const [k, setK] = useState(1);
  const haut = useRef(0);
  const doigt = useRef<[number, number]>([0, 0]);
  const keys = useRef(new Set<string>());
  const boost = useRef(false);
  const envoie = () => {
    const g: [number, number, number] = [doigt.current[0], haut.current, -doigt.current[1]];
    for (const c of keys.current) { const t = TOUCHES[c]; g[0] += t[0]; g[1] += t[1]; g[2] += t[2]; }
    m.manche.x = g[0]; m.manche.y = g[1]; m.manche.z = g[2]; m.manche.k = k * (boost.current ? 4 : 1);
  };
  useEffect(() => { envoie(); }, [k]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === 'Escape') { onStop(); return; }
      if (e.key === 'Shift') { boost.current = e.type === 'keydown'; envoie(); return; }
      if (!TOUCHES[e.code] || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); e.stopPropagation();
      if (e.type === 'keydown') keys.current.add(e.code); else keys.current.delete(e.code);
      envoie();
    };
    const off = () => { keys.current.clear(); boost.current = false; envoie(); };
    window.addEventListener('keydown', on, true); window.addEventListener('keyup', on, true); window.addEventListener('blur', off);
    return () => { window.removeEventListener('keydown', on, true); window.removeEventListener('keyup', on, true); window.removeEventListener('blur', off); m.manche.x = m.manche.y = m.manche.z = 0; };
  }, [m, k]); // eslint-disable-line react-hooks/exhaustive-deps
  const bouge = (e: PE) => { const r = pad.current!.getBoundingClientRect(); let x = ((e.clientX - r.left) / r.width) * 2 - 1; let y = ((e.clientY - r.top) / r.height) * 2 - 1; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } doigt.current = [x, y]; setKnob([x, y]); envoie(); };
  const lache = () => { doigt.current = [0, 0]; setKnob([0, 0]); envoie(); };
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
        <p className="text-lg font-semibold leading-tight [text-shadow:0_1px_4px_#000]" data-testid="u-allure">{vite(v)}</p>
        <p className="mb-2 hidden text-base text-papier/80 [text-shadow:0_1px_4px_#000] sm:block">{L('Z Q S D ou les flèches pour voler, la souris pour regarder, Maj pour accélérer.', 'W A S D or arrow keys to fly, mouse to look around, Shift to speed up.')}</p>
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {ALLURES.map(([x, t]) => <button key={x} aria-pressed={k === x} onClick={() => setK(x)} className={`rounded px-2.5 py-1.5 text-base font-semibold ${k === x ? 'bg-papier text-nuit' : 'bg-black/55 hover:bg-encre-3'}`}>{t}</button>)}
          <button className="ap-btn !px-3 !py-1.5 !text-base" onClick={onStop} data-testid="u-orbite"><X className="h-5 w-5" /> {L('Arrêter', 'Stop')}</button>
        </div>
      </div>
    </div>
  );
}
