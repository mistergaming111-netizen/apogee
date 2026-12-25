import { useRef } from 'react';
import { L } from '../lib/i18n';

/** Le manche tactile : on pose le pouce, on pousse, et on marche dans ce sens. */
export function Manche({ axe }: { axe: (x: number, y: number) => void }) {
  const fond = useRef<HTMLDivElement>(null); const bille = useRef<HTMLSpanElement>(null); const doigt = useRef<number | null>(null);
  const suis = (e: React.PointerEvent) => { if (doigt.current !== e.pointerId) return; const b = fond.current!.getBoundingClientRect(); const R = b.width / 2; let x = (e.clientX - b.left - R) / (R * 0.72); let y = (e.clientY - b.top - R) / (R * 0.72); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } bille.current!.style.transform = `translate(${x * R * 0.55}px,${y * R * 0.55}px)`; axe(n < 0.16 ? 0 : x, n < 0.16 ? 0 : -y); };
  const fin = (e: React.PointerEvent) => { if (doigt.current !== e.pointerId) return; doigt.current = null; bille.current!.style.transform = ''; axe(0, 0); };
  return <div ref={fond} role="group" aria-label={L('Manche pour marcher', 'Walking stick')} data-testid="sol-manche" className="flex h-32 w-32 touch-none select-none items-center justify-center rounded-full border border-papier/40 bg-nuit/40" onPointerDown={(e) => { e.preventDefault(); doigt.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); suis(e); }} onPointerMove={suis} onPointerUp={fin} onPointerCancel={fin} onContextMenu={(e) => e.preventDefault()}><span ref={bille} className="h-14 w-14 rounded-full bg-papier/80" /></div>;
}
