import { useEffect, useRef, type ReactNode } from 'react';
import { BUILDS, crew, type Build } from '../lib/base';

const [GW, GH] = [1200, 420];
let ground: HTMLCanvasElement | null = null;
/** Sol martien calculé une seule fois : bruit fractal, dunes, cratères, puis lumière rasante venue du nord-ouest. */
function terrain() {
  if (ground) return ground;
  const c = document.createElement('canvas'); c.width = GW; c.height = GH;
  const g = c.getContext('2d')!;
  const hash = (x: number, y: number) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x: number, y: number) => { const i = Math.floor(x); const j = Math.floor(y); const u = x - i; const v = y - j; const a = u * u * (3 - 2 * u); const b = v * v * (3 - 2 * v); const p = hash(i, j); const q = hash(i + 1, j); const r = hash(i, j + 1); const s = hash(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b; };
  const fbm = (x: number, y: number, n: number) => { let s = 0; let k = 0.5; for (let i = 0; i < n; i++) { s += k * noise(x, y); x = x * 2.03 + 11; y = y * 2.03 + 5; k *= 0.5; } return s; };
  const holes: [number, number, number][] = [[130, 95, 62], [1080, 300, 78], [960, 70, 26], [240, 330, 34], [60, 300, 14], [880, 370, 17], [1010, 180, 12], [330, 60, 13], [820, 60, 9], [180, 210, 10], [1150, 120, 20], [900, 240, 7], [290, 260, 6]];
  for (let i = 0; i < 60; i++) holes.push([hash(i, 3) * GW, hash(i, 9) * GH, 1.5 + hash(i, 5) ** 3 * 6]);
  const H = new Float32Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const w = fbm(x / 130, y / 130, 4);
    let h = w * 30 + fbm(x / 22, y / 22, 4) * 5 + hash(x, y) * 0.5;
    // Dunes : seulement dans les creux, pliées par le relief.
    const d = Math.max(0, Math.min(1, (0.47 - w) * 7));
    if (d > 0) h += d * 2.6 * Math.abs(Math.sin((x * 0.55 + y * 0.28) / 3.1 + w * 34 + noise(x / 30, y / 30) * 4));
    H[y * GW + x] = h;
  }
  for (const [cx, cy, r] of holes) for (let y = Math.max(0, Math.floor(cy - r * 2.4)); y < Math.min(GH, cy + r * 2.4); y++) for (let x = Math.max(0, Math.floor(cx - r * 2.4)); x < Math.min(GW, cx + r * 2.4); x++) {
    const t = Math.hypot(x - cx, y - cy) / (r * (0.94 + 0.12 * noise(x / 9, y / 9)));
    const k = Math.min(12, r * 0.42);
    H[y * GW + x] += t < 1 ? k * (Math.max(-0.75, t ** 2.4 * 1.75 - 1.05) + 0.02) : k * 0.72 * Math.exp(-(t - 1) * 4.4);
  }
  const im = g.createImageData(GW, GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    const dx = H[y * GW + Math.min(GW - 1, x + 1)] - H[y * GW + Math.max(0, x - 1)];
    const dy = H[Math.min(GH - 1, y + 1) * GW + x] - H[Math.max(0, y - 1) * GW + x];
    const l = Math.max(0.1, Math.min(1.75, (0.62 + dx * 0.42 + dy * 0.36) / Math.sqrt(1 + (dx * dx + dy * dy) * 0.12)));
    const m = fbm(x / 70 + 40, y / 70, 3);
    const o = i * 4;
    im.data[o] = (128 + m * 44) * l * 0.92; im.data[o + 1] = (72 + m * 34) * l * 0.9; im.data[o + 2] = (42 + m * 26) * (0.18 + l * 0.76); im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return (ground = c);
}
const AT: Record<Build, [number, number]> = { dome: [500, 206], serre: [606, 112], labo: [398, 112], solaire: [664, 206], mine: [612, 306], atelier: [396, 306], antenne: [322, 208], piste: [504, 326] };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** La base vue d'orbite, comme sur une image de la sonde MRO. Chaque installation s'étend avec son niveau. */
export function Site({ b }: { b: Record<string, number> }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const c = cv.current!; const id = window.setTimeout(() => { c.width = GW; c.height = GH; c.getContext('2d')!.drawImage(terrain(), 0, 0); c.style.opacity = '1'; }, 30); return () => window.clearTimeout(id); }, []);
  const n = (k: Build) => b[k] ?? 0;
  const lit = (d: string, h = 6) => <path d={d} transform={`translate(${h} ${h * 0.86})`} fill="#1a0904" opacity=".62" />;
  const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;
  const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
  const art: Record<Build, ReactNode> = {
    dome: <>{range(n('dome')).map((i) => { const a = -2.2 + i * 1.256; const x = Math.cos(a) * 42; const y = Math.sin(a) * 36; return <g key={i}>{lit(disc(x, y, 9), 4)}<path d={`M0 0L${x} ${y}`} stroke="#cfc3b4" strokeWidth="5" /><circle cx={x} cy={y} r="9" fill="url(#s-dom)" /></g>; })}{lit(disc(0, 0, 25), 10)}<circle r="25" fill="url(#s-dom)" /><path d="M-25 0h50M0-25v50M-17.700-17.700l35.400 35.400M17.700-17.700l-35.400 35.400" stroke="#6d5f52" strokeWidth=".7" opacity=".7" /><circle r="15" fill="none" stroke="#6d5f52" strokeWidth=".7" opacity=".7" /><circle r="4" fill="#ffd9a0" /></>,
    serre: <>{range(n('serre')).map((i) => { const y = -26 + i * 13; return <g key={i}>{lit(`M-34 ${y}h68v9h-68z`, 4)}<rect x="-34" y={y} width="68" height="9" rx="4.500" fill="url(#s-ser)" /><path d={`M-28 ${y + 3}h56M-28 ${y + 6}h56`} stroke="#4f8a3d" strokeWidth="1.300" strokeDasharray="3 2" opacity=".85" /></g>; })}</>,
    labo: <>{range(n('labo')).map((i) => { const x = [0, -22, 22, -22, 22][i]; const y = [0, -14, -14, 14, 14][i]; const d = `M${x - 11} ${y}l5.500-9.500h11l5.500 9.500-5.500 9.500h-11z`; return <g key={i}>{lit(d, 6)}<path d={d} fill="url(#s-toi)" stroke="#7d7268" strokeWidth=".6" /><circle cx={x} cy={y} r="2.600" fill="#8fd0dc" /></g>; })}</>,
    solaire: <>{range(n('solaire')).map((i) => { const y = -34 + i * 15; return <g key={i}>{lit(box(-32, y, 78, 9), 3)}{range(6).map((k) => <rect key={k} x={-32 + k * 13.200} y={y} width="12" height="9" fill="url(#s-pan)" stroke="#9fb3cf" strokeWidth=".4" />)}</g>; })}</>,
    mine: <>{range(n('mine')).map((i) => { const x = -30 + i * 15; const y = i % 2 ? 12 : -8; return <g key={i}><ellipse cx={x} cy={y} rx="7.500" ry="6" fill="#2a130a" /><ellipse cx={x + 1} cy={y + 1} rx="5.500" ry="4" fill="#cfe6ee" opacity=".9" /></g>; })}{lit(box(-10, -32, 20, 14), 9)}<path d={box(-10, -32, 20, 14)} fill="url(#s-toi)" /><path d="M-10-32l20 14M10-32l-20 14" stroke="#4d453d" /><path d="M0-18Q-20-30-60-70" stroke="#b9aea0" strokeWidth="1.600" fill="none" /></>,
    atelier: <>{range(n('atelier')).map((i) => { const x = -34 + (i % 3) * 24; const y = i > 2 ? 6 : -20; return <g key={i}>{lit(box(x, y, 21, 22), 7)}<path d={box(x, y, 21, 22)} fill="url(#s-toi)" /><path d={`M${x + 10.500} ${y}v22`} stroke="#5e554c" /><path d={box(x + 10.500, y, 10.500, 22)} fill="#000" opacity=".22" /></g>; })}</>,
    antenne: <>{range(n('antenne')).map((i) => { const [x, y, r] = [[0, 0, 15], [-28, -16, 8], [-26, 14, 8], [2, -32, 8], [4, 32, 8]][i]; return <g key={i}>{lit(disc(x, y, r), 8)}<circle cx={x} cy={y} r={r} fill="url(#s-ant)" /><path d={`M${x} ${y}l${r * 0.8} ${-r * 0.5}M${x} ${y}l${-r * 0.7} ${-r * 0.5}M${x} ${y}l0 ${r * 0.8}`} stroke="#5c554e" strokeWidth=".7" /><circle cx={x} cy={y} r="1.800" fill="#fff" /></g>; })}</>,
    piste: <><circle r="33" fill="url(#s-brul)" /><circle r={15 + n('piste') * 1.600} fill="#6b625a" /><circle r={15 + n('piste') * 1.600} fill="none" stroke="#e6ddcf" strokeWidth="1.500" /><circle r="9" fill="none" stroke="#e6ddcf" strokeWidth="1" strokeDasharray="4 3" />{n('piste') > 1 && <>{lit(disc(0, 0, 6), 17)}<path d="M-9-9l18 18M9-9l-18 18" stroke="#d8d2ca" strokeWidth="2" /><circle r="6.500" fill="url(#s-dom)" /></>}</>,
  };
  const some = BUILDS.some((x) => n(x.id));
  const cars = Math.min(5, Math.ceil(crew() / 5));
  return (
    <div className="absolute inset-0 bg-[#3a1c0f]">
      <canvas ref={cv} className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-700" aria-hidden />
      <svg viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id="s-dom" cx=".34" cy=".32" r=".8"><stop offset="0" stopColor="#fff8ec" /><stop offset=".5" stopColor="#cdbfac" /><stop offset="1" stopColor="#5d4a3b" /></radialGradient>
          <radialGradient id="s-ant" cx=".66" cy=".66" r=".85"><stop offset="0" stopColor="#f7f1e6" /><stop offset=".6" stopColor="#a89c8d" /><stop offset="1" stopColor="#57493d" /></radialGradient>
          <linearGradient id="s-ser" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0f6e2" /><stop offset=".45" stopColor="#a9c79a" /><stop offset="1" stopColor="#3f4a30" /></linearGradient>
          <linearGradient id="s-toi" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9dfd1" /><stop offset="1" stopColor="#8f8274" /></linearGradient>
          <linearGradient id="s-pan" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a6da8" /><stop offset=".5" stopColor="#1c3159" /><stop offset="1" stopColor="#0f1c36" /></linearGradient>
          <radialGradient id="s-brul"><stop offset="0" stopColor="#1c0d07" stopOpacity=".9" /><stop offset=".6" stopColor="#2a140b" stopOpacity=".5" /><stop offset="1" stopColor="#2a140b" stopOpacity="0" /></radialGradient>
          <filter id="s-flou"><feGaussianBlur stdDeviation=".8" /></filter>
        </defs>
        {some && BUILDS.filter((x) => n(x.id) && x.id !== 'dome').map((x) => { const [px, py] = AT[x.id]; const [cx, cy] = AT.dome; const d = `M${cx} ${cy}Q${(px + cx) / 2 + (py - cy) * 0.12} ${(py + cy) / 2 - (px - cx) * 0.12} ${px} ${py}`; return <g key={x.id} fill="none" filter="url(#s-flou)"><path d={d} stroke="#d59a6c" strokeWidth="6" opacity=".35" /><path d={d} stroke="#4a2212" strokeWidth="6" strokeDasharray="1 2" opacity=".35" /></g>; })}
        {range(cars).map((i) => { const [px, py] = AT[(['mine', 'solaire', 'piste', 'atelier', 'antenne'] as Build[])[i]]; const [cx, cy] = AT.dome; const d = `M${cx} ${cy}Q${(px + cx) / 2 + (py - cy) * 0.12} ${(py + cy) / 2 - (px - cx) * 0.12} ${px} ${py}`; return <g key={i}><path d="M-3-2h8v4h-8z" transform="translate(2 2)" fill="#1a0904" opacity=".6" /><path d="M-4-2.200h8v4.400h-8z" fill="#f4eee4" /><animateMotion path={d} dur={`${26 + i * 7}s`} repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0;0" keyTimes="0;.4;.5;.9;1" calcMode="linear" /></g>; })}
        {BUILDS.map((x) => { const [px, py] = AT[x.id]; return n(x.id) ? <g key={x.id} transform={`translate(${px} ${py})`} className="ap-pop">{art[x.id]}</g> : <circle key={x.id} cx={px} cy={py} r="25" fill="none" stroke="#fff" strokeWidth="1" strokeDasharray="4 5" opacity=".4" />; })}
        {BUILDS.map((x) => { const [px, py] = AT[x.id]; return <text key={x.id} x={px} y={py + (x.id === 'dome' ? 58 : 52)} textAnchor="middle" fontSize="12.500" fontWeight="600" fill="#fff" opacity={n(x.id) ? 1 : 0.62} style={{ paintOrder: 'stroke', stroke: 'rgb(20 8 3 / .75)', strokeWidth: 3 }}>{x.name}</text>; })}
      </svg>
    </div>
  );
}
