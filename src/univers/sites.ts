import raw from '../data/sites.txt?raw';
import { L } from '../lib/i18n';

/** Un endroit précis sur un monde : site d'atterrissage, volcan, cratère. */
export interface Site { k: string; monde: string; name: string; fact: string; /** Direction depuis le centre, dans le repère du monde : x vers le méridien zéro, y vers le pôle Nord. */ v: [number, number, number]; /** Étendue à cadrer, en km. */ km?: number; }
export const SITES: Site[] = raw.trim().split(/\r?\n/).filter((x) => x[0] !== '#').map((x) => {
  const [monde, la, lo, fr, en, ff, fe, km] = x.split('|'); const [a, o] = [(+la * Math.PI) / 180, (+lo * Math.PI) / 180];
  return { k: `${monde}:${en}`, monde, name: L(fr, en), fact: L(ff, fe), v: [Math.cos(a) * Math.cos(o), Math.sin(a), -Math.cos(a) * Math.sin(o)], km: km ? +km : undefined };
});
export const SUR: Record<string, Site[]> = {};
for (const s of SITES) (SUR[s.monde] ??= []).push(s);
