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

/** L'avancement d'un succès, dessiné autour de son sceau. */
const Anneau = ({ k, ok }: { k: number; ok: boolean }) => <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center ${ok ? 'text-soleil' : 'text-encre-2'}`}><svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90" aria-hidden><circle cx="24" cy="24" r="21" fill={ok ? 'rgb(var(--soleil) / .14)' : 'rgb(var(--papier) / .03)'} stroke="rgb(var(--papier) / .14)" strokeWidth="1.500" />{k > 0 && <circle cx="24" cy="24" r="21" fill="none" stroke={ok ? 'rgb(var(--soleil))' : 'rgb(var(--canard))'} strokeWidth="2" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.min(1, k) * 100} 100`} />}</svg>{ok ? <Check className="h-5 w-5" /> : <Lock className="h-4 w-4" strokeWidth={1.75} />}</span>;
const Ligne = ({ x, ok }: { x: Feat; ok: boolean }) => {
  const cache = x.secret && !ok; const c = ok || cache ? null : compte(x.id);
  return (
    <li className={`flex items-center gap-4 ap-carte px-4 py-3`} data-actif={ok || undefined} data-testid="feat-row" data-id={x.id} data-ok={ok}>
      <Anneau k={ok ? 1 : c ? c[0] / c[1] : 0} ok={ok} />
      <span className="min-w-0 flex-1 leading-tight"><b className="block text-lg font-semibold">{cache ? L('Succès secret', 'Secret achievement') : x.name}</b><span className="text-base text-encre-2">{cache ? L('À toi de le découvrir.', 'Yours to discover.') : x.text}</span>
        {c && <span className="ap-mesure mt-1 block text-[15px] text-canard">{num(c[0])} / {num(c[1])}</span>}</span>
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
    <Wrap title={r.name} text={r.to ? L(`Encore ${num(r.to - r.score)} points avant de devenir « ${RANKS[r.i + 1]} ».`, `${num(r.to - r.score)} points until you become “${RANKS[r.i + 1]}”.`) : L('Tu as atteint le dernier rang.', 'You have reached the top rank.')} right={<p className="ap-mesure text-4xl">{num(r.score)} <span className="text-lg text-encre-2">points</span></p>}>
      <div className="ap-sheet overflow-x-auto px-6 pb-5 pt-6"><ol className="flex min-w-[640px]" aria-label={L('Rangs', 'Ranks')}>{RANKS.map((n, i) => { const fait = i <= r.i; const k = i < r.i ? 1 : i === r.i && r.to ? (r.score - r.from) / (r.to - r.from) : 0; return <li key={n} className={i < RANKS.length - 1 ? 'flex-1' : ''} aria-current={i === r.i ? 'step' : undefined}><span className="flex items-center"><i className={`h-2.5 w-2.5 shrink-0 rounded-full border ${fait ? 'border-soleil bg-soleil shadow-[0_0_12px_rgb(var(--soleil))]' : 'border-papier/35'}`} />{i < RANKS.length - 1 && <Bar k={k} color="rgb(var(--soleil))" className="mx-1.5 !h-px flex-1" />}</span><span className={`mt-2 block pr-2 text-[15px] leading-tight ${i === r.i ? 'font-semibold text-soleil' : fait ? '' : 'text-encre-2'}`}>{n}</span></li>; })}</ol></div>
      <h2 className="mb-4 mt-12 text-2xl text-papier sm:text-3xl">{L(`Succès : ${got.length} sur ${FEATS.length}`, `Achievements: ${got.length} of ${FEATS.length}`)}</h2>
      <div className="mb-5 flex flex-wrap gap-2">
        {[{ id: 'proches', name: L('Les plus proches', 'Closest'), list: [] as Feat[] }, ...RAYONS].map((x) => <button key={x.id} aria-pressed={rayon === x.id} onClick={() => (sfx.click(), setRayon(x.id))} className="ap-onglet" data-testid={`rayon-${x.id}`}>{x.name}{x.list.length > 0 && <span className="ap-mesure text-[15px] opacity-70">{x.list.filter((f) => got.includes(f.id)).length}/{x.list.length}</span>}</button>)}
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">{vus.map((x) => <Ligne key={x.id} x={x} ok={got.includes(x.id)} />)}</ul>
      {!vus.length && <p className="ap-sheet p-5 text-lg text-encre-2">{L('Rien en cours pour l’instant. Va voir un astre en 3D ou joue une partie : les premiers paliers arrivent vite.', 'Nothing under way yet. Visit an object in 3D or play a game: the first steps come quickly.')}</p>}
      <h2 className="mb-4 mt-12 text-2xl text-papier sm:text-3xl">{L('Tes parties', 'Your games')}</h2>
      {played.length ? <div className="ap-sheet overflow-x-auto p-5"><table className="w-full min-w-[620px] text-left"><thead><tr className="border-b border-papier/20 text-[15px] text-encre-2">{[L('Jeu', 'Game'), L('Parties', 'Played'), L('Gagnées', 'Won'), L('Médaille', 'Medal'), L('Meilleure série de défis', 'Best daily streak')].map((h) => <th key={h} className="pb-1.5 pr-3 font-bold">{h}</th>)}</tr></thead><tbody>{played.map((m) => { const s = statOf(m.key); return <tr key={m.key} className="border-b border-papier/10"><td className="py-1.5 pr-3"><button className="font-semibold hover:underline" onClick={() => go(m.route)}>{m.name}</button></td><td className="tabular-nums">{s.played}</td><td className="tabular-nums">{s.won}</td><td className="pr-3"><MedalCell k={m.key} won={s.won} /></td><td className="tabular-nums">{m.daily ? s.max : ''}</td></tr>; })}</tbody></table></div> : <p className="ap-sheet p-5 text-lg text-encre-2">{L('Rien pour l’instant. Lance un premier jeu et tes chiffres arriveront ici.', 'Nothing yet. Play a first game and your numbers will show up here.')}</p>}
      <div className="mt-10"><SavePanel /></div>
    </Wrap>
  );
}
