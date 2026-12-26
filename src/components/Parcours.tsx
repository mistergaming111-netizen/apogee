import { ArrowRight, Check, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { avance, PAS, quitte, suivante, useGuide, vole } from '../lib/guide';
import { L } from '../lib/i18n';
import { useStore } from '../lib/storage';
import { num } from '../lib/unites';
import { Eclat } from './ui';

/** La consigne de la visite guidée, dans la barre du haut : elle ne cache jamais le jeu. */
export function Consigne({ route }: { route: string }) {
  const { k, n, bravo } = useGuide(); useStore(); const p = PAS[k]; const la = p && route === p.route.split('?')[0];
  // Le premier vol compte dès que la mission est notée ; le tour de la Lune, au glisser.
  const reussi = p?.id === 'vol' && vole(); useEffect(() => { if (reussi) { const t = window.setTimeout(() => avance('vol', 1), 2600); return () => window.clearTimeout(t); } }, [reussi]);
  useEffect(() => { if (p?.id !== 'voir') return; const on = (e: PointerEvent) => { if (e.buttons && (e.target as HTMLElement).tagName === 'CANVAS') avance('voir', Math.hypot(e.movementX, e.movementY)); }; const r = (e: WheelEvent) => { if ((e.target as HTMLElement).tagName === 'CANVAS') avance('voir', Math.min(60, Math.abs(e.deltaY) * 0.4)); }; window.addEventListener('pointermove', on, true); window.addEventListener('wheel', r, { capture: true, passive: true }); return () => { window.removeEventListener('pointermove', on, true); window.removeEventListener('wheel', r, true); }; }, [p?.id]);
  if (!p) return null; const part = Math.min(1, n / p.but);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3" data-testid="consigne" data-etape={k}>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-soleil font-bold text-nuit" aria-label={L(`Étape ${k + 1} sur ${PAS.length}`, `Step ${k + 1} of ${PAS.length}`)}>{bravo ? <Check className="h-5 w-5" strokeWidth={3} /> : k + 1}</span>
      <span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-base"><span className="sm:hidden">{p.court}</span><span className="hidden sm:inline">{p.titre}</span>{p.unite && <span className="font-semibold tabular-nums text-soleil"> {num(Math.floor(n))} / {num(p.but)} {p.unite}</span>}</b><span className="hidden truncate text-sm text-papier/80 md:block">{p.aide}</span>{p.but > 1 && <span className="mt-1 block h-1 overflow-hidden rounded bg-papier/20 md:hidden" aria-hidden><span className="block h-full bg-soleil" style={{ width: `${part * 100}%` }} /></span>}</span>
      {!la && !bravo && <a className="ap-btn !px-3 !py-1.5 !text-base" href={`#/${p.route}`} onClick={() => sfx.click()} data-testid="consigne-va">{L('Y aller', 'Go')}</a>}
      <button className="hidden whitespace-nowrap px-2 py-1.5 text-base font-semibold text-papier/80 hover:text-papier sm:block" onClick={() => { sfx.click(); suivante(); }} data-testid="consigne-passe">{L('Passer', 'Skip')}</button>
      <button className="p-1.5 text-papier/80 hover:text-papier" onClick={() => { sfx.click(); quitte(); }} aria-label={L('Quitter la visite guidée', 'Leave the guided start')} title={L('Quitter la visite guidée', 'Leave the guided start')} data-testid="consigne-fin"><X className="h-5 w-5" /></button>
    </div>
  );
}
const APRES: [string, string, string][] = [['enquete', L('Mener l’enquête sur Mars', 'Lead the Mars investigation'), L('Y a-t-il eu de la vie ? Six vraies pistes à examiner.', 'Was there ever life? Six real leads to examine.')], ['fusee', L('Choisir une vraie mission', 'Pick a real mission'), L('Vers la Lune, Mars, Jupiter ou Titan.', 'To the Moon, Mars, Jupiter or Titan.')], ['base', L('Construire une base', 'Build a base'), L('Sur Mars ou sur la Lune.', 'On Mars or on the Moon.')]];
/** Entre deux étapes : ce que tu viens de faire, et la suite. */
export function Bravo() {
  const { k, bravo } = useGuide(); const fin = k >= PAS.length; const p = PAS[k]; const b = useRef<HTMLButtonElement>(null); const [vu, setVu] = useState(false);
  useEffect(() => { if (!bravo && !fin) { setVu(false); return; } sfx.victory(); const t = window.setTimeout(() => { setVu(true); window.setTimeout(() => b.current?.focus({ preventScroll: true }), 50); }, fin ? 0 : 900); return () => window.clearTimeout(t); }, [bravo, fin]);
  if (!vu || (!bravo && !fin)) return null; const prochain = PAS[k + 1];
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label={fin ? L('Visite terminée', 'All done') : p.titre} data-testid="bravo">
      <div className="ap-pop w-full max-w-lg rounded bg-nuit-2 p-6 text-papier sm:p-8">
        {fin ? <><h2 className="text-3xl leading-tight sm:text-4xl">{L('Tu sais tout faire', 'You know the ropes')}</h2><p className="mt-3 text-lg leading-snug">{L('Décoller, voyager, marcher et conduire : le reste du jeu est ouvert. Par quoi veux-tu continuer ?', 'Launching, travelling, walking and driving: the rest of the game is open. What next?')}</p><p className="mt-3 flex items-center gap-1.5 text-lg font-bold text-soleil"><Eclat className="h-5 w-5" /> {L('+100 éclats', '+100 sparks')}</p>
          <ul className="mt-5 space-y-2">{APRES.map(([r, n, d], i) => <li key={r}><button ref={i ? undefined : b} className="flex w-full items-center gap-3 rounded bg-nuit p-4 text-left hover:brightness-125" onClick={() => { sfx.click(); quitte(true); window.location.hash = `/${r}`; }} data-testid={`apres-${r}`}><span className="flex-1"><b className="block text-lg leading-tight">{n}</b><span className="text-base text-papier/80">{d}</span></span><ArrowRight className="h-5 w-5 shrink-0 text-soleil" /></button></li>)}</ul></>
          : <><p className="text-base text-papier/80">{L(`Étape ${k + 1} sur ${PAS.length}`, `Step ${k + 1} of ${PAS.length}`)}</p><h2 className="mt-1 text-3xl leading-tight">{L('Réussi', 'Done')}</h2><p className="mt-3 text-lg leading-snug">{p.fait}</p>{prochain && <p className="mt-4 text-lg leading-snug"><b>{L('Ensuite :', 'Next:')}</b> {prochain.titre.charAt(0).toLowerCase() + prochain.titre.slice(1)}. {prochain.aide}</p>}<button ref={b} className="ap-btn mt-6 w-full" onClick={() => { sfx.warp(); suivante(); }} data-testid="bravo-suite">{prochain ? L('Continuer', 'Continue') : L('Terminer', 'Finish')} <ArrowRight className="h-5 w-5" /></button></>}
      </div>
    </div>
  );
}
