import { FlaskConical, Orbit, Package, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, clock, Eclat } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { BASES, build, BUILDS, catchCrate, collect, crateAt, crateGap, crew, full, has, hours, made, MONDES, plans, price, rate, reveille, stock, TOP, type Build, type Monde } from '../lib/base';
import { pieceText } from '../lib/fusee';
import { L } from '../lib/i18n';
import { prets } from '../lib/labo';
import { setPlace } from '../lib/music';
import { announce, eclats, read, useStore, write } from '../lib/storage';
import { num } from '../lib/unites';
import { Colonie } from '../univers/Colonie';
import { SITES } from '../univers/sites';

const demande = (): Monde => { const m = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('monde') ?? read<string>('base:vue', 'mars'); return m === 'lune' ? 'lune' : 'mars'; };
export function Base({ go }: { meta: Mode; go: (to: string) => void }) {
  useStore(1000);
  const [w, setW] = useState<Monde>(demande); const [choisi, setChoisi] = useState<Build | null>(null); const [neuf, setNeuf] = useState<Build | null>(null); const [crate, setCrate] = useState(0);
  // L'adresse, l'onglet et la balise au sol mènent à la même base : il n'y a qu'un seul état.
  useEffect(() => { const f = () => { if (window.location.hash.includes('monde=')) setW(demande()); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { write('base:vue', w); reveille(w); setChoisi(null); setNeuf(null); setCrate(0); setPlace(w === 'mars' ? 'mars' : 'scaphandre'); }, [w]);
  const b = has(w); const some = Object.keys(b).length > 0; const autre = MONDES.find((x) => x !== w)!;
  // Une caisse arrive au bout de quelques secondes, puis à intervalle régulier.
  useEffect(() => { if (!some || crate) return; const t = window.setTimeout(() => setCrate(1 + Math.floor(Math.random() * 600)), Math.max(6000, crateGap(w) - (Date.now() - read(crateAt(w), 0)))); return () => window.clearTimeout(t); }, [some, crate, w]);
  const grab = () => { const n = catchCrate(w); write(crateAt(w), Date.now()); setCrate(0); sfx.cash(); announce(L('Caisse récupérée', 'Crate collected'), L(`+${n} éclats`, `+${n} sparks`)); };
  const take = (m: Monde) => { const g = collect(m); sfx.cash(); announce(L('Récolte rentrée', 'Harvest in'), `${BASES[m].nom} : ${L(`+${num(g.eclats)} éclats${g.pieces.length ? `, ${pieceText(g.pieces)}` : ''}`, `+${num(g.eclats)} sparks${g.pieces.length ? `, ${pieceText(g.pieces)}` : ''}`)}`); };
  const pose = (id: Build) => { if (build(id, w)) { sfx.build(); setChoisi(id); setNeuf(id); } };
  const s = stock(w); const cap = rate(w) * hours(w); const m = made(w); const x = choisi && plans(w).find((p) => p.id === choisi); const site = SITES.find((q) => q.k === (w === 'mars' ? 'mars:Mars Base' : 'lune:Moon Base'));
  const Payer = ({ id, court }: { id: Build; court?: boolean }) => { const n = b[id] ?? 0; const p = price(id, w); return <button className={`ap-btn !py-2 !text-lg ${court ? '' : 'mt-auto'}`} disabled={n >= TOP || eclats() < p} onClick={() => pose(id)} data-testid="build">{n >= TOP ? L('Au maximum', 'Maxed out') : <>{n ? L('Agrandir', 'Expand') : L('Construire', 'Build')} <span className="flex items-center gap-1"><Eclat className="h-4 w-4" />{num(p)}</span></>}</button>; };
  return (
    <section className="pb-20">
      <div className="relative" data-testid="base" data-monde={w}><div className="relative h-[max(420px,min(74vh,60vw))] overflow-hidden">
        <Colonie monde={w} niveaux={b} choisi={choisi} onChoisi={(id) => { sfx.click(); setNeuf(null); setChoisi(id); }} livree={crate} onCaisse={grab} />
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent pb-10"><div className="mx-auto flex max-w-6xl items-start justify-between gap-3 px-4 pt-4"><div><h1 className="text-3xl sm:text-5xl">{BASES[w].nom}</h1><p className="mt-1 hidden max-w-md sm:block text-base leading-snug sm:text-lg">{BASES[w].ou}</p></div>
          <div className="pointer-events-auto flex gap-1 rounded-full bg-black/60 p-1" role="tablist" aria-label={L('Choisir une base', 'Choose a base')}>{MONDES.map((k) => <button key={k} role="tab" aria-selected={w === k} onClick={() => { sfx.click(); setW(k); window.history.replaceState(null, '', `#/base?monde=${k}`); }} className={`rounded-full px-4 py-1.5 text-lg font-semibold ${w === k ? 'bg-soleil text-nuit' : 'hover:text-soleil'}`} data-testid={`base-${k}`}>{k === 'mars' ? 'Mars' : L('Lune', 'Moon')}</button>)}</div></div></div></div>
        {x && <div className="relative mx-4 -mt-5 mb-7 rounded-lg bg-black/85 p-4 sm:absolute sm:bottom-8 sm:left-5 sm:m-0 sm:max-w-md" data-testid="base-fiche">
          <div className="flex items-start gap-3"><h2 className="flex-1 text-2xl leading-tight">{x.name}</h2><button className="-mr-1 -mt-1 p-1 hover:text-soleil" onClick={() => (sfx.click(), setChoisi(null))} aria-label={L('Fermer', 'Close')}><X className="h-5 w-5" /></button></div>
          <p className="text-base text-papier/80 first-letter:uppercase">{b[x.id] ? L(`Niveau ${b[x.id]} sur ${TOP}, `, `Level ${b[x.id]} of ${TOP}, `) : ''}{x.job}</p><p className="mt-2 text-base leading-snug sm:text-lg" aria-live="polite">{x.fact}</p>
          <div className="mt-3 flex flex-wrap gap-2">{neuf !== x.id && <Payer id={x.id} court />}{x.id === 'labo' && b.labo > 0 && <button className="ap-btn2 !py-2 !text-lg" onClick={() => go(`lab?monde=${w}`)} data-testid="ouvre-lab"><FlaskConical className="h-5 w-5" /> {L('Entrer dans le labo', 'Enter the lab')}</button>}</div>
        </div>}
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="ap-sheet relative -mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
          <div className="min-w-[230px] flex-1">
            <p className="text-xl"><b className="text-4xl font-bold tabular-nums" data-testid="stock">{num(s)}</b> {L(`éclats en réserve sur ${num(cap)}`, `of ${num(cap)} sparks in store`)}</p>
            <Bar k={cap ? s / cap : 0} className="mt-1" color={full(w) && cap ? 'rgb(var(--rose))' : undefined} />
            <p className="mt-2 text-encre-2">{some ? <>{crew(w) > 0 && L(`${crew(w)} habitants, `, `${crew(w)} residents, `)}{L(`${rate(w)} éclats par heure, ${hours(w)} h de stockage.`, `${rate(w)} sparks an hour, ${hours(w)} h of storage.`)} {full(w) && cap ? <b>{L('La réserve est pleine.', 'The store is full.')}</b> : null}{m > 0 && ` ${L(`${m} ${m > 1 ? 'pièces prêtes' : 'pièce prête'} à l’atelier.`, `${m} ${m > 1 ? 'parts' : 'part'} ready in the workshop.`)}`}</> : L('Commence par un champ solaire ou un dôme.', 'Start with a solar field or a dome.')}</p>
            {stock(autre) > 0 && <button className="mt-1 font-semibold text-soleil hover:underline" onClick={() => take(autre)} data-testid="collect-autre">{L(`${BASES[autre].nom} : ${num(stock(autre))} éclats à récolter`, `${BASES[autre].nom}: ${num(stock(autre))} sparks to collect`)}</button>}
          </div>
          {site && <button className="ap-btn2" onClick={() => { sfx.warp(); go(`univers?vers=${w}&site=${encodeURIComponent(site.k)}`); }} data-testid="base-orbite"><Orbit className="h-5 w-5" /> {L('Voir depuis l’orbite', 'See from orbit')}</button>}
          <button className="ap-btn2" onClick={() => { sfx.click(); go('lab'); }} data-testid="base-lab"><FlaskConical className="h-5 w-5" /> {L('Laboratoire', 'Laboratory')}{prets() > 0 && <span className="rounded-full bg-soleil px-2 text-base tabular-nums text-nuit">{prets()}</span>}</button>
          <button className="ap-btn" disabled={!s && !m} onClick={() => take(w)} data-testid="collect">{L('Tout récolter', 'Collect all')}</button>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {plans(w).map((p) => { const n = b[p.id] ?? 0; return (
            <li key={p.id} className="ap-sheet flex flex-col p-5" data-testid={`build-${p.id}`}>
              <h2 className="text-2xl">{p.name}</h2><p className="text-lg leading-snug text-encre-2 first-letter:uppercase">{p.job}</p>
              <span className="mb-4 mt-2 flex gap-1" aria-label={`${n}/${TOP}`}>{Array.from({ length: TOP }, (_, k) => <span key={k} className={`h-3 flex-1 rounded-full ${k < n ? 'bg-canard' : 'bg-encre-3/70'}`} />)}</span><Payer id={p.id} />
            </li>); })}
        </ul>
        {some && <p className="mt-5 flex items-center justify-center gap-2 text-lg text-papier"><Package className="h-6 w-6" /> {crate ? L('Une caisse vient d’être livrée près de la base.', 'A crate has just been delivered near the base.') : L(`Une caisse est livrée toutes les ${clock(crateGap(w))} environ.`, `A crate is delivered roughly every ${clock(crateGap(w))}.`)}</p>}
        <p className="mt-3 text-center text-base text-papier/75">{L(`${MONDES.reduce((q, k) => q + Object.keys(has(k)).length, 0)} bâtiments sur ${BUILDS.length * 2} sur les deux mondes.`, `${MONDES.reduce((q, k) => q + Object.keys(has(k)).length, 0)} of ${BUILDS.length * 2} buildings across both worlds.`)}</p>
      </div>
    </section>
  );
}
