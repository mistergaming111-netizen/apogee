import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gift, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Bar, Eclat, Fiche, Modal } from '../components/ui';
import { Vignette } from '../components/Vignette';
import { album, buyPack, craft, dust, freePack, haveN, openPack, PACK_PRICE, packs, pageDone, pageReady, pagesTaken, RARES, rarity, takeFree, takePage, type Drawn } from '../lib/album';
import { ASTRES, ZONES, zoneOf, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { eclats, read, useStore } from '../lib/storage';
import { num } from '../lib/unites';
import { Purse, TABS_BOOK, Wrap } from './Pages';

const Pack = ({ className = '' }: { className?: string }) => (
  <svg viewBox="6 4 176 272" className={className} aria-hidden>
    <path d="M10 22 24 8l14 14L52 8l14 14L80 8l14 14 14-14 14 14 14-14 14 14 14-14 14 14v236l-14 14-14-14-14 14-14-14-14 14-14-14-14 14-14-14-14 14-14-14-14 14-14-14z" fill="rgb(var(--canard))" />
    <g transform="translate(-6 -10)"><circle cx="100" cy="150" r="72" fill="rgb(var(--soleil))" /><circle cx="100" cy="150" r="50" fill="rgb(var(--rose))" /><path d="M100 70q8 72 80 80-72 8-80 80-8-72-80-80 72-8 80-80z" fill="#fff6e2" /><circle cx="100" cy="150" r="14" fill="rgb(var(--nuit))" /></g>
    <path d="M10 40h168v8H10zM10 232h168v8H10z" fill="#fff6e2" opacity=".8" />
  </svg>
);
export function Album({ go }: { go: (to: string) => void }) {
  useStore();
  const [z, setZ] = useState(0);
  const [cards, setCards] = useState<Drawn[] | null>(null);
  const [look, setLook] = useState<Astre | null>(null);
  const [said, setSaid] = useState('');
  const mine = album();
  const n = haveN();
  const p = packs();
  const free = freePack();
  const wait = 8 - read('pity', 0);
  const open = () => { if (free) takeFree(); const c = openPack(); if (c) (sfx.stage(), setCards(c)); };
  return (
    <Wrap title={L('Album', 'Album')} text={L('Une vignette par astre, et une version dorée pour chacune. Un paquet offert par jour, un autre toutes les six victoires.', 'One sticker per object, and a gold version of each. One free pack a day, another every six wins.')} right={<Purse />} tabs={TABS_BOOK} at="album" go={go}>
      <div className="ap-night mb-6 grid items-center gap-6 p-5 sm:grid-cols-[150px_1fr] sm:p-6">
        <button className="mx-auto w-32 transition-transform hover:-rotate-3 hover:scale-105 disabled:opacity-40 sm:w-full" onClick={open} disabled={!p && !free} aria-label={L('Ouvrir un paquet', 'Open a pack')}><Pack className={`w-full ${p || free ? 'ap-wobble' : ''}`} /></button>
        <div>
          <p className="text-3xl font-extrabold" data-testid="album-n">{n} / {ASTRES.length}</p><Bar k={n / ASTRES.length} color="rgb(var(--soleil))" className="mt-1.5" />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button className="ap-btn" onClick={open} disabled={!p && !free} data-testid="pack-open">{free ? L('Ouvrir le paquet du jour', 'Open today’s pack') : p ? L(`Ouvrir un paquet (${p} en réserve)`, `Open a pack (${p} left)`) : L('Plus de paquet', 'No packs left')}</button>
            <button className="ap-ghost" disabled={eclats() < PACK_PRICE} onClick={() => buyPack() && sfx.cash()} data-testid="pack-buy">{L('Acheter un paquet', 'Buy a pack')} <Eclat className="h-5 w-5 text-soleil" />{PACK_PRICE}</button>
            <span className="flex items-center gap-1.5 text-lg font-bold"><Sparkles className="h-5 w-5 text-soleil" />{L(`${num(dust())} de poussière`, `${num(dust())} dust`)}</span>
          </div>
          <p className="mt-3 leading-snug opacity-90">{L(`Quatre vignettes, dont une rare au moins. Chances par vignette : ${RARES.map((r) => `${num(r.odds * 100, 1)} % ${r.many}`).join(', ')}. Épique ou mieux garantie d’ici ${wait} ${wait > 1 ? 'paquets' : 'paquet'}.`, `Four stickers, at least one rare. Odds per sticker: ${RARES.map((r) => `${num(r.odds * 100, 1)}% ${r.many}`).join(', ')}. Epic or better guaranteed within ${wait} ${wait === 1 ? 'pack' : 'packs'}.`)}</p>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">{ZONES.map((q, i) => <button key={q.name} aria-pressed={z === i} onClick={() => (sfx.click(), setSaid(''), setZ(i))} className={`flex items-center gap-2 rounded-full px-4 py-1.5 font-semibold ${z === i ? 'bg-soleil text-nuit' : 'bg-nuit/45 text-papier hover:bg-nuit'}`}>{q.name}<span className="tabular-nums opacity-80">{pageDone(i)}/{zoneOf(i).length}</span>{pageReady(i) && <Gift className="h-5 w-5" />}</button>)}</div>
      {(pageReady(z) || said || pagesTaken().includes(z)) && <div className="ap-sheet mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-xl">{pageReady(z) ? <><b>{L('Page complète !', 'Page complete!')}</b><button className="ap-btn" onClick={() => { const t = takePage(z); if (t) (setSaid(t), sfx.legend()); }}>{L('Prendre le cadeau', 'Take the gift')}</button></> : <b className="flex items-center gap-2"><Check className="h-6 w-6 text-canard" />{said ? L(`Reçu : ${said}`, `Received: ${said}`) : L('Page complète', 'Page complete')}</b>}</div>}
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 sm:gap-3.5 lg:grid-cols-7">{zoneOf(z).map((a) => { const o = mine[a.id]; return <li key={a.id}><button className="block w-full transition-transform hover:-translate-y-1" onClick={() => (sfx.click(), setLook(a))} data-testid="sticker"><Vignette a={a} gold={o?.gold} missing={!o} /></button></li>; })}</ul>
      <Modal open={!!look} onClose={() => setLook(null)} title={look ? (mine[look.id] ? L(`Vignette ${RARES[rarity(look.id)].name.toLowerCase()}`, `${RARES[rarity(look.id)].name} sticker`) : L('Vignette manquante', 'Missing sticker')) : ''} wide={!!look && !!mine[look.id]}>
        {look && (mine[look.id] ? <Fiche id={look.id} /> : <div className="text-center"><div className="mx-auto w-44 rounded-[8px_20px_8px_8px] bg-nuit"><Vignette a={look} missing /></div><p className="mt-4 text-xl leading-snug">{L(`Tu peux la fabriquer avec ${RARES[rarity(look.id)].craft} de poussière. Chaque double en donne.`, `You can craft it with ${RARES[rarity(look.id)].craft} dust. Every duplicate gives you some.`)}</p><button className="ap-btn mt-4" disabled={dust() < RARES[rarity(look.id)].craft} onClick={() => craft(look.id) && sfx.discover()} data-testid="craft"><Sparkles className="h-5 w-5" /> {L('Fabriquer', 'Craft')} ({num(dust())}/{RARES[rarity(look.id)].craft})</button></div>)}
      </Modal>
      <Modal open={!!cards} onClose={() => setCards(null)} title={L('Nouveau paquet', 'New pack')} wide>{cards && <Reveal key={cards.map((c) => c.a.id).join()} cards={cards} more={packs()} onMore={() => setCards(openPack())} onDone={() => setCards(null)} />}</Modal>
    </Wrap>
  );
}
/** Le paquet se déchire, puis les vignettes se retournent une à une. */
function Reveal({ cards, more, onMore, onDone }: { cards: Drawn[]; more: number; onMore: () => void; onDone: () => void }) {
  const [torn, setTorn] = useState(false);
  const [up, setUp] = useState<number[]>([]);
  const flip = (i: number) => {
    if (up.includes(i)) return;
    setUp([...up, i]);
    const c = cards[i];
    (c.rare === 3 ? sfx.legend : c.gold || c.rare === 2 ? sfx.discover : () => sfx.star(c.rare * 3 + i))();
  };
  if (!torn) return (
    <button className="mx-auto block w-full py-4 text-center" onClick={() => { sfx.boom(); setTorn(true); }} data-testid="tear">
      <motion.span className="mx-auto block w-44" initial={{ y: 260, rotate: -14 }} animate={{ y: 0, rotate: [0, -3, 3, -2, 2, 0] }} transition={{ y: { type: 'spring', stiffness: 200, damping: 15 }, rotate: { delay: 0.5, duration: 0.9, repeat: Infinity, repeatDelay: 0.5 } }}><Pack className="w-full" /></motion.span>
      <span className="mt-5 block text-2xl font-bold">{L('Touche pour déchirer', 'Tap to tear it open')}</span>
    </button>
  );
  const all = up.length === cards.length;
  return (
    <div data-testid="reveal">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {cards.map((c, i) => { const on = up.includes(i); return (
          <div key={c.a.id + i} className="text-center">
            <motion.button className="relative block w-full" style={{ perspective: 900 }} initial={{ y: 60, scale: 0.4, rotate: (i - 1.5) * 14 }} animate={{ y: 0, scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 16, delay: i * 0.07 }} onClick={() => flip(i)} aria-label={on ? c.a.name : L('Retourner', 'Flip')} data-testid="flip">
              {on && c.rare >= 2 && <span className="ap-burst absolute inset-[-14%] rounded-full" style={{ background: RARES[c.rare].color }} />}
              <motion.span className="relative block" initial={false} animate={{ rotateY: on ? 0 : 180 }} transition={{ duration: 0.45 }} style={{ transformStyle: 'preserve-3d' }}>
                <span className="block" style={{ backfaceVisibility: 'hidden' }}><Vignette a={c.a} gold={c.gold} className="!border-nuit" /></span>
                <span className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[8px_20px_8px_8px] border-[3px] border-nuit bg-canard" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}><svg viewBox="0 0 100 140" className="h-full w-full" aria-hidden><circle cx="50" cy="70" r="38" fill="rgb(var(--soleil))" /><path d="M50 26q4 40 44 44-40 4-44 44-4-40-44-44 40-4 44-44z" fill="#fff6e2" /></svg></span>
              </motion.span>
            </motion.button>
            <AnimatePresence>{on && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mt-2 font-bold leading-tight">{c.gold ? L('Dorée ! ', 'Gold! ') : ''}{c.fresh ? L('Nouvelle', 'New') : c.dust ? L(`Double : +${c.dust} de poussière`, `Duplicate: +${c.dust} dust`) : L('Version dorée obtenue', 'Gold version found')}</motion.p>}</AnimatePresence>
          </div>
        ); })}
      </div>
      <div className="mt-6 flex min-h-[56px] flex-wrap justify-center gap-3">{all ? <><button className="ap-btn" onClick={() => (sfx.click(), onDone())} data-testid="reveal-done">{L('Coller dans l’album', 'Stick them in')}</button>{more > 0 && <button className="ap-btn2" onClick={onMore}>{L(`Encore un (${more})`, `One more (${more})`)}</button>}</> : <button className="ap-btn2" onClick={() => { cards.forEach((_, i) => { if (!up.includes(i)) window.setTimeout(() => sfx.star(i * 2), i * 110); }); if (cards.some((c) => c.rare === 3)) sfx.legend(); setUp(cards.map((_, i) => i)); }} data-testid="flip-all">{L('Tout retourner', 'Flip them all')}</button>}</div>
    </div>
  );
}
