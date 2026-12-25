import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart, Rocket as Up } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Astro, srcOf } from '../components/Astro';
import { Frame } from '../components/Frame';
import { Rocket } from '../components/Fusee';
import { Lem, Port } from '../components/Machines';
import { useMaquette } from '../components/Maquette';
import { Bar, ResultCard } from '../components/ui';
import { Montagnes, Voute } from '../components/Voute';
import type { Mode } from '../data/modes';
import { ASTRE } from '../lib/astres';
import { engine, sfx } from '../lib/audio';
import { advance, H, PULL, RING, SHOTS, STEP, W, type Probe } from '../lib/fronde';
import { L } from '../lib/i18n';
import { read, recordResult, statOf, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { DISC, PHOTO, RENDER } from '../lib/photos';
import { usePanorama } from '../lib/paysage';
import { useHeld, useLoop } from '../lib/useLoop';

const DEV = import.meta.env.DEV;
/** Un vrai monde, découpé dans sa photo, posé dans une scène SVG. */
const Monde = ({ id, x, y, r, glow }: { id: string; x: number; y: number; r: number; glow?: string }) => { const [cx, cy, k] = DISC[id]; const p = PHOTO[id]; const w = r / k; const h = (w * p.h) / p.w; return <>{glow && <circle cx={x} cy={y} r={r * 1.012} fill="none" stroke={glow} strokeWidth={Math.max(3, r * 0.018)} opacity=".55" style={{ filter: 'blur(4px)' }} />}<clipPath id={`md${id}`}><circle cx={x} cy={y} r={r * 0.995} /></clipPath><image href={srcOf(id, r > 300 ? 1920 : 500)} x={x - cx * w} y={y - cy * h} width={w} height={h} clipPath={`url(#md${id})`} preserveAspectRatio="none" /></>; };
const VOISIN: Record<string, [string, number, number, number]> = { lune: ['terre', 690, 120, 40], io: ['jupiter', 640, 170, 128], pluton: ['charon', 690, 130, 52] };
type End = { won: boolean; points: number };
const Start = ({ text, onStart, label = L('C’est parti', 'Let’s go') }: { text: string; onStart: () => void; label?: string }) => <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-nuit/70 p-6 text-center text-papier"><p className="max-w-md text-2xl font-bold leading-snug">{text}</p><button className="ap-btn !text-2xl" onClick={onStart} data-testid="start">{label}</button></div>;
/** Bouton qu'on garde enfoncé, à la souris ou au doigt. */
const Hold = ({ k, held, children, label, className = '' }: { k: string; held: React.MutableRefObject<Record<string, boolean>>; children: ReactNode; label: string; className?: string }) => { const off = () => (held.current[k] = false); return <button className={`flex h-16 select-none items-center justify-center gap-2 rounded-full border border-papier/25 bg-tole px-6 text-xl font-bold text-papier [touch-action:none] hover:border-papier/60 active:bg-soleil ${className}`} onPointerDown={(e) => { e.preventDefault(); (e.target as Element).setPointerCapture?.(e.pointerId); held.current[k] = true; }} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()} aria-label={label} data-testid={`hold-${k}`}>{children}</button>; };
const close = (mode: Mode['key'], e: End, mark: number, found?: string[]) => { recordResult({ mode, daily: false, ...e, mark, found }); (e.won ? sfx.victory : sfx.defeat)(); };

/* ---------- Atterrissage en douceur ---------- */
interface Land { id: string; g: number; air: number; sky: string; far: string; ground: string; dark: string; note: string }
const LANDS: Land[] = [
  { id: 'lune', g: 1.62, air: 0, sky: '#0a0e15', far: '#5e4a60', ground: '#d9cfb8', dark: '#b8a98c', note: L('En 1969, Neil Armstrong s’est posé avec moins d’une minute de carburant en réserve.', 'In 1969 Neil Armstrong landed with less than a minute of fuel in reserve.') },
  { id: 'mars', g: 3.71, air: 0.02, sky: '#f2b06a', far: '#d9773f', ground: '#c1512a', dark: '#9c3a1c', note: L('L’air de Mars est cent fois plus fin que le nôtre : un parachute n’y suffit pas pour s’arrêter.', 'Martian air is a hundred times thinner than ours: a parachute alone can’t stop you.') },
  { id: 'titan', g: 1.35, air: 0.5, sky: '#c97a1e', far: '#a85c14', ground: '#7d3f12', dark: '#5a2a0a', note: L('L’air de Titan est si épais et sa gravité si faible qu’en battant des bras avec des ailes, tu volerais.', 'Titan’s air is so thick and its gravity so weak that you could fly by flapping strapped-on wings.') },
  { id: 'pluton', g: 0.62, air: 0, sky: '#170b30', far: '#5c4a68', ground: '#e8d2b0', dark: '#b98f6a', note: L('Personne ne s’y est posé. New Horizons l’a frôlé en 2015, à près de 50 000 km/h.', 'Nobody has landed there. New Horizons flew past in 2015 at nearly 50,000 km/h.') },
  { id: 'io', g: 1.8, air: 0, sky: '#141c2b', far: '#b8862a', ground: '#f0cf4a', dark: '#c46a2a', note: L('Vise bien : Io compte environ 400 volcans actifs.', 'Aim well: Io has around 400 active volcanoes.') },
  { id: 'venus', g: 8.87, air: 0.55, sky: '#f0a63c', far: '#d47a26', ground: '#a84a1c', dark: '#7a2c10', note: L('La sonde Venera 13 y a tenu 127 minutes avant de cuire, en 1982.', 'The Venera 13 probe lasted 127 minutes there before cooking, in 1982.') },
];
export function Alunissage({ meta }: { meta: Mode }) {
  const best = read<Record<string, number>>('land', {});
  const [w, setW] = useState(() => Math.max(0, LANDS.findIndex((l) => !best[l.id])));
  const [phase, setPhase] = useState<'ready' | 'fly' | 'end'>('ready');
  const [end, setEnd] = useState<(End & { v: number; why: string }) | null>(null);
  const land = LANDS[w];
  const s = useRef({ x: 200, y: 60, vx: 0, vy: 0, a: 0, fuel: 100, pad: 600, on: false });
  const held = useHeld(phase === 'fly', { ArrowUp: 'up', Space: 'up', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyA: 'left', KeyD: 'right' });
  const motor = useRef<ReturnType<typeof engine> | null>(null);
  useEffect(() => () => motor.current?.stop(), []);
  const M = 6; // pixels par mètre
  const G = 470;
  const start = () => { sfx.click(); s.current = { x: 130 + Math.random() * 160, y: 60, vx: 3 + Math.random() * 4, vy: 2, a: 0, fuel: 100, pad: 480 + Math.random() * 300, on: false }; motor.current?.stop(); motor.current = engine(210); setEnd(null); setPhase('fly'); };
  useLoop(phase === 'fly', (dt) => {
    const p = s.current;
    const k = held.current;
    p.a += k.left ? -95 * dt : k.right ? 95 * dt : -p.a * Math.min(1, 2.6 * dt);
    p.a = Math.min(55, Math.max(-55, p.a));
    p.on = !!k.up && p.fuel > 0;
    motor.current?.set(p.on ? 1 : 0);
    const push = land.g * 2.1 + 1.4;
    const rad = (p.a * Math.PI) / 180;
    if (p.on) { p.vx += Math.sin(rad) * push * dt; p.vy -= Math.cos(rad) * push * dt; p.fuel = Math.max(0, p.fuel - 7.5 * dt); }
    p.vy += land.g * dt;
    p.vx -= p.vx * land.air * dt; p.vy -= p.vy * land.air * dt;
    p.x += p.vx * M * dt; p.y += p.vy * M * dt;
    if (p.y < 20) { p.y = 20; p.vy = Math.max(0, p.vy); }
    if (p.x < 20 || p.x > 880) { p.x = Math.min(880, Math.max(20, p.x)); p.vx *= -0.4; }
    if (p.y < G - 26) return;
    p.y = G - 26;
    motor.current?.stop();
    const v = Math.hypot(p.vx, p.vy);
    const off = Math.abs(p.x - p.pad) > 62;
    const why = off ? L('À côté de la plateforme.', 'You missed the pad.') : Math.abs(p.a) > 14 ? L('Trop penché : l’engin a basculé.', 'Too much tilt: the lander tipped over.') : v >= 3 ? L(`Trop vite : ${num(v, 1)} m/s.`, `Too fast: ${num(v, 1)} m/s.`) : '';
    const e = { won: !why, points: why ? 4 : Math.round(30 + (3 - v) * 10 + p.fuel * 0.25), v, why };
    if (!why) { const l = { ...read<Record<string, number>>('land', {}) }; l[land.id] = Math.min(l[land.id] ?? 9, v); write('land', l); if (v < 1) unlock('land'); if (LANDS.every((q) => l[q.id])) unlock('land6'); } else sfx.boom();
    close('alunissage', e, why ? 0 : Math.round((3 - v) * 100), [land.id]);
    setEnd(e);
    setPhase('end');
  });
  const p = s.current;
  const view = usePanorama(land.id);
  const v = Math.hypot(p.vx, p.vy);
  return (
    <Frame meta={meta}>
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">{LANDS.map((l, i) => <button key={l.id} disabled={phase === 'fly'} onClick={() => (sfx.click(), setW(i), setPhase('ready'), setEnd(null))} aria-pressed={i === w} className={`flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-4 font-bold ${i === w ? 'bg-soleil text-nuit' : 'bg-nuit text-papier'}`}><Astro id={l.id} art={ASTRE[l.id].art} className="h-10 w-10" /><span className="text-left leading-tight">{ASTRE[l.id].name}{best[l.id] !== undefined && <span className="block text-sm font-medium">{num(best[l.id], 1)} m/s</span>}</span></button>)}</div>
      {end && <div className="mb-4"><ResultCard won={end.won} title={end.won ? (end.v < 1 ? L('Un vrai papillon', 'Like a feather') : L('Posé !', 'Touchdown!')) : L('Aïe', 'Ouch')} points={end.points} name={`${meta.name}, ${ASTRE[land.id].name}`} grid={end.won ? `🚀 ${num(end.v, 1)} m/s` : '💥'} onNext={start}>{end.why && <b>{end.why} </b>}{land.note}</ResultCard></div>}
      <div className="relative mx-auto overflow-hidden rounded" style={{ maxWidth: '96vh' }} data-testid="field" data-answer={DEV ? JSON.stringify({ x: p.x, y: p.y, vx: p.vx, vy: p.vy, a: p.a, pad: p.pad, g: land.g }) : undefined}>
        <svg viewBox="0 0 900 560" className="block w-full" style={{ background: land.sky }}>
          {land.air < 0.01 && <Voute vers="carene" force={0.75} />}{VOISIN[land.id] && <Monde id={VOISIN[land.id][0]} x={VOISIN[land.id][1]} y={VOISIN[land.id][2]} r={VOISIN[land.id][3]} />}{view && <image href={view} width="900" height="560" className="ap-fade" />}
          <path d={`M${p.pad - 62} ${G + 2}h124`} stroke="#d9dde3" strokeWidth="2.500" /><path d={`M${p.pad - 62} ${G + 2}v-13M${p.pad + 62} ${G + 2}v-13`} stroke="#d9dde3" strokeWidth="2" />{[-62, 62].map((q) => <circle key={q} cx={p.pad + q} cy={G - 12} r="4" fill="#ffb454" className="ap-beat" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />)}
          <g transform={`translate(${p.x} ${p.y}) rotate(${p.a})`}><Lem fire={p.on && phase === 'fly'} /></g>
          {phase === 'fly' && <g className="text-[44px] sm:text-[25px]" fontWeight="700" fill="#e9eef5" stroke="#0a0e15" strokeWidth="6" paintOrder="stroke"><text x="24" dy="1.3em">{num(v, 1)} m/s</text><text x="24" dy="2.5em">{Math.max(0, Math.round((G - 26 - p.y) / M))} m</text></g>}
        </svg>
        {phase === 'ready' && <Start text={L(`${ASTRE[land.id].name}. Ici, tu tombes ${land.g < 9.8 ? num(9.81 / land.g, 1) : 1} fois moins fort que sur Terre.`, `${ASTRE[land.id].name}. Gravity here is ${num(9.81 / land.g, 1)} times weaker than on Earth.`)} onStart={start} />}
      </div>
      <div className="mt-3 flex items-center gap-3 text-papier"><span className="font-bold">{L('Carburant', 'Fuel')}</span><Bar k={p.fuel / 100} className="flex-1" color="rgb(var(--soleil))" /></div>
      <div className="mt-3 flex gap-3"><Hold k="left" held={held} label={L('Pencher à gauche', 'Tilt left')} className="flex-1"><ArrowLeft className="h-7 w-7" /></Hold><Hold k="up" held={held} label={L('Pousser', 'Thrust')} className="flex-[2] !bg-soleil"><Up className="h-7 w-7 -rotate-45" /> {L('Pousser', 'Thrust')}</Hold><Hold k="right" held={held} label={L('Pencher à droite', 'Tilt right')} className="flex-1"><ArrowRight className="h-7 w-7" /></Hold></div>
    </Frame>
  );
}

/* ---------- Pluie de cailloux ---------- */
interface Rock { x: number; y: number; vx: number; vy: number; r: number; a: number; w: number; k: number; spark?: boolean }
const LUMPS = ['bennu', 'psyche', 'hyperion', 'vesta'];
export function Asteroides({ meta }: { meta: Mode }) {
  const [on, setOn] = useState(false);
  const [end, setEnd] = useState<(End & { t: number }) | null>(null);
  const s = useRef({ x: 300, y: 480, tx: 300, ty: 480, t: 0, wait: 0, life: 3, safe: 0, got: 0, rocks: [] as Rock[] });
  const svg = useRef<SVGSVGElement>(null);
  const held = useHeld(on, { ArrowUp: 'up', ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down' });
  const start = () => { sfx.launch(); s.current = { x: 300, y: 480, tx: 300, ty: 480, t: 0, wait: 0.4, life: 3, safe: 1, got: 0, rocks: [] }; setEnd(null); setOn(true); };
  useLoop(on, (dt) => {
    const g = s.current;
    const h = held.current;
    g.t += dt; g.wait -= dt; g.safe -= dt;
    const d = 430 * dt;
    if (h.left) g.tx -= d; if (h.right) g.tx += d; if (h.up) g.ty -= d; if (h.down) g.ty += d;
    g.tx = Math.min(575, Math.max(25, g.tx)); g.ty = Math.min(575, Math.max(60, g.ty));
    g.x += (g.tx - g.x) * Math.min(1, 14 * dt); g.y += (g.ty - g.y) * Math.min(1, 14 * dt);
    if (g.wait <= 0) {
      const v = 150 + Math.min(230, g.t * 5);
      const spark = Math.random() < 0.24;
      g.rocks.push({ x: Math.random() * 600, y: -60, vx: (Math.random() - 0.5) * (60 + g.t), vy: v * (0.75 + Math.random() * 0.6), r: spark ? 15 : 19 + Math.random() * 31, a: Math.random() * 360, w: (Math.random() - 0.5) * 160, k: Math.floor(Math.random() * 4), spark });
      g.wait = Math.max(0.17, 0.62 - g.t * 0.009);
    }
    for (const r of g.rocks) {
      r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.w * dt;
      const near = Math.hypot(r.x - g.x, r.y - g.y);
      if (r.spark && near < 42) { r.y = 999; g.got++; sfx.star(g.got); } else if (!r.spark && g.safe <= 0 && near < r.r * 0.86 + 13) { g.life--; g.safe = 1.4; r.y = 999; sfx.boom(); }
    }
    g.rocks = g.rocks.filter((r) => r.y < 680);
    if (g.life > 0) return;
    const e = { won: g.t >= 30, points: Math.round(Math.min(90, g.t) + g.got * 3), t: g.t };
    if (g.t >= 60) unlock('rocks');
    close('asteroides', e, Math.floor(g.t));
    setEnd(e);
    setOn(false);
  });
  const g = s.current;
  const aim = (e: React.PointerEvent) => { if (!on) return; const r = svg.current!.getBoundingClientRect(); const k = 600 / Math.min(r.width, r.height); g.tx = (e.clientX - r.left - (r.width - 600 / k) / 2) * k; g.ty = (e.clientY - r.top) * k - (e.pointerType === 'touch' ? 70 : 0); };
  return (
    <Frame meta={meta}>
      {end && <div className="mb-4"><ResultCard won={end.won} title={`${num(end.t, 1)} s`} points={end.points} name={meta.name} grid={`🚀 ${Math.floor(end.t)} s ✨ ${g.got}`} onNext={start}>{L('Dans la vraie ceinture, un million de kilomètres sépare en moyenne deux gros cailloux : les sondes la traversent sans même viser.', 'In the real belt, sizeable rocks are about a million kilometres apart: probes fly through without even aiming.')}</ResultCard></div>}
      <div className="relative mx-auto overflow-hidden rounded bg-black" style={{ maxWidth: 'max(340px, min(620px, 66vh))' }} data-testid="field" data-answer={DEV ? JSON.stringify({ x: g.x, rocks: g.rocks.map((r) => [r.x, r.y, r.r, r.vx, r.vy, !!r.spark]) }) : undefined}>
        <svg ref={svg} viewBox="0 0 600 600" className="block max-h-[66vh] w-full touch-none" onPointerMove={aim} onPointerDown={aim}>
          <Voute vers="carene" w={600} h={600} net={2} champ={62} />
          {g.rocks.map((r, i) => r.spark ? <path key={i} transform={`translate(${r.x} ${r.y}) rotate(${r.a}) scale(1.5)`} d="M0-12Q1-1 12 0 1 1 0 12-1 1-12 0-1-1 0-12z" fill="#ffd45e" /> : <g key={i} transform={`translate(${r.x} ${r.y}) rotate(${r.a}) scale(${r.r / 78}) translate(-100 -100)`}><Astro id={LUMPS[r.k]} art={ASTRE[LUMPS[r.k]].art} size={200} /></g>)}
          <g transform={`translate(${g.x} ${g.y})`} opacity={g.safe > 0 && on && Math.floor(g.t * 12) % 2 ? 0.35 : 1}><svg x="-26" y="-46" width="52" height="104" viewBox="0 0 200 400"><Rocket fire={on} /></svg></g>
          {on && <g fontSize="26" fontWeight="700" fill="#e9eef5"><text x="22" y="40">{num(g.t, 1)} s</text></g>}
        </svg>
        {on && <p className="absolute right-4 top-3 flex gap-1 text-soleil" aria-label={L(`${g.life} boucliers`, `${g.life} shields`)}>{[1, 2, 3].map((i) => <Heart key={i} className={`h-7 w-7 ${i <= g.life ? 'fill-current' : 'opacity-30'}`} />)}</p>}
        {!on && !end && <Start text={L('Trente secondes à tenir. Ton doigt ou ta souris guide la fusée.', 'Thirty seconds to survive. Your finger or mouse steers the rocket.')} onStart={start} />}
      </div>
    </Frame>
  );
}

/* ---------- Coup de fronde ---------- */
export function Orbite({ meta }: { meta: Mode }) {
  const sonde = useMaquette('sonde', { yaw: 28, pitch: 26, w: 480, h: 360 });
  const [lvl, setLvl] = useState(0);
  const [left, setLeft] = useState(3);
  const [aim, setAim] = useState<[number, number] | null>(null);
  const [fly, setFly] = useState(false);
  const [trails, setTrails] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [end, setEnd] = useState<(End & { lvl: number }) | null>(null);
  const used = useRef(0);
  const p = useRef<Probe>({ x: 0, y: 0, vx: 0, vy: 0, t: 0 });
  const path = useRef<string[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const shot = SHOTS[lvl];
  const xy = (e: React.PointerEvent): [number, number] => { const m = svg.current!.getScreenCTM()!; return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; };
  /** On tire en arrière : la sonde part à l'opposé du doigt. */
  const speed = (a: [number, number]) => { const [dx, dy] = [shot.from[0] - a[0], shot.from[1] - a[1]]; const d = Math.hypot(dx, dy); const k = Math.min(1, d / 190); return d < 14 ? null : ([(dx / d) * k * PULL, (dy / d) * k * PULL] as const); };
  const preview = () => { const v = aim && speed(aim); if (!v) return []; const q = { x: shot.from[0], y: shot.from[1], vx: v[0], vy: v[1], t: 0 }; const l: [number, number][] = []; for (let i = 0; i < 300; i++) { if (advance(q, shot) !== 'fly') break; if (i % 20 === 19) l.push([q.x, q.y]); } return l; };
  const release = () => { const v = aim && speed(aim); setAim(null); if (!v) return; p.current = { x: shot.from[0], y: shot.from[1], vx: v[0], vy: v[1], t: 0 }; path.current = [`M${shot.from.join(' ')}`]; used.current++; setNote(''); sfx.stage(); setFly(true); };
  const over = (won: boolean, n: number) => { const e = { won, points: n * 14 + (won ? 25 : 3), lvl: n }; if (won) unlock('orbit'); close('orbite', e, n); setEnd(e); };
  useLoop(fly, (dt) => {
    let r: ReturnType<typeof advance> = 'fly';
    for (let i = 0; i < Math.round(dt / STEP) && r === 'fly'; i++) r = advance(p.current, shot);
    path.current.push(`L${p.current.x.toFixed(1)} ${p.current.y.toFixed(1)}`);
    if (r === 'fly') return;
    setFly(false);
    if (r === 'hit') {
      sfx.correct();
      setTrails([]);
      if (lvl === SHOTS.length - 1) return over(true, SHOTS.length);
      setNote(L('Dans l’anneau ! Niveau suivant.', 'Through the ring! Next level.'));
      setLeft(3);
      return setLvl(lvl + 1);
    }
    setTrails((t) => [...t, path.current.join('')]);
    (r === 'crash' ? sfx.boom : sfx.wrong)();
    setNote(r === 'crash' ? L('Écrasée. Passe un peu plus au large.', 'Crashed. Pass a little wider.') : L('Perdue dans l’espace. Tire moins fort, ou plus près d’une planète.', 'Lost in space. Pull less, or pass closer to a planet.'));
    if (left === 1) return over(false, lvl);
    setLeft(left - 1);
  });
  const again = () => { setLvl(0); setLeft(3); setTrails([]); setNote(''); used.current = 0; setEnd(null); };
  return (
    <Frame meta={meta}>
      {end ? <ResultCard won={end.won} title={end.won ? L('Cinq sur cinq', 'Five out of five') : L(`Niveau ${end.lvl + 1}`, `Level ${end.lvl + 1}`)} points={end.points} name={meta.name} grid={`${'🟢'.repeat(end.lvl)}${'⚫'.repeat(SHOTS.length - end.lvl)}`} onNext={again}>{L('Voyager 2 a fait le même coup quatre fois de suite, de Jupiter à Neptune. L’alignement ne revient que tous les 175 ans environ.', 'Voyager 2 pulled this off four times in a row, from Jupiter to Neptune. That alignment only comes around every 175 years or so.')}</ResultCard> : <>
        <p className="mb-3 flex items-baseline justify-between gap-4 text-xl text-papier"><b className="min-h-[1.75rem]" aria-live="polite">{note || L('Tire la sonde en arrière, puis relâche.', 'Pull the probe back, then let go.')}</b><span className="shrink-0 font-bold">{L(`Niveau ${lvl + 1} sur ${SHOTS.length}, ${left} ${left > 1 ? 'tirs' : 'tir'}`, `Level ${lvl + 1} of ${SHOTS.length}, ${left} ${left > 1 ? 'shots' : 'shot'}`)}</span></p>
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-none select-none rounded bg-nuit" data-testid="field" data-level={lvl}
          onPointerDown={(e) => { if (fly) return; svg.current?.setPointerCapture?.(e.pointerId); setAim(xy(e)); }} onPointerMove={(e) => aim && setAim(xy(e))} onPointerUp={release} onPointerCancel={() => setAim(null)}>
          <Voute vers="cygne" w={W} h={H} force={0.85} />
          {shot.worlds.map((w) => <g key={w.id}>{[2.5, 1.9, 1.45].map((k) => <circle key={k} cx={w.x} cy={w.y} r={w.r * k} fill="none" stroke="#e9eef5" strokeOpacity=".2" strokeWidth="2" strokeDasharray="3 9" />)}<svg x={w.x - w.r * 1.3} y={w.y - w.r * 1.3} width={w.r * 2.6} height={w.r * 2.6} viewBox="0 0 200 200"><Astro id={w.id} art={ASTRE[w.id].art} /></svg></g>)}
          <circle cx={shot.to[0]} cy={shot.to[1]} r={RING} fill="none" stroke="rgb(var(--soleil))" strokeWidth="16" opacity=".16" /><circle cx={shot.to[0]} cy={shot.to[1]} r={RING} fill="rgb(var(--soleil) / .07)" stroke="rgb(var(--soleil))" strokeWidth="3.500" /><path d={`M${shot.to[0] - 9} ${shot.to[1]}h18M${shot.to[0]} ${shot.to[1] - 9}v18`} stroke="rgb(var(--soleil))" strokeWidth="2.500" />
          {trails.map((t, i) => <path key={i} d={t} fill="none" stroke="#ff9a7b" strokeOpacity=".55" strokeWidth="3" strokeDasharray="2 9" strokeLinecap="round" />)}
          {fly && <path d={path.current.join('')} fill="none" stroke="#e9eef5" strokeWidth="4" strokeLinecap="round" />}
          {preview().map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5 - i * 0.22} fill="rgb(var(--soleil))" />)}
          {aim && <path d={`M${shot.from.join(' ')}L${aim.join(' ')}`} stroke="#e9eef5" strokeWidth="4" strokeLinecap="round" opacity=".6" />}
          <g transform={`translate(${fly ? p.current.x : shot.from[0]} ${fly ? p.current.y : shot.from[1]}) rotate(${fly ? (Math.atan2(p.current.vy, p.current.vx) * 180) / Math.PI : -20})`}>{sonde && <image href={sonde} x="-56" y="-42" width="112" height="84" />}</g>
          {!fly && !aim && <circle cx={shot.from[0]} cy={shot.from[1]} r="60" fill="none" stroke="#e9eef5" strokeWidth="2.500" opacity=".7" className="ap-beat" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />}
        </svg>
      </>}
    </Frame>
  );
}

/* ---------- Amarrage ---------- */
export function Amarrage({ meta }: { meta: Mode }) {
  const [on, setOn] = useState(false);
  const [note, setNote] = useState('');
  const [end, setEnd] = useState<(End & { v: number; why: string }) | null>(null);
  const s = useRef({ x: 1.6, y: -1.1, z: 14, vx: 0, vy: 0, vz: 0, gas: 60, bumps: 0 });
  const start = () => { sfx.click(); const r = () => (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.1); s.current = { x: r(), y: r(), z: 14, vx: (Math.random() - 0.5) * 0.12, vy: (Math.random() - 0.5) * 0.12, vz: 0.3, gas: 60, bumps: 0 }; setNote(''); setEnd(null); setOn(true); };
  const push = (k: 'vx' | 'vy' | 'vz', d: number) => { const g = s.current; if (!on || g.gas <= 0) return; g.gas--; g[k] += d; sfx.tick(); };
  const keys = useRef(push);
  keys.current = push;
  useEffect(() => {
    if (!on) return;
    const f = (e: KeyboardEvent) => { const m = ({ ArrowLeft: ['vx', 0.06], ArrowRight: ['vx', -0.06], ArrowUp: ['vy', 0.06], ArrowDown: ['vy', -0.06], Space: ['vz', 0.12], KeyW: ['vz', 0.12], KeyS: ['vz', -0.12], Backspace: ['vz', -0.12] } as Record<string, ['vx' | 'vy' | 'vz', number]>)[e.code]; if (!m) return; e.preventDefault(); if (!e.repeat) keys.current(...m); };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [on]);
  const stop = (why: string, v: number) => { const g = s.current; const e = { won: !why, points: why ? 5 : 45 + Math.round(g.gas * 0.5) - g.bumps * 10, v, why }; if (!why && !g.bumps) unlock('dock'); close('amarrage', e, why ? 0 : g.gas, ['iss']); setEnd(e); setOn(false); };
  useLoop(on, (dt) => {
    const g = s.current;
    g.x += g.vx * dt; g.y += g.vy * dt; g.z -= g.vz * dt;
    if (g.z > 26) { g.z = 26; g.vz = 0; }
    if (g.z > 0) return void (g.gas <= 0 && (Math.abs(g.x) > 4 || Math.abs(g.y) > 4 || g.vz <= 0) && stop(L('Plus de gaz : tu dérives.', 'Out of gas: you are drifting.'), 0));
    const off = Math.hypot(g.x, g.y);
    if (off < 0.28 && g.vz < 0.3) return stop('', g.vz);
    const v = g.vz;
    sfx.boom();
    g.bumps++;
    g.z = 0.05; g.vz = -Math.max(0.35, v * 0.6);
    const why = off >= 0.28 ? L('Tu n’étais pas en face du port.', 'You weren’t lined up with the port.') : L(`Trop vite : ${num(v, 2)} m/s.`, `Too fast: ${num(v, 2)} m/s.`);
    if (g.bumps >= 3) return stop(L('Trois chocs, la station ferme le sas. ', 'Three bumps: the station has closed the hatch. ') + why, v);
    setNote(why);
  });
  const g = s.current;
  const k = 5.2 / (g.z + 1.6); // perspective
  const [cx, cy] = [450 + g.x * 150 * k, 280 + g.y * 150 * k];
  const good = Math.hypot(g.x, g.y) < 0.28;
  const Tap = ({ a, d, label, children }: { a: 'vx' | 'vy' | 'vz'; d: number; label: string; children: ReactNode }) => <button className="flex h-16 flex-1 items-center justify-center gap-2 rounded-full border border-papier/25 bg-tole px-3 text-lg font-bold leading-tight text-papier hover:border-papier/60 active:bg-soleil active:text-nuit" onPointerDown={(e) => (e.preventDefault(), push(a, d))} aria-label={label} data-testid={`push-${a}${d > 0 ? '+' : '-'}`}>{children}</button>;
  return (
    <Frame meta={meta}>
      {end && <div className="mb-4"><ResultCard won={end.won} title={end.won ? L('Contact confirmé', 'Contact confirmed') : L('Amarrage annulé', 'Docking aborted')} points={end.points} name={meta.name} grid={end.won ? `🛰️ ${num(end.v, 2)} m/s` : '💥'} onNext={start}>{end.why ? <b>{end.why} </b> : null}{L('La station file à 28 000 km/h. Le contact, lui, se fait à une dizaine de centimètres par seconde.', 'The station flies at 28,000 km/h. Contact happens at about ten centimetres per second.')}</ResultCard></div>}
      <div className="relative mx-auto overflow-hidden rounded" style={{ maxWidth: '90vh' }} data-testid="field" data-answer={DEV ? JSON.stringify(g) : undefined}>
        <svg viewBox="0 0 900 560" className="block w-full bg-nuit">
          <Voute vers="scorpion" force={0.8} /><Monde id="terre" x={450} y={1190} r={790} glow="#7db4ff" />
          <g transform={`translate(${cx} ${cy}) scale(${k})`}>
            <Port />
          </g>
          <g stroke={good ? '#8bea9f' : '#ffd45e'} strokeWidth="4" fill="none"><circle cx="450" cy="280" r="52" /><path d="M450 190v52M450 318v52M360 280h52M488 280h52" /></g>
          {on && <g className="text-[44px] sm:text-[25px]" fontWeight="700" fill="#e9eef5" stroke="#0a0e15" strokeWidth="6" paintOrder="stroke"><text x="24" dy="1.3em">{num(Math.max(0, g.z), 1)} m</text><text x="24" dy="2.5em" fill={g.vz >= 0.3 && g.z < 4 ? '#ff9a7b' : '#e9eef5'}>{num(g.vz, 2)} m/s</text><text x="876" dy="1.3em" textAnchor="end">{L('Gaz', 'Gas')} {g.gas}</text></g>}
        </svg>
        {!on && !end && <Start text={L('Mets la croix du port au centre du viseur, puis avance tout doucement.', 'Bring the port’s cross to the centre of the sight, then ease forward.')} onStart={start} />}
      </div>
      <p className="mt-2 min-h-[1.75rem] text-center text-xl font-bold text-papier" aria-live="polite">{note}</p>
      <div className="mt-1 flex gap-2"><Tap a="vx" d={0.06} label={L('Vers la gauche', 'Left')}><ArrowLeft className="h-7 w-7" /></Tap><Tap a="vy" d={0.06} label={L('Vers le haut', 'Up')}><ArrowUp className="h-7 w-7" /></Tap><Tap a="vy" d={-0.06} label={L('Vers le bas', 'Down')}><ArrowDown className="h-7 w-7" /></Tap><Tap a="vx" d={-0.06} label={L('Vers la droite', 'Right')}><ArrowRight className="h-7 w-7" /></Tap></div>
      <div className="mt-2 flex gap-2"><Tap a="vz" d={-0.12} label={L('Freiner', 'Brake')}>{L('Freiner', 'Brake')}</Tap><Tap a="vz" d={0.12} label={L('Avancer', 'Forward')}>{L('Avancer', 'Forward')}</Tap></div>
    </Frame>
  );
}

/* ---------- Au ras du gouffre ---------- */
const HOLES = ['gaia', 'cygnus', 'sgra', 'm87', 'ton618'];
const near = (d: number) => (d <= 1 ? 0 : Math.round(20 * Math.max(0, 1 - (d - 1) / 5) ** 2.6));
/** Près d'un trou noir, le temps ralentit : durée sur Terre pour une heure passée là. */
const slow = (d: number) => 60 / Math.sqrt(1 - 1 / Math.max(1.0001, d));
const mins = (m: number) => (m < 60.5 ? L('1 h', '1 h') : m < 60 * 48 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : L(`${Math.round(m / 1440)} jours`, `${Math.round(m / 1440)} days`));
export function Horizon({ meta }: { meta: Mode }) {
  const [i, setI] = useState(0);
  const [got, setGot] = useState<number[]>([]);
  const [phase, setPhase] = useState<'wait' | 'dive' | 'stop' | 'fell'>('wait');
  const [end, setEnd] = useState<End | null>(null);
  const s = useRef({ d: 6, v: 0, best: 9 });
  const a = ASTRE[HOLES[i]];
  const hum = useRef<ReturnType<typeof engine> | null>(null);
  useEffect(() => () => hum.current?.stop(), []);
  const dive = () => { if (phase !== 'wait' || end) return; s.current = { ...s.current, d: 6, v: 0.5 + i * 0.12 }; hum.current = engine(120); setPhase('dive'); };
  const settle = (d: number) => {
    hum.current?.stop();
    const n = near(d);
    setGot([...got, n]);
    if (d <= 1) { setPhase('fell'); sfx.boom(); if (a.id === 'ton618') unlock('fall'); return; }
    if (d < 1.02) unlock('edge');
    setPhase('stop');
    (n >= 10 ? sfx.correct : sfx.tick)();
  };
  const let_go = () => phase === 'dive' && settle(s.current.d);
  useLoop(phase === 'dive', (dt) => { const g = s.current; g.v += (0.7 + i * 0.14 + 1.5 / (g.d * g.d)) * dt; g.d -= g.v * dt; hum.current?.set(Math.min(1, 1.2 / g.d)); if (g.d <= 1) { g.d = 1; settle(1); } });
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.code !== 'Space' || (e.target as HTMLElement).tagName === 'BUTTON') return; e.preventDefault(); if (!e.repeat) dive(); };
    const off = (e: KeyboardEvent) => e.code === 'Space' && let_go();
    window.addEventListener('keydown', on); window.addEventListener('keyup', off);
    return () => { window.removeEventListener('keydown', on); window.removeEventListener('keyup', off); };
  });
  const sum = got.reduce((x, y) => x + y, 0);
  const next = () => {
    if (i < HOLES.length - 1) { sfx.click(); s.current.d = 6; setI(i + 1); return setPhase('wait'); }
    const e = { won: sum >= 50, points: Math.max(5, sum) };
    close('horizon', e, sum, HOLES);
    setEnd(e);
  };
  const d = s.current.d;
  const R = 74;
  const x = 330 + (Math.max(1, d) - 1) * 100;
  return (
    <Frame meta={meta}>
      {end ? <ResultCard won={end.won} title={`${sum} / 100`} points={end.points} name={meta.name} grid={got.map((n) => (n >= 16 ? '🟢' : n >= 8 ? '🟡' : n ? '🟠' : '⚫')).join('')} onNext={() => { setI(0); setGot([]); s.current.d = 6; setPhase('wait'); setEnd(null); }}>{L('TON 618 pèse environ 40 milliards de Soleils. Son horizon est si vaste qu’une fois dedans, il te resterait plusieurs jours avant le centre.', 'TON 618 weighs about 40 billion Suns. Its horizon is so vast that once inside you would still have days before reaching the centre.')}</ResultCard> : <>
        <div className="mb-3 flex items-baseline justify-between text-papier"><h2 className="text-3xl">{a.name}</h2><p className="text-xl font-bold">{L(`Trou noir ${i + 1} sur 5, ${sum} ${sum > 1 ? 'points' : 'point'}`, `Black hole ${i + 1} of 5, ${sum} ${sum === 1 ? 'point' : 'points'}`)}</p></div>
        <div className="relative touch-none select-none overflow-hidden rounded bg-nuit" onPointerDown={(e) => { if ((e.target as Element).closest('button')) return; (e.currentTarget as Element).setPointerCapture?.(e.pointerId); dive(); }} onPointerUp={let_go} onPointerCancel={let_go} onContextMenu={(e) => e.preventDefault()} data-testid="field" data-d={DEV ? d : undefined} data-phase={phase}>
          <svg viewBox="0 0 900 460" className="block w-full">
            <Voute vers="sagittaire" h={460} champ={64} force={0.9} />
            {RENDER.has(a.id) ? <image href={srcOf(a.id, 960)} x={230 - 250} y={230 - 250} width="500" height="500" style={{ mixBlendMode: 'screen' }} /> : <svg x={230 - 215} y={230 - 215} width="430" height="430" viewBox="0 0 200 200"><Astro id={a.id} art={a.art} /></svg>}
            <circle cx="230" cy="230" r={R + 26} fill="none" stroke="#e9eef5" strokeWidth="3" strokeDasharray="4 9" /><circle cx="230" cy="230" r={R + 6} fill="#07030c" />
            {[2, 3, 4, 5, 6].map((n) => <path key={n} d={`M${330 + (n - 1) * 100} 404v18`} stroke="#e9eef5" strokeWidth="3" opacity=".6" />)}<path d="M330 413h500" stroke="#e9eef5" strokeWidth="3" opacity=".6" />
            {phase === 'fell' ? <text x="230" y="244" textAnchor="middle" fontSize="42" fontWeight="800" fill="#ff9a7b">{L('Avalé', 'Gone')}</text> : <g transform={`translate(${x} 230) rotate(-90) scale(1 ${1 + Math.max(0, 0.7 / d - 0.18)})`}><svg x="-29" y="-70" width="58" height="116" viewBox="0 0 200 400"><Rocket fire={phase === 'dive'} /></svg></g>}
            {phase !== 'fell' && <text x={Math.min(800, x)} y="448" textAnchor="middle" fontSize="23" fontWeight="700" fill="#e9eef5">{num(d, 2)} ×</text>}
          </svg>
          {phase === 'wait' && <p className="pointer-events-none absolute inset-x-0 top-4 text-center text-2xl font-bold text-papier">{L('Maintiens pour plonger, relâche avant l’horizon', 'Hold to dive, let go before the horizon')}</p>}
        </div>
        {(phase === 'stop' || phase === 'fell') && <div className="ap-sheet mt-3 flex flex-wrap items-center justify-between gap-4 p-5"><p className="min-w-[240px] flex-1 text-xl leading-snug">{phase === 'fell' ? <><b>{L('Rien ne ressort de là, même pas la lumière.', 'Nothing gets out of there, not even light.')}</b> {a.facts[0]}</> : <><b>+{near(d)}. {L(`À ${num(d, 2)} fois l’horizon, une heure pour toi en dure ${mins(slow(d))} sur Terre.`, `At ${num(d, 2)} times the horizon, one hour for you is ${mins(slow(d))} on Earth.`)}</b> {a.facts[1]}</>}</p><button className="ap-btn" onClick={next} data-testid="choice-next">{i < 4 ? L('Trou noir suivant', 'Next black hole') : L('Voir mon score', 'See my score')}</button></div>}
      </>}
    </Frame>
  );
}

/* ---------- Allô Houston ---------- */
const PADS = ['#ffb454', '#1c8f8a', '#e0648a', '#8fc7d6', '#f08a2e', '#e9eef5'];
export function Houston({ meta }: { meta: Mode }) {
  const [seq, setSeq] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const [turn, setTurn] = useState<'idle' | 'listen' | 'play'>('idle');
  const [end, setEnd] = useState<(End & { n: number }) | null>(null);
  const timers = useRef<number[]>([]);
  const wait = (f: () => void, ms: number) => void timers.current.push(window.setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const say = (l: number[]) => {
    setSeq(l); setAt(0); setTurn('listen');
    const gap = Math.max(280, 620 - l.length * 34);
    l.forEach((p, i) => { wait(() => { setLit(p); sfx.pad(p, gap / 1000 - 0.08); }, 600 + i * gap); wait(() => setLit(null), 600 + i * gap + gap * 0.62); });
    wait(() => setTurn('play'), 600 + l.length * gap);
  };
  const more = (l: number[]) => { let p; do p = Math.floor(Math.random() * 6); while (l.length > 1 && p === l[l.length - 1] && p === l[l.length - 2]); say([...l, p]); };
  const start = () => { sfx.click(); setEnd(null); more([]); };
  const hit = (p: number) => {
    if (turn !== 'play') return;
    setLit(p);
    wait(() => setLit(null), 180);
    if (p !== seq[at]) {
      const n = seq.length - 1;
      const e = { won: n >= 7, points: 4 + n * 7, n };
      close('houston', e, n);
      setTurn('idle');
      return setEnd(e);
    }
    sfx.pad(p, 0.24);
    if (at < seq.length - 1) return setAt(at + 1);
    if (seq.length >= 10) unlock('simon');
    setTurn('listen');
    wait(() => more(seq), 500);
  };
  return (
    <Frame meta={meta}>
      {end && <div className="mb-4"><ResultCard won={end.won} title={L(`${end.n} ${end.n > 1 ? 'tons' : 'ton'}`, `${end.n} ${end.n === 1 ? 'tone' : 'tones'}`)} points={end.points} name={meta.name} grid={`📻 ${'🟡'.repeat(end.n) || '⚫'}`} onNext={start}>{L('Personne n’a jamais dit « Houston, on a un problème » : la vraie phrase était « Houston, on a eu un problème ». Le cinéma l’a changée.', 'Nobody ever said “Houston, we have a problem”: the real line was “Houston, we’ve had a problem”. The movies changed it.')}</ResultCard></div>}
      <div className="rounded bg-nuit p-5 sm:p-8" data-testid="console" data-answer={DEV ? seq.join('') : undefined} data-turn={turn}>
        <div className="mb-5 flex items-center justify-between gap-4 text-papier"><p className="text-2xl font-bold" aria-live="polite">{turn === 'listen' ? L('Écoute…', 'Listen…') : turn === 'play' ? L(`À toi : ${at} sur ${seq.length}`, `Your turn: ${at} of ${seq.length}`) : L('Console de transmission', 'Radio console')}</p><p className="shrink-0 text-lg">{L('Record', 'Best')} <b>{statOf('houston').best}</b></p></div>
        <div className="grid grid-cols-3 gap-4 sm:gap-6">{PADS.map((c, i) => <button key={c} disabled={turn !== 'play'} onPointerDown={(e) => (e.preventDefault(), hit(i))} onClick={(e) => e.detail === 0 && hit(i)} className="mx-auto aspect-square w-full max-w-[170px] rounded-full border-[8px] border-[#20262e] transition-[transform,filter] duration-100" style={{ background: `radial-gradient(circle at 34% 26%, #fffffff0, #ffffff40 9%, transparent 26%), radial-gradient(circle at 50% 56%, ${c}, color-mix(in srgb, ${c} 62%, #000) 62%, color-mix(in srgb, ${c} 24%, #000))`, boxShadow: `inset 0 -10px 24px #0008, 0 0 0 1px #ffffff1f, ${lit === i ? `0 0 60px 8px ${c}` : '0 6px 18px #000a'}`, filter: lit === i ? 'brightness(1.35)' : turn === 'play' ? 'brightness(.8)' : 'brightness(.46)', transform: lit === i ? 'scale(1.09)' : 'none' }} aria-label={L(`Ton ${i + 1}`, `Tone ${i + 1}`)} data-testid={`pad-${i}`} />)}</div>
        {turn === 'idle' && !end && <div className="mt-6 text-center"><button className="ap-btn" onClick={start} data-testid="start">{L('Établir la liaison', 'Open the channel')}</button></div>}
      </div>
    </Frame>
  );
}

/* ---------- Étoiles filantes ---------- */
interface Streak { id: number; x: number; y: number; vx: number; vy: number; t: number; life: number; sat: boolean; hit?: boolean }
export function Meteores({ meta }: { meta: Mode }) {
  const [on, setOn] = useState(false);
  const [end, setEnd] = useState<(End & { n: number }) | null>(null);
  const s = useRef({ t: 30, wait: 0, n: 0, id: 0, l: [] as Streak[], pops: [] as { x: number; y: number; t: number; v: string }[] });
  const svg = useRef<SVGSVGElement>(null);
  const start = () => { sfx.warp(); s.current = { t: 30, wait: 0.3, n: 0, id: 0, l: [], pops: [] }; setEnd(null); setOn(true); };
  useLoop(on, (dt) => {
    const g = s.current;
    g.t -= dt; g.wait -= dt;
    if (g.wait <= 0) {
      const sat = Math.random() < 0.2;
      const dir = Math.random() < 0.5 ? 1 : -1;
      const v = sat ? 130 : 210 + Math.random() * 170 + (30 - g.t) * 4;
      const a = sat ? Math.random() * 0.4 : 0.35 + Math.random() * 0.6;
      g.l.push({ id: g.id++, x: 450 - dir * (120 + Math.random() * 300), y: 40 + Math.random() * 230, vx: dir * Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: sat ? 3 : 1.15 + Math.random() * 0.75, sat });
      g.wait = 0.32 + (g.t / 30) * 0.36;
    }
    for (const m of g.l) { m.x += m.vx * dt; m.y += m.vy * dt; m.t += dt; }
    for (const p of g.pops) p.t += dt;
    g.l = g.l.filter((m) => !m.hit && m.t < m.life);
    g.pops = g.pops.filter((p) => p.t < 0.6);
    if (g.t > 0) return;
    const e = { won: g.n >= 15, points: Math.max(3, g.n * 3), n: g.n };
    if (g.n >= 30) unlock('wish');
    close('meteores', e, g.n);
    setEnd(e);
    setOn(false);
  });
  const g = s.current;
  const tap = (e: React.PointerEvent) => {
    if (!on) return;
    const m = svg.current!.getScreenCTM()!;
    const [x, y] = [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d];
    const reach = Math.max(58, 30 / m.a);
    const b = g.l.filter((q) => !q.hit).map((q) => ({ q, d: Math.hypot(q.x - q.vx * 0.05 - x, q.y - q.vy * 0.05 - y) })).sort((p, q) => p.d - q.d)[0];
    if (!b || b.d > reach) return sfx.tick();
    b.q.hit = true;
    g.n = Math.max(0, g.n + (b.q.sat ? -2 : 1));
    g.pops.push({ x: b.q.x, y: b.q.y, t: 0, v: b.q.sat ? '−2' : '+1' });
    if (b.q.sat) sfx.wrong(); else sfx.star(g.n);
  };
  return (
    <Frame meta={meta}>
      {end && <div className="mb-4"><ResultCard won={end.won} title={L(`${end.n} ${end.n > 1 ? 'vœux' : 'vœu'}`, `${end.n} ${end.n === 1 ? 'wish' : 'wishes'}`)} points={end.points} name={meta.name} grid={`🌠 ${end.n}`} onNext={start}>{L('Une étoile filante est souvent plus petite qu’un petit pois. C’est l’air écrasé devant elle, à 50 km/s, qui brille.', 'A shooting star is often smaller than a pea. What glows is the air it crushes ahead of it, at 50 km/s.')}</ResultCard></div>}
      <div className="relative overflow-hidden rounded">
        <svg ref={svg} viewBox="0 0 900 560" preserveAspectRatio="xMidYMid slice" className="block h-[56vh] min-h-[330px] w-full touch-none select-none bg-nuit" onPointerDown={tap} data-testid="field">
          <Voute vers="sagittaire" champ={84} force={1.15} /><Montagnes />
          <defs><linearGradient id="met"><stop offset="0" stopColor="#7fe0b8" stopOpacity="0" /><stop offset=".55" stopColor="#8fe6c4" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity=".95" /></linearGradient><radialGradient id="tete"><stop offset="0" stopColor="#fff" /><stop offset=".2" stopColor="#e9fff6" stopOpacity=".75" /><stop offset=".5" stopColor="#9be8cd" stopOpacity=".2" /><stop offset="1" stopColor="#9be8cd" stopOpacity="0" /></radialGradient><radialGradient id="feu"><stop offset="0" stopColor="#ffd9d0" /><stop offset=".25" stopColor="#ff4a33" stopOpacity=".85" /><stop offset="1" stopColor="#ff4a33" stopOpacity="0" /></radialGradient></defs>
          {g.l.map((m) => { const k = Math.min(1, m.t * 5, (m.life - m.t) * 4); const n = Math.hypot(m.vx, m.vy); const [ux, uy] = [m.vx / n, m.vy / n]; return m.sat ? <g key={m.id} opacity={k} data-testid="sat" transform={`translate(${m.x} ${m.y}) rotate(${(Math.atan2(m.vy, m.vx) * 180) / Math.PI})`}><circle r={12 + 9 * Math.max(0, Math.sin(m.t * 11)) ** 3} fill="url(#feu)" /><circle cx="-9" r="2" fill="#fff" /><circle cx="8" r="2" fill="#fff" /></g> : <g key={m.id} opacity={k} data-testid="star"><g transform={`translate(${m.x} ${m.y}) rotate(${(Math.atan2(uy, ux) * 180) / Math.PI})`}><path d={`M0-3.200Q-60-2.200 ${-Math.min(210, n * m.t)} 0Q-60 2.200 0 3.200z`} fill="url(#met)" /><circle r="17" fill="url(#tete)" /></g></g>; })}
          {g.pops.map((p, i) => <text key={i} x={p.x} y={p.y - p.t * 60} textAnchor="middle" fontSize="34" fontWeight="800" fill={p.v === '+1' ? '#ffd45e' : '#ff7a5c'} opacity={1 - p.t / 0.6}>{p.v}</text>)}
        </svg>
        {on && <div className="pointer-events-none absolute inset-x-5 top-3 flex justify-between text-3xl font-bold tabular-nums text-papier"><span data-testid="count">{g.n}</span><span>{Math.ceil(g.t)} s</span></div>}
        {!on && !end && <Start text={L('Touche les étoiles filantes. Les feux rouges qui clignotent sont des avions : ils coûtent deux points.', 'Tap the shooting stars. Blinking red lights are planes: they cost two points.')} onStart={start} />}
      </div>
    </Frame>
  );
}
