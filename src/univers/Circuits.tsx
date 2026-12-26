import { Check } from 'lucide-react';
import { Cliche } from '../components/Cliche';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { read, useStore } from '../lib/storage';
import { VISITES } from './visites';

/** Quatre visites guidées sur l'accueil : d'abord celles qu'on n'a pas encore faites, et elles tournent chaque jour. */
export default function Circuits({ go }: { go: (to: string) => void }) {
  useStore();
  const faites = read<string[]>('visites', []);
  const jour = Math.floor(Date.now() / 86_400_000) * 4;
  const v = VISITES.map((_, i) => VISITES[(i + jour) % VISITES.length]).sort((a, b) => +faites.includes(a.id) - +faites.includes(b.id)).slice(0, 4);
  return (
    <section className="mt-28" data-testid="circuits">
      <div className="mb-8 text-papier"><h2 className="text-4xl sm:text-5xl">{L('Visites guidées', 'Guided tours')}</h2><p className="mt-2 text-lg text-encre-2">{L('L’Univers en 3D, raconté de lieu en lieu.', 'The Universe in 3D, told one place at a time.')}</p></div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[320px_260px]">
        {v.map((x, i) => (
          <li key={x.id} className={['sm:col-span-2', '', '', 'lg:col-span-2'][i]}>
            <button onClick={() => (sfx.warp(), go(`univers?visite=${x.id}`))} className="ap-poster group relative flex h-56 w-full flex-col justify-end overflow-hidden bg-black p-4 text-left text-papier lg:h-full" data-testid="circuit" data-id={x.id}>
              <Cliche id={x.tete} size={960} credit={false} className="absolute inset-0 h-full w-full [&>img]:transition-transform [&>img]:!duration-700 group-hover:[&>img]:scale-105" />
              <span className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/85 to-transparent" />
              {faites.includes(x.id) && <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-soleil text-nuit" title={L('Visite terminée', 'Tour complete')}><Check className="h-6 w-6" strokeWidth={3} /></span>}
              <b className="relative text-2xl font-bold leading-tight">{x.name}</b>
              <span className="relative mt-1 max-w-lg text-base leading-snug text-papier/90">{x.dit} {L(`${x.pas.length} étapes.`, `${x.pas.length} stops.`)}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
