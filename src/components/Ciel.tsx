import { memo, useEffect, useState } from 'react';
import { voute } from '../lib/voute';

/** Fond du site : le vrai ciel de la saison, dessiné une seule fois. Aucune animation, donc aucun coût. */
export const Ciel = memo(function Ciel() {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let off = false;
    // Au milieu : la région qui passe au sud à 22 h en ce moment.
    const now = new Date();
    const doy = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86_400_000;
    const ra = Math.round((((doy - 80) / 365.25) * 360 + 150 + 360) % 360);
    const k = Math.min(1.5, window.devicePixelRatio || 1);
    const [W, H] = [window.innerWidth, window.innerHeight];
    const champ = Math.round((2 * Math.atan(W / 2 / (Math.max(W, H) * 0.62)) * 180) / Math.PI);
    // Après l'essentiel : la page s'affiche d'abord, le ciel arrive ensuite.
    const id = window.setTimeout(() => void voute([ra, 7, 0], Math.round(W * k), Math.round(H * k), champ, 0.62).then((u) => !off && setUrl(u)).catch(() => undefined), 60);
    return () => { off = true; window.clearTimeout(id); };
  }, []);
  return url ? <img src={url} alt="" className="ap-sky ap-fade object-cover" aria-hidden /> : null;
});
