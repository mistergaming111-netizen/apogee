import { Check, Dices, Lock, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { CURIOSITY, enginDit, regle, useAtelier, useReel, type Monde, type Vue } from '../lib/atelier';
import { sfx } from '../lib/audio';
import { ACCESSOIRES, achete, apercu, equipe, hasard, parc, possede, pourEngin, prix, rayon, statut, TENUE, zeroEngin, zeroTenue, type Article, type Groupe, type Statut } from '../lib/garage';
import { L } from '../lib/i18n';
import { isMuted, setMuted, useMixer } from '../lib/mixer';
import { eclats, useStore } from '../lib/storage';
import { num } from '../lib/unites';
import { Price } from './ui';

/** L'atelier : boutique, garage et combinaison. On essaie avant d'acheter, et la scène à côté change en direct. */
export type Onglet = 'boutique' | 'engin' | 'moi' | 'touches';
const DIT: Record<Statut, string> = { verrouille: L('Verrouillé', 'Locked'), achetable: L('Acheter', 'Buy'), acquis: L('Équiper', 'Equip'), equipe: L('Équipé', 'Equipped') };
type Clic = (a: Article) => void;
interface Rang { titre: string; id: string; l: Article[]; choix: string; clic: Clic }

/** Le statut, écrit et jamais seulement coloré. */
function Etat({ a, serre }: { a: Article; /** Place comptée : le prix passe à la ligne. */ serre?: boolean }) {
  const s = statut(a); if (s === 'equipe') return <span className="inline-flex items-center gap-1 text-soleil"><Check className="h-4 w-4" aria-hidden />{DIT[s]}</span>; if (s === 'acquis') return <span className="text-papier/75">{DIT[s]}</span>;
  return <span className={`inline-flex items-center ${serre ? 'flex-col' : 'gap-1.5'} ${s === 'verrouille' ? 'text-papier/70' : ''}`}><span className="inline-flex items-center gap-1">{s === 'verrouille' && <Lock className="h-3.5 w-3.5" aria-hidden />}{DIT[s]}</span><Price n={prix(a.cle)} /></span>;
}
const fond = (a: Article) => a.c || (a.id.endsWith(':phares') ? 'conic-gradient(#f2f6ff,#ffb24d,#8dffb4,#86b7ff,#b894ff,#f2f6ff)' : a.id === 'ruban:rouge' ? '#b8202c' : a.id.endsWith(':origine') ? 'conic-gradient(#b9682c 0 33%,#dfe2e6 0 66%,#a4a9b1 0)' : '#e6e5e0');
/** Des couleurs : un cadenas sur celles qu'il faut acheter, une coche sur celle qui est portée. */
function Pastilles({ titre, id, l, choix, clic }: Rang) {
  const r = useReel(); const montre = l.find((a) => a.id === choix) ?? l.find((a) => a.porte(r)) ?? l[0];
  return (
    <div role="radiogroup" aria-label={titre} data-testid={`at-${id}`}>
      <p className="flex flex-wrap justify-between gap-x-3 text-[15px]"><b>{titre}</b><span className="text-papier/80">{montre.nom}</span></p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">{l.map((a) => { const mien = possede(a.cle); const porte = a.porte(r); const s = statut(a); return (
        <button key={a.id} role="radio" aria-checked={porte} aria-label={`${a.nom}, ${DIT[s]}${mien ? '' : ` ${prix(a.cle)} ${L('éclats', 'sparks')}`}`} title={`${a.nom} : ${DIT[s]}${mien ? '' : ` (${prix(a.cle)})`}`} data-id={a.id} onClick={() => clic(a)} className={`relative grid h-9 w-9 place-items-center rounded-full border-2 ${a.id === choix ? 'border-papier ring-2 ring-soleil' : porte ? 'border-soleil' : 'border-papier/25 hover:border-papier/70'}`} style={{ background: fond(a) }}>
          {(porte || !mien) && <span className="grid h-5 w-5 place-items-center rounded-full bg-black/75 text-papier">{porte ? <Check className="h-3.5 w-3.5" /> : <Lock className="h-3 w-3" />}</span>}
        </button>); })}</div>
    </div>
  );
}
/** Des formes, en toutes lettres, chacune avec son statut. */
function Lignes({ titre, id, l, choix, clic }: Rang) {
  const r = useReel(); return (
    <div role="group" aria-label={titre} data-testid={`at-${id}`}><p className="text-[15px] font-bold">{titre}</p>
      <ul className="mt-1.5 space-y-1">{l.map((a) => <li key={a.id}><button aria-pressed={a.porte(r)} data-id={a.id} onClick={() => clic(a)} className={`flex w-full items-center gap-3 rounded border px-2.5 py-1.5 text-left text-[15px] leading-tight ${a.id === choix ? 'border-soleil bg-papier/15' : 'border-papier/15 hover:border-papier/50'}`}><span className="min-w-0 flex-1"><span className="font-semibold">{a.nom}</span>{a.dit && <span className="block text-sm text-papier/75">{a.dit}</span>}</span><span className="shrink-0 text-sm font-semibold"><Etat a={a} /></span></button></li>)}</ul>
    </div>
  );
}
/** Un organe : trois niveaux qui s'achètent dans l'ordre. */
function Organe({ nom, l, choix, clic, id }: { nom: string; l: Article[]; choix: string; clic: Clic; id: string }) {
  const r = useReel(); const montre = l.find((a) => a.id === choix) ?? l.find((a) => a.porte(r)) ?? l[0];
  return (
    <div role="radiogroup" aria-label={nom} data-testid={`at-${id}`}><p className="text-[15px] font-bold">{nom}</p>
      <div className="mt-1.5 grid grid-cols-3 gap-1">{l.map((a, i) => <button key={a.id} role="radio" aria-checked={a.porte(r)} data-id={a.id} onClick={() => clic(a)} className={`rounded border px-1.5 py-1.5 text-center leading-tight ${a.id === choix ? 'border-soleil bg-papier/15' : a.porte(r) ? 'border-soleil' : 'border-papier/15 hover:border-papier/50'}`}><span className="block text-[15px] font-semibold">{L('Niveau', 'Level')} {i + 1}</span><span className="mt-0.5 flex flex-wrap justify-center text-[13px] font-semibold"><Etat a={a} serre /></span></button>)}</div>
      <p className="mt-1 text-sm leading-snug text-papier/75">{montre.dit}</p>
    </div>
  );
}
const Note = ({ nom, n }: { nom: string; n: number }) => <div className="flex items-center gap-2 text-sm"><span className="w-24 shrink-0">{nom}</span><span className="block h-1.5 flex-1 overflow-hidden rounded-full bg-papier/20" role="meter" aria-label={nom} aria-valuemin={0} aria-valuemax={10} aria-valuenow={n}><span className="block h-full rounded-full bg-soleil" style={{ width: `${n * 10}%` }} /></span></div>;
const Touche = ({ k, children }: { k: string[]; children: ReactNode }) => <li className="flex items-center gap-2"><span className="flex w-28 shrink-0 flex-wrap gap-1">{k.map((x) => <kbd key={x} className="grid h-7 min-w-7 place-items-center rounded border border-papier/50 px-1.5 font-sans text-sm font-semibold leading-none">{x}</kbd>)}</span>{children}</li>;
const RAYONS: [Groupe, string][] = [['engins', L('Engins', 'Vehicles')], ['organes', L('Améliorations', 'Upgrades')], ['peintures', L('Peintures', 'Paint')], ['combinaison', L('Combinaison', 'Suit')]];

export function Atelier({ onglet, setOnglet, engin, nuit, vue, onClose }: { /** La page sait faire tomber la nuit. */ nuit?: boolean; onglet: Onglet; setOnglet: (o: Onglet) => void; /** Monde de l'engin à régler, vide s'il n'y en a pas ici. */ engin: string; /** Demande à la scène de montrer l'engin, la personne, ou rien de spécial. */ vue: (quoi: Vue) => void; onClose: () => void }) {
  const { touche, garage } = useAtelier(); const r = useReel(); useStore(); useMixer(); const muet = isMuted(); const monde: Monde = engin === 'mars' ? 'mars' : 'lune';
  // On règle l'engin à l'essai s'il y en a un : ses propres organes s'affichent, mais rien ne s'achète avant lui.
  const modele = r.garage[monde]; const [essai, setEssai] = useState<Article | null>(null); const [refus, setRefus] = useState(false); const [groupe, setGroupe] = useState<Groupe>(engin ? 'engins' : 'combinaison');
  const quitte = () => { apercu(null); setEssai(null); setRefus(false); }; useEffect(() => () => apercu(null), []);
  const cible: Vue = essai?.vue ?? (onglet === 'engin' ? 'engin' : onglet === 'moi' ? 'moi' : onglet === 'boutique' ? (groupe === 'combinaison' ? 'moi' : 'engin') : ''); const voit: Vue = (cible === 'engin' || cible === 'arriere') && !engin ? 'moi' : cible; useEffect(() => { vue(voit); }, [voit]); useEffect(() => () => vue(''), []);
  const clic: Clic = (a) => { setRefus(false); if (possede(a.cle)) { sfx.equipe(); setEssai(null); equipe(a); return; } if (essai?.id === a.id) { sfx.tick(); quitte(); return; } sfx.tick(); setEssai(a); apercu(a); };
  const paie = () => { if (!essai) return; if (achete(essai)) { sfx.cash(); setEssai(null); setRefus(false); } else { sfx.wrong(); setRefus(true); } };
  const va = (o: Onglet) => { sfx.click(); quitte(); setOnglet(o); }; const choix = essai?.id ?? ''; const st = essai && statut(essai, r); const manque = essai ? prix(essai.cle) - eclats() : 0; const m = pourEngin(modele); const fiche = enginDit(garage[monde]);
  const onglets: [Onglet, string][] = [['boutique', L('Boutique', 'Shop')], ...(engin ? [['engin', L('Garage', 'Garage')] as [Onglet, string]] : []), ['moi', L('Combinaison', 'Suit')], ['touches', L('Touches', 'Keys')]]; const rang = { choix, clic };
  return (
    <section className="ap-dock absolute inset-x-2 bottom-2 z-30 !flex max-h-[54%] !flex-col !flex-nowrap !items-stretch !gap-0 !p-0 sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-20 sm:max-h-[calc(100%-6.5rem)] sm:w-[23rem]" aria-label={L('Atelier', 'Workshop')} data-testid="atelier">
      <header className="shrink-0 border-b border-papier/15 p-3 pb-2">
        <div className="flex items-center gap-2"><b className="text-lg">{L('Atelier', 'Workshop')}</b><span className="ml-auto text-lg" title={L('Tes éclats', 'Your sparks')} data-testid="at-bourse"><span className="sr-only">{L('Éclats', 'Sparks')} </span><Price n={eclats()} className="text-soleil" /></span><button className="ap-puce !px-2" onClick={onClose} aria-label={L('Fermer l’atelier', 'Close the workshop')} data-testid="at-fin"><X className="h-5 w-5" /></button></div>
        <div className="mt-1.5 flex flex-wrap gap-1" role="tablist">{onglets.map(([k, n]) => <button key={k} role="tab" aria-selected={k === onglet} className={`rounded px-2 py-1.5 text-[15px] font-semibold ${k === onglet ? 'bg-papier text-nuit' : 'hover:bg-papier/15'}`} onClick={() => va(k)} data-testid={`at-onglet-${k}`}>{n}</button>)}</div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {onglet === 'boutique' && <div className="space-y-3">
          <div className="flex flex-wrap gap-1" role="group" aria-label={L('Rayon', 'Section')}>{RAYONS.filter(([k]) => engin || k === 'combinaison').map(([k, n]) => <button key={k} className="ap-puce border border-papier/20" aria-pressed={k === groupe} onClick={() => { sfx.click(); quitte(); setGroupe(k); }} data-testid={`at-rayon-${k}`}>{n}</button>)}</div>
          {groupe === 'organes' && <p className="text-sm text-papier/75">{L('Pour l’engin équipé :', 'For the equipped vehicle:')} <b>{enginDit(modele).nom}</b></p>}
          <Lignes {...rang} id="rayon" titre={RAYONS.find(([k]) => k === groupe)![1]} l={[...rayon(monde, modele, groupe)].sort((a, b) => Number(possede(a.cle)) - Number(possede(b.cle)))} />
        </div>}
        {onglet === 'engin' && engin && <div className="space-y-3.5">
          <Lignes {...rang} id="modele" titre={monde === 'mars' ? L('La mission et les cinq engins', 'The mission and the five vehicles') : L('Les cinq engins', 'The five vehicles')} l={parc(monde).map((a) => ({ ...a, dit: undefined }))} />
          <div className="space-y-1.5" data-testid="at-fiche"><p className="text-sm leading-snug text-papier/80">{fiche.dit}</p>{fiche.id !== CURIOSITY.id && <><Note nom={L('Vitesse', 'Speed')} n={fiche.notes.vitesse} /><Note nom={L('Reprise', 'Pickup')} n={fiche.notes.reprise} /><Note nom={L('Adhérence', 'Grip')} n={fiche.notes.prise} /><Note nom={L('Suspension', 'Suspension')} n={fiche.notes.confort} /></>}</div>
          {essai?.id.startsWith('engin:') ? <p className="text-sm text-papier/75">{L('Achète cet engin pour le régler.', 'Buy this vehicle to tune it.')}</p> : <>
            {m.organes.map((o) => <Organe key={o.id} id={o.id} nom={o.nom} l={o.niveaux} choix={choix} clic={clic} />)}
            <Lignes {...rang} id="kit" titre={L('Kit de châssis', 'Chassis kit')} l={m.kit} /><Pastilles {...rang} id="caisse" titre={L('Carrosserie', 'Bodywork')} l={m.caisse} /><Pastilles {...rang} id="chassis" titre={L('Châssis', 'Chassis')} l={m.chassis} /><Pastilles {...rang} id="phares" titre={L('Lampes et LED', 'Lights and LEDs')} l={m.phares} />
            <button className="ap-puce" onClick={() => { sfx.click(); quitte(); zeroEngin(modele); }} title={L('Tes achats restent acquis.', 'You keep what you bought.')} data-testid="at-engin-zero"><RotateCcw className="h-5 w-5" /> {L('Réinitialiser les choix', 'Reset choices')}</button></>}
        </div>}
        {onglet === 'moi' && <div className="space-y-3.5">
          <Lignes {...rang} id="coupe" titre={L('Coupe', 'Cut')} l={TENUE.coupe} /><Pastilles {...rang} id="toile" titre={L('Toile', 'Fabric')} l={TENUE.toile} /><Pastilles {...rang} id="second" titre={L('Casque, sac et plaques', 'Helmet, pack and plates')} l={TENUE.second} /><Pastilles {...rang} id="visiere" titre={L('Visière', 'Visor')} l={TENUE.visiere} />
          <Lignes {...rang} id="dos" titre={L('Sac de survie', 'Life-support pack')} l={TENUE.dos} /><Lignes {...rang} id="antenne" titre={L('Antenne', 'Antenna')} l={TENUE.antenne} /><Lignes {...rang} id="modules" titre={L('Modules', 'Modules')} l={ACCESSOIRES} />
          <Lignes {...rang} id="bande" titre={L('Bandes', 'Stripes')} l={TENUE.bande} /><Pastilles {...rang} id="ruban" titre={L('Couleur des bandes', 'Stripe colour')} l={TENUE.ruban} /><Lignes {...rang} id="lumiere" titre={L('Style des LED', 'LED style')} l={TENUE.lumiere} /><Pastilles {...rang} id="led" titre={L('Couleur des LED', 'LED colour')} l={TENUE.led} />
          <div className="flex flex-wrap gap-1.5"><button className="ap-puce" onClick={() => { sfx.click(); quitte(); hasard(); }} title={L('Parmi ce que tu possèdes.', 'From what you own.')} data-testid="at-hasard"><Dices className="h-5 w-5" /> {L('Aléatoire', 'Random')}</button><button className="ap-puce" onClick={() => { sfx.click(); quitte(); zeroTenue(); }} title={L('Tes achats restent acquis.', 'You keep what you bought.')} data-testid="at-tenue-zero"><RotateCcw className="h-5 w-5" /> {L('Réinitialiser les choix', 'Reset choices')}</button></div>
        </div>}
        {onglet === 'touches' && <div className="space-y-3.5 text-[15px]">
          <div className="flex items-center gap-2"><b className="mr-auto">{L('Monter et descendre', 'Get in and out')}</b>{(['e', 'f'] as const).map((k) => <button key={k} className="ap-puce !px-3.5" aria-pressed={k === touche} onClick={() => { sfx.click(); regle({ touche: k }); }} data-testid={`at-touche-${k}`}>{k.toUpperCase()}</button>)}</div>
          <ul className="space-y-1.5">
            <Touche k={[L('ZQSD', 'WASD')]}>{L('marcher, conduire', 'walk, drive')}</Touche><Touche k={[L('Maj', 'Shift')]}>{L('courir, boost', 'run, boost')}</Touche><Touche k={['G']}>{L('grandes foulées, pour les longs trajets', 'long strides, for long distances')}</Touche><Touche k={[L('Espace', 'Space')]}>{L('sauter, freiner', 'jump, brake')}</Touche>
            {engin && <><Touche k={['V']}>{L('vue du siège', 'seat view')}</Touche><Touche k={['R']}>{L('rappeler l’engin', 'call the vehicle')}</Touche></>}<Touche k={['L']}>{L('lampe, phares', 'lamp, headlights')}</Touche><Touche k={['C']}>{L('carte', 'map')}</Touche><Touche k={['H']}>{L('masquer l’interface', 'hide the interface')}</Touche>{nuit && <Touche k={['N']}>{L('nuit et jour', 'night and day')}</Touche>}<Touche k={['T']}>{L('atelier', 'workshop')}</Touche>
          </ul>
          <button className="ap-puce" aria-pressed={muet} onClick={() => { setMuted(!muet); if (muet) sfx.click(); }} data-testid="at-son">{muet ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />} {muet ? L('Son coupé', 'Sound off') : L('Son activé', 'Sound on')}</button>
        </div>}
      </div>
      {essai && <footer className="shrink-0 border-t border-papier/15 p-3" data-testid="at-essai" aria-live="polite">
        <p className="text-sm text-papier/75">{L('À l’essai', 'Trying on')}</p><p className="font-bold leading-tight">{essai.nom}</p>
        {st === 'verrouille' && <p className={`mt-1 text-sm leading-snug ${refus ? 'text-soleil' : 'text-papier/80'}`}>{manque > 0 ? L(`Il te manque ${num(manque)} éclats. Tu en gagnes dans les jeux et les missions.`, `You need ${num(manque)} more sparks. Earn them in games and missions.`) : L('Achète d’abord le niveau 2.', 'Buy level 2 first.')}</p>}
        <div className="mt-2 flex gap-2"><button className="ap-btn flex-1 !px-3 !py-2 !text-base" disabled={st === 'verrouille'} onClick={paie} data-testid="at-acheter">{st === 'verrouille' ? <Lock className="h-4 w-4" /> : null}{DIT[st ?? 'achetable']} <Price n={prix(essai.cle)} /></button><button className="ap-ghost !px-3 !py-2" onClick={() => { sfx.click(); quitte(); }} data-testid="at-annuler">{L('Annuler', 'Cancel')}</button></div>
      </footer>}
    </section>
  );
}
