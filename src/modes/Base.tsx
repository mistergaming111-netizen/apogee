import { AnimatePresence, motion } from 'framer-motion';
import { Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Site } from '../components/Site';
import { Bar, clock, Eclat, Modal } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { BUILDS, build, catchCrate, collect, crateGap, crew, full, has, hours, made, price, rate, stock, TOP, type Build } from '../lib/base';
import { pieceText } from '../lib/fusee';
import { L } from '../lib/i18n';
import { announce, eclats, read, useStore, write } from '../lib/storage';
import { num } from '../lib/unites';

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
      <div className="relative h-[max(340px,min(64vh,42vw))] overflow-hidden" data-testid="mars">
        <Site b={b} />
        <h1 className="absolute inset-x-0 top-5 mx-auto max-w-6xl px-4 text-5xl [text-shadow:0_2px_14px_rgb(20_8_3/.9)] sm:text-6xl">{meta.name}</h1>
        <AnimatePresence>{crate && <motion.button key={crate.k} onClick={grab} initial={{ scale: 3.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 1.5, opacity: 0 }} transition={{ duration: 3.2, ease: 'easeOut' }} className="absolute top-[38%]" style={{ left: `${crate.x}%` }} aria-label={L('Attraper la caisse', 'Catch the crate')} data-testid="crate"><svg viewBox="-44 -44 100 100" className="h-24 w-24"><circle cx="13" cy="11" r="34" fill="#1a0904" opacity=".45" />{Array.from({ length: 16 }, (_, i) => { const t = (i * Math.PI) / 8; const p = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; return <path key={i} d={`M${p(6, t)}L${p(36, t)}A36 36 0 0 1 ${p(36, t + Math.PI / 8)}L${p(6, t + Math.PI / 8)}z`} fill={i % 2 ? '#f1ebe0' : '#d9632f'} />; })}<circle r="36" fill="url(#chute)" /><circle r="5" fill="#20100a" /><defs><radialGradient id="chute" cx=".32" cy=".3" r=".85"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopOpacity="0" /><stop offset="1" stopOpacity=".6" /></radialGradient></defs></svg></motion.button>}</AnimatePresence>
      </div>
      <div className="mx-auto max-w-6xl px-4">
        <div className="ap-sheet relative -mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
          <div className="min-w-[230px] flex-1">
            <p className="text-xl"><b className="text-4xl font-bold tabular-nums" data-testid="stock">{num(s)}</b> {L(`éclats en réserve sur ${num(cap)}`, `of ${num(cap)} sparks in store`)}</p>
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
