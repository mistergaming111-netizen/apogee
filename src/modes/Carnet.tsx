import { BookOpen, List, LayoutGrid, Orbit, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro } from '../components/Astro';
import { Bar, Fiche, Modal } from '../components/ui';
import { ASTRE, ASTRES, fold, KINDS, ZONES, type Astre, type Kind } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { journal, levels, read, seen, useStore, write, type Escale } from '../lib/storage';
import { notes } from '../lib/succes';
import { TABS_BOOK, Wrap } from './Pages';

const ESCALES: Record<Escale, string> = { jeu: L('Dans un jeu', 'In a game'), atlas: L('En voyage dans l’atlas', 'On an atlas voyage'), univers: L('En vol dans l’Univers en 3D', 'Flying in the 3D Universe'), sol: L('Au sol', 'On the ground'), mission: L('En mission', 'On a mission'), sonde: L('Grâce à une sonde', 'From a probe') };
const TAGS: [string, string][] = [['revoir', L('À revoir', 'See again')], ['coeur', L('Coup de cœur', 'Favourite')], ['montrer', L('À montrer', 'Show someone')], ['question', L('J’ai une question', 'I have a question')]];
type Etat = 'tout' | 'vus' | 'reste' | 'maitrise' | 'notes' | string;
const ETATS: [Etat, string][] = [['tout', L('Tous', 'All')], ['vus', L('Déjà croisés', 'Already met')], ['reste', L('À trouver', 'Still to find')], ['maitrise', L('Maîtrisés', 'Mastered')], ['notes', L('Avec une note', 'With a note')], ...TAGS];
const heure = (t: number) => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const jour = (t: number) => new Date(t).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** Les fiches s'affichent par lots : trois cents images d'un coup figeraient la page. */
const LOT = 40;
/** Objets de l'atlas trop vastes ou trop abstraits pour avoir une place en 3D. */
const SANS_3D = new Set(['oort', 'onde', 'bouvier', 'muraille']);

/** Notes personnelles et étiquettes d'un astre. */
function Notes({ id }: { id: string }) {
  const n = notes()[id] ?? {}; const [texte, setTexte] = useState(n.texte ?? ''); const dernier = useRef(texte);
  const range = (x: { texte?: string; tags?: string[] }) => { const all = { ...notes() }; const y = { ...all[id], ...x }; if (!y.texte && !y.tags?.length) delete all[id]; else all[id] = y; write('notes', all); };
  const ecrit = (t: string) => { dernier.current = t; setTexte(t); };
  // On enregistre quand la main s'arrête, et en fermant.
  useEffect(() => { const t = window.setTimeout(() => { if ((notes()[id]?.texte ?? '') !== texte.trim()) range({ texte: texte.trim() }); }, 600); return () => window.clearTimeout(t); }, [texte]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { const t = dernier.current.trim(); if ((notes()[id]?.texte ?? '') !== t) range({ texte: t }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="mt-6 border-t border-papier/10 pt-4">
      <div className="flex flex-wrap gap-2">{TAGS.map(([k, t]) => { const on = !!n.tags?.includes(k); return <button key={k} aria-pressed={on} onClick={() => (sfx.click(), range({ tags: on ? n.tags!.filter((x) => x !== k) : [...(n.tags ?? []), k] }))} className={`rounded px-3 py-1.5 text-base font-semibold ${on ? 'bg-soleil text-nuit' : 'bg-papier/[.07] hover:bg-encre hover:text-nuit'}`} data-testid={`tag-${k}`}>{t}</button>; })}</div>
      <label className="mt-3 block text-lg font-semibold">{L('Ma note', 'My note')}<textarea value={texte} maxLength={600} rows={3} onChange={(e) => ecrit(e.target.value)} className="ap-input mt-1 !text-lg font-normal" placeholder={L('Ce que tu as remarqué, ce que tu veux vérifier', 'What you noticed, what you want to check')} data-testid="note-texte" /></label>
    </div>
  );
}
/** Tout ce que l'on a croisé, du plus récent au plus ancien. */
function Historique({ garde, ouvre, vol }: { garde: (id: string) => boolean; ouvre: (a: Astre) => void; vol: (id: string) => void }) {
  const [noms, setNoms] = useState<Record<string, string>>({}); const [n, setN] = useState(60);
  const j = Object.entries(journal()).filter(([id]) => garde(id)).sort((a, b) => b[1].t - a[1].t);
  const autres = j.some(([id]) => !ASTRE[id]);
  // Les lieux propres à la vue 3D ont leur nom dans un autre fichier, chargé seulement s'il en faut.
  useEffect(() => { if (autres) void import('../univers/lieux').then((m) => setNoms(Object.fromEntries(Object.values(m.LIEU).map((l) => [l.id, l.name])))); }, [autres]);
  if (!j.length) return <p className="ap-sheet p-5 text-lg text-encre-2">{L('Le journal est vide. Il note chaque astre croisé, avec l’heure et la façon dont tu l’as trouvé.', 'The log is empty. It records every object you meet, with the time and how you found it.')}</p>;
  let d = '';
  return (
    <div data-testid="historique">
      {j.slice(0, n).map(([id, x]) => { const a = ASTRE[id]; const tete = jour(x.t); const neuf = tete !== d; d = tete; const nom = a?.name ?? noms[id]; if (!nom) return null; return (
        <div key={id}>
          {neuf && <h2 className="mb-1 mt-6 text-2xl first-letter:uppercase">{tete}</h2>}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-papier/10 py-2.5" data-testid="trace">
            <span className="w-14 shrink-0 text-lg tabular-nums text-encre-2">{heure(x.t)}</span>
            {a ? <button className="text-left text-xl font-semibold hover:underline" onClick={() => ouvre(a)}>{nom}</button> : <span className="text-xl font-semibold">{nom}</span>}
            <span className="text-base text-encre-2">{a ? `${KINDS[a.kind]}. ` : ''}{ESCALES[x.v]}{x.n > 1 ? `, ${L(`${x.n} passages`, `${x.n} visits`)}` : ''}</span>
            {!SANS_3D.has(id) && <button className="ml-auto inline-flex items-center gap-1.5 text-base font-semibold text-soleil hover:underline" onClick={() => vol(id)}><Orbit className="h-5 w-5" /> {x.n ? L('Y retourner', 'Go back') : L('Y aller', 'Go there')}</button>}
          </div>
        </div>); })}
      {j.length > n && <button className="ap-btn2 mt-5" onClick={() => setN(n + 100)}>{L('Voir plus loin', 'Show more')}</button>}
    </div>
  );
}
export function Carnet({ go }: { go: (to: string) => void }) {
  useStore();
  const [s, l] = [seen(), levels()]; const known = (a: Astre) => !!(s[a.id] || l[a.id]);
  const [q, setQ] = useState(''); const [zone, setZone] = useState(-1); const [genre, setGenre] = useState<Kind | ''>(''); const [etat, setEtat] = useState<Etat>('tout'); const [vue, setVue] = useState<'fiches' | 'journal'>('fiches');
  const adresse = () => ASTRE[new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('a') ?? ''] ?? null;
  const [open, setOpen] = useState<Astre | null>(adresse); useEffect(() => { const f = () => { const a = adresse(); if (a) setOpen(a); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  const ferme = () => { setOpen(null); if (window.location.hash.includes('?')) window.history.replaceState(null, '', '#/carnet'); };
  const garde = (a: Astre) => {
    if ((zone >= 0 && a.zone !== zone) || (genre && a.kind !== genre)) return false;
    if (q && !a.both.some((n) => fold(n).includes(fold(q))) && !fold(KINDS[a.kind]).includes(fold(q)) && !fold(notes()[a.id]?.texte ?? '').includes(fold(q))) return false;
    if (etat === 'tout') return true; if (etat === 'vus') return known(a); if (etat === 'reste') return !known(a); if (etat === 'maitrise') return (l[a.id] ?? 0) >= 3; if (etat === 'notes') return !!notes()[a.id]?.texte;
    return !!notes()[a.id]?.tags?.includes(etat);
  };
  const list = ASTRES.filter(garde); const n = ASTRES.filter(known).length;
  const filtre = `${q}|${zone}|${genre}|${etat}|${vue}`; const [lot, setLot] = useState(LOT); useEffect(() => setLot(LOT), [filtre]);
  const bas = useRef<HTMLDivElement>(null); useEffect(() => { const e = bas.current; if (!e) return; const o = new IntersectionObserver((x) => { if (x[0].isIntersecting) setLot((v) => v + LOT); }, { rootMargin: '500px' }); o.observe(e); return () => o.disconnect(); }, [filtre, lot, list.length]);
  const familles = useMemo(() => (Object.keys(KINDS) as Kind[]).map((k) => { const t = ASTRES.filter((a) => a.kind === k); return { k, t: t.length, v: t.filter((a) => s[a.id] || l[a.id]).length }; }).filter((x) => x.t > 4), [s, l]); // eslint-disable-line react-hooks/exhaustive-deps
  const vol = (id: string) => { sfx.warp(); go(`univers?vers=${id}`); };
  const j = open ? journal()[open.id] : undefined;
  return (
    <Wrap title={L('Carnet d’observation', 'Field notes')} text={L('Un astre entre ici dès que tu le croises dans un jeu ou en voyage. Chacun a sa fiche.', 'An object lands here as soon as you meet it in a game or on your voyage. Each has its own page.')} right={<p className="ap-mesure text-4xl" data-testid="seen">{n} <span className="text-lg text-encre-2">/ {ASTRES.length}</span></p>} tabs={TABS_BOOK} at="carnet" go={go}>
      <ul className="ap-sheet mb-6 grid grid-cols-2 gap-x-7 gap-y-4 p-5 sm:grid-cols-3 lg:grid-cols-6" data-testid="familles">{familles.map((x) => <li key={x.k}><button aria-pressed={genre === x.k} onClick={() => (sfx.click(), setGenre(genre === x.k ? '' : x.k))} className="block w-full text-left"><span className={`flex items-baseline justify-between gap-2 text-base ${genre === x.k ? 'font-semibold text-soleil' : 'font-medium hover:text-soleil'}`}><span className="truncate">{KINDS[x.k]}</span><span className="ap-mesure text-[15px] text-encre-2">{x.v}/{x.t}</span></span><Bar k={x.v / x.t} className="mt-1.5 !h-[2px]" /></button></li>)}</ul>
      <div className="mb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative block w-full max-w-md"><Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-encre-2" /><input className="ap-input !py-2.5 !pl-11 !text-lg" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Nom, genre ou mot d’une note', 'Name, kind or a word from a note')} aria-label={L('Chercher dans le carnet', 'Search your notes')} /></label>
          <select className="ap-input !w-auto !py-2.5 !text-lg" value={etat} onChange={(e) => setEtat(e.target.value)} aria-label={L('État', 'Status')} data-testid="carnet-etat">{ETATS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
          <span className="flex gap-1" role="group" aria-label={L('Affichage', 'View')}><button className="ap-onglet" aria-pressed={vue === 'fiches'} onClick={() => (sfx.click(), setVue('fiches'))}><LayoutGrid className="h-[18px] w-[18px]" />{L('Fiches', 'Pages')}</button><button className="ap-onglet" aria-pressed={vue === 'journal'} onClick={() => (sfx.click(), setVue('journal'))} data-testid="carnet-journal"><List className="h-[18px] w-[18px]" />{L('Journal', 'Log')}</button></span>
        </div>
        <div className="flex flex-wrap gap-2">{[-1, ...ZONES.map((_, i) => i)].map((z) => <button key={z} aria-pressed={zone === z} onClick={() => (sfx.click(), setZone(z))} className="ap-onglet">{z < 0 ? L('Tout', 'All') : ZONES[z].name}</button>)}</div>
      </div>
      {vue === 'journal' ? <Historique garde={(id) => (ASTRE[id] ? garde(ASTRE[id]) : zone < 0 && !genre && !q && etat === 'tout')} ouvre={setOpen} vol={vol} /> : <>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-8">
          {list.slice(0, lot).map((a) => { const k = known(a); return <li key={a.id}><button onClick={() => (sfx.click(), setOpen(a))} className={`flex h-full w-full flex-col items-center ap-carte p-2.5 pb-3 text-center ${k ? '' : 'text-encre-2'}`} data-testid="note">{k ? <Astro id={a.id} art={a.art} className="w-full max-w-[104px]" /> : <span className="relative block w-full max-w-[104px]"><Astro id={a.id} art={a.art} dark className="w-full opacity-80" /><i className="absolute inset-[7%] rounded-full border border-dashed border-papier/20" /></span>}<span className="mt-2 text-[15px] font-medium leading-tight [overflow-wrap:anywhere]">{k ? a.name : KINDS[a.kind]}</span></button></li>; })}
        </ul>
        {lot < list.length && <div ref={bas} className="h-10" />}
        {!list.length && <p className="ap-sheet p-5 text-lg text-encre-2">{L('Aucun astre ne correspond. Essaie un autre mot.', 'Nothing matches. Try another word.')}</p>}
      </>}
      <Modal open={!!open} onClose={ferme} title={open ? ZONES[open.zone].name : ''} wide>{open && <div key={open.id}>
        {known(open) ? <Fiche id={open.id} /> : <div className="text-center"><Astro id={open.id} art={open.art} dark className="mx-auto w-44 opacity-70" /><p className="mt-3 text-2xl font-bold">{L('Tu ne l’as pas encore croisé.', 'You haven’t met this one yet.')}</p><p className="mt-1 text-xl text-encre-2">{KINDS[open.kind]}, {ZONES[open.zone].name.toLowerCase()}</p></div>}
        {known(open) && (j || s[open.id]) && <p className="mt-5 text-lg text-encre-2" data-testid="fiche-trace">{j ? L(`Croisé le ${jour(j.t)} à ${heure(j.t)}. ${ESCALES[j.v]}.`, `First met on ${jour(j.t)} at ${heure(j.t)}. ${ESCALES[j.v]}.`) : L(`Croisé le ${jour(Date.parse(s[open.id]))}.`, `First met on ${jour(Date.parse(s[open.id]))}.`)}{j && j.n > 1 && ` ${L(`${j.n} passages en 3D, le dernier le ${jour(j.u)}.`, `${j.n} visits in 3D, the last on ${jour(j.u)}.`)}`}{read<string[]>('sols', []).includes(open.id) && ` ${L('Tu t’y es posé.', 'You have stood there.')}`}</p>}
        {known(open) && <Notes id={open.id} />}
        <div className="mt-5 flex flex-wrap justify-end gap-3"><button className="ap-btn2" onClick={() => go('voyage')}><BookOpen className="h-5 w-5" /> {L('Voir dans l’atlas', 'See it in the atlas')}</button>{!SANS_3D.has(open.id) && <button className="ap-btn" onClick={() => vol(open.id)} data-testid="fiche-3d"><Orbit className="h-5 w-5" /> {L('Y aller en 3D', 'Go there in 3D')}</button>}</div>
      </div>}</Modal>
    </Wrap>
  );
}
