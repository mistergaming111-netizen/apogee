import type { Etage, Lanceur } from '../lib/lanceurs';

/** Dessin technique d'un lanceur, à l'échelle : ses vrais diamètres, ses vraies hauteurs. Origine au bas de l'étage allumé, axe vers le haut. */
const shade = (g: CanvasRenderingContext2D, d: number, c: string) => {
  const k = g.createLinearGradient(-d / 2, 0, d / 2, 0);
  const [r, v, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const f = (m: number) => `rgb(${Math.min(255, r * m) | 0} ${Math.min(255, v * m) | 0} ${Math.min(255, b * m) | 0})`;
  k.addColorStop(0, f(0.36)); k.addColorStop(0.24, f(0.86)); k.addColorStop(0.42, f(1.06)); k.addColorStop(0.72, f(0.6)); k.addColorStop(1, f(0.2));
  return k;
};
const tube = (g: CanvasRenderingContext2D, d: number, y0: number, y1: number, c: string, d2 = d) => { g.fillStyle = shade(g, d, c); g.beginPath(); g.moveTo(-d / 2, y0); g.lineTo(d / 2, y0); g.lineTo(d2 / 2, y1); g.lineTo(-d2 / 2, y1); g.fill(); };
const nose = (g: CanvasRenderingContext2D, d: number, y: number, h: number, c: string) => { g.fillStyle = shade(g, d, c); g.beginPath(); g.moveTo(-d / 2, y); g.bezierCurveTo(-d / 2, y + h * 0.55, -d * 0.18, y + h * 0.92, 0, y + h); g.bezierCurveTo(d * 0.18, y + h * 0.92, d / 2, y + h * 0.55, d / 2, y); g.fill(); };
const bells = (g: CanvasRenderingContext2D, s: Etage, y: number) => { const n = Math.min(3, s.eng); const w = (s.d * 0.78) / Math.max(n, 1.5); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w; g.fillStyle = '#2a2d33'; g.beginPath(); g.moveTo(x - w * 0.2, y); g.lineTo(x + w * 0.2, y); g.lineTo(x + w * 0.42, y - s.d * 0.3); g.lineTo(x - w * 0.42, y - s.d * 0.3); g.fill(); } };
const DARK = '#23262c';
function etage(g: CanvasRenderingContext2D, l: Lanceur, i: number, y: number) {
  const s = l.stages[i];
  const up = l.stages[i + 1];
  bells(g, s, y);
  tube(g, s.d, y, y + s.h, l.color);
  if (l.id === 'saturnv' && i === 0) { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#e9e9e4' : DARK; g.globalAlpha = 0.85; g.fillRect(-s.d / 2 + (k * s.d) / 4, y + s.h * 0.32, s.d / 4, s.h * 0.14); g.fillRect(-s.d / 2 + (((k + 1) % 4) * s.d) / 4, y + s.h * 0.72, s.d / 4, s.h * 0.1); } g.globalAlpha = 1; g.fillStyle = '#d9d9d4'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo((k * s.d) / 2, y + 6); g.lineTo(k * (s.d / 2 + 2.6), y - 1.5); g.lineTo((k * s.d) / 2, y); g.fill(); } }
  if (l.id === 'falcon9' || l.id === 'falconheavy') { if (i === 0) { tube(g, s.d, y + s.h - 5.5, y + s.h, DARK); g.fillStyle = '#4a4e56'; for (const k of [-1, 1]) g.fillRect(k * (s.d / 2 + 0.5) - 0.5, y + s.h - 4.4, 1, 1.8); g.fillStyle = '#33363c'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo((k * s.d) / 2, y + 10); g.lineTo(k * (s.d / 2 + 0.9), y + 0.5); g.lineTo((k * s.d) / 2, y + 0.5); g.fill(); } } }
  if (l.id === 'starship') { if (i === 0) tube(g, s.d, y + s.h - 2.4, y + s.h, '#4b5058'); else { g.fillStyle = '#5b6068'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo((k * s.d) / 2, y + 13); g.lineTo(k * (s.d / 2 + 4), y + 3); g.lineTo(k * (s.d / 2 + 3.6), y); g.lineTo((k * s.d) / 2, y); g.fill(); } } }
  if (l.id === 'redstone') { tube(g, s.d, y, y + 1.6, DARK); g.fillStyle = DARK; for (const k of [-1, 1]) { g.beginPath(); g.moveTo((k * s.d) / 2, y + 2.8); g.lineTo(k * (s.d / 2 + 1), y - 0.4); g.lineTo((k * s.d) / 2, y); g.fill(); } }
  if (l.id === 'soyouz') tube(g, s.d, y + s.h * 0.86, y + s.h, '#d27a3c');
  if (l.id === 'sls' && i === 0) { tube(g, s.d, y + s.h, y + s.h + 4, '#ececea', up?.d ?? s.d); }
  // Viroles : un filet sombre tous les quelques mètres.
  g.strokeStyle = 'rgb(0 0 0 / .22)'; g.lineWidth = 0.12;
  for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(-s.d / 2, y + (s.h * k) / 6); g.lineTo(s.d / 2, y + (s.h * k) / 6); g.stroke(); }
}
/** Hauteur de ce qui reste au-dessus de l'étage `from`. */
export const reste = (l: Lanceur, from: number) => l.height - l.stages.slice(0, from).reduce((a, s) => a + s.h, 0);
export function fusee(g: CanvasRenderingContext2D, l: Lanceur, from: number, boost: boolean, coiffe: boolean) {
  let y = 0;
  l.stages.forEach((s, i) => { if (i < from) return; etage(g, l, i, y); y += s.h; });
  const s = l.stages[l.stages.length - 1];
  const h = Math.max(4, reste(l, from) - y);
  const top = l.id === 'sls' ? '#ececea' : l.color;
  if (l.id === 'starship') nose(g, s.d, y, Math.max(h, 9), l.color);
  else if (l.id === 'redstone' || l.id === 'saturnv' || l.id === 'sls') {
    // Vaisseau habité : cône, puis tour de sauvetage.
    const w = l.id === 'redstone' ? 1.78 : l.id === 'saturnv' ? 3.9 : 5;
    tube(g, s.d, y, y + h * 0.34, top, w); tube(g, w, y + h * 0.34, y + h * 0.5, '#b9bec6'); tube(g, w, y + h * 0.5, y + h * 0.64, '#8d939d', w * 0.25);
    if (coiffe || !l.coiffe) { g.fillStyle = l.id === 'redstone' ? '#b9402f' : '#d9dbdd'; g.fillRect(-w * 0.07, y + h * 0.64, w * 0.14, h * 0.34); }
  } else if (coiffe) { const d = s.d * (l.id.startsWith('falcon') ? 1.42 : l.id === 'soyouz' ? 1.55 : 1); tube(g, s.d, y, y + 1.4, top, d); tube(g, d, y + 1.4, y + h * 0.5, top); nose(g, d, y + h * 0.5, h * 0.5, top); g.strokeStyle = 'rgb(0 0 0 / .3)'; g.lineWidth = 0.12; g.beginPath(); g.moveTo(0, y + 1.4); g.lineTo(0, y + h * 0.98); g.stroke(); }
  else { tube(g, s.d * 0.62, y, y + h * 0.3, '#c8a24c'); tube(g, s.d * 0.42, y + h * 0.3, y + h * 0.42, '#8f959e'); }
  if (boost && l.boost) {
    const b = l.boost;
    const w = l.stages[0].d / 2 + b.d / 2 + 0.15;
    for (const k of b.n > 2 ? [-1, 1, 0] : [-1, 1]) {
      g.save();
      g.translate(k * w, 0);
      const c = l.id === 'sls' || l.id === 'ariane6' ? '#f1f1ee' : l.color;
      bells(g, b, 0);
      if (l.id === 'soyouz') { tube(g, b.d, 0, b.h * 0.42, c); tube(g, b.d, b.h * 0.42, b.h, c, 0.4); } else { tube(g, b.d, 0, b.h, c); if (l.id === 'falconheavy') tube(g, b.d, b.h - 5.5, b.h, DARK); nose(g, b.d, b.h, b.d * 1.5, c); }
      g.restore();
    }
  }
}
/** Un étage qui s'éloigne. */
export function morceau(g: CanvasRenderingContext2D, l: Lanceur, what: 'boost' | 'coiffe' | number, side: number) {
  if (what === 'boost') { const b = l.boost!; g.translate(side * (l.stages[0].d / 2 + b.d / 2), 0); bells(g, b, 0); tube(g, b.d, 0, b.h * (l.id === 'soyouz' ? 0.42 : 1), l.id === 'sls' ? '#f1f1ee' : l.color); if (l.id === 'soyouz') tube(g, b.d, b.h * 0.42, b.h, l.color, 0.4); else nose(g, b.d, b.h, b.d * 1.5, '#f1f1ee'); return; }
  if (what === 'coiffe') { const s = l.stages[l.stages.length - 1]; g.fillStyle = shade(g, s.d * 1.4, l.color); g.beginPath(); g.moveTo(0, 0); g.lineTo(side * s.d * 0.7, 0); g.lineTo(side * s.d * 0.7, 6); g.quadraticCurveTo(side * s.d * 0.6, 11, 0, 12.500); g.fill(); return; }
  etage(g, l, what, 0);
}
/** Jet des moteurs : court et vif dans l'air, immense et pâle dans le vide. */
export function flamme(g: CanvasRenderingContext2D, d: number, air: number, k: number, fuel: 'kero' | 'h2' | 'ch4' | 'poudre', t: number) {
  const vide = 1 - air;
  const L = d * (6.5 + vide * 5) * (0.94 + Math.sin(t * 47) * 0.03 + Math.sin(t * 31) * 0.03) * k;
  const W = d * (0.62 + vide * 2.6);
  const [a, b] = { kero: ['255 214 150', '255 140 60'], h2: ['214 232 255', '120 160 255'], ch4: ['226 214 255', '140 130 255'], poudre: ['255 238 200', '255 170 90'] }[fuel];
  g.globalCompositeOperation = 'lighter';
  const q = g.createLinearGradient(0, 0, 0, -L);
  const o = 0.92 - vide * 0.6;
  q.addColorStop(0, `rgb(${a} / ${o})`); q.addColorStop(0.18, `rgb(${b} / ${o * 0.75})`); q.addColorStop(1, `rgb(${b} / 0)`);
  g.fillStyle = q;
  g.beginPath(); g.moveTo(-d * 0.36, 0); g.bezierCurveTo(-W * 0.7, -L * 0.2, -W * 0.8, -L * 0.6, -W * 0.18 * (1 + vide * 3), -L); g.lineTo(W * 0.18 * (1 + vide * 3), -L); g.bezierCurveTo(W * 0.8, -L * 0.6, W * 0.7, -L * 0.2, d * 0.36, 0); g.fill();
  const c = g.createLinearGradient(0, 0, 0, -L * 0.42);
  c.addColorStop(0, 'rgb(255 255 255 / .95)'); c.addColorStop(1, `rgb(${a} / 0)`);
  g.fillStyle = c;
  g.beginPath(); g.moveTo(-d * 0.26, 0); g.quadraticCurveTo(-d * 0.2, -L * 0.25, 0, -L * 0.42); g.quadraticCurveTo(d * 0.2, -L * 0.25, d * 0.26, 0); g.fill();
  g.globalCompositeOperation = 'source-over';
}
const mix = (a: number[], b: number[], k: number) => `rgb(${a.map((x, i) => (x + (b[i] - x) * k) | 0).join(' ')})`;
const STARS = Array.from({ length: 170 }, (_, i) => [(Math.sin(i * 127.1) * 43758.5) % 1, (Math.sin(i * 311.7) * 24634.6) % 1, ((Math.sin(i * 74.7) * 9631.2) % 1) ** 4].map(Math.abs));
/** Ciel et Terre, vus depuis la fusée à `h` mètres. */
export function decor(g: CanvasRenderingContext2D, W: number, H: number, h: number, roll: number) {
  const k = Math.exp(-h / 13_000);
  const q = g.createLinearGradient(0, 0, 0, H);
  q.addColorStop(0, mix([1, 2, 6], [32, 84, 152], k ** 0.8)); q.addColorStop(0.75, mix([4, 9, 20], [150, 190, 224], k)); q.addColorStop(1, mix([8, 18, 38], [206, 222, 234], k));
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  const s = Math.min(1, Math.max(0, (h - 16_000) / 40_000));
  if (s > 0) { g.fillStyle = '#fff'; for (const [x, y, m] of STARS) { g.globalAlpha = s * (0.25 + m * 0.75); const r = 0.5 + m * 1.1; g.fillRect(((x + roll * 0.02) % 1) * W, y * H * 0.86, r, r); } g.globalAlpha = 1; }
  // La courbure de la Terre apparaît avec l'altitude.
  const rise = Math.min(1, Math.max(0, (h - 2_500) / 60_000)) ** 0.5;
  if (rise > 0) {
    const top = H * (1.12 - rise * 0.32 + Math.min(0.06, h / 6e6));
    const R = H * (26 - 23 * Math.min(1, h / 260_000) ** 0.45);
    const cy = top + R;
    const at = g.createRadialGradient(W / 2, cy, R * 0.996, W / 2, cy, R + H * 0.055);
    at.addColorStop(0, `rgb(160 208 255 / ${0.85 * rise})`); at.addColorStop(0.3, `rgb(80 150 240 / ${0.42 * rise})`); at.addColorStop(1, 'rgb(40 90 200 / 0)');
    g.fillStyle = at; g.beginPath(); g.arc(W / 2, cy, R + H * 0.055, 0, 7); g.fill();
    const e = g.createLinearGradient(0, top, 0, H * 1.08);
    e.addColorStop(0, mix([92, 142, 196], [170, 200, 224], k)); e.addColorStop(0.2, mix([34, 82, 146], [120, 160, 196], k)); e.addColorStop(1, mix([10, 34, 78], [76, 112, 142], k));
    g.save(); g.beginPath(); g.arc(W / 2, cy, R, 0, 7); g.clip(); g.fillStyle = e; g.fillRect(0, top, W, H - top + 2);
    // Nuages vus du dessus, écrasés par la perspective.
    g.fillStyle = '#fff';
    for (let i = 0; i < 46; i++) { const u = (Math.abs(Math.sin(i * 53.7) * 917) + roll * (0.06 + (i % 5) * 0.012)) % 1.3 - 0.15; const p = Math.abs(Math.sin(i * 17.3) * 331) % 1; const y = top + (H * 1.05 - top) * (0.04 + p ** 1.6); const w = W * (0.02 + p * 0.13); g.globalAlpha = (0.1 + (i % 4) * 0.05) * rise; g.beginPath(); g.ellipse(u * W, y, w, w * (0.05 + p * 0.09), 0, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.restore();
  }
}
