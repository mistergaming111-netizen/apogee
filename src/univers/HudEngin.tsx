import { Eye, Flashlight, LocateFixed, RotateCcw } from 'lucide-react';
import { accelere, enginDit, useAtelier, type Modele, type Monde } from '../lib/atelier';
import { L } from '../lib/i18n';
import { num } from '../lib/unites';

/** Ce que la vue 3D raconte à l'interface : à pied ou aux commandes, et ce qu'il y a à portée. */
export interface EtatEngin { conduit: boolean; /** À portée de main. */ proche: boolean; /** Assez loin pour vouloir l'appeler. */ loin: boolean; kmh: number; pente: number; phares: boolean; siege: boolean; perdu: boolean; /** Énergie du boost, de 0 à 1. */ boost: number; /** Un hélicoptère attend ici, pas un rover. */ helico?: boolean }
/** Ce que l'interface peut demander à la vue 3D. */
export interface GesteEngin { bascule: () => void; rappelle: () => void; siege: () => void; phares: () => void; redresse: () => void }
/** Le nom de l'engin choisi sur ce monde, à mettre au milieu d'une phrase. */
export const useEngin = (monde: string): Modele => useAtelier().garage[(monde === 'mars' ? 'mars' : 'lune') satisfies Monde];
export const NomEngin = ({ id }: { id: string }) => <>{enginDit(useEngin(id)).le}</>;
/** « [E] Monter » : la touche, et un vrai bouton pour les écrans tactiles. */
export function Invite({ touche, dit, onClick }: { touche: string; dit: string; onClick: () => void }) {
  return <button className="ap-puce absolute bottom-[51%] right-4 z-10 sm:bottom-36 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 !px-3.5 !py-2 !text-base" onClick={onClick} data-testid="engin-invite"><kbd className="grid h-7 min-w-7 place-items-center rounded border border-papier/60 px-1.5 font-sans text-sm font-bold leading-none">{touche.toUpperCase()}</kbd> {dit}</button>;
}
/** La réserve de boost, qui se vide et se recharge. */
export const Boost = ({ v }: { v: number }) => <div className="flex items-center gap-2" role="meter" aria-label={L('Réserve de boost', 'Boost reserve')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} data-testid="engin-boost"><span>Boost</span><span className="block h-1.5 w-24 overflow-hidden rounded-full bg-papier/25"><span className={`block h-full origin-left rounded-full transition-transform duration-150 ${v < 0.25 ? 'bg-papier' : 'bg-soleil'}`} style={{ transform: `scaleX(${v})` }} /></span></div>;
/** Le tableau de bord, réduit à l'essentiel. */
export function Bord({ id, etat, geste }: { id: string; etat: EtatEngin; geste: GesteEngin }) {
  const x = accelere(useEngin(id));
  return (
    <div className="mt-2" data-testid="engin-bord">
      {etat.perdu && <div className="pointer-events-auto mb-3 flex flex-wrap items-center gap-3 text-lg"><b>{L('Le rover s’est retourné.', 'The rover has tipped over.')}</b><button className="ap-btn !px-4 !py-2 !text-base" onClick={geste.redresse} data-testid="engin-redresse"><RotateCcw className="h-5 w-5" /> {L('Le remettre sur ses roues', 'Put it back on its wheels')}</button></div>}
      <div className="flex flex-wrap items-end gap-x-5 gap-y-1 text-base [text-shadow:0_1px_4px_#000]">
        <p className="leading-none"><b className="text-4xl font-bold tabular-nums" data-testid="engin-v">{num(etat.kmh / x, x > 1 ? 2 : 0)}</b> km/h</p><p className="tabular-nums">{L('Pente', 'Slope')} {num(etat.pente)}°</p><Boost v={etat.boost} />{x > 1 && <p className="text-papier/75">{L(`Temps accéléré ${x} fois`, `Time runs ${x} times faster`)}</p>}
      </div>
    </div>
  );
}
export const BoutonsEngin = ({ etat, geste }: { etat: EtatEngin; geste: GesteEngin }) => <>
  <button className="ap-puce" aria-pressed={etat.phares} onClick={geste.phares} data-testid="engin-phares"><Flashlight className="h-5 w-5" /> {L('Phares', 'Headlights')}</button>
  <button className="ap-puce" aria-pressed={etat.siege} onClick={geste.siege} data-testid="engin-siege"><Eye className="h-5 w-5" /> {L('Vue du siège', 'Seat view')}</button>
</>;
export const BoutonRappel = ({ id, geste }: { id: string; geste: GesteEngin }) => <button className="ap-puce" onClick={geste.rappelle} data-testid="engin-rappel"><LocateFixed className="h-5 w-5" /> {L('Rappeler', 'Call')} <NomEngin id={id} /></button>;
