import { useMemo } from 'react';
import { useVoute, type Region } from '../lib/voute';

/** Le vrai ciel d'une région, en fond d'une scène SVG. `net` : points calculés par unité de la scène. */
export function Voute({ vers = 'cygne', x = 0, y = 0, w = 900, h = 560, champ = 76, force = 1, net = 1500 / w, opacity }: { vers?: Region; x?: number; y?: number; w?: number; h?: number; champ?: number; force?: number; net?: number; opacity?: number }) {
  const url = useVoute(vers, Math.round(w * net), Math.round(h * net), champ, force);
  return <><path d={`M${x} ${y}h${w}v${h}h${-w}z`} fill="#000" opacity={opacity} />{url && <image href={url} x={x} y={y} width={w} height={h} preserveAspectRatio="none" className={opacity === undefined ? 'ap-fade' : undefined} opacity={opacity} />}</>;
}
/** Une crête de montagne, cassée au hasard mais toujours pareille : chaque segment est coupé en deux, de plus en plus finement. */
export function crete(seed: number, w: number, bas: number, haut: number, rude: number) {
  let r = seed;
  const al = () => ((r = (r * 16807) % 2147483647) / 2147483647) - 0.5;
  let l = [bas + al() * haut, bas - haut * 0.4 + al() * haut, bas + al() * haut, bas - haut * 0.2 + al() * haut, bas + al() * haut];
  for (let a = haut * 0.55; l.length < 260; a *= rude) l = l.flatMap((v, i) => (i < l.length - 1 ? [v, (v + l[i + 1]) / 2 + al() * a] : [v]));
  return l.map((v, i) => `${i ? 'L' : 'M'}${((i / (l.length - 1)) * w).toFixed(1)} ${v.toFixed(1)}`).join('');
}
/** Un horizon de montagnes la nuit : trois plans, de plus en plus sombres, et la lueur naturelle du ciel derrière. */
export function Montagnes({ w = 900, h = 560 }: { w?: number; h?: number }) {
  const l = useMemo(() => [crete(5113, w, h - 118, 74, 0.56), crete(911, w, h - 78, 58, 0.54), crete(3307, w, h - 30, 40, 0.5)], [w, h]);
  return (
    <g>
      <defs><linearGradient id="lueur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4d7a6a" stopOpacity="0" /><stop offset=".62" stopColor="#5f8574" stopOpacity=".16" /><stop offset="1" stopColor="#c79a63" stopOpacity=".3" /></linearGradient>{[['#1c2836', '#101822'], ['#0d141d', '#070b11'], ['#040609', '#010203']].map(([a, b], i) => <linearGradient key={i} id={`mont${i}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>)}</defs>
      <path d={`M0 ${h - 330}h${w}v300h${-w}z`} fill="url(#lueur)" />
      {l.map((d, i) => <path key={i} d={`${d}V${h}H0z`} fill={`url(#mont${i})`} />)}
    </g>
  );
}
