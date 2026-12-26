import { Check, Download, FlaskConical, Orbit, ScanLine, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Bar, clock, Eclat, SearchBox } from '../components/ui';
import { ASTRE, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { BASES, fondee, has, MONDES } from '../lib/base';
import { L } from '../lib/i18n';
import { attente, BANDES, courbe, depouille, duree, exporte, fait, file, gravite, jette, lumiere, muet, niveau, place, preleve, releves, resultat, spectre, type, type Prise, type Refus } from '../lib/labo';
import { setPlace } from '../lib/music';
import { announce, read, unlock, useStore, write } from '../lib/storage';
import { big, length, num, temp } from '../lib/unites';
import { leNom } from '../univers/Comparer';
import { LIEU, type Lieu } from '../univers/lieux';
import { solide } from '../univers/Sol';

export const REFUS: Record<Refus, string> = { plein: L('La file est pleine. Attends une analyse ou agrandis le laboratoire.', 'The queue is full. Wait for an analysis or expand the lab.'), deja: L('Déjà analysé.', 'Already analysed.'), file: L('Déjà dans la file.', 'Already in the queue.'), inconnu: L('Rien à prélever ici.', 'Nothing to sample here.') };
const PRISE: Record<Prise, string> = { sol: L('au sol', 'from the ground'), orbite: L('à distance', 'from a distance') };
const NOM = { visible: L('Lumière visible', 'Visible light'), infrarouge: L('Infrarouge proche', 'Near infrared'), x: L('Rayons X', 'X-rays') };
/** Couleur d'une longueur d'onde visible, assombrie aux deux bouts comme pour l'œil. */
const teinte = (l: number) => { const n = l * 1000; const [r, g, b] = n < 440 ? [(440 - n) / 60, 0, 1] : n < 490 ? [0, (n - 440) / 50, 1] : n < 510 ? [0, 1, (510 - n) / 20] : n < 580 ? [(n - 510) / 70, 1, 0] : n < 645 ? [1, (645 - n) / 65, 0] : [1, 0, 0]; const k = n < 420 ? 0.35 + (0.65 * (n - 380)) / 40 : n > 700 ? 0.35 + (0.65 * (750 - n)) / 50 : 1; return `rgb(${[r, g, b].map((v) => Math.round(255 * Math.max(0, v) * k)).join()})`; };

function Spectre({ a }: { a: Astre }) {
  const s = useMemo(() => spectre(a), [a]); const y = useMemo(() => (s ? courbe(s) : []), [s]); const [vu, setVu] = useState<string | null>(null); useEffect(() => setVu(null), [a]);
  if (!s) return <div className="grid min-h-[260px] place-items-center rounded bg-nuit p-6 text-center text-lg text-encre-2" data-testid="lab-muet">{muet(a)}</div>;
  const [W, H] = [640, 250]; const [l0, l1] = BANDES[s.bande]; const X = (l: number) => ((l - l0) / (l1 - l0)) * W; const Y = (v: number) => H - 30 - v * (H - 62); const d = y.map((v, i) => `${i ? 'L' : 'M'}${((i / (y.length - 1)) * W).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const noms = [...new Set(s.raies.map((r) => r.nom))]; const pas = s.bande === 'visible' ? [0.4, 0.5, 0.6, 0.7] : s.bande === 'x' ? [2, 4, 6, 8] : [1, 2, 3, 4];
  return (
    <figure data-testid="lab-spectre">
      <div className="relative overflow-hidden rounded bg-nuit">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${L('Spectre de', 'Spectrum of')} ${a.name} : ${noms.join(', ') || L('aucune raie', 'no lines')}`}>
          <defs><linearGradient id="lab-arc">{Array.from({ length: 16 }, (_, i) => <stop key={i} offset={i / 15} stopColor={s.bande === 'visible' ? teinte(l0 + ((l1 - l0) * i) / 15) : s.bande === 'x' ? '#8fb7d6' : ['#c2603c', '#d98a4a', '#c9b06a', '#8fa9a0'][Math.floor(i / 4)]} />)}</linearGradient></defs>
          {pas.map((p) => <g key={p}><line x1={X(p)} x2={X(p)} y1="14" y2={H - 30} stroke="currentColor" opacity=".13" /><text x={X(p)} y={H - 10} textAnchor="middle" fontSize="15" fill="currentColor" opacity=".75">{s.bande === 'visible' ? `${p * 1000} nm` : s.bande === 'x' ? `${p} keV` : `${p} µm`}</text></g>)}
          <g key={a.id} className="ap-scan"><path d={`${d}L${W} ${H - 30}L0 ${H - 30}Z`} fill="url(#lab-arc)" opacity=".5" /><path d={d} fill="none" stroke="url(#lab-arc)" strokeWidth="2.5" />{vu && s.raies.filter((r) => r.nom === vu).map((r) => <line key={r.l} x1={X(r.l)} x2={X(r.l)} y1="12" y2={H - 30} stroke="#fff" strokeWidth="2" strokeDasharray="4 4" />)}</g>
        </svg>
        <span key={a.id} className="ap-scan-trait" aria-hidden />
      </div>
      <figcaption className="mt-3"><p className="text-lg leading-snug">{s.dit}</p>
        {noms.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{noms.map((n) => <button key={n} onClick={() => setVu(vu === n ? null : n)} aria-pressed={vu === n} className={`rounded border px-2.5 py-1 text-base first-letter:uppercase ${vu === n ? 'border-soleil bg-soleil text-nuit' : 'border-encre/35 hover:border-soleil'}`}>{n}</button>)}</div>}
        <p className="mt-2 text-base text-encre-2">{NOM[s.bande]}. {s.reel ? L('Raies observées, courbe redessinée.', 'Observed lines, redrawn curve.') : L('Modèle calculé d’après sa famille et sa température.', 'Model worked out from its family and temperature.')}</p></figcaption>
    </figure>
  );
}
const fois = (n: number) => { const b = n < 100 ? num(n, 1) : big(n); return L(`${b}${/(million|milliard)s?$/.test(b) ? ' de' : ''} fois`, `${b} times`); };
/** Le nom avec son article, pour les phrases. */
const nom = (a: Astre) => leNom(LIEU[a.id] ?? (a as unknown as Lieu)); const N = (a: Astre) => { const s = nom(a); return s[0].toUpperCase() + s.slice(1); };
/** Deux disques à la même échelle, et le trajet d'un rayon de lumière. */
function Echelle({ a }: { a: Astre }) {
  const [ref, setRef] = useState(''); const b = ASTRE[ref] ?? ASTRE[a.id === 'terre' ? 'lune' : a.r > 3e7 ? 'soleil' : 'terre']; const k = a.r / b.r; const [ra, rb] = k >= 1 ? [78, 78 / k] : [78 * k, 78]; const s = lumiere(a); const petit = Math.min(ra, rb) < 0.6;
  const n = Math.max(k, 1 / k); const dit = n < 1.05 ? L(`${N(a)} et ${nom(b)} ont presque la même taille.`, `${N(a)} and ${nom(b)} are almost the same size.`) : L(`${N(k >= 1 ? a : b)} est ${fois(n)} plus large que ${nom(k >= 1 ? b : a)}.`, `${N(k >= 1 ? a : b)} is ${fois(n)} wider than ${nom(k >= 1 ? b : a)}.`);
  return (
    <div className="ap-sheet p-5" data-testid="lab-echelle">
      <h2 className="text-2xl">{L('À la même échelle', 'At the same scale')}</h2>
      <svg viewBox="0 0 360 180" className="mt-2 block w-full" aria-hidden><circle cx="90" cy="90" r={Math.max(0.6, ra)} fill="#d9a066" /><circle cx="270" cy="90" r={Math.max(0.6, rb)} fill="#6f9fc4" />{petit && <circle cx={ra < rb ? 90 : 270} cy="90" r="9" fill="none" stroke="currentColor" strokeDasharray="3 3" />}</svg>
      <div className="flex justify-between gap-4 text-center text-lg font-semibold"><span className="flex-1">{a.name}</span><span className="flex-1">{b.name}</span></div>
      <p className="mt-2 text-lg leading-snug">{dit}{petit && ` ${L('Le petit cercle montre où il se cache.', 'The small circle shows where it hides.')}`}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">{['lune', 'terre', 'jupiter', 'soleil'].filter((i) => i !== a.id).map((i) => <button key={i} aria-pressed={b.id === i} onClick={() => (sfx.click(), setRef(i))} className={`rounded border px-2.5 py-1 text-base ${b.id === i ? 'border-soleil bg-soleil text-nuit' : 'border-encre/35 hover:border-soleil'}`}>{ASTRE[i].name}</button>)}</div>
      <h2 className="mt-6 text-2xl">{L('Le trajet de la lumière', 'How long light takes')}</h2>
      <div className="relative mt-4 h-px bg-encre/40"><span className="absolute -left-0.5 -top-1 h-2 w-2 rounded-full bg-[#6f9fc4]" /><span className="absolute -right-0.5 -top-1 h-2 w-2 rounded-full bg-[#d9a066]" />{a.id !== 'terre' && <span key={a.id} className="ap-photon" aria-hidden />}</div>
      <p className="mt-3 text-lg leading-snug">{a.id === 'terre' ? L('Tu y es déjà.', 'You are already there.') : a.id === 'voielactee' ? L('Tu es dedans.', 'You are inside it.') : L(`Sa lumière met ${duree(s)} pour venir jusqu’à nous. On voit donc cet astre tel qu’il était au départ de cette lumière.`, `Its light takes ${duree(s)} to reach us, so we see it as it was when that light set out.`)}</p>
    </div>
  );
}
const depart = () => { const q = new URLSearchParams(window.location.hash.split('?')[1] ?? ''); const c = q.get('cible') ?? read('lab:cible', 'mars'); return ASTRE[c] ? c : 'mars'; };
/** Le laboratoire : lire un astre, analyser ce qu'on en rapporte, le comparer. */
export function Lab({ go }: { go: (to: string) => void }) {
  useStore(1000); const [id, setId] = useState(depart); const a = ASTRE[id]; const [dit, setDit] = useState(''); const [tout, setTout] = useState(false);
  useEffect(() => { const f = () => { if (window.location.hash.includes('cible=')) setId(depart()); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { write('lab:cible', id); setDit(''); unlock('labo1'); }, [id]); useEffect(() => setPlace('capsule'), []);
  const n = niveau(); const l = file(); const now = Date.now(); const pretes = l.filter((x) => x.fin && x.fin <= now).length; const vus = releves().filter((r) => ASTRE[r.id]).reverse(); const g = gravite(a);
  const prends = (s: Prise) => { const r = preleve(id, s); if (r) sfx.click(); else sfx.discover(); setDit(r ? REFUS[r] : n ? L('Ajouté à la file.', 'Added to the queue.') : L('Rangé. Il sera analysé dès que tu auras un laboratoire.', 'Stored. It will be analysed once you have a lab.')); };
  const lis = () => { const r = depouille(); if (!r.eclats) return; sfx.cash(); announce(L('Analyses dépouillées', 'Results are in'), `${r.ids.map((i) => ASTRE[i]?.name).join(', ')} : ${L(`+${num(r.eclats)} éclats`, `+${num(r.eclats)} sparks`)}`); };
  const tele: [string, string][] = [[L('Type', 'Type'), type(a)], [L('Diamètre', 'Diameter'), length(a.r * 2)], [L('Distance', 'Distance'), a.id === 'terre' ? L('sous tes pieds', 'under your feet') : length(a.d * 9.461e12)]];
  if (a.t !== null && a.kind !== 'craft') tele.push([L('Température', 'Temperature'), temp(a.t)]); if (g) tele.push([L('Gravité', 'Gravity'), g > 1000 ? L(`${fois(g / 9.81)} celle de la Terre`, `${fois(g / 9.81)} Earth’s`) : L(`${num(g, 2)} m/s², soit ${num((g / 9.81) * 70, g < 1 ? 1 : 0)} kg ressentis pour 70`, `${num(g, 2)} m/s², so 70 kg would feel like ${num((g / 9.81) * 70, g < 1 ? 1 : 0)}`)]); if (a.y) tele.push([a.kind === 'craft' ? L('Lancement', 'Launched') : L('Découverte', 'Discovered'), String(a.y)]);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3"><div><h1 className="text-4xl sm:text-5xl">{L('Laboratoire', 'Laboratory')}</h1><p className="mt-1 max-w-2xl text-lg leading-snug text-papier/85">{n ? L(`Niveau ${n}. File de ${place()} échantillons, ${clock(attente('orbite'))} par relevé, ${clock(attente('sol'))} par échantillon.`, `Level ${n}. Queue of ${place()} samples, ${clock(attente('orbite'))} per reading, ${clock(attente('sol'))} per sample.`) : L('Les lectures marchent déjà. Pour analyser des échantillons, construis un laboratoire dans une base.', 'Readings already work. To analyse samples, build a laboratory in one of your bases.')}</p></div>
        <div className="flex flex-wrap gap-2">{MONDES.filter(fondee).map((w) => <button key={w} className="ap-ghost !px-4 !py-2 !text-base" onClick={() => (sfx.click(), go(`base?monde=${w}`))}>{BASES[w].nom} <span className="tabular-nums opacity-75">{has(w).labo ?? 0}/5</span></button>)}</div></div>
      <div className="mt-5"><SearchBox onPick={(x) => { sfx.click(); setId(x.id); }} /></div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <div className="ap-sheet p-5" data-testid="lab-cible" data-id={id}>
            <h2 className="flex items-center gap-2 text-3xl"><ScanLine className="h-7 w-7 text-soleil" /> {a.name}</h2><div className="mt-4"><Spectre a={a} /></div>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1 border-t border-encre/15 pt-4 text-lg leading-snug" data-testid="lab-tele">{tele.map(([k, v]) => <div key={k} className="contents"><dt className="text-encre-2">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button className="ap-btn !py-2 !text-lg" disabled={fait(id, 'orbite') || l.some((x) => x.id === id && x.s === 'orbite')} onClick={() => prends('orbite')} data-testid="lab-orbite"><Orbit className="h-5 w-5" /> {fait(id, 'orbite') ? L('Relevé fait', 'Reading done') : L('Faire un relevé', 'Take a reading')}</button>
              {solide(id) && !fait(id, 'sol') && <button className="ap-btn2 !py-2 !text-lg" onClick={() => (sfx.warp(), go(`univers?vers=${id}&sol=1`))} data-testid="lab-sol">{L('Aller prélever au sol', 'Go and sample the ground')}</button>}
              <p className="text-lg text-encre-2" aria-live="polite" data-testid="lab-dit">{dit}</p>
            </div>
          </div>
          <div className="ap-sheet p-5" data-testid="lab-releves"><div className="flex flex-wrap items-center gap-2"><h2 className="flex-1 text-2xl">{L('Relevés', 'Results')} <span className="tabular-nums text-encre-2">{vus.length}</span></h2>{vus.length > 0 && (['txt', 'json'] as const).map((k) => <button key={k} className="ap-btn2 !px-3 !py-1.5 !text-base" onClick={() => { sfx.click(); exporte(k); unlock('labexport'); }} data-testid={`lab-${k}`}><Download className="h-4 w-4" /> {k === 'txt' ? L('Texte', 'Text') : 'JSON'}</button>)}</div>
            {vus.length ? <ul className="mt-3 divide-y divide-encre/15">{(tout ? vus : vus.slice(0, 6)).map((r) => <li key={`${r.id}${r.s}`} className="py-3"><button className="text-left text-xl font-semibold hover:text-soleil" onClick={() => { sfx.click(); setId(r.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>{ASTRE[r.id].name}</button> <span className="text-base text-encre-2">{PRISE[r.s]}</span><p className="text-lg leading-snug">{resultat(r)}</p></li>)}</ul> : <p className="mt-2 text-lg text-encre-2">{L('Rien encore. Lance un premier relevé.', 'Nothing yet. Start a first reading.')}</p>}
            {!tout && vus.length > 6 && <button className="mt-2 font-semibold text-soleil hover:underline" onClick={() => setTout(true)}>{L('Tout voir', 'Show all')}</button>}</div>
        </div>
        <div className="space-y-5">
          <div className="ap-sheet p-5" data-testid="lab-file"><h2 className="flex items-center gap-2 text-2xl"><FlaskConical className="h-6 w-6" /> {L('File d’analyses', 'Analysis queue')} <span className="tabular-nums text-encre-2">{l.length}/{place()}</span></h2>
            {l.length ? <ul className="mt-3 space-y-3">{l.map((x, i) => { const T = attente(x.s); const reste = x.fin ? x.fin - now : T; const encours = !!x.fin && reste > 0 && (i === 0 || (l[i - 1].fin ?? 0) <= now); return <li key={`${x.id}${x.s}`}><div className="flex items-center gap-2 text-lg leading-snug"><span className="flex-1"><b className="font-semibold">{ASTRE[x.id]?.name}</b> <span className="text-encre-2">{PRISE[x.s]}</span></span>{x.fin && reste <= 0 ? <Check className="h-5 w-5 text-canard" aria-label={L('Prêt', 'Ready')} /> : <><span className="tabular-nums text-encre-2">{encours ? clock(reste) : L('en attente', 'waiting')}</span><button className="p-1 text-encre-2 hover:text-soleil" onClick={() => (sfx.click(), jette(x.id, x.s))} aria-label={L(`Retirer ${ASTRE[x.id]?.name}`, `Remove ${ASTRE[x.id]?.name}`)}><Trash2 className="h-4 w-4" /></button></>}</div><Bar k={!x.fin ? 0 : reste <= 0 ? 1 : encours ? 1 - reste / T : 0} className="mt-1 !h-2" /></li>; })}</ul> : <p className="mt-2 text-lg text-encre-2">{L('La file est vide.', 'The queue is empty.')}</p>}
            <button className="ap-btn mt-4 w-full" disabled={!pretes} onClick={lis} data-testid="lab-lire"><Eclat /> {pretes ? L(`Dépouiller ${pretes} ${pretes > 1 ? 'analyses' : 'analyse'}`, `Read ${pretes} ${pretes > 1 ? 'results' : 'result'}`) : L('Rien de prêt', 'Nothing ready')}</button></div>
          <Echelle a={a} />
        </div>
      </div>
    </section>
  );
}
