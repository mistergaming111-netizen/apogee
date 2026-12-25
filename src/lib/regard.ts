import { read, write } from './storage';

/** Regarder autour de soi : à la souris, la vue va là où va la main ; au doigt, on tire le décor. Le réglage inverse les deux. */
let inverse = read('regard', false);
export const regardInverse = () => inverse;
export const setRegard = (v: boolean) => { inverse = v; write('regard', v); };
/** À multiplier par un glissé « on attrape le décor » pour obtenir le bon sens, un peu plus vif à la souris. */
export const sens = (v: { pointerType: string }) => (v.pointerType === 'touch' ? 1 : -1.7) * (inverse ? -1 : 1);
