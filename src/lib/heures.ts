import { L, locale } from './i18n';

/** Heures et dates à l'heure de la ville choisie. */
const f = (tz: string, o: Intl.DateTimeFormatOptions, t: number) => new Intl.DateTimeFormat(locale(), { timeZone: tz, ...o }).format(t);
export const heure = (t: number, tz: string) => f(tz, { hour: 'numeric', minute: '2-digit' }, t).replace(':', L(' h ', ':'));
export const date = (t: number, tz: string) => f(tz, { weekday: 'long', day: 'numeric', month: 'long' }, t);
export const VENTS = [L('nord', 'north'), L('nord-est', 'north-east'), L('est', 'east'), L('sud-est', 'south-east'), L('sud', 'south'), L('sud-ouest', 'south-west'), L('ouest', 'west'), L('nord-ouest', 'north-west')];
export const vent = (az: number) => VENTS[Math.round(az / 45) % 8];
/** « au sud », « à l'est » : la direction avec son article. */
export const vers8 = (az: number) => { const v = vent(az); return L(/^[eo]/.test(v) ? `à l’${v}` : `au ${v}`, `in the ${v}`); };
export const de8 = (az: number) => { const v = vent(az); return L(/^[eo]/.test(v) ? `de l’${v}` : `du ${v}`, `from the ${v}`); };
export const a8 = (az: number) => { const v = vent(az); return L(/^[eo]/.test(v) ? `à l’${v}` : `au ${v}`, `to the ${v}`); };
