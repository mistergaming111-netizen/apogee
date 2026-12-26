import { ArrowLeft, Check, Rocket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Choice } from '../components/Choice';
import { Cliche } from '../components/Cliche';
import { Bar } from '../components/ui';
import { CHAPITRES, type Chapitre } from '../data/chapitres';
import { sfx } from '../lib/audio';
import { avance, enCours, ETAPES, faits, finis, indice, questions, reussie, SEUIL, valide, visites, type Etape, type Gain } from '../lib/chapitres';
import { L } from '../lib/i18n';
import type { Question } from '../lib/questions';
import { spot, write } from '../lib/storage';
import { LIEU } from '../univers/lieux';

/** Une série de questions, puis le résultat. */
function Serie({ c, e, onClose }: { c: Chapitre; e: Etape; onClose: () => void }) {
  const [qs, setQs] = useState<Question[]>(() => questions(c, e)); const [i, setI] = useState(0); const bons = useRef(0); const [fin, setFin] = useState<Gain | null>(null);
  const haut = useRef<HTMLDivElement>(null); useEffect(() => haut.current?.scrollIntoView({ block: 'start' }), [i, fin]);
  const suite = (ok: boolean) => {
    if (ok) bons.current++; if (qs[i].found) spot(qs[i].found);
    if (i < qs.length - 1) { setI(i + 1); return; }
    const part = bons.current / qs.length; setFin(valide(c, e, part)); (part >= SEUIL ? sfx.victory : sfx.wrong)();
  };
  const refais = () => { bons.current = 0; setQs(questions(c, e)); setI(0); setFin(null); };
  const ok = bons.current / qs.length >= SEUIL;
  if (fin) return (
    <div ref={haut} className="ap-sheet ap-pop scroll-mt-20 p-6" data-testid="chap-fin" data-ok={ok}>
      <h2 className="text-4xl">{ok ? L('Étape réussie', 'Stage complete') : L('Pas encore', 'Not yet')}</h2>
      <p className="mt-2 text-xl">{L(`${bons.current} bonnes réponses sur ${qs.length}.`, `${bons.current} right answers out of ${qs.length}.`)} {!ok && L(`Il en faut ${Math.ceil(qs.length * SEUIL)}.`, `You need ${Math.ceil(qs.length * SEUIL)}.`)}{fin.eclats > 0 && ` ${L(`Tu gagnes ${fin.eclats} éclats.`, `You earn ${fin.eclats} sparks.`)}`}</p>
      {fin.chapitre && <p className="mt-2 text-xl font-semibold">{L('Chapitre terminé : un paquet de vignettes t’attend dans l’album.', 'Chapter complete: a sticker pack is waiting in the album.')}</p>}
      <div className="mt-5 flex flex-wrap gap-3">{ok ? <button className="ap-btn" onClick={() => (sfx.click(), onClose())}>{L('Continuer', 'Continue')}</button> : <><button className="ap-btn" onClick={() => (sfx.click(), refais())}>{L('Réessayer', 'Try again')}</button><button className="ap-btn2" onClick={() => (sfx.click(), onClose())}>{L('Revenir au chapitre', 'Back to the chapter')}</button></>}</div>
    </div>
  );
  return <div ref={haut} className="ap-sheet scroll-mt-20 p-5 sm:p-7"><Choice key={`${i}-${qs[i].ask}`} q={qs[i]} step={`${i + 1} / ${qs.length}`} onDone={suite} /></div>;
}
function Detail({ c, onClose }: { c: Chapitre; onClose: () => void }) {
  const [e, setE] = useState<Etape | null>(null); const vus = visites(c); const [cours, setCours] = useState(() => enCours()?.id === c.id); const ind = indice(c);
  if (e) return <><button className="ap-ghost mb-4 !px-4 !py-1.5" onClick={() => (sfx.click(), setE(null))}><ArrowLeft className="h-5 w-5" /> {c.name}</button><Serie c={c} e={e} onClose={() => setE(null)} /></>;
  const pars = (id: string) => { sfx.warp(); window.location.hash = `/univers?vers=${id}`; };
  return (
    <div data-testid="chapitre" data-id={c.id}>
      <button className="ap-ghost mb-4 !px-4 !py-1.5" onClick={() => (sfx.click(), onClose())} data-testid="chap-retour"><ArrowLeft className="h-5 w-5" /> {L('Tous les chapitres', 'All chapters')}</button>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
        <div><Cliche id={c.photo} size={960} className="h-56 w-full rounded lg:h-80" /><h2 className="mt-4 text-4xl">{c.name}</h2><p className="mt-1 text-lg leading-snug">{c.text}</p></div>
        <ul className="divide-y divide-encre-3">
          {ETAPES.map((x) => {
            const ok = reussie(c.id, x.id); const part = faits()[c.id]?.[x.id];
            return (
              <li key={x.id} className="py-4 first:pt-0" data-testid="chap-etape" data-id={x.id} data-ok={ok}>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <div className="min-w-[220px] flex-1"><h3 className="flex items-center gap-2 text-2xl">{x.name}{ok && <Check className="h-6 w-6 text-canard" aria-label={L('Réussie', 'Done')} />}</h3><p className="text-lg leading-snug text-encre-2">{x.id === 'visite' ? L(`Rejoins ${c.but} de ces lieux dans l’Univers en 3D. Tu en as vu ${Math.min(vus.length, c.but)}.`, `Reach ${c.but} of these places in the 3D Universe. You have seen ${Math.min(vus.length, c.but)}.`) : x.text}{part !== undefined && !ok && ` ${L(`Meilleur essai : ${Math.round(part * 100)} %.`, `Best try: ${Math.round(part * 100)}%.`)}`}</p></div>
                  {x.id !== 'visite' && x.id !== 'defi' && <button className={ok ? 'ap-btn2 !px-4 !py-2 !text-base' : 'ap-btn !px-4 !py-2 !text-base'} onClick={() => (sfx.click(), setE(x.id))} data-testid={`chap-go-${x.id}`}>{ok ? L('Refaire', 'Play again') : L('Commencer', 'Start')}</button>}
                  {x.id === 'defi' && !ok && !cours && <button className="ap-btn !px-4 !py-2 !text-base" onClick={() => { sfx.click(); write('defi', c.id); setCours(true); }} data-testid="chap-go-defi">{L('Accepter', 'Accept')}</button>}
                </div>
                {x.id === 'visite' && <><Bar k={vus.length / c.but} className="mt-3 max-w-md" /><div className="mt-3 flex flex-wrap gap-2">{c.lieux.map((id) => <button key={id} onClick={() => pars(id)} className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-base font-semibold ${vus.includes(id) ? 'bg-canard text-papier' : 'bg-tole-2 hover:bg-encre hover:text-nuit'}`}>{vus.includes(id) && <Check className="h-4 w-4" />}{LIEU[id].name}</button>)}</div></>}
                {x.id === 'defi' && cours && !ok && <div className="mt-3 rounded bg-tole-2 p-4" data-testid="chap-indice"><p className="text-xl leading-snug">{ind.fait}</p><p className="mt-2 text-base text-encre-2">{ind.genre}, {L(`à ${ind.loin} de nous`, `${ind.loin} from us`)}</p><button className="ap-btn mt-4 !px-4 !py-2 !text-base" onClick={() => { sfx.warp(); window.location.hash = '/univers'; }}><Rocket className="h-5 w-5" /> {L('Partir le chercher', 'Go and find it')}</button></div>}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
/** Le programme d'exploration : quinze chapitres à mener dans l'ordre que l'on veut. */
export function Chapitres({ depart }: { depart?: string }) {
  const [c, setC] = useState<Chapitre | null>(() => CHAPITRES.find((x) => x.id === depart) ?? null);
  const ouvre = (x: Chapitre | null) => { setC(x); window.scrollTo(0, 0); };
  if (c) return <Detail key={c.id} c={c} onClose={() => ouvre(null)} />;
  const n = finis();
  return (
    <>
      <p className="mb-5 max-w-3xl text-lg leading-snug">{L('Quinze chapitres, des mondes voisins au bord de l’Univers visible. Chacun mêle visites en 3D, images, ordres de grandeur et logique.', 'Fifteen chapters, from neighbouring worlds to the edge of the visible Universe. Each mixes 3D visits, pictures, orders of magnitude and logic.')} {n > 0 && L(`Tu en as terminé ${n}.`, `You have completed ${n}.`)}</p>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CHAPITRES.map((x) => { const k = avance(x); return (
          <li key={x.id}><button onClick={() => (sfx.click(), ouvre(x))} className="ap-poster group relative block h-64 w-full overflow-hidden rounded text-left" data-testid="carte-chapitre" data-id={x.id}>
            <Cliche id={x.photo} size={500} credit={false} className="h-full w-full" /><span className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-4"><b className="block text-2xl leading-tight">{x.name}</b><span className="block text-base leading-snug text-papier/85">{x.text}</span><span className={`mt-2 flex items-center gap-1.5 text-base font-semibold ${k === ETAPES.length ? 'text-canard' : ''}`}>{k === ETAPES.length ? <><Check className="h-5 w-5" /> {L('Terminé', 'Complete')}</> : L(`${k} étape${k > 1 ? 's' : ''} sur ${ETAPES.length}`, `${k} of ${ETAPES.length} stages`)}</span></span>
          </button></li>); })}
      </ul>
    </>
  );
}
