/**
 * Magellan a laissé des bandes sans image entre deux passages. On les comble avec le terrain
 * voisin, en miroir et en fondu, dans un fil à part pour ne jamais ralentir l'affichage.
 */
const TRAVAIL = () => {
  const LARGE = 96;
  self.onmessage = async (e: MessageEvent<{ id: number; b: Blob }>) => {
    const { id, b } = e.data;
    try {
      const im = await createImageBitmap(b); const [w, h] = [im.width, im.height]; const c = new OffscreenCanvas(w, h); const x = c.getContext('2d', { willReadFrequently: true })!;
      x.drawImage(im, 0, 0); im.close(); const I = x.getImageData(0, 0, w, h); const p = I.data; const n = w * h;
      const v = new Uint8Array(n); const vide = new Uint8Array(n); let trous = 0;
      for (let i = 0; i < n; i++) { v[i] = p[i * 4]; if (p[i * 4 + 3] < 200 || v[i] < 5) { vide[i] = 1; trous++; } }
      // Fils sombres d'un point ou deux, bien plus noirs que ce qui les entoure des deux côtés.
      for (let y = 0; y < h; y++) for (let X = 4; X < w - 4; X++) { const i = y * w + X; if (!vide[i] && v[i] < 0.3 * Math.min(v[i - 4], v[i + 4])) { vide[i] = 1; trous++; } }
      if (trous) {
        // Le bord des bandes est rongé : on l'élargit de deux points.
        const m = new Uint8Array(n);
        for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) if (vide[y * w + X]) for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++) for (let k = Math.max(0, X - 2); k <= Math.min(w - 1, X + 2); k++) m[j * w + k] = 1;
        // Longueur du trou et position dedans, en ligne puis en colonne.
        const somme = new Float32Array(n); const poids = new Float32Array(n);
        const passe = (lignes: number, long: number, pasL: number, pas: number) => {
          for (let l = 0; l < lignes; l++) for (let a = 0; a < long; a++) {
            const o = l * pasL; if (!m[o + a * pas]) continue; let f = a; while (f < long && m[o + f * pas]) f++;
            const t = f - a; if (t <= LARGE) { const g = a > 0; const d = f < long; if (g || d) for (let q = 0; q < t; q++) {
              let ga = -1; let dr = -1; if (g) { const r = a - 1 - q; ga = r >= 0 && !m[o + r * pas] ? v[o + r * pas] : v[o + (a - 1) * pas]; } if (d) { const r = f + (t - 1 - q); dr = r < long && !m[o + r * pas] ? v[o + r * pas] : v[o + f * pas]; }
              const s = (q + 0.5) / t; const k = s * s * (3 - 2 * s); const val = ga < 0 ? dr : dr < 0 ? ga : ga * (1 - k) + dr * k; const pw = 1 / (t * t); const i = o + (a + q) * pas; somme[i] += val * pw; poids[i] += pw;
            } }
            a = f;
          }
        };
        passe(h, w, w, 1); passe(w, h, 1, w);
        for (let i = 0; i < n; i++) if (m[i]) { const q = i * 4; if (poids[i]) { p[q] = p[q + 1] = p[q + 2] = somme[i] / poids[i]; p[q + 3] = 255; } else p[q] = p[q + 1] = p[q + 2] = p[q + 3] = 0; }
        x.putImageData(I, 0, 0);
      }
      const r = c.transferToImageBitmap(); (self as unknown as Worker).postMessage({ id, r }, [r]);
    } catch { (self as unknown as Worker).postMessage({ id, r: null }); }
  };
};
let fil: Worker | null = null; let non = typeof OffscreenCanvas === 'undefined'; let num = 0; const attend = new Map<number, (r: ImageBitmap | null) => void>();
const direct = (b: Blob) => createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
export const comble = (b: Blob): Promise<ImageBitmap> => {
  if (!fil && !non) try {
    const u = URL.createObjectURL(new Blob([`(${TRAVAIL.toString()})()`], { type: 'text/javascript' })); fil = new Worker(u); URL.revokeObjectURL(u);
    fil.onmessage = (e: MessageEvent<{ id: number; r: ImageBitmap | null }>) => { attend.get(e.data.id)?.(e.data.r); attend.delete(e.data.id); };
    fil.onerror = () => { non = true; fil = null; attend.forEach((f) => f(null)); attend.clear(); };
  } catch { non = true; }
  if (!fil) return direct(b);
  return new Promise<ImageBitmap | null>((f) => { const id = ++num; attend.set(id, f); fil!.postMessage({ id, b }); }).then((r) => r ?? direct(b));
};
