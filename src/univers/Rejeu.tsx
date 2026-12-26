import { Camera, Pause, Play, RotateCcw, Square, Video, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { useLecteur } from '../lib/manette';
import { unlock } from '../lib/storage';
import { sorte, Tournage } from './tournage';

/** Où en est le film : de 0 à 1, et s'il est en pause. */
export interface Seance { k: number; pause: boolean }
/** Les commandes du film d'une sortie : pause, avance, image, retour. */
export function Rejeu({ s, nom, toile, onPause, onVa, onPhoto, onClose }: { nom: string; toile: () => HTMLCanvasElement | null; s: Seance; onPause: (p: boolean) => void; onVa: (k: number) => void; onPhoto: () => void; onClose: () => void }) {
  const fini = s.k >= 1; const lance = () => { sfx.click(); if (fini) { onVa(0); onPause(false); } else onPause(!s.pause); };
  const [etat, setEtat] = useState<'' | 'tourne' | 'range' | 'fait' | 'rate'>(''); const prise = useRef<Tournage | null>(null); const [peut] = useState(() => sorte() !== '');
  const filme = () => {
    const c = toile(); if (!c || prise.current) return; sfx.click();
    try {
      prise.current = new Tournage(c, nom, (film, ext) => { prise.current = null; if (!film) return setEtat('rate'); const a = document.createElement('a'); a.href = URL.createObjectURL(film); a.download = `apogee-${nom.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'film'}.${ext}`; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 60_000); unlock('video'); sfx.discover(); setEtat('fait'); });
      setEtat('tourne'); onVa(0); onPause(false);
    } catch { prise.current = null; setEtat('rate'); }
  };
  // La dernière image reste un instant à l'écran avant de couper.
  useEffect(() => { if (etat !== 'tourne' || !fini) return; setEtat('range'); const t = window.setTimeout(() => prise.current?.arrete(), 500); return () => window.clearTimeout(t); }, [fini]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => prise.current?.abandonne(), []);
  const tourne = etat === 'tourne' || etat === 'range'; const coupe = () => { sfx.click(); prise.current?.abandonne(); prise.current = null; setEtat(''); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); if (tourne) coupe(); else onClose(); } else if (e.key === ' ' && !tourne && !(e.target as HTMLElement | null)?.closest?.('button,input')) { e.preventDefault(); e.stopImmediatePropagation(); lance(); } }; window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true); });
  useLecteur(true, (g) => { if (tourne) { if (g.presse('b')) coupe(); return; } if (g.presse('a')) lance(); if (g.presse('b')) onClose(); if (g.presse('x')) onPhoto(); });
  return (
    <div data-garde className="pointer-events-none absolute inset-0 z-20" role="dialog" aria-label={L('Ta sortie en film', 'Your outing as a film')} data-testid="rejeu">
      <i className="absolute inset-x-0 top-0 block h-[7%] bg-black" /><i className="absolute inset-x-0 bottom-0 block h-[7%] bg-black" />
      {tourne ? <div className="pointer-events-auto absolute inset-x-3 bottom-3 mx-auto flex max-w-xl items-center gap-3 rounded-lg bg-black/75 p-3" role="status" data-testid="rejeu-tourne"><i className="block h-3 w-3 shrink-0 animate-pulse rounded-full bg-ko" /><span className="shrink-0 text-lg font-semibold">{L('Le film s’enregistre', 'Recording the film')}</span><i className="block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-encre-3"><i className="block h-full bg-soleil" style={{ width: `${s.k * 100}%` }} /></i><button className="ap-ghost !px-3 !py-2 !text-base" onClick={coupe} data-testid="rejeu-coupe"><Square className="h-4 w-4" /> {L('Annuler', 'Cancel')}</button></div> : <div className="pointer-events-auto absolute inset-x-3 bottom-3 mx-auto flex max-w-4xl flex-wrap items-center gap-2 rounded-lg bg-black/75 p-2.5 sm:gap-3 sm:p-3">
        <button className="ap-ghost !p-2.5" onClick={lance} aria-label={fini ? L('Revoir depuis le début', 'Watch again from the start') : s.pause ? L('Reprendre', 'Resume') : L('Pause', 'Pause')} data-testid="rejeu-pause">{fini ? <RotateCcw className="h-5 w-5" /> : s.pause ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}</button>
        <input type="range" min={0} max={1} step={0.001} value={s.k} onChange={(e) => onVa(Number(e.target.value))} className="ap-range min-w-[120px] flex-1" style={{ '--v': `${s.k * 100}%` } as CSSProperties} aria-label={L('Moment du film', 'Position in the film')} data-testid="rejeu-k" />
        <button className="ap-btn !px-3 !py-2 !text-base" onClick={() => (sfx.click(), onPhoto())} data-testid="rejeu-photo"><Camera className="h-5 w-5" /> {L('Garder une image', 'Keep a picture')}</button>
        {peut && <button className="ap-ghost !px-3 !py-2 !text-base" onClick={filme} data-testid="rejeu-filme"><Video className="h-5 w-5" /> {L('Garder le film', 'Keep the film')}</button>}
        <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), onClose())} data-testid="rejeu-fin"><X className="h-5 w-5" /> {L('Quitter', 'Exit')}</button>
        {(etat === 'fait' || etat === 'rate') && <p className={`w-full text-base ${etat === 'fait' ? 'text-canard' : 'text-ko'}`} role="status" data-testid="rejeu-dit">{etat === 'fait' ? L('Film enregistré dans tes téléchargements.', 'Film saved to your downloads.') : L('Ce navigateur n’a pas pu enregistrer le film.', 'This browser could not record the film.')}</p>}
      </div>}
    </div>
  );
}
