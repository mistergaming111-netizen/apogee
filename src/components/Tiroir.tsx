import { MoreHorizontal } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';

/** Les actions secondaires, rangées derrière un seul bouton. Se ferme au choix, au clic dehors et sur Échap. `haut` : s'ouvre vers le haut. `garde` : reste ouvert quand on clique dedans. */
export function Tiroir({ children, haut, droite, garde, nom = L('Plus', 'More'), id = 'tiroir', className = 'ap-puce' }: { children: ReactNode; haut?: boolean; droite?: boolean; garde?: boolean; nom?: string; id?: string; className?: string }) {
  const [on, setOn] = useState(false); const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!on) return;
    const dehors = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOn(false); };
    // Échap ferme d'abord le tiroir, pas l'écran qui est derrière.
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setOn(false); } };
    window.addEventListener('pointerdown', dehors, true); window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('pointerdown', dehors, true); window.removeEventListener('keydown', k, true); };
  }, [on]);
  return (
    <div ref={box} className="pointer-events-auto relative">
      <button className={className} aria-expanded={on} aria-haspopup="true" onClick={() => (sfx.click(), setOn(!on))} data-testid={id}><MoreHorizontal className="h-5 w-5" /> {nom}</button>
      {on && <div className={`ap-tiroir absolute z-30 ${haut ? 'bottom-full mb-2' : 'top-full mt-2'} ${droite ? 'right-0' : 'left-0'}`} onClick={() => { if (!garde) setOn(false); }} data-testid={`${id}-liste`}>{children}</div>}
    </div>
  );
}
