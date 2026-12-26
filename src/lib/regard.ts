import { read, write } from './storage';

/** Regarder autour de soi : la vue va là où va la souris. Le réglage inverse le sens. */
let inverse = read('regard', false);
export const regardInverse = () => inverse;
export const setRegard = (v: boolean) => { inverse = v; write('regard', v); };
/** À multiplier par un glissé « on attrape le décor » pour obtenir le bon sens. */
export const sens = () => (inverse ? 1.7 : -1.7);
