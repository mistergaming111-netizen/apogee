import { AnimatePresence, motion } from 'framer-motion';
import { Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, clock, Eclat, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { BUILDS, build, catchCrate, collect, crateGap, crew, full, has, hours, made, price, rate, stock, TOP, type Build } from '../lib/base';
import { pieceText } from '../lib/fusee';
import { L } from '../lib/i18n';
import { announce, eclats, read, useStore, write } from '../lib/storage';
import { num } from '../lib/unites';

/** Le paysage martien. Chaque bâtiment grandit avec son niveau. */
function Mars({ b }: { b: Record<string, number> }) {
  const n = (k: Build) => b[k] ?? 0;
  const show = (k: Build, x: number, y: number, art: React.ReactNode) => (n(k) ? <motion.g key={k} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14 }} style={{ transformOrigin: `${x}px ${y}px` }}><g transform={`translate(${x} ${y})`}>{art}</g></motion.g> : <g key={k} transform={`translate(${x} ${y})`} opacity=".55"><path d="M-24 0h48" stroke="#5e1f10" strokeWidth="4" strokeDasharray="6 6" strokeLinecap="round" /></g>);
  const r = 34 + n('dome') * 9;
  const people = Math.min(9, crew());
  return (
    <svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMax slice" className="block h-full w-full" aria-hidden>
      <path d="M0 0h1000v420H0z" fill="#f2b06a" /><circle cx="770" cy="110" r="150" fill="#f6c481" /><circle cx="770" cy="110" r="92" fill="#fbdca4" /><circle cx="770" cy="110" r="38" fill="#fffbe9" />
      <circle cx="210" cy="70" r="14" fill="#fff1d0" /><circle cx="300" cy="112" r="8" fill="#fff1d0" />
      <path d="M0 250 130 150l90 56 110-104 40 30 60-20 130 130 120-76 140 90 180-96v160H0z" fill="#d9773f" /><path d="m330 102 40 30 60-20 44 44-60-8-40 22-60-20z" fill="#e89a5e" />
      <path d="M0 292q160-44 330-14t330-18 340 6v154H0z" fill="#c1512a" /><path d="M0 340q220-36 460-10t540-16v106H0z" fill="#9c3a1c" />
      {[[70, 380, 34], [540, 396, 26], [930, 372, 30]].map(([x, y, s]) => <ellipse key={x} cx={x} cy={y} rx={s} ry={s * 0.26} fill="#7d2b14" />)}
      {show('antenne', 108, 306, <><path d={`M-4 0v-${56 + n('antenne') * 14}h8v${56 + n('antenne') * 14}zM-20 0 0-40 20 0z`} fill="#fff1d0" /><g transform={`translate(0 ${-60 - n('antenne') * 14}) rotate(-34)`}><path d={`M-${20 + n('antenne') * 4} 0a${20 + n('antenne') * 4} ${15 + n('antenne') * 3} 0 0 0 ${40 + n('antenne') * 8} 0z`} fill="#fff1d0" /><path d="M0 0v-20" stroke="#2b1237" strokeWidth="4" /><circle cy="-22" r="5" fill="#d8432f" className="ap-beat" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} /></g></>)}
      {show('mine', 238, 330, <><path d="M-44 0 0-84 44 0h-12L0-60-32 0z" fill="#2b1237" /><path d="M-26-20h52v7h-52zM-14-46h28v6h-28z" fill="#2b1237" /><path d={`M-6-60h12v${48 + n('mine') * 2}H-6z`} fill="#f5b731" />{Array.from({ length: n('mine') }, (_, i) => <path key={i} d={`M${54 + i * 19} 0l-9-14 9-14 9 14z`} fill="#bfeaf2" />)}</>)}
      {show('dome', 430, 342, <><path d={`M${-r} 0a${r} ${r} 0 0 1 ${r * 2} 0z`} fill="#bfe8e4" /><path d={`M${-r} 0a${r} ${r} 0 0 1 ${r * 2} 0M0-${r}V0M${-r * 0.55}-${r * 0.83}Q${-r * 0.3}-${r * 0.4}${-r * 0.36} 0M${r * 0.55}-${r * 0.83}Q${r * 0.3}-${r * 0.4} ${r * 0.36} 0M${-r * 0.93}-${r * 0.38}Q0-${r * 0.6} ${r * 0.93}-${r * 0.38}`} stroke="#fff6e2" strokeWidth="4" fill="none" /><path d={`M-14 0v-20q14-16 28 0V0z`} fill="#0f6e73" />{Array.from({ length: n('dome') }, (_, i) => <rect key={i} x={-r * 0.72 + i * r * 0.32} y={-r * 0.3} width="9" height="9" fill="#f5b731" />)}</>)}
      {show('serre', 600, 336, <><path d={`M-${44 + n('serre') * 5} 0v-22q${44 + n('serre') * 5}-44 ${88 + n('serre') * 10} 0V0z`} fill="#d9f2dc" /><path d={`M-${44 + n('serre') * 5} 0v-22q${44 + n('serre') * 5}-44 ${88 + n('serre') * 10} 0V0`} stroke="#fff6e2" strokeWidth="4" fill="none" />{Array.from({ length: 2 + n('serre') }, (_, i) => <g key={i} transform={`translate(${-36 + i * 15} 0)`}><path d="M0 0v-15" stroke="#2d6a4f" strokeWidth="3" /><path d="M0-9q-10-2-9-11 9 1 9 11zM0-12q10-2 9-11-9 1-9 11z" fill="#3f8f52" />{i % 2 === 0 && <circle cx="4" cy="-7" r="3.500" fill="#d8432f" />}</g>)}</>)}
      {show('labo', 330, 372, <><path d="M-34 0v-30q34-16 68 0V0z" fill="#fff1d0" /><path d="M-34-14h68v6h-68z" fill="#d9466f" /><path d="M-8 0v-20H8V0z" fill="#2b1237" />{Array.from({ length: n('labo') }, (_, i) => <circle key={i} cx={-26 + i * 13} cy="-25" r="3.500" fill="#0f6e73" />)}</>)}
      {show('atelier', 716, 372, <><path d="M-46 0v-36l18-14v14l18-14v14l18-14v14l18-14V0z" fill="#33205c" /><path d="M-34 0v-20h20V0zM0 0v-20h20V0z" fill="#f5b731" />{n('atelier') > 2 && <path d="M30-46h12v-30H30z" fill="#33205c" />}</>)}
      {show('solaire', 840, 330, <>{Array.from({ length: 1 + n('solaire') }, (_, i) => <g key={i} transform={`translate(${-62 + (i % 3) * 54} ${i > 2 ? 34 : 0})`}><path d="m0 0 12-28h36L36 0z" fill="#1f5fa8" /><path d="M6-14h36M14-28 2 0M26-28 14 0M38-28 26 0" stroke="#8fd6e0" strokeWidth="2" /></g>)}</>)}
      {show('piste', 528, 378, <><path d="M-52 0q52-14 104 0-52 12-104 0z" fill="#2b1237" /><path d="M-28-1q28-8 56 0" stroke="#f5b731" strokeWidth="3" fill="none" /><path d="M-7-6v-34q7-16 14 0v34z" fill="#fff1d0" /><path d="M-7-24h14v7H-7zM-14-4l7-14v14zM14-4 7-18v14z" fill="#d8432f" /></>)}
      {Array.from({ length: people }, (_, i) => <motion.g key={i} initial={false} animate={{ x: [0, 46 + (i % 3) * 22, 0] }} transition={{ duration: 16 + i * 3, repeat: Infinity, ease: 'linear', delay: -i * 4 }}><g transform={`translate(${190 + ((i * 137) % 600)} ${392 - (i % 3) * 9})`}><circle cy="-15" r="5.500" fill="#fff6e2" /><path d="M-2.500-17h6v4h-6z" fill="#2b1237" /><path d="M-5-10H5l1 10H2l-2-4-2 4h-4z" fill={['#fff6e2', '#f5b731', '#8fd6e0'][i % 3]} /></g></motion.g>)}
    </svg>
  );
}
export function Base({ meta }: { meta: Mode }) {
  useStore(1000);
  const b = has();
  const [crate, setCrate] = useState<{ x: number; k: number } | null>(null);
  const [news, setNews] = useState<Build | null>(null);
  const some = Object.keys(b).length > 0;
  useEffect(() => { if (read('base:at', 0) === 0) write('base:at', Date.now()); }, []);
  // Une caisse arrive au bout de quelques secondes, puis à intervalle régulier.
  useEffect(() => {
    if (!some || crate) return;
    const wait = Math.max(4000, crateGap() - (Date.now() - read('crate:at', 0)));
    const t = window.setTimeout(() => setCrate({ x: 12 + Math.random() * 70, k: Date.now() }), wait);
    return () => window.clearTimeout(t);
  }, [some, crate]);
  const grab = () => { const n = catchCrate(); write('crate:at', Date.now()); setCrate(null); sfx.cash(); announce(L('Caisse attrapée', 'Crate caught'), L(`+${n} éclats`, `+${n} sparks`)); };
  const take = () => { const g = collect(); sfx.cash(); announce(L('Récolte rentrée', 'Harvest in'), L(`+${num(g.eclats)} éclats${g.pieces.length ? `, ${pieceText(g.pieces)}` : ''}`, `+${num(g.eclats)} sparks${g.pieces.length ? `, ${pieceText(g.pieces)}` : ''}`)); };
  const s = stock();
  const cap = rate() * hours();
  const m = made();
  return (
    <section className="pb-20">
      <div className="relative h-[46vh] min-h-[320px] overflow-hidden" data-testid="mars">
        <Mars b={b} />
        <h1 className="absolute inset-x-0 top-5 mx-auto max-w-6xl px-4 text-5xl text-nuit sm:text-7xl">{meta.name}</h1>
        
        <AnimatePresence>{crate && <motion.button key={crate.k} onClick={grab} initial={{ y: -140 }} animate={{ y: 0 }} exit={{ scale: 1.5, opacity: 0 }} transition={{ duration: 3.2, ease: 'easeOut' }} className="absolute top-[38%] -translate-x-0" style={{ left: `${crate.x}%` }} aria-label={L('Attraper la caisse', 'Catch the crate')} data-testid="crate"><svg viewBox="0 0 80 110" className="h-28 w-20"><path d="M4 40a36 36 0 0 1 72 0z" fill="#d8432f" /><path d="M28 40Q28 12 40 4q12 8 12 36z" fill="#fff6e2" /><path d="M4 40l24 34M76 40 52 74M28 40l4 34M52 40l-4 34" stroke="#2b1237" strokeWidth="2" /><path d="M20 74h40v32H20z" fill="#f5b731" /><path d="M20 86h40M40 74v32" stroke="#2b1237" strokeWidth="4" /></svg></motion.button>}</AnimatePresence>
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="ap-sheet relative -mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
          <div className="min-w-[230px] flex-1">
            <p className="text-xl"><b className="text-4xl font-black tabular-nums" data-testid="stock">{num(s)}</b> {L(`éclats en réserve sur ${num(cap)}`, `of ${num(cap)} sparks in store`)}</p>
            <Bar k={cap ? s / cap : 0} className="mt-1" color={full() && cap ? 'rgb(var(--rose))' : undefined} />
            <p className="mt-2 text-encre-2">{some ? <>{crew() > 0 && L(`${crew()} habitants, `, `${crew()} residents, `)}{L(`${rate()} éclats par heure, ${hours()} h de stockage.`, `${rate()} sparks an hour, ${hours()} h of storage.`)} {full() && cap ? <b>{L('La réserve est pleine.', 'The store is full.')}</b> : null}{m > 0 && ` ${L(`${m} ${m > 1 ? 'pièces prêtes' : 'pièce prête'} à l’atelier.`, `${m} ${m > 1 ? 'parts' : 'part'} ready in the workshop.`)}`}</> : L('Commence par un champ solaire ou un dôme.', 'Start with a solar field or a dome.')}</p>
          </div>
          <button className="ap-btn" disabled={!s && !m} onClick={take} data-testid="collect">{L('Tout récolter', 'Collect all')}</button>
        </div>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BUILDS.map((x) => {
            const n = b[x.id] ?? 0;
            const p = price(x.id);
            return (
              <li key={x.id} className="ap-sheet flex flex-col p-5" data-testid={`build-${x.id}`}>
                <h2 className="text-2xl">{x.name}</h2>
                <p className="text-lg leading-snug text-encre-2 first-letter:uppercase">{x.job}</p>
                <span className="mb-4 mt-2 flex gap-1" aria-label={`${n}/${TOP}`}>{Array.from({ length: TOP }, (_, k) => <span key={k} className={`h-3 flex-1 rounded-full ${k < n ? 'bg-canard' : 'bg-encre-3/70'}`} />)}</span>
                <button className="ap-btn mt-auto !py-2 !text-lg" disabled={n >= TOP || eclats() < p} onClick={() => { if (build(x.id)) (sfx.build(), setNews(x.id)); }} data-testid="build">{n >= TOP ? L('Au maximum', 'Maxed out') : <>{n ? L('Agrandir', 'Expand') : L('Construire', 'Build')} <span className="flex items-center gap-1"><Eclat className="h-4 w-4" />{num(p)}</span></>}</button>
              </li>
            );
          })}
        </ul>
        {some && <p className="mt-5 flex items-center justify-center gap-2 text-lg text-papier"><Package className="h-6 w-6" /> {crate ? L('Une caisse vient de tomber du ciel !', 'A crate has just dropped from the sky!') : L(`Une caisse tombe toutes les ${clock(crateGap())} environ.`, `A crate drops roughly every ${clock(crateGap())}.`)}</p>}
      </div>
      <Modal open={!!news} onClose={() => setNews(null)} title={news ? BUILDS.find((x) => x.id === news)!.name : ''}><p className="text-2xl leading-snug">{news && BUILDS.find((x) => x.id === news)!.fact}</p><button className="ap-btn mt-5" onClick={() => setNews(null)} data-testid="ok">{L('Retour au chantier', 'Back to work')}</button></Modal>
    </section>
  );
}
