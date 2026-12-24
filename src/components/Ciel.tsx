import { memo, useEffect, useRef } from 'react';
import { etoiles, teinte } from '../lib/etoiles';

/** Fond du site : le vrai ciel de la saison, dessiné une seule fois. Aucune animation, donc aucun coût. */
export const Ciel = memo(function Ciel() {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let id = 0;
    const draw = () => void etoiles().then((s) => {
      const c = cv.current;
      if (!c) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const [W, H] = [window.innerWidth, window.innerHeight];
      c.width = W * dpr; c.height = H * dpr;
      const g = c.getContext('2d')!;
      g.scale(dpr, dpr);
      // Au milieu : la région qui passe au sud à 22 h en ce moment.
      const now = new Date();
      const doy = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86_400_000;
      const ra0 = (((doy - 80) / 365.25) * 360 + 150) * (Math.PI / 180);
      const de0 = 0.12;
      const z = Math.max(W, H) * 0.62;
      for (let i = 0; i < s.n; i++) {
        const [a, d] = [s.ra[i] - ra0, s.de[i]];
        const k = Math.sin(de0) * Math.sin(d) + Math.cos(de0) * Math.cos(d) * Math.cos(a);
        if (k < 0.25) continue;
        const x = W / 2 - ((Math.cos(d) * Math.sin(a)) / k) * z;
        const y = H / 2 - ((Math.cos(de0) * Math.sin(d) - Math.sin(de0) * Math.cos(d) * Math.cos(a)) / k) * z;
        if (x < -4 || y < -4 || x > W + 4 || y > H + 4) continue;
        const [r, gg, b] = teinte(s.bv[i]);
        const m = s.m[i];
        g.globalAlpha = Math.min(1, Math.max(0.1, 0.95 - m * 0.14));
        g.fillStyle = `rgb(${r | 0} ${gg | 0} ${b | 0})`;
        g.beginPath(); g.arc(x, y, Math.max(0.45, 2.3 - m * 0.38), 0, 7); g.fill();
      }
    }).catch(() => undefined);
    draw();
    const on = () => { window.clearTimeout(id); id = window.setTimeout(draw, 250); };
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('resize', on); window.clearTimeout(id); };
  }, []);
  return <canvas ref={cv} className="ap-sky" aria-hidden />;
});
