import { useSyncExternalStore } from 'react';
import { read, write } from './storage';

/** Les réglages du joueur au sol. Rien ici ne connaît la 3D : l'interface écrit, les vues écoutent. */
export interface Reglages { /** Touche pour monter et descendre. */ touche: 'e' | 'f' }
const CLE = 'atelier'; const neuf = (): Reglages => ({ touche: 'e' });
function relit(): Reglages { const v = read<Partial<Reglages>>(CLE, {}); const d = neuf(); return { touche: v.touche === 'f' ? 'f' : d.touche }; }
let etat = relit(); const oreilles = new Set<() => void>();
export const atelier = () => etat;
export function regle(v: Partial<Reglages>) { etat = { ...etat, ...v }; write(CLE, etat); oreilles.forEach((f) => f()); }
export const ecoute = (f: () => void) => { oreilles.add(f); return () => { oreilles.delete(f); }; };
export const useAtelier = () => useSyncExternalStore(ecoute, atelier);
