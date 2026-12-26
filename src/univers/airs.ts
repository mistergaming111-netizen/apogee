import type { Relief } from './terrains';

/**
 * L'air vu du sol, d'après les mesures : pression en bars, et épaisseur optique au zénith dans le visible, par temps calme.
 * La première donne le scintillement : sans air dense, une étoile ne tremble pas. La seconde dit combien de lumière se perd, surtout près de l'horizon.
 * Mars : 6 millibars, mais une poussière permanente. Pluton et Triton : une dizaine de microbars, un voile à peine visible.
 */
export interface Air { bar: number; tau: number }
export const VIDE: Air = { bar: 0, tau: 0 };
export const AIR: Record<string, Air> = { terre: { bar: 1.013, tau: 0.2 }, mars: { bar: 0.0061, tau: 0.5 }, venus: { bar: 92, tau: 30 }, titan: { bar: 1.45, tau: 5 }, pluton: { bar: 1e-5, tau: 0.013 }, triton: { bar: 1.4e-5, tau: 0.01 } };
/** Sur un monde inconnu, l'air se déduit de la brume choisie pour son paysage. */
export const airDe = (m: Relief): Air => AIR[m.id] ?? (m.brume > 0 ? (m.air > 0.4 ? AIR.terre : { bar: m.air * 0.1, tau: m.air * 0.3 }) : VIDE);
/** Masse d'air traversée selon la hauteur (sinus) : 1 au zénith, 40 à l'horizon (Rozenberg 1966). Au nuanceur près, la même formule partout. */
export const MASSE = 'float masse(float y){ y=max(y,0.); return 1./(y+.025*exp(-11.*y)); }';
