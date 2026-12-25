/** Nuages, fumée et terrain, calculés une fois : du bruit fractal, éclairé par le haut. */
const hash = (x: number, y: number, s: number) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const doux = (t: number) => t * t * (3 - 2 * t);
function bruit(x: number, y: number, s: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [doux(x - i), doux(y - j)];
  return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v;
}
function fbm(x: number, y: number, s: number, n = 5) { let [a, t] = [0.5, 0]; for (let i = 0; i < n; i++) { t += bruit(x, y, s + i * 7) * a; x *= 2.03; y *= 2.03; a *= 0.5; } return t; }
const toile = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const garde = new Map<string, HTMLCanvasElement>();
const une = (cle: string, f: () => HTMLCanvasElement) => { let c = garde.get(cle); if (!c) garde.set(cle, (c = f())); return c; };

/** Un cumulus vu de côté, ou une bouffée de fumée si `rond`. `feu` : éclairée par les moteurs. */
export function nuage(i: number, rond = false, feu = false) {
  return une(`n${i}${rond}${feu}`, () => {
    const [w, h] = rond ? [112, 112] : [400, 200];
    const [c, g] = toile(w, h);
    const im = g.createImageData(w, h);
    const s = i * 13 + (rond ? 5 : 0);
    const dens = (x: number, y: number) => {
      const [u, v] = [(x / w) * 2 - 1, (y / h) * 2 - 1];
      const bord = rond ? Math.hypot(u, v) * 1.04 : Math.hypot(u * 1.08, v > 0.2 ? v * 1.9 - 0.18 : v * 1.1);
      return bord >= 1 ? 0 : Math.max(0, Math.min(1, (fbm((x / h) * 3.6, (y / h) * 3.6, s, 6) * 1.9 - 0.32 - bord * bord * 0.95) * (rond ? 2.1 : 3.2))) * Math.min(1, (1 - bord) * 5);
    };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = dens(x, y);
      const o = (y * w + x) * 4;
      if (!d) continue;
      // L'ombre vient de l'épaisseur traversée vers le haut.
      let e = 0;
      const p = h / 26;
      for (let k = 1; k <= 4; k++) e += y - k * p > 0 ? dens(x + k * p * 0.5, y - k * p) : 0;
      const l = Math.exp(-e * 0.34);
      const t = feu ? [226 + 29 * l, 176 + 60 * l, 138 + 86 * l] : [176 + 79 * l, 187 + 67 * l, 203 + 51 * l];
      im.data[o] = t[0]; im.data[o + 1] = t[1]; im.data[o + 2] = t[2]; im.data[o + 3] = 255 * doux(d) * (rond ? 0.85 : 0.94);
    }
    g.putImageData(im, 0, 0);
    return c;
  });
}
const urls: Record<number, string> = {};
export const nuageURL = (i: number) => (urls[i] ??= nuage(i).toDataURL('image/webp', 0.9));
/** La plaine autour du pas de tir, déjà en perspective. `sec` : la steppe de Baïkonour. Sinon la côte de Floride ou de Guyane. */
export function plaine(sec: boolean) {
  return une(`p${sec}`, () => {
    const [w, h] = [640, 170];
    const [c, g] = toile(w, h);
    const im = g.createImageData(w, h);
    const [A, B, C] = sec ? [[164, 146, 108], [122, 112, 78], [190, 172, 134]] : [[72, 92, 58], [44, 66, 42], [138, 132, 98]];
    const air = [176, 196, 212];
    for (let y = 0; y < h; y++) {
      const z = 1 / (y / h + 0.028);
      for (let x = 0; x < w; x++) {
        const X = ((x - w / 2) / h) * z;
        const n = fbm(X * 1.7 + 40, z * 2.4, 3, 5);
        const f = fbm(X * 9, z * 11, 9, 3);
        const k = Math.max(0, Math.min(1, (n - 0.34) * 2.8));
        const b = Math.max(0, Math.min(1, (fbm(X * 0.9 + 9, z * 0.8, 21, 4) - 0.5) * 6));
        const v = 0.72 + f * 0.62;
        const o = (y * w + x) * 4;
        const br = Math.exp(-(y / h) * 7) * 0.86;
        for (let q = 0; q < 3; q++) { const t = ((A[q] * (1 - k) + B[q] * k) * (1 - b * 0.55) + C[q] * b * 0.55) * v; im.data[o + q] = t * (1 - br) + air[q] * br; }
        im.data[o + 3] = 255;
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  });
}
/** La couche de nuages vue de très haut, écrasée vers l'horizon. */
export function couche() {
  return une('couche', () => {
    const [w, h] = [1500, 170];
    const [c, g] = toile(w, h);
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const z = 1 / (y / h + 0.05);
      for (let x = 0; x < w; x++) {
        const X = (x / h) * (1.2 + z * 0.5);
        const gros = fbm(X * 0.55 + 3, z * 0.75, 31, 3);
        const d = Math.max(0, Math.min(1, (fbm(X * 1.9, z * 2.6, 17, 5) * 0.75 + gros * 0.55 - 0.63) * 5));
        const o = (y * w + x) * 4;
        const l = 0.8 + 0.2 * d;
        im.data[o] = 250 * l; im.data[o + 1] = 252 * l; im.data[o + 2] = 255; im.data[o + 3] = 235 * doux(d) * Math.min(1, 0.35 + (y / h) * 3);
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  });
}
/** Le pas de tir vu de quelques centaines de mètres : la mer au loin, la plaine, le béton, la tour et ses paratonnerres. */
export function pasDeTir(g: CanvasRenderingContext2D, W: number, H: number, gy: number, z: number, large: number, haut: number, sec: boolean, feu: number, ouvert: boolean) {
  const yh = gy - H * 0.05;
  if (!sec) { const m = g.createLinearGradient(0, yh, 0, gy); m.addColorStop(0, '#a9c2d2'); m.addColorStop(1, '#5d86a0'); g.fillStyle = m; g.fillRect(0, yh, W, H * 0.03); }
  g.drawImage(plaine(sec), 0, yh + (sec ? 0 : H * 0.022), W, H * 0.62);
  if (gy + H * 0.5 < H) { g.fillStyle = '#23291f'; g.fillRect(0, gy + H * 0.5, W, H); }
  // La brume fond l'horizon dans le ciel.
  const b = g.createLinearGradient(0, yh - H * 0.05, 0, yh + H * 0.09); b.addColorStop(0, 'rgb(206 222 234 / 0)'); b.addColorStop(0.36, 'rgb(212 226 236 / .85)'); b.addColorStop(1, 'rgb(206 222 234 / 0)');
  g.fillStyle = b; g.fillRect(0, yh - H * 0.05, W, H * 0.14);
  // Socle de béton, en perspective, et sa tranchée.
  const cx = W / 2;
  const [p, q] = [30 * z, 58 * z];
  const s = g.createLinearGradient(0, gy - 3 * z, 0, gy + 15 * z); s.addColorStop(0, '#b3b1aa'); s.addColorStop(1, '#6f6d68');
  g.fillStyle = s; g.beginPath(); g.moveTo(cx - p, gy - 3 * z); g.lineTo(cx + p, gy - 3 * z); g.lineTo(cx + q, gy + 13 * z); g.lineTo(cx - q, gy + 13 * z); g.fill();
  g.fillStyle = '#4b4a47'; g.fillRect(cx - q, gy + 13 * z, 2 * q, 3.4 * z);
  g.fillStyle = '#26262a'; g.beginPath(); g.moveTo(cx - 5 * z, gy); g.lineTo(cx + 5 * z, gy); g.lineTo(cx + 10 * z, gy + 13 * z); g.lineTo(cx - 10 * z, gy + 13 * z); g.fill();
  if (feu > 0) { g.globalCompositeOperation = 'lighter'; const l = g.createRadialGradient(cx, gy, 0, cx, gy, 80 * z); l.addColorStop(0, `rgb(255 190 110 / ${0.75 * feu})`); l.addColorStop(0.3, `rgb(255 140 60 / ${0.26 * feu})`); l.addColorStop(1, 'rgb(255 120 40 / 0)'); g.save(); g.scale(1, 0.4); g.translate(0, gy * 1.5); g.fillStyle = l; g.fillRect(cx - 90 * z, gy - 90 * z, 180 * z, 180 * z); g.restore(); g.globalCompositeOperation = 'source-over'; }
  // Paratonnerres.
  for (const k of [-1, 1]) { const x = cx + k * 46 * z; const m = g.createLinearGradient(x - z, 0, x + z, 0); m.addColorStop(0, '#dfe3e6'); m.addColorStop(1, '#767d84'); g.fillStyle = m; g.beginPath(); g.moveTo(x - 0.9 * z, gy + 3 * z); g.lineTo(x + 0.9 * z, gy + 3 * z); g.lineTo(x + 0.25 * z, gy - haut * 1.3 * z); g.lineTo(x - 0.25 * z, gy - haut * 1.3 * z); g.fill(); }
  // Tour : quatre montants, des paliers, des croisillons, et les bras qui s'écartent.
  const [tx, th, tw] = [cx - large * z, haut * 1.1 * z, 9 * z];
  const n = Math.max(6, Math.round(haut / 6));
  g.lineCap = 'butt';
  for (const [dx, c] of [[-1.6 * z, '#565c63'], [0, '#8d959c']] as const) {
    g.strokeStyle = c; g.lineWidth = Math.max(0.7, 0.34 * z); g.beginPath();
    for (let i = 0; i < n; i++) { const [y0, y1] = [gy - (th * i) / n, gy - (th * (i + 1)) / n]; g.moveTo(tx + dx, y0); g.lineTo(tx + dx - tw, y1); g.moveTo(tx + dx - tw, y0); g.lineTo(tx + dx, y1); }
    g.stroke();
    g.lineWidth = Math.max(1, 0.7 * z); g.beginPath(); for (const x of [tx + dx, tx + dx - tw]) { g.moveTo(x, gy); g.lineTo(x, gy - th); } g.stroke();
  }
  for (let i = 1; i <= n; i++) { const y = gy - (th * i) / n; g.fillStyle = i % 2 ? '#a5adb4' : '#7c848b'; g.fillRect(tx - tw - 1.8 * z, y, tw + 2.4 * z, Math.max(1, 0.55 * z)); }
  for (const k of [0.4, 0.62, 0.84]) { const y = gy - haut * k * z; const L = (cx - tx) * (ouvert ? 0.34 : 0.8); g.fillStyle = '#6b7279'; g.fillRect(tx, y, L, 1.5 * z); g.fillStyle = '#c3cad0'; g.fillRect(tx, y, L, 0.45 * z); }
  g.fillStyle = '#ff5a45'; g.beginPath(); g.arc(tx - tw / 2, gy - th - 1.2 * z, Math.max(1.4, 0.6 * z), 0, 7); g.fill();
}
