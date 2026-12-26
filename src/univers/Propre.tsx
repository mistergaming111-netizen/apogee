import { Car } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { L } from '../lib/i18n';
import { NomEngin } from './HudEngin';

/** Le marqueur que `balise.ts` déplace : le nom de l'engin, sa distance, et une flèche. */
export const Marqueur = ({ de, id }: { de: React.Ref<HTMLDivElement>; id: string }) => <div ref={de} className="ap-balise pointer-events-none invisible absolute left-0 top-0 z-[5] flex flex-col items-center whitespace-nowrap text-sm font-medium" aria-hidden data-testid="balise"><span className="flex items-center gap-1.5 rounded bg-black/55 px-2 py-1 text-papier"><Car className="h-4 w-4 text-soleil" /><span className="sr-only"><NomEngin id={id} /></span><b className="tabular-nums" /></span><i /></div>;
/** L'écran est vide pour filmer. Un rappel s'efface tout seul, et un simple toucher ramène l'interface sur téléphone. */
export function Propre({ tactile, onFin }: { tactile: boolean; onFin: () => void }) {
  const fin = useRef(onFin); fin.current = onFin;
  useEffect(() => {
    if (!tactile) return; let d: [number, number, number] | null = null; const bas = (e: PointerEvent) => { d = [e.clientX, e.clientY, e.timeStamp]; }; const haut = (e: PointerEvent) => { if (d && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 10 && e.timeStamp - d[2] < 350) fin.current(); d = null; };
    window.addEventListener('pointerdown', bas); window.addEventListener('pointerup', haut); return () => { window.removeEventListener('pointerdown', bas); window.removeEventListener('pointerup', haut); };
  }, [tactile]);
  return <p data-garde className="ap-rappel pointer-events-none absolute inset-x-0 bottom-8 z-10 text-center text-base text-papier [text-shadow:0_1px_4px_#000]" role="status" data-testid="propre">{tactile ? L('Touche l’écran pour retrouver l’interface', 'Tap the screen to bring the interface back') : L('H ou Échap pour retrouver l’interface', 'H or Escape to bring the interface back')}</p>;
}
