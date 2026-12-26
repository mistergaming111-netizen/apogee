import { AnimatePresence, motion } from 'framer-motion';
import { Shuffle, Telescope, Timer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MODES } from '../data/modes';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { boostLeft, catchComet, clock } from '../lib/boost';
import { bossEnds, bossReady, fight, foe, takeBoss } from '../lib/boss';
import { on } from '../lib/equipage';
import { L } from '../lib/i18n';
import { dailyInfo, infoArt, otherInfo } from '../lib/infos';
import { onAftermath } from '../lib/live';
import { MEDALS, medal } from '../lib/medailles';
import { announce, DAILY, dailyDone, RANKS, statOf, useStore, type ModeKey } from '../lib/storage';
import { num } from '../lib/unites';
import { Cliche } from './Cliche';
import { Astro } from './Astro';
import { Bar, Modal } from './ui';
import { nextLeg } from '../lib/quad';

type Go = (to: string) => void;

/* ---------- Médaille ---------- */
export function Medal({ k, className = '' }: { k: ModeKey; className?: string }) {
  const n = medal(k);
  if (!n) return null;
  const m = MEDALS[n - 1];
  return <svg viewBox="0 0 40 52" className={className} role="img" aria-label={L(`Médaille : ${m.name}`, `Medal: ${m.name}`)}><path d="M9 26 4 50l9-5 6 6 4-22zM31 26l5 24-9-5-6 6-4-22z" fill="rgb(var(--rose))" /><circle cx="20" cy="18" r="17" fill={m.dark} /><circle cx="20" cy="17" r="14.500" fill={m.color} /><path d="M20 6q1.200 9.800 11 11-9.800 1.200-11 11-1.200-9.800-11-11 9.800-1.200 11-11z" fill={m.dark} /></svg>;
}

/* ---------- Comète dorée ---------- */
export function CometeDoree({ quiet }: { /** Pas de comète pendant les jeux d'adresse. */ quiet: boolean }) {
  const [fly, setFly] = useState<{ id: number; y: number; flip: boolean } | null>(null);
  const hush = useRef(quiet);
  hush.current = quiet;
  useEffect(() => {
    let t = 0;
    const plan = (first?: boolean) => {
      const wait = (first ? 45 : 110) + Math.random() * (first ? 50 : 150);
      t = window.setTimeout(() => {
        if (hush.current || document.hidden || document.body.style.overflow === 'hidden') return plan();
        setFly({ id: Date.now(), y: 16 + Math.random() * 34, flip: Math.random() < 0.5 });
        sfx.star(7);
        t = window.setTimeout(() => { setFly(null); plan(); }, 9000);
      }, wait * 1000 * (on('felicette') ? 0.5 : 1));
    };
    plan(true);
    const now = () => { window.clearTimeout(t); setFly({ id: Date.now(), y: 30, flip: false }); };
    if (import.meta.env.DEV) window.addEventListener('ap-comet', now);
    return () => { window.clearTimeout(t); window.removeEventListener('ap-comet', now); };
  }, []);
  useEffect(() => { if (quiet) setFly(null); }, [quiet]);
  if (!fly) return null;
  return (
    <button key={fly.id} className="ap-comet fixed z-[60] h-24 w-32" style={{ top: `${fly.y}vh`, animationDirection: fly.flip ? 'reverse' : 'normal' }} aria-label={L('Attraper la comète dorée', 'Catch the golden comet')} data-testid="golden" onPointerDown={() => { announce(L('Comète dorée', 'Golden comet'), catchComet()); sfx.discover(); setFly(null); }}>
      <svg viewBox="0 0 128 96" className="h-full w-full overflow-visible" style={{ transform: fly.flip ? 'scaleX(-1)' : undefined }} aria-hidden><defs><linearGradient id="qa"><stop offset="0" stopColor="#ffcf7a" stopOpacity="0" /><stop offset="1" stopColor="#ffe9bd" stopOpacity=".85" /></linearGradient><linearGradient id="qb"><stop offset="0" stopColor="#7fb4ff" stopOpacity="0" /><stop offset="1" stopColor="#cfe4ff" stopOpacity=".8" /></linearGradient><radialGradient id="qc"><stop offset="0" stopColor="#fff" /><stop offset=".2" stopColor="#fff3d6" /><stop offset=".5" stopColor="#ffd792" stopOpacity=".4" /><stop offset="1" stopColor="#ffd792" stopOpacity="0" /></radialGradient><filter id="qf" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="2.600" /></filter></defs><path d="M100 40Q40 34-60 58-10 66 96 56z" fill="url(#qa)" filter="url(#qf)" /><path d="M100 44-70 30 98 50z" fill="url(#qb)" filter="url(#qf)" /><circle cx="98" cy="48" r="26" fill="url(#qc)" /></svg>
    </button>
  );
}
/** Pastille du turbo, tant qu'il dure. */
export function Turbo() {
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 1000); return () => window.clearInterval(id); }, []);
  const ms = boostLeft();
  return ms ? <span className="pointer-events-none fixed bottom-4 left-4 z-[65] flex items-center gap-1.5 rounded-full border border-nuit bg-rose px-4 py-1 text-lg font-bold tabular-nums text-papier" title={L('Éclats doublés', 'Double sparks')} data-testid="turbo"><Timer className="h-5 w-5" />×2 {clock(ms)}</span> : null;
}

/* ---------- Campagne de la semaine ---------- */
export function BossPanel({ go }: { go: Go }) {
  useStore();
  const [got, setGot] = useState('');
  const b = foe();
  const f = fight();
  const days = bossEnds();
  const weak = MODES.filter((m) => m.group === b.weak);
  return (
    <section className="ap-night relative overflow-hidden p-5 sm:p-7" data-testid="boss">
      <div className="grid items-center gap-5 sm:grid-cols-[180px_1fr]">
        <motion.span key={f.hit} className={`mx-auto block w-32 sm:w-full ${''}`}><Astro id={b.astre} art={ASTRE[b.astre].art} className="w-full" /></motion.span>
        <div>
          <h2 className="text-2xl sm:text-3xl">{f.done ? L(`${b.name} : campagne terminée`, `${b.name}: campaign complete`) : L(`Campagne de la semaine : ${b.name}`, `This week’s campaign: ${b.name}`)}</h2>
          <p className="mt-1.5 text-lg leading-snug text-encre-2">{f.done ? L(`La prochaine commence dans ${days} ${days > 1 ? 'jours' : 'jour'}, un peu plus longue.`, `The next one starts in ${days} ${days === 1 ? 'day' : 'days'}, a little longer.`) : b.threat}</p>
          {!f.done && <>
            <div className="relative mt-4"><Bar k={f.hit / f.hp} color="rgb(var(--canard))"  /><span className="absolute inset-y-0 left-1/2 -my-1 w-px bg-papier/60" aria-hidden /></div>
            <p className="mt-1.5 flex flex-wrap justify-between gap-x-4 font-bold tabular-nums"><span data-testid="boss-left">{L(`${num(f.hit)} relevés sur ${num(f.hp)}`, `${num(f.hit)} of ${num(f.hp)} readings`)}</span><span>{L(`Encore ${days} ${days > 1 ? 'jours' : 'jour'}`, `${days} ${days === 1 ? 'day' : 'days'} left`)}</span></p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {bossReady() ? <button className="ap-btn" onClick={() => { const t = takeBoss(); if (t) (setGot(t), sfx.legend()); }} data-testid="boss-take">{L('Prendre la récompense', 'Take the reward')}</button> : <button className="ap-btn" onClick={() => (sfx.click(), go(weak[Math.floor(Math.random() * weak.length)].route))} data-testid="boss-hit"><Telescope className="h-5 w-5" /> {L('Faire un relevé', 'Take a reading')}</button>}
              <p className="basis-full leading-snug">{L(`Chaque partie ajoute des relevés. Ceux de ${weak.slice(0, 3).map((m) => m.name).join(', ')} et des jeux du même rayon comptent double.`, `Every game adds readings. Those from ${weak.slice(0, 3).map((m) => m.name).join(', ')} and the games around them count double.`)}</p>
            </div>
          </>}
          {got && <p className="ap-pop mt-3 inline-block rounded-full bg-soleil px-5 py-1.5 text-lg font-bold text-nuit">{L(`Reçu : ${got}`, `Received: ${got}`)}</p>}
        </div>
      </div>
    </section>
  );
}

/* ---------- L'info du jour ---------- */
export function InfoPanel() {
  const [i, setI] = useState(dailyInfo);
  const [first, setFirst] = useState(true);
  const a = infoArt(i);
  return (
    <section className="ap-sheet flex flex-col p-5 sm:p-7" data-testid="info">
      <h2 className="text-2xl">{first ? L('L’info du jour', 'Fact of the day') : L('Et encore une', 'And another one')}</h2>
      <div className="ap-pop mt-3 flex flex-1 items-start gap-4" key={i.text} style={{ animationDuration: '.25s' }}>{a && <span className="w-24 shrink-0 overflow-hidden rounded-full bg-black p-1"><Astro id={a.id} art={a.art} className="w-full" /></span>}<p className="text-lg leading-relaxed text-encre-2"><b className="block text-encre">{i.title}</b>{i.text}</p></div>
      <button className="ap-btn2 mt-4 self-start" onClick={() => { sfx.star(Math.floor(Math.random() * 8)); setI(otherInfo(i)); setFirst(false); }} data-testid="info-more"><Shuffle className="h-5 w-5" /> {L('Une autre', 'Another')}</button>
    </section>
  );
}

/* ---------- Et maintenant ? ---------- */
/** Deux idées après une partie : un défi du jour pas encore fait, puis un jeu peu joué. */
export function Suite() {
  const leg = nextLeg();
  const [two] = useState(() => {
    const here = window.location.hash.replace(/^#\/?/, '').split('?')[0];
    const rest = MODES.filter((m) => m.route !== here && m.group !== 'aventure');
    const a = rest.filter((m) => m.daily && !dailyDone(m.key)).sort(() => Math.random() - 0.5)[0];
    const few = Math.min(...rest.filter((m) => m !== a).map((m) => statOf(m.key).played));
    const b = rest.filter((m) => m !== a && statOf(m.key).played === few).sort(() => Math.random() - 0.5)[0];
    return [a && DAILY.includes(a.key) ? a : null, b].filter(Boolean) as (typeof MODES)[number][];
  });
  return <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-t-2 border-papier/10 pt-4"><span className="font-semibold text-encre-2">{L('Et maintenant ?', 'What next?')}</span>{two.map((m) => <button key={m.key} className="rounded-full bg-papier/[.07] px-4 py-1.5 font-bold hover:bg-encre-3" onClick={() => { sfx.click(); window.location.hash = `/${m.route}`; }} data-testid="suite">{m.name}{m.daily && !dailyDone(m.key) ? <span className="font-normal"> {L('(défi du jour)', '(daily)')}</span> : null}</button>)}{leg && <a href={leg.url} className="basis-full font-semibold underline underline-offset-4" data-testid="quad">{L(`Quadruplé du jour, ${leg.done} sur 4 : ${leg.name}, dans ${leg.game}`, `Today’s grand slam, ${leg.done} of 4: ${leg.name}, in ${leg.game}`)}</a>}</div>;
}

/* ---------- Nouveau rang ---------- */
const BADGE = ['galilee', 'canadarm', 'vab', 'apollo17', 'capture', 'controle', 'hubble', 'einstein'];
export function RankUp() {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { let t = 0; const off = onAftermath((a) => { if (a.rank !== null) { const r = a.rank; t = window.setTimeout(() => { setN(r); sfx.legend(); }, 1400); } }); return () => (off(), window.clearTimeout(t)); }, []);
  return (
    <Modal open={n !== null} onClose={() => setN(null)} title={L('Nouveau rang', 'New rank')}>
      <AnimatePresence>{n !== null && <div className="pb-2 text-center" data-testid="rankup">
        <Cliche id={BADGE[n]} size={960} className="h-56 rounded sm:h-64" />
        <p className="mt-4 text-4xl font-bold leading-tight">{RANKS[n]}</p>
        <p className="mt-2 text-xl">{L(`En cadeau : ${n * 60} éclats et un paquet de vignettes.`, `As a gift: ${n * 60} sparks and a sticker pack.`)}</p>
        <button className="ap-btn mt-5" onClick={() => setN(null)}>{L('Merci, commandant', 'Thank you, commander')}</button>
      </div>}</AnimatePresence>
    </Modal>
  );
}
