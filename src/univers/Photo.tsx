import { Download, Eye, EyeOff, RotateCcw, X } from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { read, unlock, write } from '../lib/storage';

const FORMATS: [string, string, number][] = [['ecran', L('Tout l’écran', 'Full view'), 0], ['large', L('Ordinateur', 'Desktop'), 16 / 9], ['tel', L('Téléphone', 'Phone'), 9 / 19.5], ['carre', L('Carré', 'Square'), 1]];
const REGLAGES = [['lumiere', L('Lumière', 'Light')], ['contraste', L('Contraste', 'Contrast')], ['couleur', L('Couleur', 'Colour')]] as const;
type Cle = (typeof REGLAGES)[number][0];
const NEUTRE: Record<Cle, number> = { lumiere: 1, contraste: 1, couleur: 1 };

/** Les mêmes réglages que l'aperçu, appliqués à l'image finale. */
function developpe(g: CanvasRenderingContext2D, w: number, h: number, r: Record<Cle, number>) {
  if (r.lumiere === 1 && r.contraste === 1 && r.couleur === 1) return;
  // Par bandes, pour ne pas demander toute la mémoire d'un coup.
  const c = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let y = 0; y < h; y += 256) {
    const im = g.getImageData(0, y, w, Math.min(256, h - y)); const d = im.data; const s = r.couleur;
    for (let i = 0; i < d.length; i += 4) {
      const [a, b, e] = [d[i], d[i + 1], d[i + 2]].map((v) => c((c(v * r.lumiere) - 127.5) * r.contraste + 127.5)); const l = (0.213 * a + 0.715 * b + 0.072 * e) * (1 - s);
      d[i] = a * s + l; d[i + 1] = b * s + l; d[i + 2] = e * s + l;
    }
    g.putImageData(im, 0, y);
  }
}
const cran = (v: number, a: number, b: number) => ({ '--v': `${((v - a) / (b - a)) * 100}%` }) as CSSProperties;
/** Mode photo : on cadre, on règle, et l'image est recalculée en haute définition au moment de l'enregistrer. */
export function Photo({ nom, cible, rendre, champ, halo, onClose }: { /** Largeur du champ et débord de lumière, quand la scène sait les régler. */ champ?: (k: number) => void; halo?: (k: number) => void; nom: string; cible: () => HTMLCanvasElement | null; rendre: (largeur: number) => HTMLCanvasElement | null; onClose: () => void }) {
  const [f, setF] = useState('ecran'); const [r, setR] = useState(NEUTRE); const [etat, setEtat] = useState<'' | 'pose' | 'fait' | 'rate'>('');
  const [optique, setOptique] = useState({ champ: 1, halo: 1 }); const [cache, setCache] = useState(false); const [png, setPng] = useState(() => read('photo:png', true));
  const [taille, setTaille] = useState<[number, number]>([1, 1]);
  const forme = FORMATS.find((x) => x[0] === f)![2]; const [W, H] = taille;
  // Le cadre tient dans l'écran, au plus grand.
  const [cw, ch] = !forme ? [W, H] : W / H > forme ? [H * forme, H] : [W, W / forme];
  useEffect(() => {
    const c = cible(); if (!c) return; const ro = new ResizeObserver(() => setTaille([c.clientWidth || 1, c.clientHeight || 1])); ro.observe(c);
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } }; window.addEventListener('keydown', k, true);
    return () => { ro.disconnect(); window.removeEventListener('keydown', k, true); c.style.filter = ''; champ?.(1); halo?.(1); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = cible(); if (c) c.style.filter = r === NEUTRE ? '' : `brightness(${r.lumiere}) contrast(${r.contraste}) saturate(${r.couleur})`; }, [r]); // eslint-disable-line react-hooks/exhaustive-deps
  const prendre = () => {
    if (etat === 'pose') return; setEtat('pose'); sfx.click();
    window.setTimeout(() => {
      try {
        const im = rendre(Math.round((3840 * W) / Math.max(cw, ch * 0.9))); if (!im) throw new Error('image');
        const k = im.width / W; const [w, h] = [Math.round(cw * k), Math.round(ch * k)]; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
        g.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, 0, w, h); developpe(g, w, h, r);
        c.toBlob((b) => { if (!b) return setEtat('rate'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `apogee-${nom.normalize('NFD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'photo'}.${png ? 'png' : 'jpg'}`; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 20_000); const n = read('photos', 0) + 1; write('photos', n); unlock('photo'); if (n >= 10) unlock('photo10'); if (n >= 50) unlock('photo50'); sfx.discover(); setEtat('fait'); window.setTimeout(() => setEtat(''), 3500); }, png ? 'image/png' : 'image/jpeg', 0.95);
      } catch { setEtat('rate'); }
    }, 60);
  };
  return (
    <div data-garde className="pointer-events-none absolute inset-0 z-30" role="dialog" aria-label={L('Mode photo', 'Photo mode')} data-testid="photo">
      {forme > 0 && <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-papier/70 shadow-[0_0_0_9999px_rgb(0_0_0/.62)]" style={{ width: cw, height: ch }} data-testid="photo-cadre" />}
      <button className="ap-ghost pointer-events-auto absolute right-3 top-3 !px-3 !py-2 !text-base sm:right-5 sm:top-4" onClick={() => (sfx.click(), onClose())} hidden={cache} data-testid="photo-fin"><X className="h-5 w-5" /> {L('Quitter', 'Exit')}</button>
      {cache && <button className="ap-ghost pointer-events-auto absolute bottom-3 right-3 !px-3 !py-2 !text-base opacity-70 hover:opacity-100" onClick={() => (sfx.click(), setCache(false))} data-testid="photo-montre"><Eye className="h-5 w-5" /> {L('Réglages', 'Settings')}</button>}
      <div hidden={cache} className="pointer-events-auto absolute inset-x-3 bottom-3 mx-auto max-w-2xl rounded-lg bg-black/80 p-3 backdrop-blur-sm sm:p-4">
        <div className="flex flex-wrap gap-1.5">{FORMATS.map(([k, t]) => <button key={k} aria-pressed={f === k} onClick={() => (sfx.click(), setF(k))} className={`rounded px-2.5 py-1.5 text-base font-semibold ${f === k ? 'bg-papier text-nuit' : 'bg-white/10 hover:bg-white/20'}`} data-testid={`photo-${k}`}>{t}</button>)}</div>
        <div className={`mt-3 grid grid-cols-3 gap-3 sm:gap-5 ${halo ? 'sm:grid-cols-5' : champ ? 'sm:grid-cols-4' : ''}`}>{REGLAGES.map(([k, t]) => <label key={k} className="text-base leading-tight">{t}<input type="range" min={0.4} max={1.8} step={0.02} value={r[k]} onChange={(e) => setR({ ...r, [k]: +e.target.value })} className="ap-range mt-1 w-full" style={cran(r[k], 0.4, 1.8)} data-testid={`photo-r-${k}`} /></label>)}
          {champ && <label className="text-base leading-tight">{L('Champ', 'Field of view')}<input type="range" min={0.5} max={1.6} step={0.02} value={optique.champ} onChange={(e) => (champ(+e.target.value), setOptique({ ...optique, champ: +e.target.value }))} className="ap-range mt-1 w-full" style={cran(optique.champ, 0.5, 1.6)} data-testid="photo-champ" /></label>}
          {halo && <label className="text-base leading-tight">{L('Halo', 'Glow')}<input type="range" min={0} max={2.5} step={0.05} value={optique.halo} onChange={(e) => (halo(+e.target.value), setOptique({ ...optique, halo: +e.target.value }))} className="ap-range mt-1 w-full" style={cran(optique.halo, 0, 2.5)} data-testid="photo-halo" /></label>}</div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button className="ap-btn !px-4 !py-2 !text-base" disabled={etat === 'pose'} onClick={prendre} data-testid="photo-prendre"><Download className="h-5 w-5" /> {etat === 'pose' ? L('Calcul de l’image…', 'Rendering…') : L('Enregistrer l’image', 'Save the image')}</button>
          <button className="ap-ghost !px-3 !py-2 !text-base" aria-pressed={png} onClick={() => { sfx.click(); write('photo:png', !png); setPng(!png); }} title={L('PNG : sans perte. JPEG : plus léger.', 'PNG: lossless. JPEG: lighter.')} data-testid="photo-type">{png ? 'PNG' : 'JPEG'}</button>
          <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), setCache(true))} data-testid="photo-cache"><EyeOff className="h-5 w-5" /> {L('Tout masquer', 'Hide all')}</button>
          {(r !== NEUTRE || optique.champ !== 1 || optique.halo !== 1) && <button className="ap-ghost !px-3 !py-2 !text-base" onClick={() => (sfx.click(), setR(NEUTRE), setOptique({ champ: 1, halo: 1 }), champ?.(1), halo?.(1))}><RotateCcw className="h-5 w-5" /> {L('Remettre à zéro', 'Reset')}</button>}
          <p className="basis-full text-[15px] leading-tight text-papier/80" role="status" data-testid="photo-etat">{etat === 'fait' ? L('Image enregistrée dans tes téléchargements.', 'Image saved to your downloads.') : etat === 'rate' ? L('L’image n’a pas pu être créée. Essaie un cadre plus petit.', 'The image could not be created. Try a smaller frame.') : L('Glisse l’image pour cadrer, zoome avec la molette ou deux doigts.', 'Drag to frame, zoom with the wheel or two fingers.')}</p>
        </div>
      </div>
    </div>
  );
}
