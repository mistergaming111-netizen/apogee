import { Aperture, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { unlock } from '../lib/storage';
import { num } from '../lib/unites';
import { spinDe, SPINS } from './lieux';
import type { Moteur } from './moteur';

/** L'image d'un trou noir, effet par effet : on coupe la courbure ou la vitesse du gaz, on change sa rotation, et on voit ce que chacun apporte. */
export function Optique({ id, moteur }: { id: string; moteur: () => Moteur | null }) {
  const [on, setOn] = useState(false); const [courbe, setCourbe] = useState(true); const [vitesse, setVitesse] = useState(true); const [spin, setSpin] = useState<number | null>(null); const vrai = spinDe(id); const a = spin ?? vrai;
  useEffect(() => { const m = moteur(); if (m) m.optique = { courbe, vitesse, spin }; return () => { const n = moteur(); if (n) n.optique = { courbe: true, vitesse: true, spin: null }; }; }, [courbe, vitesse, spin]); // eslint-disable-line react-hooks/exhaustive-deps
  const Bascule = ({ v, set, nom, dit, id: t }: { v: boolean; set: (x: boolean) => void; nom: string; dit: string; id: string }) => <label className="flex cursor-pointer gap-3 py-2"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-soleil" checked={v} onChange={(e) => { sfx.click(); set(e.target.checked); unlock('optique'); }} data-testid={`op-${t}`} /><span className="leading-snug"><b className="text-lg">{nom}</b><br /><span className="text-base text-papier/80">{dit}</span></span></label>;
  if (!on) return <button className="pointer-events-auto inline-flex items-center gap-1.5 text-[15px] font-semibold text-soleil underline-offset-4 hover:underline sm:text-base" onClick={() => (sfx.click(), setOn(true))} data-testid="u-optique"><Aperture className="h-5 w-5" /> {L('Comprendre l’image', 'Understand the image')}</button>;
  return createPortal(
    <section className="fixed bottom-3 left-3 z-40 max-h-[52dvh] w-[min(24rem,calc(100vw-1.5rem))] shadow-xl sm:bottom-auto sm:top-[13.5rem] sm:max-h-[calc(100dvh-20rem)] overflow-y-auto rounded bg-nuit/90 p-4 text-papier sm:left-6" data-testid="optique">
      <div className="flex items-start justify-between gap-3"><h2 className="text-xl">{L('Comprendre l’image', 'Understand the image')}</h2><button className="p-1" aria-label={L('Fermer', 'Close')} onClick={() => (sfx.click(), setOn(false), setCourbe(true), setVitesse(true), setSpin(null))} data-testid="op-ferme"><X className="h-6 w-6" /></button></div>
      <Bascule id="courbe" v={courbe} set={setCourbe} nom={L('Lumière courbée', 'Bent light')} dit={L('L’arche au-dessus du trou, c’est l’arrière du disque : sa lumière passe par-dessus. Sans courbure, on ne verrait qu’un anneau plat.', 'The arch above the hole is the back of the disc: its light travels over the top. Without bending, you would only see a flat ring.')} />
      <Bascule id="vitesse" v={vitesse} set={setVitesse} nom={L('Vitesse du gaz', 'Speed of the gas')} dit={L('Le côté qui vient vers nous est plus brillant et plus bleu. L’autre pâlit et rougit.', 'The side coming towards us is brighter and bluer. The other side fades and reddens.')} />
      <label className="mt-2 block"><span className="flex justify-between gap-3 text-lg"><b>{L('Rotation du trou noir', 'Spin of the black hole')}</b><span className="tabular-nums">{num(a * 100)} %</span></span><input type="range" min={0} max={0.98} step={0.02} value={a} onChange={(e) => { setSpin(+e.target.value); unlock('optique'); }} className="mt-2 w-full accent-soleil" data-testid="op-spin" /><span className="text-base leading-snug text-papier/80">{L('Plus il tourne vite, plus le gaz approche sans tomber, et plus l’ombre s’aplatit d’un côté.', 'The faster it spins, the closer the gas gets without falling in, and the flatter one side of the shadow.')} {id in SPINS ? (vrai ? L(`Mesure estimée ici : ${num(vrai * 100)} % du maximum.`, `Estimated here: ${num(vrai * 100)}% of the maximum.`) : L('Sa vraie rotation n’est pas connue : montré sans.', 'Its real spin is unknown: shown without any.')) : L('Sa vraie rotation est mal connue : 60 % est une supposition.', 'Its real spin is poorly known: 60% is an assumption.')}</span></label>
      {spin !== null && <button className="mt-2 font-semibold text-soleil underline underline-offset-4" onClick={() => (sfx.click(), setSpin(null))}>{L('Revenir à la valeur d’origine', 'Back to the original value')}</button>}
    </section>, document.body,
  );
}
