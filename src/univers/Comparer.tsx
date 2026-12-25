import { Check, Layers, Link2, Maximize, Plus, Save, Table2, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro } from '../components/Astro';
import { ASTRE, fold } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { PHOTO, photoUrl } from '../lib/photos';
import { read, write } from '../lib/storage';
import { big, length, num } from '../lib/unites';
import { LIEU, LIEUX, RAYONS, type Lieu, type Rayon } from './lieux';

const FR = L('fr', 'en') === 'fr';
/** Le nom avec son article : « la Terre », « l’amas de Persée », « Jupiter ». */
export const leNom = (l: Lieu) => {
  const n = l.name;
  if (!FR) return l.id === 'soleil' || l.id === 'lune' || /(Nebula|Galaxy|Cluster|Cloud|Galaxies|Star|Pillars|Way)$/.test(n) ? `the ${n.replace(/^The /, '')}` : n;
  if (/^((Les|La|Le)\s|L’)/.test(n)) return n[0].toLowerCase() + n.slice(1);
  if (/^(Terre|Lune|Voie lactée|Station)\b/.test(n)) return `la ${n}`;
  if (/^(Soleil|Champ|Fond|Trou|Petit|Grand|Double|Quintette|Sextette|Rectangle|Télescope|Pulsar)\b/.test(n)) return `le ${/^(Soleil|Petit|Grand)/.test(n) ? n : n[0].toLowerCase() + n.slice(1)}`;
  if (/^(Nébuleuse|Galaxie|Supernova|Patte|Trompe|Rose|Grande|Tête|Comète)(?![\wé])/.test(n)) return `la ${n[0].toLowerCase()}${n.slice(1)}`;
  if (/^(Galaxies|Dentelles|Falaises|Pléiades|Piliers)/.test(n)) return `les ${/^P/.test(n) ? n : n[0].toLowerCase() + n.slice(1)}`;
  if (/^Œil/.test(n)) return `l’${n}`;
  if (/^(Amas|Étoile)/.test(n)) return `l’${n[0].toLowerCase()}${n.slice(1)}`;
  return n;
};
const haut = (s: string) => s[0].toUpperCase() + s.slice(1);
const petit = (km: number) => { const m = km * 1000; return m < 0.01 ? `${num(m * 1000, m < 0.001 ? 2 : 0)} mm` : m < 1 ? `${num(m * 100, m < 0.1 ? 1 : 0)} cm` : m < 1000 ? `${num(m, m < 10 ? 1 : 0)} m` : length(km); };
const fois = (n: number) => { const b = n < 10 ? num(n, 1) : big(n); return L(`${b}${/(million|milliard)s?$/.test(b) ? ' de' : ''} fois`, `${b} times`); };

/** Comparaisons toutes prêtes, de la plus proche à la plus folle. */
export const PAIRES: { name: string; ids: string[] }[] = [
  { name: L('De la Terre à TON 618', 'From Earth to TON 618'), ids: ['terre', 'jupiter', 'soleil', 'betelgeuse', 'sgra', 'ton618'] },
  { name: L('Toutes les planètes', 'All the planets'), ids: ['mercure', 'venus', 'terre', 'mars', 'jupiter', 'saturne', 'uranus', 'neptune'] },
  { name: L('La Terre et ses jumelles possibles', 'Earth and its possible twins'), ids: ['mars', 'terre', 'trappist', 'proximab', 'kepler186', 'kepler452', 'k218'] },
  { name: L('Les plus grandes lunes', 'The largest moons'), ids: ['lune', 'io', 'europe', 'ganymede', 'callisto', 'titan', 'triton'] },
  { name: L('Des rochers et une station', 'Space rocks and a station'), ids: ['iss', 'apophis', 'bennu', 'tchouri', 'halley', 'phobos'] },
  { name: L('Du Soleil aux étoiles géantes', 'From the Sun to giant stars'), ids: ['soleil', 'sirius', 'rigel', 'aldebaran', 'betelgeuse', 'stephenson'] },
  { name: L('Les étoiles mortes face à la Terre', 'Dead stars next to Earth'), ids: ['vela', 'gaia', 'siriusb', 'vanmaanen', 'terre'] },
  { name: L('Trous noirs, du petit au monstre', 'Black holes, small to monstrous'), ids: ['cygnus', 'sgra', 'm31trou', 'm87', 'ton618'] },
  { name: L('Nébuleuses', 'Nebulae'), ids: ['chat', 'lyre', 'crabe', 'orion', 'rosette', 'tarentule'] },
  { name: L('Galaxies', 'Galaxies'), ids: ['petitnuage', 'triangle', 'andromede', 'moulinet', 'ic1101'] },
].map((p) => ({ ...p, ids: p.ids.filter((i) => LIEU[i]) })).filter((p) => p.ids.length > 1);

/** Petite image d'un lieu, chargée seulement quand elle devient visible. */
export function Vignette({ l, className = 'h-11 w-11' }: { l: Lieu; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [vu, setVu] = useState(false);
  const [rate, setRate] = useState(false);
  useEffect(() => { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVu(true); io.disconnect(); } }, { rootMargin: '80px' }); io.observe(ref.current!); return () => io.disconnect(); }, []);
  const t = l.t || 5500; const teinte = l.rayon === 'sys' ? '#a39a8c' : l.rayon === 'exo' && l.role === 'planete' ? (t > 1000 ? '#e0703a' : t > 330 ? '#c9a27a' : t > 200 ? '#6fa3c4' : '#a9c3d6') : t > 9000 ? '#bcd2ff' : t > 6200 ? '#fff4e2' : t > 4600 ? '#ffd58a' : '#ff9a5a';
  return (
    <span ref={ref} className={`relative block shrink-0 overflow-hidden rounded-full bg-nuit ${className}`} aria-hidden>
      {vu && (ASTRE[l.id] ? <Astro id={l.id} art={ASTRE[l.id].art} className="h-full w-full" /> : PHOTO[l.id] && !rate ? <img src={photoUrl(l.id, 250)} alt="" className="h-full w-full object-cover" onError={() => setRate(true)} /> : l.forme === 'trou' ? <span className="absolute inset-[22%] rounded-full bg-black shadow-[0_0_0_2px_#ffb454,0_0_9px_3px_#c2602a]" /> : <span className="absolute inset-[14%] rounded-full" style={{ background: `radial-gradient(circle at 34% 32%, ${teinte}, ${teinte} 30%, #0a0e15 118%)` }} />)}
    </span>
  );
}

/** Au-delà, l'écran devient illisible. */
const MAX = 16;
export type Vue = 'cote' | 'dedans' | 'tableau';
export const mesurable = (l: Lieu) => l.forme !== 'fond' && l.forme !== 'galaxie' && l.forme !== 'rien' && l.vol?.sorte !== 'champ';
/** Repères connus, du plus petit au plus grand. Ils accompagnent d'office l'objet choisi. */
const REPERES = ['iss', 'bennu', 'halley', 'lune', 'terre', 'jupiter', 'soleil', 'aldebaran', 'betelgeuse', 'sgra', 'ton618', 'chat', 'crabe', 'orion', 'tarentule', 'petitnuage', 'andromede', 'ic1101'].filter((i) => LIEU[i]).sort((a, b) => LIEU[a].r - LIEU[b].r);
export const famille = (l: Lieu) => {
  const autres = REPERES.filter((i) => i !== l.id && Math.abs(LIEU[i].r / l.r - 1) > 0.12); const plus = autres.filter((i) => LIEU[i].r > l.r).slice(0, 2); const moins = autres.filter((i) => LIEU[i].r < l.r).slice(-(4 - plus.length - (plus.length > 1 ? 1 : 0)));
  return [...moins, l.id, ...plus];
};
const ronde = (l: Lieu) => !['image', 'galaxie', 'engin'].includes(l.forme);
const nomme = (ids: string[]) => { const n = [...ids].sort((a, b) => LIEU[a].r - LIEU[b].r).map((i) => LIEU[i].name); return n.length > 3 ? `${n.slice(0, 2).join(', ')}… ${n[n.length - 1]}` : n.join(', '); };
const memes = (a: string[], b: string[]) => a.length === b.length && a.every((i) => b.includes(i));

/** Choisir ce que l'on compare : on coche autant d'objets que l'on veut, puis on les aligne d'un coup. */
export function Choix({ ids, visible, onOk, onClose }: { ids: string[]; visible: (l: Lieu) => boolean; onOk: (ids: string[]) => void; onClose: () => void }) {
  const [pris, setPris] = useState(ids);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Rayon>('sys');
  const [miens, setMiens] = useState(() => read<string[][]>('tailles', []).map((v) => v.filter((i) => LIEU[i])).filter((v) => v.length > 1));
  const garde = (v: string[][]) => { setMiens(v); write('tailles', v); };
  const list = useMemo(() => LIEUX.filter((x) => mesurable(x) && visible(x) && (q.trim() ? x.both.some((n) => fold(n).includes(fold(q))) : x.rayon === tab)).sort((a, b) => a.r - b.r), [q, tab, visible]);
  const coche = (id: string) => { if (!pris.includes(id) && pris.length >= MAX) return sfx.wrong(); sfx.click(); setPris(pris.includes(id) ? pris.filter((x) => x !== id) : [...pris, id]); };
  const range = [...pris].sort((a, b) => LIEU[a].r - LIEU[b].r); const pret = pris.length > 1;
  return (
    <div className="ap-sheet absolute inset-x-3 bottom-3 top-16 z-10 flex flex-col p-4 sm:left-auto sm:right-5 sm:w-[min(620px,calc(100%-2.5rem))]" data-testid="u-choix">
      <div className="flex items-center gap-2"><input className="ap-input !py-2 !text-lg" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Chercher ce que tu veux comparer', 'Search for something to compare')} aria-label={L('Chercher ce que tu veux comparer', 'Search for something to compare')} /><button className="shrink-0 p-2" onClick={onClose} aria-label={L('Fermer', 'Close')}><X className="h-6 w-6" /></button></div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-y-auto">
        {!q && <div className="ap-file flex shrink-0 gap-1.5 overflow-x-auto pb-1 sm:flex-wrap" aria-label={L('Comparaisons toutes prêtes', 'Ready-made comparisons')}>
          {miens.map((v) => <span key={v.join()} className={`flex shrink-0 items-center rounded ${memes(v, pris) ? 'bg-canard text-nuit' : 'bg-canard/20'}`}><button onClick={() => (sfx.click(), setPris(v))} className="whitespace-nowrap py-1 pl-2.5 text-[15px]" data-testid="u-mienne">{nomme(v)}</button><button onClick={() => (sfx.click(), garde(miens.filter((x) => x !== v)))} className="p-1.5" aria-label={L(`Oublier la comparaison ${nomme(v)}`, `Forget the comparison ${nomme(v)}`)}><X className="h-3.5 w-3.5" /></button></span>)}
          {PAIRES.map((p) => <button key={p.name} onClick={() => (sfx.click(), setPris(p.ids))} aria-pressed={memes(p.ids, pris)} className={`shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-[15px] ${memes(p.ids, pris) ? 'bg-canard text-nuit' : 'bg-tole-2 hover:bg-encre-3'}`} data-testid="u-paire">{p.name}</button>)}
        </div>}
        {!q && <div className="ap-file mt-3 flex shrink-0 gap-1 overflow-x-auto border-b border-encre-3 sm:flex-wrap" role="tablist">{RAYONS.map((r) => { const n = pris.filter((i) => LIEU[i].rayon === r.id).length; return <button key={r.id} role="tab" aria-selected={tab === r.id} onClick={() => (sfx.click(), setTab(r.id))} className={`-mb-px shrink-0 whitespace-nowrap border-b-2 px-2 py-1.5 text-[15px] font-semibold ${tab === r.id ? 'border-soleil text-soleil' : 'border-transparent text-encre-2 hover:text-encre'}`}>{r.name}{n > 0 && <span className="ml-1.5 text-canard">{n}</span>}</button>; })}</div>}
        <ul className="mt-2 grid gap-x-2 sm:grid-cols-2">{list.map((x) => { const on = pris.includes(x.id); return (
          <li key={x.id}><button role="checkbox" aria-checked={on} onClick={() => coche(x.id)} disabled={!on && pris.length >= MAX} className={`flex w-full items-center gap-3 rounded px-2 py-1.5 text-left disabled:opacity-40 ${on ? 'bg-tole-2' : 'hover:bg-tole-2/60'}`} data-testid="u-coche" data-id={x.id}>
            <Vignette l={x} className="h-10 w-10" /><span className="min-w-0 flex-1 leading-tight"><span className="block text-base font-medium leading-tight">{x.name}</span><span className="block text-sm text-encre-2">{length(x.r * 2)}</span></span>
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded border-2 ${on ? 'border-canard bg-canard text-nuit' : 'border-encre/35'}`}>{on && <Check className="h-4 w-4" strokeWidth={3.5} />}</span>
          </button></li>); })}
        </ul>
        {!list.length && <p className="py-8 text-center text-lg text-encre-2">{L('Rien à ce nom. Essaie « Mars » ou « Orion ».', 'Nothing by that name. Try “Mars” or “Orion”.')}</p>}
      </div>
      <div className="mt-3 border-t border-encre-3 pt-3">
        {range.length > 0 && <ul className="ap-file mb-3 flex gap-1.5 overflow-x-auto" data-testid="u-pris">{range.map((i) => <li key={i} className="shrink-0"><button onClick={() => coche(i)} className="group relative block rounded-full" aria-label={L(`Retirer ${LIEU[i].name}`, `Remove ${LIEU[i].name}`)} title={LIEU[i].name}><Vignette l={LIEU[i]} className="h-11 w-11" /><span className="absolute inset-0 grid place-items-center rounded-full bg-black/70 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><X className="h-5 w-5" /></span></button></li>)}</ul>}
        <div className="flex items-center gap-2">
          <p className="min-w-0 flex-1 text-base leading-tight text-encre-2">{pris.length >= MAX ? L(`${MAX} objets, c’est le maximum.`, `${MAX} objects is the maximum.`) : pret ? L(`${pris.length} objets cochés`, `${pris.length} objects ticked`) : L('Coche au moins deux objets.', 'Tick at least two objects.')}</p>
          {pris.length > 0 && <button className="p-2 text-encre-2 hover:text-encre" onClick={() => (sfx.click(), setPris([]))} aria-label={L('Tout décocher', 'Untick everything')} title={L('Tout décocher', 'Untick everything')}><Trash2 className="h-5 w-5" /></button>}
          {pret && !miens.some((v) => memes(v, pris)) && !PAIRES.some((p) => memes(p.ids, pris)) && <button className="p-2 text-encre-2 hover:text-encre" onClick={() => (sfx.discover(), garde([[...pris], ...miens].slice(0, 12)))} aria-label={L('Garder cette comparaison', 'Keep this comparison')} title={L('Garder cette comparaison', 'Keep this comparison')} data-testid="u-garder"><Save className="h-5 w-5" /></button>}
          <button className="ap-btn !px-5 !py-2 !text-base" disabled={!pret} onClick={() => onOk(pris)} data-testid="u-aligner">{L('Comparer', 'Compare')}</button>
        </div>
      </div>
    </div>
  );
}

/** Tous les rapports de taille d'un coup, par rapport à l'objet de son choix. */
function Tableau({ list, ref0, onRef, onGo }: { list: Lieu[]; ref0: Lieu; onRef: (id: string) => void; onGo: (id: string) => void }) {
  const rap = (n: number) => (n >= 1 ? `× ${n < 100 ? num(n, n < 10 ? 2 : 1) : big(n)}` : `÷ ${1 / n < 100 ? num(1 / n, 1 / n < 10 ? 2 : 1) : big(1 / n)}`);
  return (
    <div className="max-h-[min(40vh,30rem)] sm:max-h-[min(56vh,30rem)] overflow-auto rounded-lg bg-black/80 backdrop-blur-sm" data-testid="u-tableau">
      <table className="w-full border-collapse sm:min-w-[34rem] text-left text-[15px] sm:text-base">
        <caption className="px-2.5 pb-1 pt-3 sm:px-4 text-left text-lg leading-snug">{L(`Tout est mesuré par rapport à ${leNom(ref0)}. Clique sur un nom pour changer de référence.`, `Everything is measured against ${leNom(ref0)}. Click a name to change the reference.`)}</caption>
        <thead className="sticky top-0 bg-black text-sm text-papier/70"><tr><th className="px-2.5 py-2 font-medium sm:px-4">{L('Objet', 'Object')}</th><th className="px-1.5 py-2 text-right sm:px-3 font-medium">{L('Diamètre', 'Diameter')}</th><th className="px-1.5 py-2 text-right sm:px-3 font-medium">{L('Largeur', 'Width')}</th><th className="px-1.5 py-2 text-right sm:px-3 font-medium max-sm:hidden">{L('Volume', 'Volume')}</th><th className="px-4 py-2 text-right font-medium max-sm:hidden">{L(`Si ${leNom(ref0)} faisait 1 cm`, `If ${leNom(ref0)} were 1 cm`)}</th></tr></thead>
        <tbody>{[...list].reverse().map((x) => { const k = x.r / ref0.r; const moi = x.id === ref0.id; return (
          <tr key={x.id} className={moi ? 'bg-soleil/15' : 'border-t border-papier/10'}>
            <td className="px-2.5 py-1.5 sm:px-4"><span className="flex items-center gap-2 sm:gap-2.5"><button onClick={() => onGo(x.id)} aria-label={L(`Voir ${x.name}`, `See ${x.name}`)}><Vignette l={x} className="h-9 w-9" /></button><button onClick={() => onRef(x.id)} aria-pressed={moi} className={`text-left font-semibold leading-tight hover:text-soleil ${moi ? 'text-soleil' : ''}`} data-testid="u-ref" data-id={x.id}>{x.name}</button></span></td>
            <td className="px-1.5 py-1.5 sm:whitespace-nowrap sm:px-3 text-right tabular-nums">{length(x.r * 2)}</td>
            <td className="px-1.5 py-1.5 whitespace-nowrap sm:px-3 text-right tabular-nums">{moi ? L('référence', 'reference') : rap(k)}</td>
            <td className="px-1.5 py-1.5 sm:whitespace-nowrap sm:px-3 text-right tabular-nums max-sm:hidden">{moi || !ronde(x) || !ronde(ref0) ? '' : rap(k ** 3)}</td>
            <td className="whitespace-nowrap px-4 py-1.5 text-right tabular-nums max-sm:hidden">{petit(k * 1e-5)}</td>
          </tr>); })}
        </tbody>
      </table>
    </div>
  );
}

/** Bas de l'écran pendant une comparaison : les objets, leurs rapports de taille, et les façons de les regarder. */
export function Comparer({ ids, at, vue, onVue, onGo, onIds, onAdd, onTout, onStop }: { ids: string[]; at: string; vue: Vue; onVue: (v: Vue) => void; onGo: (id: string) => void; onIds: (ids: string[]) => void; onAdd: () => void; onTout: () => void; onStop: () => void }) {
  const [choisi, setChoisi] = useState('');
  const [copie, setCopie] = useState(false);
  const list = ids.map((i) => LIEU[i]).sort((a, b) => a.r - b.r);
  const i = Math.max(0, list.findIndex((x) => x.id === at)); const f = list[i];
  // Sans référence choisie, on compare à la Terre si elle est là, sinon au plus petit.
  const ref0 = list.find((x) => x.id === choisi) ?? list.find((x) => x.id === 'terre') ?? list[0];
  const p = ref0.id !== f.id ? ref0 : list[i - 1] ?? list[i + 1]; const [g, m] = f.r >= p.r ? [f, p] : [p, f]; const k = g.r / m.r; const rond = ronde(g) && ronde(m);
  const bar = useRef<HTMLUListElement>(null);
  useEffect(() => { bar.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, [at]);
  const lien = () => { sfx.click(); void navigator.clipboard?.writeText(`${window.location.origin}${window.location.pathname}#/univers?comparer=${list.map((x) => x.id).join(',')}`).then(() => { setCopie(true); window.setTimeout(() => setCopie(false), 1800); }, () => undefined); };
  const pluriel = /^les /.test(leNom(g));
  const vues: [Vue, string, typeof Layers][] = [['cote', L('Côte à côte', 'Side by side'), Maximize], ['dedans', L('Emboîtés', 'Nested'), Layers], ['tableau', L('Tableau', 'Table'), Table2]];
  return (
    <div className="pointer-events-auto" data-testid="u-comparer">
      {vue === 'tableau' ? <Tableau list={list} ref0={ref0} onRef={(id) => (sfx.click(), setChoisi(id))} onGo={onGo} /> : <p className="max-w-3xl text-base leading-snug [text-shadow:0_1px_4px_#000] sm:text-lg" aria-live="polite" data-testid="u-rapport">
        {L(`${haut(leNom(g))} ${pluriel ? 'sont' : 'est'} ${fois(k)} plus ${pluriel ? 'larges' : 'large'} que ${leNom(m)}.`, `${haut(leNom(g))} is ${fois(k)} as wide as ${leNom(m)}.`)}
        {rond && k ** 3 >= 2 && k < 1e4 && ` ${L(`Son volume contiendrait ${fois(k ** 3)} ${leNom(m)}.`, `It could hold ${leNom(m)} ${fois(k ** 3)} over.`)}`}
        <span className="max-sm:hidden">{` ${L(`Si ${leNom(m)} avait la taille d’une bille, il faudrait ${petit(k * 1.6e-5)} pour ${leNom(g)}.`, `If ${leNom(m)} were a marble, ${leNom(g)} would be ${petit(k * 1.6e-5)} across.`)}`}</span>
      </p>}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex rounded bg-black/60 p-0.5" role="group" aria-label={L('Façon de regarder', 'How to look')}>{vues.map(([v, n, Icone]) => <button key={v} onClick={() => (sfx.click(), onVue(v))} aria-pressed={vue === v} className={`flex items-center gap-1.5 whitespace-nowrap rounded px-2.5 py-1.5 text-[15px] font-semibold ${vue === v ? 'bg-papier text-nuit' : 'text-papier/80 hover:text-papier'}`} data-testid={`u-vue-${v}`}><Icone className="h-4 w-4" /> {n}</button>)}</div>
        {vue !== 'tableau' && <button onClick={onTout} className="flex items-center gap-1.5 text-[15px] font-semibold text-soleil hover:underline" data-testid="u-tout"><Maximize className="h-4 w-4" /> {L('Tout voir', 'See them all')}</button>}
        {vue !== 'tableau' && <label className="flex items-center gap-2 text-[15px] text-papier/80"><span className="max-sm:sr-only">{L('Par rapport à', 'Compared with')}</span><select value={ref0.id} onChange={(e) => (sfx.click(), setChoisi(e.target.value))} className="max-w-[8rem] rounded sm:max-w-[11rem] border border-papier/30 bg-nuit px-2 py-1 text-papier" data-testid="u-reference">{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        <button onClick={lien} className="flex items-center gap-1.5 text-[15px] font-semibold text-papier/80 hover:text-papier" data-testid="u-lien" aria-label={L('Copier le lien', 'Copy link')}>{copie ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />} <span className={copie ? '' : 'max-sm:hidden'}>{copie ? L('Lien copié', 'Link copied') : L('Copier le lien', 'Copy link')}</span></button>
        <button className="ml-auto text-[15px] font-semibold text-soleil underline sm:hidden" onClick={onStop} data-testid="u-fin2">{L('Terminer', 'Done')}</button>
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-end gap-3 sm:flex-nowrap">
        <ul ref={bar} className="flex w-full min-w-0 flex-1 gap-1 max-sm:basis-full overflow-x-auto pb-1 ap-file">{list.map((x) => (
          <li key={x.id} className="group relative shrink-0">
            <button onClick={() => onGo(x.id)} aria-current={x.id === f.id} className={`flex items-center gap-2.5 rounded py-1.5 pl-1.5 pr-8 text-left leading-tight ${x.id === f.id ? 'bg-tole-2' : 'hover:bg-tole/80'}`} data-testid="u-duo" data-id={x.id}><Vignette l={x} className="h-10 w-10" /><span><span className="block whitespace-nowrap text-base font-semibold">{x.name}</span><span className="block whitespace-nowrap text-sm text-encre-2">{length(x.r * 2)}</span></span></button>
            {list.length > 2 && <button onClick={() => (sfx.click(), onIds(ids.filter((q) => q !== x.id)))} className="absolute right-1 top-1 rounded p-1 text-encre-2 hover:text-papier" aria-label={L(`Retirer ${x.name}`, `Remove ${x.name}`)}><X className="h-4 w-4" /></button>}
          </li>))}
        </ul>
        <button className="ap-btn2 shrink-0 !px-4 !py-2 max-sm:hidden" onClick={onAdd} data-testid="u-ajouter"><Plus className="h-5 w-5" /> {L('Choisir les objets', 'Pick objects')}</button>
        <button className="ap-btn shrink-0 !px-4 !py-2 !text-base max-sm:hidden" onClick={onStop} data-testid="u-fin">{L('Terminer', 'Done')}</button>
      </div>
    </div>
  );
}
