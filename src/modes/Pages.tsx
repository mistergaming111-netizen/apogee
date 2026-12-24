import { Check, Lock, Package, Search } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Astro } from '../components/Astro';
import { Medal } from '../components/Bonus';
import { DaysPanel } from '../components/Extras';
import { Patch, Rocket } from '../components/Fusee';
import { Bar, Countdown, Eclat, Fiche, Modal, Price, SavePanel } from '../components/ui';
import { MODE, MODES } from '../data/modes';
import { ASTRES, fold, KINDS, ZONES, type Astre } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { buy, KINDS as SHELVES, owned, wear, worn, WARES, type Ware } from '../lib/look';
import { albumNews } from '../lib/album';
import { CONTEST, MEDALS, medal } from '../lib/medailles';
import { probesReady } from '../lib/sondes';
import { archiveDays, formatDate } from '../lib/random';
import { DAILY, dailyDone, eclats, FEATS, feats, levels, openSupply, payTask, rank, RANKS, seen, statOf, SUPPLY, supply, todayTasks, useStore, type ModeKey } from '../lib/storage';
import { num } from '../lib/unites';

type Go = (to: string) => void;
/** Pages sœurs, réunies par des onglets sous le titre. */
export const TABS_HUB: [string, string][] = [['controle', L('Aujourd’hui', 'Today')], ['sondes', L('Sondes', 'Probes')], ['equipage', L('Équipage', 'Crew')]];
export const TABS_BOOK: [string, string][] = [['carnet', L('Carnet', 'Notes')], ['album', L('Album de vignettes', 'Sticker album')]];
export const Wrap = ({ title, text, right, children, tabs, at, go }: { title: string; text: string; right?: ReactNode; children: ReactNode; tabs?: [string, string][]; at?: string; go?: Go }) => (
  <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4 text-papier"><div className="max-w-2xl"><h1 className="text-5xl sm:text-7xl">{title}</h1><p className="mt-2 text-xl leading-snug">{text}</p></div>{right}</header>
    {tabs && <nav className="mb-6 flex flex-wrap gap-2" aria-label={L('Pages voisines', 'Related pages')}>{tabs.map(([k, t]) => { const n = k === 'sondes' ? probesReady() : k === 'album' ? albumNews() : 0; return <button key={k} aria-current={k === at ? 'page' : undefined} onClick={() => (sfx.click(), go?.(k))} className={`flex items-center gap-2 rounded-full border-2 px-5 py-1.5 text-xl font-bold ${k === at ? 'border-papier bg-papier text-nuit' : 'border-papier/60 text-papier hover:bg-papier/20'}`} data-testid={`tab-${k}`}>{t}{n > 0 && <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-soleil px-1.5 text-base text-nuit">{n}</span>}</button>; })}</nav>}
    {children}
  </section>
);
export const Purse = () => <p className="flex items-center gap-2 rounded-full bg-soleil px-6 py-2 text-2xl font-bold tabular-nums text-nuit" data-testid="purse"><Eclat className="h-6 w-6" /> {num(eclats())}</p>;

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
          <h2 className="text-3xl">{L('Ravitaillement', 'Supply drop')}</h2>
          <p className="mt-1 leading-snug text-encre-2">{L('Un colis par jour. Il grossit chaque jour, jusqu’au septième.', 'One parcel a day. It grows every day until the seventh.')}</p>
          <ol className="mt-4 grid grid-cols-7 gap-1.5">{SUPPLY.map((n, i) => { const past = i < at || (i === at && s.open); return <li key={n} className={`flex flex-col items-center rounded-2xl py-2.5 ${past ? 'bg-canard text-papier' : i === at ? 'bg-soleil text-nuit' : 'bg-tole-2'}`}>{past ? <Check className="h-7 w-7" /> : <Package className="h-7 w-7" />}<b className="text-base tabular-nums">{n}</b></li>; })}</ol>
          <button className="ap-btn mt-5 w-full" disabled={s.open} onClick={() => { const n = openSupply(); if (n) (setGot(n), sfx.cash()); }} data-testid="supply-open">{s.open ? (got ? L(`Reçu : ${got} éclats`, `Received: ${got} sparks`) : L('Colis ouvert, à demain', 'Parcel opened, see you tomorrow')) : L(`Ouvrir le colis : ${SUPPLY[at]} éclats`, `Open the parcel: ${SUPPLY[at]} sparks`)}</button>
        </div>
        <DaysPanel />
        <div className="ap-night p-6 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-3xl">{L('Missions du jour', 'Today’s missions')}</h2><p>{L('Nouvelles missions dans', 'New missions in')} <Countdown /></p></div>
          <ul className="mt-4 grid gap-4 md:grid-cols-3">{todayTasks().map((t, i) => { const ok = t.got >= t.goal; return <li key={t.id} className="ap-sheet flex flex-col p-5" data-testid="task"><b className="text-xl leading-tight">{t.text}</b><div className="mb-4 mt-3 flex items-center gap-3"><Bar k={t.got / t.goal} className="flex-1" /><span className="font-bold tabular-nums">{t.got}/{t.goal}</span></div><button className="ap-btn mt-auto !text-lg" disabled={!ok || t.paid} onClick={() => payTask(i) && sfx.cash()}>{t.paid ? L('Encaissé', 'Collected') : <><Eclat className="h-5 w-5" />{t.pay}</>}</button></li>; })}</ul>
        </div>
        <div className="ap-sheet p-6 lg:col-span-2">
          <h2 className="text-3xl">{L('Défis du jour', 'Daily challenges')}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{DAILY.map((k) => <li key={k}><button onClick={() => (sfx.click(), go(MODE[k].route))} className={`flex items-center gap-2 rounded-full border-2 px-4 py-1.5 font-semibold ${dailyDone(k) ? 'border-canard bg-canard text-papier' : 'border-encre/30 hover:border-soleil hover:bg-tole-2'}`}>{dailyDone(k) && <Check className="h-5 w-5" />}{MODE[k].name}</button></li>)}</ul>
        </div>
      </div>
    </Wrap>
  );
}

/* ---------- Boutique ---------- */
function Sample({ w }: { w: Ware }) {
  const [a, b, c, d] = w.colors;
  const u = w.id.replace(':', '');
  // Lumière : un monde éclairé par cette couleur, et ses raies dans le spectre.
  if (w.kind === 'theme') return <svg viewBox="0 0 160 110" className="block w-full" aria-hidden><defs><radialGradient id={`${u}a`} cx=".3" cy=".22" r=".85"><stop offset="0" stopColor={b} /><stop offset=".45" stopColor={b} stopOpacity=".45" /><stop offset=".8" stopColor={b} stopOpacity=".04" /></radialGradient><radialGradient id={`${u}b`}><stop offset=".86" stopColor={b} stopOpacity=".55" /><stop offset="1" stopColor={b} stopOpacity="0" /></radialGradient></defs><path d="M0 0h160v110H0z" fill={a} /><circle cx="112" cy="84" r="66" fill={`url(#${u}b)`} /><circle cx="112" cy="84" r="58" fill="#000" /><circle cx="112" cy="84" r="58" fill={`url(#${u}a)`} /><circle cx="30" cy="26" r="2.200" fill={c} /><circle cx="52" cy="50" r="1.300" fill="#fff" /><path d="M0 98h160v12H0z" fill="#000" />{[14, 31, 38, 62, 90, 97, 124, 146].map((x, k) => <path key={x} d={`M${x} 98v12`} stroke={[b, c, b, d, c, b, b, d][k]} strokeWidth={k % 3 ? 1.200 : 2.600} />)}</svg>;
  if (w.kind === 'paint') return <svg viewBox="0 0 160 110" className="block w-full" aria-hidden><defs><linearGradient id={u} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopOpacity=".5" /><stop offset=".3" stopColor="#fff" stopOpacity=".5" /><stop offset=".48" stopOpacity="0" /><stop offset=".95" stopOpacity=".8" /></linearGradient></defs><path d="M0 0h160v110H0z" fill="#000" /><path d="M0 24h160v62H0z" fill={a} />{w.id === 'paint:damier' ? Array.from({ length: 24 }, (_, k) => <path key={k} d={`M${44 + (k % 8) * 7} ${24 + Math.floor(k / 8) * 20.660 + (k % 2 ? 10.330 : 0)}h7v10.330h-7z`} fill={b} />) : <path d="M44 24h56v62H44z" fill={b} />}<path d="M112 24h5v62h-5zM132 24h28v62h-28z" fill="#171310" /><path d="M0 24h160v62H0z" fill={`url(#${u})`} /></svg>;
  if (w.kind === 'flame') return <svg viewBox="0 0 160 110" className="block w-full" aria-hidden><defs><linearGradient id={`${u}a`}><stop offset="0" stopColor={a} /><stop offset=".45" stopColor={b} stopOpacity=".8" /><stop offset="1" stopColor={c ?? b} stopOpacity="0" /></linearGradient><linearGradient id={`${u}b`}><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor={a} stopOpacity=".8" /><stop offset="1" stopColor={a} stopOpacity="0" /></linearGradient><linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2523" /><stop offset=".3" stopColor="#aaa098" /><stop offset="1" stopColor="#171412" /></linearGradient><filter id={`${u}d`} x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="4" /></filter></defs><path d="M0 0h160v110H0z" fill="#000" /><path d="M36 38Q90 12 158 55 90 98 36 72z" fill={`url(#${u}a)`} filter={`url(#${u}d)`} /><path d="M36 44Q76 34 116 55 76 76 36 66z" fill={`url(#${u}b)`} filter={`url(#${u}d)`} /><path d="M0 44h12q12 0 28-12v46Q24 66 12 66H0z" fill={`url(#${u}c)`} /></svg>;
  return <div className="flex aspect-[160/110] items-center justify-center bg-tole-2"><Patch id={w.id.slice(6)} colors={w.colors} className="h-[86%]" /></div>;
}
export function Boutique() {
  useStore();
  const [no, setNo] = useState('');
  const mine = owned();
  const act = (w: Ware) => {
    if (mine.includes(w.id)) { wear(w.id); return sfx.click(); }
    if (buy(w.id)) { wear(w.id); return sfx.cash(); }
    setNo(w.id);
    sfx.wrong();
    window.setTimeout(() => setNo(''), 1400);
  };
  return (
    <Wrap title={L('Boutique', 'Shop')} text={L('Que du décor : rien ici ne rend les jeux plus faciles.', 'All for show: nothing here makes the games easier.')} right={<Purse />}>
      <div className="grid gap-6 lg:grid-cols-[250px_1fr]">
        <div className="ap-night hidden overflow-hidden lg:sticky lg:top-20 lg:block lg:self-start"><div className="h-[430px] py-5"><Rocket className="mx-auto h-full" fire /></div></div>
        <div className="min-w-0 space-y-10">
          {SHELVES.map((k) => (
            <section key={k.id}>
              <div className="mb-3 text-papier"><h2 className="text-4xl">{k.name}</h2><p className="text-lg">{k.text}</p></div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {WARES.filter((w) => w.kind === k.id && (!w.season || mine.includes(w.id))).map((w) => { const has = mine.includes(w.id); const on = worn(k.id).id === w.id; return <li key={w.id}><button onClick={() => act(w)} aria-pressed={on} className={`ap-poster block w-full overflow-hidden rounded border text-left ${on ? 'border-soleil bg-soleil text-nuit' : 'border-transparent bg-tole text-encre'} ${no === w.id ? 'ap-shake' : ''}`} data-testid="ware" data-id={w.id}><Sample w={w} /><span className="block px-3 pb-2.5 pt-2"><b className="block text-xl leading-tight">{w.name}</b><span className="text-base font-semibold">{no === w.id ? L(`Il manque ${num(w.price - eclats())} éclats`, `${num(w.price - eclats())} sparks short`) : on ? L('Porté', 'In use') : has ? L('Choisir', 'Use') : <Price n={w.price} />}</span></span></button></li>; })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Wrap>
  );
}

/* ---------- Carnet ---------- */
export function Carnet({ go }: { go: Go }) {
  useStore();
  const s = seen();
  const l = levels();
  const [q, setQ] = useState('');
  const [zone, setZone] = useState(-1);
  const [open, setOpen] = useState<Astre | null>(null);
  const known = (a: Astre) => !!(s[a.id] || l[a.id]);
  const list = useMemo(() => ASTRES.filter((a) => (zone < 0 || a.zone === zone) && (!q || a.both.some((n) => fold(n).includes(fold(q))) || fold(KINDS[a.kind]).includes(fold(q)))), [q, zone]);
  const n = ASTRES.filter(known).length;
  return (
    <Wrap title={L('Carnet d’observation', 'Field notes')} text={L('Un astre entre ici dès que tu le croises dans un jeu ou en voyage. Chacun a sa fiche.', 'An object lands here as soon as you meet it in a game or on your voyage. Each has its own page.')} right={<p className="text-4xl font-bold tabular-nums" data-testid="seen">{n} / {ASTRES.length}</p>} tabs={TABS_BOOK} at="carnet" go={go}>
      <div className="mb-5 space-y-3">
        <label className="relative block max-w-md"><Search className="absolute left-4 top-4 h-6 w-6 text-encre-2" /><input className="ap-input !pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Nom ou genre : étoile, lune…', 'Name or kind: star, moon…')} aria-label={L('Chercher dans le carnet', 'Search your notes')} /></label>
        <div className="flex flex-wrap gap-2">{[-1, ...ZONES.map((_, i) => i)].map((z) => <button key={z} aria-pressed={zone === z} onClick={() => (sfx.click(), setZone(z))} className={`rounded-full px-4 py-1.5 font-semibold ${zone === z ? 'bg-soleil text-nuit' : 'bg-nuit/45 text-papier hover:bg-nuit'}`}>{z < 0 ? L('Tout', 'All') : ZONES[z].name}</button>)}</div>
      </div>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 lg:grid-cols-8">
        {list.map((a) => { const k = known(a); return <li key={a.id}><button onClick={() => (sfx.click(), setOpen(a))} className={`flex h-full w-full flex-col items-center rounded p-2 pb-2.5 text-center ${k ? 'bg-nuit text-papier hover:bg-nuit-2' : 'bg-nuit/40 text-papier/85 hover:bg-nuit/60'}`} data-testid="note"><Astro id={a.id} art={a.art} dark={!k} className={`w-full max-w-[104px] ${k ? '' : 'opacity-60'}`} /><span className="mt-1 text-base font-semibold leading-tight [overflow-wrap:anywhere]">{k ? a.name : KINDS[a.kind]}</span></button></li>; })}
      </ul>
      {!list.length && <p className="ap-sheet p-5 text-xl">{L('Aucun astre ne correspond. Essaie un autre mot.', 'Nothing matches. Try another word.')}</p>}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? ZONES[open.zone].name : ''} wide>{open && (known(open) ? <><Fiche id={open.id} /><div className="mt-5 flex justify-end"><button className="ap-btn" onClick={() => go('voyage')}>{L('Aller sur la carte', 'Go to the map')}</button></div></> : <div className="text-center"><Astro id={open.id} art={open.art} dark className="mx-auto w-44 opacity-70" /><p className="mt-3 text-2xl font-bold">{L('Tu ne l’as pas encore croisé.', 'You haven’t met this one yet.')}</p><p className="mt-1 text-xl text-encre-2">{KINDS[open.kind]}, {ZONES[open.zone].name.toLowerCase()}</p><button className="ap-btn mt-5" onClick={() => go('voyage')}>{L('Partir à sa recherche', 'Go looking for it')}</button></div>)}</Modal>
    </Wrap>
  );
}

/* ---------- Succès et chiffres ---------- */
export function Succes({ go }: { go: Go }) {
  useStore();
  const r = rank();
  const got = feats();
  const played = MODES.filter((m) => statOf(m.key).played);
  return (
    <Wrap title={r.name} text={r.to ? L(`Encore ${num(r.to - r.score)} points avant de devenir « ${RANKS[r.i + 1]} ».`, `${num(r.to - r.score)} points until you become “${RANKS[r.i + 1]}”.`) : L('Tu as atteint le dernier rang.', 'You have reached the top rank.')} right={<p className="text-4xl font-bold tabular-nums">{num(r.score)} <span className="text-2xl">points</span></p>}>
      <Bar k={r.to ? (r.score - r.from) / (r.to - r.from) : 1} color="rgb(var(--soleil))" className="!h-4" />
      <h2 className="mb-3 mt-10 text-4xl text-papier">{L(`Succès : ${got.length} sur ${FEATS.length}`, `Achievements: ${got.length} of ${FEATS.length}`)}</h2>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {[...FEATS].sort((a, b) => Number(got.includes(b.id)) - Number(got.includes(a.id))).map((x) => { const ok = got.includes(x.id); const hid = x.secret && !ok; return <li key={x.id} className={`flex items-center gap-4 rounded px-4 py-3 ${ok ? 'bg-tole text-encre' : 'bg-nuit/45 text-papier'}`} data-testid="feat-row"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-soleil text-nuit' : 'bg-nuit/50'}`}>{ok ? <Check className="h-7 w-7" strokeWidth={3} /> : <Lock className="h-5 w-5" />}</span><span className="leading-tight"><b className="block text-xl">{hid ? L('Succès secret', 'Secret achievement') : x.name}</b><span>{hid ? L('À toi de le découvrir.', 'Yours to discover.') : x.text}</span></span></li>; })}
      </ul>
      <h2 className="mb-3 mt-10 text-4xl text-papier">{L('Tes parties', 'Your games')}</h2>
      {played.length ? <div className="ap-sheet overflow-x-auto p-5"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b-[3px] border-encre/30">{[L('Jeu', 'Game'), L('Parties', 'Played'), L('Gagnées', 'Won'), L('Médaille', 'Medal'), L('Meilleure série de défis', 'Best daily streak')].map((h) => <th key={h} className="pb-1.5 pr-3 font-bold">{h}</th>)}</tr></thead><tbody>{played.map((m) => { const s = statOf(m.key); return <tr key={m.key} className="border-b border-encre-3"><td className="py-1.5 pr-3"><button className="font-semibold hover:underline" onClick={() => go(m.route)}>{m.name}</button></td><td className="tabular-nums">{s.played}</td><td className="tabular-nums">{s.won}</td><td className="pr-3"><MedalCell k={m.key} won={s.won} /></td><td className="tabular-nums">{m.daily ? s.max : ''}</td></tr>; })}</tbody></table></div> : <p className="ap-sheet p-5 text-xl">{L('Rien pour l’instant. Lance un premier jeu et tes chiffres arriveront ici.', 'Nothing yet. Play a first game and your numbers will show up here.')}</p>}
      <div className="mt-10"><SavePanel /></div>
    </Wrap>
  );
}

/** La médaille obtenue, et ce qui manque pour la suivante. */
const MedalCell = ({ k, won }: { k: ModeKey; won: number }) => { const n = medal(k); const next = MEDALS[n]; const could = CONTEST.includes(k); return could ? <span className="flex items-center gap-2"><Medal k={k} className="h-8 w-6" />{next ? <span className="text-encre-2">{L(`${next.name} dans ${next.at - won}`, `${next.name} in ${next.at - won}`)}</span> : null}</span> : null; };

/* ---------- Archives ---------- */
export function Archives({ go }: { go: Go }) {
  useStore();
  const list = archiveDays();
  const [day, setDay] = useState(list[0]);
  return (
    <Wrap title={L('Archives', 'Archives')} text={L('Les défis des 30 derniers jours. Ils rapportent des éclats, mais ne comptent pas dans tes séries.', 'Challenges from the last 30 days. They earn sparks but don’t count towards your streaks.')}>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">{[...list].reverse().map((d) => { const n = DAILY.filter((k) => dailyDone(k, d)).length; return <button key={d} aria-pressed={d === day} onClick={() => (sfx.click(), setDay(d))} className={`rounded-2xl py-2.5 text-center leading-tight ${d === day ? 'bg-soleil text-nuit' : 'bg-nuit/45 text-papier hover:bg-nuit'}`} aria-label={formatDate(d)}><b className="block text-2xl tabular-nums">{Number(d.slice(8))}</b><span className="text-sm">{n ? `${n}/${DAILY.length}` : d.slice(5, 7)}</span></button>; })}</div>
      <div className="ap-sheet mt-5 p-6"><h2 className="text-3xl">{formatDate(day)}</h2><ul className="mt-4 flex flex-wrap gap-2">{DAILY.map((k) => { const ok = dailyDone(k, day); return <li key={k}><button onClick={() => (sfx.click(), go(`${MODE[k].route}?d=${day}`))} className={`flex items-center gap-2 rounded-full border-2 px-4 py-1.5 font-semibold ${ok ? 'border-canard bg-canard text-papier' : 'border-encre/30 hover:border-soleil hover:bg-tole-2'}`} data-testid="archive">{ok && <Check className="h-5 w-5" />}{MODE[k].name}</button></li>; })}</ul></div>
    </Wrap>
  );
}
