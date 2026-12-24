import { RARES, rarity } from '../lib/album';
import type { Astre } from '../lib/astres';
import { DISC, RENDER } from '../lib/photos';
import { Astro } from './Astro';

/** Une vignette : l'astre sur la couleur de sa rareté. La version dorée est cerclée et brille. */
export function Vignette({ a, gold, missing, className = '' }: { a: Astre; gold?: boolean; missing?: boolean; className?: string }) {
  const k = rarity(a.id);
  const r = RARES[k];
  return (
    <span className={`relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded border text-center leading-tight ${missing ? 'border-dashed border-papier/25 text-papier/60' : gold ? 'ap-gold border-[#ffb454] bg-[#ffb454] text-[#0a0e15]' : 'border-encre-3 bg-tole text-encre'} ${className}`} style={missing || gold ? undefined : { borderTop: `3px solid ${r.color}` }}>
      {missing ? <span className="flex flex-1 items-center justify-center text-4xl font-bold opacity-40">?</span> : <span className="relative flex flex-1 items-center justify-center overflow-hidden bg-black"><Astro id={a.id} art={a.art} square={!DISC[a.id] && !RENDER.has(a.id)} className={!DISC[a.id] && !RENDER.has(a.id) ? 'absolute left-1/2 top-1/2 h-[135%] -translate-x-1/2 -translate-y-1/2' : 'w-[88%]'} /></span>}
      <span className="flex min-h-[2.6em] items-center justify-center px-1 text-[clamp(.72rem,1.05em,1rem)] font-semibold [overflow-wrap:anywhere]">{a.name}</span>
      <span className="pb-1.5 text-xs" style={{ color: missing || gold ? undefined : r.color }}>{r.name}</span>
    </span>
  );
}
