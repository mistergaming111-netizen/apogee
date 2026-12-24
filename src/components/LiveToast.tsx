import { AnimatePresence, motion } from 'framer-motion';
import { Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MODE } from '../data/modes';
import { sfx } from '../lib/audio';
import { foe } from '../lib/boss';
import { pieceText, upgrades } from '../lib/fusee';
import { L } from '../lib/i18n';
import { onAftermath, type Aftermath } from '../lib/live';
import { harvest, season, seasonReady } from '../lib/saison';
import { Token } from './Extras';

/** Après une partie : la pièce gagnée, la série de victoires et la récolte de saison. */
export function LiveToast({ go }: { go: (to: string) => void }) {
  const [a, setA] = useState<(Aftermath & { gift: boolean }) | null>(null);
  useEffect(() => {
    let t = 0;
    const off = onAftermath((x) => {
      const gift = seasonReady() > 0;
      if (!x.pieces.length && x.combo < 2 && !gift && !x.pack && !x.hit) return;
      window.clearTimeout(t);
      t = window.setTimeout(() => { setA({ ...x, gift }); t = window.setTimeout(() => setA(null), 5000); }, 900);
    });
    return () => (off(), window.clearTimeout(t));
  }, []);
  // Dès que le joueur reprend la main ailleurs, la bulle s'efface : elle ne doit jamais cacher une réponse.
  useEffect(() => {
    if (!a) return;
    const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('[data-testid=live-toast]')) setA(null); };
    const gone = () => setA(null);
    const t = window.setTimeout(() => { window.addEventListener('pointerdown', off); window.addEventListener('keydown', gone); }, 300);
    window.addEventListener('hashchange', gone);
    return () => { window.clearTimeout(t); window.removeEventListener('pointerdown', off); window.removeEventListener('keydown', gone); window.removeEventListener('hashchange', gone); };
  }, [a]);
  const s = season();
  return (
    <AnimatePresence>
      {a && (
        <motion.div key="t" initial={{ x: 440 }} animate={{ x: 0 }} exit={{ x: 440 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className="fixed right-3 top-20 z-[70] w-[min(350px,calc(100vw-24px))]" aria-live="polite" data-testid="live-toast">
          <button className="flex w-full items-center gap-4 rounded-[6px_30px_6px_6px] border-4 border-nuit bg-papier p-3.5 text-left text-encre" onClick={() => (sfx.click(), setA(null), go(a.pack ? 'album' : a.gift || !a.pieces.length ? '' : 'fusee'))}>
            {a.pieces.length > 0 && <Wrench className="h-9 w-9 shrink-0 text-canard" />}
            <span className="flex-1 leading-snug">
              <b className="block text-lg leading-tight">{a.pieces.length ? L(`Pièce gagnée : ${pieceText(a.pieces)}`, `Part won: ${pieceText(a.pieces)}`) : a.pack ? L('Un paquet de vignettes gagné', 'You won a sticker pack') : a.combo > 1 ? L(`${a.combo} victoires d’affilée`, `${a.combo} wins in a row`) : MODE[a.mode].name}</b>
              <span className="text-base text-encre-2">{a.bonus > 0 && !a.pieces.length ? L(`+${a.bonus} éclats de bonus. `, `+${a.bonus} bonus sparks. `) : a.bonus > 0 ? L(`${a.combo} victoires d’affilée, +${a.bonus} éclats. `, `${a.combo} wins in a row, +${a.bonus} sparks. `) : ''}{a.hit > 0 && L(`${a.weak ? 'Point faible touché : ' : ''}${foe().name} perd ${a.hit} points de vie. `, `${a.weak ? 'Weak spot hit: ' : ''}${foe().name} loses ${a.hit} health. `)}{a.pack && a.pieces.length > 0 && L('Un paquet de vignettes aussi. ', 'A sticker pack too. ')}{a.gift ? L('Un cadeau de saison t’attend.', 'A seasonal gift is waiting.') : a.pieces.length && upgrades() ? L('Tu peux améliorer ta fusée.', 'You can upgrade your rocket.') : ''}</span>
            </span>
            {s && <span className="flex shrink-0 flex-col items-center"><Token id={s.id} className="h-9 w-9" /><b>+{harvest(a.won, a.daily)}</b></span>}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
