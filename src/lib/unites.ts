import { AL, UA } from './astres';
import { L, locale } from './i18n';

export const num = (n: number, d = 0) => n.toLocaleString(locale(), { maximumFractionDigits: d });
/** Trois chiffres significatifs, avec les grands mots plutôt que des rangées de zéros. */
export function big(n: number): string {
  const steps: [number, string, string][] = [[1e15, 'millions de milliards', 'quadrillion'], [1e12, L('mille milliards', ''), 'trillion'], [1e9, 'milliards', 'billion'], [1e6, 'millions', 'million']];
  for (const [k, fr, en] of steps) if (n >= k * 0.9995) {
    const v = Number((n / k).toPrecision(3));
    if (k === 1e12 && L('fr', 'en') === 'fr') return `${num(v * 1000)} milliards`;
    return L(`${num(v, 2)} ${v < 2 ? fr.replace(/s$/, '').replace('millions', 'million') : fr}`, `${num(v, 2)} ${en}`);
  }
  return n >= 100 ? num(Number(n.toPrecision(3))) : n >= 10 ? num(n, 1) : n >= 0.01 || n === 0 ? num(n, 2) : num(n, 4);
}
const de = (s: string) => (L('fr', 'en') === 'fr' && /(million|milliard)s?$/.test(s) ? `${s} d’` : `${s} `);
const plural = (n: number) => (L('fr', 'en') === 'fr' ? n >= 2 : n !== 1);
/** Longueur lisible : du mètre au milliard d'années-lumière. */
export function length(km: number): string {
  if (km < 1) return `${num(km * 1000)} m`;
  if (km < 1e9) return L(/(million|milliard)s?$/.test(big(km)) ? `${big(km)} de km` : `${big(km)} km`, `${big(km)} km`);
  if (km < 2e13 * 0.02) return L(`${big(km / UA)} fois la distance Terre-Soleil`, `${big(km / UA)} times the Earth–Sun distance`);
  const al = km / AL;
  return `${de(big(al))}${L(plural(al) ? 'années-lumière' : 'année-lumière', plural(al) ? 'light-years' : 'light-year')}`;
}
export const temp = (k: number) => { const c = Math.round(k - 273.15); return `${c < 0 ? '−' : ''}${big(Math.abs(c))} °C`; };
