import { AlertTriangle, Check, Droplets, FlaskConical, Hammer, Orbit, Package, Rocket, Users, Utensils, Wrench, X, Zap, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, clock, Eclat } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { ALEAS, BASES, besoin, bilan, build, BUILDS, catchCrate, CHOIX, collect, crateAt, crateGap, debout, DES, empoche, EQUIP, equipe, equipes, fabrique, fonde, fondee, full, gain, has, hours, incident, installe, JALONS, LIGNE, lignes, made, MONDES, partir, peutEnvoyer, plans, price, prixEquip, rate, relie, repare, reveille, SECOURS, sorte, stock, surplus, TOP, touche, type Build, type Monde } from '../lib/base';
import { PARTS, pieceText } from '../lib/fusee';
import { L } from '../lib/i18n';
import { prets } from '../lib/labo';
import { setPlace, type Place } from '../lib/music';
import { announce, eclats, read, useStore, write } from '../lib/storage';
import { num } from '../lib/unites';
import { Colonie } from '../univers/Colonie';
import { SITES } from '../univers/sites';

const demande = (): Monde => { const m = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('monde') ?? read<string>('base:vue', 'mars'); return (MONDES as string[]).includes(m) ? (m as Monde) : 'mars'; };
const COURT: Record<Monde, string> = { mars: 'Mars', lune: L('Lune', 'Moon'), mercure: L('Mercure', 'Mercury'), callisto: 'Callisto', titan: 'Titan' };
const AIR: Record<Monde, Place> = { mars: 'mars', lune: 'scaphandre', mercure: 'scaphandre', callisto: 'glace', titan: 'titan' };
const DEUX = L(' : ', ': ');
/** Une mesure de la base : ce qu'elle a, ce qu'il lui faut. */
function Jauge({ I, nom, a, sur, bas, unite = '' }: { I: LucideIcon; nom: string; a: number; sur: number; bas: boolean; unite?: string }) {
  return <li className="min-w-0"><p className="flex items-center gap-2 text-lg"><I className={`h-5 w-5 shrink-0 ${bas ? 'text-rose' : 'text-canard'}`} aria-hidden /> <span className="flex-1 truncate">{nom}</span> <span className="whitespace-nowrap tabular-nums"><b>{num(a)}</b> / {num(sur)}{unite}</span></p><Bar k={sur ? Math.min(1, a / sur) : 1} className="mt-1.5" color={bas ? 'rgb(var(--rose))' : undefined} /></li>;
}
export function Base({ go }: { meta: Mode; go: (to: string) => void }) {
  useStore(1000);
  const [w, setW] = useState<Monde>(demande); const [choisi, setChoisi] = useState<Build | null>(null); const [neuf, setNeuf] = useState<Build | null>(null); const [crate, setCrate] = useState(0);
  // L'adresse, l'onglet et la balise au sol mènent à la même base : il n'y a qu'un seul état.
  useEffect(() => { const f = () => { if (window.location.hash.includes('monde=')) setW(demande()); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { write('base:vue', w); reveille(w); setChoisi(null); setNeuf(null); setCrate(0); setPlace(AIR[w]); }, [w]);
  const b = has(w); const some = Object.keys(b).length > 0; const ouverte = fondee(w);
  // Une caisse arrive au bout de quelques secondes, puis à intervalle régulier.
  useEffect(() => { if (!some || crate) return; const t = window.setTimeout(() => setCrate(1 + Math.floor(Math.random() * 600)), Math.max(6000, crateGap(w) - (Date.now() - read(crateAt(w), 0)))); return () => window.clearTimeout(t); }, [some, crate, w]);
  const grab = () => { const n = catchCrate(w); write(crateAt(w), Date.now()); setCrate(0); sfx.cash(); announce(L('Caisse récupérée', 'Crate collected'), L(`+${n} éclats`, `+${n} sparks`)); };
  const pleines = MONDES.filter((m) => stock(m) > 0 || made(m) > 0);
  /** Vide toutes les bases d'un coup. */
  const take = () => { let e = 0; const p: number[] = []; for (const m of pleines) { const g = collect(m); e += g.eclats; p.push(...g.pieces); } sfx.cash(); announce(L('Récolte rentrée', 'Harvest in'), `${pleines.map((m) => COURT[m]).join(', ')} : ${L(`+${num(e)} éclats`, `+${num(e)} sparks`)}${p.length ? `, ${pieceText(p)}` : ''}`); };
  const pose = (id: Build) => { if (build(id, w)) { sfx.build(); setChoisi(id); setNeuf(id); } };
  const visite = (k: Monde) => { sfx.click(); setW(k); window.history.replaceState(null, '', `#/base?monde=${k}`); };
  const s = stock(w); const cap = rate(w) * hours(w); const m = made(w); const x = choisi && plans(w).find((p) => p.id === choisi); const q = bilan(w); const inc = incident(w); const A = ALEAS[w]; const f = BASES[w].fonde;
  const site = SITES.find((y) => y.monde === w && y.k.endsWith(' Base')); const total = pleines.reduce((n, k) => n + stock(k), 0); const ligne = lignes()[w]; const sur = surplus(w); const nomDe = (id: Build) => plans(w).find((p) => p.id === id)!.name;
  const Payer = ({ id, court }: { id: Build; court?: boolean }) => { const n = b[id] ?? 0; const p = price(id, w); return <button className={`ap-btn !py-2 !text-lg ${court ? '' : 'mt-auto'}`} disabled={n >= TOP || !ouverte || eclats() < p} onClick={() => pose(id)} data-testid="build">{n >= TOP ? L('Au maximum', 'Maxed out') : <>{n ? L('Agrandir', 'Expand') : L('Construire', 'Build')} <span className="flex items-center gap-1"><Eclat className="h-4 w-4" />{num(p)}</span></>}</button>; };
  /** Ce que le prochain niveau change, en chiffres. */
  const Gains = ({ id }: { id: Build }) => <ul className="text-lg leading-snug">{gain(id, w).map((g) => <li key={g.quoi} className="flex flex-wrap justify-between gap-x-3"><span className="opacity-80">{g.quoi}</span><span className="tabular-nums">{g.de} → <b>{g.a}</b></span></li>)}{besoin(id) && (b[id] ?? 0) < TOP && <li className="flex flex-wrap justify-between gap-x-3"><span className="opacity-80">{L('Demande', 'Needs')}</span><span>{besoin(id)}</span></li>}</ul>;
  const Materiel = ({ id }: { id: Build }) => { const e = EQUIP[id]; const p = prixEquip(id, w); if (equipe(id, w)) return <p className="flex gap-2 text-base leading-snug"><Check className="mt-0.5 h-4 w-4 shrink-0 text-canard" aria-hidden /><span><b>{e.nom}</b>{DEUX}{e.effet}.</span></p>; if ((b[id] ?? 0) < DES) return <p className="text-base leading-snug opacity-75">{L(`Au niveau ${DES}`, `At level ${DES}`)}{DEUX}{e.nom}, {e.effet}.</p>; return <div><p className="text-base leading-snug"><b>{e.nom}</b>{DEUX}{e.effet}.</p><button className="ap-btn2 mt-2 w-full !justify-center !py-1.5 !text-base" disabled={eclats() < p} onClick={() => { if (installe(id, w)) { sfx.build(); setChoisi(id); setNeuf(id); } }} data-testid={`equipe-${id}`}><Wrench className="h-4 w-4" /> {L('Installer', 'Install')} <Eclat className="h-4 w-4" />{num(p)}</button></div>; };
  return (
    <section className="pb-20">
      <div className="relative" data-testid="base" data-monde={w}><div className="relative h-[max(420px,min(74vh,60vw))] overflow-hidden">
        <Colonie monde={w} niveaux={b} equipes={equipes(w)} choisi={choisi} onChoisi={(id) => { sfx.click(); setNeuf(null); setChoisi(id); }} livree={crate} onCaisse={grab} />
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent pb-10"><div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 pt-4 lg:flex-row lg:gap-3"><div><h1 className="text-3xl sm:text-5xl">{BASES[w].nom}</h1><p className="mt-1 hidden max-w-md sm:block text-base leading-snug sm:text-lg">{BASES[w].ou}</p></div>
          <div className="pointer-events-auto flex max-w-full gap-1 overflow-x-auto rounded-full bg-black/60 p-1" role="tablist" aria-label={L('Choisir une base', 'Choose a base')}>{MONDES.map((k) => <button key={k} role="tab" aria-selected={w === k} onClick={() => visite(k)} className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-base font-semibold sm:px-4 sm:text-lg ${w === k ? 'bg-soleil text-nuit' : fondee(k) ? 'hover:text-soleil' : 'opacity-65 hover:opacity-100'}`} data-testid={`base-${k}`}>{COURT[k]}</button>)}</div></div></div></div>
        {x && ouverte && <div className="relative mx-4 -mt-5 mb-7 rounded-lg bg-black/85 p-4 sm:absolute sm:bottom-8 sm:left-5 sm:m-0 sm:max-w-md" data-testid="base-fiche">
          <div className="flex items-start gap-3"><h2 className="flex-1 text-2xl leading-tight">{x.name}</h2><button className="-mr-1 -mt-1 p-1 hover:text-soleil" onClick={() => (sfx.click(), setChoisi(null))} aria-label={L('Fermer', 'Close')}><X className="h-5 w-5" /></button></div>
          <p className="text-base text-papier/80">{b[x.id] ? L(`Niveau ${b[x.id]} sur ${TOP}`, `Level ${b[x.id]} of ${TOP}`) : L('Emplacement libre', 'Empty plot')}</p><p className="mt-2 text-base leading-snug sm:text-lg" aria-live="polite">{x.fact}</p>
          <div className="mt-3 flex flex-wrap gap-2">{neuf !== x.id && <Payer id={x.id} court />}{x.id === 'labo' && b.labo > 0 && <button className="ap-btn2 !py-2 !text-lg" onClick={() => go(`lab?monde=${w}`)} data-testid="ouvre-lab"><FlaskConical className="h-5 w-5" /> {L('Entrer dans le labo', 'Enter the lab')}</button>}</div>
        </div>}
      </div>
      <div className="mx-auto max-w-6xl px-4">
        {!ouverte && f ? (
          <div className="ap-sheet relative -mt-5 p-5" data-testid="fonder">
            <h2 className="text-3xl">{L(`Fonder la ${BASES[w].nom.replace(/^B/, 'b')}`, `Found the ${BASES[w].nom}`)}</h2>
            <p className="mt-1 max-w-3xl text-lg leading-snug">{L(`L’expédition part de ${COURT[f.de] === 'Lune' ? 'la Lune' : COURT[f.de]}, avec un premier dôme et de quoi produire du courant. Il faut là-bas un pas de tir de niveau ${f.niveau}.`, `The expedition leaves from ${f.de === 'lune' ? 'the Moon' : COURT[f.de]}, with a first dome and a source of power. It needs a level ${f.niveau} launch pad there.`)}</p>
            <div className="mt-4 flex flex-wrap gap-3">{partir(w) ? <button className="ap-btn" disabled={eclats() < f.prix} onClick={() => { if (fonde(w)) { sfx.launch(); announce(BASES[w].nom, L('L’équipage est arrivé.', 'The crew has arrived.')); } }} data-testid="fonde"><Rocket className="h-5 w-5" /> {L('Envoyer l’expédition', 'Send the expedition')} <Eclat className="h-4 w-4" />{num(f.prix)}</button> : <button className="ap-btn2" onClick={() => visite(f.de)}><Rocket className="h-5 w-5" /> {L(`Pas de tir : niveau ${has(f.de).piste ?? 0} sur ${f.niveau}. Aller à la ${BASES[f.de].nom}`, `Launch pad: level ${has(f.de).piste ?? 0} of ${f.niveau}. Go to the ${BASES[f.de].nom}`)}</button>}{total > 0 && <button className="ap-btn2" onClick={take} data-testid="collect">{L(`Récolter les autres bases (${num(total)})`, `Collect from the other bases (${num(total)})`)}</button>}</div>
          </div>
        ) : <>
          <div className="ap-sheet relative -mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
            <div className="min-w-[230px] flex-1">
              <p className="text-xl"><b className="text-4xl font-bold tabular-nums" data-testid="stock">{num(s)}</b> {L(`éclats en réserve sur ${num(cap)}`, `of ${num(cap)} sparks in store`)}</p>
              <Bar k={cap ? s / cap : 0} className="mt-1" color={full(w) && cap ? 'rgb(var(--rose))' : undefined} />
              <p className="mt-2 text-encre-2">{some ? <>{L(`${rate(w)} éclats par heure, ${hours(w)} h de stockage.`, `${rate(w)} sparks an hour, ${hours(w)} h of storage.`)} {full(w) && cap ? <b>{L('La réserve est pleine.', 'The store is full.')}</b> : null}{m > 0 && ` ${L(`${m} ${m > 1 ? 'pièces prêtes' : 'pièce prête'} à l’atelier.`, `${m} ${m > 1 ? 'parts' : 'part'} ready in the workshop.`)}`}</> : L('Commence par un champ solaire et un dôme : du courant, puis des lits.', 'Start with a solar field and a dome: power first, then beds.')}</p>
            </div>
            {site && <button className="ap-btn2" onClick={() => { sfx.warp(); go(`univers?vers=${w}&site=${encodeURIComponent(site.k)}`); }} data-testid="base-orbite"><Orbit className="h-5 w-5" /> {L('Voir depuis l’orbite', 'See from orbit')}</button>}
            <button className="ap-btn2" onClick={() => { sfx.click(); go('lab'); }} data-testid="base-lab"><FlaskConical className="h-5 w-5" /> {L('Laboratoire', 'Laboratory')}{prets() > 0 && <span className="rounded-full bg-soleil px-2 text-base tabular-nums text-nuit">{prets()}</span>}</button>
            <button className="ap-btn" disabled={!pleines.length} onClick={take} data-testid="collect">{pleines.some((k) => k !== w) ? L(`Tout récolter (${num(total)})`, `Collect all (${num(total)})`) : L('Tout récolter', 'Collect all')}</button>
          </div>
          {inc && <div className="ap-sheet mt-4 flex flex-wrap items-center gap-4 p-4" role="status" data-testid="incident"><AlertTriangle className={`h-7 w-7 shrink-0 ${inc.actif && !inc.pare ? 'text-rose' : 'text-soleil'}`} aria-hidden /><div className="min-w-[230px] flex-1"><h2 className="text-xl">{inc.actif ? A.nom : L(`${A.nom} annoncée dans ${clock(inc.debut - Date.now())}`, `${A.nom} due in ${clock(inc.debut - Date.now())}`)}</h2><p className="text-lg leading-snug">{A.texte} {inc.pare ? L(`Ton équipement (${EQUIP[A.pare].nom}) protège la base : rien n’est perdu.`, `Your equipment (${EQUIP[A.pare].nom}) protects the base: nothing is lost.`) : inc.actif ? L(`La production est divisée par deux, encore ${clock(inc.fin - Date.now())}. ${EQUIP[A.pare].nom} l’éviterait.`, `Production is halved for another ${clock(inc.fin - Date.now())}. This would prevent it: ${EQUIP[A.pare].nom}.`) : L(`Pour t’en protéger : ${EQUIP[A.pare].nom}, ${nomDe(A.pare)} niveau ${DES}.`, `To protect the base: ${EQUIP[A.pare].nom}, ${nomDe(A.pare)} level ${DES}.`)}</p></div>{inc.actif && !inc.pare && <button className="ap-btn !py-2 !text-lg" disabled={q.crew < SECOURS} onClick={() => { if (repare(w)) { sfx.build(); announce(A.nom, L('L’équipe est rentrée, tout remarche.', 'The team is back, everything works again.')); } }} data-testid="repare"><Users className="h-5 w-5" /> {q.crew < SECOURS ? L(`Il faut ${SECOURS} personnes`, `${SECOURS} people needed`) : L('Envoyer une équipe', 'Send a team')}</button>}</div>}
          {some && <div className="ap-sheet mt-4 p-5" data-testid="bilan">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6"><h2 className="text-2xl">{q.k >= 1 ? L('Tout tourne à plein régime', 'Everything runs at full speed') : L(`La base tourne à ${Math.round(q.k * 100)} %`, `The base runs at ${Math.round(q.k * 100)}%`)}</h2><p className="text-lg">{L(`${q.crew} habitants`, `${q.crew} residents`)}</p></div>
            {q.manque && <p className="mt-1 text-lg leading-snug" data-testid="conseil">{q.manque === 'solaire' ? L('Il manque du courant.', 'There is not enough power.') : q.manque === 'dome' ? L('Il manque des bras, et plus un lit n’est libre.', 'You are short of hands, and every bed is taken.') : q.manque === 'serre' ? L('Il manque des bras, et pas de quoi nourrir plus de monde.', 'You are short of hands, and cannot feed more people.') : L('Il manque des bras, et pas assez d’eau pour plus de monde.', 'You are short of hands, and lack water for more people.')} {(b[q.manque] ?? 0) < TOP ? <button className="font-semibold text-soleil hover:underline" onClick={() => { sfx.click(); setNeuf(null); setChoisi(q.manque); document.querySelector(`[data-testid="build-${q.manque}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>{L(`À agrandir : ${nomDe(q.manque)}`, `Expand: ${nomDe(q.manque)}`)}</button> : q.manque === 'serre' || q.manque === 'mine' ? L('Fais venir le surplus d’une autre base.', 'Bring in the surplus from another base.') : L('Installe son équipement.', 'Install its equipment.')}</p>}
            <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4"><Jauge I={Zap} nom={L('Énergie', 'Power')} a={q.kw} sur={q.conso} unite=" kW" bas={q.kw < q.conso} /><Jauge I={Hammer} nom={L('Équipage au travail', 'Crew for the jobs')} a={q.crew} sur={q.postes} bas={q.crew < q.postes} /><Jauge I={Utensils} nom={L('Repas pour les lits', 'Meals for the beds')} a={q.repas} sur={q.lits} bas={q.crew < q.postes && q.repas < q.lits} /><Jauge I={Droplets} nom={L('Eau pour les lits', 'Water for the beds')} a={q.eau} sur={q.lits} bas={q.crew < q.postes && q.eau < q.lits} /></ul>
          </div>}
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans(w).map((p) => { const n = b[p.id] ?? 0; return (
              <li key={p.id} className="ap-sheet flex flex-col p-5" data-testid={`build-${p.id}`}>
                <h2 className="text-2xl">{p.name}</h2><span className="mb-3 mt-2 flex gap-1" aria-label={`${n}/${TOP}`}>{Array.from({ length: TOP }, (_, k) => <span key={k} className={`h-3 flex-1 rounded-full ${k < n ? 'bg-canard' : 'bg-encre-3/70'}`} />)}</span>
                <Gains id={p.id} /><div className="mb-4 mt-3"><Materiel id={p.id} /></div><Payer id={p.id} />
              </li>); })}
          </ul>
          {some && <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            <div className="ap-sheet p-5" data-testid="reglages">
              <h2 className="text-2xl">{L('Atelier et cargos', 'Workshop and cargo')}</h2>
              <label className="mt-3 block text-lg">{L('Pièce fabriquée à l’atelier', 'Part made in the workshop')}<select className="ap-input mt-1 w-full" disabled={(b.atelier ?? 0) < CHOIX} value={sorte(w)} onChange={(e) => { sfx.click(); fabrique(w, +e.target.value); }} data-testid="sorte"><option value={-1}>{L('Celle qui manque le plus', 'Whichever is most needed')}</option>{PARTS.map((p, i) => <option key={p.id} value={i}>{p.name}</option>)}</select></label>
              {(b.atelier ?? 0) < CHOIX && <p className="text-base opacity-75">{L(`Le choix s’ouvre au niveau ${CHOIX} de l’atelier.`, `The choice opens at workshop level ${CHOIX}.`)}</p>}
              <label className="mt-4 block text-lg">{L('Envoyer le surplus de vivres et d’eau vers', 'Send surplus food and water to')}<select className="ap-input mt-1 w-full" disabled={!peutEnvoyer(w)} value={ligne ?? ''} onChange={(e) => { sfx.click(); relie(w, (e.target.value || null) as Monde | null); }} data-testid="ligne"><option value="">{L('Aucune base', 'No base')}</option>{MONDES.filter((k) => k !== w && fondee(k)).map((k) => <option key={k} value={k}>{BASES[k].nom}</option>)}</select></label>
              <p className="mt-1 text-base opacity-75">{peutEnvoyer(w) ? L(`Surplus : repas pour ${sur.repas}, eau pour ${sur.eau}.`, `Surplus: meals for ${sur.repas}, water for ${sur.eau}.`) : L(`Les cargos partent dès le niveau ${LIGNE} du pas de tir.`, `Cargo ships fly from launch pad level ${LIGNE}.`)}</p>
            </div>
            <div className="ap-sheet p-5" data-testid="jalons"><h2 className="text-2xl">{L('Objectifs de la base', 'Goals for this base')}</h2><ul className="mt-2 divide-y divide-encre-3/40">{JALONS.map((j) => { const pris = touche(j, w); const ok = !pris && j.fait(w); return <li key={j.id} className="flex items-center gap-3 py-2 text-lg leading-snug"><span className={`flex-1 ${pris ? 'opacity-60' : ''}`}>{j.nom}</span>{pris ? <Check className="h-5 w-5 shrink-0 text-canard" aria-label={L('Fait', 'Done')} /> : ok ? <button className="ap-btn !px-4 !py-1.5 !text-base" onClick={() => { if (empoche(j, w)) sfx.cash(); }} data-testid={`jalon-${j.id}`}>{L('Toucher', 'Claim')} <Eclat className="h-4 w-4" />{j.prix}</button> : <span className="flex items-center gap-1 tabular-nums"><Eclat className="h-4 w-4" />{j.prix}</span>}</li>; })}</ul></div>
          </div>}
          {some && <p className="mt-5 flex items-center justify-center gap-2 text-lg text-papier"><Package className="h-6 w-6" /> {crate ? L('Une caisse vient d’être livrée près de la base.', 'A crate has just been delivered near the base.') : L(`Une caisse est livrée toutes les ${clock(crateGap(w))} environ.`, `A crate is delivered roughly every ${clock(crateGap(w))}.`)}</p>}
        </>}
        <p className="mt-3 text-center text-base text-papier/75">{L(`${debout()} bâtiments sur ${BUILDS.length * MONDES.length}, sur cinq mondes.`, `${debout()} of ${BUILDS.length * MONDES.length} buildings, across five worlds.`)}</p>
      </div>
    </section>
  );
}
