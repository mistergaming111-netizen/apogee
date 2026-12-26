import { Dices, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { CAISSES, CRANS, DIODES, ENGIN0, FORCE, hasard, LUEURS, MODULES, nuance, regle, regleEngin, regleTenue, TENUE0, TOILES, useAtelier, VISIERES, type Module, type Cran, type Nuance } from '../lib/atelier';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { isMuted, setMuted, useMixer } from '../lib/mixer';

/** L'atelier : on règle l'engin et les touches pendant que la scène, à côté, change en direct. */
export type Onglet = 'engin' | 'moi' | 'touches';
export const Pastilles = ({ titre, liste, v, mets, id }: { titre: string; liste: Nuance[]; v: string; mets: (id: string) => void; id: string }) => (
  <div role="radiogroup" aria-label={titre} data-testid={`at-${id}`}>
    <p className="flex justify-between gap-3 text-[15px]"><b>{titre}</b><span className="text-papier/75">{nuance(liste, v).nom}</span></p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{liste.map((n) => <button key={n.id} role="radio" aria-checked={n.id === v} aria-label={n.nom} title={n.nom} onClick={() => { sfx.tick(); mets(n.id); }} data-id={n.id} className={`h-9 w-9 rounded-full border-2 ${n.id === v ? 'border-soleil' : 'border-papier/25 hover:border-papier/70'}`} style={{ background: n.c || (n.id === 'blanc' ? '#e6e5e0' : n.id === 'phares' ? 'conic-gradient(#f2f6ff,#ffb24d,#8dffb4,#86b7ff,#b894ff,#f2f6ff)' : 'conic-gradient(#b9682c 0 33%,#dfe2e6 0 66%,#a4a9b1 0)') }} />)}</div>
  </div>
);
const Jauge = ({ titre, k, v, dit }: { titre: string; k: Cran; v: number; dit: string }) => (
  <label className="block text-[15px]"><span className="flex justify-between gap-3"><b>{titre}</b><span className="text-papier/75">{CRANS[v]}{dit && `, ${dit}`}</span></span>
    <input type="range" min={0} max={4} step={1} value={v} onChange={(e) => { sfx.tick(); regleEngin({ [k]: Number(e.target.value) }); }} className="ap-range w-full" style={{ '--v': `${v * 25}%` } as React.CSSProperties} aria-valuetext={CRANS[v]} data-testid={`at-${k}`} /></label>
);
const Touche = ({ k, children }: { k: string[]; children: ReactNode }) => <li className="flex items-center gap-2"><span className="flex w-28 shrink-0 flex-wrap gap-1">{k.map((x) => <kbd key={x} className="grid h-7 min-w-7 place-items-center rounded border border-papier/50 px-1.5 font-sans text-sm font-semibold leading-none">{x}</kbd>)}</span>{children}</li>;

export function Atelier({ onglet, setOnglet, engin, nuit, onClose }: { /** La page sait faire tomber la nuit. */ nuit?: boolean; onglet: Onglet; setOnglet: (o: Onglet) => void; /** Monde de l'engin à régler, vide s'il n'y en a pas ici. */ engin: string; onClose: () => void }) {
  const { engin: e, tenue: t, touche } = useAtelier(); useMixer(); const muet = isMuted(); const lent = engin === 'mars';
  const onglets: [Onglet, string][] = [...(engin ? [['engin', L('Engin', 'Vehicle')] as [Onglet, string]] : []), ['moi', L('Combinaison', 'Suit')], ['touches', L('Touches', 'Keys')]];
  return (
    <section className="ap-dock absolute inset-x-2 bottom-2 z-30 !block max-h-[50%] overflow-y-auto !p-3 sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-20 sm:max-h-[calc(100%-6.5rem)] sm:w-[21rem]" aria-label={L('Atelier', 'Workshop')} data-testid="atelier">
      <div className="flex items-center gap-1" role="tablist">{onglets.map(([k, n]) => <button key={k} role="tab" aria-selected={k === onglet} className={`rounded px-2.5 py-1.5 text-[15px] font-semibold ${k === onglet ? 'bg-papier text-nuit' : 'hover:bg-papier/15'}`} onClick={() => { sfx.click(); setOnglet(k); }} data-testid={`at-onglet-${k}`}>{n}</button>)}<button className="ap-puce ml-auto !px-2" onClick={onClose} aria-label={L('Fermer l’atelier', 'Close the workshop')} data-testid="at-fin"><X className="h-5 w-5" /></button></div>
      {onglet === 'engin' && engin && <div className="mt-3 space-y-2.5">
        <Pastilles id="caisse" titre={L('Carrosserie', 'Bodywork')} liste={CAISSES} v={e.caisse} mets={(caisse) => regleEngin({ caisse })} />
        <Pastilles id="chassis" titre={L('Châssis', 'Chassis')} liste={CAISSES} v={e.chassis} mets={(chassis) => regleEngin({ chassis })} />
        <Pastilles id="phares" titre={L('Phares', 'Headlights')} liste={LUEURS} v={e.phares} mets={(phares) => regleEngin({ phares })} />
        <Jauge k="vitesse" v={e.vitesse} titre={L('Vitesse', 'Speed')} dit="" />
        <Jauge k="prise" v={e.prise} titre={L('Adhérence et suspension', 'Grip and suspension')} dit="" />
        <Jauge k="portee" v={e.portee} titre={L('Portée des phares', 'Headlight range')} dit="" />
        <Jauge k="boost" v={e.boost} titre={L('Réserve de boost', 'Boost reserve')} dit={`${FORCE.boost[e.boost].toLocaleString(L('fr', 'en'))} s`} />
        <p className="text-sm leading-snug text-papier/75">{lent ? L('Au cran « D’origine », Curiosity roule comme le vrai, soixante fois accéléré.', 'On “Original”, Curiosity drives like the real one, sped up sixty times.') : L('Au cran « D’origine », la jeep a la masse, la puissance et l’adhérence de celle d’Apollo 17.', 'On “Original”, the rover has the mass, power and grip of the Apollo 17 one.')}</p>
        <button className="ap-puce" onClick={() => { sfx.click(); regleEngin(ENGIN0); }} data-testid="at-engin-zero"><RotateCcw className="h-5 w-5" /> {L('Réinitialiser', 'Reset')}</button>
      </div>}
      {onglet === 'moi' && <div className="mt-3 space-y-3">
        <Pastilles id="toile" titre={L('Combinaison', 'Suit')} liste={TOILES} v={t.toile} mets={(toile) => regleTenue({ toile })} />
        <Pastilles id="second" titre={L('Casque, sac et poches', 'Helmet, pack and pockets')} liste={TOILES} v={t.second} mets={(second) => regleTenue({ second })} />
        <Pastilles id="visiere" titre={L('Visière', 'Visor')} liste={VISIERES} v={t.visiere} mets={(visiere) => regleTenue({ visiere })} />
        <Pastilles id="led" titre={L('Diodes', 'LEDs')} liste={DIODES} v={t.led} mets={(led) => regleTenue({ led })} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={L('Modules', 'Modules')}>{(Object.keys(MODULES) as Module[]).map((k) => <button key={k} className="ap-puce border border-papier/20" aria-pressed={t[k]} onClick={() => { sfx.click(); regleTenue({ [k]: !t[k] }); }} data-testid={`at-${k}`}>{MODULES[k]}</button>)}</div>
        {!t.plss && <p className="text-sm leading-snug text-papier/75">{L('Sans le grand sac, il reste un module compact : il faut bien respirer.', 'Without the big pack, a compact unit stays on: you still need to breathe.')}</p>}
        <div className="flex flex-wrap gap-1.5"><button className="ap-puce" onClick={() => { sfx.click(); hasard(); }} data-testid="at-hasard"><Dices className="h-5 w-5" /> {L('Aléatoire', 'Random')}</button><button className="ap-puce" onClick={() => { sfx.click(); regleTenue(TENUE0); }} data-testid="at-tenue-zero"><RotateCcw className="h-5 w-5" /> {L('Réinitialiser', 'Reset')}</button></div>
      </div>}
      {onglet === 'touches' && <div className="mt-3 space-y-3.5 text-[15px]">
        <div className="flex items-center gap-2"><b className="mr-auto">{L('Monter et descendre', 'Get in and out')}</b>{(['e', 'f'] as const).map((k) => <button key={k} className="ap-puce !px-3.5" aria-pressed={k === touche} onClick={() => { sfx.click(); regle({ touche: k }); }} data-testid={`at-touche-${k}`}>{k.toUpperCase()}</button>)}</div>
        <ul className="space-y-1.5">
          <Touche k={[L('ZQSD', 'WASD')]}>{L('marcher, conduire', 'walk, drive')}</Touche><Touche k={[L('Maj', 'Shift')]}>{L('courir, boost', 'run, boost')}</Touche><Touche k={[L('Espace', 'Space')]}>{L('sauter, freiner', 'jump, brake')}</Touche>
          {engin && <><Touche k={['V']}>{L('vue du siège', 'seat view')}</Touche><Touche k={['R']}>{L('rappeler l’engin', 'call the vehicle')}</Touche></>}<Touche k={['L']}>{L('lampe, phares', 'lamp, headlights')}</Touche><Touche k={['C']}>{L('carte', 'map')}</Touche><Touche k={['H']}>{L('masquer l’interface', 'hide the interface')}</Touche>{nuit && <Touche k={['N']}>{L('nuit et jour', 'night and day')}</Touche>}<Touche k={['T']}>{L('atelier', 'workshop')}</Touche>
        </ul>
        <button className="ap-puce" aria-pressed={muet} onClick={() => { setMuted(!muet); if (muet) sfx.click(); }} data-testid="at-son">{muet ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} {muet ? L('Son coupé', 'Sound off') : L('Son activé', 'Sound on')}</button>
      </div>}
    </section>
  );
}
