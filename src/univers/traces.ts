import { read, write } from '../lib/storage';
import type { Terrain, Traces } from './terrain';

/** Les pas et les traces de roues d'un monde, gardés d'une visite à l'autre. Chaque marque tient sur dix octets : x et z au centimètre, puis son cap. */
const code = (t: Float32Array) => {
  const n = t.length / 3; const v = new DataView(new ArrayBuffer(n * 10)); for (let i = 0; i < n; i++) { v.setInt32(i * 10, Math.round(t[i * 3] * 100)); v.setInt32(i * 10 + 4, Math.round(t[i * 3 + 1] * 100)); const a = t[i * 3 + 2]; v.setInt16(i * 10 + 8, Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 1e4)); }
  const o = new Uint8Array(v.buffer); let s = ''; for (let i = 0; i < o.length; i += 8190) s += String.fromCharCode(...o.subarray(i, i + 8190)); return btoa(s);
};
const decode = (s: string) => {
  const o = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); const v = new DataView(o.buffer); const n = Math.floor(o.length / 10); const t = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) t.set([v.getInt32(i * 10) / 100, v.getInt32(i * 10 + 4) / 100, v.getInt16(i * 10 + 8) / 1e4], i * 3); return t;
};
interface Garde { pas: string; roues: string; large: number }
/** Remet les traces d'un monde, puis les enregistre quand on le quitte ou que la page se ferme. Rend de quoi arrêter. */
export function suisTraces(e: Terrain, monde: string): () => void {
  const cle = `traces:${monde}`; const g = read<Garde | null>(cle, null);
  if (g) try { e.poseTraces({ pas: decode(g.pas), roues: decode(g.roues), large: g.large }); } catch { /* sauvegarde abîmée : on repart d'un sol vierge */ }
  let vu = e.marques; const garde = () => { if (e.mort || e.marques === vu) return; vu = e.marques; const t: Traces = e.traces(); try { write(cle, { pas: code(t.pas), roues: code(t.roues), large: t.large } satisfies Garde); } catch { /* mémoire du navigateur pleine : les traces ne durent que cette visite */ } };
  const cache = () => { if (document.visibilityState === 'hidden') garde(); }; document.addEventListener('visibilitychange', cache); window.addEventListener('pagehide', garde);
  return () => { document.removeEventListener('visibilitychange', cache); window.removeEventListener('pagehide', garde); garde(); };
}
