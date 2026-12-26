import { useId, type ReactNode } from 'react';
import { lv } from '../lib/fusee';
import { worn } from '../lib/look';

/** Écusson de mission, dessiné dans un cercle de rayon 24. */
export function Patch({ id, colors, className }: { id: string; colors: string[]; className?: string }) {
  const [a, b] = colors;
  const art: Record<string, ReactNode> = {
    atome: <g fill="none" stroke={b} strokeWidth="2.500">{[0, 60, 120].map((r) => <ellipse key={r} rx="18" ry="7" transform={`rotate(${r})`} />)}<circle r="4" fill={b} stroke="none" /></g>,
    chat: <path d="M-14 12q-3-14 0-26l9 7q5-2 10 0l9-7q3 12 0 26-14 9-28 0zM-7-1v4M7-1v4M-2 6h4l-2 3z" fill={b} stroke={a} strokeWidth="2" strokeLinejoin="round" />,
    chien: <path d="M-10 14-8 0l-8-2q-3-14 6-14h20q9 0 6 14l-8 2 2 14zM-5-4v3M5-4v3M-3 6h6l-3 4z" fill={b} stroke={a} strokeWidth="2" strokeLinejoin="round" />,
    lune: <><path d="M4-17a18 18 0 1 0 12 24A15 15 0 0 1 4-17z" fill={b} /><path d="m11-9 1.600 3.500L16-4l-3.400 1.500L11 1 9.400-2.500 6-4l3.400-1.500z" fill={b} /></>,
    saturne: <g transform="rotate(-20)"><path d="M-21 0a21 6 0 0 1 42 0" fill="none" stroke={b} strokeWidth="3" /><circle r="11" fill={b} /><path d="M-21 0a21 6 0 0 0 42 0" fill="none" stroke={b} strokeWidth="3" /></g>,
    tardigrade: <g fill={b}><path d="M-16 0q0-11 14-11t18 9q0 10-10 11h-14Q-16 9-16 0z" />{[-11, -4, 3, 10].map((x) => <path key={x} d={`M${x - 2} 6h5v8h-5z`} />)}<circle cx="11" cy="-3" r="1.600" fill={a} /><path d="M-6-10v18M1-11V9" stroke={a} strokeWidth="1.500" /></g>,
    comete: <><path d="M-8 8Q4-10 18-16 10 0-2 14z" fill={b} opacity=".6" /><circle cx="-6" cy="9" r="8" fill={b} /></>,
    gouffre: <><circle r="16" fill={b} /><circle r="11" fill={a} /><path d="M-21 0Q0-8 21 0 0 8-21 0z" fill={b} /></>,
  };
  return <svg viewBox="-26 -26 52 52" className={className} aria-hidden><circle r="25" fill={b} /><circle r="22.500" fill={a} />{art[id.split(':')[1]]}</svg>;
}
/** Flamme de moteur : cœur blanc, puis la couleur du carburant choisi, qui se dilue dans le vide. */
function Fire({ x, y, w, h, u }: { x: number; y: number; w: number; h: number; u: string }) {
  return (
    <g className="ap-fire" style={{ transformOrigin: `${x}px ${y}px` }}>
      <path d={`M${x - w * 0.8} ${y}Q${x - w * 1.5} ${y + h * 0.55} ${x} ${y + h * 1.25}Q${x + w * 1.5} ${y + h * 0.55} ${x + w * 0.8} ${y}z`} fill={`url(#${u}f)`} filter={`url(#${u}g)`} />
      <path d={`M${x - w * 0.5} ${y}Q${x - w * 0.62} ${y + h * 0.36} ${x} ${y + h * 0.8}Q${x + w * 0.62} ${y + h * 0.36} ${x + w * 0.5} ${y}z`} fill={`url(#${u}h)`} filter={`url(#${u}k)`} />
    </g>
  );
}
/**
 * Le lanceur du joueur, aux proportions d'un vrai : il grandit avec le niveau de chaque pièce.
 * `stage` : 0 entier, 1 sans propulseurs, 2 étage supérieur seul, 3 capsule seule.
 */
export function Rocket({ className = '', fire, stage = 0, levels, ground }: { /** Cadre serré : posé au sol, sans la place des flammes. */ ground?: boolean; className?: string; fire?: boolean; stage?: 0 | 1 | 2 | 3; levels?: number[] }) {
  const u = useId().replace(/:/g, '');
  const [cap, tank, eng, boost, fin] = (levels ?? lv()).map((n) => Math.min(8, n));
  const paint = worn('paint');
  const [a, b] = paint.colors;
  const flame = worn('flame').colors;
  const patch = worn('patch');
  const x = 100;
  const w = 15 + tank * 0.5;
  const wf = w + 2 + cap * 0.5;
  const h1 = 104 + tank * 7;
  const h2 = 32 + cap * 2;
  const nose = 46 + cap * 3;
  const y0 = 24 + (8 - cap) * 5 + (8 - tank) * 7;
  const yBody = y0 + nose;
  const yMid = yBody + h2;
  const yEnd = yMid + h1;
  const bw = 7 + boost * 0.5;
  const bh = 60 + boost * 10;
  const bx = w + bw + 1.5;
  const chequer = paint.id === 'paint:damier';
  const bottom = stage >= 3 ? yBody : stage === 2 ? yMid : yEnd;
  const bell = (cx: number, y: number, r: number) => <path d={`M${cx - r * 0.45} ${y}h${r * 0.9}Q${cx + r * 0.6} ${y + r} ${cx + r} ${y + r * 1.7}h${-r * 2}Q${cx - r * 0.6} ${y + r} ${cx - r * 0.45} ${y}z`} fill={`url(#${u}m)`} />;
  /** Cylindre éclairé de la gauche. */
  const tube = (l: number, y: number, W: number, h: number, c: string) => <><path d={`M${l} ${y}h${W}v${h}h${-W}z`} fill={c} /><path d={`M${l} ${y}h${W}v${h}h${-W}z`} fill={`url(#${u}s)`} /></>;
  const cone = (cx: number, r: number, y1: number, h: number, c: string) => { const d = `M${cx - r} ${y1 + h}Q${cx - r} ${y1 + h * 0.36} ${cx} ${y1}Q${cx + r} ${y1 + h * 0.36} ${cx + r} ${y1 + h}z`; return <><path d={d} fill={c} /><path d={d} fill={`url(#${u}s)`} /></>; };
  return (
    <svg viewBox={ground ? '0 12 200 306' : '0 0 200 400'} preserveAspectRatio={ground ? 'xMidYMax meet' : undefined} className={className} aria-hidden>
      <defs>
        <linearGradient id={`${u}s`}><stop offset="0" stopOpacity=".5" /><stop offset=".16" stopOpacity=".08" /><stop offset=".3" stopColor="#fff" stopOpacity=".5" /><stop offset=".46" stopOpacity=".02" /><stop offset=".74" stopOpacity=".42" /><stop offset=".94" stopOpacity=".78" /><stop offset="1" stopOpacity=".6" /></linearGradient>
        <linearGradient id={`${u}m`}><stop offset="0" stopColor="#24201f" /><stop offset=".3" stopColor="#a39a92" /><stop offset=".55" stopColor="#4a4340" /><stop offset="1" stopColor="#141110" /></linearGradient>
        <linearGradient id={`${u}f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={flame[0]} stopOpacity=".95" /><stop offset=".4" stopColor={flame[1]} stopOpacity=".7" /><stop offset="1" stopColor={flame[2] ?? flame[1]} stopOpacity="0" /></linearGradient>
        <linearGradient id={`${u}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor={flame[0]} stopOpacity=".9" /><stop offset="1" stopColor={flame[0]} stopOpacity="0" /></linearGradient>
        <filter id={`${u}g`} x="-60%" y="-10%" width="220%" height="130%"><feGaussianBlur stdDeviation="4" /></filter>
        <filter id={`${u}k`} x="-40%" y="-10%" width="180%" height="130%"><feGaussianBlur stdDeviation="1.500" /></filter>
        <pattern id={`${u}q`} width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0h5v5H0zM5 5h5v5H5z" fill={b} /></pattern>
      </defs>
      {fire && stage < 3 && <><Fire u={u} x={x} y={bottom + 10} w={w * 0.75 + eng * 0.6} h={66 + eng * 6} />{stage === 0 && boost > 0 && [-1, 1].map((s) => <Fire key={s} u={u} x={x + s * bx} y={yEnd + 9} w={bw} h={56 + boost * 5} />)}</>}
      {stage < 2 && <>{(eng >= 3 ? [-0.58, 0, 0.58] : [0]).map((k) => <g key={k}>{bell(x + k * w, yEnd - 2, (eng >= 3 ? 4.6 : 7) + eng * 0.25)}</g>)}</>}
      {stage === 2 && bell(x, yMid - 1, 8 + eng * 0.4)}
      {stage === 0 && boost > 0 && [-1, 1].map((s) => (
        <g key={s}>{bell(x + s * bx, yEnd - 2, bw * 0.8)}{tube(x + s * bx - bw, yEnd - bh, bw * 2, bh, a)}{cone(x + s * bx, bw, yEnd - bh - bw * 2.4, bw * 2.4, b)}<path d={`M${x + s * bx - bw} ${yEnd - 15}h${bw * 2}v3h${-bw * 2}zM${x + s * bx - bw} ${yEnd - bh + 9}h${bw * 2}v2h${-bw * 2}z`} fill="#000" opacity=".35" /></g>
      ))}
      {stage < 2 && <>
        {tube(x - w, yMid, w * 2, h1, a)}
        <path d={`M${x - w} ${yMid + 13}h${w * 2}v${h1 * 0.2}h${-w * 2}z`} fill={chequer ? `url(#${u}q)` : b} opacity=".92" /><path d={`M${x - w} ${yMid + 13}h${w * 2}v${h1 * 0.2}h${-w * 2}z`} fill={`url(#${u}s)`} />
        <path d={`M${x - w} ${yMid}h${w * 2}v9h${-w * 2}zM${x - w} ${yEnd - 9}h${w * 2}v9h${-w * 2}z`} fill="#171310" opacity=".82" />
        <path d={`M${x - w} ${yMid + h1 * 0.56}h${w * 2}M${x - w} ${yMid + h1 * 0.76}h${w * 2}`} stroke="#000" strokeWidth=".8" opacity=".4" />
        {fin > 0 && [-1, 1].map((s) => <path key={s} d={`M${x + s * w} ${yMid + 11}h${s * (3 + fin * 0.5)}v${5 + fin * 0.5}h${-s * (3 + fin * 0.5)}z`} fill="#38312d" stroke="#80766d" strokeWidth=".6" />)}
      </>}
      {stage < 3 && <>{tube(x - w, yBody, w * 2, h2, a)}<path d={`M${x - w} ${yBody}h${w * 2}v3h${-w * 2}z`} fill="#171310" opacity=".7" /></>}
      {cone(x, wf, y0, nose, a)}
      <path d={`M${x - wf} ${yBody - 7}h${wf * 2}v4h${-wf * 2}z`} fill={b} /><path d={`M${x} ${y0 + 4}V${yBody - 7}`} stroke="#000" strokeWidth=".7" opacity=".4" />
      <path d={`M${x - wf} ${yBody}h${wf * 2}l${w - wf} 5h${-w * 2}z`} fill="#4a423c" />
      {stage < 2 && <svg x={x - 9} y={yMid + h1 * 0.33} width="18" height="18" viewBox="0 0 26 26"><Patch id={patch.id} colors={patch.colors} className="" /></svg>}
    </svg>
  );
}
