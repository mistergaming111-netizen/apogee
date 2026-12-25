import { useEffect, useRef, useState } from 'react';
import { srcOf } from '../components/Astro';
import { engine, sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { DISC } from '../lib/photos';
import { num } from '../lib/unites';
import { useHeld, useLoop } from '../lib/useLoop';
import { useMaquette } from '../components/Maquette';
import { fit, pic } from './carte';
import { ciel } from './ciel';
import { sol } from './sol';

/** Allumage unique : quitter la Terre, ou freiner autour d'un autre monde. Tout se joue au point le plus bas. */
export function Allumage({ id, dv, arrive, onDone }: { id: string; /** Changement de vitesse à produire, km/s. */ dv: number; arrive?: boolean; onDone: (note: number, ok: boolean) => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const s = useRef({ a: arrive ? -118 : -250, got: 0, at: null as number | null, sum: 0, n: 0, on: false, clock: 0, turns: 0, out: 0, over: false, trail: [] as [number, number][] });
  const [end, setEnd] = useState<{ ok: boolean; note: number; text: string } | null>(null);
  const maquette = useMaquette('sonde', { yaw: 28, pitch: 26, w: 360, h: 270 });
  const engin = useRef<HTMLImageElement | null>(null);
  useEffect(() => { if (maquette) { engin.current = new Image(); engin.current.src = maquette; } }, [maquette]);
  const held = useHeld(!end, { Space: 'go', ArrowUp: 'go' });
  const motor = useRef<ReturnType<typeof engine> | null>(null);
  const stop = (ok: boolean, note: number, text: string) => { motor.current?.stop(); motor.current = null; s.current.over = true; (ok ? sfx.correct : sfx.wrong)(); setEnd({ ok, note, text }); };
  useLoop(true, (dt) => {
    const c = cv.current;
    const q = s.current;
    if (!c) return;
    const { g, W, H } = fit(c);
    q.clock += dt;
    const R = Math.min(W, H) * 0.2;
    const [cx, cy] = arrive ? [W * 0.42, H * 0.5] : [W * 0.5, H * 0.56];
    const rp = R * 1.42;
    // Trajectoire en polaire : ellipse, cercle ou hyperbole selon l'énergie du moment. Point le plus bas à droite.
    const k = Math.min(1, q.got / dv);
    const e = arrive ? 1.75 - 1.05 * k : k * 1.5;
    const rad = (a: number) => (rp * (1 + e)) / Math.max(0.05, 1 + e * Math.cos((a * Math.PI) / 180));
    const spot = (a: number): [number, number] => { const r = rad(a); return [cx + Math.cos((a * Math.PI) / 180) * r, cy - Math.sin((a * Math.PI) / 180) * r]; };
    if (!q.over) {
      const r = rad(q.a) / rp;
      q.a += dt * (arrive ? 58 : 54) * Math.min(2.4, 1 / r ** 1.6 + (arrive ? 0.16 : 0));
      const go = !!held.current.go && q.got < dv * 1.12;
      if (go && !motor.current) { motor.current = engine(260); motor.current.set(0.8); }
      if (!go && motor.current) { motor.current.stop(); motor.current = null; }
      if (go) { q.got += (dv / (arrive ? 1.3 : 1.7)) * dt; q.sum += Math.abs(((q.a + 540) % 360) - 180) * dt; q.n += dt; }
      q.on = go;
      if (!arrive && q.a > 180 && q.got < dv * 0.1) { q.a -= 360; q.turns++; }
      const off = q.n ? q.sum / q.n : 180;
      const settle = () => { const miss = Math.abs(q.got / dv - 1); const note = Math.max(0.1, 1 - miss * 3.2) * 0.55 + Math.max(0, 1 - Math.max(0, off - 12) / 60) * 0.45; stop(true, Math.max(0.1, note - q.turns * 0.05), miss < 0.03 ? L('Coupure parfaite.', 'Perfect cut-off.') : q.got > dv ? L(`Un peu trop long : ${num((q.got - dv) * 1000)} m/s à corriger.`, `Slightly long: ${num((q.got - dv) * 1000)} m/s to correct.`) : L(`Un peu court : ${num((dv - q.got) * 1000)} m/s à compléter.`, `Slightly short: ${num((dv - q.got) * 1000)} m/s to make up.`)); };
      if (!go && q.got > dv * 0.8) settle();
      else if (q.got >= dv * 1.12) settle();
      else if (arrive && q.a > 95) stop(false, 0, L('Pas assez freiné : la sonde a filé et repart dans le vide.', 'Not enough braking: the probe shot past and is gone.'));
      else if (!arrive && q.got > dv * 0.1 && q.a > 120) { if (q.got > dv * 0.55) settle(); else { q.a -= 360; q.got = 0; q.sum = 0; q.n = 0; q.turns++; } }
    } else { q.out += dt; const r = rad(q.a) / rp; q.a += dt * 54 * Math.min(2, 1 / r ** 1.6 + (arrive && !end?.ok ? 0.1 : 0)); }
    g.fillStyle = '#030509'; g.fillRect(0, 0, W, H);
    ciel(g, W, H, arrive ? 'scorpion' : 'cygne', 0.85);
    // Le monde, en vraie photo.
    const im = pic(`${id}hd`, srcOf(id, 1920));
    const D = DISC[id];
    g.save();
    if (im) { const w = im.naturalWidth; const h = im.naturalHeight; if (D) { const z = R / (D[2] * w); g.beginPath(); g.arc(cx, cy, R * 1.01, 0, 7); g.clip(); g.drawImage(im, cx - D[0] * w * z, cy - D[1] * h * z, w * z, h * z); } else { const z = (R * 2.4) / Math.max(w, h); g.globalCompositeOperation = 'lighter'; g.drawImage(im, cx - (w * z) / 2, cy - (h * z) / 2, w * z, h * z); } } else { g.fillStyle = '#26354d'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); }
    g.restore();
    // Trajectoire prévue.
    const lim = e >= 1 ? Math.min(178, (Math.acos(-1 / e) * 180) / Math.PI - 3) : 180;
    const line = (a0: number, a1: number) => { g.beginPath(); let first = true; for (let a = a0; a <= a1; a += 3) { const [x, y] = spot(a); if (Math.abs(x) > 6 * W || Math.abs(y) > 6 * H) { first = true; continue; } if (first) g.moveTo(x, y); else g.lineTo(x, y); first = false; } g.stroke(); };
    g.strokeStyle = 'rgb(255 255 255 / .5)'; g.lineWidth = 1.4; g.setLineDash([4, 6]); line(-lim, lim); g.setLineDash([]);
    if (!q.over) { g.strokeStyle = 'rgb(95 208 197 / .75)'; g.lineWidth = 9; g.lineCap = 'round'; line(-24, 24); g.lineCap = 'butt'; }
    const [x, y] = spot(Math.max(-lim, Math.min(e >= 1 ? lim : 1e9, q.a)));
    const [x2, y2] = spot(q.a + 1);
    const an = Math.atan2(y2 - y, x2 - x);
    if (q.on) { const back = arrive ? an : an + Math.PI; const f = g.createLinearGradient(x, y, x + Math.cos(back) * 46, y + Math.sin(back) * 46); f.addColorStop(0, '#fff'); f.addColorStop(0.3, '#ffb454'); f.addColorStop(1, 'rgb(255 120 60 / 0)'); g.strokeStyle = f; g.lineWidth = 7 + Math.sin(q.clock * 60) * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(back) * 46, y + Math.sin(back) * 46); g.stroke(); }
    g.save(); g.translate(x, y); g.rotate(arrive ? an + Math.PI : an); const eng = engin.current; if (eng?.naturalWidth) { g.rotate(Math.PI / 2); g.drawImage(eng, -34, -25.5, 68, 51); } else { g.fillStyle = '#e9eef5'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -4.5); g.lineTo(-6, 4.5); g.fill(); } g.restore();
  });
  const q = s.current;
  const k = q.got / dv;
  const near = !end && Math.abs(((q.a + 540) % 360) - 180) < 24;
  return (
    <div className="overflow-hidden rounded bg-nuit text-papier" data-testid="allumage" data-a={q.a} data-k={k}>
      <div className="relative">
        <canvas ref={cv} className="block h-[52vh] min-h-[340px] w-full" />
        <p className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-3 text-center text-lg font-semibold">{end ? end.text : arrive ? L('Une seule chance. Freine dans la zone claire, au plus près de la planète.', 'One chance only. Brake in the bright zone, closest to the planet.') : L('Allume le moteur dans la zone claire : c’est là qu’il pousse le mieux.', 'Fire the engine in the bright zone: that is where it pushes best.')}</p>
      </div>
      <div className="px-4 py-4 sm:px-6">
        <p className="flex justify-between"><span className="text-encre-2">{arrive ? L('Vitesse perdue', 'Speed shed') : L('Vitesse gagnée', 'Speed gained')}</span><b>{num(q.got, 2)} / {num(dv, 2)} km/s</b></p>
        <div className="relative mt-1.5 h-4 overflow-hidden rounded-sm bg-encre-3"><span className="absolute inset-y-0 bg-canard/50" style={{ left: `${(0.97 / 1.12) * 100}%`, width: `${(0.06 / 1.12) * 100}%` }} /><span className={`absolute inset-y-0 left-0 ${k > 1.03 ? 'bg-rose' : 'bg-soleil'}`} style={{ width: `${(Math.min(1.12, k) / 1.12) * 100}%` }} /></div>
        {end ? <button className="ap-btn mt-4 h-14 w-full" autoFocus onClick={() => onDone(end.note, end.ok)} data-testid="suite">{end.ok ? L('Continuer', 'Continue') : L('Refaire l’approche', 'Fly the approach again')}</button>
          : <button className={`ap-btn mt-4 h-14 w-full select-none [touch-action:none] ${near ? '' : 'opacity-60'}`} onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); held.current.go = true; }} onPointerUp={() => (held.current.go = false)} onPointerCancel={() => (held.current.go = false)} onContextMenu={(e) => e.preventDefault()} data-testid="burn">{L('Maintenir pour allumer, relâcher pour couper', 'Hold to fire, release to cut')}</button>}
      </div>
    </div>
  );
}

const MARS: [number, number, string, string][] = [
  [11, 0.16, L('Ouvrir le parachute', 'Open the parachute'), L('Entrée dans l’air à 21 000 km/h. Le bouclier monte à 2 100 °C.', 'Hitting the air at 21,000 km/h. The shield reaches 2,100 °C.')],
  [1.6, 0.17, L('Larguer le parachute et allumer les fusées', 'Drop the chute and fire the rockets'), L('L’air est trop mince : le parachute ne suffit pas.', 'The air is too thin: the parachute is not enough.')],
  [0.021, 0.2, L('Descendre le robot au bout des câbles', 'Lower the rover on its cables'), L('La grue volante doit se tenir à vingt mètres du sol.', 'The sky crane has to hover twenty metres up.')],
];
const LUNE: [number, number, string, string][] = [
  [15, 0.16, L('Allumer le moteur de descente', 'Light the descent engine'), L('Aucun air pour freiner : tout repose sur le moteur.', 'No air to slow you down: it all rests on the engine.')],
  [2.2, 0.17, L('Basculer et regarder le sol', 'Pitch over and look at the ground'), L('Le module se redresse, tu vois enfin où tu vas.', 'The lander tips upright and you finally see where you are going.')],
  [0.0017, 0.22, L('Couper au contact', 'Cut at contact'), L('Une sonde touche le sol avant les pieds.', 'A probe touches the ground before the legs do.')],
];
/** Descente : trois gestes, chacun à la bonne altitude. */
export function Descente({ moon, onDone }: { moon?: boolean; onDone: (note: number, ok: boolean) => void }) {
  const list = moon ? LUNE : MARS;
  const [i, setI] = useState(0);
  const [hits, setHits] = useState<number[]>([]);
  const cv = useRef<HTMLCanvasElement>(null);
  const [end, setEnd] = useState<boolean | null>(null);
  const s = useRef({ t: 0, x: 0, i: 0, hits: [] as number[] });
  // L'altitude est lue sur une échelle logarithmique : de 125 km à un mètre.
  const [hi, lo] = [Math.log10(125), Math.log10(0.0008)];
  const pos = (km: number) => (hi - Math.log10(km)) / (hi - lo);
  const act = () => {
    const q = s.current;
    if (end !== null || q.i > 2) return;
    const d = Math.abs(q.x - pos(list[q.i][0]));
    const w = list[q.i][1] / 2;
    if (d > w * 2.2) { sfx.tick(); return; }
    q.hits.push(d < w ? 1 - (d / w) * 0.4 : 0.25);
    (d < w ? sfx.star : sfx.wrong)(q.i * 2);
    q.i++;
    setHits([...q.hits]); setI(q.i);
    if (q.i > 2) finish();
  };
  const finish = () => { const n = s.current.hits.reduce((a, b) => a + b, 0) / 3; const ok = n > 0.42; (ok ? sfx.discover : sfx.boom)(); setEnd(ok); };
  useLoop(true, (dt) => { const q = s.current; q.t += dt; if (cv.current) { const { g, W, H } = fit(cv.current); sol(g, W, H, 10 ** (hi - Math.min(1, q.x) * (hi - lo)), q.i, end, q.t, moon); } if (end !== null) { q.x = Math.min(1, q.x + dt / 4); return; } q.x += dt / 13; if (q.i < 3 && q.x > pos(list[q.i][0]) + list[q.i][1] * 1.1) { q.hits.push(0); q.i++; sfx.wrong(); setHits([...q.hits]); setI(q.i); if (q.i > 2) finish(); } });
  const km = 10 ** (hi - Math.min(1, s.current.x) * (hi - lo));
  const cur = list[Math.min(2, i)];
  return (
    <div className="overflow-hidden rounded bg-nuit text-papier" data-testid="descente" data-x={s.current.x} data-want={pos(cur[0])}>
      <div className="relative"><canvas ref={cv} className="block h-[46vh] min-h-[320px] w-full" /><p className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-3 text-center text-lg font-semibold">{end === null ? cur[3] : end ? L('Au sol, en un seul morceau.', 'Down, in one piece.') : L('Contact perdu. L’atterrissage était trop dur.', 'Contact lost. The landing was too hard.')}</p>
      <p className="absolute bottom-3 left-5 text-5xl font-bold [text-shadow:0_1px_10px_#000]">{km >= 1 ? `${num(km, km < 10 ? 1 : 0)} km` : `${num(Math.max(0, km * 1000 - 0.8), km < 0.01 ? 1 : 0)} m`}</p>
      </div><div className="p-4 sm:px-6"><div className="relative h-12 overflow-hidden rounded bg-encre-3">
        {list.map((x, k) => <span key={k} className={`absolute inset-y-0 ${k < i ? (hits[k] > 0.5 ? 'bg-ok' : 'bg-ko') : k === i ? 'bg-canard/60' : 'bg-canard/20'}`} style={{ left: `${(pos(x[0]) - x[1] / 2) * 100}%`, width: `${x[1] * 100}%` }} />)}
        <span className="absolute inset-y-0 w-1 -translate-x-1/2 bg-white" style={{ left: `${Math.min(1, s.current.x) * 100}%` }} />
      </div>
      <div className="mt-1 flex justify-between text-base text-encre-2"><span>125 km</span><span>{L('Sol', 'Ground')}</span></div>
      {end === null ? <button className="ap-btn mt-5 h-16 w-full" onPointerDown={(e) => (e.preventDefault(), act())} onClick={(e) => e.detail === 0 && act()} autoFocus data-testid="geste">{cur[2]}</button>
        : <button className="ap-btn mt-5 h-14 w-full" autoFocus onClick={() => onDone(s.current.hits.reduce((a, b) => a + b, 0) / 3, end)} data-testid="suite">{end ? L('Regarder autour de toi', 'Look around') : L('Refaire la descente', 'Try the descent again')}</button>}
      </div>
    </div>
  );
}
