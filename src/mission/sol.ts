import { srcOf } from '../components/Astro';
import { DISC } from '../lib/photos';
import { panorama } from '../lib/paysage';
import { pic } from './carte';
import { ciel } from './ciel';
import { nuage } from './nuage';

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
  if (moon || km > 40) ciel(g, W, H, moon ? 'carene' : 'sagittaire', moon ? 0.9 : Math.min(1, (km - 40) / 40));
  // Le sol en relief, prêt bien avant qu'on y arrive.
  const vue = panorama(moon ? 'lune' : 'mars');
  const pres = vue ? Math.max(0, Math.min(1, (1.5 - km) / 1.1)) : 0;
  // Le monde, en vraie photo, tant que l'on est haut.
  const id = moon ? 'lune' : 'mars';
  const [R, gy] = [H * (1.5 + low * 5), H * (0.62 + 0.2 * low)];
  const im = pic(`${id}hd`, srcOf(id, 3840));
  const D = DISC[id];
  g.save(); g.beginPath(); g.arc(W / 2, gy + R, R, 0, 7); g.clip();
  const base = g.createLinearGradient(0, gy, 0, H); base.addColorStop(0, moon ? '#8b8a88' : '#b9764a'); base.addColorStop(1, moon ? '#3a3a3a' : '#5e3220'); g.fillStyle = base; g.fillRect(0, gy - 2, W, H);
  if (im && low < 0.8) { const z = (R * (moon ? 1 : 1.035)) / (D[2] * im.naturalWidth); g.save(); g.globalAlpha = Math.min(1, (0.8 - low) * 3); g.translate(W / 2, gy + R); g.rotate(moon ? 0 : -0.8); g.drawImage(im, -D[0] * im.naturalWidth * z, -D[1] * im.naturalHeight * z, im.naturalWidth * z, im.naturalHeight * z); g.restore(); }
  // Cratères et pierres, qui défilent en perspective près du sol.
  if (low > 0.45 && pres < 1) {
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
  // L'air de Mars : une fine couche claire qui épouse la courbe du globe.
  if (!moon && pres < 1) { const e = H * 0.1; const h = g.createRadialGradient(W / 2, gy + R, R - e * 0.5, W / 2, gy + R, R + e); h.addColorStop(0, 'rgb(226 160 112 / 0)'); h.addColorStop(0.33, 'rgb(240 190 146 / .55)'); h.addColorStop(0.5, 'rgb(226 160 112 / .22)'); h.addColorStop(1, 'rgb(210 140 96 / 0)'); g.fillStyle = h; g.fillRect(0, 0, W, H); }
  if (vue && pres > 0) { const ih = Math.max(W * (560 / 900), H * 1.1) * (1.02 + 0.16 * Math.max(0, 1 - km)); const iw = (ih * 900) / 560; g.globalAlpha = pres; g.drawImage(vue, (W - iw) / 2, gy - 0.76 * ih, iw, ih); g.globalAlpha = 1; }
  const fall = km < 0.05 ? 1 - Math.max(0, km - 0.0008) / 0.05 : 0;
  const u = Math.min(H / 380, 1.3);
  // Sous parachute, tout descend un peu dans le cadre pour garder la voile entière à l'image.
  const haut = H * (!moon && stage === 1 ? 0.47 : 0.36);
  const [x, y] = [W / 2 + Math.sin(t * 0.9) * 3, haut + fall * (gy + (H - gy) * 0.56 - (moon ? 45 : 67) * u - haut)];
  // Les fusées soulèvent la poussière dans les derniers mètres.
  if (km < 0.03 && stage > 1) for (let i = 0; i < 12; i++) { const k = i % 2 ? 1 : -1; const f = (t * 0.5 + i * 0.083) % 1; const r = 26 * u * (0.7 + f * 2.2); g.globalAlpha = (1 - f) * 0.5 * Math.min(1, (0.03 - km) / 0.02) * (end === null ? 1 : 0.35); g.drawImage(nuage(i % 4, true, !moon), x + k * (14 + f * 150) * u - r, gy + (H - gy) * 0.5 - r * 0.55, 2 * r, r * 1.1); }
  g.globalAlpha = 1;
  g.save(); g.translate(x, y); g.scale(u, u);
  if (end === false && km < 0.01) { for (let i = 0; i < 26; i++) { const a = -i * 0.123; const r = 22 + ((i * 7) % 26); g.globalAlpha = 0.62; g.drawImage(nuage(i % 4, true, !moon), Math.cos(a) * (18 + ((i * 37) % 80)) - r, (moon ? 40 : 60) + Math.sin(a) * ((i * 23) % 80) - r, 2 * r, 2 * r); } g.globalAlpha = 1; g.restore(); return; }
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
    } else { const f = g.createRadialGradient(0, 16, 4, 0, 6, 74); f.addColorStop(0, '#fff2d8'); f.addColorStop(0.25, '#ffb469cc'); f.addColorStop(1, 'rgb(255 90 40 / 0)'); g.fillStyle = f; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { g.globalAlpha = 0.34; g.beginPath(); g.ellipse(0, 10 - i * 9, 46 - i * 5, 30 + i * 15, 0, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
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
