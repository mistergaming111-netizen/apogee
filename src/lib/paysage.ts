import { useEffect, useState } from 'react';

type C = [number, number, number];
/** Couleurs mesurées ou déduites des images des sondes : ciel en haut, ciel à l'horizon, roche claire, roche sombre. */
export interface Paysage { top: C; low: C; rock: C; dark: C; seed: number }
export const MONDES: Record<string, Paysage> = {
  lune: { top: [0, 0, 0], low: [0, 0, 0], rock: [166, 162, 156], dark: [40, 39, 38], seed: 3 },
  mars: { top: [112, 82, 58], low: [214, 164, 118], rock: [186, 112, 68], dark: [72, 36, 22], seed: 11 },
  titan: { top: [92, 58, 18], low: [196, 132, 46], rock: [138, 88, 36], dark: [48, 28, 12], seed: 23 },
  pluton: { top: [1, 2, 6], low: [40, 62, 98], rock: [214, 196, 172], dark: [74, 48, 36], seed: 31 },
  io: { top: [2, 2, 4], low: [10, 10, 16], rock: [214, 184, 86], dark: [92, 52, 22], seed: 47 },
  venus: { top: [150, 98, 38], low: [222, 158, 72], rock: [150, 92, 44], dark: [52, 28, 14], seed: 53 },
  mercure: { top: [0, 0, 0], low: [0, 0, 0], rock: [150, 138, 126], dark: [34, 31, 30], seed: 61 },
  europe: { top: [0, 0, 0], low: [2, 3, 6], rock: [214, 214, 212], dark: [96, 72, 58], seed: 71 },
  encelade: { top: [0, 0, 0], low: [4, 6, 10], rock: [232, 238, 244], dark: [92, 112, 134], seed: 83 },
  triton: { top: [1, 1, 4], low: [16, 18, 28], rock: [214, 192, 184], dark: [78, 66, 68], seed: 97 },
  miranda: { top: [0, 0, 0], low: [0, 0, 0], rock: [168, 170, 172], dark: [44, 46, 50], seed: 103 },
  phobos: { top: [0, 0, 0], low: [0, 0, 0], rock: [126, 112, 102], dark: [32, 28, 26], seed: 113 },
};
const kept: Record<string, string> = {};
/** Le même paysage, pour une scène dessinée : vide tant qu'il n'est pas prêt. */
const toiles: Record<string, HTMLImageElement> = {};
export function panorama(id: string): HTMLImageElement | null {
  if (!toiles[id]) { const i = (toiles[id] = new Image()); if (kept[id]) i.src = kept[id]; else void import('../univers/cliche').then((m) => { kept[id] ??= m.cliche(id, 900, 560, 0.76); i.src = kept[id]; }).catch(() => undefined); }
  return toiles[id].naturalWidth ? toiles[id] : null;
}
/** Le paysage d'un monde vu du sol, rendu en 3D à la demande. */
export function usePanorama(id: string) {
  const [url, setUrl] = useState(kept[id] ?? '');
  useEffect(() => { let off = false; setUrl(kept[id] ?? ''); if (!kept[id]) import('../univers/cliche').then((m) => { if (off) return; try { kept[id] = m.cliche(id, 900, 560, 0.76); } catch { return; } setUrl(kept[id]); }).catch(() => undefined); return () => { off = true; }; }, [id]);
  return url;
}
