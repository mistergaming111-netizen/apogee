import { regardInverse, setRegard } from '../lib/regard';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, Award, ALargeSmall, Bell, Check, Copy, Download, Monitor, Move, Music, Radio, Upload, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ASTRE, ASTRES, fold, KINDS, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { appliqueLisible, lisible, qualite, setQualite, type Qualite } from '../lib/confort';
import { exportSave, readSave, restoreSave } from '../lib/backup';
import { L } from '../lib/i18n';
import { setMuted, setVolume, useMixer, type Bus } from '../lib/mixer';
import { airWanted, setTrack, startAir, startMusic, stopAir, stopMusic, TRACKS, useMusic, respiration, setRespiration } from '../lib/music';
import { formatDate, msUntilMidnight, playKey } from '../lib/random';
import { onFeat, unlock, write, type Feat } from '../lib/storage';
import { length, num, temp } from '../lib/unites';
import { DISC, nature, pageOf, PHOTO, RENDER } from '../lib/photos';
import { voixDispo } from '../lib/voix';
import { Astro } from './Astro';
import { Suite } from './Bonus';
import { ChoixVoix } from './ChoixVoix';

/** Monnaie du jeu : une petite étoile atomique. */
export const Eclat = ({ className = 'h-5 w-5' }: { className?: string }) => <svg viewBox="0 0 24 24" className={`inline-block shrink-0 ${className}`} aria-hidden><path d="M12 0Q13 11 24 12 13 13 12 24 11 13 0 12 11 11 12 0z" fill="currentColor" /></svg>;
export const Price = ({ n, className = '' }: { n: number; className?: string }) => <span className={`inline-flex items-center gap-1 whitespace-nowrap font-bold tabular-nums ${className}`}><Eclat className="h-[.85em] w-[.85em]" />{num(n)}</span>;
export const clock = (ms: number) => {
  const m = Math.max(0, Math.ceil(ms / 60_000));
  return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}` : `${m} min`;
};
export const Bar = ({ k, className = '', color = 'rgb(var(--canard))' }: { k: number; className?: string; color?: string }) => <span className={`block h-[3px] rounded-full bg-papier/[.13] ${className}`}><span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(1, Math.max(0, k)) * 100}%`, background: color }} /></span>;

/* ---------- Fenêtre ---------- */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    document.body.style.overflow = 'hidden';
    box.current?.focus({ preventScroll: true });
    return () => { window.removeEventListener('keydown', on); document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
          <div className="absolute inset-0 bg-black/80" onClick={onClose} />
          <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60 }} transition={{ type: 'spring', stiffness: 340, damping: 30 }} className={`ap-sheet relative max-h-[92vh] w-full overflow-y-auto overflow-x-hidden outline-none ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
            <div className="sticky top-0 z-10 flex items-center justify-between gap-4 rounded-t-xl bg-nuit px-5 pb-2 pt-4">
              <h2 className="text-2xl">{title}</h2>
              <button className="rounded-full p-2 hover:bg-encre hover:text-nuit" onClick={onClose} aria-label={L('Fermer', 'Close')}><X className="h-6 w-6" /></button>
            </div>
            <div className="px-5 pb-6 pt-1">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------- Fiche d'un astre ---------- */
export const dist = (a: Astre) => (a.id === 'terre' ? L('sous tes pieds', 'under your feet') : a.id === 'voielactee' ? L('tu es dedans', 'you are in it') : length(a.d * 9.461e12));
export function Measures({ a, className = '' }: { a: Astre; className?: string }) {
  const rows: [string, string][] = [[L('Diamètre', 'Diameter'), length(a.r * 2)], [L('Distance', 'Distance'), dist(a)]];
  if (a.t !== null && a.kind !== 'craft') rows.push([L('Température', 'Temperature'), temp(a.t)]);
  if (a.y) rows.push([a.kind === 'craft' ? L('Lancement', 'Launched') : L('Découverte', 'Discovered'), String(a.y)]);
  return <dl className={`grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 leading-snug ${className}`}>{rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-encre-2">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>;
}
/** Nature de l'image, auteur et licence. */
export function Credit({ id }: { id: string }) {
  const p = PHOTO[id];
  return <p className="mt-1.5 text-sm leading-snug text-encre-2">{nature(id)}{p && <>. <a href={pageOf(p)} target="_blank" rel="noreferrer" className="underline underline-offset-2">{p.who}</a>, {p.lic === 'Public domain' ? L('domaine public', 'public domain') : p.lic}</>}</p>;
}
export function Fiche({ id, facts = 2 }: { id: string; facts?: 0 | 1 | 2 }) {
  const a = ASTRE[id];
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
      <div className="ap-pop w-full shrink-0 sm:w-[46%]"><div className="overflow-hidden rounded bg-black"><Astro hd square={!DISC[a.id] && !RENDER.has(a.id)} id={a.id} art={a.art} className={`mx-auto w-full max-w-[380px] ${DISC[a.id] || RENDER.has(a.id) ? 'p-3' : ''}`} /></div><Credit id={a.id} /></div>
      <div className="min-w-0 flex-1 text-left">
        <h3 className="text-4xl">{a.name}</h3>
        {KINDS[a.kind] !== a.name && <p className="text-encre-2">{KINDS[a.kind]}</p>}
        <Measures a={a} className="mt-3" />
        {a.facts.slice(0, facts).map((f) => <p key={f} className="mt-3 text-xl leading-snug">{f}</p>)}
      </div>
    </div>
  );
}

/* ---------- Recherche d'un astre ---------- */
export function SearchBox({ onPick, used = [], disabled }: { onPick: (a: Astre) => void; used?: string[]; disabled?: boolean }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const [shake, setShake] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useMemo(() => {
    const k = fold(q);
    if (!k) return [];
    const rate = (a: Astre) => Math.min(...a.both.map((n, j) => { const f = fold(n); return f === k ? 0 : f.startsWith(k) ? 1 + j * 0.01 : f.includes(` ${k}`) ? 2 : f.includes(k) ? 3 : 9; }), fold(KINDS[a.kind]).startsWith(k) && k.length > 2 ? 4 : 9);
    return ASTRES.filter((a) => !used.includes(a.id)).map((a) => ({ a, r: rate(a) })).filter((x) => x.r < 9).sort((x, y) => x.r - y.r || x.a.name.localeCompare(y.a.name)).slice(0, 7).map((x) => x.a);
  }, [q, used]);
  const choose = (a?: Astre) => {
    if (!a) { setShake(true); window.setTimeout(() => setShake(false), 350); return; }
    setQ('');
    setI(0);
    onPick(a);
    input.current?.focus({ preventScroll: true });
  };
  return (
    <div className={`relative z-20 ${shake ? 'ap-shake' : ''}`}>
      <input
        ref={input} className="ap-input" value={q} disabled={disabled} placeholder={L('Écris un nom : Mars, Titan, trou noir…', 'Type a name: Mars, Titan, black hole…')} aria-label={L('Nom de l’astre', 'Name of the body')}
        role="combobox" aria-expanded={list.length > 0} aria-controls="astre-list" autoComplete="off" spellCheck={false} data-testid="search"
        onChange={(e) => (setQ(e.target.value), setI(0))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') (e.preventDefault(), setI((n) => Math.min(n + 1, list.length - 1)));
          else if (e.key === 'ArrowUp') (e.preventDefault(), setI((n) => Math.max(n - 1, 0)));
          else if (e.key === 'Enter' && q) (e.preventDefault(), choose(list[i]));
          else if (e.key === 'Escape') setQ('');
        }}
      />
      {q && (
        <ul id="astre-list" role="listbox" className="absolute inset-x-0 top-full mt-1 overflow-hidden rounded-3xl border border-encre/30 bg-nuit">
          {list.map((a, n) => (
            <li key={a.id} role="option" aria-selected={n === i} onPointerEnter={() => setI(n)} onMouseDown={(e) => (e.preventDefault(), choose(a))} className={`flex cursor-pointer items-center justify-between gap-3 px-5 py-2 text-lg ${n === i ? 'bg-tole-2' : ''}`} data-testid="search-option"><span className="font-semibold">{a.name}</span><span className="text-base text-encre-2">{KINDS[a.kind]}</span></li>
          ))}
          {!list.length && <li className="px-5 py-3 text-encre-2">{L('Aucun astre ne correspond.', 'No match.')}</li>}
        </ul>
      )}
    </div>
  );
}

/* ---------- Résultat ---------- */
export function Countdown() {
  const [ms, set] = useState(msUntilMidnight);
  useEffect(() => {
    const id = window.setInterval(() => set(msUntilMidnight()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = Math.floor(ms / 1000);
  return <span className="font-bold tabular-nums">{[s / 3600, (s / 60) % 60, s % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':')}</span>;
}
export function ResultCard({ won, title, children, points, name, grid, daily, onNext, astre }: { won: boolean; title: string; children?: ReactNode; points: number; name: string; grid?: string; daily?: boolean; onNext: () => void; astre?: string }) {
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  const text = `${L('Apogée', 'Apogee')}, ${name}${daily ? ` ${formatDate(playKey())}` : ''}\n${grid}`;
  return (
    <motion.div ref={ref} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="ap-sheet overflow-hidden" data-testid="result">
      <div className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-6 py-4 ${won ? 'bg-soleil text-nuit' : 'bg-tole-2 text-encre'}`}>
        <h2 className="text-4xl">{title}</h2>
        <p className="text-xl font-bold">{points > 0 ? <>+{num(points)} {L(points > 1 ? 'éclats' : 'éclat', points > 1 ? 'sparks' : 'spark')}</> : L('Rien cette fois', 'Nothing this time')}</p>
      </div>
      <div className="p-6">
        {astre ? <Fiche id={astre} /> : null}
        {children && <div className={`text-xl leading-snug ${astre ? 'mt-4' : ''}`}>{children}</div>}
        {grid && <p className="mt-4 whitespace-pre-line text-2xl leading-tight tracking-wider" data-testid="share-grid">{grid}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="ap-btn" onClick={onNext} data-testid="next">{daily ? L('Jouer sans limite', 'Play unlimited') : L('Rejouer', 'Play again')}</button>
          {grid && <button className="ap-btn2" onClick={async () => { sfx.click(); try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* presse-papiers refusé : rien à faire */ } }}>{copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />} {copied ? L('Copié', 'Copied') : L('Copier le résultat', 'Copy result')}</button>}
          {daily && <p className="text-encre-2">{L('Prochain défi dans', 'Next challenge in')} <Countdown /></p>}
        </div>
        <Suite />
      </div>
    </motion.div>
  );
}

/* ---------- Succès débloqué ---------- */
export function FeatToast() {
  const [queue, setQueue] = useState<Feat[]>([]);
  useEffect(() => onFeat((x) => setQueue((q) => [...q, x])), []);
  const cur = queue[0];
  useEffect(() => {
    if (!cur) return;
    const a = window.setTimeout(() => sfx.toast(), 350);
    const id = window.setTimeout(() => setQueue((q) => q.slice(1)), cur.note ? 2600 : 3600);
    return () => (window.clearTimeout(a), window.clearTimeout(id));
  }, [cur]);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[95] flex justify-center px-4" aria-live="polite">
      <AnimatePresence mode="wait">
        {cur && (
          <motion.div key={cur.id} initial={{ y: 130 }} animate={{ y: 0 }} exit={{ y: 130 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} className="flex max-w-lg items-center gap-4 rounded border border-nuit bg-soleil py-2.5 pl-4 pr-8 text-nuit" data-testid="feat">
            <Award className="h-10 w-10 shrink-0" />
            <div><p className="text-xl font-extrabold leading-tight">{cur.name}</p><p className="leading-tight">{cur.text}{!cur.note && <b className="whitespace-nowrap"> {L(`+${cur.pay ?? 40} éclats`, `+${cur.pay ?? 40} sparks`)}</b>}</p></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Réglages du son ---------- */
/** En plein écran, le menu du haut disparaît : ce bouton garde la coupure du son à portée. */
export function Muet() {
  const { muted } = useMixer(); const [full, setFull] = useState(() => !!document.fullscreenElement); useEffect(() => { const f = () => setFull(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  return full ? <button className="ap-ghost absolute right-3 top-[14rem] z-30 !p-2.5 sm:right-5" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={muted ? L('Remettre le son', 'Turn sound back on') : L('Couper le son', 'Mute')} data-testid="muet">{muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}</button> : null;
}
export function Switch({ on, onChange, label, id }: { on: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} data-testid={id} className={`relative h-9 w-16 shrink-0 rounded-full border border-encre/30 transition-colors ${on ? 'bg-soleil text-nuit' : 'bg-encre-3'}`}><span className={`absolute left-[3px] top-[3px] h-6 w-6 rounded-full bg-encre transition-transform ${on ? 'translate-x-7' : ''}`} /></button>;
}
const QUALITES: { id: Qualite; nom: string; dit: string }[] = [
  { id: 'leger', nom: L('Léger', 'Light'), dit: L('Pour un téléphone ou un PC modeste', 'For a phone or a modest PC') },
  { id: 'equilibre', nom: L('Équilibré', 'Balanced'), dit: L('S’adapte tout seul à la machine', 'Adapts to your machine by itself') },
  { id: 'beau', nom: L('Beau', 'Best'), dit: L('Le plus net, demande une bonne carte graphique', 'Sharpest, needs a good graphics card') },
];
export function SoundPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { muted, volumes } = useMixer();
  const music = useMusic();
  const [air, setAir] = useState(airWanted); const [souffle, setSouffle] = useState(respiration); const [regard, setSens] = useState(regardInverse); const [image, setImage] = useState(qualite); const [lis, setLis] = useState(lisible);
  const rows: { bus: Bus; icon: LucideIcon; name: string; note: string; on?: boolean; toggle?: (v: boolean) => void }[] = [
    { bus: 'music', icon: Music, name: L('Musique', 'Music'), note: L('Quatorze morceaux, ou celui qui va avec le lieu', 'Fourteen tracks, or the one that fits the place'), on: music.on, toggle: (v) => (v ? (startMusic(), unlock('music')) : stopMusic()) },
    { bus: 'air', icon: Radio, name: L('Ambiance', 'Atmosphere'), note: L('Vingt-trois lieux. Près de Jupiter ou de Saturne, elle imite les ondes radio captées par les sondes.', 'Twenty-three places. Near Jupiter or Saturn it imitates the radio waves picked up by probes.'), on: air, toggle: (v) => (setAir(v), v ? startAir() : stopAir()) },
    { bus: 'sfx', icon: Bell, name: L('Effets', 'Effects'), note: L('Moteurs, radio, explosions et instruments', 'Engines, radio, explosions and instruments') },
  ];
  return (
    <Modal open={open} onClose={onClose} title={L('Réglages', 'Settings')}>
      <button className="ap-btn2 w-full" onClick={() => setMuted(!muted)} data-testid="mute">{muted ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />} {muted ? L('Remettre le son', 'Turn sound back on') : L('Tout couper', 'Mute everything')}</button>
      <ul className={muted ? 'opacity-50' : ''}>
        {rows.map((r) => (
          <li key={r.bus} className="mt-5">
            <div className="flex items-center gap-3">
              <r.icon className="h-7 w-7 shrink-0 text-canard" />
              <span className="flex-1 leading-tight"><b className="block text-xl">{r.name}</b><span className="text-base text-encre-2">{r.note}</span></span>
              {r.toggle && <Switch on={!!r.on} onChange={r.toggle} label={r.name} id={`switch-${r.bus}`} />}
            </div>
            <input type="range" min={0} max={100} value={Math.round(volumes[r.bus] * 100)} onChange={(e) => setVolume(r.bus, Number(e.target.value) / 100)} onPointerUp={() => r.bus === 'sfx' && sfx.correct()} aria-label={`${L('Volume', 'Volume')} : ${r.name}`} className="ap-range mt-1 w-full" style={{ '--v': `${volumes[r.bus] * 100}%` } as React.CSSProperties} />
            {r.bus === 'air' && <label className="mt-1 flex items-center gap-3 text-base text-encre-2"><span className="shrink-0">{L('Respiration dans le casque', 'Breathing in the helmet')}</span><input type="range" min={0} max={100} value={Math.round(souffle * 100)} onChange={(e) => { const v = Number(e.target.value) / 100; setSouffle(v); setRespiration(v); }} className="ap-range min-w-0 flex-1" style={{ '--v': `${souffle * 100}%` } as React.CSSProperties} data-testid="respiration" /></label>}
            {r.bus === 'music' && <div className="mt-1 grid grid-cols-2 gap-2">{TRACKS.map((t) => <button key={t.id} aria-pressed={music.track === t.id} onClick={() => (setTrack(t.id), startMusic(), unlock('music'))} className={`rounded-2xl border-2 px-3 py-2 text-left leading-tight ${music.track === t.id ? 'border-soleil bg-soleil text-nuit' : 'border-encre-3 hover:border-encre'}`} data-testid={`track-${t.id}`}><b className="block">{t.name}</b><span className="text-base">{t.note}</span></button>)}</div>}
          </li>
        ))}
      </ul>
      {voixDispo && <div className="mt-6 border-t border-encre-3 pt-5"><div className="mb-3 flex items-center gap-3"><AudioLines className="h-7 w-7 shrink-0 text-canard" /><b className="text-xl leading-tight">{L('Voix des visites', 'Tour voice')}</b></div><ChoixVoix /></div>}
      <div className="mt-6 border-t border-encre-3 pt-5">
        <div className="flex items-center gap-3"><Monitor className="h-7 w-7 shrink-0 text-canard" /><span className="flex-1 leading-tight"><b className="block text-xl">{L('Qualité de l’image', 'Image quality')}</b><span className="text-base text-encre-2">{L('La netteté change tout de suite, le nombre de détails au prochain lieu.', 'Sharpness changes at once, the amount of detail at the next place.')}</span></span></div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={L('Qualité de l’image', 'Image quality')}>{QUALITES.map((x) => <button key={x.id} role="radio" aria-checked={image === x.id} onClick={() => (sfx.click(), setQualite(x.id), setImage(x.id))} className={`rounded-2xl border-2 px-3 py-2 text-left leading-tight ${image === x.id ? 'border-soleil bg-soleil text-nuit' : 'border-encre-3 hover:border-encre'}`} data-testid={`qualite-${x.id}`}><b className="block">{x.nom}</b><span className="text-base">{x.dit}</span></button>)}</div>
      </div>
      <div className="mt-6 flex items-center gap-3 border-t border-encre-3 pt-5"><ALargeSmall className="h-7 w-7 shrink-0 text-canard" /><span className="flex-1 leading-tight"><b className="block text-xl">{L('Lisibilité renforcée', 'Easier reading')}</b><span className="text-base text-encre-2">{L('Textes plus grands, contraste plus fort, et bleu et orange à la place du vert et du rouge.', 'Larger text, stronger contrast, and blue and orange instead of green and red.')}</span></span><Switch on={lis} onChange={(v) => (write('lisible', v), appliqueLisible(), setLis(v), sfx.click())} label={L('Lisibilité renforcée', 'Easier reading')} id="switch-lisible" /></div>
      <div className="mt-6 flex items-center gap-3 border-t border-encre-3 pt-5"><Move className="h-7 w-7 shrink-0 text-canard" /><span className="flex-1 leading-tight"><b className="block text-xl">{L('Inverser le regard', 'Invert looking around')}</b><span className="text-base text-encre-2">{L('Au sol, au volant et en vol libre. D’origine, la vue suit la souris, et au doigt on tire le décor.', 'On the ground, at the wheel and in free flight. By default the view follows the mouse, and on touch you pull the scenery.')}</span></span><Switch on={regard} onChange={(v) => (setRegard(v), setSens(v), sfx.click())} label={L('Inverser le regard', 'Invert looking around')} id="switch-regard" /></div>
    </Modal>
  );
}

/* ---------- Sauvegarde ---------- */
export function SavePanel() {
  const input = useRef<HTMLInputElement>(null);
  const [data, setData] = useState<Record<string, string> | null>(null);
  const [error, setError] = useState('');
  let n = 0;
  try { n = Object.keys(JSON.parse(data?.['ap:seen'] ?? '{}') as object).filter((k) => ASTRE[k]).length; } catch { /* sauvegarde illisible : zéro */ }
  return (
    <section className="ap-sheet p-6">
      <h2 className="text-3xl">{L('Sauvegarde', 'Backup')}</h2>
      <p className="mt-1 text-encre-2">{L('Ta progression reste dans ce navigateur. Garde-la dans un fichier pour la retrouver sur un autre appareil.', 'Your progress stays in this browser. Keep it in a file to pick it up on another device.')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button className="ap-btn2" onClick={() => (sfx.click(), exportSave())} data-testid="save-export"><Download className="h-5 w-5" /> {L('Enregistrer un fichier', 'Save a file')}</button>
        <button className="ap-btn2" onClick={() => input.current?.click()}><Upload className="h-5 w-5" /> {L('Charger un fichier', 'Load a file')}</button>
        <input ref={input} type="file" accept="application/json,.json" className="hidden" data-testid="save-input" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; setError(''); try { setData(await readSave(f)); } catch (err) { setError((err as Error).message); } }} />
      </div>
      {error && <p className="mt-3 font-bold text-ko" role="alert">{error}</p>}
      <Modal open={!!data} onClose={() => setData(null)} title={L('Charger cette sauvegarde ?', 'Load this save?')}>
        <p className="text-xl">{L(`Elle contient ${n} astres repérés. Elle remplacera ta progression sur cet appareil.`, `It holds ${n} spotted objects. It will replace your progress on this device.`)}</p>
        <div className="mt-5 flex flex-wrap gap-3"><button className="ap-btn" onClick={() => data && restoreSave(data)} data-testid="save-confirm">{L('Remplacer ma progression', 'Replace my progress')}</button><button className="ap-btn2" onClick={() => setData(null)}>{L('Annuler', 'Cancel')}</button></div>
      </Modal>
    </section>
  );
}
