import { Car } from 'lucide-react';
import { L } from '../lib/i18n';
import { NomEngin } from './HudEngin';

/** Le marqueur que `balise.ts` déplace : le nom de l'engin, sa distance, et une flèche. */
export const Marqueur = ({ de, id }: { de: React.Ref<HTMLDivElement>; id: string }) => <div ref={de} className="ap-balise pointer-events-none invisible absolute left-0 top-0 z-[5] flex flex-col items-center whitespace-nowrap text-sm font-medium" aria-hidden data-testid="balise"><span className="flex items-center gap-1.5 rounded bg-black/55 px-2 py-1 text-papier"><Car className="h-4 w-4 text-soleil" /><span className="sr-only"><NomEngin id={id} /></span><b className="tabular-nums" /></span><i /></div>;
/** L'écran est vide pour filmer. Un rappel s'efface tout seul. */
export function Propre() {
  return <p data-garde className="ap-rappel pointer-events-none absolute inset-x-0 bottom-8 z-10 text-center text-base text-papier [text-shadow:0_1px_4px_#000]" role="status" data-testid="propre">{L('H ou Échap pour retrouver l’interface', 'H or Escape to bring the interface back')}</p>;
}
