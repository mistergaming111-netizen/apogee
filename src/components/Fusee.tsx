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
/** Flamme de moteur, teintée par le carburant choisi. */
function Fire({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const c = worn('flame').colors;
  return <g className="ap-fire" style={{ transformOrigin: `${x}px ${y}px` }}>{c.slice().reverse().map((f, i) => { const k = 1 - i / c.length; return <path key={f} d={`M${x - w * k} ${y}Q${x - w * k * 1.15} ${y + h * k * 0.5} ${x} ${y + h * k}Q${x + w * k * 1.15} ${y + h * k * 0.5} ${x + w * k} ${y}Z`} fill={f} />; })}<path d={`M${x - w * 0.24} ${y}q${w * 0.24} ${h * 0.5} ${w * 0.48} 0z`} fill="#fff" /></g>;
}
/**
 * La fusée du joueur : chaque pièce grandit avec son niveau.
 * `stage` : 0 entière, 1 sans propulseurs, 2 étage supérieur seul, 3 capsule seule.
 */
export function Rocket({ className = '', fire, stage = 0, onPort, levels, ground }: { /** Cadre serré : la fusée est posée au sol, sans la place des flammes. */ ground?: boolean; className?: string; fire?: boolean; stage?: 0 | 1 | 2 | 3; onPort?: () => void; levels?: number[] }) {
  const u = useId().replace(/:/g, '');
  const [cap, tank, eng, boost, fin] = levels ?? lv();
  const paint = worn('paint');
  const [a, b] = paint.colors;
  const patch = worn('patch');
  const x = 100;
  const w = 25 + tank * 0.9 + cap * 0.3;
  const h1 = 70 + tank * 5;
  const h2 = 54 + cap * 3;
  const nose = 46 + cap * 3;
  const y0 = 34 + (8 - cap) * 6 + (8 - tank) * 5 + (cap >= 4 ? 0 : 6);
  const yBody = y0 + nose;
  const yMid = yBody + h2;
  const yEnd = yMid + h1;
  const bw = 9 + boost * 0.7;
  const bh = 46 + boost * 9;
  const bx = w + bw + 2;
  const fw = 16 + fin * 3;
  const fh = 30 + fin * 4;
  const chequer = paint.id === 'paint:damier';
  const bottom = stage >= 3 ? yBody + h2 * 0.5 : stage === 2 ? yMid : yEnd;
  return (
    <svg viewBox={ground ? '0 12 200 306' : '0 0 200 400'} preserveAspectRatio={ground ? 'xMidYMax meet' : undefined} className={className} aria-hidden>
      <defs>
        <clipPath id={`${u}b`}><path d={`M${x - w} ${yBody}h${w * 2}V${yEnd}H${x - w}z`} /></clipPath>
        <pattern id={`${u}q`} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0 0h8v8H0zM8 8h8v8H8z" fill={b} /></pattern>
      </defs>
      {fire && stage < 3 && <><Fire x={x} y={bottom + 12} w={w * 0.7 + eng} h={60 + eng * 7} />{stage === 0 && boost > 0 && [-1, 1].map((s) => <Fire key={s} x={x + s * bx} y={yEnd + 8} w={bw * 0.8} h={44 + boost * 6} />)}</>}
      {stage < 2 && (
        <>
          {/* Tuyère */}
          <path d={`M${x - w * 0.5} ${yEnd - 2}h${w}l${5 + eng * 1.4} ${13 + eng}h${-(w + 10 + eng * 2.8)}z`} fill="#4a3a55" />
          {eng >= 3 && [-1, 1].map((s) => <path key={s} d={`M${x + s * w * 0.62 - 6} ${yEnd - 2}h12l4 ${10 + eng * 0.6}h-20z`} fill="#362742" />)}
          {/* Ailerons */}
          {fin > 0 && [-1, 1].map((s) => <path key={s} d={fin >= 5 ? `M${x + s * w} ${yEnd - fh}Q${x + s * (w + fw * 0.5)} ${yEnd - fh * 0.7} ${x + s * (w + fw)} ${yEnd + 16}Q${x + s * (w + fw * 0.4)} ${yEnd - 2} ${x + s * w} ${yEnd}z` : `M${x + s * w} ${yEnd - fh}L${x + s * (w + fw)} ${yEnd - 4}V${yEnd + 8}L${x + s * w} ${yEnd}z`} fill={b} />)}
        </>
      )}
      {/* Propulseurs */}
      {stage === 0 && boost > 0 && [-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${x + s * bx - bw} ${yEnd - bh + bw}Q${x + s * bx} ${yEnd - bh - bw * 1.2} ${x + s * bx + bw} ${yEnd - bh + bw}V${yEnd}h${-bw * 2}z`} fill={a} />
          <path d={`M${x + s * bx - bw} ${yEnd - bh + bw}Q${x + s * bx} ${yEnd - bh - bw * 1.2} ${x + s * bx + bw} ${yEnd - bh + bw}z`} fill={b} />
          <path d={`M${x + s * bx - bw} ${yEnd - 16}h${bw * 2}v7h${-bw * 2}z`} fill={b} />
          <path d={`M${x + s * bx + bw * 0.2} ${yEnd - bh + bw}h${bw * 0.8}V${yEnd}h${-bw * 0.8}z`} fill="#1d0f2b" opacity=".2" />
          <path d={`M${x + s * bx - bw * 0.6} ${yEnd}h${bw * 1.2}l3 9h${-bw * 1.2 - 6}z`} fill="#4a3a55" />
        </g>
      ))}
      {/* Corps */}
      <g clipPath={`url(#${u}b)`}>
        {stage < 2 && <><path d={`M${x - w} ${yMid}h${w * 2}V${yEnd}H${x - w}z`} fill={a} /><path d={`M${x - w} ${yMid + 6}h${w * 2}v${h1 * 0.24}H${x - w}z`} fill={chequer ? `url(#${u}q)` : b} /><path d={`M${x - w} ${yEnd - 14}h${w * 2}v7H${x - w}z`} fill={b} />{tank >= 4 && <path d={`M${x - w * 0.55} ${yMid + h1 * 0.4}h5v${h1 * 0.4}h-5z`} fill={b} />}</>}
        {stage < 3 && <path d={`M${x - w} ${yBody}h${w * 2}V${yMid}H${x - w}z`} fill={a} />}
        {stage === 3 && <path d={`M${x - w} ${yBody}h${w * 2}v${h2 * 0.5}H${x - w}z`} fill={a} />}
        {stage < 3 && <path d={`M${x - w} ${yMid - 7}h${w * 2}v7H${x - w}z`} fill="#4a3a55" />}
        <path d={`M${x + w * 0.35} ${yBody}h${w}V${bottom}h${-w}z`} fill="#1d0f2b" opacity=".2" />
      </g>
      {/* Coiffe */}
      <path d={`M${x - w} ${yBody}Q${x - w * 0.95} ${y0 + nose * 0.35} ${x} ${y0}Q${x + w * 0.95} ${y0 + nose * 0.35} ${x + w} ${yBody}z`} fill={b} />
      <path d={`M${x + w * 0.35} ${yBody}Q${x + w * 0.4} ${y0 + nose * 0.4} ${x} ${y0}Q${x + w * 0.95} ${y0 + nose * 0.35} ${x + w} ${yBody}z`} fill="#1d0f2b" opacity=".2" />
      {cap >= 4 && <path d={`M${x} ${y0 + 2}v-${10 + cap}`} stroke={b} strokeWidth="3" strokeLinecap="round" />}
      {cap >= 6 && <circle cx={x} cy={y0 - 9 - cap} r="4" fill="#ffd45e" />}
      <g onClick={onPort} className={onPort ? 'cursor-pointer' : ''} data-testid={onPort ? 'port' : undefined}><circle cx={x} cy={yBody + 19} r="13" fill="#4a3a55" /><circle cx={x} cy={yBody + 19} r="9.500" fill="#8fd6e0" /><path d={`M${x - 7} ${yBody + 16}a8 8 0 0 1 7-6`} stroke="#fff" strokeWidth="2.500" strokeLinecap="round" fill="none" /></g>
      {stage < 2 && <svg x={x - 13} y={yMid + h1 * 0.24 + 14} width="26" height="26" viewBox="0 0 26 26"><Patch id={patch.id} colors={patch.colors} className="" /></svg>}
    </svg>
  );
}
