import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { LANCEURS, type Lanceur } from '../lib/lanceurs';
import { brake, charge, owned, type Mission } from '../lib/missions';
import { dateOf, dayOf, porkchop, trip, type Trip } from '../lib/orbites';
import { num } from '../lib/unites';
import { useLoop } from '../lib/useLoop';
import { carte, fit } from './carte';

/** Vitesse que la sonde peut encore perdre à l'arrivée, km/s. */
const TANK: Record<string, number> = { mercure: 9, mars: 2.3, venus: 2, bennu: 3.2, ceres: 7.6, jupiter: 1.35, saturne: 1.25, uranus: 1.9 };
export const day = (d: number) => dateOf(d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
export const span = (t: number) => (t < 730 ? L(`${num(t)} jours`, `${num(t)} days`) : L(`${num(t / 365.25, 1)} ans`, `${num(t / 365.25, 1)} years`));
const [NX, NY] = [84, 52];
/** Choix de la fenêtre de tir : chaque case de la carte est une vraie trajectoire, calculée pour cette date et cette durée. */
export function Fenetre({ x, l, setL, onGo }: { x: Mission; l: Lanceur; setL: (l: Lanceur) => void; onGo: (t: Trip, thrift: number) => void }) {
  const [ext, t0, t1] = x.span!;
  const from = useMemo(() => Math.floor(dayOf(Date.now())) + 45, []);
  const grid = useMemo(() => porkchop(x.to!, from, ext, t0, t1, NX, NY), [x, from, ext, t0, t1]);
  const tank = TANK[x.to!];
  const best = useMemo(() => Math.min(...grid.map((c) => (c && brake(x.to!, c.vinf) <= tank ? c.c3 : Infinity))), [grid, tank, x]);
  const [at, setAt] = useState<[number, number]>([0.12, 0.5]);
  const map = useRef<HTMLCanvasElement>(null);
  const heat = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const cur = trip(x.to!, from + at[0] * ext, t0 + at[1] * (t1 - t0));
  const cap = cur ? charge(l, cur.c3) : 0;
  const stop = cur ? brake(x.to!, cur.vinf) : 99;
  const [okLift, okStop] = [cap >= x.kg, stop <= tank];
  const c3max = useMemo(() => { let c = -2; while (c < 230 && charge(l, c) >= x.kg) c += 0.5; return c; }, [l, x]);
  // Les couleurs : plus c'est clair, moins il faut d'énergie. Hors de portée du lanceur : gris.
  useEffect(() => {
    const c = heat.current!;
    c.width = NX; c.height = NY;
    const g = c.getContext('2d')!;
    const im = g.createImageData(NX, NY);
    grid.forEach((t, i) => {
      const k = t ? Math.min(1, Math.log(t.c3 / best) / Math.log(6)) : 1;
      const ok = t && t.c3 <= c3max && brake(x.to!, t.vinf) <= tank;
      const v = 1 - Math.max(0, k);
      const [r, gg, b] = ok ? [70 + v * 185, 44 + v * 160, 30 + v * 90] : [20 + v * 34, 26 + v * 40, 38 + v * 52];
      im.data.set([r, gg, b, 255], (Math.floor(i / NX) * NX + (i % NX)) * 4);
    });
    g.putImageData(im, 0, 0);
  }, [grid, best, c3max, tank, x]);
  const none = !grid.some((t) => t && t.c3 <= c3max && brake(x.to!, t.vinf) <= tank);
  const clock = useRef(0);
  useLoop(true, (dt) => { clock.current += dt; const c = map.current; if (!c) return; const { g, W, H } = fit(c); carte(g, { W, H, day: from + at[0] * ext, to: x.to!, trip: cur }); });
  const point = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); setAt([Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]); };
  const key = (e: React.KeyboardEvent) => { const d = ({ ArrowLeft: [-0.01, 0], ArrowRight: [0.01, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] } as Record<string, number[]>)[e.key]; if (!d) return; e.preventDefault(); setAt(([a, b]) => [Math.min(1, Math.max(0, a + d[0])), Math.min(1, Math.max(0, b + d[1]))]); };
  const years = useMemo(() => { const o: [number, string][] = []; for (let y = dateOf(from).getUTCFullYear() + 1; ; y++) { const k = (dayOf(new Date(Date.UTC(y, 0, 1))) - from) / ext; if (k > 1) break; if (k > 0.02) o.push([k, String(y)]); } return o; }, [from, ext]);
  return (
    <div className="grid gap-5 lg:grid-cols-[1.05fr_1fr]" data-testid="fenetre">
      <div className="overflow-hidden rounded bg-nuit"><canvas ref={map} className="block aspect-square w-full lg:aspect-auto lg:h-full lg:min-h-[480px]" /></div>
      <div>
        <h3 className="text-2xl">{L('Choisis ta fenêtre de tir', 'Pick your launch window')}</h3>
        <p className="mt-1 text-base leading-snug text-encre-2">{L('Plus c’est clair, moins la trajectoire coûte d’énergie. En gris : hors de portée. Glisse le repère et regarde la carte.', 'The brighter, the less energy the route costs. Grey is out of reach. Drag the marker and watch the map.')}</p>
        <div className="mt-3 flex gap-2">
          <span className="flex w-6 shrink-0 items-center justify-center text-base text-encre-2 [writing-mode:vertical-rl] rotate-180">{L('Durée du vol', 'Flight time')}</span>
          <div className="min-w-0 flex-1">
            <div ref={box} tabIndex={0} role="application" aria-label={L('Carte des départs', 'Departure map')} onKeyDown={key} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); point(e); }} onPointerMove={(e) => e.buttons && point(e)} className="relative h-52 cursor-crosshair overflow-hidden rounded [touch-action:none] sm:h-60" data-testid="porkchop">
              <canvas ref={heat} className="absolute inset-0 h-full w-full" />
              <span className="absolute left-1.5 top-1 text-sm text-papier/80">{span(t0)}</span><span className="absolute bottom-1 left-1.5 text-sm text-papier/80">{span(t1)}</span>
              <span className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_#000]" style={{ left: `${at[0] * 100}%`, top: `${at[1] * 100}%` }} data-testid="repere" />
            </div>
            <div className="relative mt-1 h-6 text-base text-encre-2">{years.map(([k, y]) => <span key={y} className="absolute -translate-x-1/2" style={{ left: `${k * 100}%` }}>{y}</span>)}</div>
          </div>
        </div>
        {none && <p className="mt-2 rounded bg-tole-2 p-3 text-base leading-snug">{L('Ce lanceur ne peut pas emmener cette sonde. Prends-en un plus puissant.', 'This launcher cannot take this probe. Choose a more powerful one.')}</p>}
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2.5 text-base">
          <div><dt className="text-encre-2">{L('Départ', 'Departure')}</dt><dd className="text-lg font-semibold">{cur ? day(cur.d) : '…'}</dd></div>
          <div><dt className="text-encre-2">{L('Arrivée, après', 'Arrival, after')} {cur ? span(cur.t) : ''}</dt><dd className="text-lg font-semibold">{cur ? day(cur.d + cur.t) : '…'}</dd></div>
          <div><dt className="text-encre-2">{L('Énergie de départ (C3)', 'Departure energy (C3)')}</dt><dd className={`text-lg font-semibold ${okLift ? 'text-ok' : 'text-ko'}`} data-testid="c3" data-ok={okLift && okStop}>{cur ? `${num(cur.c3, 1)} km²/s²` : '…'}</dd><dd className="leading-snug text-encre-2">{L(`${l.name} peut emmener ${num(cap)} kg, il en faut ${num(x.kg)}`, `${l.name} can take ${num(cap)} kg, you need ${num(x.kg)}`)}</dd></div>
          <div><dt className="text-encre-2">{L('Freinage à l’arrivée', 'Braking on arrival')}</dt><dd className={`text-lg font-semibold ${okStop ? 'text-ok' : 'text-ko'}`}>{num(stop, 2)} km/s</dd><dd className="leading-snug text-encre-2">{L(`Réserve de la sonde : ${num(tank, 2)} km/s`, `Probe’s reserve: ${num(tank, 2)} km/s`)}</dd></div>
        </dl>
        <Choix x={x} l={l} setL={setL} c3={cur?.c3 ?? 0} />
        <button className="ap-btn mt-4 w-full" disabled={!cur || !okLift || !okStop} onClick={() => (sfx.click(), onGo(cur!, Math.max(0, 1 - (cur!.c3 - best) / (best * 0.8 + 6))))} data-testid="valider">{okLift && okStop ? L('Aller au pas de tir', 'Go to the launch pad') : !okLift ? L('Trop d’énergie pour ce lanceur', 'Too much energy for this launcher') : L('La sonde ne pourrait pas freiner', 'The probe could not brake')}</button>
      </div>
    </div>
  );
}
/** Les lanceurs disponibles et ce qu'ils soulèvent pour cette trajectoire. */
export function Choix({ x, l, setL, c3 }: { x: Mission; l: Lanceur; setL: (l: Lanceur) => void; c3: number | null }) {
  const list = LANCEURS.filter((r) => owned(r) && (x.sort === 'saut' ? r.id === 'redstone' : r.leo));
  return (
    <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label={L('Lanceur', 'Launcher')}>
      {list.map((r) => { const c = charge(r, c3); const ok = x.sort === 'saut' || c >= x.kg; return <button key={r.id} role="radio" aria-checked={r.id === l.id} onClick={() => (sfx.click(), setL(r))} className={`rounded border px-3 py-1.5 text-left text-base leading-tight ${r.id === l.id ? 'border-soleil bg-soleil/15' : 'border-encre/25 hover:border-encre'} ${ok ? '' : 'opacity-50'}`} data-testid="lanceur" data-id={r.id}><b className="block">{r.name}</b>{x.sort !== 'saut' && <span className="text-encre-2">{num(c / 1000, c < 10_000 ? 1 : 0)} t</span>}</button>; })}
    </div>
  );
}
