import { BookOpen, CornerDownLeft, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MODES } from '../data/modes';
import { ASTRE, ASTRES, KINDS } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { read, unlock, write } from '../lib/storage';
import { autres, mots, note, pli } from '../univers/cherche';
import { LIEU, LIEUX, RAYONS } from '../univers/lieux';
import { SITES } from '../univers/sites';

interface Trouve { k: string; name: string; sub: string; noms: string[]; to: string; /** Mots de famille : ils ne comptent qu'en dernier. */ genre?: string; /** Objet qui a une fiche. */ fiche?: string }
const SECTION = Object.fromEntries(RAYONS.map((r) => [r.id, r.name]));
/** Départs proposés tant que rien n'est tapé. */
const ESSAIS = ['mars', 'titan', 'sgra', 'andromede', 'piliers', 'trappist'];

function index(pages: { route: string; name: string }[]): Trouve[] {
  const mis = read<Record<string, unknown>>('mis', {});
  return [
    ...LIEUX.filter((x) => !x.mine || mis[x.mine]).map((x) => { const a = ASTRE[x.id]; return { k: x.id, name: x.name, sub: a ? KINDS[a.kind] : SECTION[x.rayon], noms: [...x.both, ...autres(x.id)], to: `univers?vers=${x.id}`, genre: `${mots(x)} ${a ? KINDS[a.kind] : ''}`, fiche: a ? x.id : undefined }; }),
    ...ASTRES.filter((a) => !LIEU[a.id]).map((a) => ({ k: a.id, name: a.name, sub: KINDS[a.kind], noms: [...a.both], to: `carnet?a=${a.id}` })),
    ...SITES.map((s) => ({ k: `s:${s.k}`, name: s.name, sub: L(`Lieu sur ${LIEU[s.monde].name}`, `Place on ${LIEU[s.monde].name}`), noms: [s.name, s.k.slice(s.k.indexOf(':') + 1)], to: `univers?vers=${s.monde}&site=${encodeURIComponent(s.k)}` })),
    ...pages.map((p) => ({ k: `p:${p.route}`, name: p.name, sub: L('Page', 'Page'), noms: [p.name], to: p.route })),
    ...MODES.filter((m) => !pages.some((p) => p.route === m.route)).map((m) => ({ k: `m:${m.key}`, name: m.name, sub: L('Jeu', 'Game'), noms: [m.name], to: m.route })),
  ];
}

/** Recherche partout : un nom, Entrée, et on y est. */
export default function Recherche({ onClose, pages }: { onClose: () => void; pages: { route: string; name: string }[] }) {
  const [q, setQ] = useState(''); const [i, setI] = useState(0); const champ = useRef<HTMLInputElement>(null); const liste = useRef<HTMLUListElement>(null);
  const tout = useMemo(() => index(pages), []); // eslint-disable-line react-hooks/exhaustive-deps
  const res = useMemo(() => {
    if (!q.trim()) { const par = new Map(tout.map((x) => [x.k, x])); return [...new Set([...read<string[]>('cherches', []), ...read<string[]>('favs3d', []).slice(0, 4), ...ESSAIS])].map((k) => par.get(k)).filter((x): x is Trouve => !!x).slice(0, 8); }
    const f = pli(q).trim();
    return tout.map((x, n) => { let r = note(x.noms, q); if (r > 8 && f.length > 3 && x.genre && pli(x.genre).includes(f)) r = 5; return { x, r, n }; }).filter((e) => e.r < 9).sort((a, b) => a.r - b.r || a.n - b.n).slice(0, 40).map((e) => e.x);
  }, [q, tout]);
  useEffect(() => {
    const avant = document.activeElement as HTMLElement | null; if (document.pointerLockElement) document.exitPointerLock(); champ.current?.focus({ preventScroll: true });
    return () => avant?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => { liste.current?.children[i]?.scrollIntoView({ block: 'nearest' }); }, [i, res]);
  const file = (to: string) => { const h = `#/${to}`; if (window.location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange')); else window.location.hash = h.slice(1); onClose(); };
  const va = (x?: Trouve) => { if (!x) return; sfx.click(); write('cherches', [x.k, ...read<string[]>('cherches', []).filter((k) => k !== x.k)].slice(0, 6)); unlock('cherche'); file(x.to); };
  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-start justify-center px-3 pt-[8vh] text-papier sm:pt-[12vh]" role="dialog" aria-modal="true" aria-label={L('Recherche', 'Search')} data-testid="palette"
      onKeyDown={(e) => {
        // Rien de ce qu'on tape ici ne doit piloter la scène derrière.
        e.stopPropagation(); e.nativeEvent.stopImmediatePropagation();
        if (e.key === 'Escape') { e.preventDefault(); onClose(); } else if (e.key === 'ArrowDown') { e.preventDefault(); setI((n) => Math.min(n + 1, res.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setI((n) => Math.max(n - 1, 0)); } else if (e.key === 'Enter' && e.target === champ.current) { e.preventDefault(); va(res[i]); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onClose(); }
      }} onKeyUp={(e) => e.stopPropagation()}>
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative flex max-h-[76vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-encre-3 bg-nuit">
        <div className="flex items-center gap-3 border-b border-encre-3 px-4">
          <Search className="h-6 w-6 shrink-0 text-papier/70" />
          <input ref={champ} value={q} onChange={(e) => (setQ(e.target.value), setI(0))} className="min-w-0 flex-1 bg-transparent py-4 text-xl outline-none placeholder:text-papier/60" placeholder={L('Un astre, un lieu, une page', 'An object, a place, a page')} aria-label={L('Chercher partout', 'Search everywhere')} role="combobox" aria-expanded={res.length > 0} aria-controls="palette-liste" aria-activedescendant={res[i] ? `pal-${i}` : undefined} autoComplete="off" spellCheck={false} data-testid="palette-champ" />
          <button className="p-2 hover:text-soleil" onClick={onClose} aria-label={L('Fermer', 'Close')}><X className="h-6 w-6" /></button>
        </div>
        <ul ref={liste} id="palette-liste" role="listbox" className="min-h-0 flex-1 overflow-y-auto py-1.5">
          {res.map((x, n) => (
            <li key={x.k} id={`pal-${n}`} role="option" aria-selected={n === i} onPointerMove={() => n !== i && setI(n)} className={`flex items-center gap-2 px-4 ${n === i ? 'bg-nuit-2' : ''}`} data-testid="palette-choix">
              <button tabIndex={-1} className="flex min-w-0 flex-1 items-baseline gap-3 py-2.5 text-left" onClick={() => va(x)}><span className="truncate text-lg font-semibold">{x.name}</span><span className="shrink-0 text-base text-papier/70">{x.sub}</span></button>
              {x.fiche && <button tabIndex={-1} className={`shrink-0 items-center gap-1.5 py-2 text-base font-semibold text-soleil hover:underline ${n === i ? 'inline-flex' : 'inline-flex sm:hidden'}`} onClick={() => (sfx.click(), file(`carnet?a=${x.fiche}`))}><BookOpen className="h-5 w-5" /> {L('Fiche', 'Page')}</button>}
              {n === i && <CornerDownLeft className="hidden h-5 w-5 shrink-0 text-papier/60 sm:block" aria-hidden />}
            </li>
          ))}
        </ul>
        {!res.length && <p className="px-4 pb-5 pt-2 text-lg" role="status">{L('Rien ne correspond. Essaie un autre nom, ou un numéro comme M31.', 'No match. Try another name, or a number such as M31.')}</p>}
      </div>
    </div>,
    document.fullscreenElement ?? document.body,
  );
}
