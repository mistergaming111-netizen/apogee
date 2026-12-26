import { Dices, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { ANTENNES, BANDES, CAISSES, choisis, COUPES, DIODES, dispo, ENGIN0, hasard, KITS, LUEURS, LUMIERES, MODULES, nuance, ORGANES, regle, regleEngin, regleTenue, RUBANS, SACS, TENUE0, TOILES, useAtelier, VISIERES, type Monde, type Niveau, type Nuance, type Option } from '../lib/atelier';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { isMuted, setMuted, useMixer } from '../lib/mixer';

/** L'atelier : on règle l'engin et les touches pendant que la scène, à côté, change en direct. */
export type Onglet = 'engin' | 'moi' | 'touches';
export const Pastilles = ({ titre, liste, v, mets, id }: { titre: string; liste: Nuance[]; v: string; mets: (id: string) => void; id: string }) => (
  <div role="radiogroup" aria-label={titre} data-testid={`at-${id}`}>
    <p className="flex justify-between gap-3 text-[15px]"><b>{titre}</b><span className="text-papier/75">{nuance(liste, v).nom}</span></p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{liste.map((n) => <button key={n.id} role="radio" aria-checked={n.id === v} aria-label={n.nom} title={n.nom} onClick={() => { sfx.tick(); mets(n.id); }} data-id={n.id} className={`h-9 w-9 rounded-full border-2 ${n.id === v ? 'border-soleil' : 'border-papier/25 hover:border-papier/70'}`} style={{ background: n.c || (n.id === 'blanc' ? '#e6e5e0' : n.id === 'rouge' ? '#b8202c' : n.id === 'phares' ? 'conic-gradient(#f2f6ff,#ffb24d,#8dffb4,#86b7ff,#b894ff,#f2f6ff)' : 'conic-gradient(#b9682c 0 33%,#dfe2e6 0 66%,#a4a9b1 0)') }} />)}</div>
  </div>
);
/** Un choix parmi quelques formes, écrites en toutes lettres. */
const Choix = <K extends string>({ titre, liste, v, mets, id }: { titre: string; liste: Option<K>[]; v: K; mets: (id: K) => void; id: string }) => (
  <div role="radiogroup" aria-label={titre} data-testid={`at-${id}`}><p className="text-[15px] font-bold">{titre}</p><div className="mt-1.5 flex flex-wrap gap-1.5">{liste.map((n) => <button key={n.id} role="radio" aria-checked={n.id === v} aria-pressed={n.id === v} title={n.dit} data-id={n.id} className="ap-puce border border-papier/20" onClick={() => { sfx.click(); mets(n.id); }}>{n.nom}</button>)}</div>{liste.find((n) => n.id === v)?.dit && <p className="mt-1 text-sm leading-snug text-papier/75">{liste.find((n) => n.id === v)!.dit}</p>}</div>
);
const Touche = ({ k, children }: { k: string[]; children: ReactNode }) => <li className="flex items-center gap-2"><span className="flex w-28 shrink-0 flex-wrap gap-1">{k.map((x) => <kbd key={x} className="grid h-7 min-w-7 place-items-center rounded border border-papier/50 px-1.5 font-sans text-sm font-semibold leading-none">{x}</kbd>)}</span>{children}</li>;

export function Atelier({ onglet, setOnglet, engin, nuit, onClose }: { /** La page sait faire tomber la nuit. */ nuit?: boolean; onglet: Onglet; setOnglet: (o: Onglet) => void; /** Monde de l'engin à régler, vide s'il n'y en a pas ici. */ engin: string; onClose: () => void }) {
  const { garage, engins, tenue: t, touche } = useAtelier(); const monde: Monde = engin === 'mars' ? 'mars' : 'lune'; const modele = garage[monde]; const e = engins[modele]; useMixer(); const muet = isMuted();
  const onglets: [Onglet, string][] = [...(engin ? [['engin', L('Engin', 'Vehicle')] as [Onglet, string]] : []), ['moi', L('Combinaison', 'Suit')], ['touches', L('Touches', 'Keys')]];
  return (
    <section className="ap-dock absolute inset-x-2 bottom-2 z-30 !block max-h-[50%] overflow-y-auto !p-3 sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-20 sm:max-h-[calc(100%-6.5rem)] sm:w-[21rem]" aria-label={L('Atelier', 'Workshop')} data-testid="atelier">
      <div className="flex items-center gap-1" role="tablist">{onglets.map(([k, n]) => <button key={k} role="tab" aria-selected={k === onglet} className={`rounded px-2.5 py-1.5 text-[15px] font-semibold ${k === onglet ? 'bg-papier text-nuit' : 'hover:bg-papier/15'}`} onClick={() => { sfx.click(); setOnglet(k); }} data-testid={`at-onglet-${k}`}>{n}</button>)}<button className="ap-puce ml-auto !px-2" onClick={onClose} aria-label={L('Fermer l’atelier', 'Close the workshop')} data-testid="at-fin"><X className="h-5 w-5" /></button></div>
      {onglet === 'engin' && engin && <div className="mt-3 space-y-2.5">
        <Choix id="modele" titre={L('Engin', 'Vehicle')} liste={dispo(monde)} v={modele} mets={(m) => choisis(monde, m)} />
        <Pastilles id="caisse" titre={L('Carrosserie', 'Bodywork')} liste={CAISSES} v={e.caisse} mets={(caisse) => regleEngin(modele, { caisse })} />
        <Pastilles id="chassis" titre={L('Châssis', 'Chassis')} liste={CAISSES} v={e.chassis} mets={(chassis) => regleEngin(modele, { chassis })} />
        <Pastilles id="phares" titre={L('Lampes et LED', 'Lights and LEDs')} liste={LUEURS} v={e.phares} mets={(phares) => regleEngin(modele, { phares })} />
        <Choix id="kit" titre={L('Kit de châssis', 'Chassis kit')} liste={KITS} v={e.kit} mets={(kit) => regleEngin(modele, { kit })} />
        {ORGANES.map((o) => <Choix key={o.id} id={o.id} titre={o.nom} liste={o.dit.map((dit, i) => ({ id: String(i + 1), nom: `${L('Niveau', 'Level')} ${i + 1}`, dit }))} v={String(e[o.id])} mets={(n) => regleEngin(modele, { [o.id]: Number(n) as Niveau })} />)}
        <button className="ap-puce" onClick={() => { sfx.click(); regleEngin(modele, ENGIN0); }} data-testid="at-engin-zero"><RotateCcw className="h-5 w-5" /> {L('Réinitialiser', 'Reset')}</button>
      </div>}
      {onglet === 'moi' && <div className="mt-3 space-y-3">
        <Choix id="coupe" titre={L('Coupe', 'Cut')} liste={COUPES} v={t.coupe} mets={(coupe) => regleTenue({ coupe })} />
        <Pastilles id="toile" titre={L('Combinaison', 'Suit')} liste={TOILES} v={t.toile} mets={(toile) => regleTenue({ toile })} />
        <Pastilles id="second" titre={L('Casque, sac et poches', 'Helmet, pack and pockets')} liste={TOILES} v={t.second} mets={(second) => regleTenue({ second })} />
        <Pastilles id="visiere" titre={L('Visière', 'Visor')} liste={VISIERES} v={t.visiere} mets={(visiere) => regleTenue({ visiere })} />
        <Pastilles id="led" titre={L('Diodes', 'LEDs')} liste={DIODES} v={t.led} mets={(led) => regleTenue({ led })} />
        <Choix id="lumiere" titre={L('Style des diodes', 'LED style')} liste={LUMIERES} v={t.lumiere} mets={(lumiere) => regleTenue({ lumiere })} />
        <Choix id="bande" titre={L('Bandes', 'Stripes')} liste={BANDES} v={t.bande} mets={(bande) => regleTenue({ bande })} />
        <Pastilles id="ruban" titre={L('Couleur des bandes', 'Stripe colour')} liste={RUBANS} v={t.ruban} mets={(ruban) => regleTenue({ ruban })} />
        <Choix id="dos" titre={L('Sac de survie', 'Life-support pack')} liste={SACS} v={t.dos} mets={(dos) => regleTenue({ dos })} />
        <Choix id="antenne" titre={L('Antenne', 'Antenna')} liste={ANTENNES} v={t.antenne} mets={(antenne) => regleTenue({ antenne })} />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={L('Modules', 'Modules')}>{MODULES.map(({ id, nom }) => <button key={id} className="ap-puce border border-papier/20" aria-pressed={t[id]} onClick={() => { sfx.click(); regleTenue({ [id]: !t[id] }); }} data-testid={`at-${id}`}>{nom}</button>)}</div>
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
