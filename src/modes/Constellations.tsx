import { motion } from 'framer-motion';
import { Star } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Figure } from '../components/Choice';
import { Bar, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { CON, CONS, figure, look, middle, SKY, type Con } from '../lib/ciel';
import { chargeDome, domePret, lueur, semis } from '../lib/dome';
import { L } from '../lib/i18n';
import { read, recordResult, unlock, useStore, write } from '../lib/storage';

const lit = (): Record<string, number> => read('con', {});
const ZODIAC = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Oph', 'Sgr', 'Cap', 'Aqr', 'Psc'];
const MID = Object.fromEntries(CONS.map((c) => [c.id, middle(c)]));
const GROUPS: { name: string; list: Con[] }[] = [
  { name: L('Le zodiaque et ses treize signes', 'The zodiac and its thirteen signs'), list: ZODIAC.map((i) => CON[i]) },
  { name: L('Le ciel du nord', 'The northern sky'), list: CONS.filter((c) => !ZODIAC.includes(c.id) && MID[c.id][1] > 12) },
  { name: L('Le milieu du ciel', 'The middle of the sky'), list: CONS.filter((c) => !ZODIAC.includes(c.id) && MID[c.id][1] <= 12 && MID[c.id][1] > -32) },
  { name: L('Le ciel du sud', 'The southern sky'), list: CONS.filter((c) => !ZODIAC.includes(c.id) && MID[c.id][1] <= -32) },
];
const TINT = ['#bcd8ff', '#e6f0ff', '#e9eef5', '#ffe2a6', '#ffb07a'];

/** Voûte céleste : on la fait glisser, on touche une constellation pour la dessiner. */
export function Dome({ onPick, pins, center = [83, 5], onTap, names = true, height = 'h-[62vh] min-h-[380px]' }: { onPick?: (id: string) => void; pins?: { ra: number; dec: number; text: string; hot: number }[]; center?: [number, number]; onTap?: (ra: number, dec: number) => void; names?: boolean; height?: string }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const at = useRef({ ra: center[0], dec: center[1], z: 1 });
  const drag = useRef<{ x: number; y: number; moved: number } | null>(null);
  const spots = useRef<{ id: string; x: number; y: number }[]>([]);
  const frame = useRef(0);
  const l = lit();
  const draw = () => {
    const c = cv.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [c.clientWidth, c.clientHeight];
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(document.documentElement);
    const col = (n: string) => `rgb(${css.getPropertyValue(`--${n}`).trim().split(' ').join(',')})`;
    const { ra, dec, z } = at.current;
    const k = Math.max(w, h * 1.3) * 0.62 * z;
    lueur(g, w, h, ra, dec, k * 0.5, drag.current ? 5 : 3, 1.05);
    const put = (a: number, d: number) => { const p = look(a, d, ra, dec); return [w / 2 + p[0] * k * 0.5, h / 2 + p[1] * k * 0.5, p[2]]; };
    // Méridiens et parallèles, à peine visibles.
    g.strokeStyle = 'rgb(150 180 220 / .13)';
    g.lineWidth = 1;
    for (let d = -60; d <= 60; d += 30) { g.beginPath(); let on = false; for (let a = 0; a <= 360; a += 5) { const p = put(a, d); if (p[2] < -0.1) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; } g.stroke(); }
    for (let a = 0; a < 360; a += 30) { g.beginPath(); let on = false; for (let d = -85; d <= 85; d += 5) { const p = put(a, d); if (p[2] < -0.1) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; } g.stroke(); }
    if (domePret()) semis(g, w, h, ra, dec, k * 0.5, 5.6 + Math.log2(z) * 0.9, w < 500 ? 0.85 : 1);
    else for (const s of SKY) { const p = put(s[0], s[1]); if (p[2] < -0.1 || p[0] < -4 || p[0] > w + 4 || p[1] < -4 || p[1] > h + 4) continue; g.fillStyle = TINT[Math.min(4, Math.max(0, Math.floor((s[3] + 0.2) * 2.6)))]; g.globalAlpha = Math.min(1, 1.15 - s[2] * 0.14); g.beginPath(); g.arc(p[0], p[1], Math.max(0.8, 4.4 - s[2] * 0.75), 0, 7); g.fill(); }
    g.globalAlpha = 1;
    spots.current = [];
    if (names) for (const x of CONS) {
      const m = put(MID[x.id][0], MID[x.id][1]);
      if (m[2] < 0) continue;
      const v = l[x.id] ?? 0;
      if (v) {
        g.strokeStyle = v > 1 ? col('soleil') : '#e9eef5';
        g.lineWidth = 1.8; g.globalAlpha = 0.85;
        g.beginPath();
        for (const [a, b] of x.e) { const p = put(x.v[a][0], x.v[a][1]); const q = put(x.v[b][0], x.v[b][1]); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); }
        g.stroke(); g.globalAlpha = 1;
      }
      if (m[0] < 0 || m[0] > w || m[1] < 0 || m[1] > h) continue;
      spots.current.push({ id: x.id, x: m[0], y: m[1] });
      g.font = `600 ${v ? 17 : 15}px Jost, sans-serif`;
      g.textAlign = 'center';
      if (v) { g.lineWidth = 4; g.strokeStyle = '#000a'; g.strokeText(x.name, m[0], m[1] + 5); g.fillStyle = v > 1 ? col('soleil') : '#e9eef5'; g.fillText(x.name, m[0], m[1] + 5); }
      else { g.strokeStyle = col('soleil'); g.lineWidth = 1.5; g.beginPath(); g.arc(m[0], m[1], 8, 0, 7); g.stroke(); g.fillStyle = col('soleil'); g.beginPath(); g.arc(m[0], m[1], 2.5, 0, 7); g.fill(); if (z > 0.95 || x.v.length > 6) { g.lineWidth = 3.5; g.lineJoin = 'round'; g.strokeStyle = 'rgb(2 3 6 / .7)'; g.strokeText(x.name, m[0], m[1] + 25); g.fillStyle = '#e9eef5'; g.globalAlpha = 0.86; g.fillText(x.name, m[0], m[1] + 25); g.globalAlpha = 1; } }
    }
    for (const p of pins ?? []) { const q = put(p.ra, p.dec); if (q[2] < 0) continue; g.strokeStyle = p.hot > 0.85 ? col('soleil') : p.hot > 0.6 ? '#ff9a6b' : '#8fc7d6'; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], 13, 0, 7); g.stroke(); g.font = '700 17px Jost, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e9eef5'; g.fillText(p.text, q[0], q[1] - 20); }
  };
  const ask = () => { cancelAnimationFrame(frame.current); frame.current = requestAnimationFrame(draw); };
  useEffect(() => { draw(); });
  useEffect(() => {
    const o = new ResizeObserver(ask);
    if (cv.current) o.observe(cv.current);
    void document.fonts?.ready.then(ask);
    void chargeDome().then(ask);
    const c = cv.current;
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); at.current.z = Math.min(3, Math.max(0.7, at.current.z * (e.deltaY > 0 ? 0.92 : 1.08))); ask(); };
    c?.addEventListener('wheel', wheel, { passive: false });
    return () => { o.disconnect(); cancelAnimationFrame(frame.current); c?.removeEventListener('wheel', wheel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const zoom = (f: number) => { at.current.z = Math.min(3, Math.max(0.7, at.current.z * f)); sfx.tick(); ask(); };
  const turn = (dx: number, dy: number) => { const f = 0.16 / at.current.z; at.current.ra = (at.current.ra + (dx * f) / Math.max(0.35, Math.cos((at.current.dec * Math.PI) / 180)) + 360) % 360; at.current.dec = Math.min(88, Math.max(-88, at.current.dec + dy * f)); ask(); };
  return (
    <div className={`relative w-full overflow-hidden rounded ${height}`}>
      <canvas
        ref={cv} className="h-full w-full cursor-grab touch-none active:cursor-grabbing" tabIndex={0} role="application" aria-label={L('Voûte céleste. Les flèches la font tourner.', 'The night sky. Use the arrow keys to turn it.')} data-testid="dome"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY, moved: 0 }; (e.target as Element).setPointerCapture?.(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; const [dx, dy] = [e.clientX - d.x, e.clientY - d.y]; d.moved += Math.hypot(dx, dy); d.x = e.clientX; d.y = e.clientY; turn(dx, dy); }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d || d.moved > 7) return ask();
          const r = cv.current!.getBoundingClientRect();
          const [x, y] = [e.clientX - r.left, e.clientY - r.top];
          if (onTap) {
            // Projection inverse : du pixel vers le ciel.
            const k = Math.max(r.width, r.height * 1.3) * 0.62 * at.current.z * 0.5;
            const [X, Y] = [-(x - r.width / 2) / k, -(y - r.height / 2) / k];
            const p = Math.hypot(X, Y) || 1e-9;
            const c = 2 * Math.atan(p / 2);
            const d0 = (at.current.dec * Math.PI) / 180;
            const dec = Math.asin(Math.cos(c) * Math.sin(d0) + (Y * Math.sin(c) * Math.cos(d0)) / p);
            const ra = at.current.ra + (Math.atan2(X * Math.sin(c), p * Math.cos(d0) * Math.cos(c) - Y * Math.sin(d0) * Math.sin(c)) * 180) / Math.PI;
            return onTap((ra + 360) % 360, (dec * 180) / Math.PI);
          }
          const s = spots.current.map((q) => ({ ...q, d: Math.hypot(q.x - x, q.y - y) })).sort((a, b) => a.d - b.d)[0];
          if (s && s.d < 44) onPick?.(s.id);
        }}
        onKeyDown={(e) => { const m = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (m) (e.preventDefault(), turn(m[0], m[1])); }}
      />
      <div className="absolute bottom-3 right-3 flex flex-col gap-2">{[[1.25, '+', L('Agrandir', 'Zoom in')], [0.8, '−', L('Réduire', 'Zoom out')]].map(([f, t, a]) => <button key={a as string} className="h-11 w-11 rounded-full border border-papier/30 bg-black/70 text-2xl font-bold leading-none text-papier hover:bg-soleil hover:text-nuit" onClick={() => zoom(f as number)} aria-label={a as string}>{t}</button>)}</div>
    </div>
  );
}

/** Dessin d'une constellation, étoile par étoile. */
function Trace({ con, blind, onDone }: { con: Con; blind: boolean; onDone: (errors: number) => void }) {
  const f = useMemo(() => figure(con, 600, 74), [con]);
  // Le modèle se range dans le coin le plus vide du dessin.
  const corner = useMemo(() => ([[600, 0, 'right-3 top-3'], [0, 0, 'left-3 top-3'], [600, 600, 'bottom-12 right-3'], [0, 600, 'bottom-12 left-3']] as const).map(([x, y, c]) => ({ c, d: Math.min(...f.stars.map((p) => Math.hypot(p[0] - x, p[1] - y))) })).sort((a, b) => b.d - a.d)[0].c, [f]);
  const [done, setDone] = useState<Set<number>>(() => new Set());
  const [cur, setCur] = useState<number | null>(null);
  const [end, setEnd] = useState<[number, number] | null>(null);
  const [bad, setBad] = useState<[number, number] | null>(null);
  const errors = useRef(0);
  const pull = useRef(false);
  const svg = useRef<SVGSVGElement>(null);
  const over = done.size === con.e.length;
  const xy = (e: React.PointerEvent): [number, number] => { const r = svg.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 600]; };
  const near = ([x, y]: [number, number], max = 30) => { let b = -1; let d = max; f.stars.forEach((p, i) => { const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) (d = q, b = i); }); return b; };
  const edge = (a: number, b: number) => con.e.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const link = (a: number, b: number) => {
    const i = edge(a, b);
    if (i < 0) return false;
    if (!done.has(i)) {
      const n = new Set(done).add(i);
      setDone(n);
      sfx.star(n.size - 1);
      if (n.size === con.e.length) { window.setTimeout(() => sfx.legend(), 260); window.setTimeout(() => onDone(errors.current), 1500); }
    }
    setCur(b);
    return true;
  };
  const down = (e: React.PointerEvent) => {
    if (over) return;
    svg.current?.setPointerCapture?.(e.pointerId);
    const p = xy(e);
    const s = near(p, 36);
    setEnd(p);
    if (s < 0 || s === cur) { setCur(s === cur ? null : null); pull.current = false; if (s >= 0) { setCur(s); pull.current = true; } return; }
    pull.current = true;
    if (cur !== null && link(cur, s)) return;
    sfx.tick();
    setCur(s);
  };
  const move = (e: React.PointerEvent) => {
    if (!pull.current || cur === null || over) return;
    const p = xy(e);
    setEnd(p);
    const s = near(p, 20);
    if (s >= 0 && s !== cur && edge(cur, s) >= 0 && !done.has(edge(cur, s))) link(cur, s);
  };
  const up = (e: React.PointerEvent) => {
    if (!pull.current) return;
    pull.current = false;
    const p = xy(e);
    const s = near(p, 26);
    setEnd(null);
    if (cur !== null && s >= 0 && s !== cur && !link(cur, s)) { errors.current++; sfx.wrong(); setBad([cur, s]); window.setTimeout(() => setBad(null), 500); }
  };
  return (
    <div className="relative mx-auto max-w-[600px]">
      <svg ref={svg} viewBox="0 0 600 600" className="block w-full touch-none select-none rounded bg-nuit" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { pull.current = false; setEnd(null); }} data-testid="trace" data-answer={import.meta.env.DEV ? JSON.stringify(con.e.filter((_, i) => !done.has(i)).map(([a, b]) => [f.stars[a], f.stars[b]])) : undefined} aria-label={con.name}>
        <defs><radialGradient id="trace-ciel" cx=".5" cy=".45" r=".75"><stop offset="0" stopColor="#101a2c" /><stop offset="1" stopColor="#020306" /></radialGradient><radialGradient id="trace-astre"><stop offset="0" stopColor="#fff" /><stop offset=".16" stopColor="#dfeaff" stopOpacity=".9" /><stop offset=".32" stopColor="#a9c8ff" stopOpacity=".28" /><stop offset="1" stopColor="#a9c8ff" stopOpacity="0" /></radialGradient></defs><path d="M0 0h600v600H0z" fill="url(#trace-ciel)" />
        {f.back.map((s, i) => <circle key={i} cx={s.p[0]} cy={s.p[1]} r={Math.max(0.7, 2.6 - s.m * 0.4)} fill="#dbe6fb" opacity=".42" />)}
        {con.e.map(([a, b], i) => done.has(i) && <motion.path key={i} d={`M${f.stars[a].join(' ')}L${f.stars[b].join(' ')}`} stroke="rgb(var(--soleil))" strokeWidth={over ? 6 : 4} strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} />)}
        {bad && <path d={`M${f.stars[bad[0]].join(' ')}L${f.stars[bad[1]].join(' ')}`} stroke="#ff6b4a" strokeWidth="4" strokeDasharray="8 8" />}
        {cur !== null && end && pull.current && !over && <path d={`M${f.stars[cur].join(' ')}L${end.join(' ')}`} stroke="#e9eef5" strokeWidth="3" strokeDasharray="3 8" strokeLinecap="round" />}
        {f.stars.map((p, i) => <g key={i}>{cur === i && !over && <circle cx={p[0]} cy={p[1]} r="19" fill="none" stroke="rgb(var(--soleil))" strokeWidth="3" />}<circle cx={p[0]} cy={p[1]} r={Math.max(15, 34 - con.v[i][2] * 4)} fill="url(#trace-astre)" /><circle cx={p[0]} cy={p[1]} r={Math.max(3.4, 7.5 - con.v[i][2])} fill={over ? 'rgb(var(--soleil))' : '#fff'} />{over && con.v[i][3] && <text x={p[0]} y={p[1] - 17} textAnchor="middle" fontSize="19" fontWeight="600" fill="#e9eef5" stroke="rgb(var(--nuit))" strokeWidth="5" paintOrder="stroke">{con.v[i][3]}</text>}</g>)}
      </svg>
      {!blind && !over && <div className={`pointer-events-none absolute w-[25%] ${corner} rounded-2xl border border-papier/60 bg-nuit-2`}><Figure id={con.id} className="w-full" /></div>}
      <p className="mt-2 text-center text-lg font-bold tabular-nums">{done.size} / {con.e.length}</p>
    </div>
  );
}
function Drawing({ con, onClose }: { con: Con; onClose: () => void }) {
  const have = lit()[con.id] ?? 0;
  const [mode, setMode] = useState<'menu' | 'model' | 'blind' | 'end'>(have ? 'menu' : 'model');
  const [gain, setGain] = useState({ points: 0, errors: 0 });
  const done = (errors: number) => {
    const blind = mode === 'blind';
    const l = { ...lit(), [con.id]: Math.max(have, blind ? 2 : 1) };
    const fresh = l[con.id] > have;
    write('con', l);
    const n = Object.keys(l).length;
    unlock('con1');
    if (ZODIAC.every((z) => l[z])) unlock('con13');
    if (n >= 44) unlock('con44');
    if (n >= 88) unlock('con88');
    if (!errors && con.e.length >= 15) unlock('conpure');
    const points = fresh ? (blind ? 25 : 12) + con.e.length + (errors ? 0 : 5) : 4;
    recordResult({ mode: 'constellations', daily: false, won: true, points, mark: n });
    setGain({ points, errors });
    setMode('end');
  };
  if (mode === 'model' || mode === 'blind') return <><p className="mb-3 text-center text-xl">{mode === 'blind' ? L('De mémoire, cette fois. Relie les étoiles.', 'From memory this time. Link the stars.') : L('Recopie le modèle : glisse d’une étoile à l’autre.', 'Copy the model: drag from star to star.')}</p><Trace con={con} blind={mode === 'blind'} onDone={done} /></>;
  return (
    <div className="text-center">
      <motion.div initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 13 }} className="mx-auto w-64 overflow-hidden rounded-full border-8 border-soleil bg-nuit"><Figure id={con.id} className="w-full" /></motion.div>
      <h3 className="mt-3 text-5xl">{con.name}</h3>
      {mode === 'end' && <p className="text-xl text-encre-2">+{gain.points} {L('éclats', 'sparks')}{!gain.errors && `, ${L('sans une erreur', 'without a mistake')}`}</p>}
      <p className="mx-auto mt-3 max-w-xl text-2xl leading-snug">{con.legend}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {(lit()[con.id] ?? 0) < 2 ? <button className="ap-btn" onClick={() => setMode('blind')} data-testid="blind"><Star className="h-5 w-5" /> {L('La redessiner de mémoire', 'Redraw it from memory')}</button> : <button className="ap-btn" onClick={() => setMode('blind')}>{L('La redessiner', 'Draw it again')}</button>}
        <button className="ap-btn2" onClick={onClose} data-testid="back">{L('Retour au ciel', 'Back to the sky')}</button>
      </div>
    </div>
  );
}
export function Constellations({ meta }: { meta: Mode }) {
  useStore();
  const [cur, setCur] = useState<string | null>(null);
  const l = lit();
  const n = Object.keys(l).length;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4 text-papier">
        <div><h1 className="text-5xl sm:text-7xl">{meta.name}</h1><p className="mt-2 max-w-xl text-xl">{L('Fais glisser le ciel et clique sur un repère orange pour dessiner sa constellation.', 'Drag the sky and click an orange marker to draw its constellation.')}</p></div>
        <div className="w-56"><p className="mb-1 text-right text-xl font-bold tabular-nums">{n} / 88</p><Bar k={n / 88} color="rgb(var(--soleil))" /></div>
      </div>
      <Dome onPick={(id) => (sfx.click(), setCur(id))} />
      {GROUPS.map((g) => (
        <div key={g.name} className="mt-8">
          <h2 className="mb-3 flex items-baseline justify-between text-3xl text-papier">{g.name} <span className="text-xl tabular-nums">{g.list.filter((c) => l[c.id]).length} / {g.list.length}</span></h2>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
            {g.list.map((c) => { const v = l[c.id] ?? 0; return <li key={c.id}><button onClick={() => (sfx.click(), setCur(c.id))} className={`group block w-full overflow-hidden rounded text-center ${v ? 'bg-nuit text-papier' : 'bg-nuit/45 text-papier/90 hover:bg-nuit/70'}`} data-testid="con" data-id={c.id}><Figure id={c.id} lines={v > 0} className="w-full" line={v > 1 ? 'rgb(var(--soleil))' : '#e9eef5'} /><span className={`block px-1.5 pb-2 text-base font-semibold leading-tight ${v > 1 ? 'text-soleil' : ''}`}>{c.name}</span></button></li>; })}
          </ul>
        </div>
      ))}
      <Modal open={!!cur} onClose={() => setCur(null)} title={cur ? CON[cur].name : ''} wide>{cur && <Drawing key={cur} con={CON[cur]} onClose={() => setCur(null)} />}</Modal>
    </section>
  );
}
