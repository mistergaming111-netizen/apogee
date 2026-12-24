import { Compass, Expand, Info, Minus, Pause, Play, Plus, Shrink, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Fiche, Modal } from '../components/ui';
import { AL, ASTRE, fold } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { dateOf, dayOf } from '../lib/orbites';
import { hashString, todayKey } from '../lib/random';
import { addEclats, read, spot, unlock, useStore, write } from '../lib/storage';
import { big, length, num } from '../lib/unites';
import { closest, LIEU, LIEUX, RAYONS, REPERES, type Rayon } from '../univers/lieux';
import { Moteur, type Etat } from '../univers/moteur';

const SPEEDS: [number, string][] = [[0, L('Pause', 'Pause')], [1, L('Temps réel', 'Real time')], [3600, L('1 h par seconde', '1 h per second')], [86_400, L('1 jour par seconde', '1 day per second')], [86_400 * 30, L('1 mois par seconde', '1 month per second')], [86_400 * 365, L('1 an par seconde', '1 year per second')]];
const ago = (km: number) => {
  const s = km / 299_792.458; const y = km / AL;
  if (s < 90) return L(`${num(s, 1)} secondes`, `${num(s, 1)} seconds`);
  if (s < 5400) return L(`${num(s / 60)} minutes`, `${num(s / 60)} minutes`);
  if (y < 0.1) return L(`${num(s / 3600, 1)} heures`, `${num(s / 3600, 1)} hours`);
  return L(`${num(y, y < 100 ? 1 : 0)} ans`, `${num(y, y < 100 ? 1 : 0)} years`);
};
const loin = (km: number) => (km >= 1e9 && km < 1e12 ? L(`${big(km)} de km`, `${big(km)} km`) : length(km));
const [LO, HI] = [Math.log(1), Math.log(1.9e11 * AL)];
const mission = () => { const l = LIEUX.filter((x) => !['terre', 'voielactee', 'fond'].includes(x.id)); return l[hashString(`univers${todayKey()}`) % l.length]; };

/** L'Univers entier, à l'échelle : on tourne, on zoome, on voyage. */
export default function Univers() {
  useStore();
  const cv = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const lab = useRef<HTMLDivElement>(null);
  const eng = useRef<Moteur | null>(null);
  const [st, setSt] = useState<Etat>({ focus: 'terre', D: 1, day: dayOf(Date.now()), earth: 0, wide: 0, flying: false });
  const [fail, setFail] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState<Rayon>('sys');
  const [q, setQ] = useState('');
  const [card, setCard] = useState(false);
  const [tour, setTour] = useState(false);
  const [full, setFull] = useState(false);
  const [note, setNote] = useState('');
  const seen = read<string[]>('vu3d', []);
  const aim = mission();
  const got = read('vu3d:jour', '') === todayKey();
  const goRef = useRef<(id: string) => void>(() => undefined);
  useEffect(() => {
    const first = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('vers') ?? 'terre';
    let m: Moteur;
    try { m = new Moteur(cv.current!, first); } catch { setFail(true); return; }
    eng.current = m;
    if (import.meta.env.DEV) (window as unknown as { $u: Moteur }).$u = m;
    lab.current!.querySelectorAll<HTMLElement>('[data-lieu]').forEach((e) => m.labels.set(e.dataset.lieu!, e));
    m.onState = setSt;
    m.onArrive = (id) => {
      const v = read<string[]>('vu3d', []);
      if (ASTRE[id]) spot([id]);
      if (!v.includes(id)) { const n = [...v, id]; write('vu3d', n); addEclats(5); sfx.discover(); if (n.length >= 10) unlock('uni10'); if (n.length >= LIEUX.length) unlock('uniall'); }
      if (id === mission().id && read('vu3d:jour', '') !== todayKey()) { write('vu3d:jour', todayKey()); addEclats(40); sfx.legend(); setNote(L('Observation du jour réussie : +40 éclats', 'Observation of the day complete: +40 sparks')); window.setTimeout(() => setNote(''), 5000); }
    };
    m.onArrive(first);
    const ro = new ResizeObserver(m.resize); ro.observe(cv.current!);
    const el = cv.current!;
    const pts = new Map<number, { x: number; y: number }>(); let gap = 0;
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); m.held = true; gap = 0; };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) m.drag(e.clientX - p.x, e.clientY - p.y);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [a, b] = [...pts.values()]; const g = Math.hypot(a.x - b.x, a.y - b.y); if (gap) m.zoom((gap / g) ** 1.6); gap = g; }
    };
    const up = (e: PointerEvent) => { pts.delete(e.pointerId); if (!pts.size) m.held = false; gap = 0; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); setTour(false); m.zoom(Math.exp(Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 33 : 1))) * 0.0024)); };
    const key = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'INPUT') return; const k: Record<string, () => void> = { ArrowLeft: () => m.drag(14, 0), ArrowRight: () => m.drag(-14, 0), ArrowUp: () => m.drag(0, 14), ArrowDown: () => m.drag(0, -14), '+': () => m.zoom(0.7), '=': () => m.zoom(0.7), '-': () => m.zoom(1.43) }; if (k[e.key]) { e.preventDefault(); k[e.key](); } };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', key);
    const fs = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', fs);
    return () => { ro.disconnect(); window.removeEventListener('keydown', key); document.removeEventListener('fullscreenchange', fs); m.dispose(); eng.current = null; };
  }, []);
  useEffect(() => { if (eng.current) eng.current.speed = speed; }, [speed]);
  const go = (id: string) => { sfx.warp(); setTour(false); setMenu(false); setCard(false); eng.current?.go(id); };
  goRef.current = go;
  // Le grand recul : de la Terre à l'horizon de l'Univers, en un peu plus d’une minute.
  useEffect(() => {
    if (!tour) return;
    const m = eng.current!;
    let id = 0; let t0 = 0; let last = 0;
    m.go('terre', 3.4e4);
    const run = (t: number) => {
      id = requestAnimationFrame(run);
      if (!t0) { t0 = t + 4500; last = t; return; }
      const dt = Math.min(0.06, (t - last) / 1000); last = t;
      if (t < t0) return;
      if (m.focus.id === 'terre' && m.target > 5e7) { m.focus = LIEU.soleil; }
      const n = m.target * Math.exp(dt * (m.target > 6e10 && m.target < 1.2e13 ? 1.7 : m.target > 4e17 && m.target < 2e18 ? 0.45 : 0.85));
      m.setD(n);
      if (n >= 1.35e11 * AL) { setTour(false); m.go('fond', n); unlock('recul'); if (!read('vu3d:zoom', false)) { write('vu3d:zoom', true); addEclats(100); setNote(L('Le grand recul est terminé : +100 éclats', 'The great pull-back is complete: +100 sparks')); window.setTimeout(() => setNote(''), 6000); } sfx.legend(); }
    };
    id = requestAnimationFrame(run);
    return () => cancelAnimationFrame(id);
  }, [tour]);
  const l = LIEU[st.focus];
  const a = ASTRE[st.focus];
  const wide = st.D * 0.85;
  const near = LIEUX.find((x) => x.id === st.focus)!;
  const say = useMemo(() => REPERES.find(([k]) => wide < k * 2.2)?.[1] ?? REPERES[REPERES.length - 1][1], [wide]);
  const home = ['terre', 'soleil', 'voielactee', 'fond'].includes(st.focus);
  const slide = (Math.log(Math.max(1, st.D)) - LO) / (HI - LO);
  const list = q ? LIEUX.filter((x) => ASTRE[x.id].both.some((n) => fold(n).includes(fold(q)))) : LIEUX.filter((x) => x.rayon === tab);
  if (fail) return <section className="mx-auto max-w-2xl px-4 py-24 text-center"><h1 className="text-4xl">{L('La 3D n’est pas disponible ici', '3D isn’t available here')}</h1><p className="mt-3 text-xl">{L('Active l’accélération graphique du navigateur, ou essaie sur un autre appareil. L’atlas montre les mêmes astres en photo.', 'Turn on your browser’s graphics acceleration, or try another device. The atlas shows the same objects as photos.')}</p><a href="#/voyage" className="ap-btn mt-6">{L('Ouvrir l’atlas', 'Open the atlas')}</a></section>;
  return (
    <div ref={box} className="relative h-[calc(100dvh-65px)] min-h-[460px] w-full select-none overflow-hidden bg-black text-papier" data-testid="univers" data-focus={st.focus} data-flying={st.flying}>
      <canvas ref={cv} className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" aria-label={L('Carte de l’Univers en trois dimensions', 'Three-dimensional map of the Universe')} />
      <div ref={lab} className="pointer-events-none absolute inset-0 overflow-hidden">{LIEUX.filter((x) => x.forme !== 'fond').map((x) => <button key={x.id} data-lieu={x.id} tabIndex={-1} onClick={() => goRef.current(x.id)} className="pointer-events-auto invisible absolute left-0 top-0 whitespace-nowrap px-1.5 text-[15px] font-medium text-papier/90 [text-shadow:0_0_4px_#000,0_0_8px_#000] hover:text-soleil">{x.name}</button>)}</div>
      <div className="pointer-events-none absolute left-0 top-0 w-full bg-gradient-to-b from-black/75 to-transparent px-4 pb-10 pt-4 sm:px-6">
        <h1 className="text-3xl sm:text-4xl" data-testid="u-nom">{tour ? L('Le grand recul', 'The great pull-back') : l.name}</h1>
        <p className="mt-1 text-base leading-snug sm:text-lg">{tour ? L('Tout est à l’échelle, avec les vraies positions.', 'Everything is to scale, in its real position.') : st.focus === 'fond' ? L('La limite de l’Univers observable', 'The edge of the observable Universe') : st.focus === 'terre' ? L('Tu es ici', 'You are here') : st.flying ? L('En route…', 'On the way…') : <>{L(`À ${loin(st.earth)} de la Terre.`, `${loin(st.earth)} from Earth.`)} {st.earth < 1.3e10 * AL && <span className="text-papier/75">{L(`La lumière met ${ago(st.earth)} à faire le trajet.`, `Light takes ${ago(st.earth)} to make the trip.`)}</span>}</>}</p>
        {!st.flying && !tour && a && <button className="pointer-events-auto mt-2 inline-flex items-center gap-1.5 text-base font-semibold text-soleil underline-offset-4 hover:underline" onClick={() => (sfx.click(), setCard(true))} data-testid="u-fiche"><Info className="h-5 w-5" /> {L('Photo et explications', 'Photo and explanation')}</button>}
      </div>
      <div className="absolute right-3 top-3 flex gap-2 sm:right-5 sm:top-4">
        <button className="ap-btn !px-4 !py-2 !text-base" onClick={() => (sfx.click(), setMenu(!menu))} aria-expanded={menu} data-testid="u-menu"><Compass className="h-5 w-5" /> <span>{L('Où aller', 'Go to')}</span></button>
        <button className="ap-ghost hidden !px-3 !py-2 sm:inline-flex" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.(); }} aria-label={full ? L('Quitter le plein écran', 'Leave full screen') : L('Plein écran', 'Full screen')}>{full ? <Shrink className="h-5 w-5" /> : <Expand className="h-5 w-5" />}</button>
      </div>
      {menu && (
        <div className="ap-sheet absolute inset-x-3 bottom-3 top-16 z-10 flex flex-col p-4 sm:left-auto sm:right-5 sm:w-[400px]" data-testid="u-liste">
          <div className="flex items-center gap-2"><input className="ap-input !py-2 !text-lg" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Chercher un astre', 'Search for an object')} aria-label={L('Chercher un astre', 'Search for an object')} /><button className="shrink-0 p-2" onClick={() => setMenu(false)} aria-label={L('Fermer', 'Close')}><X className="h-6 w-6" /></button></div>
          {!q && <div className="mt-3 flex flex-wrap gap-1.5">{RAYONS.map((r) => <button key={r.id} aria-pressed={tab === r.id} onClick={() => (sfx.click(), setTab(r.id))} className={`rounded px-2.5 py-1 text-[15px] font-semibold ${tab === r.id ? 'bg-soleil text-nuit' : 'bg-tole-2 hover:bg-encre-3'}`}>{r.name}</button>)}</div>}
          <ul className="mt-3 min-h-0 flex-1 overflow-y-auto">{list.map((x) => <li key={x.id}><button onClick={() => go(x.id)} className="flex w-full items-center gap-3 rounded px-2 py-1.5 text-left hover:bg-tole-2" data-testid="u-lieu" data-id={x.id}><span className={`h-2 w-2 shrink-0 rounded-full ${seen.includes(x.id) ? 'bg-canard' : 'bg-encre-3'}`} /><span className="flex-1 text-lg font-medium leading-tight">{x.name}</span><span className="text-right text-sm text-encre-2">{x.sky ? length(x.sky[2] * AL) : ''}</span></button></li>)}{!list.length && <li className="p-2 text-lg">{L('Rien à ce nom. Essaie « noir » ou « Orion ».', 'Nothing by that name. Try “hole” or “Orion”.')}</li>}</ul>
          <p className="mt-2 border-t border-encre-3 pt-2 text-base text-encre-2">{L(`${seen.length} lieux visités sur ${LIEUX.length}. Chaque nouveau lieu rapporte 5 éclats.`, `${seen.length} of ${LIEUX.length} places visited. Each new one earns 5 sparks.`)}</p>
        </div>
      )}
      {note && <p className="ap-pop absolute left-1/2 top-24 z-20 -translate-x-1/2 whitespace-nowrap rounded bg-soleil px-5 py-2.5 text-lg font-semibold text-nuit" role="status">{note}</p>}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-4 pt-14 sm:px-6">
        {(home || tour) && !menu && <p className="mb-3 max-w-2xl text-lg leading-snug [text-shadow:0_1px_4px_#000]" aria-live="polite" data-testid="u-dit">{say}</p>}
        {!home && !got && !menu && !tour && <p className="mb-3 text-base">{L('Observation du jour :', 'Observation of the day:')} <button className="pointer-events-auto font-semibold text-soleil hover:underline" onClick={() => go(aim.id)}>{aim.name}</button></p>}
        <div className="pointer-events-auto flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex min-w-[250px] flex-1 items-center gap-3">
            <button className="ap-ghost !p-2" onClick={() => eng.current?.zoom(0.45)} aria-label={L('Se rapprocher', 'Move closer')}><Plus className="h-5 w-5" /></button>
            <div className="flex-1"><input type="range" min={0} max={1000} value={Math.round(slide * 1000)} onChange={(e) => { setTour(false); eng.current?.setD(Math.exp(LO + (Number(e.target.value) / 1000) * (HI - LO))); }} className="ap-range w-full" style={{ '--v': `${slide * 100}%` } as CSSProperties} aria-label={L('Largeur de vue', 'Width of view')} data-testid="u-zoom" /><p className="text-center text-base leading-tight">{L('Largeur de vue :', 'Width of view:')} <b className="font-semibold">{loin(st.wide)}</b></p></div>
            <button className="ap-ghost !p-2" onClick={() => eng.current?.zoom(2.2)} aria-label={L('S’éloigner', 'Move away')}><Minus className="h-5 w-5" /></button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {st.D < 1e12 && !tour && <>
              <button className="ap-ghost !p-2" onClick={() => (sfx.click(), setSpeed(speed ? 0 : 1))} aria-label={speed ? L('Mettre en pause', 'Pause') : L('Reprendre', 'Resume')}>{speed ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
              <label className="leading-tight"><select value={speed} onChange={(e) => (sfx.click(), setSpeed(Number(e.target.value)))} className="block rounded border border-papier/30 bg-black px-2 py-1 text-base" aria-label={L('Vitesse du temps', 'Speed of time')} data-testid="u-vitesse">{SPEEDS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
              <button className="whitespace-nowrap text-left text-base leading-tight hover:text-soleil" onClick={() => { if (eng.current) eng.current.day = dayOf(Date.now()); setSpeed(1); }} title={L('Revenir à maintenant', 'Back to now')} data-testid="u-date">{dateOf(st.day).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}</button>
            </>}
            <button className={tour ? 'ap-ghost !px-4 !py-2 !text-base' : 'ap-btn2 !px-4 !py-2 !text-base'} onClick={() => (sfx.warp(), setMenu(false), setTour(!tour))} data-testid="u-recul">{tour ? L('Arrêter', 'Stop') : L('Le grand recul', 'The great pull-back')}</button>
          </div>
        </div>
      </div>
      <Modal open={card} onClose={() => setCard(false)} title={L('Photo et explications', 'Photo and explanation')} wide>{a && <><Fiche id={a.id} />{near.forme === 'trou' && <p className="mt-4 text-base text-encre-2">{L('Dans la vue 3D, le trajet de chaque rayon de lumière est calculé avec les équations de la relativité générale. L’anneau et le dessus du disque sont la même matière, vue par-dessus l’horizon.', 'In the 3D view, the path of every light ray is computed with the equations of general relativity. The ring and the top of the disc are the same matter, seen over the horizon.')}</p>}</>}</Modal>
      <span hidden data-testid="u-min">{closest(l)}</span>
    </div>
  );
}
