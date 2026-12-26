import { useEffect, useRef, useState } from 'react';
import { L } from '../lib/i18n';
import type { Vitrine3D } from './presentoir';

const prets: Record<string, string> = {};
/** Portraits 3D des lanceurs, calculés un par un sans bloquer la page. */
export function usePortraits(ids: string[]) {
  const [, dit] = useState(0);
  const cle = ids.join();
  useEffect(() => { let off = false; if (ids.every((i) => prets[i])) return; void import('./presentoir').then((v) => v.portraits(ids, (id, u) => { prets[id] = u; if (!off) dit((n) => n + 1); }, () => !off)).catch(() => undefined); return () => { off = true; }; }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return prets;
}
/** La fusée en volume : on la tourne, on s'approche, on la démonte. `secours` : ce qu'on montre si la 3D n'est pas disponible. */
export function Vitrine({ id, nom, className = '', secours }: { id: string; nom: string; className?: string; secours?: React.ReactNode }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const v = useRef<Vitrine3D | null>(null);
  const [rate, setRate] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const voulu = useRef(id); voulu.current = id;
  useEffect(() => {
    let off = false; let im = 0; let avant = performance.now(); let vu = true;
    const oeil = new IntersectionObserver(([e]) => { vu = e.isIntersecting; }); if (cv.current) oeil.observe(cv.current);
    void import('./presentoir').then((m) => { if (off || !cv.current) return; v.current = new m.Vitrine3D(cv.current); v.current.montre(voulu.current); const tourne = (t: number) => { im = requestAnimationFrame(tourne); const dt = Math.min(0.05, (t - avant) / 1000); avant = t; if (vu) v.current?.dessine(dt); }; im = requestAnimationFrame(tourne); }).catch(() => !off && setRate(true));
    return () => { off = true; oeil.disconnect(); cancelAnimationFrame(im); v.current?.fin(); v.current = null; };
  }, []);
  useEffect(() => { v.current?.montre(id); }, [id]);
  useEffect(() => { if (v.current) v.current.eclate = ouvert; }, [ouvert]);
  if (rate) return <>{secours}</>;
  const tient = (e: React.PointerEvent) => { const m = v.current; if (!m || !m.tenu) return; m.yaw += e.movementX * 0.009; m.pitch = Math.max(-0.5, Math.min(0.9, m.pitch + e.movementY * 0.006)); };
  return (
    <div className={`relative overflow-hidden rounded bg-[radial-gradient(ellipse_at_50%_40%,#27303f,#0a0d13_75%)] ${className}`} data-testid="vitrine" data-id={id}>
      <canvas ref={cv} role="img" aria-label={L(`${nom}, maquette en trois dimensions`, `${nom}, three-dimensional model`)} className="absolute inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); if (v.current) v.current.tenu = true; }} onPointerMove={tient} onPointerUp={() => { if (v.current) v.current.tenu = false; }} onPointerCancel={() => { if (v.current) v.current.tenu = false; }} onDoubleClick={() => { if (v.current) v.current.zoom = v.current.zoom < 1 ? 1 : 0.5; }} />
      <button className="absolute bottom-3 right-3 rounded bg-black/55 px-3 py-1.5 text-base font-semibold text-papier hover:bg-black/80" onClick={() => setOuvert(!ouvert)} aria-pressed={ouvert} data-testid="demonter">{ouvert ? L('Remonter', 'Reassemble') : L('Démonter', 'Take apart')}</button>
    </div>
  );
}
