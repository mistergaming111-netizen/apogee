import { PISTES } from '../data/enquete';
import { addEclats, read, recordDay, unlock, write } from './storage';

/** Avancée de l'enquête : pour chaque piste close, 1 si la bonne lecture est venue du premier coup. */
type Dossier = Record<string, 0 | 1>;
export const dossier = () => read<Dossier>('enquete', {});
export const closes = () => PISTES.filter((p) => p.id in dossier()).length;
export const verdict = () => read<string>('enqueteFin', '');
export function clos(id: string, premier: boolean) { const d = dossier(); if (id in d) return; const n = { ...d, [id]: premier ? 1 : 0 } as Dossier; write('enquete', n); addEclats(premier ? 40 : 25); recordDay('enquete'); if (PISTES.every((p) => n[p.id] === 1)) unlock('rigueur'); }
export function conclut(id: string) { if (!verdict()) addEclats(120); write('enqueteFin', id); unlock('enquete'); }
export const recommence = () => { write('enquete', {}); write('enqueteFin', ''); };
