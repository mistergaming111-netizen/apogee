import { Check, Lock, Package, Wrench } from 'lucide-react';
import { useState } from 'react';
import { Maquette } from '../components/Maquette';
import { Voute } from '../components/Voute';
import type { Region } from '../lib/voute';
import type { Modele } from '../univers/engins';
import { Astro } from '../components/Astro';
import { Portrait } from '../components/Portrait';
import { Bar, Eclat, Modal } from '../components/ui';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { clock } from '../lib/boost';
import { aboard, CREW, hire, hired, seats, toggle, type CrewId } from '../lib/equipage';
import { pieceText } from '../lib/fusee';
import { L } from '../lib/i18n';
import { back, flights, RAMP_NEED, ramps, recover, sendProbe, TRIP, TRIPS, type Loot } from '../lib/sondes';
import { eclats, useStore } from '../lib/storage';
import { Purse, TABS_HUB, Wrap } from './Pages';

type Go = (to: string) => void;
const lasts = (min: number) => (min < 60 ? L(`${min} minutes`, `${min} minutes`) : L(`${min / 60} ${min / 60 > 1 ? 'heures' : 'heure'}`, `${min / 60} ${min / 60 === 1 ? 'hour' : 'hours'}`));

/* ---------- Sondes ---------- */
export function Sondes({ go }: { go: Go }) {
  useStore(1000);
  const [pick, setPick] = useState<number | null>(null);
  const [loot, setLoot] = useState<Loot | null>(null);
  const list = flights();
  const open = ramps();
  return (
    <Wrap title={L('Sondes', 'Probes')} text={L('Elles travaillent même quand le site est fermé, et reviennent avec une photo.', 'They keep working while the site is closed, and come home with a photo.')} right={<Purse />} tabs={TABS_HUB} at="sondes" go={go}>
      <div className="grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => {
          const f = list[i];
          const t = f && TRIP[f.trip];
          const ready = back(f);
          return (
            <div key={i} className="ap-night relative flex min-h-[390px] flex-col items-center overflow-hidden p-5 text-center" data-testid="ramp">
              <svg viewBox="0 0 300 330" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden><Voute vers={CIELS[i]} w={300} h={330} net={3} champ={46} force={i >= open ? 0.35 : 0.9} /></svg><span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/90 to-transparent" />
              {i >= open ? <div className="relative m-auto"><Lock className="mx-auto h-16 w-16 opacity-60" /><p className="mt-3 text-2xl font-bold">{L('Rampe fermée', 'Ramp closed')}</p><p className="mt-1 text-lg">{L(`Elle ouvre à ${RAMP_NEED[i]} de puissance.`, `It opens at ${RAMP_NEED[i]} power.`)}</p><button className="ap-ghost mt-4" onClick={() => go('fusee')}>{L('Aller au centre spatial', 'Go to the space centre')}</button></div> : !f || !t ? <div className="relative m-auto"><Maquette m={QUAI[i]} pose={{ yaw: 32, pitch: 20, w: 720, h: 480 }} className="mx-auto h-44 w-full" /><p className="mt-3 text-2xl font-bold">{L('Prête à partir', 'Ready to go')}</p><button className="ap-btn mt-4" onClick={() => (sfx.click(), setPick(i))} data-testid="send">{L('Choisir une mission', 'Choose a mission')}</button></div> : (
                <>
                  <div className="relative mt-3 h-44 w-44"><Astro id={t.astre} art={ASTRE[t.astre].art} className="h-full w-full" /><span className={`absolute inset-0 ${ready ? '' : 'ap-turn'}`}><Maquette m={ENGIN_DE[f.trip] ?? 'sonde'} pose={{ yaw: 32, pitch: 20, w: 300, h: 300 }} className="absolute -right-5 -top-3 h-20 w-20" /></span></div>
                  <p className="relative mt-auto pt-4 text-2xl font-bold leading-tight">{t.name}</p>
                  {ready ? <button className="ap-btn mt-3 w-full" onClick={() => { const x = recover(i); if (x) (setLoot(x), sfx.discover()); }} data-testid="recover">{L('Récupérer la sonde', 'Recover the probe')}</button> : <><Bar k={(Date.now() - f.from) / (f.to - f.from)} color="rgb(var(--soleil))" className="mt-3 w-full" /><p className="mt-2 text-xl font-bold tabular-nums" data-testid="eta">{L('Retour dans', 'Back in')} {clock(f.to - Date.now())}</p></>}
                </>
              )}
            </div>
          );
        })}
      </div>
      <Modal open={pick !== null} onClose={() => setPick(null)} title={L('Quelle mission ?', 'Which mission?')}>
        <ul className="space-y-2.5">{TRIPS.map((t) => <li key={t.id}><button className="flex w-full items-center gap-4 rounded bg-tole-2 p-3 text-left hover:bg-encre-3" onClick={() => { sendProbe(pick!, t.id); setPick(null); sfx.launch(); }} data-testid="trip"><Astro id={t.astre} art={ASTRE[t.astre].art} className="h-16 w-16 shrink-0" /><span className="flex-1 leading-snug"><b className="block text-xl leading-tight">{t.name}</b>{t.text}</span><span className="shrink-0 text-right font-bold leading-tight">{lasts(t.min)}<span className="mt-1 flex items-center justify-end gap-1"><Eclat className="h-4 w-4" />{t.eclats[0]}–{t.eclats[1]}</span></span></button></li>)}</ul>
      </Modal>
      <Modal open={!!loot} onClose={() => setLoot(null)} title={L('La sonde est rentrée', 'The probe is home')}>
        {loot && <div className="text-center" data-testid="loot">
          <div className="ap-pop mx-auto w-64 -rotate-3 bg-nuit p-3 pb-4"><div className="bg-nuit p-5"><Astro id={loot.photo.id} art={loot.photo.art} className="w-full" /></div><p className="mt-2 text-2xl font-extrabold">{loot.photo.name}</p></div>
          <p className="mt-5 text-xl leading-snug">{loot.photo.facts[0]}</p>
          {loot.fresh && <p className="mt-2 font-bold text-canard">{L('Nouvelle page dans ton carnet.', 'A new page in your notes.')}</p>}
          <ul className="mt-4 flex flex-wrap justify-center gap-2 text-lg font-bold"><li className="flex items-center gap-1.5 rounded-full bg-soleil px-4 py-1 text-nuit"><Eclat className="h-5 w-5" />{loot.eclats}</li>{loot.parts.length > 0 && <li className="flex items-center gap-1.5 rounded-full bg-tole-2 px-4 py-1"><Wrench className="h-5 w-5" />{pieceText(loot.parts)}</li>}{loot.pack && <li className="flex items-center gap-1.5 rounded-full bg-tole-2 px-4 py-1"><Package className="h-5 w-5" />{L('un paquet de vignettes', 'a sticker pack')}</li>}</ul>
          <button className="ap-btn mt-6" onClick={() => setLoot(null)}>{L('Préparer un autre départ', 'Get ready for another launch')}</button>
        </div>}
      </Modal>
    </Wrap>
  );
}
/** À chaque destination la vraie sonde qui y est allée, en 3D. */
const ENGIN_DE: Record<string, Modele> = { lune: 'lro', mars: 'mro', saturne: 'voyager', loin: 'horizons' };
const CIELS: Region[] = ['cygne', 'carene', 'sagittaire'];
const QUAI: Modele[] = ['mro', 'juice', 'horizons'];

/* ---------- Équipage ---------- */
export function Equipage({ go }: { go: Go }) {
  useStore();
  const [no, setNo] = useState('');
  const mine = hired();
  const on = aboard();
  const act = (id: CrewId) => {
    if (mine.includes(id)) { toggle(id); return sfx.click(); }
    if (hire(id)) return sfx.discover();
    setNo(id);
    sfx.wrong();
    window.setTimeout(() => setNo(''), 1400);
  };
  return (
    <Wrap title={L('Équipage', 'Crew')} text={L('Dix pionniers qui sont vraiment allés dans l’espace. À bord, chacun a son petit pouvoir.', 'Ten pioneers who really went to space. On board, each has a small power.')} right={<Purse />} tabs={TABS_HUB} at="equipage" go={go}>
      <div className="ap-night mb-6 flex flex-wrap items-center gap-5 p-5">
        <div className="flex gap-3">{[0, 1, 2].map((i) => <span key={i} className="h-24 w-24 sm:h-28 sm:w-28" data-testid="seat">{on[i] ? <Portrait id={on[i]} className="ap-pop h-full w-full" /> : <span className="flex h-full w-full items-center justify-center rounded-full border border-dashed border-papier/35">{i >= seats() ? <Lock className="h-8 w-8 opacity-60" /> : null}</span>}</span>)}</div>
        <p className="min-w-[220px] flex-1 text-xl leading-snug">{L(`${on.length} à bord, ${seats()} ${seats() > 1 ? 'sièges' : 'siège'}.`, `${on.length} on board, ${seats()} ${seats() === 1 ? 'seat' : 'seats'}.`)} {seats() < 3 && L(`Le siège suivant s’ouvre à ${seats() === 1 ? 12 : 26} de puissance.`, `The next seat opens at ${seats() === 1 ? 12 : 26} power.`)}</p>
      </div>
      <ul className="grid gap-4 md:grid-cols-2">{CREW.map((c) => { const have = mine.includes(c.id); const here = on.includes(c.id); return (
        <li key={c.id} className="ap-sheet flex gap-4 p-4 sm:gap-5 sm:p-5" data-testid="crew">
          <Portrait id={c.id} dark={!have} className="h-24 w-24 shrink-0 sm:h-32 sm:w-32" />
          <div className="flex min-w-0 flex-1 flex-col items-start">
            <h2 className="text-2xl">{c.name}</h2>
            <p className="mt-1 font-bold leading-tight text-canard">{c.job[0].toUpperCase() + c.job.slice(1)}</p>
            <p className="mt-2 text-base leading-snug text-encre-2">{c.tale}</p>
            <button className={`${have ? 'ap-btn2' : 'ap-btn'} mt-3 !px-4 !py-1.5 !text-lg ${here ? '!bg-encre !text-nuit' : ''} ${no === c.id ? 'ap-shake' : ''}`} onClick={() => act(c.id)} data-testid="hire">{here ? <><Check className="h-5 w-5" /> {L('À bord', 'On board')}</> : have ? L('Faire monter à bord', 'Bring on board') : no === c.id ? L(`Il manque ${c.price - eclats()} éclats`, `${c.price - eclats()} sparks short`) : <>{L('Recruter', 'Recruit')} <Eclat className="h-5 w-5" />{c.price}</>}</button>
          </div>
        </li>
      ); })}</ul>
    </Wrap>
  );
}
