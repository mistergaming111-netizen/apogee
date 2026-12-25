import { AudioLines } from 'lucide-react';
import { useState } from 'react';
import { ChoixVoix } from '../components/ChoixVoix';
import { Modal } from '../components/ui';
import { L } from '../lib/i18n';
import { setVoix, taire, useParleur, voixDispo } from '../lib/voix';

/** Bouton « Écouter » : une voix lit la visite. La première fois, on choisit laquelle. */
export function Ecouter() {
  const { on, qui, part } = useParleur(); const [choix, setChoix] = useState(false);
  if (!voixDispo) return null;
  return <>
    <button className={`!px-2.5 !py-1.5 !text-base ${on ? 'ap-btn' : 'ap-ghost'}`} aria-pressed={on} onClick={() => (on ? setVoix(false) : qui ? setVoix(true) : setChoix(true))} data-testid="u-voix"><AudioLines className="h-5 w-5" /> {on && part >= 0 ? L(`Voix : ${Math.min(99, Math.round(part * 100))} %`, `Voice: ${Math.min(99, Math.round(part * 100))}%`) : on ? L('Couper la voix', 'Stop voice') : L('Écouter', 'Listen')}</button>
    <Modal open={choix} onClose={() => { taire(); setChoix(false); }} title={L('Quelle voix lit la visite ?', 'Which voice reads the tour?')}>
      <ChoixVoix />
      <button className="ap-btn mt-4 w-full" disabled={!qui} onClick={() => { taire(); setChoix(false); setVoix(true); }} data-testid="voix-ok">{L('Lancer la visite avec cette voix', 'Start the tour with this voice')}</button>
      <p className="mt-3 text-base text-encre-2">{L('Tu peux en changer dans Réglages.', 'You can change it in Settings.')}</p>
    </Modal>
  </>;
}
