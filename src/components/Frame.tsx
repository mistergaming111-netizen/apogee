import { CalendarDays, HelpCircle, Infinity as Loop } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Mode } from '../data/modes';
import { L } from '../lib/i18n';
import { formatDate, isArchive, playKey } from '../lib/random';
import { statOf } from '../lib/storage';
import { Scene } from './Affiche';
import { Countdown, Modal } from './ui';

/** En-tête commun : le bandeau reprend l'affiche du jeu. */
export function Frame({ meta, daily, setDaily, children, wide, text }: { meta: Mode; daily?: boolean; setDaily?: (d: boolean) => void; children: ReactNode; wide?: boolean; text?: ReactNode }) {
  const [help, setHelp] = useState(false);
  const st = statOf(meta.key);
  return (
    <section className={`mx-auto px-4 pb-20 pt-5 sm:pt-8 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <header className="mb-5 flex items-center gap-5 text-papier sm:gap-7">
        <div className="hidden h-32 w-32 shrink-0 overflow-hidden rounded-full border-[6px] border-papier sm:block"><Scene k={meta.key} className="h-full w-full" /></div>
        <div className="min-w-0 flex-1">
          <h1 className="text-4xl sm:text-6xl">{meta.name}</h1>
          <p className="mt-1.5 max-w-xl text-xl leading-snug">{text ?? meta.text}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {setDaily && (
              <div className="flex overflow-hidden rounded-full border-2 border-papier/60" role="tablist">
                {[true, false].map((d) => <button key={String(d)} role="tab" aria-selected={daily === d} onClick={() => setDaily(d)} className={`flex items-center gap-2 px-4 py-1.5 font-semibold ${daily === d ? 'bg-papier text-nuit' : 'hover:bg-papier/20'}`} data-testid={d ? 'tab-daily' : 'tab-free'}>{d ? <CalendarDays className="h-5 w-5" /> : <Loop className="h-5 w-5" />} {d ? (isArchive() ? formatDate(playKey()) : L('Défi du jour', 'Daily')) : L('Sans limite', 'Unlimited')}</button>)}
              </div>
            )}
            <button className="ap-ghost !px-4 !py-1.5" onClick={() => setHelp(true)}><HelpCircle className="h-5 w-5" /> {L('Règles', 'Rules')}</button>
          </div>
        </div>
      </header>
      {children}
      {setDaily && daily && !isArchive() && <p className="mt-6 text-center text-papier">{L('Prochain défi dans', 'Next challenge in')} <Countdown />.{st.streak > 1 && L(` Série en cours : ${st.streak} jours.`, ` Current streak: ${st.streak} days.`)}</p>}
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}>
        <ul className="space-y-3 text-xl leading-snug">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul>
      </Modal>
    </section>
  );
}
