import { Camera, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useEffect, type CSSProperties } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { useLecteur } from '../lib/manette';

/** Où en est le film : de 0 à 1, et s'il est en pause. */
export interface Seance { k: number; pause: boolean }
/** Les commandes du film d'une sortie : pause, avance, image, retour. */
export function Rejeu({ s, onPause, onVa, onPhoto, onClose }: { s: Seance; onPause: (p: boolean) => void; onVa: (k: number) => void; onPhoto: () => void; onClose: () => void }) {
  const fini = s.k >= 1; const lance = () => { sfx.click(); if (fini) { onVa(0); onPause(false); } else onPause(!s.pause); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } else if (e.key === ' ' && !(e.target as HTMLElement | null)?.closest?.('button,input')) { e.preventDefault(); e.stopImmediatePropagation(); lance(); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); });
  useLecteur(true, (g) => { if (g.presse('a')) lance(); if (g.presse('b')) onClose(); if (g.presse('x')) onPhoto(); });
  return (
    <div data-garde className="pointer-events-none absolute inset-0 z-20" role="dialog" aria-label={L('Ta sortie en film', 'Your outing as a film')} data-testid="rejeu">
      <i className="absolute inset-x-0 top-0 block h-[7%] bg-black" /><i className="absolute inset-x-0 bottom-0 block h-[7%] bg-black" />
      <div className="pointer-events-auto absolute inset-x-3 bottom-3 mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-lg bg-black/75 p-2.5 sm:flex-nowrap sm:gap-3 sm:p-3">
        <button className="ap-ghost !p-2.5" onClick={lance} aria-label={fini ? L('Revoir depuis le début', 'Watch again from the start') : s.pause ? L('Reprendre', 'Resume') : L('Pause', 'Pause')} data-testid="rejeu-pause">{fini ? <RotateCcw className="h-5 w-5" /> : s.pause ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
        <input type="range" min={0} max={1} step={0.001} value={s.k} onChange={(e) => onVa(Number(e.target.value))} className="ap-range min-w-0 flex-1" style={{ '--v': `${s.k * 100}%` } as CSSProperties} aria-label={L('Moment du film', 'Position in the film')} data-testid="rejeu-k" />
        <button className="ap-btn !px-3 !py-2 !text-base" onClick={() => (sfx.click(), onPhoto())} data-testid="rejeu-photo"><Camera className="h-5 w-5" /> {L('Garder une image', 'Keep a picture')}</button>
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), onClose())} data-testid="rejeu-fin"><X className="h-5 w-5" /> {L('Quitter', 'Exit')}</button>
      </div>
    </div>
  );
}
