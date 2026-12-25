import * as T from 'three';

/**
 * Photos décodées hors du fil principal : l'image de synthèse ne s'arrête pas quand une photo arrive.
 * Safari gère mal les options de décodage, on y garde la voie classique.
 */
export const RAPIDE = typeof createImageBitmap === 'function' && typeof fetch === 'function' && !(/Safari/.test(navigator.userAgent) && !/Chrom(e|ium)|Android/.test(navigator.userAgent)) && !/Firefox\/[0-8]\d\./.test(navigator.userAgent);
/** Le fichier d'origine, compressé, et une miniature de 24 points de côté pour connaître la couleur du fond de ciel. */
export type Source = { blob: Blob; mini: ImageBitmap };
export const sourceDe = (t: T.Texture) => t.userData.source as Source | undefined;

export async function photoRapide(url: string): Promise<T.Texture> {
  const r = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw new Error(String(r.status)); const blob = await r.blob();
  const [im, mini] = await Promise.all([createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), createImageBitmap(blob, { resizeWidth: 24, resizeHeight: 24, resizeQuality: 'medium', colorSpaceConversion: 'none' })]);
  const t = new T.Texture(im); t.flipY = false; t.userData.source = { blob, mini } satisfies Source; t.needsUpdate = true; return t;
}
/** Une fois la photo sur la carte graphique, sa copie en mémoire ne sert plus : on n'en garde que les dimensions. */
export function allege(t: T.Texture) { const i = t.image as ImageBitmap; if (!sourceDe(t) || typeof i.close !== 'function') return; const [width, height] = [i.width, i.height]; i.close(); t.source.data = { width, height }; }
/** Dimensions d'une photo, quelle que soit la façon dont elle a été chargée. */
export const cotes = (t: T.Texture): [number, number] => { const i = t.image as { naturalWidth?: number; naturalHeight?: number; width: number; height: number }; return [i.naturalWidth || i.width, i.naturalHeight || i.height]; };
/** Les points de la photo, réduite à la taille voulue. */
export async function pixels(t: T.Texture, w: number, h: number): Promise<Uint8ClampedArray | null> {
  try {
    const s = sourceDe(t); const im = s ? await createImageBitmap(s.blob, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', colorSpaceConversion: 'none' }) : (t.image as HTMLImageElement);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); if (s) (im as ImageBitmap).close(); return g.getImageData(0, 0, w, h).data;
  } catch { return null; }
}
