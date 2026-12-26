import { Camera, Pause, Play } from 'lucide-react';
import { useRef, useState } from 'react';
import { Choix } from '../components/Reglette';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { impact, MEGATONNE } from '../lib/impact';
import { debut, eclat, fin, loin, LUNE_KM, meilleur, PASSAGES, pres, RT, taille, type Passage } from '../lib/passages';
import { recordDay, unlock, write } from '../lib/storage';
import { num } from '../lib/unites';
import { Frole } from '../univers/frole';
import { Photo } from '../univers/Photo';
import { useScene } from '../univers/scene3';

const joli = (x: number) => { const p = 10 ** (Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const jour = (t: number) => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }); const heure = (t: number) => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const NOTES: Record<string, string> = {
  '99942': L('Il passera sous les satellites de télévision. Aucun astéroïde de cette taille n’a jamais été annoncé aussi près. Il ne touchera pas la Terre, mais son orbite en sortira changée.', 'It will pass below the TV satellites. No asteroid this large has ever been predicted this close. It will not hit Earth, but its orbit will come out changed.'),
  '137108': L('Autour d’un kilomètre de large, à la distance de la Lune. Cet été-là, une éclipse totale de Soleil a lieu cinq jours plus tôt.', 'Around a kilometre wide, at the distance of the Moon. That summer, a total solar eclipse happens five days earlier.'),
  '153814': L('Presque un kilomètre de large, et plus près que la Lune : le plus gros de cette liste à passer sous cette distance.', 'Almost a kilometre wide, and closer than the Moon: the largest on this list to come within that distance.'),
  '35396': L('En 1998, une première estimation l’annonçait très près de la Terre pour 2028. Un jour de mesures en plus a suffi à l’écarter.', 'In 1998 an early estimate had it coming very close to Earth in 2028. One more day of measurements was enough to rule that out.'),
  '292220': L('Le plus lent de la liste : la Terre le rattrape presque.', 'The slowest on the list: Earth is almost catching it up.'),
  '308635': L('Il est déjà venu en novembre 2011, et les radars l’ont photographié à ce moment-là.', 'It came by in November 2011, and radar took pictures of it then.'),
};
const VITESSES = [['60', L('1 min/s', '1 min/s')], ['600', L('10 min/s', '10 min/s')], ['3600', L('1 h/s', '1 h/s')]] as const;
export function Passages({ meta }: { meta: Mode }) {
  const prochain = PASSAGES.find((p) => p.t > Date.now()) ?? PASSAGES[0]; const [p, setP] = useState<Passage>(PASSAGES.find((x) => x.id === '99942') ?? prochain); const [bord, setBord] = useState(false); const [photo, setPhoto] = useState(false); const [joue, setJoue] = useState(true); const [vit, setVit] = useState<'60' | '600' | '3600'>('3600'); const [k, setK] = useState(0);
  const box = useRef<HTMLDivElement>(null); const temps = useRef(debut(p) + (fin(p) - debut(p)) * 0.3); const n = useRef(0); const vus = useRef(new Set<string>());
  const { hote, moteur, fail } = useScene((c) => { const g = new Frole(c); g.ouvre(p); return g; }, (g, dt) => {
    if (joue) { temps.current += dt * Number(vit) * 1000; if (temps.current > fin(p)) temps.current = debut(p); if (Math.abs(temps.current - p.t) < 20 * 60_000 && !vus.current.has(p.id)) { vus.current.add(p.id); if (vus.current.size === 1) recordDay('froles'); if (p.id === '99942') unlock('apophis'); if (vus.current.size === 5) unlock('froles'); } } g.t = temps.current;
    const b = box.current; if (b) for (const [id, v, dy] of [['terre', g.terre.position, 0], ['lune', g.lune.position, -16], ['roc', g.pos, -18], ['geo', g.geo, 14]] as const) { const e = b.querySelector<HTMLElement>(`[data-m=${id}]`)!; const q = g.ecran(v); const cache = !q || (bord && (id === 'roc' || id === 'geo')) || (id === 'geo' && g.loin > 90) || (id === 'terre' && !bord && g.loin < 30); e.style.visibility = cache ? 'hidden' : 'visible'; if (q && !cache) e.style.transform = `translate(-50%,-50%) translate(${Math.max(e.offsetWidth / 2 + 6, Math.min(g.cv.clientWidth - e.offsetWidth / 2 - 6, q[0]))}px,${q[1] + (id === 'terre' ? -Math.max(18, g.cv.clientHeight / 2 / Math.tan((g.cam.fov * Math.PI) / 360) / g.cam.position.length() + 14) : dy)}px)`; }
    if (++n.current % 8 === 0) setK(temps.current);
  }, () => photo);
  const ouvre = (x: Passage) => { sfx.click(); setP(x); temps.current = debut(x) + (fin(x) - debut(x)) * 0.3; const g = moteur.current; if (g) { g.ouvre(x); g.t = temps.current; g.avance(0); if (bord) g.monte(true); } };
  const vue = (b: boolean) => { sfx.click(); setBord(b); moteur.current?.monte(b); };
  const t = k || temps.current; const d = loin(p, t); const m = eclat(p, t); const best = meilleur(p); const [a, z] = taille(p); const moy = Math.sqrt(a * z); const e = impact({ taille: moy, vitesse: p.v * 1000, densite: 3000, angle: 45, eau: 0 }); const ans = (p.t - Date.now()) / 864e5;
  const oeil = (x: number) => (x < 6 ? L('visible à l’œil nu sous un ciel noir', 'visible to the naked eye under a dark sky') : x < 10 ? L('visible aux jumelles', 'visible with binoculars') : L('visible seulement au télescope', 'visible only with a telescope'));
  const large = a === z ? `${num(a)} m` : L(`entre ${num(joli(a))} et ${num(joli(z))} m`, `between ${num(joli(a))} and ${num(joli(z))} m`);
  return (
    <div className="flex min-h-[calc(100dvh-65px)] flex-col bg-black text-papier lg:h-[calc(100dvh-65px)] lg:flex-row" data-testid="passages" data-p={p.id}>
      <div className="relative h-[60dvh] min-h-[340px] shrink-0 select-none overflow-hidden lg:h-full lg:min-w-0 lg:flex-1" {...(photo ? { 'data-photo': '' } : {})}>
        <div data-garde className="h-full w-full"><div ref={hote} className="h-full w-full" /></div>
        {fail && <p className="absolute inset-0 grid place-items-center p-6 text-center text-xl">{L('Ce navigateur ne sait pas afficher la 3D. Essaie avec Chrome, Edge ou Firefox à jour.', 'This browser cannot display 3D. Try an up-to-date Chrome, Edge or Firefox.')}</p>}
        <div ref={box} className={`pointer-events-none absolute inset-0 text-[15px] font-semibold [text-shadow:0_0_3px_#000,0_0_7px_#000] ${photo ? 'hidden' : ''}`}>{[['terre', L('Terre', 'Earth'), ''], ['lune', L('Lune', 'Moon'), ''], ['roc', p.nom, 'text-soleil'], ['geo', L('Satellites de télévision', 'TV satellites'), 'text-[#7ad0ff]']].map(([id, x, c]) => <span key={id} data-m={id} className={`invisible absolute left-0 top-0 whitespace-nowrap ${c}`}>{id === 'roc' && <i className="absolute left-1/2 top-[calc(50%+18px)] h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-soleil" />}{x}</span>)}</div>
        <div className="pointer-events-none absolute left-0 top-0 p-4 sm:px-6"><h1 className="text-2xl leading-none [text-shadow:0_1px_8px_#000] sm:text-4xl">{p.nom}</h1><p className="mt-2 text-base [text-shadow:0_1px_5px_#000] sm:text-lg">{jour(t)}, <span className="tabular-nums">{heure(t)}</span></p><p className="mt-1 text-xl font-semibold tabular-nums text-soleil [text-shadow:0_1px_5px_#000] sm:text-2xl" data-testid="pa-loin">{L(`à ${num(Math.round((d - RT) / 100) * 100)} km du sol`, `${num(Math.round((d - RT) / 100) * 100)} km above the ground`)}</p></div>
        <button className="ap-ghost absolute right-3 top-3 !px-3 !py-2 !text-base sm:right-5 sm:top-4" onClick={() => (sfx.click(), setPhoto(true))} data-testid="pa-photo"><Camera className="h-5 w-5" /> Photo</button>
        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-3 bg-gradient-to-t from-black/85 to-transparent p-4 pt-10 sm:px-6">
          <button className="ap-ghost !p-2.5" onClick={() => (sfx.click(), setJoue(!joue))} aria-label={joue ? L('Mettre en pause', 'Pause') : L('Lancer', 'Play')} data-testid="pa-joue">{joue ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</button>
          <input type="range" min={0} max={1} step={0.0005} value={(t - debut(p)) / (fin(p) - debut(p))} onChange={(v) => { setJoue(false); temps.current = debut(p) + (fin(p) - debut(p)) * Number(v.target.value); setK(temps.current); }} className="ap-range min-w-[140px] flex-1" style={{ '--v': `${((t - debut(p)) / (fin(p) - debut(p))) * 100}%` } as React.CSSProperties} aria-label={L('Avancer dans le temps', 'Move through time')} data-testid="pa-temps" />
          <div className="w-full sm:w-[290px]"><Choix nom={L('Vitesse du temps', 'Speed of time')} list={VITESSES} v={vit} on={(v) => (sfx.click(), setVit(v), setJoue(true))} id="pa-v" /></div>
        </div>
        {photo && <Photo nom="passage" cible={() => moteur.current?.cv ?? null} rendre={(w) => moteur.current?.photo(w) ?? null} onClose={() => setPhoto(false)} />}
      </div>
      <aside className="flex flex-col gap-4 bg-nuit-2 p-4 sm:p-6 [&>*]:shrink-0 lg:w-[400px] lg:overflow-y-auto">
        <h2 className="text-xl">{meta.name}</h2>
        <Choix nom={L('Point de vue', 'Point of view')} list={[['haut', L('Vue d’ensemble', 'Overview')], ['bord', L('Depuis l’astéroïde', 'From the asteroid')]] as const} v={bord ? 'bord' : 'haut'} on={(v) => vue(v === 'bord')} id="pa-vue" />
        <div className="space-y-2 text-base leading-snug" data-testid="pa-fiche">
          <p>{ans > 0 ? L(`Il passe au plus près le ${jour(p.t)} à ${heure(p.t)}, heure de ton appareil, dans ${ans > 700 ? `${num(ans / 365.25)} ans` : `${num(ans)} jours`}.`, `Closest on ${jour(p.t)} at ${heure(p.t)}, your device’s time, in ${ans > 700 ? `${num(ans / 365.25)} years` : `${num(ans)} days`}.`) : L(`Il est passé au plus près le ${jour(p.t)} à ${heure(p.t)}, heure de ton appareil.`, `It was closest on ${jour(p.t)} at ${heure(p.t)}, your device’s time.`)}</p>
          <ul className="space-y-1.5">{[[L('Distance au plus près', 'Closest distance'), `${num(Math.round((pres(p) - RT) / 100) * 100)} km`], [L('Par rapport à la Lune', 'Compared with the Moon'), L(`${num(pres(p) / LUNE_KM, pres(p) < LUNE_KM * 2 ? 2 : 1)} fois sa distance`, `${num(pres(p) / LUNE_KM, pres(p) < LUNE_KM * 2 ? 2 : 1)} times as far`)], [L('Taille', 'Size'), large], [L('Vitesse', 'Speed'), `${num(p.v, 1)} km/s`]].map(([x, y]) => <li key={x} className="flex justify-between gap-3"><span className="text-papier/80">{x}</span><b className="text-right tabular-nums">{y}</b></li>)}</ul>
          <p>{L(`Au mieux, il sera ${oeil(best)}. En ce moment du film : ${oeil(m)}.`, `At best it will be ${oeil(best)}. At this point in the film: ${oeil(m)}.`)}</p>{NOTES[p.id] && <p>{NOTES[p.id]}</p>}{a !== z && <p className="text-sm text-papier/65">{L('Sa taille n’est pas mesurée : elle est déduite de son éclat, selon que la roche est claire ou sombre.', 'Its size has not been measured: it is worked out from its brightness, for pale or dark rock.')}</p>}
        </div>
        <div className="border-t border-papier/20 pt-4 text-base leading-snug"><p>{L(`Aucun de ces passages ne touche la Terre. Un objet pareil qui tomberait vraiment libérerait autour de ${num(joli(e.energie / MEGATONNE))} mégatonnes.`, `None of these passes hits Earth. An object like this that really fell would release around ${num(joli(e.energie / MEGATONNE))} megatons.`)}</p><a className="ap-ghost mt-3 !px-3 !py-2 !text-base" href="#/impact" onClick={() => { sfx.click(); write('impact', { taille: Math.round(moy), vitesse: Math.max(11, Math.round(p.v * 2) / 2), angle: 45, m: 'roche' }); }} data-testid="pa-impact">{L('Simuler sa chute', 'Simulate its fall')}</a></div>
        <div className="border-t border-papier/20 pt-4"><p className="text-base text-papier/80">{L('Les passages à venir', 'Upcoming passes')}</p><ul className="mt-2 space-y-1">{PASSAGES.map((x) => <li key={x.id}><button className={`flex w-full items-baseline justify-between gap-3 rounded px-2.5 py-2 text-left text-base ${x.id === p.id ? 'bg-soleil/15 text-soleil' : 'hover:bg-papier/10'}`} aria-pressed={x.id === p.id} onClick={() => ouvre(x)} data-testid={`pa-${x.id}`}><span><b>{x.nom}</b><span className="block text-sm opacity-80">{jour(x.t)}</span></span><span className="whitespace-nowrap tabular-nums">{num(Math.round(pres(x) / 1000) * 1000)} km</span></button></li>)}</ul></div>
        <p className="text-sm leading-snug text-papier/65">{L('Trajectoires et distances : JPL Horizons et CNEOS, NASA, relevées en décembre 2026. La liste ne garde que des passages dont l’heure est sûre à moins d’une heure près. L’astéroïde est à sa vraie place, mais son relief est imaginé.', 'Paths and distances: JPL Horizons and CNEOS, NASA, retrieved in December 2026. The list keeps only passes whose time is known to within an hour. The asteroid is in its true place, but its surface detail is imagined.')}</p>
      </aside>
    </div>
  );
}
