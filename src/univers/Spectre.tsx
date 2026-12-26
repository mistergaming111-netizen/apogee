import { useEffect, useRef } from 'react';
import { L } from '../lib/i18n';
import { ecoute } from '../lib/music';
import { useMixer } from '../lib/mixer';

/** Le spectre de l'astre que l'on entend : quelques barres, douze fois par seconde. Retiré de l'écran, il débranche l'analyseur. */
export function Spectre() {
  const cv = useRef<HTMLCanvasElement>(null); const { muted, volumes } = useMixer(); const off = muted || volumes.air === 0;
  useEffect(() => {
    const c = cv.current; const g = c?.getContext('2d'); if (!c || !g || off) return; const o = ecoute(); const d = new Uint8Array(128); const n = 18; const h = new Float32Array(n);
    const id = window.setInterval(() => { if (document.hidden) return; const ok = o.lis(d); g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#ffb454'; for (let i = 0; i < n; i++) { /* Bandes de plus en plus larges, comme l'oreille. */ const [a, b] = [Math.floor(100 ** (i / n)), Math.floor(100 ** ((i + 1) / n)) + 1]; let s = 0; for (let k = a; k < b; k++) s = Math.max(s, d[k]); h[i] += ((ok ? s / 255 : 0) - h[i]) * 0.5; const y = Math.max(1, h[i] * c.height); g.globalAlpha = 0.35 + 0.65 * h[i]; g.fillRect(i * 4, c.height - y, 2, y); } }, 83);
    return () => { window.clearInterval(id); o.fin(); };
  }, [off]);
  return off ? null : <canvas ref={cv} width={72} height={18} className="mt-1.5 block h-[18px] w-[72px]" role="img" aria-label={L('Spectre du son de cet astre', 'Spectrum of the sound of this object')} data-testid="u-spectre" />;
}
