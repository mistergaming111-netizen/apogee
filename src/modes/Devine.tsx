import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Check } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Astro, finesse } from '../components/Astro';
import { Voute } from '../components/Voute';
import { Figure } from '../components/Choice';
import { Frame } from '../components/Frame';
import { dist, ResultCard, SearchBox } from '../components/ui';
import type { Mode } from '../data/modes';
import { ASTRE, ASTRES, KINDS, ZONES, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { CONS, middle } from '../lib/ciel';
import { L } from '../lib/i18n';
import { hide } from '../lib/questions';
import { dailyRng, pick, shuffle } from '../lib/random';
import { recordResult, unlock } from '../lib/storage';
import { length, num, temp } from '../lib/unites';
import { useSession } from '../lib/useSession';
import { Dome } from './Constellations';

const look = (a: Astre) => a.art.split(' ')[0];
/** Astres au dessin unique : les seuls qu'on puisse reconnaître en gros plan. */
const ICONS = ASTRES.filter((a) => ASTRES.filter((b) => look(b) === look(a)).length === 1 || ['lune', 'venus', 'neptune', 'soleil', 'titan', 'triton', 'voielactee', 'andromede', 'tourbillon', 'orion', 'helice', 'chat', 'papillon', 'haumea', 'mercure', 'betelgeuse', 'pleiades', 'halley', 'omega', 'attracteur', 'piliers', 'ss433', 'tabby', 'oort', 'ic1101', 'hoag', 'anneaux', 'algol', 'cancri', 'diamant', 'cigare'].includes(a.id));
const GUESSES = { got: [] as string[], done: false };

/* ---------- Astre mystère ---------- */
export function Mystere({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, GUESSES);
  const target = useMemo(() => pick(ASTRES, x.daily ? dailyRng(meta.key) : Math.random), [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { got, done } = x.s;
  const won = got.includes(target.id);
  const MAX = 8;
  const pts = (n: number) => 90 - n * 8;
  const guess = (a: Astre) => {
    if (done) return;
    const l = [...got, a.id];
    const ok = a.id === target.id;
    const end = ok || l.length >= MAX;
    x.setS({ got: l, done: end });
    if (!end) return sfx.tick();
    if (ok && l.length <= 2) unlock('one');
    x.finish({ won: ok, points: ok ? pts(l.length) : 5, found: [target.id], mark: ok ? MAX + 1 - l.length : 0 });
  };
  const cell = (k: string, label: string, state: 'ok' | 'mid' | 'no', dir?: number) => <div key={k} className={`flex min-h-[72px] flex-col items-center justify-center rounded-2xl px-1 py-1 text-center text-[15px] font-semibold leading-tight sm:text-base ${state === 'ok' ? 'bg-ok text-white' : state === 'mid' ? 'bg-soleil text-nuit' : 'bg-nuit-2 text-papier'}`}><span className="text-balance">{label}</span>{dir ? dir > 0 ? <ArrowUp className="mt-0.5 h-5 w-5" aria-label={L('plus', 'more')} /> : <ArrowDown className="mt-0.5 h-5 w-5" aria-label={L('moins', 'less')} /> : null}</div>;
  const ratio = (v: number | null, t: number | null, show: string, k: string, wide: number) => {
    if (v === null || t === null) return cell(k, v === null ? L('aucune', 'none') : show, v === t ? 'ok' : 'no');
    const g = Math.abs(Math.log((v || 1e-9) / (t || 1e-9)));
    return cell(k, show, g < 0.03 ? 'ok' : g < wide ? 'mid' : 'no', g < 0.03 ? 0 : t > v ? 1 : -1);
  };
  const heads = [L('Genre', 'Kind'), L('Région', 'Region'), L('Diamètre', 'Diameter'), 'Distance', L('Température', 'Temperature'), L('Découverte', 'Discovery')];
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily} wide>
      <span hidden data-testid="secret" data-answer={import.meta.env.DEV ? target.id : undefined} />
      {done ? <ResultCard won={won} title={won ? L('Trouvé !', 'Found it!') : L('C’était lui', 'This was the one')} astre={target.id} points={won ? pts(got.length) : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={got.map((g) => (g === target.id ? '🟢' : ASTRE[g].kind === target.kind || ASTRE[g].zone === target.zone ? '🟡' : '⚫')).join('')} /> : <div className="mx-auto max-w-xl"><SearchBox onPick={guess} used={got} /><p className="mt-2 text-center text-xl text-papier">{got.length ? L(`Il te reste ${MAX - got.length} ${MAX - got.length > 1 ? 'essais' : 'essai'}.`, `${MAX - got.length} ${MAX - got.length > 1 ? 'guesses' : 'guess'} left.`) : L('Commence par un astre que tu connais bien, comme Jupiter.', 'Start with one you know well, like Jupiter.')}</p></div>}
      {got.length > 0 && (
        <div className="mt-5 overflow-x-auto pb-2">
          <div className="min-w-[640px] space-y-2 sm:min-w-[700px]">
            <div className="grid grid-cols-[84px_repeat(6,1fr)] sm:grid-cols-[150px_repeat(6,1fr)] gap-2 text-center font-bold text-papier"><span />{heads.map((h) => <span key={h}>{h}</span>)}</div>
            {[...got].reverse().map((g) => {
              const a = ASTRE[g];
              const ty = target.y;
              return (
                <motion.div key={g} initial={{ y: -14 }} animate={{ y: 0 }} className="grid grid-cols-[84px_repeat(6,1fr)] sm:grid-cols-[150px_repeat(6,1fr)] gap-2" data-testid="row">
                  <div className="sticky left-0 z-[1] flex flex-col items-center justify-center gap-1 rounded-2xl bg-tole p-1.5 text-center font-bold leading-tight sm:flex-row sm:justify-start sm:gap-2 sm:text-left"><Astro id={a.id} art={a.art} className="h-12 w-12 shrink-0 rounded bg-black p-1" /><span className="min-w-0 max-w-full text-[13px] [overflow-wrap:anywhere] sm:text-[15px]">{a.name}</span></div>
                  {cell('k', KINDS[a.kind], a.kind === target.kind ? 'ok' : 'no')}
                  {cell('z', ZONES[a.zone].name, a.zone === target.zone ? 'ok' : Math.abs(a.zone - target.zone) === 1 ? 'mid' : 'no', target.zone - a.zone)}
                  {ratio(a.r, target.r, length(a.r * 2), 'r', 1.1)}
                  {ratio(a.d, target.d, dist(a), 'd', 1.1)}
                  {ratio(a.t, target.t, a.t === null ? '' : temp(a.t), 't', 0.35)}
                  {cell('y', a.y ? String(a.y) : L('depuis toujours', 'always known'), a.y === ty ? 'ok' : a.y && ty && Math.abs(a.y - ty) <= 20 ? 'mid' : 'no', a.y && ty && a.y !== ty ? ty - a.y : 0)}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ---------- Gros plan ---------- */
export function GrosPlan({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, GUESSES);
  const [target, ox, oy] = useMemo(() => { const r = x.daily ? dailyRng(meta.key) : Math.random; return [pick(ICONS, r), 66 + r() * 68, 66 + r() * 68] as const; }, [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { got, done } = x.s;
  const won = got.includes(target.id);
  const [grand, taille] = useMemo(() => {
    // Le plus fort grossissement que la photo supporte, et la plus petite image qui le permet.
    const net = 2 * Math.min(1.5, window.devicePixelRatio || 1) * 0.6;
    const max = Math.min(7, Math.max(2.6, finesse(target.id, 3840) / net));
    return [max, ([960, 1280, 1920, 3840] as const).find((s) => finesse(target.id, s) >= net * max * 0.98) ?? 3840] as const;
  }, [target.id]);
  const zoom = done ? 1 : 1 + ([6, 4.2, 2.9, 1.9, 1.1, 0.5][got.length] ?? 0) * ((grand - 1) / 6);
  const w = 200 / zoom;
  const [vx, vy] = [Math.min(200 - w, Math.max(0, ox - w / 2)), Math.min(200 - w, Math.max(0, oy - w / 2))];
  const guess = (a: Astre) => {
    const l = [...got, a.id];
    const ok = a.id === target.id;
    const end = ok || l.length >= 6;
    x.setS({ got: l, done: end });
    if (!end) return sfx.wrong();
    if (ok && l.length === 1) unlock('zoom');
    x.finish({ won: ok, points: ok ? 80 - l.length * 10 : 5, found: [target.id], mark: ok ? 7 - l.length : 0 });
  };
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      <span hidden data-testid="secret" data-answer={import.meta.env.DEV ? target.id : undefined} />
      {done ? <ResultCard won={won} title={won ? L('Bien vu !', 'Sharp eye!') : L('C’était lui', 'This was the one')} astre={target.id} points={won ? 80 - got.length * 10 : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={got.map((g) => (g === target.id ? '🟢' : '🔭')).join('')} /> : (
        <>
          <div className="relative mx-auto mb-5 aspect-square w-full max-w-[400px] overflow-hidden rounded-full border border-papier/40 bg-black shadow-[0_0_0_10px_rgb(var(--tole)),0_0_0_11px_rgb(var(--papier)/.18)]" key={`${target.id}`}>
            <svg viewBox={`${vx} ${vy} ${w} ${w}`} className="h-full w-full" data-testid="lens"><rect width="200" height="200" fill="rgb(var(--nuit))" /><Astro id={target.id} art={target.art} size={200} hd />{taille > 960 && <Astro id={target.id} art={target.art} size={200} px={taille} />}</svg>
          </div>
          <div className="mx-auto max-w-xl"><SearchBox onPick={guess} used={got} /></div>
          <p className="mt-3 text-center text-xl text-papier">{got.length ? got.map((g) => ASTRE[g].name).join(', ') + '. ' : ''}{L(`Grossissement × ${num(zoom, 1)}`, `Magnification × ${num(zoom, 1)}`)}</p>
        </>
      )}
    </Frame>
  );
}

/* ---------- Derrière le hublot ---------- */
export function Hublot({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, { open: [] as number[], bad: [] as string[], done: false as boolean, won: false as boolean });
  const [target, opts] = useMemo(() => { const r = x.daily ? dailyRng(meta.key) : Math.random; const t = pick(ICONS, r); const seen = new Set([look(t)]); const l: Astre[] = []; for (const a of shuffle(ICONS, r)) if (!seen.has(look(a)) && l.length < 5) (seen.add(look(a)), l.push(a)); return [t, shuffle([t, ...l], r)] as const; }, [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { open, bad, done, won } = x.s;
  const N = 6;
  const pts = Math.max(12, 82 - open.length * 5 - bad.length * 15);
  const wipe = (i: number) => { if (done || open.includes(i)) return; sfx.tick(); x.setS({ ...x.s, open: [...open, i] }); };
  const guess = (a: Astre) => {
    const ok = a.id === target.id;
    if (ok) { x.setS({ ...x.s, done: true, won: true }); return x.finish({ won: true, points: pts, found: [target.id], mark: 36 - open.length }); }
    const b = [...bad, a.id];
    const end = b.length >= 3;
    x.setS({ ...x.s, bad: b, done: end });
    if (end) x.finish({ won: false, points: 5, found: [target.id] });
    else sfx.wrong();
  };
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      <span hidden data-testid="secret" data-answer={import.meta.env.DEV ? target.id : undefined} />
      {done ? <ResultCard won={won} title={won ? L('Reconnu !', 'Got it!') : L('C’était lui', 'This was the one')} astre={target.id} points={won ? pts : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={`🪟 ${open.length}/36${bad.length ? ` ${'❌'.repeat(bad.length)}` : ''}`} /> : (
        <div className="grid items-center gap-6 md:grid-cols-[1fr_300px]">
          <div className="relative mx-auto aspect-square w-full max-w-[430px] rounded-full p-[7%]" style={{ background: 'radial-gradient(closest-side, transparent 85.5%, #0009 86.2%, transparent 88%, transparent 97.5%, #0008 100%), conic-gradient(from 210deg, #4c535c, #aab2bb 12%, #5a616a 22%, #3c4249 36%, #8f98a2 50%, #dfe5ea 58%, #6a727b 68%, #3f454c 82%, #7b848d 92%, #4c535c)', boxShadow: '0 10px 40px #000a' }}>
            {Array.from({ length: 12 }, (_, i) => <span key={i} className="absolute h-[2.8%] w-[2.8%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #f3f6f8, #7b838c 55%, #23272c)', boxShadow: '0 1px 2px #000a', left: `${50 + Math.cos(i * 0.5236) * 46.5}%`, top: `${50 + Math.sin(i * 0.5236) * 46.5}%` }} />)}
            <div className="relative h-full w-full overflow-hidden rounded-full bg-black">
              <Astro id={target.id} art={target.art} className="absolute inset-[4%]" />
              <div className="absolute inset-0 grid grid-cols-6">{Array.from({ length: N * N }, (_, i) => <button key={i} onClick={() => wipe(i)} className={`transition-opacity duration-300 ${open.includes(i) ? 'pointer-events-none opacity-0' : 'hover:brightness-150'}`} style={{ background: 'linear-gradient(145deg,#39424f,#1d232c 60%,#12161c)', boxShadow: 'inset 0 1px 0 #ffffff24, inset 0 0 0 .5px #000' }} aria-label={L(`Case ${i + 1}`, `Tile ${i + 1}`)} data-testid="tile" />)}</div>
            </div>
          </div>
          <div className="text-papier">
            <p className="mb-3 text-xl">{L(`${open.length} ${open.length > 1 ? 'morceaux révélés' : 'morceau révélé'}. Si tu trouves maintenant : ${pts} éclats.`, `${open.length} ${open.length === 1 ? 'piece' : 'pieces'} revealed. Get it now for ${pts} sparks.`)}</p>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-1">{opts.map((a) => <button key={a.id} disabled={bad.includes(a.id)} onClick={() => guess(a)} className="ap-ghost !justify-start disabled:line-through" data-testid="opt" data-id={a.id}>{a.name}</button>)}</div>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* ---------- Cinq indices ---------- */
export function Indices({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, { shown: 1, bad: [] as string[], done: false as boolean, won: false as boolean });
  const target = useMemo(() => pick(ASTRES.filter((a) => a.id !== 'terre'), x.daily ? dailyRng(meta.key) : Math.random), [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const { shown, bad, done, won } = x.s;
  const clues = [
    `${L('Je mesure', 'I am')} ${length(target.r * 2)}${L(' de large', ' wide')}${target.t !== null ? L(`, et ma température est de ${temp(target.t)}`, `, and my temperature is ${temp(target.t)}`) : ''}.`,
    target.y ? L(`On m’a ${target.kind === 'craft' ? 'lancé' : 'repéré'} en ${target.y}. ${ZONES[target.zone].name}, c’est mon coin.`, `I was ${target.kind === 'craft' ? 'launched' : 'spotted'} in ${target.y}. My part of the sky: ${ZONES[target.zone].name.toLowerCase()}.`) : L(`On me connaît depuis très longtemps. ${ZONES[target.zone].name}, c’est mon coin.`, `I have been known for a very long time. My part of the sky: ${ZONES[target.zone].name.toLowerCase()}.`),
    L(`Genre : ${KINDS[target.kind].toLowerCase()}. Distance : ${dist(target)}.`, `Kind: ${KINDS[target.kind].toLowerCase()}. Distance: ${dist(target)}.`),
    hide(target, target.facts[1]),
    hide(target, target.facts[0]),
  ];
  const pts = 100 - shown * 15 - bad.length * 3;
  const finish = (ok: boolean) => x.finish({ won: ok, points: ok ? Math.max(10, pts) : 5, found: [target.id], mark: ok ? 6 - shown : 0 });
  const guess = (a: Astre) => {
    if (a.id === target.id) { x.setS({ ...x.s, done: true, won: true }); return finish(true); }
    const end = shown >= 5;
    x.setS({ shown: Math.min(5, shown + 1), bad: [...bad, a.id], done: end, won: false });
    if (end) finish(false); else sfx.wrong();
  };
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily}>
      <span hidden data-testid="secret" data-answer={import.meta.env.DEV ? target.id : undefined} />
      {done ? <ResultCard won={won} title={won ? L('Démasqué !', 'Unmasked!') : L('C’était lui', 'This was the one')} astre={target.id} points={won ? Math.max(10, pts) : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={`${'🟡'.repeat(shown)}${'⚫'.repeat(5 - shown)}`} /> : (
        <>
          <ol className="mb-5 space-y-3">{clues.slice(0, shown).map((c, i) => <motion.li key={i} initial={{ x: -30, rotate: -1 }} animate={{ x: 0, rotate: 0 }} className={`text-2xl font-semibold leading-snug ${i === shown - 1 ? 'ap-sheet p-5' : 'rounded bg-nuit/50 p-4 text-papier'}`}>{c}</motion.li>)}</ol>
          <div className="mx-auto max-w-xl"><SearchBox onPick={guess} used={bad} /></div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xl text-papier">{shown < 5 && <button className="ap-ghost" onClick={() => (sfx.click(), x.setS({ ...x.s, shown: shown + 1 }))} data-testid="more">{L('Un indice de plus', 'One more clue')}</button>}{bad.length > 0 && <span>{L('Déjà écartés :', 'Ruled out:')} {bad.map((b) => ASTRE[b].name).join(', ')}</span>}</div>
        </>
      )}
    </Frame>
  );
}

/* ---------- Sonar ---------- */
export function Sonar({ meta }: { meta: Mode }) {
  const x = useSession(meta.key, { pings: [] as [number, number][], done: false as boolean, won: false as boolean });
  const [target, start] = useMemo(() => { const r = x.daily ? dailyRng(meta.key) : Math.random; return [pick(CONS.filter((c) => c.e.length > 3), r), [r() * 360, r() * 60 - 30] as [number, number]] as const; }, [x.daily, x.run]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ra0, dec0] = middle(target);
  const R = Math.PI / 180;
  const far = (ra: number, dec: number) => Math.acos(Math.min(1, Math.max(-1, Math.sin(dec * R) * Math.sin(dec0 * R) + Math.cos(dec * R) * Math.cos(dec0 * R) * Math.cos((ra - ra0) * R)))) / R;
  const { pings, done, won } = x.s;
  const MAX = 8;
  const tap = (ra: number, dec: number) => {
    if (done) return;
    const d = far(ra, dec);
    const l = [...pings, [ra, dec] as [number, number]];
    const ok = d < 9;
    const end = ok || l.length >= MAX;
    x.setS({ pings: l, done: end, won: ok });
    sfx.ping(1 - d / 180);
    if (!end) return;
    if (ok && l.length <= 3) unlock('sonar3');
    window.setTimeout(() => x.finish({ won: ok, points: ok ? 90 - l.length * 8 : 5, mark: ok ? MAX + 1 - l.length : 0 }), 400);
  };
  const last = pings.length ? far(...pings[pings.length - 1]) : 0;
  return (
    <Frame meta={meta} daily={x.daily} setDaily={x.setDaily} wide>
      <span hidden data-testid="secret" data-answer={import.meta.env.DEV ? JSON.stringify([ra0, dec0]) : undefined} />
      {done && <div className="mb-5"><ResultCard won={won} title={won ? L('Signal trouvé !', 'Signal found!') : L('Signal perdu', 'Signal lost')} points={won ? 90 - pings.length * 8 : 5} name={meta.name} daily={x.daily} onNext={x.next} grid={pings.map((p) => { const d = far(...p); return d < 9 ? '🟢' : d < 30 ? '🟡' : d < 70 ? '🟠' : '🔵'; }).join('')}><div className="flex flex-col items-center gap-5 sm:flex-row"><div className="w-44 shrink-0 overflow-hidden rounded-full bg-nuit"><Figure id={target.id} className="w-full" /></div><p><b className="block text-3xl">{target.name}</b>{target.legend}</p></div></ResultCard></div>}
      {!done && <p className="mb-3 text-center text-2xl font-bold text-papier" aria-live="polite">{pings.length ? L(`Le signal est à ${Math.round(last)}° de ce point. ${MAX - pings.length} ${MAX - pings.length > 1 ? 'échos' : 'écho'} en réserve.`, `The signal is ${Math.round(last)}° from there. ${MAX - pings.length} ${MAX - pings.length > 1 ? 'pings' : 'ping'} left.`) : L('Fais glisser le ciel, puis clique dessus pour lancer un premier écho.', 'Drag the sky, then click it to send your first ping.')}</p>}
      <Dome key={`${x.daily}${x.run}`} names={false} onTap={tap} center={start} pins={[...pings.map(([ra, dec]) => ({ ra, dec, text: `${Math.round(far(ra, dec))}°`, hot: 1 - far(ra, dec) / 180 })), ...(done ? [{ ra: ra0, dec: dec0, text: target.name, hot: 1 }] : [])]} height="h-[56vh] min-h-[340px]" />
    </Frame>
  );
}

/* ---------- Les paires ---------- */
export function Paires({ meta }: { meta: Mode }) {
  const deal = () => { const s = new Set<string>(); const l = shuffle(ASTRES).filter((a) => !s.has(look(a)) && s.add(look(a))).slice(0, 8); return shuffle([...l, ...l].map((a, i) => ({ a, k: i }))); };
  const [cards, setCards] = useState(deal);
  const [up, setUp] = useState<number[]>([]);
  const [ok, setOk] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [end, setEnd] = useState<{ won: boolean; points: number } | null>(null);
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const flip = (i: number) => {
    if (end || up.length === 2 || up.includes(i) || ok.includes(cards[i].a.id)) return;
    sfx.star(i % 8);
    const l = [...up, i];
    setUp(l);
    if (l.length < 2) return;
    const m = moves + 1;
    setMoves(m);
    const same = cards[l[0]].a.id === cards[l[1]].a.id;
    t.current = window.setTimeout(() => {
      setUp([]);
      if (!same) return;
      sfx.correct();
      const o = [...ok, cards[l[0]].a.id];
      setOk(o);
      if (o.length < 8) return;
      const won = m <= 22;
      const points = Math.max(15, 90 - m * 2);
      if (m <= 14) unlock('pairs');
      recordResult({ mode: 'paires', daily: false, won, points, found: o, mark: Math.max(1, 60 - m) });
      (won ? sfx.victory : sfx.defeat)();
      setEnd({ won, points });
    }, same ? 420 : 850);
  };
  const again = () => { setCards(deal()); setUp([]); setOk([]); setMoves(0); setEnd(null); };
  const last = ok[ok.length - 1];
  return (
    <Frame meta={meta}>
      {end && <div className="mb-5"><ResultCard won={end.won} title={L(`${moves} coups`, `${moves} moves`)} points={end.points} name={meta.name} onNext={again}>{end.won ? L('Quelle mémoire.', 'What a memory.') : L('Il fallait 22 coups ou moins.', 'You needed 22 moves or fewer.')}</ResultCard></div>}
      <div className="grid grid-cols-4 gap-2 sm:gap-3 [perspective:900px]">
        {cards.map((c, i) => {
          const face = up.includes(i) || ok.includes(c.a.id);
          return (
            <button key={c.k} onClick={() => flip(i)} className="relative aspect-[4/5] [transform-style:preserve-3d]" style={{ transition: 'transform .38s cubic-bezier(.3,.9,.4,1)', transform: face ? 'rotateY(180deg)' : 'none' }} aria-label={face ? c.a.name : L('Carte cachée', 'Hidden card')} data-testid="card" data-id={import.meta.env.DEV ? c.a.id : undefined}>
              <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded bg-nuit text-papier [backface-visibility:hidden]"><svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full"><Voute vers="sagittaire" w={300} h={300} net={2} champ={44} /></svg><svg viewBox="0 0 24 24" className="relative h-1/4 w-1/4 drop-shadow"><path d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0z" fill="currentColor" /></svg></span>
              <span className={`absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded p-1.5 text-center [backface-visibility:hidden] [transform:rotateY(180deg)] ${ok.includes(c.a.id) ? 'bg-soleil' : 'bg-tole'}`}><Astro id={c.a.id} art={c.a.art} className="min-h-0 w-[78%] flex-1 rounded-full" /><span className="text-sm font-bold leading-tight sm:text-lg">{c.a.name}</span></span>
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-[64px] text-center text-xl text-papier" aria-live="polite">{last ? <><Check className="inline h-6 w-6" /> {ASTRE[last].facts[0]}</> : L(`${moves} coups`, `${moves} moves`)}</p>
    </Frame>
  );
}
