import { srcOf } from '../components/Astro';
import { DISC } from '../lib/photos';
import { pic } from './carte';

/** Paysage de la descente : le monde grossit, l'horizon s'aplatit, puis le sol arrive. */
export function sol(g: CanvasRenderingContext2D, W: number, H: number, km: number, stage: number, end: boolean | null, t: number, moon?: boolean) {
  const low = Math.max(0, Math.min(1, 1 - (Math.log10(km) + 1) / 2.8)); // 0 à 63 km et plus, 1 sous 100 m
  // Ciel.
  const sky = g.createLinearGradient(0, 0, 0, H);
  if (moon) { sky.addColorStop(0, '#000'); sky.addColorStop(1, '#05060a'); } else {
    const a = Math.min(1, Math.max(0, 1 - km / 70));
    sky.addColorStop(0, `rgb(${Math.round(8 + 120 * a * low)} ${Math.round(8 + 84 * a * low)} ${Math.round(12 + 58 * a * low)})`);
    sky.addColorStop(1, `rgb(${Math.round(60 + 148 * a)} ${Math.round(36 + 118 * a)} ${Math.round(28 + 82 * a)})`);
  }
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  if (moon || km > 40) { g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = (0.15 + ((i * 37) % 60) / 100) * (moon ? 1 : Math.min(1, (km - 40) / 40)); g.fillRect((Math.abs(Math.sin(i * 91.7)) * 997) % W, (Math.abs(Math.sin(i * 47.3)) * 787) % H, 1.2, 1.2); } g.globalAlpha = 1; }
  // Le monde, en vraie photo, tant que l'on est haut.
  const id = moon ? 'lune' : 'mars';
  const [R, gy] = [H * (1.5 + low * 5), H * (0.62 + 0.2 * low)];
  const im = pic(`${id}hd`, srcOf(id, 960));
  const D = DISC[id];
  g.save(); g.beginPath(); g.arc(W / 2, gy + R, R, 0, 7); g.clip();
  const base = g.createLinearGradient(0, gy, 0, H); base.addColorStop(0, moon ? '#8b8a88' : '#b9764a'); base.addColorStop(1, moon ? '#3a3a3a' : '#5e3220'); g.fillStyle = base; g.fillRect(0, gy - 2, W, H);
  if (im && low < 0.8) { const z = R / (D[2] * im.naturalWidth); g.globalAlpha = Math.min(1, (0.8 - low) * 3); g.drawImage(im, W / 2 - D[0] * im.naturalWidth * z, gy + R - D[1] * im.naturalHeight * z + R * 0.0, im.naturalWidth * z, im.naturalHeight * z); g.globalAlpha = 1; }
  // Cratères et pierres, qui défilent en perspective près du sol.
  if (low > 0.45) {
    g.globalAlpha = Math.min(1, (low - 0.45) * 2.4);
    for (let i = 0; i < 46; i++) {
      const d = ((i * 0.6180339) % 1) ** 2;
      const y = gy + 6 + (H - gy) * d * 1.02;
      const x = W / 2 + (((i * 0.7548) % 1) - 0.5) * W * (1.1 + d) * (0.55 + low * 0.6);
      const r = (3 + ((i * 13) % 17)) * (0.35 + d * 2.2) * (0.6 + low * 0.7);
      g.fillStyle = moon ? '#00000055' : '#3a1c1066'; g.beginPath(); g.ellipse(x, y, r, r * 0.3, 0, 0, 7); g.fill();
      g.strokeStyle = moon ? '#ffffff2e' : '#ffd9b02a'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y + r * 0.06, r, r * 0.3, 0, 0.2, Math.PI - 0.2); g.stroke();
    }
    g.globalAlpha = 1;
  }
  g.restore();
  if (!moon) { const h = g.createLinearGradient(0, gy - 40, 0, gy + 30); h.addColorStop(0, 'rgb(226 160 112 / 0)'); h.addColorStop(0.55, 'rgb(236 184 140 / .4)'); h.addColorStop(1, 'rgb(226 160 112 / 0)'); g.fillStyle = h; g.fillRect(0, gy - 40, W, 70); }
  const fall = km < 0.05 ? 1 - Math.max(0, km - 0.0008) / 0.05 : 0;
  const u = Math.min(H / 380, 1.3);
  const [x, y] = [W / 2 + Math.sin(t * 0.9) * 3, H * 0.36 + fall * (gy + (H - gy) * 0.42 - H * 0.36)];
  g.save(); g.translate(x, y); g.scale(u, u);
  if (end === false && km < 0.01) { for (let i = 0; i < 22; i++) { const a = -i * 0.15; g.fillStyle = moon ? '#a9a8a6' : '#c98a5c'; g.globalAlpha = 0.5; g.beginPath(); g.arc(Math.cos(a) * (20 + ((i * 37) % 70)), Math.sin(a) * ((i * 23) % 60), 7 + (i % 9), 0, 7); g.fill(); } g.globalAlpha = 1; g.restore(); return; }
  const jet = (jx: number, jy: number, L0: number, w: number) => { const l = L0 * (0.9 + Math.sin(t * 47 + jx) * 0.1); const f = g.createLinearGradient(0, jy, 0, jy + l); f.addColorStop(0, '#fff'); f.addColorStop(0.2, moon ? '#ffd9a8cc' : '#bfe0ffcc'); f.addColorStop(1, 'rgb(255 170 90 / 0)'); g.fillStyle = f; g.beginPath(); g.moveTo(jx - w * 0.35, jy); g.lineTo(jx + w * 0.35, jy); g.lineTo(jx + w, jy + l); g.lineTo(jx - w, jy + l); g.fill(); };
  if (moon) {
    // Module lunaire : étage de descente doré, cabine grise, quatre pieds.
    if (stage > 0 && end === null) jet(0, 26, 78, 13);
    g.rotate(stage === 1 ? 0.5 : 0);
    g.strokeStyle = '#c9a35a'; g.lineWidth = 3; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(k * 24, 6); g.lineTo(k * 46, 44); g.moveTo(k * 24, 22); g.lineTo(k * 42, 34); g.moveTo(k * 40, 45); g.lineTo(k * 53, 45); } g.stroke();
    const gold = g.createLinearGradient(-28, 0, 28, 0); gold.addColorStop(0, '#7d5a22'); gold.addColorStop(0.4, '#e3bb63'); gold.addColorStop(1, '#6b4a1a'); g.fillStyle = gold; g.fillRect(-28, 2, 56, 22);
    g.fillStyle = '#4a4d52'; g.beginPath(); g.moveTo(-9, 24); g.lineTo(9, 24); g.lineTo(13, 34); g.lineTo(-13, 34); g.fill();
    const gris = g.createLinearGradient(-24, 0, 24, 0); gris.addColorStop(0, '#6d7177'); gris.addColorStop(0.45, '#d3d6da'); gris.addColorStop(1, '#565a60'); g.fillStyle = gris; g.beginPath(); g.moveTo(-22, 2); g.lineTo(-26, -14); g.lineTo(-14, -32); g.lineTo(14, -32); g.lineTo(26, -14); g.lineTo(22, 2); g.fill();
    g.fillStyle = '#0c1016'; g.beginPath(); g.moveTo(-13, -20); g.lineTo(-4, -20); g.lineTo(-6, -11); g.fill(); g.beginPath(); g.moveTo(13, -20); g.lineTo(4, -20); g.lineTo(6, -11); g.fill();
  } else if (stage < 2) {
    if (stage === 1) {
      g.strokeStyle = '#ffffff70'; g.lineWidth = 0.8; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(0, -16); g.lineTo(i * 13, -104 - (16 - i * i) * 0.4); g.stroke(); }
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e7e4de' : '#d9722f'; g.beginPath(); g.moveTo(-56 + i * 14, -104); g.quadraticCurveTo(-42 + i * 10, -150, 0, -150); g.quadraticCurveTo(-28 + i * 10, -150, -42 + i * 14, -104); g.fill(); }
    } else { const f = g.createRadialGradient(0, 16, 4, 0, 6, 74); f.addColorStop(0, '#fff2d8'); f.addColorStop(0.25, '#ffb469cc'); f.addColorStop(1, 'rgb(255 90 40 / 0)'); g.fillStyle = f; g.beginPath(); g.ellipse(0, -12, 40, 74, 0, 0, 7); g.fill(); }
    // Capsule : cône et bouclier.
    const c = g.createLinearGradient(-30, 0, 30, 0); c.addColorStop(0, '#6f6a62'); c.addColorStop(0.45, '#ece7dc'); c.addColorStop(1, '#5d574f'); g.fillStyle = c; g.beginPath(); g.moveTo(-10, -20); g.lineTo(10, -20); g.lineTo(31, 6); g.lineTo(-31, 6); g.fill();
    g.fillStyle = '#4b3426'; g.beginPath(); g.moveTo(-31, 6); g.quadraticCurveTo(0, 30, 31, 6); g.fill();
  } else {
    // Grue volante : huit fusées, puis le robot descendu au bout des câbles.
    const drop = stage > 2 || end !== null ? 46 : 0;
    if (end === null) for (const k of [-1, 1]) { jet(k * 26, -2, 62, 7); jet(k * 19, -2, 52, 6); }
    g.fillStyle = '#c7cad0'; g.fillRect(-26, -16, 52, 11); g.fillStyle = '#d6a64b'; g.beginPath(); g.arc(-10, -17, 8, 0, 7); g.arc(10, -17, 8, 0, 7); g.fill();
    g.strokeStyle = '#fff9'; g.lineWidth = 1; if (drop) { g.beginPath(); for (const k of [-9, 0, 9]) { g.moveTo(k, -5); g.lineTo(k * 0.7, drop); } g.stroke(); }
    g.fillStyle = '#e9e6df'; g.fillRect(-17, drop, 34, 8); g.fillRect(8, drop - 14, 3, 14); g.fillRect(5, drop - 19, 11, 6); g.fillStyle = '#22252a'; for (const k of [-15, 0, 15]) { g.beginPath(); g.arc(k, drop + 14, 5.5, 0, 7); g.fill(); }
  }
  g.restore();
}
