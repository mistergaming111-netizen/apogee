import { frappe } from './extraits';
import { audioCtx, efface, isMuted, noiseBuffer, piste } from './mixer';
import { choeur, cordes, cuivre, frotte, harpe, joue, nappe, peau } from './orchestre';

/** Les grands sons du jeu : ce qui explose, s'effondre, se pose et tourne. */
const ici = () => { const c = isMuted() ? null : audioCtx(); return c ? c.currentTime + 0.02 : null; };

/** Chute d'un astéroïde : un sifflement qui descend, un grondement qui monte, jusqu'au choc à `s` secondes. */
export function chute(s: number) {
  const t = ici(); const c = audioCtx(); if (t === null || !c) return () => undefined; const v = c.createGain(); v.gain.value = 0; v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(0.5, t + s); v.gain.setTargetAtTime(0, t + s, 0.03); v.connect(piste('sfx', 0, 0.3));
  const n = c.createBufferSource(); n.buffer = noiseBuffer(c); n.loop = true; const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(240, t); b.frequency.exponentialRampToValueAtTime(2600, t + s); n.connect(b).connect(v); const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(170, t + s); const g = c.createGain(); g.gain.value = 0.06; o.connect(g).connect(v); n.start(t); o.start(t); n.stop(t + s + 0.4); o.stop(t + s + 0.4); return () => v.gain.setTargetAtTime(0, c.currentTime, 0.05);
}
/** Explosion : claquement, coup dans la poitrine, long roulement, puis les gravats. `k` va de 0 (petite) à 1 (fin du monde). */
export function explosion(k: number, vide = false) {
  const t = ici(); if (t === null) return; const g = 0.45 + k * 0.4; const d = 1.6 + k * 5.5; efface(1.2 + d * 0.5, 0.18);
  if (!vide) { frotte(t, 0.09, 0.5 * g, 'highpass', 1800, 0.5, 0, 'sfx', 900, 0.3, 0.001); frotte(t, 0.5, 0.7 * g, 'lowpass', 1800, 0.5, 0, 'sfx', 160, 0.3, 0.002); }
  peau(t, 46 - k * 16, 0.95 * g, 0.9 + k * 1.6, 3.2, 0, 'sfx', 0.25); peau(t + 0.12 + k * 0.1, 33, 0.6 * g, 1.6 + k * 2, 1.8, 0, 'sfx', 0.35); frotte(t + 0.05, d, 0.62 * g, 'lowpass', 340 + k * 160, 0.6, -0.35, 'sfx', 46, 0.45, 0.12); frotte(t + 0.22, d * 1.15, 0.5 * g, 'lowpass', 210, 0.6, 0.4, 'sfx', 40, 0.5, 0.4);
  if (vide) return; for (let i = 0; i < 10 + k * 22; i++) { const q = 0.5 + Math.random() ** 1.6 * d * 0.8; frotte(t + q, 0.05 + Math.random() * 0.09, 0.05 * g * (1 - q / d / 1.2), 'bandpass', 380 + Math.random() * 2400, 2.5, Math.random() * 1.8 - 0.9, 'sfx', 300, 0.25); }
}
/** L'onde de choc arrive : une porte qui claque, puis les vitres. */
export function onde(vitres: boolean) { const t = ici(); if (t === null) return; peau(t, 52, 0.5, 0.5, 2.2, 0, 'sfx', 0.4); frotte(t, 1.8, 0.3, 'lowpass', 700, 0.5, 0, 'sfx', 90, 0.4, 0.01); if (vitres) for (let i = 0; i < 26; i++) joue({ f: 2100 + Math.random() * 5200, t: t + 0.06 + Math.random() ** 2 * 1.3, d: 0.05 + Math.random() * 0.22, g: 0.016, onde: 'sine', pan: Math.random() * 1.8 - 0.9, a: 0.001, r: 0.05, echo: 0.4, bus: 'sfx' }); }
/** Deux astres se heurtent dans le vide : seulement le grave, et la matière qui se tord. `m` en masses solaires. */
export function heurt(m: number) { const t = ici(); if (t === null) return; const k = Math.max(0, Math.min(1, (Math.log10(Math.max(1e-7, m)) + 7) / 8)); explosion(0.1 + k * 0.6, true); joue({ f: 180 - k * 110, t, d: 0.9 + k, g: 0.09, onde: 'corde', a: 0.01, r: 0.6, filtre: [1400, 900, 90], voix: [-20, 0, 24], large: 0.8, echo: 0.8, bus: 'sfx' }); }
/** Un astre déchiré par la marée : une plainte qui s'étire et s'émiette. */
export function dechire() { const t = ici(); const c = audioCtx(); if (t === null || !c) return; efface(2.4, 0.3); for (const [f, k] of [[210, 0.05], [214, 0.05], [316, 0.03]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.23, t + 3); const b = c.createBiquadFilter(); b.type = 'lowpass'; b.frequency.setValueAtTime(1900, t); b.frequency.exponentialRampToValueAtTime(120, t + 3); const v = c.createGain(); v.gain.value = 0; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(k, t + 0.35); v.gain.exponentialRampToValueAtTime(0.0001, t + 3.1); o.connect(b).connect(v).connect(piste('sfx', f === 210 ? -0.5 : 0.5, 0.7)); o.start(t); o.stop(t + 3.2); } for (let i = 0; i < 24; i++) frotte(t + 0.3 + Math.random() * 2.4, 0.06, 0.06, 'bandpass', 500 + Math.random() * 1800, 5, Math.random() * 1.6 - 0.8, 'sfx', 260, 0.6); peau(t, 40, 0.5, 1.6, 2, 0, 'sfx', 0.5); }
/** Passé l'horizon : tout glisse vers le grave, puis plus rien. */
export function avale() { const t = ici(); const c = audioCtx(); if (t === null || !c) return; efface(3, 0.1); const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(24, t + 2.2); const v = c.createGain(); v.gain.value = 0; v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(0.22, t + 1.5); v.gain.exponentialRampToValueAtTime(0.0001, t + 2.6); o.connect(v).connect(piste('sfx', 0, 0.5)); o.start(t); o.stop(t + 2.7); frotte(t, 2.2, 0.16, 'bandpass', 2400, 1.4, 0, 'sfx', 70, 0.5, 1.4); peau(t + 2.15, 30, 0.7, 1.6, 1.5, 0, 'sfx', 0.6); }
/** Supernova : l'étoile retient son souffle, le silence, puis tout part. */
export function supernova() { const t = ici(); if (t === null) return; explosion(1, true); for (const [m, p] of [[26, 0], [38, -0.4], [45, 0.4], [50, 0]] as const) nappe(m, t + 0.2, 9, 0.02 + p * 0); choeur(62, t + 0.6, 7, 0.03, -0.3); choeur(69, t + 1, 7, 0.022, 0.3); frotte(t, 5, 0.22, 'bandpass', 5200, 0.7, 0, 'sfx', 240, 0.8, 0.02); }
/** Une étape de la vie d'une étoile s'ouvre : un accord qui a sa couleur. */
export function etape(id: string) {
  const t = ici(); if (t === null) return; if (id === 'supernova') return supernova(); if (id === 'trou') { avale(); return; } const A: Record<string, number[]> = { nuage: [38, 50, 57], vie: [50, 57, 62, 66], sousgeante: [48, 55, 64], geante: [41, 48, 57, 60], helium: [45, 52, 61, 64], agb: [39, 46, 55, 58], nebuleuse: [50, 57, 64, 66, 73], naine: [62, 69, 76], bleue: [54, 61, 66, 73], super: [36, 43, 52, 55], loup: [40, 47, 53, 59], neutrons: [33, 45, 52] };
  (A[id] ?? A.vie).forEach((m, i) => cordes(m, t + i * 0.1, 4.2, 0.02, i % 2 ? 0.4 : -0.4)); if (id === 'nebuleuse' || id === 'naine') [74, 78, 81, 86, 90].forEach((m, i) => harpe(m, t + 0.3 + i * 0.13, 2.6, 0.03)); if (id === 'super' || id === 'geante') cuivre((A[id] ?? A.vie)[1], t + 0.2, 3, 0.022); if (id === 'neutrons') peau(t, 34, 0.5, 1.2, 2.4, 0, 'sfx', 0.6);
}
/** Pulsar : le vrai signal radio, un claquement à chaque tour. Les plus rapides deviennent une note. */
export function pulsar(tours: number) { const c = audioCtx(); if (!c) return () => undefined; let fin = false; let at = c.currentTime + 0.1; const id = window.setInterval(() => { if (c.state !== 'running' || isMuted()) { at = c.currentTime + 0.1; return; } if (at < c.currentTime) at = c.currentTime + 0.03; while (!fin && at < c.currentTime + 0.35) { frotte(at, Math.min(0.04, 0.35 / tours), 0.13, 'bandpass', 900, 1.6, 0, 'sfx', 420, 0.25, 0.001); peau(at, 70, 0.1, 0.05, 1.6, 0, 'sfx', 0.1); at += 1 / tours; } }, 120); return () => { fin = true; window.clearInterval(id); }; }
/** Les pieds se posent : le métal encaisse, la poussière retombe, les vannes se ferment. */
export function pose(v: number) { const t = ici(); if (t === null) return; peau(t, 58, 0.3 + Math.min(0.5, v * 0.15), 0.4, 2, 0, 'sfx', 0.12); [310, 472, 733].forEach((f, i) => joue({ f, t: t + i * 0.012, d: 0.35, g: 0.022, onde: 'sine', pan: i - 1, a: 0.002, r: 0.2, echo: 0.15, bus: 'sfx' })); frotte(t + 0.45, 1.3, 0.07, 'highpass', 2600, 0.7, 0.2, 'sfx', 5200, 0.1, 0.05); frotte(t + 1.5, 0.02, 0.1, 'bandpass', 1500, 3, -0.3, 'sfx'); }
/** Petite fusée d'attitude : un choc sourd contre la coque. */
export function jet(cote: number) { const t = ici(); if (t === null) return; frotte(t, 0.13, 0.11, 'bandpass', 420, 0.9, cote * 0.7, 'sfx', 260, 0.05, 0.004); peau(t, 88, 0.08, 0.08, 1.4, cote * 0.7, 'sfx', 0.05); }
/** Alarme de bord : deux tons qui alternent. */
export function alarme() { const t = ici(); if (t === null) return; for (let i = 0; i < 4; i++) joue({ f: i % 2 ? 750 : 1000, t: t + i * 0.13, d: 0.12, g: 0.07, onde: 'square', a: 0.004, r: 0.01, tenu: true, filtre: [2400, 2400, 2400], echo: 0.06, bus: 'sfx' }); }
/** Suspension et châssis d'un rover : un choc sourd enregistré, plus grave et plus ample quand la chute est rude, puis le rebond des amortisseurs. */
let dernierChoc = 0;
export function cogne(k: number) {
  const t = ici(); const c = audioCtx(); if (t === null || !c || t - dernierChoc < 0.14) return; dernierChoc = t; const f = Math.min(1, k / 5); const n = piste('sfx', 0, 0.02);
  if (!frappe(c, 'choc', n, 0.16 + 0.5 * f, 1.12 - 0.34 * f + Math.random() * 0.08, 500 + 1500 * f)) { peau(t, 62, Math.min(0.35, 0.08 + k * 0.07), 0.2, 1.6, 0, 'sfx', 0.02); return; }
  if (f > 0.25) window.setTimeout(() => frappe(c, 'choc', n, 0.12 * f, 1.35, 700), 170);
}
/** Un décollage qui remplit la pièce : l'allumage, la montée, puis l'éloignement. */
export function decollage() { const t = ici(); if (t === null) return; efface(2.6, 0.35); frotte(t, 0.5, 0.35, 'bandpass', 900, 0.6, 0, 'sfx', 260, 0.2, 0.01); peau(t + 0.05, 40, 0.5, 1.1, 2.4, 0, 'sfx', 0.3); frotte(t + 0.12, 3.6, 0.55, 'lowpass', 1100, 0.5, -0.4, 'sfx', 120, 0.35, 0.5); frotte(t + 0.16, 3.9, 0.5, 'lowpass', 700, 0.5, 0.4, 'sfx', 80, 0.35, 0.7); for (let i = 0; i < 22; i++) frotte(t + 0.3 + Math.random() * 2.4, 0.03, 0.12 * Math.random(), 'bandpass', 500 + Math.random() * 900, 1.4, Math.random() * 1.4 - 0.7, 'sfx', 300, 0.2); }
