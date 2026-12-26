import { ArrowLeft, Check, Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { srcOf } from '../components/Astro';
import { Cliche } from '../components/Cliche';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { LANCEURS, type Lanceur } from '../lib/lanceurs';
import { brake, can, charge, fixedC3, flown, leave, MISSIONS, open, owned, saveFlight, smallest, type Mission } from '../lib/missions';
import { dayOf, type Trip } from '../lib/orbites';
import { todayKey } from '../lib/random';
import { eclats, read, recordResult, spot, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { ARRIVEE } from '../univers/engins';
import { Allumage, Descente } from './Allumage';
import { Croisiere, Lunaison, sunny } from './Croisiere';
import { Choix, Fenetre } from './Fenetre';
import { Montee, type Bilan } from './Montee';
import { Vitrine } from './Vitrine';
import { givePieces, pieceText, possede } from '../lib/fusee';

type Step = 'prep' | 'montee' | 'depart' | 'croisiere' | 'arrivee' | 'descente' | 'fin';
const NAMES: Record<Step, string> = { prep: L('Préparation', 'Planning'), montee: L('Lancement', 'Launch'), depart: L('Départ', 'Departure burn'), croisiere: L('Croisière', 'Cruise'), arrivee: L('Freinage', 'Braking'), descente: L('Descente', 'Descent'), fin: L('Résultat', 'Result') };
/** Les étapes d'une mission dépendent de son but. */
const steps = (x: Mission): Step[] => {
  const s: Step[] = ['prep', 'montee'];
  if (x.sort === 'lune' || x.sort === 'l2' || x.sort === 'planete' || x.sort === 'fuite') s.push('depart', 'croisiere');
  if (x.sort === 'lune' || (x.sort === 'planete' && x.end === 'orbite')) s.push('arrivee');
  if (x.end === 'pose') s.push('descente');
  return [...s, 'fin'];
};
export const GRADE = (n: number) => (n >= 0.85 ? L('Précision exemplaire', 'Textbook precision') : n >= 0.65 ? L('Mission réussie', 'Mission accomplished') : L('Réussie de justesse', 'Made it, just about'));
/** Une mission, du bureau d'études à la première image. */
export function Vol({ x, school, onClose, onNext }: { x: Mission; school?: boolean; onClose: () => void; onNext: (m: Mission) => void }) {
  const list = steps(x);
  const [at, setAt] = useState<Step>((import.meta.env.DEV && (window as unknown as { etape?: Step }).etape) || (school ? 'montee' : 'prep'));
  const [l, setL] = useState<Lanceur>(() => { const o = LANCEURS.filter((r) => owned(r) && can(r, x)); return o[0] ?? smallest(x); });
  const from = useRef(Math.floor(dayOf(Date.now())) + 12);
  const [when, setWhen] = useState(from.current);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [manual, setManual] = useState<boolean>(() => !school && read('pilote', false));
  const [lost, setLost] = useState('');
  const [turn, setTurn] = useState(0);
  const notes = useRef<Record<string, number>>({});
  const [gain, setGain] = useState({ points: 0, note: 0, first: false, pieces: [] as number[] });
  const top = useRef<HTMLDivElement>(null);
  // L'image d'arrivée se charge pendant le vol.
  useEffect(() => { new Image().src = srcOf(x.result, 1280); }, [x]);
  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }); }, [at]);
  const go = (n?: number) => {
    if (n !== undefined) notes.current[at] = n;
    const next = list[list.indexOf(at) + 1];
    if (next === 'fin') {
      const v = Object.values(notes.current);
      const note = v.reduce((a, b) => a + b, 0) / v.length;
      const old = flown()[x.id];
      const today = read('fly:day', '') !== todayKey();
      const points = Math.round((old ? (today ? 0.3 : 0.12) : 1) * x.pay * (0.6 + note * 0.5) * (possede('retour') ? 1.25 : 1));
      // Une première mondiale remplit l'atelier : plus la mission est dure, plus elle rapporte de pièces.
      const pieces = givePieces((old ? 0 : x.pay >= 200 ? 4 : x.pay >= 100 ? 3 : 2) + (possede('cadence') ? 1 : 0));
      saveFlight(x.id, note, todayKey());
      write('fly:day', todayKey());
      unlock('fly1');
      if (note >= 0.95) unlock('perfect');
      const n2 = Object.keys(flown()).length;
      if (n2 >= 5) unlock('mis5');
      if (n2 >= MISSIONS.length) unlock('misall');
      if (x.sort === 'planete') unlock('interpl');
      if (x.to && ASTRE[x.to]) spot([x.to], 'mission');
      recordResult({ mode: 'fusee', daily: false, won: true, points, mark: Math.round(note * 100) });
      (old ? sfx.victory : sfx.legend)();
      setGain({ points, note, first: !old, pieces });
    }
    setAt(next);
  };
  const lift = (b: Bilan) => { if (b.ok) go(b.note); else { setLost(b.why); if (possede('sauvetage')) write('eclats', eclats() + 20); } };
  const c3 = trip?.c3 ?? fixedC3(x);
  const ready = x.sort === 'lune' ? sunny(x, when) : true;
  const cap = charge(l, c3);
  const after = MISSIONS.find((m) => open(m) && !flown()[m.id]);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6" ref={top} data-testid="mission" data-step={at}>
      <button className="ap-ghost !px-4 !py-1.5" onClick={onClose} data-testid="quitter"><ArrowLeft className="h-5 w-5" /> {L('Toutes les missions', 'All missions')}</button>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div><h1 className="text-4xl sm:text-5xl">{x.name}</h1><p className="mt-1 text-lg text-encre-2">{x.real}</p></div>
        <ol className="flex flex-wrap gap-x-1 gap-y-1 text-base">{list.map((s, i) => { const k = list.indexOf(at); return <li key={s} aria-current={s === at ? 'step' : undefined} className={`flex items-center border-b-2 px-2 pb-1 ${s === at ? 'border-soleil font-semibold text-papier' : i < k ? 'border-canard text-encre-2' : 'border-encre-3 text-encre-2'}`}>{NAMES[s]}</li>; })}</ol>
      </div>
      <div className="mt-5">
        {at === 'prep' && (x.sort === 'planete' ? <><p className="mb-5 max-w-3xl text-xl leading-snug">{x.goal}</p><Fenetre x={x} l={l} setL={setL} onGo={(t, thrift) => { setTrip(t); notes.current.prep = 0.4 + thrift * 0.6; go(); }} /></> : (
          <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
            <Vitrine id={l.id} nom={l.name} className="h-[340px] lg:h-full lg:min-h-[480px]" secours={l.photo ? <Cliche id={l.photo} className="h-[300px] rounded lg:h-full lg:min-h-[480px]" /> : null} />
            <div>
              <p className="text-xl leading-snug">{x.goal}</p>
              {x.sort === 'lune' && <div className="mt-6"><Lunaison x={x} from={from.current} value={when} onChange={setWhen} /></div>}
              <h3 className="mt-6 text-2xl">{l.name}</h3>
              <p className="mt-1 text-lg leading-snug text-encre-2">{l.text}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-base"><div><dt className="text-encre-2">{L('Pas de tir', 'Launch site')}</dt><dd className="text-lg font-semibold">{l.site}</dd></div><div><dt className="text-encre-2">{L('Carburant', 'Propellant')}</dt><dd className="text-lg font-semibold">{l.fuel}</dd></div><div><dt className="text-encre-2">{L('Charge à emmener', 'Payload')}</dt><dd className="text-lg font-semibold">{num(x.kg)} kg</dd></div><div><dt className="text-encre-2">{L('Capacité pour ce trajet', 'Capacity for this trip')}</dt><dd className={`text-lg font-semibold ${x.sort === 'saut' || cap >= x.kg ? '' : 'text-ko'}`}>{x.sort === 'saut' ? L('un seul passager', 'one passenger') : `${num(cap)} kg`}</dd></div></dl>
              <Choix x={x} l={l} setL={setL} c3={c3} />
              <button className="ap-btn mt-5 w-full" disabled={!ready || !can(l, x)} onClick={() => (sfx.click(), go())} data-testid="valider">{L('Aller au pas de tir', 'Go to the launch pad')}</button>
            </div>
          </div>
        ))}
        {at === 'montee' && (lost ? (
          <div className="ap-sheet p-7 text-center" data-testid="perdu"><h2 className="text-4xl">{L('Lanceur perdu', 'Launcher lost')}</h2><p className="mx-auto mt-3 max-w-xl text-xl leading-snug">{lost} {L('SpaceX a manqué ses trois premiers vols avant de réussir.', 'SpaceX lost its first three flights before it got one right.')}</p><button className="ap-btn mt-6" onClick={() => { setLost(''); setTurn(turn + 1); }} data-testid="retenter">{L('Construire un autre exemplaire', 'Build another one')}</button></div>
        ) : (
          <>
            <Montee key={`${turn}${manual}`} l={l} x={x} manual={manual} school={school} onDone={lift} />
            {!school && <label className="mt-3 flex w-fit cursor-pointer items-center gap-3 text-lg"><input type="checkbox" className="h-5 w-5 accent-[rgb(var(--soleil))]" checked={manual} onChange={(e) => { write('pilote', e.target.checked); setManual(e.target.checked); setTurn(turn + 1); }} data-testid="manuel" /> {L('Piloter à la main, avec les flèches (note plus haute)', 'Fly by hand with the arrow keys (better rating)')}</label>}
          </>
        ))}
        {at === 'depart' && <Allumage id="terre" dv={leave(c3 ?? -2)} onDone={(n) => go(n)} />}
        {at === 'croisiere' && <Croisiere x={x} trip={trip} start={trip?.d ?? when} onDone={() => go()} />}
        {at === 'arrivee' && <Allumage key={turn} id={x.sort === 'lune' ? 'lune' : x.to!} arrive dv={x.sort === 'lune' ? brake('lune', 0.85) : brake(x.to!, trip!.vinf)} onDone={(n, ok) => (ok ? go(n) : setTurn(turn + 1))} />}
        {at === 'descente' && <Descente key={turn} moon={x.sort === 'lune'} onDone={(n, ok) => (ok ? go(n) : setTurn(turn + 1))} />}
        {at === 'fin' && (
          <div data-testid="bilan">
            <Cliche id={x.result} size={1280} eager className="h-[52vh] min-h-[340px] rounded" fit={['spoutnik', 'gagarine', 'huygens'].includes(x.result) ? 'contain' : 'cover'} />
            <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-4 text-2xl leading-snug"><p>{x.facts[0]}</p><p className="text-xl leading-snug text-encre-2">{x.facts[1]}</p></div>
              <div className="ap-sheet p-6"><h2 className="text-3xl">{GRADE(gain.note)}</h2><p className="mt-1 text-xl">{L('Note de vol', 'Flight rating')} <b>{Math.round(gain.note * 100)} / 100</b></p><p className="mt-1 text-xl font-semibold text-soleil">+{num(gain.points)} {L('éclats', 'sparks')}</p>{gain.pieces.length > 0 && <p className="mt-1 text-lg leading-snug" data-testid="pieces-gagnees">{L('Pour l’atelier :', 'For the workshop:')} {pieceText(gain.pieces)}</p>}
                <ul className="mt-3 text-base text-encre-2">{Object.entries(notes.current).map(([k, n]) => <li key={k} className="flex justify-between gap-4"><span>{NAMES[k as Step]}</span><span>{Math.round(n * 100)}</span></li>)}</ul>
                <a className="ap-btn mt-5 w-full" href={`#/univers?vers=${ARRIVEE[x.id]}`} onClick={() => sfx.warp()} data-testid="voir-3d">{ARRIVEE[x.id] === 'terre' ? L('Voir la Terre d’en haut, en 3D', 'See Earth from above, in 3D') : ARRIVEE[x.id].startsWith('m-') ? L('Rejoindre ma sonde en 3D', 'Join my craft in 3D') : L('Y aller en 3D', 'Go there in 3D')}</a>
                {school && <p className="mt-3 text-lg leading-snug">{L('Ton satellite tourne maintenant dans l’Univers 3D. Chaque mission réussie y ajoute le sien.', 'Your satellite is now circling in the 3D Universe. Every mission you fly adds its own.')}</p>}
                <div className="mt-3 flex flex-wrap gap-3">{after ? <button className="ap-btn2" onClick={() => onNext(after)} data-testid="suivante">{L('Mission suivante', 'Next mission')}</button> : null}<button className="ap-btn2" onClick={onClose} data-testid="retour">{L('Toutes les missions', 'All missions')}</button></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
/** Le tableau des missions. */
export function Tableau({ onPick, onSchool }: { onPick: (x: Mission) => void; onSchool: () => void }) {
  const f = flown();
  const first = MISSIONS.find((x) => open(x) && !f[x.id]);
  return (
    <>
    {!f.spoutnik && <div className="ap-sheet mb-5 flex flex-wrap items-center justify-between gap-4 p-5" data-testid="ecole"><div className="max-w-2xl"><h2 className="text-2xl">{L('Premier vol guidé', 'Guided first flight')}</h2><p className="mt-1 text-lg leading-snug">{L('Un vol pour comprendre l’orbite. On te prête une Soyouz, le temps s’arrête à chaque geste, et ton satellite reste là-haut.', 'One flight to understand orbits. We lend you a Soyuz, time stops at every action, and your satellite stays up there.')}</p></div><button className="ap-btn" onClick={() => (sfx.launch(), onSchool())} data-testid="ecole-go">{L('Commencer', 'Start')}</button></div>}
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {MISSIONS.map((x) => {
        const ok = open(x);
        const r = f[x.id];
        const big = x === first;
        return (
          <li key={x.id} className={big ? 'sm:col-span-2' : ''}>
            <button disabled={!ok} onClick={() => (sfx.click(), onPick(x))} className={`ap-poster group relative block w-full overflow-hidden rounded text-left ${big ? 'h-80' : 'h-64'} ${ok ? '' : 'cursor-not-allowed'}`} data-testid="carte-mission" data-id={x.id} data-open={ok}>
              <Cliche id={x.photo} size={big ? 960 : 500} credit={false} className={`h-full w-full ${ok ? '' : 'opacity-30 grayscale'}`} />
              <span className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 p-4">
                <b className={`block font-bold leading-tight ${big ? 'text-3xl' : 'text-xl'}`}>{x.name}</b>
                <span className="block text-base text-papier/80">{x.real}</span>
                {big && <span className="mt-2 hidden max-w-xl text-lg leading-snug sm:block">{x.goal}</span>}
                {!ok && <span className="mt-1 flex items-center gap-1.5 text-base"><Lock className="h-4 w-4 shrink-0" /> {L(`Il faut ${smallest(x).name} (puissance ${smallest(x).need})`, `Needs ${smallest(x).name} (power ${smallest(x).need})`)}</span>}
                {r && <span className="mt-1 flex items-center gap-1.5 text-base font-semibold text-canard"><Check className="h-5 w-5" /> {L(`Réussie, note ${Math.round(r.best * 100)}`, `Done, rating ${Math.round(r.best * 100)}`)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
    </>
  );
}
