import { attaque, coup } from './extraits';
import { audioCtx, isMuted, piste, voile } from './mixer';

/**
 * Bruits de pas. Un pas est un frottement de milliers de grains : on en calcule quelques-uns par sol, une fois pour toutes,
 * puis on les rejoue en variant un peu la hauteur, la force et le côté. Rien n'est accordé sur une note, donc rien ne résonne.
 * Sur la poudre, le sable et la roche, huit vrais pas enregistrés prennent le dessus ; le grain calculé ne garde que le poids du corps.
 */
export type Sol = 'poudre' | 'sable' | 'roche' | 'glace' | 'boue';
interface Grain { /** Grains entendus, et durée de chacun en ms. */ n: number; ms: number; /** Coupure des aigus, en Hz. */ clair: number; /** Part sourde : le poids du corps. */ corps: number; /** Instant où la pointe du pied quitte le sol, et longueur du bruit, en s. */ pointe: number; long: number; force: number }
const SOLS: Record<Sol, Grain> = {
  poudre: { n: 150, ms: 9, clair: 900, corps: 0.8, pointe: 0.13, long: 0.27, force: 0.85 },
  sable: { n: 260, ms: 5, clair: 2900, corps: 0.5, pointe: 0.14, long: 0.3, force: 0.8 },
  roche: { n: 70, ms: 4, clair: 2100, corps: 0.9, pointe: 0.12, long: 0.2, force: 0.8 },
  glace: { n: 95, ms: 4, clair: 3800, corps: 0.55, pointe: 0.12, long: 0.24, force: 0.65 },
  boue: { n: 110, ms: 16, clair: 700, corps: 0.9, pointe: 0.17, long: 0.33, force: 0.9 },
};
const [SR, VARIANTES] = [24000, 4];
const faits = new Map<Sol, AudioBuffer[]>();
function moule(g: Grain): AudioBuffer {
  const n = Math.floor(SR * g.long); const b = new AudioBuffer({ length: n, sampleRate: SR, numberOfChannels: 1 }); const d = b.getChannelData(0); const r = Math.random;
  // Le talon appuie, puis la pointe pousse : deux bosses de grains.
  for (let i = 0; i < g.n; i++) {
    const talon = r() < 0.62; const t = talon ? 0.012 + -Math.log(1 - r() * 0.98) * 0.026 : g.pointe + (r() + r() - 1) * 0.055; const l = Math.max(8, Math.floor((SR * g.ms * (0.5 + r())) / 1000)); const a = r() ** 2 * (talon ? 1 : 0.55); const o = Math.floor(Math.max(0.002, t) * SR);
    for (let k = 0; k < l && o + k < n; k++) d[o + k] += (r() * 2 - 1) * a * Math.sin((Math.PI * k) / l) ** 2;
  }
  // Deux filtres doux à la suite adoucissent les aigus ; le corps est un bruit très sourd, sans hauteur.
  const k = 1 - Math.exp((-2 * Math.PI * g.clair) / SR); const s = 1 - Math.exp((-2 * Math.PI * 85) / SR); let [y1, y2, s1, s2, max] = [0, 0, 0, 0, 1e-6];
  let crete = 1e-6; const sourd = new Float32Array(n); for (let i = 0; i < n; i++) { s1 += (r() * 2 - 1 - s1) * s; s2 += (s1 - s2) * s; const t = i / SR; sourd[i] = s2 * Math.min(1, t / 0.012) * Math.exp(-t * 26); crete = Math.max(crete, Math.abs(sourd[i])); }
  let fin = 1e-6; for (let i = 0; i < n; i++) { y1 += (d[i] - y1) * k; y2 += (y1 - y2) * k; d[i] = y2; fin = Math.max(fin, Math.abs(y2)); }
  for (let i = 0; i < n; i++) { d[i] = d[i] / fin + (sourd[i] / crete) * g.corps; max = Math.max(max, Math.abs(d[i])); }
  // Début et fin en fondu : jamais de clic.
  const [e, f] = [SR * 0.005, SR * 0.05]; for (let i = 0; i < n; i++) d[i] *= (0.9 / max) * Math.min(1, i / e) * Math.min(1, (n - 1 - i) / f);
  return b;
}
const moules = (s: Sol) => { let l = faits.get(s); if (!l) { l = Array.from({ length: VARIANTES }, () => moule(SOLS[s])); faits.set(s, l); } return l; };
/** Prépare un sol à l'avance, pour que le premier pas ne coûte rien. */
export const prepare = (s: Sol) => { if (typeof AudioBuffer !== 'undefined') moules(s); };

/** Cases du fichier de vrais pas : huit pas, un toutes les demi-secondes. Pour chaque sol : force, allure de lecture. */
const [CASES, CASE] = [8, 0.5]; const REELS: Partial<Record<Sol, [number, number]>> = { poudre: [0.75, 0.82], sable: [0.9, 1], roche: [0.8, 1.16] }; let case0 = -1;
const enCours = new Set<GainNode>(); let quand = 0; let dernier = -1;
function frappe(sol: Sol, cote: number, air: boolean, force: number, vite: number, t: number, sec = 1) {
  const c = audioCtx()!; const l = moules(sol); let i = Math.floor(Math.random() * VARIANTES); if (i === dernier) i = (i + 1) % VARIANTES; dernier = i;
  const s = c.createBufferSource(); s.buffer = l[i]; s.playbackRate.value = vite * (0.93 + Math.random() * 0.14);
  // Sans air, le son ne passe que par la botte et la combinaison : il ne reste que le sourd.
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = (air ? 5200 : 520) * (0.9 + Math.random() * 0.2) * sec;
  const vrai = REELS[sol]; const b = vrai ? coup(c, 'pas') : null; if (vrai && b) {
    let i = Math.floor(Math.random() * CASES); if (i === case0) i = (i + 1) % CASES; case0 = i; const n = c.createBufferSource(); n.buffer = b; n.playbackRate.value = vrai[1] * vite * (0.94 + Math.random() * 0.12); const nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.Q.value = 0.4; nf.frequency.value = (air ? 7000 : 1500) * sec; const ng = c.createGain(); ng.gain.value = vrai[0] * force * (0.85 + Math.random() * 0.3) * (air ? 1 : 1.7);
    n.connect(nf).connect(ng).connect(piste('sfx', cote * 0.16, 0.02)); enCours.add(ng); n.onended = () => { enCours.delete(ng); ng.disconnect(); }; n.start(t, attaque(b, i * CASE, CASE), 0.4);
  }
  const g = c.createGain(); g.gain.value = (vrai && b ? 0.45 : 1) * SOLS[sol].force * force * (0.85 + Math.random() * 0.3) * (air ? 1 : 1.25); s.connect(f).connect(g).connect(piste('sfx', cote * 0.16, 0.02)); enCours.add(g); s.onended = () => { enCours.delete(g); g.disconnect(); }; s.start(t);
}
/** Un pas. `cote` : -1 à gauche, 1 à droite. `allure` : 0 en marchant, 1 en courant. */
export function pas(sol: Sol, cote: number, air: boolean, allure = 0) {
  const c = isMuted() ? null : audioCtx(); if (!c || c.state !== 'running') return; const t = c.currentTime + 0.005; if (t - quand < 0.13) return; quand = t;
  frappe(sol, cote, air, 0.2 + 0.12 * allure, 1 + 0.16 * allure, t); voile(0.62, 0.45);
}
/** Les deux bottes retombent ensemble. `v` : vitesse d'arrivée, en m/s. */
export function retombe(sol: Sol, air: boolean, v: number) {
  const c = isMuted() ? null : audioCtx(); if (!c || c.state !== 'running') return; coupePas(); const t = c.currentTime + 0.01; const k = Math.min(1, v / 4); quand = t + 0.1;
  frappe(sol, -1, air, 0.24 + 0.2 * k, 0.8, t); frappe(sol, 1, air, 0.2 + 0.18 * k, 0.74, t + 0.028); voile(0.5, 0.7);
}
/** Coupe les pas en cours, en fondu : au saut, ou en quittant le sol. */
export function coupePas() { const c = enCours.size ? audioCtx() : null; if (c) for (const g of enCours) g.gain.setTargetAtTime(0, c.currentTime, 0.018); }
