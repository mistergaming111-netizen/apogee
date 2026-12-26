import { useEffect, useMemo, useState } from 'react';
import { ASTRE } from '../lib/astres';
import { L, locale } from '../lib/i18n';
import { marsWindow } from '../lib/missions';
import { away, dateOf, dayOf, moonAway, moonPhase, type BodyId } from '../lib/orbites';
import { num } from '../lib/unites';
import { Astro } from './Astro';

const LIST: BodyId[] = ['mars', 'venus', 'jupiter', 'saturne'];
const C = 299_792.458;
const light = (km: number) => { const s = km / C; return s < 3 ? L(`${num(s, 2)} s`, `${num(s, 2)} s`) : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`; };
const PHASES = [L('nouvelle Lune', 'new Moon'), L('premier croissant', 'waxing crescent'), L('premier quartier', 'first quarter'), L('Lune gibbeuse croissante', 'waxing gibbous'), L('pleine Lune', 'full Moon'), L('Lune gibbeuse décroissante', 'waning gibbous'), L('dernier quartier', 'last quarter'), L('dernier croissant', 'waning crescent')];
const jour = (d: number) => dateOf(d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
/** L'heure, à la seconde : tout ce qui suit est recalculé d'après la position réelle des astres. */
function useJour() {
  const [t, set] = useState(Date.now);
  useEffect(() => { const id = window.setInterval(() => set(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  return t;
}
/** Prochain passage de la Lune au plus loin de la Terre, et ses deux distances extrêmes ce mois-ci. */
function extremes(d: number) {
  let [haut, bas] = [0, 1e9]; let quand = 0; const pas = 1 / 12;
  for (let x = d - 28; x < d + 28; x += pas) { const k = moonAway(x); haut = Math.max(haut, k); bas = Math.min(bas, k); if (!quand && x > d && k > 398_000 && k >= moonAway(x - pas) && k >= moonAway(x + pas)) quand = x; }
  return { haut, bas, quand };
}
/** La Terre et la Lune à la même échelle, tailles et distance comprises. L'apogée est la courbe la plus lointaine ; un éclair de lumière fait le trajet à sa vraie vitesse. */
const [T0, LARGE] = [36, 900];
export function Echelle({ children }: { children: (apogee: string) => React.ReactNode }) {
  const t = useJour(); const d = dayOf(t); const km = moonAway(d);
  const { haut, bas, quand } = useMemo(() => extremes(Math.floor(d * 24) / 24), [Math.floor(d * 24)]); // eslint-disable-line react-hooks/exhaustive-deps
  const k = LARGE / haut; const x = T0 + km * k; const [rt, rl] = [6371 * k, 1737.4 * k]; const s = km / C;
  const proche = Math.abs(haut - km) < 6000 ? 'loin' : Math.abs(km - bas) < 6000 ? 'pres' : '';
  const nom = 'absolute -translate-x-1/2 whitespace-nowrap text-[15px] leading-tight text-encre-2';
  return (
    <section className="relative overflow-hidden bg-black/55" data-testid="hero">
      <div className="relative mx-auto flex min-h-[min(calc(100svh-65px),820px)] max-w-6xl flex-col px-4">
        <div className="relative min-h-[230px] flex-1 sm:min-h-[340px]" data-testid="echelle" role="img" aria-label={L(`La Terre et la Lune à l’échelle, séparées de ${num(km)} kilomètres.`, `Earth and the Moon to scale, ${num(km)} kilometres apart.`)}>
          <svg viewBox="0 -300 1000 600" className="absolute left-0 top-1/2 w-full -translate-y-1/2 overflow-visible" aria-hidden>
            <defs><linearGradient id="orbite-fondu" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stopColor="#fff" /><stop offset=".86" stopColor="#000" /></linearGradient><mask id="orbite-masque" maskUnits="userSpaceOnUse" x="-200" y="-500" width="1400" height="860"><rect x="-200" y="-500" width="1400" height="860" fill="url(#orbite-fondu)" /></mask></defs>
            <g mask="url(#orbite-masque)"><circle cx={T0} cy="0" r={LARGE} fill="none" stroke="rgb(var(--soleil))" vectorEffect="non-scaling-stroke" />
            <circle cx={T0} cy="0" r={bas * k} fill="none" stroke="rgb(var(--papier))" strokeOpacity=".28" vectorEffect="non-scaling-stroke" /></g>
            <svg x={T0 - rt} y={-rt} width={rt * 2} height={rt * 2} viewBox="0 0 200 200"><Astro id="terre" art={ASTRE.terre.art} /></svg>
            <svg x={x - rl} y={-rl} width={rl * 2} height={rl * 2} viewBox="0 0 200 200"><Astro id="lune" art={ASTRE.lune.art} /></svg>
            <line className="ap-eclair" x1={T0 + rt} x2={x - rl} y1="0" y2="0" pathLength="100" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke" style={{ animationDuration: `${(s * 3).toFixed(2)}s` }} />
          </svg>
          <p className={`${nom} !translate-x-0`} style={{ left: '1%', top: 'calc(50% + 2.4vw + 6px)' }}>{L('Terre', 'Earth')}</p>
          <p className={`${nom} text-right`} style={{ left: `${x / 10}%`, top: 'calc(50% + 14px)' }}><span className="absolute right-3 top-0"><b className="ap-mesure block text-xl font-semibold text-encre sm:text-2xl">{num(km)} km</b>{L(`Lune, ${light(km)} pour la lumière`, `Moon, ${light(km)} for light`)}</span></p>
          {proche !== 'pres' && <p className={`${nom} hidden sm:block`} style={{ left: `${(T0 + bas * k) / 10}%`, top: '6%' }}><span className="absolute right-3">{L('au plus près', 'closest')}</span></p>}
          <p className={`${nom} !text-soleil`} style={{ left: `${(T0 + LARGE) / 10}%`, top: '6%' }}><span className="absolute right-3 sm:left-3 sm:right-auto">{L('apogée', 'apogee')}</span></p>
        </div>
        <div className="relative pb-10 sm:pb-14">{children(quand ? jour(quand) : '')}</div>
      </div>
    </section>
  );
}
/** Les autres mondes au même instant, sur une seule ligne. */
export function Direct() {
  const t = useJour(); const d = dayOf(t); const w = marsWindow(t); const ph = moonPhase(d);
  return (
    <section className="border-t border-papier/15 pt-5" data-testid="direct">
      <ul className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        {LIST.map((b) => { const km = away(b, d); return (
          <li key={b} className="flex items-center gap-4"><Astro id={b} art={ASTRE[b].art} className="hidden h-14 w-14 shrink-0 sm:block" />
            <p className="min-w-0 leading-tight"><b className="font-semibold">{ASTRE[b].name}</b><span className="ap-mesure block whitespace-nowrap">{num(km / 1e6, 1)} {L('millions de km', 'million km')}</span><span className="block text-base text-encre-2">{away(b, d + 1 / 24) < km ? L('se rapproche', 'closing in') : L('s’éloigne', 'moving away')}</span></p></li>); })}
      </ul>
      <p className="mt-6 max-w-3xl text-base leading-snug text-encre-2">{L(`Ce soir, ${PHASES[Math.round(ph * 8) % 8]}, éclairée à ${num(((1 - Math.cos(ph * 2 * Math.PI)) / 2) * 100)} %. Prochaine fenêtre de tir vers Mars en ${dateOf(w).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}, dans ${num(Math.ceil(w - d))} jours.`, `Tonight: ${PHASES[Math.round(ph * 8) % 8]}, ${num(((1 - Math.cos(ph * 2 * Math.PI)) / 2) * 100)}% lit. Next launch window to Mars in ${dateOf(w).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}, in ${num(Math.ceil(w - d))} days.`)}</p>
    </section>
  );
}
