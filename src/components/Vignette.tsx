import { RARES, rarity } from '../lib/album';
import type { Astre } from '../lib/astres';
import { Astro } from './Astro';

/** Une vignette : l'astre sur la couleur de sa rareté. La version dorée est cerclée et brille. */
export function Vignette({ a, gold, missing, className = '' }: { a: Astre; gold?: boolean; missing?: boolean; className?: string }) {
  const k = rarity(a.id);
  const r = RARES[k];
  return (
    <span className={`relative flex aspect-[5/7] w-full flex-col overflow-hidden rounded-[8px_20px_8px_8px] border-[3px] text-center leading-tight ${missing ? 'border-dashed border-papier/35 text-papier/80' : gold ? 'ap-gold border-[#f5b731] bg-[#f5b731] text-[#2b1237]' : 'border-papier bg-papier text-encre'} ${className}`}>
      {missing ? <span className="flex flex-1 items-center justify-center p-[12%]"><Astro id={a.id} art={a.art} dark className="w-full opacity-35" /></span> : (
        <span className="relative flex flex-1 items-center justify-center overflow-hidden" style={{ background: gold ? '#2b1237' : r.color }}>
          {k >= 2 && <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>{Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * 6.283; return <path key={i} d={`M50 50L${50 + 90 * Math.cos(t)} ${50 + 90 * Math.sin(t)}L${50 + 90 * Math.cos(t + 0.26)} ${50 + 90 * Math.sin(t + 0.26)}z`} fill="#fff" opacity=".2" />; })}</svg>}
          <Astro id={a.id} art={a.art} className="relative w-[84%]" />
        </span>
      )}
      <span className={`flex min-h-[2.6em] items-center justify-center px-1 text-[clamp(.72rem,1.05em,1rem)] font-bold [overflow-wrap:anywhere]`}>{a.name}</span>
      <span className="flex justify-center gap-0.5 pb-1.5" title={r.name} aria-label={r.name}>{Array.from({ length: k + 1 }, (_, i) => <svg key={i} viewBox="0 0 20 20" className="h-3 w-3" aria-hidden><path d="M10 0q.8 9.200 10 10-9.200.8-10 10-.8-9.200-10-10 9.200-.8 10-10z" fill={missing ? 'currentColor' : gold ? '#2b1237' : k === 0 ? '#7d9a95' : r.color} /></svg>)}</span>
    </span>
  );
}
