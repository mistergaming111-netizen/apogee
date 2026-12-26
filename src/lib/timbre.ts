import type { Kind } from './astres';
import type { Place } from './music';

/** Tours par seconde des pulsars dont la rotation est mesurée. */
export const TOURS: Record<string, number> = { vela: 11.19, crabepulsar: 29.6, lgm: 0.748, lgm1: 16.94, psrj0437: 173.7, j0740: 346.5, geminga: 4.22, doublepulsar: 44.05, rxj1856: 0.142, veuvenoire: 622.1, j1719: 172.7, j0952: 707.3, toupie: 716.4, sgr1935: 0.309, magnetar: 0.132, hercx1: 0.806, j0030: 205.5, j0337: 366, j1023: 592.4, xte1810: 0.18, j2144: 0.118, velax1: 0.00353, j1818: 0.733, j0901: 0.0132, sgr0526: 0.124, gleamx: 0.000917, j1745: 0.266, circx1: 0.0000007 };
/** Rythme audible : le vrai, monté ou descendu d'octave en octave jusqu'à ce que l'on puisse compter les battements. */
export const rythme = (id: string) => { let f = TOURS[id] ?? 2; while (f > 12) f /= 2; while (f < 0.7) f *= 2; return f; };
/** Périodes mesurées, en jours, des étoiles qui se gonflent et se dégonflent. */
const PERIODES: Record<string, number> = { mira: 332, polaris: 3.97, cepheide: 5.366, rrlyrae: 0.567, etaaql: 7.177, cwleo: 630, rscl: 370, przybylski: 0.00843, betelgeuse: 416 };
/** Périodes, en jours, des couples d'étoiles. */
const COUPLES: Record<string, number> = { alphacen: 29_190, algol: 2.867, mizar: 20.54, sheliak: 12.94, castor: 9.21, luhman: 9_700, capella: 104, spica: 4.01, procyon: 14_900, albireo: 36_500, cygni61: 247_000, wuma: 0.3336, plaskett: 14.4, uvceti: 9_680, wr140: 2_900, etacarinae: 2_023, acrux: 75.8, hadar: 357, epsaur: 9_896, vsagittae: 0.514, vfts352: 1.124, scholz: 2_950, antares: 963_000 };
/** Une période ramenée, d'octave en octave, à une durée que l'oreille suit : de 3,5 à 7 secondes. */
const souffle = (jours: number) => { let s = jours; while (s > 7) s /= 2; while (s < 3.5) s *= 2; return s; };
const mots = (s: string) => new Set(s.split(' '));
const NAINES = mots('siriusb vanmaanen stein2051 bpm37093 ztfj1901');
const RESTES = mots('crabe cassiopeea tycho keplersn sn1006 g19 casquethor collier snr0509 meduse dentelles n49 puppisa rcw86 spaghetti ngc6960 velareste rcw103 sn1987 w49b');
const PLANETAIRES = mots('halteres lyre hibou helice chat saturneneb petithalteres lion dauphin ngc1514 abell39 ngc6826 ngc7662 ngc3242 ngc2867 ngc3195 petitfantome papillon fourmi sablier ngc2440 retine oeufpourri boomerang ngc6537 ngc40 ngc2818 ngc7027 ngc5189 fleming1 rectangle oeuf');
const JETS = mots('m87 quasar ton618 oj287 bllac mrk421 pks2155 txs0506 s50014 j0529 swiftj1644 ulasj1120 uhz1 centatrou cygneatrou phoenix j1342 smss c279 j0100 j0313 ngc4261 apm ss433 grs1915');
const GLOBULAIRES = mots('hercule m4 m15 toucan ngc2419 terzan5 m54 omega');

export interface Cible { id: string; kind?: Kind | 'rest' | 'disc'; r: number; t?: number | null; forme?: string; sorte?: string; mere?: string; pulsar?: boolean }
const SOLEIL = 695_700;
/** L'ambiance d'un astre, d'après sa famille et ses mesures. */
export function timbre(c: Cible): { place: Place; graine: number } {
  let g = 0; for (const x of c.id) g = (g * 31 + x.charCodeAt(0)) % 997; g /= 997; const { id, kind: k, forme: f } = c; const ici = (place: Place, graine = g) => ({ place, graine });
  if (f === 'trou' || k === 'hole') return ici(JETS.has(id) ? 'quasar' : 'abime');
  if (c.pulsar || (k === 'dead' && !NAINES.has(id) && f !== 'image')) return ici('pulsar', rythme(id));
  if (NAINES.has(id) || (f === 'etoile' && c.r < 20_000)) return ici('naine');
  if (f === 'etoile' || (!f && k === 'star')) {
    if (PERIODES[id]) return ici('variable', souffle(PERIODES[id])); if (COUPLES[id]) return ici('binaire', souffle(COUPLES[id]));
    // Une étoile résonne comme un instrument : plus elle est grande, plus sa note est grave.
    const taille = c.r / SOLEIL; const ton = Math.max(0, Math.min(1, 0.5 - Math.log10(taille) / 3)); const t = c.t ?? 5800;
    return t > 9_500 ? ici('bleue', ton) : taille > 8 ? ici('geante', ton) : t < 4_000 ? ici('nainerouge', ton) : ici('etoile', ton);
  }
  if (id === 'jupiter' || c.mere === 'jupiter') return ici('jupiter', 0); if (id === 'saturne' || c.mere === 'saturne') return ici('saturne', 0);
  if (id === 'terre' || (f === 'engin' && c.mere === 'terre')) return ici('orbiteterre', 0); if (f === 'engin' || k === 'craft') return ici('sonde');
  if (k === 'comet') return ici('comete'); if (k === 'asteroid') return ici('asteroide');
  if (RESTES.has(id)) return ici('remanent'); if (PLANETAIRES.has(id)) return ici('planetaire');
  if (c.sorte === 'boule' || GLOBULAIRES.has(id)) return ici('globulaire'); if (k === 'cluster' || c.sorte === 'amas') return ici('amas');
  if (f === 'galaxie' || k === 'galaxy' || c.sorte === 'disque' || c.sorte === 'ellip' || c.sorte === 'champ') return ici('galaxie');
  if (f === 'fond' || k === 'region' || k === 'event') return ici('cosmos', 0); if (f === 'image' || k === 'nebula') return ici('nebuleuse');
  return f === 'planete' || f === 'monde' || k ? ici('planete') : ici('vide', 0);
}
