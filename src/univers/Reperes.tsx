import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { read, write } from '../lib/storage';
import { num } from '../lib/unites';
import type { Relief } from './terrains';
import { altitude } from './terrain';

/** Où l'on est, vers où l'on regarde, et ce qu'il y a autour. Les angles se comptent comme ceux de la caméra : positifs vers la gauche. */
export interface Repere { x: number; z: number; regard: number; /** Angle de la caméra quand elle vise le nord. */ nord: number; m: Relief; lieux: { x: number; z: number; nom: string; but?: boolean }[]; trajet: number[][] }
const PORTEES = [90, 220, 550, 1400, 4500]; const N = 132; const TOUR = Math.PI * 2;
/** Les seuls mondes solides visités ici qui fabriquent leur propre champ magnétique. */
const AIMANT = ['mercure', 'ganymede'];
const ROSE = L('N NE E SE S SO O NO', 'N NE E SE S SW W NW').split(' ');
const cale = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Le relief vu de dessus, éclairé du nord-ouest comme sur une vraie carte. Calculé par quelques lignes à la fois, pour ne rien ralentir. */
function fond() {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!; const im = g.createImageData(N, N); const h = new Float32Array((N + 1) * (N + 1)); let [cx, cz, R, j, pret] = [1e9, 1e9, 0, 0, false]; let [ax, az, aR] = [0, 0, 0];
  return {
    c, ou: () => ({ x: ax, z: az, R: aR, pret }),
    suit({ m, x, z, nord }: Repere, r: number) {
      if (r !== R || Math.hypot(x - cx, z - cz) > r * 0.35) { [cx, cz, R, j] = [x, z, r, 0]; } if (j > N) return; const [nx, nz] = [-Math.sin(nord), -Math.cos(nord)]; const [ex, ez] = [-nz, nx]; const pas = (R * 3) / N; const t0 = performance.now();
      for (; j <= N && performance.now() - t0 < 2.2; j++) for (let i = 0; i <= N; i++) { const [u, v] = [(i - N / 2) * pas, (N / 2 - j) * pas]; h[j * (N + 1) + i] = altitude(m, cx + ex * u + nx * v, cz + ez * u + nz * v, pas * 1.1); }
      if (j <= N) return; let [lo, hi] = [1e9, -1e9]; for (const y of h) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * (N + 1) + a; const [px, py] = [(h[k + 1] - h[k]) / pas, (h[k + N + 1] - h[k]) / pas]; const s = (px * 0.62 + py * 0.62 + 0.62) / Math.sqrt(1 + px * px + py * py); const f = Math.max(0.16, Math.min(1.5, 0.35 + s * 1.05)) * (0.72 + (0.4 * (h[k] - lo)) / (hi - lo + 1)); const eau = m.lac !== undefined && h[k] < m.lac; for (let q = 0; q < 3; q++) im.data[(b * N + a) * 4 + q] = eau ? (m.eau?.[q] ?? 10) * 1.6 + 14 : (m.rock[q] * 0.6 + m.dark[q] * 0.4) * f; im.data[(b * N + a) * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); [ax, az, aR, pret] = [cx, cz, R, true];
    },
  };
}
/** La carte et la boussole, dessinées dix fois par seconde. */
export function Reperes({ ou, className = '' }: { ou: () => Repere | null; className?: string }) {
  const plan = useRef<HTMLCanvasElement>(null); const rose = useRef<HTMLCanvasElement>(null); const [z, setZ] = useState(() => read('carte:portee', 1)); const [grand, setGrand] = useState(false); const [but, setBut] = useState(''); const lire = useRef(ou); lire.current = ou;
  const va = (k: number) => { sfx.click(); const n = Math.max(0, Math.min(PORTEES.length - 1, z + k)); setZ(n); write('carte:portee', n); };
  useEffect(() => {
    const f = fond(); let raf = 0; let last = 0; const dpr = Math.min(2, window.devicePixelRatio || 1); const R = PORTEES[z];
    const pose = (c: HTMLCanvasElement) => { const [w, h] = [c.clientWidth, c.clientHeight]; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); } const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; return [g, w, h] as const; };
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop); const r = lire.current(); if (!r) return; f.suit(r, R); if (t - last < 90) return; last = t; const c = plan.current; const b = rose.current; if (!c || !b) return;
      const [nx, nz] = [-Math.sin(r.nord), -Math.cos(r.nord)]; const [ex, ez] = [-nz, nx]; const cap = cale(r.nord - r.regard);
      { const [g, w, h] = pose(c); const k = w / 2 / R; const sur = (x: number, q: number): [number, number] => { const [dx, dz] = [x - r.x, q - r.z]; return [w / 2 + (dx * ex + dz * ez) * k, h / 2 - (dx * nx + dz * nz) * k]; };
        const o = f.ou(); if (o.pret) { const l = o.R * 3 * k; const [x, y] = sur(o.x, o.z); g.imageSmoothingEnabled = true; g.drawImage(f.c, x - l / 2, y - l / 2, l, l); }
        if (r.trajet.length > 1) { const p = r.trajet; const pas = Math.max(1, Math.ceil(p.length / 700)); g.beginPath(); for (let i = 0; i < p.length; i += pas) { const [x, y] = sur(p[i][0], p[i][2]); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.lineTo(w / 2, h / 2); g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#7fe0d4'; g.lineWidth = 2; g.stroke(); }
        g.font = '600 13px Archivo, system-ui, sans-serif'; const pris: number[][] = [];
        for (const l of [...r.lieux].sort((x, y) => +!!y.but - +!!x.but)) { const [x, y] = sur(l.x, l.z); const d = Math.hypot(x - w / 2, y - h / 2); const bord = w / 2 - 9; const dehors = d > bord; const [X, Y] = dehors ? [w / 2 + ((x - w / 2) * bord) / d, h / 2 + ((y - h / 2) * bord) / d] : [x, y]; if (dehors && !l.but) continue; g.beginPath(); g.arc(X, Y, l.but ? 5.5 : 4, 0, TOUR); g.fillStyle = l.but ? '#ffb347' : '#f4efe6'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke(); if (!grand || dehors) continue; const e = g.measureText(l.nom).width / 2 + 4; const tx = Math.max(e, Math.min(w - e, X)); const ty = Y > h - 26 ? Y - 16 : Y + 16; if (pris.some(([a, q, s]) => Math.abs(a - tx) < s + e && Math.abs(q - ty) < 16)) continue; pris.push([tx, ty, e]); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(l.nom, tx, ty); g.fillText(l.nom, tx, ty); }
        g.save(); g.translate(w / 2, h / 2); g.rotate(cap); g.beginPath(); g.moveTo(0, -30); g.arc(0, 0, 34, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); g.lineTo(0, 0); g.fillStyle = 'rgba(244,239,230,.22)'; g.fill(); g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
        g.font = '700 14px Archivo, system-ui, sans-serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.8)'; g.fillStyle = '#fff'; g.strokeText('N', w / 2, 13); g.fillText('N', w / 2, 13); }
      { const [g, w, h] = pose(b); const e = w / 2.1; const px = (a: number) => w / 2 + (cale(a - cap) * e) / 1.05; g.font = '600 15px Archivo, system-ui, sans-serif'; for (let i = 0; i < 24; i++) { const x = px((i * TOUR) / 24); if (x < 6 || x > w - 6) continue; const n = i % 3 === 0; g.globalAlpha = Math.max(0, 1 - (Math.abs(x - w / 2) / (w / 2)) ** 3); g.fillStyle = '#fff'; if (n) { g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.7)'; g.strokeText(ROSE[i / 3], x, 10); g.fillText(ROSE[i / 3], x, 10); } else g.fillRect(x - 0.75, 6, 1.5, 8); }
        let pres: { nom: string; d: number } | null = null; let ec = 0.12; for (const l of r.lieux) { const [dx, dz] = [l.x - r.x, l.z - r.z]; const d = Math.hypot(dx, dz); if (d < 4) continue; const a = cale(r.nord - Math.atan2(-dx, -dz)); const q = Math.abs(cale(a - cap)); const x = px(a); if (x > 6 && x < w - 6) { g.globalAlpha = 1; g.beginPath(); g.moveTo(x, h - 9); g.lineTo(x + 5, h - 2); g.lineTo(x - 5, h - 2); g.closePath(); g.fillStyle = l.but ? '#ffb347' : '#7fe0d4'; g.fill(); } if (q < ec) { ec = q; pres = { nom: l.nom, d }; } }
        g.globalAlpha = 1; const degres = Math.round((((cap * 360) / TOUR) % 360) + 360) % 360; setBut(pres ? `${pres.nom}, ${num(pres.d < 100 ? pres.d : Math.round(pres.d / 10) * 10)} m` : `${degres}°`); }
    };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, [z, grand]);
  return (<>
    <div className="pointer-events-none absolute left-1/2 top-[3.6rem] w-52 -translate-x-1/2 text-center sm:top-4 sm:w-72" data-testid="boussole"><canvas ref={rose} className="block h-8 w-full" aria-hidden /><p className="truncate text-base font-semibold leading-tight tabular-nums [text-shadow:0_0_4px_#000,0_0_8px_#000]" data-testid="boussole-cap">{but}</p></div>
    <div className={`absolute ${className} ${grand ? 'z-10' : ''}`} data-testid="plan">
      <button className={`block overflow-hidden rounded border border-papier/50 bg-black/70 ${grand ? 'h-[min(64vw,24rem)] w-[min(64vw,24rem)]' : 'h-32 w-32 sm:h-44 sm:w-44'}`} onClick={() => (sfx.click(), setGrand(!grand))} aria-expanded={grand} aria-label={grand ? L('Réduire la carte', 'Shrink the map') : L('Agrandir la carte', 'Enlarge the map')} data-testid="plan-grand"><canvas ref={plan} className="block h-full w-full" /></button>
      <div className="mt-1.5 flex items-center gap-1.5 text-[15px] font-semibold [text-shadow:0_0_4px_#000]"><button className="ap-ghost !p-1.5" disabled={z === PORTEES.length - 1} onClick={() => va(1)} aria-label={L('Voir plus loin', 'Zoom out')} data-testid="plan-moins"><Minus className="h-4 w-4" /></button><button className="ap-ghost !p-1.5" disabled={!z} onClick={() => va(-1)} aria-label={L('Voir de plus près', 'Zoom in')} data-testid="plan-plus"><Plus className="h-4 w-4" /></button><span className="tabular-nums">{num(PORTEES[z] * 2)} m</span></div>
      {grand && !AIMANT.includes(ou()?.m.id ?? '') && <p className="mt-1.5 hidden w-[24rem] rounded sm:block bg-black/75 px-3 py-2 text-[15px] leading-snug">{L('Une boussole aimantée ne marcherait pas ici : aucun champ magnétique global connu n’entoure ce monde. Les astronautes se repèrent au Soleil, aux étoiles et au relief.', 'A magnetic compass would not work here: no known global magnetic field surrounds this world. Astronauts find their way by the Sun, the stars and the landscape.')}</p>}
    </div>
  </>);
}
