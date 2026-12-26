import { Check, Package } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DaysPanel } from '../components/Extras';
import { Patch, Rocket } from '../components/Fusee';
import { Bar, Countdown, Eclat, Price } from '../components/ui';
import { MODE } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { buy, KINDS as SHELVES, owned, wear, worn, WARES, type Kind, type Ware } from '../lib/look';
import { lv } from '../lib/fusee';
import type { Presentoir } from '../mission/joueur';
import { albumNews } from '../lib/album';
import { probesReady } from '../lib/sondes';
import { archiveDays, formatDate } from '../lib/random';
import { DAILY, dailyDone, eclats, openSupply, payTask, SUPPLY, supply, todayTasks, useStore } from '../lib/storage';
import { num } from '../lib/unites';

type Go = (to: string) => void;
/** Pages sœurs, réunies par des onglets sous le titre. */
export const TABS_HUB: [string, string][] = [['controle', L('Aujourd’hui', 'Today')], ['sondes', L('Sondes', 'Probes')], ['equipage', L('Équipage', 'Crew')]];
export const TABS_BOOK: [string, string][] = [['carnet', L('Carnet', 'Notes')], ['album', L('Album de vignettes', 'Sticker album')]];
export const Wrap = ({ title, text, right, children, tabs, at, go }: { title: string; text: string; right?: ReactNode; children: ReactNode; tabs?: [string, string][]; at?: string; go?: Go }) => (
  <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 text-papier"><div className="max-w-2xl"><h1 className="ap-titre pb-[.14em] text-5xl leading-none sm:text-6xl">{title}</h1><p className="mt-1.5 max-w-xl text-lg leading-relaxed text-encre-2">{text}</p></div>{right}</header>
    {tabs && <nav className="mb-6 flex flex-wrap gap-2" aria-label={L('Pages voisines', 'Related pages')}>{tabs.map(([k, t]) => { const n = k === 'sondes' ? probesReady() : k === 'album' ? albumNews() : 0; return <button key={k} aria-current={k === at ? 'page' : undefined} onClick={() => (sfx.click(), go?.(k))} className="ap-onglet" data-testid={`tab-${k}`}>{t}{n > 0 && <span className="flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-soleil/50 bg-soleil/15 px-1 text-xs text-soleil">{n}</span>}</button>; })}</nav>}
    {children}
  </section>
);
export const Purse = () => <p className="ap-mesure flex items-center gap-2 rounded-full border border-soleil/35 bg-soleil/10 px-4 py-1.5 text-xl text-soleil shadow-[0_0_30px_-12px_rgb(var(--soleil))]" data-testid="purse"><Eclat className="h-5 w-5" /> {num(eclats())}</p>;

/* ---------- Centre de contrôle ---------- */
export function Controle({ go }: { go: Go }) {
  useStore();
  const s = supply();
  const [got, setGot] = useState(0);
  const at = s.open ? s.n - 1 : s.n % 7;
  return (
    <Wrap title={L('Centre de contrôle', 'Mission control')} text={L('Le ravitaillement, les missions du jour et ta série de jours.', 'Your supplies, today’s missions and your day streak.')} right={<Purse />} tabs={TABS_HUB} at="controle" go={go}>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="ap-sheet p-6" data-testid="supply">
          <h2 className="text-2xl">{L('Ravitaillement', 'Supply drop')}</h2>
          <p className="mt-1 leading-snug text-encre-2">{L('Un colis par jour. Il grossit chaque jour, jusqu’au septième.', 'One parcel a day. It grows every day until the seventh.')}</p>
          <ol className="mt-6 grid grid-cols-7">{SUPPLY.map((n, i) => { const past = i < at || (i === at && s.open); return <li key={n} className={`relative flex flex-col items-center gap-2 pt-1 before:absolute before:right-1/2 before:top-[23px] before:h-px before:w-full first:before:hidden ${past || i === at ? 'before:bg-canard/60' : 'before:bg-papier/15'}`}><span className={`relative flex h-10 w-10 items-center justify-center rounded-full border ${past ? 'border-canard/60 bg-[color-mix(in_srgb,rgb(var(--canard))_18%,rgb(var(--nuit)))] text-canard' : i === at ? 'border-soleil bg-[color-mix(in_srgb,rgb(var(--soleil))_18%,rgb(var(--nuit)))] text-soleil shadow-[0_0_22px_-4px_rgb(var(--soleil)/.7)]' : 'border-papier/15 bg-nuit text-encre-2'}`}>{past ? <Check className="h-5 w-5" /> : <Package className="h-5 w-5" strokeWidth={1.6} />}</span><b className={`ap-mesure text-[15px] ${i === at && !past ? 'text-soleil' : 'text-encre-2'}`}>{n}</b></li>; })}</ol>
          <button className="ap-btn mt-6 w-full" disabled={s.open} onClick={() => { const n = openSupply(); if (n) (setGot(n), sfx.cash()); }} data-testid="supply-open">{s.open ? (got ? L(`Reçu : ${got} éclats`, `Received: ${got} sparks`) : L('Colis ouvert, à demain', 'Parcel opened, see you tomorrow')) : L(`Ouvrir le colis : ${SUPPLY[at]} éclats`, `Open the parcel: ${SUPPLY[at]} sparks`)}</button>
        </div>
        <DaysPanel />
        <div className="ap-night p-6 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-2xl">{L('Missions du jour', 'Today’s missions')}</h2><p>{L('Nouvelles missions dans', 'New missions in')} <Countdown /></p></div>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">{todayTasks().map((t, i) => { const ok = t.got >= t.goal; return <li key={t.id} className="ap-sheet flex flex-col p-5" data-testid="task"><b className="text-lg font-semibold leading-tight">{t.text}</b><div className="mb-4 mt-3 flex items-center gap-3"><Bar k={t.got / t.goal} className="flex-1" /><span className="font-bold tabular-nums">{t.got}/{t.goal}</span></div><button className="ap-btn mt-auto !py-2 !text-base" disabled={!ok || t.paid} onClick={() => payTask(i) && sfx.cash()}>{t.paid ? L('Encaissé', 'Collected') : <><Eclat className="h-5 w-5" />{t.pay}</>}</button></li>; })}</ul>
        </div>
        <div className="ap-sheet p-6 lg:col-span-2">
          <h2 className="text-2xl">{L('Défis du jour', 'Daily challenges')}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{DAILY.map((k) => <li key={k}><button onClick={() => (sfx.click(), go(MODE[k].route))} className={`ap-onglet ${dailyDone(k) ? '!border-canard/50 !text-canard' : ''}`}>{dailyDone(k) && <Check className="h-4 w-4" />}{MODE[k].name}</button></li>)}</ul>
        </div>
      </div>
    </Wrap>
  );
}

/* ---------- Boutique ---------- */
const QUOI: Record<Kind, string> = { theme: L('Lumière', 'Light'), paint: L('Peinture', 'Paint'), flame: L('Carburant', 'Fuel'), patch: L('Écusson', 'Patch') };
/** Raies colorées sous un monde : le spectre de la lumière en vente. */
const Raies = ({ w }: { w: Ware }) => <span className="absolute inset-x-0 bottom-0 block h-1.5 bg-black/60">{[9, 19, 24, 39, 56, 61, 78, 91].map((x, k) => <i key={x} className="absolute inset-y-0" style={{ left: `${x}%`, width: k % 3 ? 1 : 2, background: w.colors[[1, 2, 1, 3, 2, 1, 1, 3][k]] }} />)}</span>;
/** La vraie fusée du joueur, en 3D, avec ce qu'il porte ou ce qu'il essaie. */
function Vitrine({ essai }: { essai: Ware | null }) {
  const cv = useRef<HTMLCanvasElement>(null); const svg = useRef<HTMLSpanElement>(null); const p = useRef<Presentoir | null>(null); const [pret, setPret] = useState(false); const [sans, setSans] = useState(false);
  const de = (k: Kind) => (essai?.kind === k ? essai : worn(k)); const [paint, flame, patch] = [de('paint'), de('flame'), de('patch')]; const niveaux = lv().join();
  useEffect(() => {
    let vif = true; let raf = 0; let last = 0; let vu = true; const c = cv.current!;
    void import('../mission/joueur').then((m) => { if (!vif) return; try { p.current = new m.Presentoir(c); } catch { return setSans(true); } setPret(true); const f = (t: number) => { raf = requestAnimationFrame(f); if (!vu || (last && t - last < 15)) return; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t; p.current?.dessine(dt); }; raf = requestAnimationFrame(f); });
    const io = new IntersectionObserver(([e]) => { vu = e.isIntersecting; }); io.observe(c);
    return () => { vif = false; cancelAnimationFrame(raf); io.disconnect(); p.current?.fin(); p.current = null; };
  }, []);
  // Un objet survolé s'essaie tout de suite, mais pas tous ceux que la souris traverse.
  useEffect(() => { if (!pret) return; const t = window.setTimeout(() => void p.current?.montre({ paint, flame, patch, svg: svg.current?.innerHTML ?? '', lv: lv() }), essai ? 220 : 60); return () => window.clearTimeout(t); }, [pret, paint, flame, patch, niveaux]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="ap-sheet relative overflow-hidden lg:sticky lg:top-20 lg:self-start" data-testid="vitrine">
      <div className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(60% 34% at 50% 88%, rgb(var(--soleil) / .16), transparent), radial-gradient(70% 50% at 34% 30%, rgb(var(--papier) / .07), transparent)' }} />
      {sans ? <Rocket className="mx-auto h-[420px] py-5 lg:h-[calc(100vh-19rem)]" fire /> : <canvas ref={cv} className="relative block h-[420px] w-full cursor-grab touch-pan-y active:cursor-grabbing lg:h-[calc(100vh-19rem)] lg:min-h-[380px]" role="img" aria-label={L('Ta fusée en 3D. Glisse pour la faire tourner.', 'Your rocket in 3D. Drag to spin it.')} onPointerDown={(e) => { if (p.current) { p.current.tenu = true; e.currentTarget.setPointerCapture(e.pointerId); } }} onPointerMove={(e) => { if (p.current?.tenu) p.current.yaw += e.movementX * 0.011; }} onPointerUp={() => { if (p.current) p.current.tenu = false; }} onPointerCancel={() => { if (p.current) p.current.tenu = false; }} />}
      <span ref={svg} hidden><Patch id={patch.id} colors={patch.colors} /></span>
      <dl className="relative border-t border-papier/10 px-5 py-3 text-[15px] leading-tight">{([['paint', paint], ['flame', flame], ['patch', patch]] as [Kind, Ware][]).map(([k, w]) => <div key={k} className="flex justify-between gap-3 py-1"><dt className="text-encre-2">{QUOI[k]}</dt><dd className={essai?.kind === k ? 'font-semibold text-soleil' : 'font-semibold'}>{w.name}{essai?.kind === k ? L(' (essai)', ' (trying)') : ''}</dd></div>)}</dl>
    </div>
  );
}
export function Boutique() {
  useStore();
  const [no, setNo] = useState(''); const [essai, setEssai] = useState<Ware | null>(null); const [photo, setPhoto] = useState<((id: string) => string) | null>(null); const [, refais] = useState(0); const planche = useRef<HTMLDivElement>(null);
  const mine = owned(); const liste = WARES.filter((w) => !w.season || mine.includes(w.id));
  // Chaque objet est photographié une fois, avec les mêmes matières que la fusée.
  useEffect(() => { let vif = true; const t = window.setTimeout(() => void import('../mission/joueur').then((m) => { if (!vif) return; setPhoto(() => m.portrait); return m.catalogue(liste, (w) => ({ paint: w.kind === 'paint' ? w : worn('paint'), flame: w.kind === 'flame' ? w : worn('flame'), patch: worn('patch'), lv: [4, 4, 4, 0, 4] }), (id) => planche.current?.querySelector(`[data-ecu="${id}"]`)?.innerHTML ?? '', () => vif && refais((n) => n + 1), () => vif); }).catch(() => undefined), 500); return () => { vif = false; window.clearTimeout(t); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const act = (w: Ware) => {
    if (mine.includes(w.id)) { wear(w.id); return sfx.click(); }
    if (buy(w.id)) { wear(w.id); return sfx.cash(); }
    setNo(w.id);
    sfx.wrong();
    window.setTimeout(() => setNo(''), 1400);
  };
  return (
    <Wrap title={L('Boutique', 'Shop')} text={L('Que du décor : rien ici ne rend les jeux plus faciles. Survole un objet pour l’essayer sur ta fusée.', 'All for show: nothing here makes the games easier. Hover an item to try it on your rocket.')} right={<Purse />}>
      <div ref={planche} hidden>{WARES.filter((w) => w.kind === 'patch').map((w) => <span key={w.id} data-ecu={w.id}><Patch id={w.id} colors={w.colors} /></span>)}</div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Vitrine essai={essai} />
        <div className="min-w-0 space-y-10">
          {SHELVES.map((k) => (
            <section key={k.id}>
              <div className="mb-4 flex flex-wrap items-baseline gap-x-4 border-b border-papier/10 pb-2.5"><h2 className="text-2xl">{k.name}</h2><p className="text-base text-encre-2">{k.text}</p></div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {liste.filter((w) => w.kind === k.id).map((w) => { const has = mine.includes(w.id); const on = worn(k.id).id === w.id; const url = photo?.(w.id); return <li key={w.id}><button onClick={() => act(w)} onPointerEnter={(e) => e.pointerType === 'mouse' && k.id !== 'theme' && setEssai(w)} onPointerLeave={() => setEssai(null)} onFocus={() => k.id !== 'theme' && setEssai(w)} onBlur={() => setEssai(null)} aria-pressed={on} className={`ap-poster ap-carte flex h-full w-full flex-col overflow-hidden text-left ${no === w.id ? 'ap-shake' : ''}`} data-testid="ware" data-id={w.id}>
                  <span className="relative block aspect-[480/330] w-full overflow-hidden" style={{ background: `radial-gradient(80% 90% at 30% 20%, ${w.kind === 'theme' ? w.colors[0] : 'rgb(var(--papier) / .1)'}, rgb(var(--nuit)))` }}>{url && <img src={url} alt="" className="ap-fade h-full w-full object-cover" />}{w.kind === 'theme' && <Raies w={w} />}</span>
                  <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5"><b className="block text-[17px] font-semibold leading-tight">{w.name}</b><span className={`mt-auto pt-1.5 text-[15px] font-medium ${on ? 'text-soleil' : no === w.id ? 'text-ko' : 'text-encre-2'}`}>{no === w.id ? L(`Il manque ${num(w.price - eclats())} éclats`, `${num(w.price - eclats())} sparks short`) : on ? L('Porté', 'In use') : has ? L('Choisir', 'Use') : <Price n={w.price} />}</span></span></button></li>; })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

/* ---------- Archives ---------- */
export function Archives({ go }: { go: Go }) {
  useStore();
  const list = archiveDays();
  const [day, setDay] = useState(list[0]);
  return (
    <Wrap title={L('Archives', 'Archives')} text={L('Les défis des 30 derniers jours. Ils rapportent des éclats, mais ne comptent pas dans tes séries.', 'Challenges from the last 30 days. They earn sparks but don’t count towards your streaks.')}>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">{[...list].reverse().map((d) => { const n = DAILY.filter((k) => dailyDone(k, d)).length; return <button key={d} aria-pressed={d === day} onClick={() => (sfx.click(), setDay(d))} className={`ap-carte py-2.5 text-center leading-tight`} aria-label={formatDate(d)}><b className="block text-2xl tabular-nums">{Number(d.slice(8))}</b><span className="text-sm">{n ? `${n}/${DAILY.length}` : d.slice(5, 7)}</span></button>; })}</div>
      <div className="ap-sheet mt-5 p-6"><h2 className="text-2xl">{formatDate(day)}</h2><ul className="mt-4 flex flex-wrap gap-2">{DAILY.map((k) => { const ok = dailyDone(k, day); return <li key={k}><button onClick={() => (sfx.click(), go(`${MODE[k].route}?d=${day}`))} className={`ap-onglet ${ok ? '!border-canard/50 !text-canard' : ''}`} data-testid="archive">{ok && <Check className="h-4 w-4" />}{MODE[k].name}</button></li>; })}</ul></div>
    </Wrap>
  );
}
