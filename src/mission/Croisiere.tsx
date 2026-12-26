import { useEffect, useRef, useState } from 'react';
import { srcOf } from '../components/Astro';
import { ASTRE } from '../lib/astres';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { DISC } from '../lib/photos';
import { type Mission } from '../lib/missions';
import { away, AU_KM, len, moonPhase, state, sub, type Trip } from '../lib/orbites';
import { num } from '../lib/unites';
import { useLoop } from '../lib/useLoop';
import { carte, fit, free, pic } from './carte';
import { ciel } from './ciel';
import { day } from './Fenetre';

const signal = (km: number) => { const s = km / 299_792; return s < 90 ? L(`${num(s, 1)} secondes`, `${num(s, 1)} seconds`) : s < 5400 ? L(`${num(s / 60)} minutes`, `${num(s / 60)} minutes`) : L(`${num(s / 3600, 1)} heures`, `${num(s / 3600, 1)} hours`); };
/** Le voyage lui-même, en accéléré : les vraies planètes avancent pendant que la sonde tombe vers son but. */
export function Croisiere({ x, trip, start, onDone }: { x: Mission; trip: Trip | null; start: number; onDone: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const t = useRef(0);
  const [over, setOver] = useState(false);
  const days = trip?.t ?? (x.sort === 'lune' ? 3.1 : x.sort === 'l2' ? 30 : 365.25 * (x.id === 'pluton' ? 9.48 : 49));
  const last = trip ? away(x.to!, trip.d + trip.t) : x.km;
  const DUR = trip ? 9 : 7;
  useEffect(() => sfx.warp(), []);
  useLoop(!over, (dt) => {
    t.current = Math.min(1, t.current + dt / DUR);
    const k = t.current;
    if (k >= 1) setOver(true);
    if (!cv.current) return;
    const { g, W, H } = fit(cv.current);
    if (trip) return carte(g, { W, H, day: trip.d + trip.t * k, to: x.to!, trip, k });
    g.fillStyle = '#030509'; g.fillRect(0, 0, W, H);
    ciel(g, W, H, x.sort === 'fuite' ? 'orion' : 'taureau', 0.85);
    const ball = (id: string, cx: number, cy: number, R: number) => { const im = pic(`${id}hd`, srcOf(id, 1920)); const D = DISC[id]; if (!im || !D) return; const z = R / (D[2] * im.naturalWidth); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(im, cx - D[0] * im.naturalWidth * z, cy - D[1] * im.naturalHeight * z, im.naturalWidth * z, im.naturalHeight * z); g.restore(); };
    const out = 1 - (1 - k) ** 2.2;
    if (x.sort === 'fuite') {
      // Le Soleil devient une étoile parmi les autres.
      const z = 1 / (1 + out * 60); const s = g.createRadialGradient(W * 0.3, H * 0.5, 0, W * 0.3, H * 0.5, 10 + 190 * z); s.addColorStop(0, '#fff'); s.addColorStop(0.15, '#ffe2a6'); s.addColorStop(1, 'rgb(255 180 80 / 0)'); g.fillStyle = s; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgb(255 255 255 / .25)'; [1, 5.2, 9.5, 19.2, 30].forEach((r) => { g.beginPath(); g.arc(W * 0.3, H * 0.5, r * 34 * z * 1.6, 0, 7); g.stroke(); });
      g.fillStyle = '#ffb454'; g.beginPath(); g.arc(W * (0.36 + out * 0.34), H * (0.5 - out * 0.16), 4, 0, 7); g.fill(); return;
    }
    // Terre et Lune : vraies tailles relatives, distance réduite pour tenir à l'écran.
    const [ex, mx, y0] = [W * 0.13, W * 0.86, H * 0.55];
    const R = Math.min(W, H) * 0.115;
    ball('terre', ex, y0, R);
    if (x.sort === 'lune') ball('lune', mx, H * 0.4, R * 0.273);
    const P = (u: number): [number, number] => [ex + (mx - ex) * u, y0 - Math.sin(u * Math.PI) * H * 0.2 - (y0 - H * 0.4) * u];
    g.strokeStyle = 'rgb(255 255 255 / .35)'; g.setLineDash([3, 7]); g.beginPath(); for (let i = 5; i <= 97; i++) g.lineTo(...P(i / 100)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = '#ffb454'; g.lineWidth = 2.4; g.beginPath(); for (let i = 5; i <= 5 + out * 92; i++) g.lineTo(...P(i / 100)); g.stroke(); g.lineWidth = 1;
    const [px, py] = P(0.05 + out * 0.92); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 4, 0, 7); g.fill();
    if (x.sort === 'l2') { g.strokeStyle = 'rgb(95 208 197 / .7)'; g.beginPath(); g.ellipse(mx, H * 0.4, 16, 34, 0, 0, 7); g.stroke(); }
  });
  const k = t.current;
  const d = start + days * k;
  const home = trip ? len(sub(free(trip, trip.t * k), state('terre', trip.d + trip.t * k).r)) * AU_KM : last * (1 - (1 - k) ** 2.2);
  return (
    <div className="overflow-hidden rounded bg-nuit text-papier" data-testid="croisiere">
      <canvas ref={cv} className="block h-[56vh] min-h-[360px] w-full" />
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
        <p><span className="block text-base text-encre-2">{L('Date', 'Date')}</span><b className="text-xl">{day(d)}</b></p>
        <p><span className="block text-base text-encre-2">{L('Distance de la Terre', 'Distance from Earth')}</span><b className="text-xl">{home > 1e6 ? L(`${num(home / 1e6, home < 1e8 ? 1 : 0)} millions de km`, `${num(home / 1e6, home < 1e8 ? 1 : 0)} million km`) : `${num(Math.round(home / 1000) * 1000)} km`}</b></p>
        <p><span className="block text-base text-encre-2">{L('Un message met', 'A message takes')}</span><b className="text-xl">{signal(home)}</b></p>
        <button className="ap-btn" onClick={() => (sfx.click(), over ? onDone() : ((t.current = 0.999)))} data-testid="arrive">{over ? (x.to ? L(`Approcher de ${ASTRE[x.to].name}`, `Approach ${ASTRE[x.to].name}`) : L('Continuer', 'Continue')) : L('Accélérer', 'Skip ahead')}</button>
      </div>
    </div>
  );
}
/** Heure du Soleil sur le site : on ne se pose sur la Lune que le matin, quand les ombres montrent le relief. */
const SITE: Record<string, [number, number]> = { apollo: [0.195, 0.24], change: [0.78, 0.98], chandra3: [0.17, 0.27], artemis: [0, 1] };
export function Lunaison({ x, from, value, onChange }: { x: Mission; from: number; value: number; onChange: (d: number) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const p = moonPhase(value + 3.1);
  const [a, b] = SITE[x.id] ?? [0, 1];
  const ok = p >= a && p <= b;
  useLoop(true, () => {
    if (!cv.current) return;
    const { g, W, H } = fit(cv.current);
    g.fillStyle = '#04060a'; g.fillRect(0, 0, W, H);
    const im = pic('lune500', srcOf('lune', 500));
    const D = DISC.lune;
    const R = Math.min(W, H) * 0.42;
    const [cx, cy] = [W / 2, H / 2];
    if (im) { const z = R / (D[2] * im.naturalWidth); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(im, cx - D[0] * im.naturalWidth * z, cy - D[1] * im.naturalHeight * z, im.naturalWidth * z, im.naturalHeight * z); g.restore(); }
    // Côté nuit : un demi-disque et l'ellipse du terminateur.
    const wax = p < 0.5;
    const c = Math.cos(p * 2 * Math.PI);
    g.fillStyle = 'rgb(3 5 9 / .9)'; g.beginPath(); g.arc(cx, cy, R * 1.01, Math.PI / 2, (3 * Math.PI) / 2, !wax);
    g.ellipse(cx, cy, Math.abs(c) * R * 1.01, R * 1.01, 0, -Math.PI / 2, Math.PI / 2, wax ? c < 0 : c >= 0 ? false : true); g.fill();
    if (x.id === 'apollo') { g.strokeStyle = ok ? '#5fd0c5' : '#ff6b61'; g.lineWidth = 2; g.beginPath(); g.arc(cx + R * 0.399, cy - R * 0.012, 7, 0, 7); g.stroke(); }
  });
  return (
    <div className="grid gap-5 sm:grid-cols-[1fr_1.1fr] sm:items-center" data-testid="lunaison" data-ok={ok} data-p={p}>
      <canvas ref={cv} className="block aspect-square w-full rounded bg-nuit sm:max-h-[380px]" />
      <div>
        <h3 className="text-2xl">{L('Choisis le jour du départ', 'Pick the launch day')}</h3>
        <p className="mt-1 text-lg leading-snug text-encre-2">{x.id === 'artemis' ? L('Aucun atterrissage prévu : la Lune se rejoint tous les jours, à trois jours de vol.', 'No landing planned: the Moon can be reached any day, three days’ flight away.') : x.id === 'apollo' ? L('Il faut se poser juste après le lever du Soleil sur le site : les ombres longues trahissent les rochers. La vraie mission avait la même contrainte.', 'You must land just after sunrise at the site: long shadows give the boulders away. The real mission had the same rule.')  : x.id === 'chandra3' ? L('L’atterrisseur vit de ses panneaux solaires : il doit arriver au tout début du jour lunaire, pour profiter de quatorze jours de soleil d’affilée.', 'The lander lives off its solar panels: it must arrive right at the start of the lunar day, to enjoy fourteen days of sunlight in a row.') : L('Il doit faire jour de l’autre côté. Quand la Lune est nouvelle pour nous, sa face cachée est en plein soleil.', 'It has to be day on the other side. When the Moon is new for us, its far side is in full sunlight.')}</p>
        <input type="range" min={0} max={30} step={0.25} value={value - from} onChange={(e) => onChange(from + Number(e.target.value))} className="ap-range mt-4 w-full" style={{ '--v': `${((value - from) / 30) * 100}%` } as React.CSSProperties} aria-label={L('Jour du départ', 'Launch day')} data-testid="jour" />
        <p className="mt-2 text-lg">{L('Départ', 'Departure')} <b>{day(value)}</b>, {L('arrivée', 'arrival')} <b>{day(value + 3.1)}</b></p>
        <p className={`mt-2 text-lg font-semibold ${ok ? 'text-ok' : 'text-ko'}`}>{ok ? (x.id === 'artemis' ? L('Fenêtre ouverte.', 'Window open.') : L('Le soleil est bien placé.', 'The Sun is well placed.')) : L('Le site est dans la nuit, ou sous un soleil trop haut.', 'The site is in darkness, or the Sun is too high.')}</p>
      </div>
    </div>
  );
}
export const sunny = (x: Mission, d: number) => { const p = moonPhase(d + 3.1); const [a, b] = SITE[x.id] ?? [0, 1]; return p >= a && p <= b; };
