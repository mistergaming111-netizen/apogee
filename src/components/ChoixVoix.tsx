import { Play } from 'lucide-react';
import { L } from '../lib/i18n';
import { dire, naturelleDispo, POIDS, setQui, useParleur, VOIX } from '../lib/voix';

const ESSAI = L('Regarde bien ! Sur Mars, le coucher de Soleil est bleu, et le plus grand volcan est deux fois et demie plus haut que l’Everest.', 'Look at this! On Mars, sunsets are blue, and the tallest volcano is two and a half times as high as Everest.');
/** Choix de la voix qui lit les visites. Chaque voix s'écoute avant d'être gardée. */
export function ChoixVoix({ apres }: { apres?: () => void }) {
  const { qui, part, panne } = useParleur(); const liste = VOIX.filter((v) => naturelleDispo || v.id === 'systeme');
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">{liste.map((v) => (
        <button key={v.id} aria-pressed={qui === v.id} onClick={() => { setQui(v.id); dire(ESSAI, () => undefined, v.id); apres?.(); }} className={`flex items-center gap-3 rounded-2xl border-2 px-3 py-2.5 text-left text-lg font-bold leading-tight ${qui === v.id ? 'border-soleil bg-soleil text-nuit' : 'border-encre-3 hover:border-encre'}`} data-testid={`voix-${v.id}`}><Play className="h-5 w-5 shrink-0" />{v.nom}</button>
      ))}</div>
      <p className="mt-2 text-base leading-snug text-encre-2" role="status">{part >= 0.995 ? L('La voix se prépare.', 'The voice is getting ready.') : part >= 0 ? L(`Téléchargement de la voix : ${Math.round(part * 100)} %. Elle parlera dès que c’est prêt.`, `Downloading the voice: ${Math.round(part * 100)}%. It will speak as soon as it is ready.`) : panne ? L('La voix naturelle n’a pas pu se charger. La voix de l’appareil la remplace.', 'The natural voice could not load. The device voice takes over.') : L(`Les quatre premières sont des voix de synthèse calculées sur ton appareil. Elles demandent un téléchargement de ${POIDS} Mo, une seule fois. Modèle : Supertonic 2, de Supertone.`, `The first four are synthetic voices computed on your device. They need a one-time ${POIDS} MB download. Model: Supertonic 2, by Supertone.`)}</p>
    </div>
  );
}
