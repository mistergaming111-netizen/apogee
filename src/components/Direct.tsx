import { useEffect, useState } from 'react';
import { ASTRE } from '../lib/astres';
import { L } from '../lib/i18n';
import { marsWindow } from '../lib/missions';
import { away, dayOf, moonAway, moonPhase, type BodyId } from '../lib/orbites';
import { locale } from '../lib/i18n';
import { num } from '../lib/unites';
import { dateOf } from '../lib/orbites';
import { Astro } from './Astro';

const LIST: BodyId[] = ['mars', 'venus', 'jupiter', 'saturne'];
const light = (km: number) => { const s = km / 299_792.458; return s < 3 ? L(`${num(s, 2)} s`, `${num(s, 2)} s`) : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`; };
const PHASES = [L('Nouvelle Lune', 'New Moon'), L('Premier croissant', 'Waxing crescent'), L('Premier quartier', 'First quarter'), L('Lune gibbeuse croissante', 'Waxing gibbous'), L('Pleine Lune', 'Full Moon'), L('Lune gibbeuse décroissante', 'Waning gibbous'), L('Dernier quartier', 'Last quarter'), L('Dernier croissant', 'Waning crescent')];
/** Les vraies distances, recalculées chaque seconde d'après la position des planètes. */
export function Direct() {
  const [t, set] = useState(Date.now);
  useEffect(() => { const id = window.setInterval(() => set(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  const d = dayOf(t);
  const rows: [string, number, number][] = [['lune', moonAway(d), moonAway(d + 1 / 24)], ...LIST.map((b) => [b, away(b, d), away(b, d + 1 / 24)] as [string, number, number])];
  const w = marsWindow(t);
  const left = Math.ceil(w - d);
  return (
    <section className="ap-sheet p-5 sm:p-7" data-testid="direct">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2 className="text-2xl">{L('En ce moment, depuis la Terre', 'Right now, from Earth')}</h2><p className="text-base text-encre-2">{L('Calculé d’après les orbites réelles', 'Computed from the real orbits')}</p></div>
      <ul className="-mx-1 mt-5 grid gap-y-5 sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-papier/10">
        {rows.map(([id, km, soon]) => (
          <li key={id} className="flex items-center gap-4 px-1 lg:block lg:px-5 lg:first:pl-1 lg:last:pr-1">
            <Astro id={id} art={ASTRE[id].art} className="h-16 w-16 shrink-0 lg:h-20 lg:w-20" />
            <div className="min-w-0 flex-1 lg:mt-3"><b className="text-lg font-semibold">{ASTRE[id].name}</b><p className="ap-mesure whitespace-nowrap text-xl leading-tight">{num(km)} <span className="text-base text-encre-2">km</span></p>
              <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 border-t border-papier/10 pt-2 text-[15px] leading-tight text-encre-2"><dt>{L('Lumière', 'Light')}</dt><dd className="ap-mesure whitespace-nowrap text-encre">{light(km)}</dd><dt>{L('Tendance', 'Trend')}</dt><dd>{soon < km ? L('approche', 'closing') : L('s’éloigne', 'receding')}</dd></dl></div>
          </li>
        ))}
      </ul>
      <p className="mt-5 border-t border-papier/10 pt-4 text-base leading-snug text-encre-2">{PHASES[Math.round(moonPhase(d) * 8) % 8]}, {L(`éclairée à ${num(((1 - Math.cos(moonPhase(d) * 2 * Math.PI)) / 2) * 100)} %.`, `${num(((1 - Math.cos(moonPhase(d) * 2 * Math.PI)) / 2) * 100)}% lit.`)} {L(`Prochaine fenêtre de tir vers Mars : ${dateOf(w).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}, dans ${num(left)} jours.`, `Next launch window to Mars: ${dateOf(w).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}, in ${num(left)} days.`)}</p>
    </section>
  );
}
