import type { CrewId } from '../lib/equipage';
import { PHOTO, photoUrl } from '../lib/photos';
import { L } from '../lib/i18n';

/** Portraits des équipages : de vraies photos. Faute d'image libre, le nom tient lieu de portrait. */
const AT: Record<string, string> = { laika: '46% 30%', ham: '50% 22%', belka: '50% 25%', mouches: '55% 45%', tortues: '50% 40%', oppy: '55% 45%', tardigrade: '50% 50%', gagarine: '50% 12%', armstrong: '50% 14%', aldrin: '50% 14%', collins: '50% 14%', leonov: '50% 14%', jemison: '50% 14%', ride: '50% 14%', hadfield: '50% 14%', johnson: '50% 14%', pesquet: '50% 14%', chretien: '50% 14%', whitson: '50% 14%', yang: '50% 12%', tito: '55% 20%' };
export const Visage = ({ id, className = '', dark, round = true }: { id: string; className?: string; dark?: boolean; round?: boolean }) => (
  <span className={`relative block overflow-hidden bg-tole-2 ${round ? 'rounded-full' : 'rounded'} ${className}`}>
    {PHOTO[id] ? <img src={photoUrl(id, 330)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: AT[id] ?? '50% 18%', filter: dark ? 'grayscale(1) brightness(.3)' : undefined }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      : <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden style={{ opacity: dark ? 0.35 : 1 }}><Icone id={id} /></svg>}
  </span>
);
/** Félicette, Arabella et CIMON n'ont pas de photo libre de droits : une silhouette sobre les remplace. */
function Icone({ id }: { id: string }) {
  const c = { fill: 'none', stroke: 'rgb(var(--encre-2))', strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (id === 'felicette') return <path {...c} d="M30 46 28 24l14 10q8-3 16 0l14-10-2 22q6 14-4 24t-16 10-16-10-4-24zM42 52h.1M58 52h.1M47 62l3 3 3-3M20 58l12 2M68 60l12-2" />;
  if (id === 'arabella') return <path {...c} d="M50 38a9 9 0 1 0 0 .1M50 47a13 13 0 1 0 0 26 13 13 0 0 0 0-26zM40 50 24 40v-14M60 50l16-10v-14M38 58l-20-2M62 58l20-2M38 66 24 78v10M62 66l14 12v10" />;
  return <path {...c} d="M50 20a30 30 0 1 0 .1 0M34 36h32v24H34zM42 44v5M58 44v5M43 54q7 4 14 0" />;
}
export const Portrait = ({ id, className = '', dark }: { id: CrewId; className?: string; dark?: boolean }) => <Visage id={id} className={className} dark={dark} />;
export const inconnu = L('Inconnu', 'Unknown');
