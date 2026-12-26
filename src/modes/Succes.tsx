import { Check, Lock } from 'lucide-react';
import { useState } from 'react';
import { Medal } from '../components/Bonus';
import { Bar, Eclat, SavePanel } from '../components/ui';
import { MODES } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { CONTEST, MEDALS, medal } from '../lib/medailles';
import { FEATS, feats, rank, RANKS, statOf, useStore, type Feat, type ModeKey } from '../lib/storage';
import { compte, RAYONS } from '../lib/succes';
import { num } from '../lib/unites';
import { Wrap } from './Pages';

const Ligne = ({ x, ok }: { x: Feat; ok: boolean }) => {
  const cache = x.secret && !ok; const c = ok || cache ? null : compte(x.id);
  return (
    <li className={`flex items-center gap-4 rounded px-4 py-3 ${ok ? 'bg-tole text-encre' : 'bg-nuit/45 text-papier'}`} data-testid="feat-row" data-id={x.id} data-ok={ok}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-soleil text-nuit' : 'bg-nuit/50'}`}>{ok ? <Check className="h-7 w-7" strokeWidth={3} /> : <Lock className="h-5 w-5" />}</span>
      <span className="min-w-0 flex-1 leading-tight"><b className="block text-xl">{cache ? L('Succès secret', 'Secret achievement') : x.name}</b><span>{cache ? L('À toi de le découvrir.', 'Yours to discover.') : x.text}</span>
        {c && <span className="mt-2 flex items-center gap-3"><Bar k={c[0] / c[1]} className="!h-2 flex-1" /><span className="text-base font-semibold tabular-nums">{num(c[0])} / {num(c[1])}</span></span>}</span>
      {!ok && <span className="flex shrink-0 items-center gap-1 self-start text-base font-semibold tabular-nums text-papier/80"><Eclat className="h-4 w-4" />{x.pay ?? 40}</span>}
    </li>
  );
};
/** La médaille obtenue, et ce qui manque pour la suivante. */
const MedalCell = ({ k, won }: { k: ModeKey; won: number }) => { const n = medal(k); const next = MEDALS[n]; const could = CONTEST.includes(k); return could ? <span className="flex items-center gap-2"><Medal k={k} className="h-8 w-6" />{next ? <span className="text-encre-2">{L(`${next.name} dans ${next.at - won}`, `${next.name} in ${next.at - won}`)}</span> : null}</span> : null; };

/** Succès par rayon, avec l'avancement de chacun, puis les chiffres. */
export function Succes({ go }: { go: (to: string) => void }) {
  useStore();
  const [r, got] = [rank(), feats()]; const [rayon, setRayon] = useState('proches');
  const played = MODES.filter((m) => statOf(m.key).played);
  // Ceux que l'on touche du doigt : l'avancement le plus grand d'abord.
  const proches = FEATS.filter((x) => !got.includes(x.id) && !x.secret).map((x) => ({ x, c: compte(x.id) })).filter((e) => e.c && e.c[0] > 0).sort((a, b) => b.c![0] / b.c![1] - a.c![0] / a.c![1]).slice(0, 12).map((e) => e.x);
  const vus = rayon === 'proches' ? proches : [...(RAYONS.find((x) => x.id === rayon)?.list ?? [])].sort((a, b) => Number(got.includes(a.id)) - Number(got.includes(b.id)));
  return (
    <Wrap title={r.name} text={r.to ? L(`Encore ${num(r.to - r.score)} points avant de devenir « ${RANKS[r.i + 1]} ».`, `${num(r.to - r.score)} points until you become “${RANKS[r.i + 1]}”.`) : L('Tu as atteint le dernier rang.', 'You have reached the top rank.')} right={<p className="text-4xl font-bold tabular-nums">{num(r.score)} <span className="text-2xl">points</span></p>}>
      <Bar k={r.to ? (r.score - r.from) / (r.to - r.from) : 1} color="rgb(var(--soleil))" className="!h-4" />
      <h2 className="mb-3 mt-10 text-4xl text-papier">{L(`Succès : ${got.length} sur ${FEATS.length}`, `Achievements: ${got.length} of ${FEATS.length}`)}</h2>
      <div className="mb-5 flex flex-wrap gap-2">
        {[{ id: 'proches', name: L('Les plus proches', 'Closest'), list: [] as Feat[] }, ...RAYONS].map((x) => <button key={x.id} aria-pressed={rayon === x.id} onClick={() => (sfx.click(), setRayon(x.id))} className={`rounded-full px-4 py-1.5 font-semibold ${rayon === x.id ? 'bg-soleil text-nuit' : 'bg-nuit/45 text-papier hover:bg-nuit'}`} data-testid={`rayon-${x.id}`}>{x.name}{x.list.length > 0 && <span className="ml-2 tabular-nums opacity-80">{x.list.filter((f) => got.includes(f.id)).length}/{x.list.length}</span>}</button>)}
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{vus.map((x) => <Ligne key={x.id} x={x} ok={got.includes(x.id)} />)}</ul>
      {!vus.length && <p className="ap-sheet p-5 text-xl">{L('Rien en cours pour l’instant. Va voir un astre en 3D ou joue une partie : les premiers paliers arrivent vite.', 'Nothing under way yet. Visit an object in 3D or play a game: the first steps come quickly.')}</p>}
      <h2 className="mb-3 mt-10 text-4xl text-papier">{L('Tes parties', 'Your games')}</h2>
      {played.length ? <div className="ap-sheet overflow-x-auto p-5"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b-[3px] border-encre/30">{[L('Jeu', 'Game'), L('Parties', 'Played'), L('Gagnées', 'Won'), L('Médaille', 'Medal'), L('Meilleure série de défis', 'Best daily streak')].map((h) => <th key={h} className="pb-1.5 pr-3 font-bold">{h}</th>)}</tr></thead><tbody>{played.map((m) => { const s = statOf(m.key); return <tr key={m.key} className="border-b border-encre-3"><td className="py-1.5 pr-3"><button className="font-semibold hover:underline" onClick={() => go(m.route)}>{m.name}</button></td><td className="tabular-nums">{s.played}</td><td className="tabular-nums">{s.won}</td><td className="pr-3"><MedalCell k={m.key} won={s.won} /></td><td className="tabular-nums">{m.daily ? s.max : ''}</td></tr>; })}</tbody></table></div> : <p className="ap-sheet p-5 text-xl">{L('Rien pour l’instant. Lance un premier jeu et tes chiffres arriveront ici.', 'Nothing yet. Play a first game and your numbers will show up here.')}</p>}
      <div className="mt-10"><SavePanel /></div>
    </Wrap>
  );
}
