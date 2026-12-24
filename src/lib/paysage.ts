import { useEffect, useState } from 'react';

type C = [number, number, number];
/** Couleurs mesurées ou déduites des images des sondes : ciel en haut, ciel à l'horizon, roche claire, roche sombre, rugosité, brume. */
const MONDES: Record<string, { top: C; low: C; rock: C; dark: C; rough: number; haze: number; holes: number; stones: number; seed: number }> = {
  lune: { top: [0, 0, 0], low: [0, 0, 0], rock: [166, 162, 156], dark: [40, 39, 38], rough: 0.8, haze: 0, holes: 16, stones: 90, seed: 3 },
  mars: { top: [112, 82, 58], low: [214, 164, 118], rock: [186, 112, 68], dark: [72, 36, 22], rough: 1, haze: 0.62, holes: 3, stones: 190, seed: 11 },
  titan: { top: [92, 58, 18], low: [196, 132, 46], rock: [138, 88, 36], dark: [48, 28, 12], rough: 0.5, haze: 0.85, holes: 0, stones: 130, seed: 23 },
  pluton: { top: [1, 2, 6], low: [40, 62, 98], rock: [214, 196, 172], dark: [74, 48, 36], rough: 1.25, haze: 0.16, holes: 5, stones: 40, seed: 31 },
  io: { top: [2, 2, 4], low: [10, 10, 16], rock: [214, 184, 86], dark: [92, 52, 22], rough: 0.7, haze: 0.04, holes: 6, stones: 60, seed: 47 },
  venus: { top: [150, 98, 38], low: [222, 158, 72], rock: [150, 92, 44], dark: [52, 28, 14], rough: 0.6, haze: 0.8, holes: 0, stones: 240, seed: 53 },
};
const kept: Record<string, string> = {};
/** Dessine le panorama d'un monde vu du sol : ciel, crêtes dans la brume, plaine en perspective, cratères et pierres. */
function panorama(id: string, W = 900, H = 560, G = 470): string {
  if (kept[id]) return kept[id];
  const m = MONDES[id];
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const hash = (x: number, y: number) => { let h = Math.imul(x + m.seed, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x: number, y: number) => { const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j; const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v); const p = hash(i, j); const q = hash(i + 1, j); const r = hash(i, j + 1); const s = hash(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };
  const fbm = (x: number, y: number, n: number) => { let s = 0; let k = 0.5; for (let i = 0; i < n; i++) { s += k * noise(x, y); x = x * 2.03 + 11; y = y * 2.03 + 5; k *= 0.5; } return s; };
  const im = g.createImageData(W, H);
  const hill = [0, 1, 2].map((l) => Array.from({ length: W }, (_, x) => { const f = [150, 210, 330][l]; const amp = [150, 120, 70][l] * m.rough; return [404, 440, 466][l] - Math.max(0, fbm(x / f + l * 9, l * 3.7, 6) - 0.32) * amp * 1.9; }));
  const put = (o: number, k: C, s: number, hz: number) => { for (let i = 0; i < 3; i++) im.data[o + i] = Math.max(0, Math.min(255, (m.dark[i] * 0.35 + (k[i] - m.dark[i] * 0.35) * s) * (1 - hz) + m.low[i] * hz)); im.data[o + 3] = 255; };
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
    const o = (y * W + x) * 4;
    let l = -1;
    if (y >= G - 4) l = 3; else for (let i = 2; i >= 0; i--) if (y > hill[i][x]) { l = i; break; }
    if (l < 0) { const t = Math.min(1, y / 420) ** (m.haze < 0.2 ? 7 : 1.3); for (let i = 0; i < 3; i++) im.data[o + i] = m.top[i] + (m.low[i] - m.top[i]) * t; im.data[o + 3] = 255; continue; }
    if (l < 3) {
      const s = [62, 84, 110][l]; const u = x / s; const v = (y - hill[l][x]) / (s * 0.55) + hill[l][x] / 60;
      const d = fbm(u + 0.06, v, 6) - fbm(u - 0.06, v + 0.04, 6);
      put(o, m.rock, Math.max(0.06, Math.min(1.3, 0.62 + d * 5.2 * Math.min(1, m.rough) + (hash(x, y) - 0.5) * 0.05)), m.haze * [0.72, 0.5, 0.28][l]);
    } else {
      const z = 900 / (y - G + 14); const u = ((x - 450) * z) / 700; const v = z * 1.1;
      const near = Math.min(1, (y - G) / 90);
      const d = fbm(u * 0.9 + 0.05, v * 0.55, 5) - fbm(u * 0.9 - 0.05, v * 0.55 + 0.03, 5);
      put(o, m.rock, Math.max(0.12, Math.min(1.25, 0.8 + d * 3.6 + (hash(x, y) - 0.5) * 0.12 * (0.4 + near))), m.haze * 0.22 * (1 - near));
    }
  }
  g.putImageData(im, 0, 0);
  const rgb = (k: C, s: number, a = 1) => `rgb(${k.map((v) => Math.round(Math.min(255, v * s))).join(' ')} / ${a})`;
  // Cratères vus de biais : bord éclairé d'un côté, creux dans l'ombre de l'autre.
  for (let i = 0; i < m.holes; i++) { const t = hash(i, 7) ** 1.4; const y = G + 8 + t * (H - G - 12); const x = hash(i, 5) * W; const r = (10 + hash(i, 9) * 36) * (0.25 + t); const f = g.createLinearGradient(x - r, 0, x + r, 0); f.addColorStop(0, rgb(m.dark, 0.35, 0.95)); f.addColorStop(0.6, rgb(m.dark, 1, 0.75)); f.addColorStop(1, rgb(m.rock, 1.12, 0.85)); g.fillStyle = f; g.beginPath(); g.ellipse(x, y, r, r * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = rgb(m.rock, 1.16, 0.6); g.lineWidth = 0.6 + t * 1.4; g.beginPath(); g.ellipse(x, y - 0.6, r * 1.03, r * 0.22, 0, Math.PI * 0.95, Math.PI * 1.95); g.stroke(); }
  // Pierres, avec leur ombre portée.
  for (const i of Array.from({ length: m.stones }, (_, k) => k).sort((a, b) => hash(a, 21) - hash(b, 21))) { const t = hash(i, 21); const y = G + 3 + t ** 1.5 * (H - G); const x = hash(i, 23) * W; const r = (0.7 + hash(i, 25) ** 5 * 13) * (0.35 + t * 1.2); g.fillStyle = 'rgb(0 0 0 / .5)'; g.beginPath(); g.ellipse(x + r * 1.1, y + r * 0.35, r * 1.8, r * 0.36, 0, 0, 7); g.fill(); const f = g.createLinearGradient(x - r, y - r, x + r, y + r * 0.4); f.addColorStop(0, rgb(m.rock, 1.14)); f.addColorStop(0.5, rgb(m.rock, 0.62)); f.addColorStop(1, rgb(m.dark, 0.5)); g.fillStyle = f; g.beginPath(); const n = 7; for (let k = 0; k <= n; k++) { const a = Math.PI + (k / n) * Math.PI; const q = r * (0.72 + hash(i * 9 + k, 27) * 0.5); g.lineTo(x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q * 0.9 + r * 0.3); } g.closePath(); g.fill(); }
  return (kept[id] = c.toDataURL('image/jpeg', 0.88));
}
export function usePanorama(id: string) {
  const [url, setUrl] = useState(kept[id] ?? '');
  useEffect(() => { setUrl(kept[id] ?? ''); const t = window.setTimeout(() => setUrl(panorama(id)), 20); return () => window.clearTimeout(t); }, [id]);
  return url;
}
